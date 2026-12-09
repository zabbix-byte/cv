// A private study page (/estudio/databricks/, not linked from the site and not indexed): an exam
// simulator for Databricks Data Engineer Professional, notes per domain, sources and a 21-day
// plan. Made for a phone first, in the site's paper, ink and highlighters. Progress stays in the
// browser (localStorage), so each person who opens the link keeps their own. Data: ./data.ts.
import {
  Fragment,
  StrictMode,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
  type RefObject,
  type TouchEvent,
} from "react";
import { createRoot } from "react-dom/client";
import { DOM, LABS, OFFICIAL, PLAN, Q, RENAMES, STUDY, type Topic } from "./data";
import { LangContext, loadDict, trOf, useTr, type Dict, type Langs } from "./i18n";
import { MOCKS, MOCKS_OF, MockScreen } from "./mocks";
import { RATES, VOICE_LANGS, canSpeak, linesOf, speak, stop, useMissingVoices, useVoice, type VoiceLang } from "./voice";
import { BANK_TOPIC, PRACTICE } from "./practice";
import { SCENE_OF, Scene } from "./scenes";
import {
  BADGES,
  BOSS_LIVES,
  XP_LAB,
  answer as gameAnswer,
  boss as gameBoss,
  lab as gameLab,
  level,
  newGame,
  stars,
  type Ctx,
  type Game,
  type GameEvent,
} from "./game";
import type { Diagram, Experiment, Practice } from "./practice/types";
import "./study.css";

const LETTERS = "ABCD";
const SESSION_KEY = "dep-sim-v1";
const PROGRESS_KEY = "dep-study-v1";
const LANGS_KEY = "dep-langs-v1";
const PASS = 0.7;
const EXAM_MINUTES = 120;
const DOCS = "https://docs.databricks.com/aws/en/";

type Mode = "exam" | "quick" | "dom";
/** i: question index in Q; p: the order its options are shown in (p[pos] = option index). */
type Item = { i: number; p: number[] };
type Session = {
  mode: Mode;
  dom?: number;
  items: Item[];
  ans: Record<number, number>;
  flag: Record<number, boolean>;
  shown: Record<number, boolean>;
  cur: number;
  end: number | null;
  start: number;
  done: boolean;
  finishedAt: number | null;
};
/** t: topics mastered ("domain-index"), p: plan blocks done, l: labs done; r: last answer to each
 * check while studying, right or wrong ("q-<bank index>" or "c-<domain>-<topic>-<challenge>"). */
type Progress = {
  t: Record<string, boolean>;
  p: Record<number, boolean>;
  l: Record<number, boolean>;
  r: Record<string, boolean>;
  /** a: the option chosen last time for each check (its index in the data, not on screen). */
  a: Record<string, number>;
  g: Game;
};

const MODE_NAME: Record<Mode, string> = { exam: "Examen", quick: "Práctica rápida", dom: "Práctica por dominio" };

function shuffle<T>(list: T[]): T[] {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const byDomain = (n: number) => Q.flatMap((q, i) => (q.d === n ? [i] : []));
const domain = (n: number) => DOM.find((d) => d.n === n) ?? DOM[0];

/** Questions per domain for a set of `total`, by the exam's weights (largest remainders). */
function quotas(total: number) {
  const raw = DOM.map((d) => ({ n: d.n, v: (d.w * total) / 100 }));
  const out: Record<number, number> = {};
  let taken = 0;
  for (const x of raw) {
    out[x.n] = Math.floor(x.v);
    taken += out[x.n];
  }
  [...raw]
    .sort((a, b) => (b.v % 1) - (a.v % 1))
    .slice(0, total - taken)
    .forEach((x) => out[x.n]++);
  return out;
}

/** Simulator history: the last result of each bank question ever answered in the simulator. */
const SEEN_KEY = "dep-seen-v1";
const loadSeen = (): Record<number, boolean> => {
  try {
    return JSON.parse(localStorage.getItem(SEEN_KEY) ?? "{}");
  } catch {
    return {};
  }
};
/** Records a finished session in the history. */
function remember(s: Session) {
  const seen = loadSeen();
  s.items.forEach((it, k) => {
    if (s.ans[k] != null) seen[it.i] = isRight(s, k);
  });
  localStorage.setItem(SEEN_KEY, JSON.stringify(seen));
}
/** n questions of a domain: never seen first, then the ones failed last time, then the rest. */
function pick(dn: number, n: number) {
  const seen = loadSeen();
  const all = shuffle(byDomain(dn));
  const rank = (i: number) => (seen[i] == null ? 0 : seen[i] ? 2 : 1);
  return all.sort((a, b) => rank(a) - rank(b)).slice(0, n);
}
/** Questions in a full exam, like the real one. */
const EXAM_SIZE = 60;

function build(mode: Mode, dom?: number): Session {
  let idx: number[];
  if (mode === "exam") {
    const q = quotas(Math.min(EXAM_SIZE, Q.length));
    idx = shuffle(DOM.flatMap((d) => pick(d.n, q[d.n])));
  } else if (mode === "quick") {
    const q = quotas(15);
    idx = shuffle(DOM.flatMap((d) => pick(d.n, q[d.n])));
  } else idx = shuffle(byDomain(dom ?? 1));
  return {
    mode,
    dom,
    items: idx.map((i) => ({ i, p: shuffle(Q[i].o.map((_, k) => k)) })),
    ans: {},
    flag: {},
    shown: {},
    cur: 0,
    end: mode === "exam" ? Date.now() + EXAM_MINUTES * 60_000 : null,
    start: Date.now(),
    done: false,
    finishedAt: null,
  };
}

function load<T>(key: string): T | null {
  try {
    return JSON.parse(localStorage.getItem(key) ?? "null") as T | null;
  } catch {
    return null;
  }
}

function store(key: string, value: unknown) {
  try {
    if (value == null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Private mode or a full quota: the page still works, it just forgets.
  }
}

const isRight = (s: Session, k: number) => s.ans[k] != null && s.items[k].p[s.ans[k]] === 0;
const countTrue = (r: Record<number, boolean>) => Object.values(r).filter(Boolean).length;

function clock(ms: number) {
  const t = Math.floor(Math.max(0, ms) / 1000);
  const h = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  const s = String(t % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${s}` : `${String(m).padStart(2, "0")}:${s}`;
}

const docsUrl = (u: string) => (u.startsWith("http") ? u : DOCS + u);
const searchUrl = (t: string) =>
  "https://www.google.com/search?q=" + encodeURIComponent("site:docs.databricks.com " + t);

/** Text with `code` between backticks. */
function Rich({ text }: { text: string }) {
  return <>{text.split("`").map((part, i) => (i % 2 ? <code key={i}>{part}</code> : part))}</>;
}

/** The English of a content string (the source when it is already English). */
function En({ s }: { s: string }) {
  return <Rich text={useTr(s).en} />;
}

/** The Spanish and Romanian of a content string, each on its own line, as the toggles say. */
function Subs({ s }: { s: string }) {
  const { en, es, ro, show } = useTr(s);
  return (
    <>
      {show.es && es && es !== en && (
        <span className="st-tr" lang="es" data-l="ES">
          <Rich text={es} />
        </span>
      )}
      {show.ro && ro && ro !== en && (
        <span className="st-tr" lang="ro" data-l="RO">
          <Rich text={ro} />
        </span>
      )}
    </>
  );
}

/** English first, the translations underneath. */
function T({ s }: { s: string }) {
  return (
    <>
      <En s={s} />
      <Subs s={s} />
    </>
  );
}

function Out({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={docsUrl(href)} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  );
}

const TABS: [string, string][] = [
  ["", "Simulador"],
  ["estudiar", "Estudiar"],
  ["recursos", "Recursos"],
  ["plan", "Plan"],
  ["logros", "Logros"],
];

function Header({ view }: { view: string }) {
  const current = view.startsWith("estudiar") ? "estudiar" : view;
  return (
    <header className="st-head">
      <div className="st-wrap st-head__in">
        <a className="st-brand" href="#inicio">
          DE Professional
        </a>
        <nav aria-label="Secciones">
          <ul className="st-tabs">
            {TABS.map(([hash, label]) => (
              <li key={hash}>
                <a href={"#" + (hash || "inicio")} aria-current={current === hash ? "page" : undefined}>
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </header>
  );
}

/** Icons of the bottom tab bar (phone only), drawn with the page's ink. */
const TAB_ICON: Record<string, ReactNode> = {
  "": <><circle cx="12" cy="13" r="7.5" /><path d="M12 13V9.5M10 2.5h4M18.5 6.5l1.5-1.5" /></>,
  estudiar: <><path d="M3 5.5C6 4.5 9 4.5 12 6.5c3-2 6-2 9-1V19c-3-1-6-1-9 1-3-2-6-2-9-1z" /><path d="M12 6.5V20" /></>,
  recursos: <><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" /><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" /></>,
  plan: <><rect x="3.5" y="5" width="17" height="15" rx="1.5" /><path d="M3.5 10h17M8 3v4M16 3v4" /></>,
  logros: <><circle cx="12" cy="9" r="5.5" /><path d="M8.5 13.5 7 21l5-2.5 5 2.5-1.5-7.5" /></>,
};

/** The sections as an app's tab bar, at the bottom where the thumb is (phones; the header has them on wider screens). */
function TabBar({ view }: { view: string }) {
  const current = view.startsWith("estudiar") ? "estudiar" : view;
  return (
    <nav className="st-tabbar" aria-label="Secciones">
      {TABS.map(([hash, label]) => (
        <a key={hash} href={"#" + (hash || "inicio")} aria-current={current === hash ? "page" : undefined}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            {TAB_ICON[hash]}
          </svg>
          <span>{label}</span>
        </a>
      ))}
    </nav>
  );
}

function Home({ onStart }: { onStart: (mode: Mode, dom?: number) => void }) {
  const [dom, setDom] = useState(1);
  return (
    <main className="st-wrap st-main">
      <h1 className="st-title">Data Engineer Professional</h1>
      <p className="st-lead">
        {Q.length} preguntas originales con los 9 dominios (y una fase 0 de fundamentos) y los pesos de la guía del examen. Cada examen saca{" "}
        {EXAM_SIZE}, primero las que aún no has visto y luego las que fallaste. Los enunciados están en inglés, como en
        el examen, con traducción y explicaciones en español.
      </p>

      <div className="st-modes">
        <button className="st-sheet st-mode" onClick={() => onStart("exam")}>
          <span className="st-mode__fig">{EXAM_SIZE}</span>
          <span className="st-mode__name">Examen</span>
          <span className="st-mode__note">
            {EXAM_SIZE} preguntas con los pesos de cada dominio en {EXAM_MINUTES} minutos, como el real. Se corrige al
            entregar.
          </span>
        </button>
        <button className="st-sheet st-mode" onClick={() => onStart("quick")}>
          <span className="st-mode__fig">15</span>
          <span className="st-mode__name">Práctica rápida</span>
          <span className="st-mode__note">
            15 preguntas repartidas según el peso de cada dominio, sin tiempo y con la explicación al momento.
          </span>
        </button>
        <div className="st-sheet st-mode">
          <span className="st-mode__fig">S{dom}</span>
          <span className="st-mode__name">Por dominio</span>
          <label className="st-select">
            <span className="st-sr">Dominio</span>
            <select value={dom} onChange={(e) => setDom(Number(e.target.value))}>
              {DOM.map((d) => (
                <option key={d.n} value={d.n}>
                  S{d.n} {d.es} ({byDomain(d.n).length})
                </option>
              ))}
            </select>
          </label>
          <button className="st-btn st-btn--ink" onClick={() => onStart("dom", dom)}>
            Empezar S{dom}
          </button>
        </div>
      </div>

      <p className="st-cta">
        ¿Primero quieres estudiar? Tienes <a href="#estudiar-s0">apuntes por dominio</a>, con la sintaxis clave y las
        trampas típicas, y un <a href="#plan">plan día a día hasta el examen</a>.
      </p>

      <section className="st-block" aria-labelledby="weights-title">
        <h2 id="weights-title">Pesos del examen</h2>
        <ol className="st-weights">
          {DOM.filter((d) => d.w > 0).map((d) => (
            <li key={d.n}>
              <span className="st-num st-weights__n">S{d.n}</span>
              <span className="st-weights__name">
                {d.en}
                <small>{d.es}</small>
              </span>
              <span className="st-weights__bar" style={{ "--w": d.w / 23 } as CSSProperties} aria-hidden="true" />
              <span className="st-num st-weights__fig">
                {d.w}%, {d.q}
              </span>
            </li>
          ))}
        </ol>
        <p className="st-note">
          Aprobado en el simulador: 70% (42 de 60). En el examen, con teclado: A a D o 1 a 4 para responder, las
          flechas para moverte y F para marcar. En el móvil, desliza a los lados para cambiar de pregunta. Es práctica
          no oficial: comprueba la sintaxis en docs.databricks.com.
        </p>
      </section>
    </main>
  );
}

function Navigator({ s, onGo }: { s: Session; onGo: (k: number) => void }) {
  const answered = Object.keys(s.ans).length;
  return (
    <>
      <ol className="st-cells">
        {s.items.map((_, k) => {
          const done = s.ans[k] != null;
          const label = `Pregunta ${k + 1}${done ? ", respondida" : ""}${s.flag[k] ? ", marcada" : ""}`;
          return (
            <li key={k}>
              <button
                className={"st-cell" + (done ? " is-done" : "") + (s.flag[k] ? " is-flag" : "") + (k === s.cur ? " is-cur" : "")}
                aria-current={k === s.cur ? "step" : undefined}
                aria-label={label}
                onClick={() => onGo(k)}
              >
                {k + 1}
              </button>
            </li>
          );
        })}
      </ol>
      <p className="st-legend" aria-hidden="true">
        <span>
          <i className="is-done" />
          Respondida
        </span>
        <span>
          <i />
          Sin responder
        </span>
        <span>
          <i className="is-flag" />
          Marcada
        </span>
      </p>
      <p className="st-note">
        {s.items.length - answered} sin responder, {countTrue(s.flag)} marcadas.
      </p>
    </>
  );
}

/** A dialog that closes when the backdrop (the dialog element itself) is tapped. */
function Sheet({ dref, title, children, bottom }: { dref: RefObject<HTMLDialogElement | null>; title: string; children: ReactNode; bottom?: boolean }) {
  return (
    <dialog
      ref={dref}
      className={"st-dialog" + (bottom ? " st-dialog--sheet" : "")}
      aria-label={title}
      onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
    >
      <div className="st-dialog__in">
        <h2>{title}</h2>
        {children}
      </div>
    </dialog>
  );
}

function Exam({ s, set, finish }: { s: Session; set: (s: Session) => void; finish: () => void }) {
  const [now, setNow] = useState(Date.now());
  const [translated, setTranslated] = useState(false);
  const { dict } = useContext(LangContext);
  const submitRef = useRef<HTMLDialogElement>(null);
  const navRef = useRef<HTMLDialogElement>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, []);
  const left = s.end != null ? s.end - now : null;
  const timeUp = left != null && left <= 0;
  useEffect(() => {
    if (timeUp) finish();
  }, [timeUp, finish]);

  const n = s.items.length;
  const k = s.cur;
  const item = s.items[k];
  const q = Q[item.i];
  const d = domain(q.d);
  const answered = Object.keys(s.ans).length;
  const flagged = countTrue(s.flag);
  const practice = s.mode !== "exam";
  const shown = practice && !!s.shown[k];
  const chosen = s.ans[k];

  const go = (to: number) => {
    setTranslated(false);
    set({ ...s, cur: Math.max(0, Math.min(n - 1, to)) });
  };
  const pick = (pos: number) => {
    if (!shown) set({ ...s, ans: { ...s.ans, [k]: pos } });
  };
  const flag = () => set({ ...s, flag: { ...s.flag, [k]: !s.flag[k] } });
  const check = () => set({ ...s, shown: { ...s.shown, [k]: true } });
  const askSubmit = () => {
    navRef.current?.close();
    submitRef.current?.showModal();
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.target instanceof HTMLSelectElement || e.target instanceof HTMLInputElement) return;
      if (submitRef.current?.open || navRef.current?.open) return;
      const key = e.key.toUpperCase();
      if (key.length === 1 && LETTERS.includes(key)) pick(LETTERS.indexOf(key));
      else if (key.length === 1 && "1234".includes(key)) pick(Number(key) - 1);
      else if (e.key === "ArrowRight") go(k + 1);
      else if (e.key === "ArrowLeft") go(k - 1);
      else if (key === "F") flag();
      else if (e.key === "Enter" && practice && chosen != null && !shown && !(e.target instanceof HTMLButtonElement)) check();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [k]);

  // On a phone, a sideways swipe moves between questions (not inside code, which scrolls sideways).
  const onTouchStart = (e: TouchEvent) => {
    const t = e.touches[0];
    touch.current = (e.target as Element).closest("pre") ? null : { x: t.clientX, y: t.clientY };
  };
  const onTouchEnd = (e: TouchEvent) => {
    const from = touch.current;
    touch.current = null;
    if (!from) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - from.x;
    const dy = t.clientY - from.y;
    if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.8) go(k + (dx < 0 ? 1 : -1));
  };

  const warn = left != null && left < 10 * 60_000;
  const what = s.mode === "exam" ? "el examen" : "la práctica";

  return (
    <div className="st-exam">
      <header className="st-bar">
        <div className="st-wrap st-bar__in">
          <span className="st-bar__mode">
            {MODE_NAME[s.mode]}
            {s.mode === "dom" ? ` S${s.dom}` : ""}
          </span>
          <button className="st-bar__count st-num" onClick={() => navRef.current?.showModal()}>
            <span className="st-sr">Respondidas: </span>
            {answered}/{n}
            <span className="st-sr">. Abrir el navegador</span>
          </button>
          <span className={"st-timer st-num" + (warn ? " is-warn" : "")} role="timer" aria-live="off">
            <span className="st-sr">{left != null ? "Tiempo restante: " : "Tiempo: "}</span>
            {clock(left ?? now - s.start)}
          </span>
          <button className="st-btn st-btn--ink st-btn--sm" onClick={askSubmit}>
            Entregar
          </button>
        </div>
        <div className="st-bar__progress" aria-hidden="true">
          <span style={{ width: `${(answered / n) * 100}%` }} />
        </div>
      </header>

      {warn && (
        <p className="st-wrap st-warn" role="status">
          Quedan menos de 10 minutos. Revisa las preguntas sin responder y las marcadas.
        </p>
      )}

      <div className="st-wrap st-exam__lay">
        <article className="st-q" aria-labelledby="q-stem" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
          <p className="st-q__meta">
            <span>
              S{d.n} {d.en}
            </span>
            <span className="st-num">
              {k + 1} de {n}
            </span>
          </p>
          <p className="st-q__stem" id="q-stem" lang="en">
            <Rich text={q.q} />
          </p>
          {q.code && (
            <pre className="st-code">
              <code>{q.code}</code>
            </pre>
          )}
          {translated && (
            <>
              <p className="st-q__es" lang="es">
                <Rich text={q.es} />
              </p>
              {dict?.[q.q]?.ro && (
                <p className="st-q__es" lang="ro">
                  <Rich text={dict[q.q].ro ?? ""} />
                </p>
              )}
            </>
          )}

          <ol className="st-opts" lang="en">
            {item.p.map((orig, pos) => {
              const selected = chosen === pos;
              const state = shown ? (orig === 0 ? "ok" : selected ? "bad" : "") : selected ? "sel" : "";
              return (
                <li key={pos}>
                  <button className={"st-opt" + (state ? " is-" + state : "")} aria-pressed={selected} onClick={() => pick(pos)}>
                    <span className="st-opt__l">{LETTERS[pos]}</span>
                    <span className="st-opt__t">
                      <span className="st-opt__text"><Rich text={q.o[orig][0]} /></span>
                      {shown && (
                        <span className="st-opt__why" lang="es">
                          <Rich text={q.o[orig][1]} />
                        </span>
                      )}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
          {shown && (
            <p className="st-concept">
              <b>Qué evalúa:</b> <Rich text={q.k} />
            </p>
          )}

          <div className="st-q__tools">
            <button className={"st-btn st-btn--sm" + (s.flag[k] ? " is-on" : "")} aria-pressed={!!s.flag[k]} onClick={flag}>
              {s.flag[k] ? "Marcada" : "Marcar para revisar"}
            </button>
            <button className={"st-btn st-btn--sm" + (translated ? " is-on" : "")} aria-pressed={translated} onClick={() => setTranslated(!translated)}>
              {translated ? "Ocultar traducción" : "Traducir"}
            </button>
          </div>
        </article>

        <aside className="st-navside" aria-label="Navegador de preguntas">
          <h2>Navegador</h2>
          <Navigator s={s} onGo={go} />
          <button className="st-btn st-btn--wide" onClick={askSubmit}>
            Entregar {what}
          </button>
        </aside>
      </div>

      <nav className="st-step" aria-label="Moverse entre preguntas">
        <div className="st-wrap st-step__in">
          <button className="st-btn" disabled={k === 0} onClick={() => go(k - 1)}>
            Anterior
          </button>
          {practice && !shown ? (
            <button className="st-btn st-btn--ink" disabled={chosen == null} onClick={check}>
              Comprobar
            </button>
          ) : (
            <span className="st-num st-step__pos">
              {k + 1}/{n}
            </span>
          )}
          <button className="st-btn" disabled={k === n - 1} onClick={() => go(k + 1)}>
            Siguiente
          </button>
        </div>
      </nav>

      <Sheet dref={navRef} title="Navegador" bottom>
        <Navigator
          s={s}
          onGo={(to) => {
            navRef.current?.close();
            go(to);
          }}
        />
        <div className="st-row">
          <button className="st-btn st-btn--ink" onClick={askSubmit}>
            Entregar {what}
          </button>
          <button className="st-btn" onClick={() => navRef.current?.close()}>
            Cerrar
          </button>
        </div>
      </Sheet>

      <Sheet dref={submitRef} title={`¿Entregar ${what}?`}>
        <p>
          Has respondido {answered} de {n}.
          {n - answered ? ` Quedan ${n - answered} sin responder, que cuentan como fallo.` : ""}
          {flagged ? ` Tienes ${flagged} marcadas para revisar.` : ""}
        </p>
        <div className="st-row">
          <button
            className="st-btn st-btn--ink"
            onClick={() => {
              submitRef.current?.close();
              finish();
            }}
          >
            Entregar y ver resultados
          </button>
          <button className="st-btn" onClick={() => submitRef.current?.close()}>
            Seguir
          </button>
        </div>
      </Sheet>
    </div>
  );
}

function Review({ s, k }: { s: Session; k: number }) {
  const item = s.items[k];
  const q = Q[item.i];
  const chosen = s.ans[k];
  const right = isRight(s, k);
  return (
    <article className="st-q st-q--review">
      <p className="st-q__meta">
        <span>
          <span className="st-num">#{k + 1}</span> S{q.d} {domain(q.d).en}
        </span>
        <span className="st-tags">
          <span className={"st-tag" + (chosen == null ? "" : right ? " is-ok" : " is-bad")}>
            {chosen == null ? "Sin responder" : right ? "Correcta" : "Incorrecta"}
          </span>
          {s.flag[k] && <span className="st-tag is-flag">Marcada</span>}
        </span>
      </p>
      <p className="st-q__stem" lang="en">
        <Rich text={q.q} />
      </p>
      {q.code && (
        <pre className="st-code">
          <code>{q.code}</code>
        </pre>
      )}
      <details className="st-details">
        <summary>Traducción</summary>
        <p className="st-q__es"><Rich text={q.es} /></p>
      </details>
      <ol className="st-opts">
        {item.p.map((orig, pos) => (
          <li key={pos}>
            <div className={"st-opt" + (orig === 0 ? " is-ok" : chosen === pos ? " is-bad" : "")}>
              <span className="st-opt__l">{LETTERS[pos]}</span>
              <span className="st-opt__t">
                <span className="st-opt__text" lang="en">
                  <Rich text={q.o[orig][0]} />
                </span>
                {chosen === pos && <b className="st-opt__mine"> (tu respuesta)</b>}
                <span className="st-opt__why"><Rich text={q.o[orig][1]} /></span>
              </span>
            </div>
          </li>
        ))}
      </ol>
      <p className="st-concept">
        <b>Qué evalúa:</b> <Rich text={q.k} />
      </p>
    </article>
  );
}

type Filter = "all" | "wrong" | "flag";

function Results({ s, home, again }: { s: Session; home: () => void; again: () => void }) {
  const [filter, setFilter] = useState<Filter>("all");
  const n = s.items.length;
  const right = s.items.filter((_, k) => isRight(s, k)).length;
  const pct = Math.round((right / n) * 100);
  const pass = right / n >= PASS;
  const need = Math.ceil(n * PASS);
  const per = DOM.map((d) => {
    const ks = s.items.flatMap((it, k) => (Q[it.i].d === d.n ? [k] : []));
    const c = ks.filter((k) => isRight(s, k)).length;
    return { d, t: ks.length, c, p: ks.length ? Math.round((c / ks.length) * 100) : 0 };
  }).filter((x) => x.t);
  const weak = per.filter((x) => x.p < 70).sort((a, b) => a.p - b.p);
  const shown = s.items
    .map((_, k) => k)
    .filter((k) => filter === "all" || (filter === "wrong" && !isRight(s, k)) || (filter === "flag" && s.flag[k]));
  const used = s.finishedAt ? clock(s.finishedAt - s.start) : null;
  const filters: [Filter, string][] = [
    ["all", `Todas (${n})`],
    ["wrong", `Falladas (${n - right})`],
    ["flag", `Marcadas (${countTrue(s.flag)})`],
  ];

  return (
    <main className="st-wrap st-main">
      <section className="st-score" aria-labelledby="score-title">
        <h1 className="st-sr" id="score-title">
          Resultados
        </h1>
        <p className="st-score__pct">{pct}%</p>
        <p className="st-score__verdict">
          <span className={"st-mark " + (pass ? "st-mark--ok" : "st-mark--bad")}>{pass ? "Aprobado" : "No aprobado"}</span>, {right} de{" "}
          {n} correctas
        </p>
        <p className="st-lead">
          {MODE_NAME[s.mode]}
          {s.mode === "dom" ? ` S${s.dom}` : ""}
          {used ? `, en ${used}` : ""}. Para el 70% hacen falta {need}.
        </p>
        <div className="st-cut" role="img" aria-label={`${pct}% de aciertos; el corte está en el 70%`}>
          <span className={pass ? "is-ok" : "is-bad"} style={{ width: `${pct}%` }} />
          <i />
        </div>
        <div className="st-row">
          <button className="st-btn st-btn--ink" onClick={again}>
            Otra tanda
          </button>
          <button className="st-btn" onClick={home}>
            Volver al inicio
          </button>
        </div>
      </section>

      <section className="st-block" aria-labelledby="per-title">
        <h2 id="per-title">Por dominio</h2>
        <ol className="st-weights">
          {per.map((x) => (
            <li key={x.d.n}>
              <span className="st-num st-weights__n">S{x.d.n}</span>
              <a className="st-weights__name" href={"#estudiar-s" + x.d.n}>
                {x.d.es}
              </a>
              <span
                className={"st-weights__bar " + (x.p >= 70 ? "is-ok" : "is-bad")}
                style={{ "--w": x.p / 100 } as CSSProperties}
                aria-hidden="true"
              />
              <span className="st-num st-weights__fig">
                {x.p}%, {x.c}/{x.t}
              </span>
            </li>
          ))}
        </ol>
        <p className="st-note">
          {weak.length ? (
            <>
              Por debajo del 70%:{" "}
              {weak.map((x, i) => (
                <Fragment key={x.d.n}>
                  {i ? ", " : ""}
                  <a href={"#estudiar-s" + x.d.n}>
                    S{x.d.n} {x.d.es}
                  </a>
                </Fragment>
              ))}
              . Repásalos en Estudiar.
            </>
          ) : (
            "Todos los dominios están en el 70% o por encima."
          )}
        </p>
      </section>

      <section className="st-block" aria-labelledby="review-title">
        <div className="st-block__head">
          <h2 id="review-title">Revisión</h2>
          <div className="st-seg" role="group" aria-label="Qué preguntas ver">
            {filters.map(([key, label]) => (
              <button key={key} className={"st-btn st-btn--sm" + (filter === key ? " is-on" : "")} aria-pressed={filter === key} onClick={() => setFilter(key)}>
                {label}
              </button>
            ))}
          </div>
        </div>
        {shown.length ? shown.map((k) => <Review key={k} s={s} k={k} />) : <p className="st-note">No hay preguntas en este filtro.</p>}
      </section>
      <p className="st-note">
        Preguntas originales de práctica, no sacadas del examen real. Comprueba la sintaxis y el comportamiento en
        docs.databricks.com y en Databricks Academy.
      </p>
    </main>
  );
}

type FullTopic = Topic & Practice;

/** The topics of a domain with their practice merged in. */
const topicsOf = (n: number): FullTopic[] => (STUDY[n] ?? []).map((tp) => ({ ...tp, ...PRACTICE[n]?.[tp.t] }));

/** Indexes in Q of the bank questions that check a topic, found by their concept. */
const checksOf = (tp: FullTopic) => (tp.q ?? []).flatMap((k) => Q.flatMap((q, i) => (q.k === k ? [i] : [])));

/** Every check and challenge key per domain, for the badges. */
const KEYS_BY_DOMAIN: Record<number, string[]> = Object.fromEntries(
  DOM.map((d) => [
    d.n,
    [...new Set(topicsOf(d.n).flatMap((tp, i) => [...checksOf(tp).map((qi) => "q-" + qi), ...(tp.r ?? []).map((_, j) => `c-${d.n}-${i}-${j}`)]))],
  ]),
);

/** What practice reports to the game: an answer (with the option chosen), an experiment done, a boss result. */
type Play = { answer: (key: string, orig: number, ok: boolean) => void; lab: (key: string) => void; boss: (dn: number, pct: number) => void };
const PlayContext = createContext<Play>({ answer: () => {}, lab: () => {}, boss: () => {} });

/** Level, XP, streak, days in a row and badges, under the header. */
function Hud({ g }: { g: Game }) {
  const l = level(g.xp);
  const won = Object.keys(g.b).length;
  return (
    <div className="st-hud">
      <div className="st-wrap st-hud__in">
        <a className="st-hud__lvl" href="#logros" title="Ver logros">
          <span className="st-num">Nv {l.n}</span> <span className="st-hud__name">{l.name}</span>
        </a>
        <span className="st-hud__xp" title={l.to == null ? "Nivel máximo" : `${l.to - g.xp} XP para el siguiente nivel`}>
          <span className="st-hud__bar" style={{ "--w": l.frac } as CSSProperties} aria-hidden />
          <span className="st-num">
            {g.xp}
            {l.to != null && `/${l.to}`} XP
          </span>
        </span>
        <span className={"st-hud__chip" + (g.streak >= 3 ? " is-hot" : "")} title="Aciertos seguidos">
          🔥 <span className="st-num">{g.streak}</span>
        </span>
        <span className="st-hud__chip st-hud__days" title="Días seguidos estudiando">
          📅 <span className="st-num">{g.days}</span>
        </span>
        <a className="st-hud__chip" href="#logros" title="Medallas">
          🏅 <span className="st-num">
            {won}/{BADGES.length}
          </span>
        </a>
      </div>
    </div>
  );
}

type Toast = { id: number; e: GameEvent };

function Toasts({ list }: { list: Toast[] }) {
  return (
    <div className="st-toasts" role="status" aria-live="polite">
      {list.map((t) => (
        <p key={t.id} className={"st-toast is-" + t.e.kind}>
          {t.e.text}
        </p>
      ))}
    </div>
  );
}

/** Badges, stars per domain and the numbers of the game. */
function Achievements({ st }: { st: Progress }) {
  const g = st.g;
  const l = level(g.xp);
  const all = Object.values(KEYS_BY_DOMAIN).flat();
  const right = new Set(all.filter((k) => g.w[k])).size;
  return (
    <main className="st-wrap st-main">
      <h1 className="st-title st-title--sm">Logros</h1>
      <p className="st-lead">
        Nivel {l.n}, {l.name}: {g.xp} XP. Ganas {10} XP la primera vez que aciertas cada pregunta o reto, {XP_LAB} por
        cada experimento hecho en Databricks y 50 por cada estrella nueva de un jefe.
      </p>
      <ul className="st-stats">
        <li>
          <b className="st-num">{right}</b> de {new Set(all).size} preguntas y retos acertados
        </li>
        <li>
          <b className="st-num">{g.best}</b> mejor racha
        </li>
        <li>
          <b className="st-num">{g.days}</b> días seguidos
        </li>
        <li>
          <b className="st-num">{Object.keys(g.labs).length}</b> experimentos hechos
        </li>
      </ul>

      <h2 className="st-h2">Jefes por dominio</h2>
      <ol className="st-bosses">
        {DOM.map((d) => {
          const keys = KEYS_BY_DOMAIN[d.n] ?? [];
          const done = keys.filter((k) => g.w[k]).length;
          return (
            <li key={d.n}>
              <a href={"#estudiar-s" + d.n}>
                <span className="st-num">S{d.n}</span> {d.es}
              </a>
              <span className="st-stars">
                {"★".repeat(stars(g.boss[d.n]))}
                <span className="st-stars__off">{"★".repeat(3 - stars(g.boss[d.n]))}</span>
              </span>
              <span className="st-num st-note">
                {done}/{keys.length}
              </span>
            </li>
          );
        })}
      </ol>

      <h2 className="st-h2">Medallas</h2>
      <ul className="st-badges">
        {BADGES.map((b) => (
          <li key={b.id} className={g.b[b.id] ? "is-won" : undefined}>
            <span className="st-badges__icon" aria-hidden>
              {g.b[b.id] ? "🏅" : "🔒"}
            </span>
            <span>
              <b>{b.name}</b>
              <span className="st-note">{b.desc}</span>
            </span>
          </li>
        ))}
      </ul>
    </main>
  );
}

/** One multiple-choice check answered in place: options shuffled, every reason shown on answering. */
function Choice({
  stem,
  code,
  o,
  saved,
  onAnswer,
  again = true,
}: {
  stem: string;
  code?: string;
  o: [string, string][];
  /** The option chosen last time (index in o), shown as answered. */
  saved?: number;
  onAnswer?: (orig: number, ok: boolean) => void;
  again?: boolean;
}) {
  const [order, setOrder] = useState(() => shuffle(o.map((_, k) => k)));
  const [chosen, setChosen] = useState<number | null>(() => (saved != null && saved < o.length ? order.indexOf(saved) : null));
  const restored = saved != null && chosen != null && order[chosen] === saved;
  const pick = (pos: number) => {
    if (chosen != null) return;
    setChosen(pos);
    onAnswer?.(order[pos], order[pos] === 0);
  };
  const ok = chosen != null && order[chosen] === 0;

  return (
    <div className="st-try__q">
      <p className="st-try__stem">
        <T s={stem} />
      </p>
      {code && (
        <pre className="st-code">
          <code>{code}</code>
        </pre>
      )}
      <ol className="st-opts">
        {order.map((orig, pos) => {
          const state = chosen == null ? "" : orig === 0 ? " is-ok" : chosen === pos ? " is-bad" : "";
          return (
            <li key={pos}>
              <button className={"st-opt" + state} aria-pressed={chosen === pos} onClick={() => pick(pos)}>
                <span className="st-opt__l">{LETTERS[pos]}</span>
                <span className="st-opt__t">
                  <span className="st-opt__text">
                    <En s={o[orig][0]} />
                  </span>
                  <Subs s={o[orig][0]} />
                  {chosen != null && (
                    <span className="st-opt__why">
                      <T s={o[orig][1]} />
                    </span>
                  )}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
      <div className="st-q__tools">
        {chosen != null && <span className={"st-try__verdict " + (ok ? "is-ok" : "is-bad")}>{ok ? "Acertaste" : "Fallaste"}</span>}
        {restored && <span className="st-note st-try__saved">Tu respuesta guardada</span>}
        {chosen != null && again && (
          <button
            className="st-btn st-btn--sm"
            onClick={() => {
              setOrder(shuffle(o.map((_, k) => k)));
              setChosen(null);
            }}
          >
            Otra vez
          </button>
        )}
      </div>
    </div>
  );
}

/** A notebook cell to copy into Databricks, and the steps to break it. */
function Lab({ e, done, onDone }: { e: Experiment; done: boolean; onDone: () => void }) {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    navigator.clipboard?.writeText(e.code).then(
      () => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      },
      () => setCopied(false),
    );
  };
  return (
    <>
      <div className="st-copywrap">
        <button className="st-btn st-btn--sm st-copy" onClick={copy}>
          {copied ? "Copiado" : "Copiar"}
        </button>
        <pre className="st-code">
          <code>{e.code}</code>
        </pre>
      </div>
      <ol className="st-list">
        {e.steps.map((s, j) => (
          <li key={j}>
            <T s={s} />
          </li>
        ))}
      </ol>
      <p className="st-row">
        <button className={"st-btn st-btn--sm" + (done ? " is-on" : "")} aria-pressed={done} disabled={done} onClick={onDone}>
          {done ? "Hecho en Databricks ✓" : `Lo he hecho en Databricks (+${XP_LAB} XP)`}
        </button>
      </p>
    </>
  );
}

type SetProgress = Dispatch<SetStateAction<Progress>>;

/** A diagram drawn with plain markup, so it reflows on a phone and follows the theme. */
function Figure({ g }: { g: Diagram }) {
  let body: ReactNode;
  if (g.k === "flow")
    body = (
      <ol className="st-flow">
        {g.n.map(([label, more], j) => (
          <li key={j} style={{ "--k": j } as CSSProperties}>
            <b>
              <T s={label} />
            </b>
            {more && (
              <span>
                <T s={more} />
              </span>
            )}
          </li>
        ))}
      </ol>
    );
  else if (g.k === "tree")
    body = (
      <ul className="st-tree">
        {g.n.map(([depth, label, more], j) => (
          <li key={j} className={depth ? undefined : "is-root"} style={{ "--depth": depth, "--k": j } as CSSProperties}>
            <b>
              <T s={label} />
            </b>
            {more && (
              <span>
                <T s={more} />
              </span>
            )}
          </li>
        ))}
      </ul>
    );
  else if (g.k === "bars")
    body = (
      <ul className="st-bars">
        {g.n.map(([label, v, more], j) => (
          <li key={j} style={{ "--k": j } as CSSProperties}>
            <span className="st-bars__label">
              <T s={label} />
            </span>
            <span className="st-bars__bar" style={{ "--w": Math.max(0, Math.min(100, v)) / 100 } as CSSProperties} />
            {more && (
              <span className="st-bars__more">
                <T s={more} />
              </span>
            )}
          </li>
        ))}
      </ul>
    );
  else if (g.k === "table")
    body = (
      <div className="st-figtable">
        <table>
          <thead>
            <tr>
              {g.cols.map((c, j) => (
                <th key={j}>
                  <En s={c} />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {g.rows.map((r, j) => (
              <tr key={j} className={g.hl?.includes(j) ? "is-hl" : undefined} style={{ "--k": j } as CSSProperties}>
                {r.map((c, m) => (
                  <td key={m}>
                    <En s={c} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  else
    body = (
      <div className="st-compare">
        {g.cols.map(([head, points], j) => (
          <div key={j} style={{ "--k": j } as CSSProperties}>
            <h4>
              <T s={head} />
            </h4>
            <ul>
              {points.map((x, m) => (
                <li key={m}>
                  <T s={x} />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    );
  return (
    <figure className="st-fig">
      <figcaption>
        <T s={g.t} />
      </figcaption>
      {body}
      {g.note && (
        <p className="st-fig__note">
          <T s={g.note} />
        </p>
      )}
    </figure>
  );
}

/** Checks, challenges and the experiment of a topic, below its notes. */
function TopicPractice({ dn, i, tp, st }: { dn: number; i: number; tp: FullTopic; st: Progress }) {
  const play = useContext(PlayContext);
  const [missed, setMissed] = useState(false);
  const checks = checksOf(tp);
  const keys = [...checks.map((qi) => "q-" + qi), ...(tp.r ?? []).map((_, j) => `c-${dn}-${i}-${j}`)];
  if (!keys.length && !tp.e) return null;
  const right = keys.filter((k) => st.r[k]).length;
  const record = (key: string) => (orig: number, ok: boolean) => {
    play.answer(key, orig, ok);
    if (!ok) setMissed(true);
  };
  const review = () => document.getElementById(`t-${dn}-${i}`)?.scrollIntoView({ behavior: "smooth", block: "start" });

  return (
    <div className="st-try">
      {keys.length > 0 && (
        <p className="st-note">
          Comprobado: {right} de {keys.length} acertadas
        </p>
      )}
      {checks.length > 0 && (
        <>
          <h3>Comprueba: preguntas tipo examen</h3>
          {checks.map((qi) => (
            <Choice key={qi} stem={Q[qi].q} code={Q[qi].code} o={Q[qi].o} saved={st.a["q-" + qi]} onAnswer={record("q-" + qi)} />
          ))}
        </>
      )}
      {tp.r && (
        <>
          <h3>Predice qué pasa</h3>
          {tp.r.map((c, j) => (
            <Choice key={j} stem={c.q} code={c.code} o={c.o} saved={st.a[`c-${dn}-${i}-${j}`]} onAnswer={record(`c-${dn}-${i}-${j}`)} />
          ))}
        </>
      )}
      {missed && (
        <p className="st-row">
          <button className="st-btn st-btn--sm" onClick={review}>
            Repasa los apuntes de este tema
          </button>
        </p>
      )}
      {tp.e && (
        <>
          <h3>Experimento en Databricks Free Edition</h3>
          <p className="st-note">Cópialo en un notebook, predice cada resultado antes de ejecutar y luego rómpelo.</p>
          <Lab e={tp.e} done={!!st.g.labs[`e-${dn}-${i}`]} onDone={() => play.lab(`e-${dn}-${i}`)} />
        </>
      )}
    </div>
  );
}

type QuizItem = { tp: number; stem: string; code?: string; o: [string, string][]; key: string };

/** The domain's boss: one question at a time over the topics marked as mastered, with three lives.
 * Finishing scores stars; a topic under the pass mark loses its mark. */
/** Lesson questions per mastered topic in a boss fight (plus up to 8 unseen bank questions). */
const BOSS_PER_TOPIC = 2;

function DomainQuiz({ dn, st, setSt }: { dn: number; st: Progress; setSt: SetProgress }) {
  const play = useContext(PlayContext);
  const topics = topicsOf(dn);
  const pool = (): QuizItem[] =>
    shuffle<QuizItem>([
      ...topics.flatMap((tp, i) =>
        st.t[`${dn}-${i}`]
          ? shuffle<QuizItem>([
              ...checksOf(tp).map((qi) => ({ tp: i, stem: Q[qi].q, code: Q[qi].code, o: Q[qi].o, key: "q-" + qi })),
              ...(tp.r ?? []).map((c, j) => ({ tp: i, stem: c.q, code: c.code, o: c.o, key: `c-${dn}-${i}-${j}` })),
            ]).slice(0, BOSS_PER_TOPIC)
          : [],
      ),
      ...fresh(),
    ]);
  /** Up to 8 bank questions of the mastered topics that no lesson shows, so the boss also tests transfer. */
  const fresh = (): QuizItem[] =>
    shuffle(
      Object.entries(BANK_TOPIC).flatMap(([qi, t]) => {
        const i = topics.findIndex((tp) => tp.t === t);
        const q = Q[Number(qi)];
        return i >= 0 && q.d === dn && st.t[`${dn}-${i}`] ? [{ tp: i, stem: q.q, code: q.code, o: q.o, key: "q-" + qi }] : [];
      }),
    ).slice(0, 8);
  const available = topics.some((tp, i) => st.t[`${dn}-${i}`] && (checksOf(tp).length || tp.r?.length));
  const [items, setItems] = useState<QuizItem[] | null>(null);
  const [round, setRound] = useState(0);
  const [cur, setCur] = useState(0);
  const [ans, setAns] = useState<Record<number, boolean>>({});
  const [failed, setFailed] = useState<number[]>([]);

  const begin = () => {
    setItems(pool());
    setAns({});
    setCur(0);
    setFailed([]);
    setRound((r) => r + 1);
  };
  const wrong = Object.values(ans).filter((x) => !x).length;
  const lives = BOSS_LIVES - wrong;
  const score = Object.values(ans).filter(Boolean).length;
  const answered = Object.keys(ans).length;
  const over = items != null && (lives <= 0 || answered === items.length);
  const won = items != null && answered === items.length && lives > 0;
  const pct = items?.length ? Math.round((score / items.length) * 100) : 0;
  const best = st.g.boss[dn];

  const answer = (k: number) => (orig: number, ok: boolean) => {
    if (!items) return;
    play.answer(items[k].key, orig, ok);
    const next = { ...ans, [k]: ok };
    setAns(next);
    const nWrong = Object.values(next).filter((x) => !x).length;
    const nScore = Object.values(next).filter(Boolean).length;
    const finished = Object.keys(next).length === items.length;
    if (nWrong < BOSS_LIVES && !finished) return;
    const nPct = Math.round((nScore / items.length) * 100);
    play.boss(dn, finished && nWrong < BOSS_LIVES ? nPct : Math.min(nPct, 69));
    if (!finished || nWrong >= BOSS_LIVES) return;
    const low = [...new Set(items.map((x) => x.tp))].filter((t) => {
      const mine = items.flatMap((x, j) => (x.tp === t ? [next[j]] : []));
      return mine.filter(Boolean).length / mine.length < PASS;
    });
    setFailed(low);
    if (low.length)
      setSt((p) => {
        const t = { ...p.t };
        low.forEach((i) => (t[`${dn}-${i}`] = false));
        return { ...p, t };
      });
  };

  return (
    <section className="st-topic st-boss" aria-labelledby={"quiz-" + dn}>
      <div className="st-topic__head">
        <h2 id={"quiz-" + dn}>Jefe final de S{dn}</h2>
        <span className="st-stars" aria-label={`Mejor resultado: ${stars(best)} de 3 estrellas`}>
          {"★".repeat(stars(best))}
          <span className="st-stars__off">{"★".repeat(3 - stars(best))}</span>
          {best != null && <span className="st-note"> mejor: {best}%</span>}
        </span>
      </div>
      {!available ? (
        <p className="st-note">
          Marca como «Dominado» los temas que creas que sabes y enfréntate al jefe: {BOSS_PER_TOPIC} preguntas al azar de
          cada tema más hasta 8 preguntas de examen que aún no has visto, una a una, con {BOSS_LIVES} vidas. 70% = ★, 85% = ★★, 100% = ★★★. Si un tema baja del {Math.round(PASS * 100)}%,
          pierde la marca.
        </p>
      ) : !items ? (
        <p className="st-row">
          <button className="st-btn st-btn--ink" onClick={begin}>
            Luchar contra el jefe
          </button>
        </p>
      ) : (
        <>
          <div className="st-boss__bar">
            <span className="st-lives" aria-label={`${Math.max(lives, 0)} vidas`}>
              {"♥".repeat(Math.max(lives, 0))}
              <span className="st-lives__off">{"♥".repeat(BOSS_LIVES - Math.max(lives, 0))}</span>
            </span>
            <span className="st-num">
              {Math.min(cur + 1, items.length)} / {items.length}
            </span>
            <span className="st-boss__hp" style={{ "--w": 1 - answered / items.length } as CSSProperties} aria-hidden />
          </div>
          {!over || ans[cur] != null ? (
            <Choice key={`${round}-${cur}`} stem={items[cur].stem} code={items[cur].code} o={items[cur].o} again={false} onAnswer={answer(cur)} />
          ) : null}
          {ans[cur] != null && !over && (
            <p className="st-row">
              <button className="st-btn st-btn--ink" onClick={() => setCur(cur + 1)}>
                Siguiente
              </button>
            </p>
          )}
          {over && (
            <div className={"st-try__result" + (won && pct >= PASS * 100 ? " is-ok" : " is-bad")}>
              <p>
                <b>{won ? (pct >= PASS * 100 ? `¡Jefe derrotado! ${"★".repeat(stars(pct))}` : "Has llegado al final, pero sin aprobar") : "Game over: sin vidas"}</b>
              </p>
              <p>
                {score} de {items.length} ({pct}%).
              </p>
              {won && failed.length > 0 && (
                <p>
                  Les he quitado la marca de «Dominado» a: {failed.map((i) => topics[i].t).join(", ")}. Repasa y vuelve a
                  intentarlo.
                </p>
              )}
              {!won && <p>Repasa los temas en los que has fallado y vuelve a intentarlo.</p>}
              <p className="st-row">
                <button className="st-btn" onClick={begin}>
                  Revancha
                </button>
              </p>
            </div>
          )}
        </>
      )}
    </section>
  );
}

/* ======================= Lessons: cards that move to the right ======================= */

type Card =
  | { k: "intro" }
  | { k: "point"; text: string; n: number; of: number }
  | { k: "code" }
  | { k: "fig"; g: Diagram }
  | { k: "ui"; name: string }
  | { k: "trap" }
  | { k: "quiz"; key: string; stem: string; code?: string; o: [string, string][]; bank: boolean }
  | { k: "lab" }
  | { k: "end" };

/** The cards of a topic: the teaching cards, then the questions, then the experiment. */
function cardsOf(dn: number, i: number, tp: FullTopic): Card[] {
  const teach: Card[] = [
    ...tp.b.map((text, n) => ({ k: "point" as const, text, n: n + 1, of: tp.b.length })),
    ...(tp.c ? [{ k: "code" as const }] : []),
    ...(tp.g ?? []).map((g) => ({ k: "fig" as const, g })),
    ...(MOCKS_OF[tp.t] ?? []).map((name) => ({ k: "ui" as const, name })),
    ...(tp.x?.length ? [{ k: "trap" as const }] : []),
  ];
  const quiz: Card[] = [
    ...(tp.r ?? []).map((c, j) => ({ k: "quiz" as const, key: `c-${dn}-${i}-${j}`, stem: c.q, code: c.code, o: c.o, bank: false })),
    ...checksOf(tp).map((qi) => ({ k: "quiz" as const, key: "q-" + qi, stem: Q[qi].q, code: Q[qi].code, o: Q[qi].o, bank: true })),
  ];
  // Everything is taught before the first question, so no question asks about a card still to come.
  const out: Card[] = [{ k: "intro" }, ...teach, ...quiz];
  if (tp.e) out.push({ k: "lab" });
  out.push({ k: "end" });
  return out;
}

/** A diagram card: the parts in English only, so the picture stays clean; translations on demand. */
function FigCard({ g }: { g: Diagram }) {
  const [tr, setTr] = useState(false);
  return (
    <div className={"ls-fig" + (tr ? " show-tr" : "")}>
      <div className="st-row ls-fig__top">
        <span className="ls-badge st-num">Picture it</span>
        <button className={"st-btn st-btn--sm" + (tr ? " is-on" : "")} aria-pressed={tr} onClick={() => setTr(!tr)}>
          {tr ? "Ocultar traducción" : "Ver traducción"}
        </button>
      </div>
      <Figure g={g} />
    </div>
  );
}

/** A recreated Databricks screen with its numbered notes. */
function MockCard({ name }: { name: string }) {
  const m = MOCKS[name];
  if (!m) return null;
  return (
    <figure className="st-ui">
      <figcaption className="st-ui__cap">
        <span>
          Así se ve en Databricks · <En s={m.t} />
        </span>
        <span className="st-ui__warn">Recreación simplificada; la interfaz real puede variar</span>
      </figcaption>
      <MockScreen name={name} />
      <ol>
        {m.notes.map((x, j) => (
          <li key={j}>
            <span>
              <T s={x} />
            </span>
          </li>
        ))}
      </ol>
    </figure>
  );
}

/** What the narrator says for a card: source strings, translated when spoken. */
function sayOf(c: Card, tp: FullTopic): string[] {
  switch (c.k) {
    case "intro":
      return [tp.t];
    case "point":
      return [c.text];
    case "fig": {
      const g = c.g;
      const parts =
        g.k === "flow" ? g.n.flatMap(([a, b]) => [a, b ?? ""]) :
        g.k === "tree" ? g.n.flatMap(([, a, b]) => [a, b ?? ""]) :
        g.k === "bars" ? g.n.flatMap(([a, , b]) => [a, b ?? ""]) :
        g.k === "compare" ? g.cols.flatMap(([h, pts]) => [h, ...pts]) : [];
      return [g.t, ...parts, g.note ?? ""].filter(Boolean);
    }
    case "ui":
      return MOCKS[c.name] ? [MOCKS[c.name].t, ...MOCKS[c.name].notes] : [];
    case "trap":
      return tp.x ?? [];
    case "quiz":
      return [c.stem];
    case "lab":
      return tp.e?.steps ?? [];
    default:
      return [];
  }
}

/** The narrator's switch, languages and speed. `onSay` replays the current text. */
function Narrator({ onSay }: { onSay?: () => void }) {
  const [v, setV] = useVoice();
  const missing = useMissingVoices(v.lang);
  if (!canSpeak()) return null;
  return (
    <div className="st-row ls-voice" role="group" aria-label="Narración">
      <button className={"st-btn st-btn--sm" + (v.on ? " is-on" : "")} aria-pressed={v.on} onClick={() => setV({ on: !v.on })} title="Leer en voz alta cada tarjeta">
        {v.on ? "🔊" : "🔈"}
      </button>
      {v.on && (
        <>
          <select className="st-sel" value={v.lang} onChange={(e) => setV({ lang: e.target.value as VoiceLang })} aria-label="Idioma de la voz">
            {VOICE_LANGS.map(([k, l]) => (
              <option key={k} value={k}>
                {l}
              </option>
            ))}
          </select>
          <select className="st-sel" value={v.rate} onChange={(e) => setV({ rate: Number(e.target.value) })} aria-label="Velocidad">
            {RATES.map((r) => (
              <option key={r} value={r}>
                {r}×
              </option>
            ))}
          </select>
          {missing.length > 0 && (
            <span className="ls-voice__warn" title={`Tu navegador no tiene voz en ${missing.join(" y ")}. Usa Edge (voces Natural) o instala el idioma en Windows: Configuración > Hora e idioma > Voz.`}>
              ⚠ sin voz {missing.join("/")}
            </span>
          )}
          {onSay && (
            <button className="st-btn st-btn--sm" onClick={onSay} aria-label="Repetir" title="Repetir">
              ↻
            </button>
          )}
        </>
      )}
    </div>
  );
}

const CONFETTI = Array.from({ length: 28 }, (_, k) => k);

function Lesson({ dn, i, st, setSt, onClose }: { dn: number; i: number; st: Progress; setSt: SetProgress; onClose: () => void }) {
  const play = useContext(PlayContext);
  const topics = topicsOf(dn);
  const tp = topics[i];
  const cards = useState(() => cardsOf(dn, i, tp))[0];
  const [at, setAt] = useState(0);
  const [answered, setAnswered] = useState<Record<number, boolean>>({});
  const startXp = useRef(st.g.xp);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const card = cards[at];
  const blocked = card.k === "quiz" && answered[at] == null;
  const quizzes = cards.flatMap((c, k) => (c.k === "quiz" ? [k] : []));
  const right = quizzes.filter((k) => answered[k]).length;
  const key = `${dn}-${i}`;
  const scene = SCENE_OF[tp.t] ?? "pipeline";
  const { dict } = useContext(LangContext);
  const [voice] = useVoice();
  const say = useCallback(() => {
    const items = sayOf(cards[at], tp).map((x) => trOf(dict, x));
    if (items.length) speak(linesOf(items, voice.lang), voice.rate);
    else stop();
  }, [at, cards, tp, dict, voice.lang, voice.rate]);
  useEffect(() => {
    if (voice.on) say();
  }, [voice.on, say]);
  useEffect(() => () => stop(), []);

  const go = useCallback(
    (to: number) => {
      if (to < 0 || to >= cards.length) return;
      if (to > at && cards[at].k === "quiz" && answered[at] == null) return;
      setAt(to);
    },
    [at, answered, cards],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") go(at + 1);
      else if (e.key === "ArrowLeft") go(at - 1);
      else if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [at, go, onClose]);

  useEffect(() => {
    document.body.classList.add("ls-open");
    return () => document.body.classList.remove("ls-open");
  }, []);

  const onTouchStart = (e: TouchEvent) => {
    if ((e.target as HTMLElement).closest(".st-code, .st-figtable")) return;
    touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  };
  const onTouchEnd = (e: TouchEvent) => {
    const t = touch.current;
    touch.current = null;
    if (!t) return;
    const dx = e.changedTouches[0].clientX - t.x;
    const dy = e.changedTouches[0].clientY - t.y;
    if (Math.abs(dx) < 60 || Math.abs(dy) > Math.abs(dx)) return;
    go(dx < 0 ? at + 1 : at - 1);
  };

  const next = topics[i + 1] ? `#estudiar-s${dn}-l${i + 1}` : null;

  const body = (c: Card, k: number) => {
    const on = k === at;
    switch (c.k) {
      case "intro":
        return (
          <div className="ls-intro">
            <Scene name={scene} play={on} />
            <p className="st-q__meta">
              S{dn} · Lesson {i + 1} of {topics.length}
            </p>
            <h2 className="ls-h">
              <T s={tp.t} />
            </h2>
            <p className="st-note">
              {tp.b.length} ideas · {(tp.g ?? []).length} diagramas · {quizzes.length} preguntas{tp.e ? " · 1 experimento" : ""}
            </p>
            <p className="ls-hint">Desliza o pulsa → para empezar</p>
          </div>
        );
      case "point":
        return (
          <div className="ls-point">
            <span className="ls-badge st-num">
              Key idea {c.n}/{c.of}
            </span>
            <div className="ls-point__art">
              <Scene name={scene} play={on} small />
            </div>
            <p className="ls-big">
              <T s={c.text} />
            </p>
          </div>
        );
      case "code":
        return (
          <div className="ls-point">
            <span className="ls-badge st-num">In code</span>
            <pre className="st-code ls-code">
              <code>{tp.c}</code>
            </pre>
          </div>
        );
      case "fig":
        return <FigCard g={c.g} />;
      case "ui":
        return (
          <div className="ls-fig">
            <MockCard name={c.name} />
          </div>
        );
      case "trap":
        return (
          <div className="ls-trap">
            <svg className="ls-warn" viewBox="0 0 60 54" aria-hidden="true">
              <path d="M30 4 L56 50 H4 Z" />
              <path d="M30 20 V34 M30 40 V42" />
            </svg>
            <h3 className="ls-h">Exam traps</h3>
            <ul className="st-list">
              {(tp.x ?? []).map((x, j) => (
                <li key={j} style={{ "--k": j } as CSSProperties}>
                  <T s={x} />
                </li>
              ))}
            </ul>
          </div>
        );
      case "quiz":
        return (
          <div className="ls-quiz">
            <span className="ls-badge st-num">{c.bank ? "Exam question" : "Predict what happens"}</span>
            <Choice
              stem={c.stem}
              code={c.code}
              o={c.o}
              again={false}
              onAnswer={(orig, ok) => {
                play.answer(c.key, orig, ok);
                setAnswered((a) => ({ ...a, [k]: ok }));
              }}
            />
          </div>
        );
      case "lab":
        return (
          <div className="ls-lab">
            <span className="ls-badge st-num">Try it in Databricks Free Edition</span>
            <Lab e={tp.e!} done={!!st.g.labs[`e-${dn}-${i}`]} onDone={() => play.lab(`e-${dn}-${i}`)} />
          </div>
        );
      case "end": {
        const xp = st.g.xp - startXp.current;
        return (
          <div className="ls-end">
            {on && (
              <div className="ls-confetti" aria-hidden="true">
                {CONFETTI.map((n) => (
                  <i key={n} style={{ "--n": n } as CSSProperties} />
                ))}
              </div>
            )}
            <Scene name={scene} play={on} />
            <h2 className="ls-h">Lesson complete</h2>
            <ul className="st-stats">
              <li>
                <b className="st-num">+{xp}</b> XP
              </li>
              <li>
                <b className="st-num">
                  {right}/{quizzes.length}
                </b>{" "}
                aciertos
              </li>
              <li>
                <b className="st-num">🔥 {st.g.streak}</b> racha
              </li>
            </ul>
            <div className="st-row ls-end__btns">
              <button className={"st-btn" + (st.t[key] ? " is-on" : "")} aria-pressed={!!st.t[key]} onClick={() => setSt((p) => ({ ...p, t: { ...p.t, [key]: !p.t[key] } }))}>
                {st.t[key] ? "Dominado ✓" : "Marcar como dominado"}
              </button>
              {next ? (
                <a className="st-btn st-btn--ink" href={next}>
                  Siguiente lección →
                </a>
              ) : (
                <a className="st-btn st-btn--ink" href={`#estudiar-s${dn}`} onClick={() => setTimeout(() => document.getElementById("quiz-" + dn)?.scrollIntoView({ behavior: "smooth" }), 50)}>
                  Al jefe final →
                </a>
              )}
              <button className="st-btn" onClick={onClose}>
                Volver al mapa
              </button>
            </div>
          </div>
        );
      }
    }
  };

  return (
    <div className="ls" role="dialog" aria-modal="true" aria-label={"Lesson: " + tp.t}>
      <div className="ls-top">
        <button className="st-btn st-btn--sm" onClick={onClose} aria-label="Cerrar lección">
          ✕
        </button>
        <ol className="ls-dots" aria-label={`Tarjeta ${at + 1} de ${cards.length}`}>
          {cards.map((c, k) => (
            <li key={k} className={(k < at ? "is-done" : k === at ? "is-at" : "") + (c.k === "quiz" ? " is-q" : "") + (answered[k] === false ? " is-bad" : "")} />
          ))}
        </ol>
        <Narrator onSay={say} />
        <span className="st-num ls-count">
          {at + 1}/{cards.length}
        </span>
      </div>
      <div className="ls-view" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
        <div className="ls-track" style={{ "--at": at } as CSSProperties}>
          {cards.map((c, k) => (
            <section key={k} className={"ls-card" + (k === at ? " is-on" : "")} aria-hidden={k !== at} inert={k !== at}>
              <div className="ls-card__in">{body(c, k)}</div>
            </section>
          ))}
        </div>
      </div>
      <div className="ls-bottom">
        <button className="st-btn" onClick={() => go(at - 1)} disabled={at === 0}>
          ←
        </button>
        {card.k === "end" ? (
          <button className="st-btn st-btn--ink" onClick={onClose}>
            Terminar
          </button>
        ) : (
          <button className={"st-btn st-btn--ink" + (card.k === "quiz" && answered[at] != null ? (answered[at] ? " ls-ok" : " ls-bad") : "")} onClick={() => go(at + 1)} disabled={blocked}>
            {blocked ? "Responde para seguir" : at === 0 ? "Empezar →" : "Siguiente →"}
          </button>
        )}
      </div>
    </div>
  );
}

/** The domain as a path of lessons, left to right, ending in the boss. */
function LessonMap({ dn, st }: { dn: number; st: Progress }) {
  const topics = topicsOf(dn);
  return (
    <div className="lm" role="list" aria-label="Lecciones del dominio">
      {topics.map((tp, i) => {
        const keys = [...checksOf(tp).map((qi) => "q-" + qi), ...(tp.r ?? []).map((_, j) => `c-${dn}-${i}-${j}`)];
        const won = keys.filter((k) => st.g.w[k]).length;
        const mastered = !!st.t[`${dn}-${i}`];
        return (
          <a key={i} role="listitem" className={"lm-node" + (mastered ? " is-done" : won ? " is-started" : "")} href={`#estudiar-s${dn}-l${i}`} style={{ "--k": i } as CSSProperties}>
            <span className="lm-node__n st-num">{mastered ? "✓" : i + 1}</span>
            <Scene name={SCENE_OF[tp.t] ?? "pipeline"} small />
            <span className="lm-node__t">
              <En s={tp.t} />
            </span>
            <span className="lm-node__bar" style={{ "--w": keys.length ? won / keys.length : 0 } as CSSProperties} aria-hidden />
            <span className="st-note st-num">
              {won}/{keys.length} · {mastered ? "Repasar" : won ? "Continuar" : "Empezar"}
            </span>
          </a>
        );
      })}
      <a className="lm-node lm-boss" role="listitem" href={`#estudiar-s${dn}`} onClick={(e) => {
        e.preventDefault();
        document.getElementById("quiz-" + dn)?.scrollIntoView({ behavior: "smooth" });
      }} style={{ "--k": topics.length } as CSSProperties}>
        <span className="lm-node__n st-num">👑</span>
        <span className="lm-node__t">Jefe final</span>
        <span className="st-stars">
          {"★".repeat(stars(st.g.boss[dn]))}
          <span className="st-stars__off">{"★".repeat(3 - stars(st.g.boss[dn]))}</span>
        </span>
      </a>
    </div>
  );
}

/** Reads a whole topic of the notes aloud: title, key points and traps. */
function ListenTopic({ tp }: { tp: FullTopic }) {
  const { dict } = useContext(LangContext);
  const [v] = useVoice();
  const [on, setOn] = useState(false);
  useEffect(() => () => void (on && stop()), [on]);
  if (!canSpeak()) return null;
  const play = () => {
    if (on) return (stop(), setOn(false));
    const items = [tp.t, ...tp.b, ...(tp.x ?? [])].map((x) => trOf(dict, x));
    setOn(true);
    speak(linesOf(items, v.lang), v.rate, () => setOn(false));
  };
  return (
    <button className={"st-btn st-btn--sm" + (on ? " is-on" : "")} aria-pressed={on} onClick={play}>
      {on ? "■ Parar" : "▶ Escuchar"}
    </button>
  );
}

type Show = { es: boolean; ro: boolean };

function Study({
  view,
  st,
  setSt,
  practice,
  show,
  setShow,
}: {
  view: string;
  st: Progress;
  setSt: SetProgress;
  practice: (n: number) => void;
  show: Show;
  setShow: (s: Show) => void;
}) {
  const match = /^estudiar-s(\d+)(?:-l(\d+))?$/.exec(view);
  const n = match ? Number(match[1]) : 1;
  const d = domain(n);
  const topics = topicsOf(d.n);
  const lesson = match?.[2] != null && topics[Number(match[2])] ? Number(match[2]) : null;
  const [notes, setNotes] = useState(false);
  const toggle = (key: string) => setSt({ ...st, t: { ...st.t, [key]: !st.t[key] } });
  const pct = (m: number) => {
    const list = STUDY[m] ?? [];
    return list.length ? Math.round((list.filter((_, i) => st.t[`${m}-${i}`]).length / list.length) * 100) : 0;
  };
  const total = DOM.reduce((a, x) => a + (STUDY[x.n]?.length ?? 0), 0);
  const done = DOM.reduce((a, x) => a + (STUDY[x.n] ?? []).filter((_, i) => st.t[`${x.n}-${i}`]).length, 0);
  const last = DOM[DOM.length - 1].n;

  return (
    <main className="st-wrap st-main st-study">
      <nav className="st-doms" aria-label="Dominios">
        <p className="st-note">
          Temas dominados: {done} de {total}
        </p>
        <ol>
          {DOM.map((x) => (
            <li key={x.n}>
              <a href={"#estudiar-s" + x.n} aria-current={x.n === d.n ? "page" : undefined}>
                <span className="st-num">S{x.n}</span>
                <span className="st-doms__name">{x.es}</span>
                <span className="st-num st-doms__pct">
                  {stars(st.g.boss[x.n]) > 0 && <span className="st-stars">{"★".repeat(stars(st.g.boss[x.n]))} </span>}
                  {pct(x.n)}%
                </span>
              </a>
            </li>
          ))}
        </ol>
      </nav>

      <div className="st-study__body">
        <header>
          <p className="st-q__meta">
            {d.w ? `Sección ${d.n}: ${d.w}% del examen, ${d.q} preguntas` : "Fase previa: lo que el Professional da por sabido (no entra en el simulador)"}
          </p>
          <h1 className="st-title st-title--sm">{d.en}</h1>
          <LessonMap dn={d.n} st={st} />
          <p className="st-lead">
            {d.es}. Recorre el camino de izquierda a derecha: cada lección son tarjetas que pasas deslizando, con
            dibujos, diagramas que se construyen solos y preguntas por el camino. Al final, el jefe.
          </p>
          <div className="st-row st-langs" role="group" aria-label="Traducciones bajo el inglés">
            <span className="st-note">El examen es en inglés. Debajo:</span>
            <button className={"st-btn st-btn--sm" + (show.es ? " is-on" : "")} aria-pressed={show.es} onClick={() => setShow({ ...show, es: !show.es })}>
              Español
            </button>
            <button className={"st-btn st-btn--sm" + (show.ro ? " is-on" : "")} aria-pressed={show.ro} onClick={() => setShow({ ...show, ro: !show.ro })}>
              Română
            </button>
          </div>
          <div className="st-row">
            <button className="st-btn st-btn--ink" onClick={() => practice(d.n)}>
              Practicar S{d.n} ({byDomain(d.n).length} preguntas)
            </button>
            {d.n > DOM[0].n && (
              <a className="st-btn" href={"#estudiar-s" + (d.n - 1)}>
                Anterior: S{d.n - 1}
              </a>
            )}
            {d.n < last && (
              <a className="st-btn" href={"#estudiar-s" + (d.n + 1)}>
                Siguiente: S{d.n + 1}
              </a>
            )}
          </div>
        </header>

        <p className="st-row">
          <button className={"st-btn st-btn--sm" + (notes ? " is-on" : "")} aria-pressed={notes} onClick={() => setNotes(!notes)}>
            {notes ? "Ocultar modo apuntes" : "Modo apuntes: todo en una página para repasar"}
          </button>
        </p>

        {notes && topics.map((tp, i) => {
          const key = `${d.n}-${i}`;
          return (
            <section className="st-topic" key={key} aria-labelledby={"t-" + key}>
              <div className="st-topic__head">
                <h2 id={"t-" + key}>
                  <T s={tp.t} />
                </h2>
                <ListenTopic tp={tp} />
                <label className="st-check">
                  <input type="checkbox" checked={!!st.t[key]} onChange={() => toggle(key)} />
                  Dominado
                </label>
              </div>
              <ul className="st-list">
                {tp.b.map((b, j) => (
                  <li key={j}>
                    <T s={b} />
                  </li>
                ))}
              </ul>
              {tp.c && (
                <pre className="st-code">
                  <code>{tp.c}</code>
                </pre>
              )}
              {tp.g?.map((g, j) => <Figure key={j} g={g} />)}
              {(MOCKS_OF[tp.t] ?? []).map((m) => (
                <MockCard key={m} name={m} />
              ))}
              {tp.x && (
                <div className="st-trap">
                  <h3>Trampas de examen</h3>
                  <ul className="st-list">
                    {tp.x.map((x, j) => (
                      <li key={j}>
                        <T s={x} />
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <p className="st-links">
                {tp.l.map(([label, u], j) => (
                  <Out key={j} href={u}>
                    {label}
                  </Out>
                ))}
                <a href={searchUrl(tp.s)} target="_blank" rel="noopener noreferrer">
                  Buscar en la documentación
                </a>
              </p>
              <TopicPractice dn={d.n} i={i} tp={tp} st={st} />
            </section>
          );
        })}
        <DomainQuiz key={d.n} dn={d.n} st={st} setSt={setSt} />
        {lesson != null && (
          <Lesson key={`${d.n}-${lesson}`} dn={d.n} i={lesson} st={st} setSt={setSt} onClose={() => (location.hash = "#estudiar-s" + d.n)} />
        )}
        <p className="st-note">
          Los enlaces van a docs.databricks.com, versión AWS (las rutas de Azure y GCP son equivalentes). Si una página se
          ha movido, usa «Buscar en la documentación».
        </p>
      </div>
    </main>
  );
}

function Resources() {
  return (
    <main className="st-wrap st-main">
      <h1 className="st-title st-title--sm">Recursos y fuentes fiables</h1>
      <p className="st-lead">
        La documentación oficial y Databricks Academy mandan. Blogs, foros o respuestas de IA (este simulador incluido)
        pueden usar nombres o comportamientos desactualizados: contrástalos siempre.
      </p>
      <ul className="st-res">
        {OFFICIAL.map(([title, text, u]) => (
          <li key={u + title} className="st-sheet">
            <h2>
              <Out href={u}>{title}</Out>
            </h2>
            <p>{text}</p>
          </li>
        ))}
      </ul>

      <section className="st-block" aria-labelledby="renames-title">
        <h2 id="renames-title">Nombres que han cambiado</h2>
        <p className="st-note">Los nombres antiguos salen como distractores en las respuestas.</p>
        <ul className="st-renames">
          {RENAMES.map(([old, current]) => (
            <li key={old}>
              <s>{old}</s>
              <b>{current}</b>
            </li>
          ))}
        </ul>
      </section>

      <section className="st-block" aria-labelledby="docs-title">
        <h2 id="docs-title">Documentación por dominio</h2>
        {DOM.map((d) => (
          <div className="st-docs" key={d.n}>
            <h3>
              <a href={"#estudiar-s" + d.n}>
                S{d.n} {d.en}
              </a>{" "}
              <span className="st-num">{d.w}%</span>
            </h3>
            <p className="st-links">
              {(STUDY[d.n] ?? []).flatMap((t) => t.l).map(([label, u], j) => (
                <Out key={j} href={u}>
                  {label}
                </Out>
              ))}
            </p>
          </div>
        ))}
      </section>

      <section className="st-block" aria-labelledby="ai-title">
        <h2 id="ai-title">Estudiar con una IA sin caer en información vieja</h2>
        <ul className="st-list">
          <li>Al empezar cada sesión, dale la guía del examen y la tabla de nombres que han cambiado.</li>
          <li>Pide siempre la URL de docs.databricks.com de cada afirmación. Si no la da, está adivinando.</li>
          <li>
            Sigue el ciclo de cinco pasos por sección: orientarte, diagnosticar con 10 preguntas, profundizar, practicar
            y reparar (cada fallo explicado y una pregunta nueva sobre el mismo concepto).
          </li>
          <li>Ejecuta cada fragmento de código en Free Edition. Solo leer no basta para aprobar.</li>
        </ul>
      </section>
    </main>
  );
}

function Plan({ st, setSt }: { st: Progress; setSt: (p: Progress) => void }) {
  const toggle = (group: "p" | "l", i: number) => setSt({ ...st, [group]: { ...st[group], [i]: !st[group][i] } });
  return (
    <main className="st-wrap st-main">
      <h1 className="st-title st-title--sm">Plan hasta el examen</h1>
      <p className="st-lead">Del 10 de diciembre al examen, hacia el 9 de enero: primero la fase 0, después los dominios por su peso en el examen y la última semana y media, simulacros. Marca cada bloque al terminarlo.</p>

      <section className="st-block" aria-labelledby="blocks-title">
        <div className="st-block__head">
          <h2 id="blocks-title">Bloques</h2>
          <span className="st-num">
            {PLAN.filter((_, i) => st.p[i]).length}/{PLAN.length}
          </span>
        </div>
        <ol className="st-plan">
          {PLAN.map(([days, text, n], i) => (
            <li key={days}>
              <label className="st-check st-check--row">
                <input type="checkbox" checked={!!st.p[i]} onChange={() => toggle("p", i)} />
                <span>
                  <span className="st-num st-plan__days">{days}</span>
                  {text}
                </span>
              </label>
              <a href={n >= 0 ? "#estudiar-s" + n : "#inicio"}>{n >= 0 ? `Ir a S${n}` : "Simulador"}</a>
            </li>
          ))}
        </ol>
      </section>

      <section className="st-block" aria-labelledby="labs-title">
        <div className="st-block__head">
          <h2 id="labs-title">8 laboratorios en Free Edition</h2>
          <span className="st-num">
            {LABS.filter((_, i) => st.l[i]).length}/{LABS.length}
          </span>
        </div>
        <ol className="st-plan">
          {LABS.map((text, i) => (
            <li key={i}>
              <label className="st-check st-check--row">
                <input type="checkbox" checked={!!st.l[i]} onChange={() => toggle("l", i)} />
                <span>
                  <span className="st-num st-plan__days">Lab {i + 1}</span>
                  {text}
                </span>
              </label>
            </li>
          ))}
        </ol>
      </section>
    </main>
  );
}

const readView = () => {
  const v = location.hash.replace(/^#/, "");
  return v === "inicio" ? "" : v;
};

function App() {
  const [s, setS] = useState<Session | null>(() => {
    const saved = load<Session>(SESSION_KEY);
    return saved?.items?.every((it) => Q[it.i] && it.p.length === Q[it.i].o.length) ? saved : null;
  });
  const [view, setView] = useState(readView);
  const [st, setSt] = useState<Progress>(() => {
    const saved = { t: {}, p: {}, l: {}, r: {}, a: {}, ...load<Partial<Progress>>(PROGRESS_KEY) };
    return { ...saved, g: saved.g ?? newGame(saved.r) };
  });
  const [toasts, setToasts] = useState<Toast[]>([]);
  const toastId = useRef(0);
  const notify = (events: GameEvent[]) => {
    for (const e of events) {
      const id = ++toastId.current;
      setToasts((l) => [...l.slice(-3), { id, e }]);
      setTimeout(() => setToasts((l) => l.filter((t) => t.id !== id)), e.kind === "xp" ? 1800 : 3500);
    }
  };
  // Several game actions can happen in one click (a boss's last answer and its result), so each
  // one starts from the latest game, not from this render's.
  const live = useRef({ g: st.g, r: st.r });
  const ctx = (): Ctx => ({ keysByDomain: KEYS_BY_DOMAIN, r: live.current.r });
  const commit = (res: { g: Game; events: GameEvent[] }, extra?: (p: Progress) => Partial<Progress>) => {
    live.current.g = res.g;
    setSt((p) => ({ ...p, ...extra?.(p), g: res.g }));
    notify(res.events);
  };
  const play: Play = {
    answer: (key, orig, ok) => {
      live.current.r = { ...live.current.r, [key]: ok };
      commit(gameAnswer(live.current.g, key, ok, ctx()), (p) => ({ r: { ...p.r, [key]: ok }, a: { ...p.a, [key]: orig } }));
    },
    lab: (key) => commit(gameLab(live.current.g, key, ctx())),
    boss: (dn, pct) => commit(gameBoss(live.current.g, dn, pct, ctx())),
  };
  const [show, setShow] = useState<{ es: boolean; ro: boolean }>(() => ({ es: true, ro: true, ...load<{ es: boolean; ro: boolean }>(LANGS_KEY) }));
  const [dict, setDict] = useState<Dict | null>(null);
  useEffect(() => store(LANGS_KEY, show), [show]);
  useEffect(() => {
    if (dict) return;
    let live = true;
    loadDict().then((d) => live && setDict(d), () => {});
    return () => {
      live = false;
    };
  }, [dict]);
  const langs: Langs = { dict, ...show };

  useEffect(() => store(SESSION_KEY, s), [s]);
  useEffect(() => store(PROGRESS_KEY, st), [st]);
  useEffect(() => {
    const onHash = () => {
      setView(readView());
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  const start = (mode: Mode, dom?: number) => {
    setS(build(mode, dom));
    if (location.hash) history.replaceState(null, "", location.pathname);
    setView("");
    window.scrollTo(0, 0);
  };
  const finish = useCallback(() => {
    setS((p) => {
      if (!p || p.done) return p;
      remember(p);
      return { ...p, done: true, finishedAt: Date.now() };
    });
    window.scrollTo(0, 0);
  }, []);

  if (s && !s.done)
    return (
      <LangContext.Provider value={langs}>
        <Exam s={s} set={setS} finish={finish} />
      </LangContext.Provider>
    );

  let body: ReactNode;
  if (view.startsWith("estudiar"))
    body = <Study view={view} st={st} setSt={setSt} practice={(n) => start("dom", n)} show={show} setShow={setShow} />;
  else if (view === "recursos") body = <Resources />;
  else if (view === "plan") body = <Plan st={st} setSt={setSt} />;
  else if (view === "logros") body = <Achievements st={st} />;
  else if (!s) body = <Home onStart={start} />;
  else body = <Results s={s} home={() => setS(null)} again={() => start(s.mode, s.dom)} />;

  return (
    <LangContext.Provider value={langs}>
      <PlayContext.Provider value={play}>
      <Header view={view} />
      <Hud g={st.g} />
      {body}
      <TabBar view={view} />
      <Toasts list={toasts} />
      <footer className="st-wrap st-foot">
        <p>Práctica no oficial. El progreso se guarda solo en este navegador.</p>
      </footer>
      </PlayContext.Provider>
    </LangContext.Provider>
  );
}

// Installed on the home screen it works offline too (the worker caches the page and its files).
if ("serviceWorker" in navigator && location.protocol !== "file:") {
  window.addEventListener("load", () => void navigator.serviceWorker.register("/estudio/databricks/sw.js").catch(() => {}));
}

const root = document.getElementById("study-root");
if (root) {
  createRoot(root).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}
