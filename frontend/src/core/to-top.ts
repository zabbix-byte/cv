// The way back to the menu from far down a page. Once the visitor is a screen and a half below the
// header, a small link comes up in the corner (.to-top.is-shown); it takes the page back to the
// top and puts focus on the header, so the next Tab is the menu. Without this it never shows.
import { prefersReducedMotion } from "./env";

export function initToTop() {
  const link = document.querySelector<HTMLAnchorElement>("[data-to-top]");
  if (!link) return;

  let shown = false;
  let queued = false;
  const update = () => {
    queued = false;
    const far = window.scrollY > window.innerHeight * 1.5;
    if (far === shown) return;
    shown = far;
    link.classList.toggle("is-shown", far);
  };
  const onScroll = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(update);
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll, { passive: true });
  update();

  link.addEventListener("click", (event) => {
    event.preventDefault();
    window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? "instant" : "smooth" });
    document.querySelector<HTMLElement>(".site-header__name")?.focus({ preventScroll: true });
  });
}
