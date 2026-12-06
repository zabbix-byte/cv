// Projects page: the path from ERP data to purchase proposals. Each stage is a button; the
// caption below explains the one selected. Works with keyboard, touch and mouse alike.
export function mount(el: HTMLElement) {
  const caption = el.querySelector<HTMLElement>("[data-diagram-caption]");
  const nodes = [...el.querySelectorAll<HTMLButtonElement>("[data-diagram-node]")];
  if (!caption || !nodes.length) return;
  const fallback = caption.dataset.default ?? caption.textContent ?? "";

  const select = (node: HTMLButtonElement | null) => {
    nodes.forEach((n) => n.setAttribute("aria-pressed", String(n === node)));
    caption.textContent = node?.dataset.detail ?? fallback;
  };
  const onClick = (e: Event) => {
    const node = (e.target as Element).closest<HTMLButtonElement>("[data-diagram-node]");
    if (!node) return;
    select(node.getAttribute("aria-pressed") === "true" ? null : node);
  };
  nodes.forEach((n) => n.setAttribute("aria-pressed", "false"));
  el.addEventListener("click", onClick);
  return () => el.removeEventListener("click", onClick);
}
