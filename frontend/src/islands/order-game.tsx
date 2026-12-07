// The order game on Projects, after the pipeline: the visitor buys a week of stock for three SKUs
// under the kind of rules the purchase optimizer works with (delivery days, whole pallets, a
// minimum per truck), then compares the order with the cheapest one. The numbers are toys: keep
// TRUCK, HOLD, LOST and MIN in step with the rules written in templates/**/pages/projects.html.
// The toy is small enough to try every order (9^6 = 531,441), so its optimizer is a plain
// exhaustive search, done once per week in a few milliseconds.
import { useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import { pageLang, words } from "../core/i18n";

// Costs in cents, so sums stay exact.
const TRUCK = 4000;
const HOLD = 10;
const LOST = 200;
const MIN = 4;
const MAX = 8;
const DAYS = 7;
const DELIVERY = [0, 3]; // Monday and Thursday, first thing in the morning
const SHAPE = [0.9, 0.85, 0.95, 1.05, 1.3, 1.45, 0.5];
const CATALOG = [
  { code: "A-1043", per: 40, base: 16 },
  { code: "B-2210", per: 24, base: 11 },
  { code: "C-0871", per: 60, base: 27 },
];

type Sku = { code: string; per: number; demand: number[]; stock: number };
type Plan = number[][]; // pallets per SKU and delivery
type Run = { start: number[]; end: number[]; lost: number[]; held: number; lostTotal: number };

function random(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** One week: each SKU's daily forecast and what is on the shelf on Monday morning. */
function week(seed: number): Sku[] {
  const r = random(seed * 7919 + 17);
  const between = (lo: number, hi: number) => lo + (hi - lo) * r();
  return CATALOG.map(({ code, per, base }) => {
    const level = base * between(0.8, 1.25);
    const demand = SHAPE.map((k) => Math.max(1, Math.round(level * k * between(0.8, 1.2))));
    const stock = Math.round((demand[0] + demand[1] + demand[2]) * between(0.15, 1.3));
    return { code, per, demand, stock };
  });
}

/** A SKU through the week: deliveries arrive in the morning, the forecast sells what it can. */
function run(sku: Sku, order: number[]): Run {
  let s = sku.stock;
  let held = 0;
  let lostTotal = 0;
  const start: number[] = [];
  const end: number[] = [];
  const lost: number[] = [];
  for (let d = 0; d < DAYS; d++) {
    const i = DELIVERY.indexOf(d);
    if (i >= 0) s += order[i] * sku.per;
    start.push(s);
    const sold = Math.min(s, sku.demand[d]);
    lost.push(sku.demand[d] - sold);
    lostTotal += sku.demand[d] - sold;
    s -= sold;
    end.push(s);
    held += s;
  }
  return { start, end, lost, held, lostTotal };
}

function score(skus: Sku[], plan: Plan) {
  const runs = skus.map((sku, i) => run(sku, plan[i]));
  const loads = DELIVERY.map((_, i) => plan.reduce((n, p) => n + p[i], 0));
  const trucks = loads.filter((n) => n > 0).length;
  const held = runs.reduce((n, r) => n + r.held, 0);
  const lost = runs.reduce((n, r) => n + r.lostTotal, 0);
  const valid = loads.every((n) => n === 0 || n >= MIN);
  return { runs, loads, trucks, held, lost, valid, total: trucks * TRUCK + held * HOLD + lost * LOST };
}

/** The cheapest order that respects the minimum, by trying every one. */
function cheapest(skus: Sku[]) {
  const K = MAX + 1;
  const table = skus.map((sku) => {
    const t = new Float64Array(K * K);
    for (let m = 0; m < K; m++)
      for (let u = 0; u < K; u++) {
        const r = run(sku, [m, u]);
        t[m * K + u] = r.held * HOLD + r.lostTotal * LOST;
      }
    return t;
  });
  const [ta, tb, tc] = table;
  let best = Infinity;
  let pick = [0, 0, 0];
  for (let a = 0; a < K * K; a++)
    for (let b = 0; b < K * K; b++)
      for (let c = 0; c < K * K; c++) {
        const mon = ((a / K) | 0) + ((b / K) | 0) + ((c / K) | 0);
        const thu = (a % K) + (b % K) + (c % K);
        if ((mon > 0 && mon < MIN) || (thu > 0 && thu < MIN)) continue;
        const cost = ta[a] + tb[b] + tc[c] + ((mon > 0 ? 1 : 0) + (thu > 0 ? 1 : 0)) * TRUCK;
        if (cost < best) {
          best = cost;
          pick = [a, b, c];
        }
      }
  return { plan: pick.map((x) => [(x / K) | 0, x % K]), total: best, tried: K ** (2 * skus.length) };
}

const empty = (): Plan => CATALOG.map(() => DELIVERY.map(() => 0));

/** The stock line: up with each delivery, down with each day's sales, flat at zero once sold out. */
function Chart({ sku, mine, theirs }: { sku: Sku; mine: Run; theirs?: Run }) {
  const W = 700;
  const BASE = 78;
  const top = Math.max(sku.stock + sku.demand.reduce((a, b) => a + b, 0), ...mine.start, ...(theirs?.start ?? []));
  const y = (v: number) => (BASE - (v / top) * (BASE - 6)).toFixed(1);
  const line = (r: Run) => {
    let d = `M0 ${y(sku.stock)}`;
    for (let day = 0; day < DAYS; day++) {
      const x = day * 100;
      d += ` L${x} ${y(r.start[day])}`;
      if (r.lost[day] > 0) {
        const f = r.start[day] / sku.demand[day];
        d += ` L${(x + 100 * f).toFixed(1)} ${y(0)} L${x + 100} ${y(0)}`;
      } else {
        d += ` L${x + 100} ${y(r.end[day])}`;
      }
    }
    return d;
  };
  const path = line(mine);
  return (
    <svg className="order-game__chart" viewBox={`0 0 ${W} 100`} preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <path className="order-game__area" d={`${path} L${W} ${BASE} L0 ${BASE} Z`} />
      <line className="order-game__axis" x1="0" x2={W} y1={BASE} y2={BASE} vectorEffect="non-scaling-stroke" />
      {mine.lost.map((n, day) => {
        if (!n) return null;
        const f = mine.start[day] / sku.demand[day];
        return <rect key={day} className="order-game__lost" x={day * 100 + 100 * f} width={100 * (1 - f)} y={BASE + 6} height="16" />;
      })}
      {theirs && <path className="order-game__theirs" d={line(theirs)} vectorEffect="non-scaling-stroke" />}
      <path className="order-game__line" d={path} vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

function Game({ seed0 }: { seed0: number }) {
  const w = words().game;
  const lang = pageLang();
  const [seed, setSeed] = useState(seed0);
  const [plan, setPlan] = useState<Plan>(empty);
  const [shown, setShown] = useState(false);
  const [said, setSaid] = useState("");
  const skus = useMemo(() => week(seed), [seed]);
  const best = useMemo(() => cheapest(skus), [skus]);
  const mine = score(skus, plan);
  const theirs = shown ? score(skus, best.plan) : null;

  const euro = new Intl.NumberFormat(lang, { style: "currency", currency: "EUR", currencyDisplay: "narrowSymbol" });
  const money = (cents: number) => euro.format(cents / 100);
  const count = new Intl.NumberFormat(lang);
  const percent = new Intl.NumberFormat(lang, { style: "percent", maximumFractionDigits: 0 });

  const change = (s: number, i: number, by: number) => {
    const n = Math.min(MAX, Math.max(0, plan[s][i] + by));
    const next = plan.map((p, k) => (k === s ? p.map((v, j) => (j === i ? n : v)) : p));
    setPlan(next);
    setSaid(`${skus[s].code}, ${w.day[i]}: ${w.pallets(n)}. ${w.total}: ${money(score(skus, next).total)}.`);
  };

  const verdict = () => {
    if (!mine.valid) return w.invalid(money(best.total));
    if (mine.total <= best.total) return w.same;
    return w.worse(money(best.total), percent.format(mine.total / best.total - 1));
  };

  return (
    <div className="order-game__play">
      <p className="order-game__legend" aria-hidden="true">
        <span className="order-game__key order-game__key--line">{w.legend.stock}</span>
        <span className="order-game__key order-game__key--forecast">{w.legend.forecast}</span>
        <span className="order-game__key order-game__key--lost">{w.legend.lost}</span>
        {shown && <span className="order-game__key order-game__key--theirs">{w.legend.theirs}</span>}
      </p>
      <ul className="order-game__skus">
        {skus.map((sku, s) => {
          const r = mine.runs[s];
          return (
            <li key={sku.code} className="order-game__sku">
              <p className="order-game__head">
                <span className="order-game__code">{sku.code}</span>
                <span className="muted">{w.perPallet(sku.per)}</span>
                <span className="muted">{w.stockNow(sku.stock)}</span>
              </p>
              <Chart sku={sku} mine={r} theirs={theirs?.runs[s]} />
              <ol className="order-game__days" aria-hidden="true">
                {sku.demand.map((n, d) => (
                  <li key={d} className={DELIVERY.includes(d) ? "is-delivery" : undefined}>
                    <span>{w.days[d]}</span>
                    <span className="order-game__f">{n}</span>
                  </li>
                ))}
              </ol>
              <p className="sr-only">{w.forecastSr(sku.demand.map((n, d) => `${w.days[d]} ${n}`).join(", "))}</p>
              <p className="order-game__status">
                {r.lostTotal > 0
                  ? w.runsOut(r.lostTotal, count.format(r.lostTotal))
                  : w.covers(r.end[DAYS - 1], count.format(r.end[DAYS - 1]))}
              </p>
              <div className="order-game__steps">
                {DELIVERY.map((_, i) => {
                  const n = plan[s][i];
                  return (
                    <div key={i} className="order-game__step" role="group" aria-label={`${sku.code}, ${w.day[i]}`}>
                      <span className="order-game__day">{w.dayLabel[i]}</span>
                      <button type="button" className="order-game__btn" aria-label={w.less(sku.code, w.day[i])} disabled={n === 0} onClick={() => change(s, i, -1)}>
                        −
                      </button>
                      <span className="order-game__n">{n}</span>
                      <button type="button" className="order-game__btn" aria-label={w.more(sku.code, w.day[i])} disabled={n === MAX} onClick={() => change(s, i, 1)}>
                        +
                      </button>
                      <span className="muted order-game__units">{w.units(n * sku.per, count.format(n * sku.per))}</span>
                      {shown && <span className="order-game__hint">{w.theirs(best.plan[s][i])}</span>}
                    </div>
                  );
                })}
              </div>
            </li>
          );
        })}
      </ul>

      <div className="order-game__sum">
        <ul className="order-game__trucks">
          {mine.loads.map((n, i) => (
            <li key={i} className={n > 0 && n < MIN ? "is-short" : undefined}>
              {n === 0 ? w.noTruck(w.dayLabel[i]) : n < MIN ? w.short(w.dayLabel[i], w.pallets(n), MIN - n) : w.truck(w.dayLabel[i], w.pallets(n))}
            </li>
          ))}
        </ul>
        <dl className="order-game__costs">
          <div>
            <dt>{w.trucks}</dt>
            <dd>{`${mine.trucks} × ${money(TRUCK)}`}</dd>
          </div>
          <div>
            <dt>{w.held}</dt>
            <dd>{`${count.format(mine.held)} × ${money(HOLD)}`}</dd>
          </div>
          <div>
            <dt>{w.lost}</dt>
            <dd>{`${count.format(mine.lost)} × ${money(LOST)}`}</dd>
          </div>
          <div className="order-game__total">
            <dt>{w.total}</dt>
            <dd>{money(mine.total)}</dd>
          </div>
        </dl>
        <div className="order-game__actions">
          <button type="button" className="button" onClick={() => setShown(true)} disabled={shown}>
            {w.compare}
          </button>
          <button
            type="button"
            className="button button--quiet"
            onClick={() => {
              setSeed(seed + 1);
              setPlan(empty());
              setShown(false);
              setSaid("");
            }}
          >
            {w.another}
          </button>
        </div>
        {shown && (
          <div className="order-game__verdict">
            <p>
              {mine.valid && mine.total <= best.total ? <span className="mark">{verdict()}</span> : verdict()}
            </p>
            {(!mine.valid || mine.total > best.total) && (
              <button type="button" className="button button--quiet" onClick={() => setPlan(best.plan.map((p) => [...p]))}>
                {w.load}
              </button>
            )}
            <p className="muted order-game__how">{w.how(count.format(best.tried))}</p>
          </div>
        )}
        <p className="sr-only" aria-live="polite">
          {said}
        </p>
      </div>
    </div>
  );
}

export function mount(el: HTMLElement) {
  const host = document.createElement("div");
  const fallback = el.querySelector<HTMLElement>(".order-game__nojs");
  if (fallback) fallback.hidden = true;
  el.append(host);
  // Everyone gets the same week until the next one: weeks since 1970.
  const seed = Math.floor(Date.now() / (7 * 24 * 3600 * 1000));
  const root = createRoot(host);
  root.render(<Game seed0={seed} />);
  return () => {
    root.unmount();
    host.remove();
    if (fallback) fallback.hidden = false;
  };
}
