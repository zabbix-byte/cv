// Upgrades a system sheet's "How it works" details into a dialog that lays the steps out as a
// flow. The server-rendered <details> stays as the fallback and as the print/Quick read view.
import { createRoot } from "react-dom/client";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "../components/ui/dialog";

function SystemDialog({ name, what, result, steps }: { name: string; what: string; result: string; steps: string[] }) {
  return (
    <Dialog>
      <DialogTrigger className="button" data-magnetic>
        How it works
      </DialogTrigger>
      <DialogContent>
        <DialogTitle>{name}</DialogTitle>
        <DialogDescription>{what}</DialogDescription>
        <ol className="flow">
          {steps.map((step, i) => (
            <li key={i} className="flow__step">
              {step}
            </li>
          ))}
        </ol>
        {result && (
          <p className="mt-5">
            <span className="mark">{result}</span>
          </p>
        )}
      </DialogContent>
    </Dialog>
  );
}

export function mount(el: HTMLElement) {
  const sheet = el.closest<HTMLElement>(".sheet");
  const details = el.querySelector("details");
  if (!sheet || !details) return;
  const text = (sel: string) => sheet.querySelector(sel)?.textContent?.trim() ?? "";
  const steps = [...details.querySelectorAll("li")].map((li) => li.textContent?.trim() ?? "");

  const host = document.createElement("div");
  host.className = "not-read no-print";
  details.classList.add("only-read");
  el.append(host);
  const root = createRoot(host);
  root.render(<SystemDialog name={text(".sheet__name")} what={text(".sheet__what")} result={text(".sheet__result")} steps={steps} />);
  return () => {
    root.unmount();
    host.remove();
    details.classList.remove("only-read");
  };
}
