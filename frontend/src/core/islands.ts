// Islands: server-rendered elements marked data-island="name" that JavaScript upgrades.
// Each module exports mount(el) and returns a cleanup. Modules load only when the element
// gets close to the viewport, so pages pay for what the visitor reaches. data-island-eager
// skips the viewport check but still waits for the browser to be idle.
import { whenIdle } from "./env";

type Cleanup = () => void;
type IslandModule = { mount: (el: HTMLElement) => Cleanup | void };

const registry: Record<string, () => Promise<IslandModule>> = {
  "sku-field": () => import("../islands/sku-field"),
  "stack-matrix": () => import("../islands/stack-matrix"),
  "system-sheet": () => import("../islands/system-sheet"),
  "arch-diagram": () => import("../islands/arch-diagram"),
  "scroll-art": () => import("../islands/scroll-art"),
  "order-game": () => import("../islands/order-game"),
};

/** Extra islands registered by other entries (the walkthrough and TARS pages add theirs). */
export function registerIsland(name: string, loader: () => Promise<IslandModule>) {
  registry[name] = loader;
}

const mounted = new WeakSet<HTMLElement>();

async function mountOne(el: HTMLElement) {
  if (mounted.has(el)) return;
  mounted.add(el);
  const load = registry[el.dataset.island ?? ""];
  if (!load) return;
  try {
    const mod = await load();
    mod.mount(el);
    el.dataset.islandReady = "";
  } catch (error) {
    console.error(`island ${el.dataset.island} failed`, error);
  }
}

export function mountIslands(root: ParentNode = document) {
  const els = [...root.querySelectorAll<HTMLElement>("[data-island]")];
  if (!els.length) return;
  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        io.unobserve(entry.target);
        void mountOne(entry.target as HTMLElement);
      }
    },
    { rootMargin: "400px 0px" },
  );
  for (const el of els) {
    if (el.hasAttribute("data-island-eager")) whenIdle(() => void mountOne(el));
    else io.observe(el);
  }
}
