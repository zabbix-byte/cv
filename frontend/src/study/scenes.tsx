// Ink drawings for the lessons, in the site's hand: lines that draw themselves (.draw), parts that
// print in one after another (--i), the highlighter for what matters (.y) and small loops that
// keep the idea moving (dots along a path, a spinning gear, a blinking bell). A light displacement
// filter gives the lines the slight wobble of a pen. No words inside, so every language shares them.
import type { CSSProperties, ReactNode } from "react";

const i = (n: number) => ({ "--i": n }) as CSSProperties;

/** A dot that travels along a path, forever. */
function Flow({ d, dur = 2.4, delay = 0, r = 3.2, y = false }: { d: string; dur?: number; delay?: number; r?: number; y?: boolean }) {
  return (
    <circle r={r} className={y ? "sc-dot y" : "sc-dot"}>
      <animateMotion dur={`${dur}s`} begin={`${-delay}s`} repeatCount="indefinite" path={d} />
    </circle>
  );
}

const Arrow = ({ d, n }: { d: string; n: number }) => (
  <g style={i(n)}>
    <path className="ln draw" pathLength={1} d={d} markerEnd="url(#sc-head)" />
  </g>
);

const Box = ({ x, y, w, h, n, fill }: { x: number; y: number; w: number; h: number; n: number; fill?: boolean }) => (
  <rect style={i(n)} className={fill ? "ln y" : "ln"} x={x} y={y} width={w} height={h} rx={4} />
);

/** A database drum. */
const Drum = ({ x, y, n, fill }: { x: number; y: number; n: number; fill?: boolean }) => (
  <g style={i(n)} className="ln">
    <path className={fill ? "y" : "pp"} d={`M${x} ${y} v34 a22 7 0 0 0 44 0 v-34`} />
    <ellipse className={fill ? "y" : "pp"} cx={x + 22} cy={y} rx={22} ry={7} />
    <path d={`M${x} ${y + 12} a22 7 0 0 0 44 0 M${x} ${y + 23} a22 7 0 0 0 44 0`} />
  </g>
);

/** A sheet of paper with lines. */
const Doc = ({ x, y, n, fill, cls = "" }: { x: number; y: number; n: number; fill?: boolean; cls?: string }) => (
  <g style={i(n)}>
    <g className={"ln " + cls}>
      <path className={fill ? "y" : "pp"} d={`M${x} ${y} h18 l8 8 v26 h-26 z`} />
      <path d={`M${x + 5} ${y + 14} h16 M${x + 5} ${y + 20} h16 M${x + 5} ${y + 26} h10`} />
    </g>
  </g>
);

/** A small table, rows × cols, with the rows in `hl` highlighted. */
function Grid({ x, y, rows, cols, n, hl = [], cw = 22, rh = 11 }: { x: number; y: number; rows: number; cols: number; n: number; hl?: number[]; cw?: number; rh?: number }) {
  const out: ReactNode[] = [];
  for (let r = 0; r < rows; r++)
    out.push(<rect key={"r" + r} style={i(n + r)} className={hl.includes(r) ? "ln y" : "ln pp"} x={x} y={y + r * rh} width={cols * cw} height={rh} />);
  for (let c = 1; c < cols; c++) out.push(<path key={"c" + c} className="ln2" d={`M${x + c * cw} ${y} v${rows * rh}`} />);
  return <g>{out}</g>;
}

const Gear = ({ x, y, r = 14, n }: { x: number; y: number; r?: number; n: number }) => {
  const teeth = Array.from({ length: 8 }, (_, k) => {
    const a = (k * Math.PI) / 4;
    return `M${x + Math.cos(a) * r} ${y + Math.sin(a) * r} L${x + Math.cos(a) * (r + 5)} ${y + Math.sin(a) * (r + 5)}`;
  }).join(" ");
  return (
    <g style={i(n)}>
      <g className="ln spin">
        <circle className="pp" cx={x} cy={y} r={r} />
        <circle cx={x} cy={y} r={r / 3} />
        <path className="ln--bold" d={teeth} />
      </g>
    </g>
  );
};

const Lock = ({ x, y, n }: { x: number; y: number; n: number }) => (
  <g style={i(n)} className="ln">
    <path className="draw" pathLength={1} d={`M${x + 7} ${y + 16} v-8 a11 11 0 0 1 22 0 v8`} />
    <rect className="y" x={x} y={y + 16} width={36} height={28} rx={4} />
    <circle cx={x + 18} cy={y + 28} r={3.5} />
    <path d={`M${x + 18} ${y + 31} v6`} />
  </g>
);

const Glass = ({ x, y, n }: { x: number; y: number; n: number }) => (
  <g style={i(n)}>
    <g className="ln bob">
      <circle className="pp" cx={x} cy={y} r={17} />
      <path className="ln--bold" d={`M${x + 12} ${y + 12} l16 16`} />
      <path className="ln2" d={`M${x - 8} ${y - 6} a10 10 0 0 1 8 -5`} />
    </g>
  </g>
);

const Check = ({ x, y, n }: { x: number; y: number; n: number }) => (
  <path style={i(n)} className="ln ln--bold draw" pathLength={1} d={`M${x} ${y} l6 6 l12 -14`} />
);
const Cross = ({ x, y, n }: { x: number; y: number; n: number }) => (
  <path style={i(n)} className="ln ln--bold draw pink" pathLength={1} d={`M${x} ${y} l12 12 M${x + 12} ${y} l-12 12`} />
);

/** Ground line the drawings stand on, as in the site's ink art. */
const Ground = ({ n }: { n: number }) => (
  <path style={i(n)} className="ln draw" pathLength={1} d="M10 150 C50 149 90 151 130 150 C170 149 200 151 230 150" />
);

const SCENES: Record<string, () => ReactNode> = {
  // Declarative Automation Bundles: one definition, deployed to dev and prod.
  deploy: () => (
    <>
      <Doc x={20} y={50} n={0} fill />
      <Arrow d="M52 60 C80 40 110 36 140 40" n={1} />
      <Arrow d="M52 76 C80 96 110 104 140 104" n={2} />
      <Box x={146} y={22} w={70} h={34} n={3} />
      <Box x={146} y={86} w={70} h={34} n={4} fill />
      <path style={i(5)} className="ln2" d="M156 34 h30 M156 44 h48 M156 98 h30 M156 108 h48" />
      <Flow d="M52 60 C80 40 110 36 140 40" />
      <Flow d="M52 76 C80 96 110 104 140 104" delay={1.2} y />
      <Ground n={6} />
    </>
  ),
  // Dependencies: packages stacked into an environment.
  packages: () => (
    <>
      <g className="bob">
        <Box x={40} y={30} w={40} h={30} n={0} fill />
        <path style={i(1)} className="ln" d="M40 42 h40 M60 30 v12" />
      </g>
      <Box x={96} y={70} w={40} h={30} n={2} />
      <path style={i(3)} className="ln" d="M96 82 h40 M116 70 v12" />
      <Box x={152} y={50} w={40} h={30} n={4} />
      <path style={i(5)} className="ln" d="M152 62 h40 M172 50 v12" />
      <path style={i(6)} className="ln draw" pathLength={1} d="M30 120 h180 v24 h-180 z" />
      <Arrow d="M60 64 C62 90 70 106 80 116" n={7} />
      <Arrow d="M116 104 v10" n={8} />
      <Arrow d="M172 84 C170 100 160 108 150 116" n={9} />
    </>
  ),
  // UDFs: rows leaving the JVM for Python and back.
  udf: () => (
    <>
      <Box x={18} y={40} w={70} h={70} n={0} />
      <path style={i(1)} className="ln2" d="M28 56 h50 M28 68 h50 M28 80 h50 M28 92 h50" />
      <Box x={152} y={40} w={70} h={70} n={2} fill />
      <path style={i(3)} className="ln draw" pathLength={1} d="M170 66 c0 -12 14 -12 14 0 s14 12 14 0 M170 84 c0 -12 14 -12 14 0 s14 12 14 0" />
      <path style={i(4)} className="ln draw" pathLength={1} d="M92 60 C110 50 130 50 148 60" markerEnd="url(#sc-head)" />
      <path style={i(5)} className="ln draw" pathLength={1} d="M148 92 C130 102 110 102 92 92" markerEnd="url(#sc-head)" />
      <Flow d="M92 60 C110 50 130 50 148 60" dur={1.6} />
      <Flow d="M92 60 C110 50 130 50 148 60" dur={1.6} delay={0.5} />
      <Flow d="M148 92 C130 102 110 102 92 92" dur={1.6} delay={0.8} y />
      <Ground n={6} />
    </>
  ),
  // Pipelines: bronze → silver → gold, data flowing through.
  pipeline: () => (
    <>
      <Drum x={10} y={56} n={0} />
      <Drum x={98} y={56} n={2} />
      <Drum x={186} y={56} n={4} fill />
      <Arrow d="M56 74 h38" n={1} />
      <Arrow d="M144 74 h38" n={3} />
      <Flow d="M56 74 h38" dur={1.4} />
      <Flow d="M144 74 h38" dur={1.4} delay={0.7} y />
      <Ground n={5} />
    </>
  ),
  // AUTO CDC / SCD2: the same key, versions closing one after another.
  cdc: () => (
    <>
      <Grid x={30} y={30} rows={4} cols={4} n={0} hl={[3]} cw={30} rh={18} />
      <path style={i(5)} className="ln draw" pathLength={1} d="M20 112 H220" markerEnd="url(#sc-head)" />
      <path style={i(6)} className="ln2" d="M60 106 v12 M120 106 v12 M180 106 v12" />
      <Flow d="M20 112 H220" dur={3} y />
      <Ground n={7} />
    </>
  ),
  // Stateful streaming: events on a moving belt, the watermark line that closes windows.
  stream: () => (
    <>
      <path style={i(0)} className="ln draw" pathLength={1} d="M10 96 H230" />
      <path style={i(1)} className="ln draw" pathLength={1} d="M10 116 H230" />
      <g className="slide">
        {[20, 60, 100, 140, 180].map((x, k) => (
          <rect key={x} style={i(2 + k)} className={k === 2 ? "ln y" : "ln pp"} x={x} y={100} width={22} height={12} rx={2} />
        ))}
      </g>
      <path style={i(8)} className="ln ln--bold pink" d="M150 40 V130" strokeDasharray="5 4" />
      <path style={i(9)} className="ln2" d="M30 50 h40 v30 h-40 z M80 50 h40 v30 h-40 z" />
      <Ground n={10} />
    </>
  ),
  // Jobs: a DAG of tasks, one branch taken.
  dag: () => (
    <>
      <circle style={i(0)} className="ln y" cx={30} cy={74} r={12} />
      <path style={i(1)} className="ln" d="M100 44 l14 14 l-14 14 l-14 -14 z" />
      <circle style={i(2)} className="ln pp" cx={180} cy={40} r={12} />
      <circle style={i(3)} className="ln y" cx={180} cy={108} r={12} />
      <Arrow d="M42 70 C60 60 72 58 84 58" n={4} />
      <Arrow d="M114 52 C140 40 152 40 166 40" n={5} />
      <Arrow d="M110 66 C130 96 150 108 166 108" n={6} />
      <Flow d="M42 70 C60 60 72 58 84 58 M110 66 C130 96 150 108 166 108" dur={2.6} y />
      <Ground n={7} />
    </>
  ),
  // Testing: two tables compared, a tick.
  test: () => (
    <>
      <Grid x={20} y={36} rows={4} cols={3} n={0} cw={20} rh={14} />
      <Grid x={140} y={36} rows={4} cols={3} n={4} cw={20} rh={14} hl={[2]} />
      <path style={i(8)} className="ln ln--bold" d="M98 60 h22 M98 70 h22" />
      <Check x={100} y={104} n={9} />
      <Ground n={10} />
    </>
  ),
  // Auto Loader: files dropping into a funnel, one table out.
  ingest: () => (
    <>
      <Doc x={30} y={14} n={0} cls="bob" />
      <Doc x={80} y={6} n={1} fill cls="bob" />
      <Doc x={130} y={16} n={2} cls="bob" />
      <path style={i(3)} className="ln draw" pathLength={1} d="M40 58 H180 L124 98 V118 H96 V98 Z" />
      <Grid x={70} y={124} rows={1} cols={4} n={4} cw={20} rh={12} hl={[0]} />
      <Flow d="M110 60 V120" dur={1.3} y />
    </>
  ),
  // Message buses: a queue of messages, offsets ticking.
  bus: () => (
    <>
      <path style={i(0)} className="ln draw" pathLength={1} d="M14 60 H226 M14 92 H226" />
      {[24, 58, 92, 126, 160, 194].map((x, k) => (
        <rect key={x} style={i(1 + k)} className={k === 4 ? "ln y" : "ln pp"} x={x} y={66} width={24} height={20} rx={2} />
      ))}
      <path style={i(8)} className="ln ln--bold pink" d="M172 44 v8 M166 46 l6 6 l6 -6" />
      <Flow d="M14 76 H226" dur={2} />
      <Ground n={9} />
    </>
  ),
  // Lakeflow Connect: a database replicating into the lake.
  connect: () => (
    <>
      <Drum x={20} y={50} n={0} />
      <Arrow d="M70 70 C100 56 130 56 160 70" n={1} />
      <path style={i(2)} className="ln y" d="M160 88 C176 74 206 74 222 88 C206 102 176 102 160 88 Z" />
      <path style={i(3)} className="ln2" d="M166 88 c6 -4 10 -4 16 0 s10 4 16 0 s10 -4 18 0" />
      <Flow d="M70 70 C100 56 130 56 160 70" dur={1.6} y />
      <Gear x={115} y={110} r={9} n={4} />
      <Ground n={5} />
    </>
  ),
  // Sharing: two lakes linked without copying.
  share: () => (
    <>
      <path style={i(0)} className="ln y" d="M14 90 C30 70 70 70 86 90 C70 110 30 110 14 90 Z" />
      <path style={i(1)} className="ln pp" d="M154 90 C170 70 210 70 226 90 C210 110 170 110 154 90 Z" />
      <path style={i(2)} className="ln draw" pathLength={1} d="M86 90 C110 50 130 50 154 90" strokeDasharray="4 4" />
      <Lock x={102} y={96} n={3} />
      <Flow d="M86 90 C110 50 130 50 154 90" dur={2} y />
      <Ground n={4} />
    </>
  ),
  // Window functions: a frame sliding over ordered rows.
  window: () => (
    <>
      <Grid x={40} y={20} rows={8} cols={3} n={0} cw={34} rh={14} />
      <rect className="ln ln--bold pink slide-y" x={34} y={34} width={114} height={44} rx={3} fill="none" />
      <Ground n={9} />
    </>
  ),
  // VARIANT: braces holding nested fields, a path picking one.
  variant: () => (
    <>
      <path style={i(0)} className="ln ln--bold draw" pathLength={1} d="M60 26 C44 26 52 74 36 76 C52 78 44 126 60 126" />
      <path style={i(1)} className="ln ln--bold draw" pathLength={1} d="M180 26 C196 26 188 74 204 76 C188 78 196 126 180 126" />
      <path style={i(2)} className="ln2" d="M74 46 h40 M74 64 h70 M90 82 h50 M90 100 h30" />
      <rect style={i(3)} className="ln y" x={86} y={76} width={58} height={12} rx={2} />
      <Glass x={168} y={108} n={4} />
    </>
  ),
  // AI functions: a spark turning rows into labels.
  ai: () => (
    <>
      <Grid x={14} y={40} rows={4} cols={2} n={0} cw={30} rh={16} />
      <g className="blink">
        <path style={i(4)} className="ln y" d="M120 50 l6 16 l16 6 l-16 6 l-6 16 l-6 -16 l-16 -6 l16 -6 z" />
      </g>
      <Arrow d="M78 72 h20" n={5} />
      <Arrow d="M146 72 h20" n={6} />
      <Grid x={170} y={40} rows={4} cols={1} n={7} cw={50} rh={16} hl={[1, 3]} />
      <Ground n={11} />
    </>
  ),
  // Expectations: a sieve letting good rows through, bad ones to quarantine.
  quality: () => (
    <>
      <path style={i(0)} className="ln draw" pathLength={1} d="M40 40 H200 L150 90 H90 Z" />
      <path style={i(1)} className="ln2" d="M70 54 h100 M84 68 h72" strokeDasharray="3 4" />
      <Arrow d="M120 92 V128" n={2} />
      <Arrow d="M150 82 C180 90 196 104 204 124" n={3} />
      <Check x={98} y={126} n={4} />
      <Cross x={200} y={128} n={5} />
      <Flow d="M120 40 V128" dur={1.6} y />
      <Flow d="M150 60 C180 90 196 104 204 124" dur={2} delay={0.8} />
    </>
  ),
  // Monitoring: a table feeding a chart and a bell.
  monitor: () => (
    <>
      <Grid x={14} y={40} rows={5} cols={3} n={0} cw={22} rh={13} />
      <path style={i(5)} className="ln draw" pathLength={1} d="M100 120 V40 M100 120 H190" />
      <path style={i(6)} className="ln ln--bold draw" pathLength={1} d="M104 110 L124 96 L142 102 L160 70 L184 58" />
      <g className="swing" style={{ "--ox": "212px", "--oy": "34px" } as CSSProperties}>
        <path style={i(7)} className="ln y" d="M200 60 c0 -18 4 -26 12 -26 s12 8 12 26 l4 6 h-32 z" />
        <circle style={i(8)} className="ln" cx={212} cy={70} r={3} />
      </g>
      <Ground n={9} />
    </>
  ),
  // Event log: a long scroll of entries.
  log: () => (
    <>
      <path style={i(0)} className="ln draw" pathLength={1} d="M60 20 h120 v120 h-120 z" />
      {[0, 1, 2, 3, 4, 5, 6].map((k) => (
        <path key={k} style={i(1 + k)} className={k === 4 ? "ln yband" : "ln2"} d={`M72 ${36 + k * 15} h${k % 2 ? 80 : 96}`} />
      ))}
      <Glass x={190} y={110} n={9} />
    </>
  ),
  // Liquid clustering: scattered blocks getting sorted into runs.
  cluster: () => (
    <>
      {[
        [20, 30, 0],
        [44, 60, 1],
        [26, 92, 0],
        [56, 112, 1],
        [70, 36, 1],
        [80, 84, 0],
      ].map(([x, y, h], k) => (
        <rect key={k} style={i(k)} className={h ? "ln y" : "ln pp"} x={x} y={y} width={18} height={18} rx={2} />
      ))}
      <Arrow d="M110 80 h26" n={6} />
      {[0, 1, 2].map((k) => (
        <rect key={"a" + k} style={i(7 + k)} className="ln pp" x={148} y={30 + k * 22} width={18} height={18} rx={2} />
      ))}
      {[0, 1, 2].map((k) => (
        <rect key={"b" + k} style={i(10 + k)} className="ln y" x={176} y={30 + k * 22} width={18} height={18} rx={2} />
      ))}
      <Ground n={13} />
    </>
  ),
  // Deletion vectors: rows crossed out without rewriting the file.
  dv: () => (
    <>
      <Doc x={40} y={30} n={0} />
      <Grid x={110} y={30} rows={6} cols={4} n={1} cw={22} rh={14} />
      <path style={i(8)} className="ln ln--bold pink draw" pathLength={1} d="M104 51 h100 M104 93 h100" />
      <Gear x={60} y={110} r={10} n={9} />
      <Ground n={10} />
    </>
  ),
  // Cache and change feed: a lightning bolt and the rows that changed.
  cache: () => (
    <>
      <g style={i(0)}>
        <path className="ln y blink" d="M60 20 L36 80 H56 L44 130 L84 62 H62 L78 20 Z" />
      </g>
      <Grid x={110} y={36} rows={5} cols={3} n={1} cw={34} rh={16} hl={[1, 3]} />
      <path style={i(7)} className="ln ln--bold" d="M100 58 h6 M100 90 h6" />
      <Ground n={8} />
    </>
  ),
  // Query Profile: a plan tree under a magnifier.
  profile: () => (
    <>
      <Box x={100} y={20} w={44} h={20} n={0} />
      <Box x={56} y={70} w={44} h={20} n={1} />
      <Box x={144} y={70} w={44} h={20} n={2} fill />
      <Box x={40} y={118} w={44} h={20} n={3} />
      <path style={i(4)} className="ln draw" pathLength={1} d="M122 40 L78 70 M122 40 L166 70 M78 90 L62 118" />
      <path style={i(5)} className="ln2" d="M150 80 h30" />
      <Glass x={176} y={112} n={6} />
    </>
  ),
  // Least privilege: one key, one door.
  key: () => (
    <>
      <path style={i(0)} className="ln draw" pathLength={1} d="M130 20 h80 v120 h-80 z" />
      <circle style={i(1)} className="ln" cx={196} cy={84} r={4} />
      <g className="bob">
        <circle style={i(2)} className="ln y" cx={46} cy={80} r={16} />
        <circle style={i(3)} className="ln pp" cx={46} cy={80} r={5} />
        <path style={i(4)} className="ln ln--bold" d="M62 80 H120 M104 80 v10 M114 80 v8" />
      </g>
      <Ground n={5} />
    </>
  ),
  // ABAC: a tag on a column, its values masked.
  mask: () => (
    <>
      <Grid x={30} y={40} rows={5} cols={3} n={0} cw={40} rh={16} />
      {[0, 1, 2, 3, 4].map((k) => (
        <path key={k} style={i(5 + k)} className="ln yband" d={`M114 ${48 + k * 16} h32`} />
      ))}
      <path style={i(10)} className="ln y" d="M120 14 h30 l8 8 l-8 8 h-30 z" />
      <circle style={i(11)} className="ln" cx={126} cy={22} r={2} />
      <path style={i(12)} className="ln" d="M135 30 L135 40" />
      <Lock x={180} y={60} n={13} />
    </>
  ),
  // Anonymisation: a person turning into a hash.
  anon: () => (
    <>
      <circle style={i(0)} className="ln y" cx={50} cy={58} r={14} />
      <path style={i(1)} className="ln draw" pathLength={1} d="M24 112 c0 -22 52 -22 52 0" />
      <Arrow d="M90 80 h46" n={2} />
      <path style={i(3)} className="ln ln--bold" d="M160 56 v48 M180 56 v48 M150 70 h44 M148 90 h44" />
      <Flow d="M90 80 h46" dur={1.4} y />
      <Ground n={4} />
    </>
  ),
  // GDPR: a row erased, then vacuumed away.
  erase: () => (
    <>
      <Grid x={30} y={36} rows={5} cols={4} n={0} cw={26} rh={16} hl={[2]} />
      <g className="slide">
        <path style={i(5)} className="ln y" d="M150 60 l26 -16 l20 24 l-26 16 z" />
        <path style={i(6)} className="ln" d="M150 60 l20 24" />
      </g>
      <path style={i(7)} className="ln ln--bold pink draw" pathLength={1} d="M26 76 h112" />
      <Ground n={8} />
    </>
  ),
  // Unity Catalog: the hierarchy, grants flowing down.
  tree: () => (
    <>
      <Box x={96} y={14} w={48} h={22} n={0} fill />
      <Box x={40} y={62} w={48} h={22} n={1} />
      <Box x={152} y={62} w={48} h={22} n={2} />
      <Box x={14} y={112} w={40} h={20} n={3} />
      <Box x={66} y={112} w={40} h={20} n={4} />
      <Box x={160} y={112} w={40} h={20} n={5} />
      <path style={i(6)} className="ln draw" pathLength={1} d="M120 36 L64 62 M120 36 L176 62 M64 84 L34 112 M64 84 L86 112 M176 84 L180 112" />
      <Flow d="M120 36 L64 62 L34 112" dur={2.2} y />
      <Flow d="M120 36 L176 62 L180 112" dur={2.2} delay={1.1} y />
    </>
  ),
  // Tags and comments: labels hanging off tables.
  tags: () => (
    <>
      <Grid x={30} y={50} rows={4} cols={3} n={0} cw={30} rh={16} />
      <g className="swing" style={{ "--ox": "150px", "--oy": "50px" } as CSSProperties}>
        <path style={i(4)} className="ln2" d="M150 50 L170 70" />
        <path style={i(5)} className="ln y" d="M168 66 h40 l10 10 l-10 10 h-40 z" />
        <circle style={i(6)} className="ln" cx={176} cy={76} r={2.5} />
      </g>
      <path style={i(7)} className="ln2" d="M40 30 h70 M40 40 h50" />
      <Ground n={8} />
    </>
  ),
  // Debugging: a bug under the glass.
  debug: () => (
    <>
      <ellipse style={i(0)} className="ln y" cx={90} cy={80} rx={20} ry={26} />
      <path style={i(1)} className="ln" d="M90 54 v52 M70 70 l-14 -8 M70 84 h-16 M70 98 l-14 8 M110 70 l14 -8 M110 84 h16 M110 98 l14 8 M82 52 l-6 -10 M98 52 l6 -10" />
      <Glass x={160} y={70} n={2} />
      <Ground n={3} />
    </>
  ),
  // Repair run: the failed task fixed and rerun, the good ones kept.
  repair: () => (
    <>
      {[0, 1, 2, 3].map((k) => (
        <rect key={k} style={i(k)} className={k === 2 ? "ln pink-fill" : "ln y"} x={14 + k * 56} y={60} width={40} height={26} rx={4} />
      ))}
      <path style={i(4)} className="ln2" d="M54 73 h16 M110 73 h16 M166 73 h16" />
      <g className="swing" style={{ "--ox": "132px", "--oy": "120px" } as CSSProperties}>
        <path style={i(5)} className="ln ln--bold" d="M132 120 L132 96 M124 96 a8 8 0 1 1 16 0" />
      </g>
      <Ground n={6} />
    </>
  ),
  // CI/CD: a loop of build, test, deploy.
  cicd: () => (
    <>
      <path style={i(0)} className="ln draw" pathLength={1} d="M60 80 C60 30 180 30 180 80 C180 130 60 130 60 80" markerEnd="url(#sc-head)" />
      <circle style={i(1)} className="ln y" cx={60} cy={80} r={10} />
      <circle style={i(2)} className="ln pp" cx={120} cy={43} r={10} />
      <circle style={i(3)} className="ln y" cx={180} cy={80} r={10} />
      <circle style={i(4)} className="ln pp" cx={120} cy={117} r={10} />
      <Flow d="M60 80 C60 30 180 30 180 80 C180 130 60 130 60 80" dur={3.2} y />
    </>
  ),
  // File layout: many small files compacted into a few big ones.
  files: () => (
    <>
      {Array.from({ length: 12 }, (_, k) => (
        <rect key={k} style={i(k % 6)} className="ln pp" x={16 + (k % 4) * 18} y={40 + Math.floor(k / 4) * 22} width={12} height={16} rx={1.5} />
      ))}
      <Arrow d="M100 76 h34" n={6} />
      <Gear x={117} y={110} r={9} n={7} />
      <rect style={i(8)} className="ln y" x={150} y={36} width={30} height={40} rx={2} />
      <rect style={i(9)} className="ln y" x={188} y={36} width={30} height={40} rx={2} />
      <rect style={i(10)} className="ln pp" x={150} y={84} width={30} height={40} rx={2} />
      <Ground n={11} />
    </>
  ),
  // Metric views: a gauge over a governed definition.
  metrics: () => (
    <>
      <path style={i(0)} className="ln draw" pathLength={1} d="M50 110 A70 70 0 0 1 190 110" />
      <path style={i(1)} className="ln yband" d="M60 110 A60 60 0 0 1 150 58" />
      <g className="sway" style={{ "--ox": "120px", "--oy": "110px" } as CSSProperties}>
        <path style={i(2)} className="ln ln--bold" d="M120 110 L156 70" />
      </g>
      <circle style={i(3)} className="ln y" cx={120} cy={110} r={6} />
      <path style={i(4)} className="ln2" d="M70 132 h100" />
      <Ground n={5} />
    </>
  ),
};

/** Which drawing goes with each topic (by its title in data.ts). */
export const SCENE_OF: Record<string, string> = {
  "Fundamentos 1: Lakehouse, cómputo y workspace (clusters, SQL warehouses, serverless)": "cluster",
  "Fundamentos 2: Delta Lake (ACID, transaction log, time travel, MERGE, OPTIMIZE y VACUUM)": "log",
  "Fundamentos 3: Spark SQL y DataFrames (CTAS, vistas, joins, agregaciones, JSON y arrays)": "tree",
  "Fundamentos 4: Ingesta incremental (COPY INTO, Auto Loader, read_files)": "ingest",
  "Fundamentos 5: Structured Streaming básico (checkpoint, triggers, output modes)": "stream",
  "Fundamentos 6: Arquitectura medallion y Lakeflow Declarative Pipelines (ST, MV, expectations)": "pipeline",
  "Fundamentos 7: Unity Catalog básico (catalog.schema.table, managed vs external, GRANT)": "key",
  "Fundamentos 8: Lakeflow Jobs básico (tareas, dependencias, reintentos, programación)": "dag",
  "Declarative Automation Bundles (databricks.yml)": "deploy",
  "Dependencias: PyPI, wheels y serverless": "packages",
  "UDFs: nativas, Python, Pandas y Unity Catalog": "udf",
  "Lakeflow Pipelines: Streaming Tables vs. Materialized Views": "pipeline",
  "AUTO CDC APIs (SCD Tipo 1 y Tipo 2)": "cdc",
  "Structured Streaming stateful": "stream",
  "Lakeflow Jobs: If/else, For each, task values y cómputo": "dag",
  "Testing: transform, assertDataFrameEqual, assertSchemaEqual": "test",
  "Auto Loader": "ingest",
  "Formatos y buses de mensajes (Kafka, Kinesis, Pub/Sub, Iceberg)": "bus",
  "Lakeflow Connect (CDC gestionado)": "connect",
  "OpenSharing, Clean Rooms y Lakehouse Federation": "share",
  "Funciones de ventana, joins y agregaciones": "window",
  "Tipo VARIANT": "variant",
  "Funciones de IA (ai_query)": "ai",
  "Expectativas de calidad (warn, drop, fail, cuarentena)": "quality",
  "System tables": "monitor",
  "Event log de pipelines": "log",
  "Alertas y monitorización programática": "monitor",
  "Liquid Clustering vs. Partitioning / ZORDER": "cluster",
  "Deletion vectors, Predictive Optimization y tablas gestionadas": "dv",
  "Delta cache y Change Data Feed": "cache",
  "Query Profile y diagnóstico de rendimiento": "profile",
  "Mínimo privilegio y ACLs": "key",
  "ABAC con governed tags, row filters y column masks": "mask",
  "Anonimización, pseudonimización y pipelines PII": "anon",
  "Borrado GDPR (derecho al olvido)": "erase",
  "Herencia de permisos en Unity Catalog": "tree",
  "Tags y comentarios para la descubribilidad": "tags",
  "Diagnóstico: Spark UI, logs, system tables y Query Profile": "debug",
  "Job Repair y parameter overrides": "repair",
  "CI/CD con bundles y Databricks Git folders": "cicd",
  "Diseño físico Delta / Iceberg y compactación": "files",
  "Materialized Views + Unity Catalog Metric Views": "metrics",
  "Structured Streaming vs. Spark Declarative Pipelines": "stream",
  "Lakeflow Jobs: crear y automatizar (UI, API, CLI) y elegir el cómputo": "dag",
  "Detección de PII y pipelines conformes (batch y streaming)": "anon",
  "Modelado dimensional: estrella, hechos y dimensiones": "metrics",
};

/** A drawing. `play` restarts its print-in each time it becomes true (a card coming into view). */
export function Scene({ name, play = true, small = false }: { name: string; play?: boolean; small?: boolean }) {
  const draw = SCENES[name] ?? SCENES.pipeline;
  return (
    <svg className={"sc" + (play ? " is-on" : "") + (small ? " sc--sm" : "")} viewBox="0 0 240 160" aria-hidden="true" focusable="false">
      <defs>
        <marker id="sc-head" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M1 1 L9 5 L1 9" className="sc-head" />
        </marker>
        <filter id="sc-pen" x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="4" />
          <feDisplacementMap in="SourceGraphic" scale="1.8" />
        </filter>
      </defs>
      <g filter="url(#sc-pen)">{draw()}</g>
    </svg>
  );
}
