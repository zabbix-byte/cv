// System walkthrough. The slides are server-rendered sections that read as a plain document.
// On screen this turns them into a deck: one slide per view on a horizontal scroll-snap track,
// so touch swipe and trackpads work natively; keys and buttons step through it and the URL
// hash names the slide (#3). Quick read gives the document back, and print never sees the deck
// (its styles are screen-only). The charts live in their own chunk: it loads when the browser
// is idle, and each chart is drawn when its figure comes into view.
import "../styles/walkthrough.css";
import { isReadMode, prefersReducedMotion, whenIdle } from "../core/env";
import { words } from "../core/i18n";
import { MODE_EVENT } from "../core/mode";

type ChartsModule = typeof import("./walkthrough-charts");

const root = document.documentElement;

let charts: ChartsModule | null = null;
let chartsLoading: Promise<ChartsModule> | null = null;
const loadCharts = () =>
  (chartsLoading ??= import("./walkthrough-charts").then((mod) => (charts = mod)));

/** "#3" -> 2, clamped to the deck; anything else -> null. */
function slideFromHash(total: number): number | null {
  const match = /^#(\d+)$/.exec(location.hash);
  if (!match) return null;
  return Math.min(Math.max(Number(match[1]), 1), total) - 1;
}

/** Whether a slide taller than the view still has room to scroll in that direction. */
function canScroll(el: HTMLElement, dir: 1 | -1) {
  return dir > 0 ? el.scrollTop + el.clientHeight < el.scrollHeight - 2 : el.scrollTop > 2;
}

function setupDeck(deck: HTMLElement) {
  const track = deck.querySelector<HTMLElement>("[data-deck-track]");
  const slides = [...deck.querySelectorAll<HTMLElement>(".slide")];
  const prev = deck.querySelector<HTMLButtonElement>("[data-deck-prev]");
  const next = deck.querySelector<HTMLButtonElement>("[data-deck-next]");
  const count = deck.querySelector<HTMLElement>("[data-deck-current]");
  const status = deck.querySelector<HTMLElement>("[data-deck-status]");
  const stages = [...deck.querySelectorAll<HTMLAnchorElement>(".deck__route [data-deck-to]")];
  if (!track || !slides.length || !prev || !next || !count || !status) {
    root.classList.remove("deck-on");
    return;
  }

  const total = slides.length;
  const w = words();
  let current = 0;
  let live = false;
  let settleTimer = 0;

  const titleOf = (i: number) => slides[i].querySelector(".slide__title")?.textContent?.trim() ?? "";
  const behavior = (smooth: boolean): ScrollBehavior =>
    smooth && !prefersReducedMotion() ? "smooth" : "auto";

  function render() {
    slides.forEach((slide, i) => {
      const on = i === current;
      slide.classList.toggle("is-current", on);
      slide.inert = !on;
    });
    count!.textContent = String(current + 1);
    prev!.setAttribute("aria-disabled", String(current === 0));
    next!.setAttribute("aria-disabled", String(current === total - 1));
    stages.forEach((link) => {
      if (Number(link.dataset.deckTo) === current + 1) link.setAttribute("aria-current", "step");
      else link.removeAttribute("aria-current");
    });
  }

  function show(index: number, smooth = true) {
    const target = Math.min(Math.max(index, 0), total - 1);
    if (target !== current) {
      // Focus inside the slide that is leaving would be lost when it turns inert.
      const focusWasInside = slides[current].contains(document.activeElement);
      current = target;
      render();
      history.replaceState(history.state, "", `#${current + 1}`);
      status!.textContent = w.slideStatus(current + 1, total, titleOf(current));
      if (focusWasInside) slides[current].focus({ preventScroll: true });
    }
    track!.scrollTo({ left: slides[current].offsetLeft, behavior: behavior(smooth) });
  }

  // A swipe or trackpad scroll moves the track on its own; pick up where it settled.
  function settle() {
    window.clearTimeout(settleTimer);
    if (!live || !track!.clientWidth) return;
    const index = Math.round(track!.scrollLeft / track!.clientWidth);
    if (index !== current) show(index);
  }
  track.addEventListener(
    "scroll",
    () => {
      window.clearTimeout(settleTimer);
      settleTimer = window.setTimeout(settle, 140);
    },
    { passive: true },
  );
  track.addEventListener("scrollend", settle);

  // A resize keeps the same slide in view.
  new ResizeObserver(() => {
    if (live) track.scrollTo({ left: slides[current].offsetLeft, behavior: "auto" });
  }).observe(track);

  deck.addEventListener("click", (event) => {
    if (!live) return;
    const el = (event.target as Element | null)?.closest<HTMLElement>(
      "[data-deck-prev], [data-deck-next], [data-deck-to]",
    );
    if (!el) return;
    if (el.hasAttribute("data-deck-prev")) show(current - 1);
    else if (el.hasAttribute("data-deck-next")) show(current + 1);
    else {
      event.preventDefault();
      show(Number(el.dataset.deckTo) - 1);
    }
  });

  document.addEventListener("keydown", (event) => {
    if (!live || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    const target = event.target instanceof Element ? event.target : null;
    if (target?.closest("input, textarea, select, [contenteditable]:not([contenteditable='false'])")) return;
    const slide = slides[current];
    // Page keys and Space scroll a slide that is taller than the view before moving on.
    const page = (dir: 1 | -1) => {
      if (!canScroll(slide, dir)) return current + dir;
      slide.scrollBy({ top: dir * slide.clientHeight * 0.85, behavior: behavior(true) });
      return null;
    };
    let to: number | null;
    switch (event.key) {
      case "ArrowRight":
        to = current + 1;
        break;
      case "ArrowLeft":
        to = current - 1;
        break;
      case "PageDown":
        to = page(1);
        break;
      case "PageUp":
        to = page(-1);
        break;
      case " ":
        // Space on a button or link presses it.
        if (target?.closest("button, a, summary")) return;
        to = page(event.shiftKey ? -1 : 1);
        break;
      case "Home":
        to = 0;
        break;
      case "End":
        to = total - 1;
        break;
      default:
        return;
    }
    event.preventDefault();
    if (to !== null) show(to);
  });

  window.addEventListener("hashchange", () => {
    const index = slideFromHash(total);
    if (live && index !== null && index !== current) show(index);
  });

  function start() {
    if (live) return;
    live = true;
    root.classList.add("deck-on");
    deck.classList.add("is-live");
    deck.setAttribute("role", "region");
    deck.setAttribute("aria-roledescription", w.deckRole);
    deck.setAttribute("aria-label", w.deck);
    slides.forEach((slide, i) => {
      slide.setAttribute("role", "group");
      slide.setAttribute("aria-roledescription", w.slideRole);
      slide.setAttribute("aria-label", w.slideOf(i + 1, total));
      slide.tabIndex = -1;
    });
    current = slideFromHash(total) ?? 0;
    render();
    track!.scrollTo({ left: slides[current].offsetLeft, behavior: "auto" });
  }

  function stop() {
    if (!live) return;
    live = false;
    root.classList.remove("deck-on");
    deck.classList.remove("is-live");
    for (const name of ["role", "aria-roledescription", "aria-label"]) deck.removeAttribute(name);
    slides.forEach((slide) => {
      slide.inert = false;
      slide.classList.remove("is-current");
      for (const name of ["role", "aria-roledescription", "aria-label", "tabindex"]) slide.removeAttribute(name);
    });
    status!.textContent = "";
  }

  // Quick read: the document, opened at the slide that was showing (or the one in the hash).
  function sync() {
    if (!isReadMode()) {
      start();
      return;
    }
    const at = live ? current : slideFromHash(total);
    stop();
    // mode.ts scrolls to the top right after the event; land on the slide after that.
    if (at) requestAnimationFrame(() => slides[at].scrollIntoView({ block: "start" }));
  }
  sync();
  window.addEventListener(MODE_EVENT, sync);
}

function setupCharts() {
  const figures = [...document.querySelectorAll<HTMLElement>("[data-chart]")];
  if (!figures.length) return;

  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        // Quick read shows the tables instead; nothing to draw until the deck is back.
        if (!entry.isIntersecting || isReadMode()) continue;
        const figure = entry.target as HTMLElement;
        io.unobserve(figure);
        void loadCharts().then((mod) => mod.draw(figure));
      }
    },
    { threshold: 0.5 },
  );
  const watch = () => {
    for (const figure of figures) {
      if (figure.classList.contains("is-drawn")) continue;
      io.unobserve(figure);
      io.observe(figure);
    }
  };
  watch();
  window.addEventListener(MODE_EVENT, watch);

  // Fetch the chunk early so a printout can draw every chart synchronously.
  whenIdle(() => void loadCharts(), 3000);
  window.addEventListener("beforeprint", () => charts?.beforePrint(figures));
  window.addEventListener("afterprint", () => charts?.afterPrint());
}

const deck = document.querySelector<HTMLElement>("[data-deck]");
if (deck) setupDeck(deck);
setupCharts();
