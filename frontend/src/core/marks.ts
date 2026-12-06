// Highlighter marks in the text (.mark): the ones below the fold wait, and each is drawn left to
// right, once, when it scrolls into view. Without JS, with reduced motion, in Quick read or in
// print they are simply there (app.css draws them by default). The home ledger and the hero
// tagline have their own (pages/home.ts).
import { isReadMode, prefersReducedMotion } from "./env";

export function initMarks() {
  if (prefersReducedMotion() || isReadMode() || !("IntersectionObserver" in window)) return;
  const fold = window.innerHeight * 0.85;
  const marks = [...document.querySelectorAll<HTMLElement>(".mark")].filter(
    (el) => !el.closest(".ledger, .hero") && el.getBoundingClientRect().top > fold,
  );
  if (!marks.length) return;

  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const el = entry.target as HTMLElement;
        io.unobserve(el);
        el.classList.add("is-drawn");
        requestAnimationFrame(() => el.classList.remove("is-pending"));
      });
    },
    { rootMargin: "0px 0px -15% 0px" },
  );
  marks.forEach((el) => {
    el.classList.add("is-pending");
    io.observe(el);
  });
  // Before printing, show every mark.
  window.addEventListener("beforeprint", () => marks.forEach((el) => el.classList.remove("is-pending")), {
    once: true,
  });
}
