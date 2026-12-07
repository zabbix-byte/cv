// Home choreography. One orchestrated moment on load (the name), then scroll-linked work that
// explains something: the chapter of four pieces of work and their drawings, the ledger marks,
// the path rail. Everything reverts on Quick read, reduced motion or a breakpoint change.
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import Lenis from "lenis";
import { hasFinePointer, isReadMode } from "../core/env";
import { MODE_EVENT } from "../core/mode";

gsap.registerPlugin(ScrollTrigger, SplitText);

export const STACK_EVENT = "stack:focus";

const ease = "expo.out";
let teardown: (() => void) | null = null;

function revealSplitTargets() {
  document.querySelectorAll<HTMLElement>("[data-split], [data-intro]").forEach((el) => {
    el.style.visibility = "visible";
    el.style.animation = "none";
  });
}

function setup(): () => void {
  revealSplitTargets();
  if (isReadMode()) return () => {};

  const mm = gsap.matchMedia();
  let lenis: Lenis | null = null;
  let tick: ((time: number) => void) | null = null;

  mm.add(
    {
      motion: "(prefers-reduced-motion: no-preference)",
      wide: "(min-width: 900px)",
    },
    (ctx) => {
      const { motion, wide } = ctx.conditions as { motion: boolean; wide: boolean };
      if (!motion) return;

      // Smooth scrolling only where scroll-linked work is happening.
      lenis = new Lenis({ autoRaf: false, lerp: 0.12 });
      lenis.on("scroll", ScrollTrigger.update);
      tick = (time: number) => lenis?.raf(time * 1000);
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);

      const undo: Array<(() => void) | void> = [];
      undo.push(heroIntro());
      ledgerMarks();
      pathRail();
      // Undone in order: unpinning lets every drawing count again, then stopping clears them all.
      const art = stepArt();
      if (wide) undo.push(chapterPinned(art.show));
      undo.push(art.stop);
      if (wide && hasFinePointer()) undo.push(magnetic());

      return () => {
        undo.forEach((fn) => fn?.());
        if (tick) gsap.ticker.remove(tick);
        lenis?.destroy();
        lenis = null;
      };
    },
  );

  // Path badges point at the stack matrix: tell it which skill to bring forward.
  const onBadge = (event: Event) => {
    const badge = (event.target as Element | null)?.closest<HTMLElement>("[data-stack]");
    if (!badge) return;
    const item = badge.dataset.stack ?? "";
    window.dispatchEvent(new CustomEvent<string>(STACK_EVENT, { detail: item }));
    const target = document.getElementById("stack");
    if (target && lenis) {
      event.preventDefault();
      lenis.scrollTo(target, { offset: -24 });
      history.replaceState(null, "", "#stack");
    }
  };
  document.addEventListener("click", onBadge);

  return () => {
    document.removeEventListener("click", onBadge);
    mm.revert();
  };
}

/**
 * The name sets line by line behind a mask; the rest of the hero follows once, and then the
 * highlighter runs over the tagline (the same pending/drawn classes as core/marks.ts, so dark
 * mode keeps the ink readable while the stroke is still on its way).
 */
function heroIntro() {
  const name = document.querySelector<HTMLElement>(".hero__name[data-split]");
  if (!name) return;
  const rest = gsap.utils.toArray<HTMLElement>(".hero [data-intro]");
  const marks = gsap.utils.toArray<HTMLElement>(".hero .mark");
  marks.forEach((m) => m.classList.add("is-pending"));
  const draw = () =>
    marks.forEach((m) => {
      m.classList.add("is-drawn");
      requestAnimationFrame(() => m.classList.remove("is-pending"));
    });
  let drawn = false;
  SplitText.create(name, {
    type: "lines",
    mask: "lines",
    linesClass: "line",
    autoSplit: true,
    onSplit(self) {
      const tl = gsap
        .timeline({ defaults: { ease } })
        .from(self.lines, { yPercent: 110, duration: 1.1, stagger: 0.08 })
        .from(rest, { autoAlpha: 0, y: 12, duration: 0.8, stagger: 0.06 }, "-=0.7");
      // autoSplit re-runs this on resize: the stroke is drawn only the first time.
      if (!drawn)
        tl.call(
          () => {
            drawn = true;
            draw();
          },
          [],
          "-=0.2",
        );
      return tl;
    },
  });
  // Quick read or reduced motion halfway through the intro: show the stroke as it ends.
  return () => marks.forEach((m) => m.classList.remove("is-pending"));
}

/**
 * The ink drawing of each step prints in once its step is on screen, and its loops run while it
 * stays there. While the chapter is pinned the steps share one place, so only the step on show
 * counts (show(i)); show(null) lets every step count again. The markup is the finished drawing:
 * that is what stays without this (Quick read, print, reduced motion).
 */
function stepArt() {
  const figures = gsap.utils.toArray<HTMLElement>(".chapter .step__art");
  const inView = new Set<HTMLElement>();
  let current: number | null = null;
  const sync = () =>
    figures.forEach((fig, i) => {
      const live = inView.has(fig) && (current === null || current === i);
      fig.classList.toggle("is-live", live);
      if (live) fig.classList.add("is-seen");
    });
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        const fig = e.target as HTMLElement;
        if (e.isIntersecting) inView.add(fig);
        else inView.delete(fig);
      }
      sync();
    },
    { threshold: 0.3 },
  );
  figures.forEach((fig) => {
    fig.classList.add("art-on");
    io.observe(fig);
  });
  return {
    show(i: number | null) {
      if (i === current) return;
      current = i;
      sync();
    },
    stop() {
      io.disconnect();
      inView.clear();
      figures.forEach((fig) => fig.classList.remove("art-on", "is-seen", "is-live"));
    },
  };
}

/**
 * The story chapter. Pinned on wide screens: steps take turns in one cell, the text on the left
 * and its drawing on the right, which plays when its step comes up.
 */
function chapterPinned(show: (step: number | null) => void) {
  const chapter = document.querySelector<HTMLElement>(".chapter");
  const steps = gsap.utils.toArray<HTMLElement>(".chapter .step");
  const bar = document.querySelector<HTMLElement>(".chapter__progress span");
  if (!chapter || steps.length < 2) return undefined;

  chapter.classList.add("is-pinned");
  gsap.set(steps.slice(1), { autoAlpha: 0, y: 28 });

  // Each step holds for half a unit, then hands over to the next in the other half: the old
  // text leaves first and the new one comes in after it, so the two never overlap.
  const last = steps.length - 1;
  const tl = gsap.timeline({
    defaults: { ease: "power2.inOut" },
    scrollTrigger: {
      trigger: chapter,
      start: "top top",
      end: () => `+=${window.innerHeight * (steps.length - 0.25)}`,
      pin: true,
      scrub: 0.6,
      invalidateOnRefresh: true,
      onUpdate: (self) => {
        if (bar) gsap.set(bar, { scaleX: self.progress });
      },
    },
  });
  steps.forEach((step, i) => {
    if (i === 0) return;
    tl.to(steps[i - 1], { autoAlpha: 0, y: -28, duration: 0.2 }, i - 0.5)
      .to(step, { autoAlpha: 1, y: 0, duration: 0.25 }, i - 0.27);
  });
  tl.to({}, { duration: 0.5 }, last);

  // Step i comes in at i - 0.27: its drawing starts as it does.
  show(0);
  tl.eventCallback("onUpdate", () => show(gsap.utils.clamp(0, last, Math.floor(tl.time() + 0.27))));

  return () => {
    show(null);
    chapter.classList.remove("is-pinned");
  };
}

/** Each "now" figure gets the highlighter once, drawn left to right like a pen stroke. */
function ledgerMarks() {
  const marks = gsap.utils.toArray<HTMLElement>(".ledger .mark");
  if (!marks.length) return;
  gsap.set(marks, { "--mark": 0 });
  ScrollTrigger.batch(marks, {
    start: "top 85%",
    once: true,
    onEnter: (batch) =>
      gsap.to(batch, { "--mark": 1, duration: 0.7, ease: "power3.out", stagger: 0.12 }),
  });
}

/** The rail fills as the roles scroll past and names the one being read. */
function pathRail() {
  const path = document.querySelector<HTMLElement>(".path");
  const fill = document.querySelector<HTMLElement>(".path__progress");
  const links = gsap.utils.toArray<HTMLAnchorElement>(".path__rail a");
  if (!path || !fill || !links.length) return;

  gsap.to(fill, {
    scaleY: 1,
    ease: "none",
    scrollTrigger: { trigger: ".path__roles", start: "top 60%", end: "bottom 60%", scrub: true },
  });
  links.forEach((link) => {
    const id = link.getAttribute("href")?.slice(1);
    const role = id ? document.getElementById(id) : null;
    if (!role) return;
    ScrollTrigger.create({
      trigger: role,
      start: "top 60%",
      end: "bottom 60%",
      onToggle: (self) => {
        link.classList.toggle("is-active", self.isActive);
        if (self.isActive) link.setAttribute("aria-current", "true");
        else link.removeAttribute("aria-current");
      },
    });
  });
}

/** Buttons lean a little toward the cursor. Fine pointers only; it never moves layout. */
function magnetic() {
  const off: Array<() => void> = [];
  gsap.utils.toArray<HTMLElement>("[data-magnetic]").forEach((el) => {
    const x = gsap.quickTo(el, "x", { duration: 0.4, ease: "power3.out" });
    const y = gsap.quickTo(el, "y", { duration: 0.4, ease: "power3.out" });
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      x((e.clientX - (r.left + r.width / 2)) * 0.18);
      y((e.clientY - (r.top + r.height / 2)) * 0.25);
    };
    const leave = () => {
      x(0);
      y(0);
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    off.push(() => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
      gsap.set(el, { clearProps: "transform" });
    });
  });
  return () => off.forEach((fn) => fn());
}

function start() {
  teardown?.();
  teardown = setup();
}

window.addEventListener(MODE_EVENT, () => {
  start();
  ScrollTrigger.refresh();
});

// Print the finished page, not a frame of the choreography; set it back up afterwards.
window.addEventListener("beforeprint", () => {
  teardown?.();
  teardown = null;
  revealSplitTargets();
});
window.addEventListener("afterprint", start);

// Fonts change line breaks; measure after they arrive.
document.fonts.ready.then(start);
