// Quick read: the CV as a plain document. The choice is stored and set before first paint by
// the inline script in base.html; this module wires the buttons and tells pages it changed.
export type Mode = "full" | "read";
export const MODE_EVENT = "mode:change";
const KEY = "ztrunk:mode";

export function getMode(): Mode {
  return document.documentElement.dataset.mode === "read" ? "read" : "full";
}

export function setMode(mode: Mode) {
  const root = document.documentElement;
  if (mode === "read") root.dataset.mode = "read";
  else delete root.dataset.mode;
  try {
    localStorage.setItem(KEY, mode);
  } catch {
    /* private mode: the choice just isn't remembered */
  }
  syncButtons();
  window.dispatchEvent(new CustomEvent<Mode>(MODE_EVENT, { detail: mode }));
}

function syncButtons() {
  const pressed = String(getMode() === "read");
  document.querySelectorAll<HTMLButtonElement>("[data-mode-toggle]").forEach((b) => {
    b.setAttribute("aria-pressed", pressed);
  });
}

export function initMode() {
  syncButtons();
  document.addEventListener("click", (event) => {
    const target = event.target as Element | null;
    if (target?.closest("[data-mode-toggle]")) {
      setMode(getMode() === "read" ? "full" : "read");
      window.scrollTo({ top: 0 });
    } else if (target?.closest("[data-print]")) {
      window.print();
    }
  });
}
