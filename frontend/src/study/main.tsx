// A private study page (/estudio/databricks/, not linked from the site and not indexed): an exam
// simulator for Databricks Data Engineer Professional, notes per domain, sources and a 21-day
// plan. Made for a phone first, in the site's paper, ink and highlighters. Progress stays in the
// browser (localStorage), so each person who opens the link keeps their own. Data: ./data.ts.
import {
  Fragment,
  StrictMode,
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
import { LangContext, loadDict, useTr, type Dict, type Langs } from "./i18n";
import { PRACTICE } from "./practice";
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

function build(mode: Mode, dom?: number): Session {
  let idx: number[];
  if (mode === "exam") idx = shuffle(Q.map((_, i) => i));
  else if (mode === "quick") {
    const q = quotas(15);
    idx = shuffle(DOM.flatMap((d) => shuffle(byDomain(d.n)).slice(0, q[d.n])));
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

function Home({ onStart }: { onStart: (mode: Mode, dom?: number) => void }) {
  const [dom, setDom] = useState(1);
  return (
    <main className="st-wrap st-main">
      <h1 className="st-title">Data Engineer Professional</h1>
      <p className="st-lead">
        60 preguntas originales con los 9 dominios y los pesos de la guía del examen. Los enunciados están en inglés,
        como en el examen, con traducción y explicaciones en español.
      </p>

      <div className="st-modes">
        <button className="st-sheet st-mode" onClick={() => onStart("exam")}>
          <span className="st-mode__fig">60</span>
          <span className="st-mode__name">Examen</span>
          <span className="st-mode__note">
            Las 60 preguntas en {EXAM_MINUTES} minutos, como el real. Se corrige al entregar.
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
                  S{d.n} {d.es} ({d.q})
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
        ¿Primero quieres estudiar? Tienes <a href="#estudiar-s1">apuntes por dominio</a>, con la sintaxis clave y las
        trampas típicas, y un <a href="#plan">plan de 21 días</a>.
      </p>

      <section className="st-block" aria-labelledby="weights-title">
        <h2 id="weights-title">Pesos del examen</h2>
        <ol className="st-weights">
          {DOM.map((d) => (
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
            {q.q}
          </p>
          {q.code && (
            <pre className="st-code">
              <code>{q.code}</code>
            </pre>
          )}
          {translated && (
            <>
              <p className="st-q__es" lang="es">
                {q.es}
              </p>
              {dict?.[q.q]?.ro && (
                <p className="st-q__es" lang="ro">
                  {dict[q.q].ro}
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
                      <span className="st-opt__text">{q.o[orig][0]}</span>
                      {shown && (
                        <span className="st-opt__why" lang="es">
                          {q.o[orig][1]}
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
              <b>Qué evalúa:</b> {q.k}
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
        {q.q}
      </p>
      {q.code && (
        <pre className="st-code">
          <code>{q.code}</code>
        </pre>
      )}
      <details className="st-details">
        <summary>Traducción</summary>
        <p className="st-q__es">{q.es}</p>
      </details>
      <ol className="st-opts">
        {item.p.map((orig, pos) => (
          <li key={pos}>
            <div className={"st-opt" + (orig === 0 ? " is-ok" : chosen === pos ? " is-bad" : "")}>
              <span className="st-opt__l">{LETTERS[pos]}</span>
              <span className="st-opt__t">
                <span className="st-opt__text" lang="en">
                  {q.o[orig][0]}
                </span>
                {chosen === pos && <b className="st-opt__mine"> (tu respuesta)</b>}
                <span className="st-opt__why">{q.o[orig][1]}</span>
              </span>
            </div>
          </li>
        ))}
      </ol>
      <p className="st-concept">
        <b>Qué evalúa:</b> {q.k}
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

/** One multiple-choice check answered in place: options shuffled, every reason shown on answering. */
function Choice({
  stem,
  code,
  o,
  onAnswer,
  again = true,
}: {
  stem: string;
  code?: string;
  o: [string, string][];
  onAnswer?: (ok: boolean) => void;
  again?: boolean;
}) {
  const [order, setOrder] = useState(() => shuffle(o.map((_, k) => k)));
  const [chosen, setChosen] = useState<number | null>(null);
  const pick = (pos: number) => {
    if (chosen != null) return;
    setChosen(pos);
    onAnswer?.(order[pos] === 0);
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
function Lab({ e }: { e: Experiment }) {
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
          <li key={j}>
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
          <li key={j} className={depth ? undefined : "is-root"} style={{ "--depth": depth } as CSSProperties}>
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
          <li key={j}>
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
              <tr key={j} className={g.hl?.includes(j) ? "is-hl" : undefined}>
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
          <div key={j}>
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
function TopicPractice({ dn, i, tp, st, setSt }: { dn: number; i: number; tp: FullTopic; st: Progress; setSt: SetProgress }) {
  const [missed, setMissed] = useState(false);
  const checks = checksOf(tp);
  const keys = [...checks.map((qi) => "q-" + qi), ...(tp.r ?? []).map((_, j) => `c-${dn}-${i}-${j}`)];
  if (!keys.length && !tp.e) return null;
  const right = keys.filter((k) => st.r[k]).length;
  const record = (key: string) => (ok: boolean) => {
    setSt((p) => ({ ...p, r: { ...p.r, [key]: ok } }));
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
            <Choice key={qi} stem={Q[qi].q} code={Q[qi].code} o={Q[qi].o} onAnswer={record("q-" + qi)} />
          ))}
        </>
      )}
      {tp.r && (
        <>
          <h3>Predice qué pasa</h3>
          {tp.r.map((c, j) => (
            <Choice key={j} stem={c.q} code={c.code} o={c.o} onAnswer={record(`c-${dn}-${i}-${j}`)} />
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
          <Lab e={tp.e} />
        </>
      )}
    </div>
  );
}

type QuizItem = { tp: number; stem: string; code?: string; o: [string, string][]; key: string };

/** A short test over the topics of a domain marked as mastered. A topic under the pass mark loses the mark. */
function DomainQuiz({ dn, st, setSt }: { dn: number; st: Progress; setSt: SetProgress }) {
  const topics = topicsOf(dn);
  const pool = (): QuizItem[] =>
    shuffle(
      topics.flatMap((tp, i) =>
        st.t[`${dn}-${i}`]
          ? [
              ...checksOf(tp).map((qi) => ({ tp: i, stem: Q[qi].q, code: Q[qi].code, o: Q[qi].o, key: "q-" + qi })),
              ...(tp.r ?? []).map((c, j) => ({ tp: i, stem: c.q, code: c.code, o: c.o, key: `c-${dn}-${i}-${j}` })),
            ]
          : [],
      ),
    );
  const available = topics.some((tp, i) => st.t[`${dn}-${i}`] && (checksOf(tp).length || tp.r?.length));
  const [items, setItems] = useState<QuizItem[] | null>(null);
  const [round, setRound] = useState(0);
  const [ans, setAns] = useState<Record<number, boolean>>({});
  const [failed, setFailed] = useState<number[]>([]);

  const begin = () => {
    setItems(pool());
    setAns({});
    setFailed([]);
    setRound((r) => r + 1);
  };
  const answer = (k: number) => (ok: boolean) => {
    if (!items) return;
    const next = { ...ans, [k]: ok };
    setAns(next);
    if (Object.keys(next).length < items.length) return;
    const low = [...new Set(items.map((x) => x.tp))].filter((t) => {
      const mine = items.flatMap((x, j) => (x.tp === t ? [next[j]] : []));
      return mine.filter(Boolean).length / mine.length < PASS;
    });
    setFailed(low);
    setSt((p) => {
      const t = { ...p.t };
      low.forEach((i) => (t[`${dn}-${i}`] = false));
      const r = { ...p.r };
      items.forEach((x, j) => (r[x.key] = next[j]));
      return { ...p, t, r };
    });
  };

  const done = items != null && Object.keys(ans).length === items.length;
  const score = Object.values(ans).filter(Boolean).length;

  return (
    <section className="st-topic st-quiz" aria-labelledby={"quiz-" + dn}>
      <h2 id={"quiz-" + dn}>Examen rápido de lo que has estudiado</h2>
      {!available ? (
        <p className="st-note">
          Marca como «Dominado» los temas con preguntas o retos y aquí te examino de ellos. Si un tema baja del{" "}
          {Math.round(PASS * 100)}%, le quito la marca.
        </p>
      ) : !items ? (
        <p className="st-row">
          <button className="st-btn st-btn--ink" onClick={begin}>
            Empezar examen rápido
          </button>
        </p>
      ) : (
        <>
          <p className="st-note">
            {Object.keys(ans).length} de {items.length} respondidas
          </p>
          {items.map((x, j) => (
            <Choice key={`${round}-${j}`} stem={x.stem} code={x.code} o={x.o} again={false} onAnswer={answer(j)} />
          ))}
          {done && (
            <div className={"st-try__result" + (score / items.length >= PASS ? " is-ok" : " is-bad")}>
              <p>
                <b>
                  Nota: {score} de {items.length} ({Math.round((score / items.length) * 100)}%)
                </b>
              </p>
              {failed.length > 0 ? (
                <p>
                  Les he quitado la marca de «Dominado» a: {failed.map((i) => topics[i].t).join(", ")}. Repasa y vuelve a
                  intentarlo.
                </p>
              ) : (
                <p>Todos los temas siguen como dominados.</p>
              )}
              <p className="st-row">
                <button className="st-btn" onClick={begin}>
                  Repetir con otro orden
                </button>
              </p>
            </div>
          )}
        </>
      )}
    </section>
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
  const match = /^estudiar-s(\d+)$/.exec(view);
  const n = match ? Number(match[1]) : 1;
  const d = domain(n);
  const topics = topicsOf(d.n);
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
                <span className="st-num st-doms__pct">{pct(x.n)}%</span>
              </a>
            </li>
          ))}
        </ol>
      </nav>

      <div className="st-study__body">
        <header>
          <p className="st-q__meta">
            Sección {d.n}: {d.w}% del examen, {d.q} preguntas
          </p>
          <h1 className="st-title st-title--sm">{d.en}</h1>
          <p className="st-lead">
            {d.es}. Lee cada tema, abre la documentación enlazada para ampliar y márcalo como dominado cuando puedas
            explicarlo sin mirar.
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
              Practicar S{d.n} ({d.q} preguntas)
            </button>
            {d.n > 1 && (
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

        {topics.map((tp, i) => {
          const key = `${d.n}-${i}`;
          return (
            <section className="st-topic" key={key} aria-labelledby={"t-" + key}>
              <div className="st-topic__head">
                <h2 id={"t-" + key}>
                  <T s={tp.t} />
                </h2>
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
              <TopicPractice dn={d.n} i={i} tp={tp} st={st} setSt={setSt} />
            </section>
          );
        })}
        <DomainQuiz key={d.n} dn={d.n} st={st} setSt={setSt} />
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
      <h1 className="st-title st-title--sm">Plan de estudio de 21 días</h1>
      <p className="st-lead">Marca cada bloque y cada laboratorio al terminarlo. El progreso se guarda en este navegador.</p>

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
              <a href={n ? "#estudiar-s" + n : "#inicio"}>{n ? `Ir a S${n}` : "Simulador"}</a>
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
  const [st, setSt] = useState<Progress>(() => ({ t: {}, p: {}, l: {}, r: {}, ...load<Partial<Progress>>(PROGRESS_KEY) }));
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
    setS((p) => (p && !p.done ? { ...p, done: true, finishedAt: Date.now() } : p));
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
  else if (!s) body = <Home onStart={start} />;
  else body = <Results s={s} home={() => setS(null)} again={() => start(s.mode, s.dom)} />;

  return (
    <LangContext.Provider value={langs}>
      <Header view={view} />
      {body}
      <footer className="st-wrap st-foot">
        <p>Práctica no oficial. El progreso se guarda solo en este navegador.</p>
      </footer>
    </LangContext.Provider>
  );
}

const root = document.getElementById("study-root");
if (root) {
  createRoot(root).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}
