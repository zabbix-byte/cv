// What the visitor's device and settings allow. Read once per call: media queries can change.
const query = (q: string) => window.matchMedia(q).matches;

export const prefersReducedMotion = () => query("(prefers-reduced-motion: reduce)");
export const hasFinePointer = () => query("(hover: hover) and (pointer: fine)");
export const isReadMode = () => document.documentElement.dataset.mode === "read";

/** The WebGL field only runs where it can stay smooth and where it adds something. */
export function canRunField(): boolean {
  if (prefersReducedMotion() || isReadMode() || !hasFinePointer()) return false;
  if (window.innerWidth < 900) return false;
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  if (conn?.saveData) return false;
  try {
    const canvas = document.createElement("canvas");
    return !!canvas.getContext("webgl2");
  } catch {
    return false;
  }
}

/** Run work when the browser is idle, with a timeout so it always runs. */
export function whenIdle(fn: () => void, timeout = 1500) {
  const ric = (window as Window & { requestIdleCallback?: typeof requestIdleCallback }).requestIdleCallback;
  if (ric) ric(fn, { timeout });
  else window.setTimeout(fn, 200);
}
