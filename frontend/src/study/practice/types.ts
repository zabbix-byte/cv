// Practice that sits under each topic's notes in the Estudiar tab: exam-style checks from the bank,
// "predict what happens" challenges, an experiment for Databricks Free Edition and diagrams.
// One file per domain (s1.ts … s9.ts), keyed by the exact topic title in data.ts.

/** A "predict what happens" challenge. q: the situation (Spanish); code: an optional snippet;
 * o: options as [text, why], the first one is always the right answer (shuffled when shown). */
export type Challenge = { q: string; code?: string; o: [string, string][] };

/** A notebook cell to paste into Databricks Free Edition and break on purpose, with its steps.
 * Steps may hold `code` between backticks. */
export type Experiment = { code: string; steps: string[] };

/** A picture of the idea, drawn by the page (no images). Every kind has t: a title and note: an
 * optional line under it. Text may hold `code` between backticks.
 * - flow: steps left to right (top to bottom on a phone); n: [label, detail?].
 * - tree: a hierarchy; n: [depth from 0, label, detail?].
 * - bars: relative sizes; n: [label, value 0–100, detail?].
 * - table: sample rows, e.g. data before and after; hl: indexes of rows to highlight.
 * - compare: side-by-side columns; cols: [heading, points][]. */
export type Diagram =
  | { k: "flow"; t: string; n: [string, string?][]; note?: string }
  | { k: "tree"; t: string; n: [number, string, string?][]; note?: string }
  | { k: "bars"; t: string; n: [string, number, string?][]; note?: string }
  | { k: "table"; t: string; cols: string[]; rows: string[][]; hl?: number[]; note?: string }
  | { k: "compare"; t: string; cols: [string, string[]][]; note?: string };

/** q: concepts (`k`) of the bank questions that check the topic; r: challenges; e: an experiment;
 * g: diagrams, shown right after the notes. */
export type Practice = { q?: string[]; r?: Challenge[]; e?: Experiment; g?: Diagram[] };

export type DomainPractice = Record<string, Practice>;
