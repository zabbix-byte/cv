// Before and now as two thin bars, in the site's inks: "before" in the second ink, "now" in
// the main ink with the highlighter behind its figure. Only the Chart.js parts a horizontal
// bar chart needs are registered, which keeps this chunk small. The figures come from the
// figure's own data-texts (cv.LEDGER through the template), so the copy stays the one source.
import {
  BarController,
  BarElement,
  CategoryScale,
  Chart,
  LinearScale,
  Tooltip,
  type Plugin,
} from "chart.js";
import { prefersReducedMotion } from "../core/env";

Chart.register(BarController, BarElement, CategoryScale, LinearScale, Tooltip);

type Inks = { ink: string; ink2: string; rule: string; marker: string; onMarker: string; paper: string };

// Print is black on white and the highlighter doesn't print, as in app.css.
const PRINT_INKS: Inks = {
  ink: "#000",
  ink2: "#808080",
  rule: "#999",
  marker: "transparent",
  onMarker: "#000",
  paper: "#fff",
};
// Plot sizes on paper, in millimetres: keep in step with the print rules in walkthrough.css.
const PRINT_MM = { lead: [108, 34], aux: [108, 24] } as const;
const PX_PER_MM = 96 / 25.4;
const FONT_SIZE = 15;

const root = document.documentElement;
const drawn = new Map<HTMLElement, Chart<"bar">>();
let inks = readInks();
const family = getComputedStyle(root).getPropertyValue("--font-text").trim() || "serif";

function readInks(): Inks {
  const css = getComputedStyle(root);
  const v = (name: string) => css.getPropertyValue(name).trim();
  return {
    ink: v("--color-ink"),
    ink2: v("--color-ink-2"),
    rule: v("--color-rule"),
    marker: v("--color-marker"),
    onMarker: v("--color-on-marker"),
    paper: v("--color-bg-raised"),
  };
}

/** "about 6 hours" -> 6, "99%" -> 99, "1.5 hours" -> 1.5 */
function figureOf(text: string) {
  const match = text.replace(/,/g, "").match(/\d+(?:\.\d+)?/);
  return match ? Number(match[0]) : Number.NaN;
}

function measure(texts: string[]) {
  const ctx = document.createElement("canvas").getContext("2d");
  if (!ctx) return 120;
  ctx.font = `${FONT_SIZE}px ${family}`;
  return Math.ceil(Math.max(...texts.map((t) => ctx.measureText(t).width)));
}

/** The baseline, and each figure at the end of its bar; "now" gets the highlighter. */
function figures(texts: string[]): Plugin<"bar"> {
  return {
    id: "figures",
    beforeDatasetsDraw(chart) {
      const { ctx, chartArea } = chart;
      ctx.save();
      ctx.fillStyle = inks.rule;
      ctx.fillRect(Math.round(chartArea.left) - 1, chartArea.top, 1, chartArea.bottom - chartArea.top);
      ctx.restore();
    },
    afterDatasetsDraw(chart) {
      const { ctx } = chart;
      const bars = chart.getDatasetMeta(0).data;
      const last = bars.length - 1;
      ctx.save();
      ctx.font = `${FONT_SIZE}px ${family}`;
      ctx.textBaseline = "middle";
      bars.forEach((bar, i) => {
        const text = texts[i] ?? "";
        const x = bar.x + 12;
        if (i === last && inks.marker !== "transparent") {
          const width = ctx.measureText(text).width;
          ctx.fillStyle = inks.marker;
          ctx.beginPath();
          ctx.roundRect(x - 4, bar.y - FONT_SIZE * 0.66, width + 8, FONT_SIZE * 1.32, [1, 3, 2, 4]);
          ctx.fill();
        }
        ctx.fillStyle = i === last ? inks.onMarker : inks.ink2;
        ctx.fillText(text, x, bar.y + 1);
      });
      ctx.restore();
    },
  };
}

function create(figure: HTMLElement, animate: boolean) {
  const canvas = figure.querySelector("canvas");
  if (!canvas || drawn.has(figure)) return;
  const texts = (figure.dataset.texts ?? "").split("|");
  const labels = (figure.dataset.labels ?? "Before|Now").split("|");
  const values = texts.map(figureOf);
  if (values.length < 2 || values.some(Number.isNaN)) return;
  const max = Number(figure.dataset.max) || Math.max(...values);
  const last = values.length - 1;
  const pick = (i: number) => (i === last ? inks.ink : inks.ink2);

  // Print shows the canvas instead of the table once this is set (walkthrough.css).
  figure.classList.add("is-drawn");
  const chart = new Chart<"bar">(canvas, {
    type: "bar",
    data: {
      labels,
      datasets: [
        {
          data: values,
          backgroundColor: (c) => pick(c.dataIndex),
          hoverBackgroundColor: (c) => pick(c.dataIndex),
          borderRadius: 4,
          borderSkipped: "start",
          maxBarThickness: 24,
          barPercentage: 0.62,
          categoryPercentage: 1,
        },
      ],
    },
    options: {
      indexAxis: "y",
      responsive: true,
      maintainAspectRatio: false,
      devicePixelRatio: Math.max(window.devicePixelRatio || 1, 2),
      animation: animate && !prefersReducedMotion() ? { duration: 800, easing: "easeOutQuart" } : false,
      layout: { padding: { right: measure(texts) + 24, top: 2, bottom: 2 } },
      scales: {
        x: { display: false, min: 0, max },
        y: {
          grid: { display: false },
          border: { display: false },
          ticks: { color: (c) => pick(c.index), font: { family, size: FONT_SIZE }, padding: 12 },
          // The tick padding is meant as the gap to the bars, but Chart.js also adds it above
          // and below a vertical axis; the labels sit mid-band, so the bars can have that room.
          afterFit: (scale) => {
            scale.paddingTop = 0;
            scale.paddingBottom = 0;
          },
        },
      },
      plugins: {
        tooltip: {
          backgroundColor: () => inks.ink,
          titleColor: () => inks.paper,
          bodyColor: () => inks.paper,
          titleFont: { family, size: 13, weight: "normal" },
          bodyFont: { family, size: FONT_SIZE },
          cornerRadius: 2,
          padding: 8,
          caretSize: 0,
          displayColors: false,
          callbacks: { label: (item) => texts[item.dataIndex] ?? "" },
        },
      },
    },
    plugins: [figures(texts)],
  });
  drawn.set(figure, chart);
}

/** Draw a chart once its face is ready, so the figures are measured in STIX. */
export async function draw(figure: HTMLElement) {
  if (drawn.has(figure)) return;
  try {
    await document.fonts.load(`${FONT_SIZE}px ${family}`);
  } catch {
    /* the fallback face will do */
  }
  create(figure, true);
}

/** Printing: every chart drawn, black on white, at its size on paper. */
export function beforePrint(figures: HTMLElement[]) {
  inks = PRINT_INKS;
  figures.forEach((figure) => create(figure, false));
  drawn.forEach((chart, figure) => {
    const [w, h] = figure.classList.contains("chart--lead") ? PRINT_MM.lead : PRINT_MM.aux;
    chart.stop();
    chart.resize(Math.round(w * PX_PER_MM), Math.round(h * PX_PER_MM));
    chart.update("none");
  });
}

export function afterPrint() {
  inks = readInks();
  drawn.forEach((chart) => {
    chart.resize();
    chart.update("none");
  });
}

// Light and dark are separate inks, not an automatic flip: re-read them when the scheme changes.
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => {
  inks = readInks();
  drawn.forEach((chart) => chart.update("none"));
});
