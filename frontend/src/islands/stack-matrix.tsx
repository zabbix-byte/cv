// Stack matrix: which tools I used where. Server-rendered as a table (no JS, print, Quick read);
// this island adds a filter by place and listens for "stack:focus" from the path badges.
// Only verified pairs are marked; tools without a verified place show no dot at all.
import { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import { ToggleGroup, ToggleGroupItem } from "../components/ui/toggle-group";
import { words } from "../core/i18n";
import { Tooltip, TooltipProvider } from "../components/ui/tooltip";
import { cn } from "../utils/cn";

type Data = {
  places: [string, string][];
  stack: [string, [string, string[]][]][];
};

const STACK_EVENT = "stack:focus";
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "");

function Matrix({ data }: { data: Data }) {
  const [place, setPlace] = useState("");
  const [focus, setFocus] = useState("");
  const names = useMemo(() => Object.fromEntries(data.places), [data]);
  const w = words();

  useEffect(() => {
    const onFocus = (e: Event) => setFocus(norm((e as CustomEvent<string>).detail));
    window.addEventListener(STACK_EVENT, onFocus);
    return () => window.removeEventListener(STACK_EVENT, onFocus);
  }, []);

  return (
    <TooltipProvider delayDuration={150}>
      <div className="matrix__filters">
        <span className="muted" id="matrix-filter-label">
          {w.showAt}
        </span>
        <ToggleGroup type="single" value={place} onValueChange={setPlace} aria-labelledby="matrix-filter-label">
          {data.places.map(([id, label]) => (
            <ToggleGroupItem key={id} value={id}>
              {label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        {(place || focus) && (
          <button
            type="button"
            className="button button--quiet"
            onClick={() => {
              setPlace("");
              setFocus("");
            }}
          >
            {w.showAll}
          </button>
        )}
      </div>
      <div className="matrix">
        <table>
          <caption className="sr-only">{w.matrixCaption}</caption>
          <thead>
            <tr>
              <th scope="col">{w.tool}</th>
              {data.places.map(([id, label]) => (
                <th key={id} scope="col" className={cn(place && place !== id && "opacity-40")}>
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          {data.stack.map(([domain, items]) => (
            <tbody key={domain}>
              <tr className="matrix__domain">
                <th scope="rowgroup" colSpan={data.places.length + 1}>
                  {domain}
                </th>
              </tr>
              {items.map(([item, where]) => {
                const dim = place ? !where.includes(place) : false;
                const isFocus = focus && norm(item) === focus;
                return (
                  <tr key={item} className={cn(dim && "is-dim", isFocus && "is-focus")}>
                    <th scope="row">{item}</th>
                    {data.places.map(([id]) => (
                      <td key={id}>
                        {where.includes(id) ? (
                          <Tooltip label={w.toolAt(item, names[id])}>
                            <span className="matrix__dot" tabIndex={0} aria-label={w.usedAt(item, names[id])} />
                          </Tooltip>
                        ) : (
                          <span className="sr-only">{w.notUsed}</span>
                        )}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          ))}
        </table>
      </div>
    </TooltipProvider>
  );
}

export function mount(el: HTMLElement) {
  const source = el.querySelector<HTMLScriptElement>("script[type='application/json']");
  const table = el.querySelector<HTMLElement>(".matrix");
  if (!source || !table) return;
  const data = JSON.parse(source.textContent ?? "{}") as Data;
  const host = document.createElement("div");
  table.hidden = true;
  el.append(host);
  const root = createRoot(host);
  root.render(<Matrix data={data} />);
  return () => {
    root.unmount();
    host.remove();
    table.hidden = false;
  };
}
