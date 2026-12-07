// Drawings that play as they scroll into view: on Projects the before-and-now bars, the drawing
// beside each pipeline step and the night scene; the ink drawings of the story, Inside Windows,
// Contact and the Skills, Education and Press titles. The markup is the finished drawing, and
// that is what shows without JavaScript, with reduced motion, in Quick read and in print. Here
// each [data-art] waits (.art-on, on it and on the island), prints in once a third of it is on
// screen (.is-seen), and runs its loops only while it stays there (.is-live). The island can be
// the drawing itself. The motion itself is in app.css (.art).
import { isReadMode, prefersReducedMotion } from "../core/env";
import { MODE_EVENT } from "../core/mode";

export function mount(root: HTMLElement) {
  if (prefersReducedMotion() || isReadMode() || !("IntersectionObserver" in window)) return;
  const items = root.matches("[data-art]") ? [root] : [...root.querySelectorAll<HTMLElement>("[data-art]")];
  if (!items.length) return;

  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const el = entry.target as HTMLElement;
        el.classList.toggle("is-live", entry.isIntersecting);
        if (entry.isIntersecting) el.classList.add("is-seen");
      }
    },
    { threshold: 0.3 },
  );
  const waiting = [root, ...items];
  waiting.forEach((el) => el.classList.add("art-on"));
  items.forEach((el) => io.observe(el));

  // Quick read and print show every drawing finished, and it stays that way.
  const finish = () => {
    io.disconnect();
    waiting.forEach((el) => el.classList.remove("art-on"));
    items.forEach((el) => el.classList.remove("is-live"));
  };
  const onMode = () => {
    if (isReadMode()) finish();
  };
  window.addEventListener(MODE_EVENT, onMode);
  window.addEventListener("beforeprint", finish);
  return () => {
    finish();
    window.removeEventListener(MODE_EVENT, onMode);
    window.removeEventListener("beforeprint", finish);
  };
}
