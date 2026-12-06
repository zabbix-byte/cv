// The words scripts write on screen, in the page's language (<html lang>). Everything else is
// translated server-side: cv/ui.py, the page templates and cv/content_<lang>.py. The matrix words
// repeat cv/ui.py, which the table without JavaScript uses.
export type Lang = "en" | "es" | "ro";

const WORDS = {
  en: {
    showAt: "Show what I used at",
    showAll: "Show everything",
    matrixCaption: "Tools and where I used them",
    tool: "Tool",
    toolAt: (item: string, place: string) => `${item} at ${place}`,
    usedAt: (item: string, place: string) => `${item}: used at ${place}`,
    notUsed: "not used",
    deck: "System walkthrough",
    deckRole: "slide deck",
    slideRole: "slide",
    slideOf: (n: number, total: number) => `${n} of ${total}`,
    slideStatus: (n: number, total: number, title: string) => `Slide ${n} of ${total}: ${title}`,
    beforeNow: "Before|Now",
  },
  es: {
    showAt: "Mostrar lo que usé en",
    showAll: "Mostrar todo",
    matrixCaption: "Herramientas y dónde las usé",
    tool: "Herramienta",
    toolAt: (item: string, place: string) => `${item} en ${place}`,
    usedAt: (item: string, place: string) => `${item}: usado en ${place}`,
    notUsed: "sin uso",
    deck: "Recorrido por el sistema",
    deckRole: "presentación",
    slideRole: "diapositiva",
    slideOf: (n: number, total: number) => `${n} de ${total}`,
    slideStatus: (n: number, total: number, title: string) => `Diapositiva ${n} de ${total}: ${title}`,
    beforeNow: "Antes|Ahora",
  },
  ro: {
    showAt: "Ce am folosit la",
    showAll: "Afișați tot",
    matrixCaption: "Instrumentele și unde le-am folosit",
    tool: "Instrument",
    toolAt: (item: string, place: string) => `${item} la ${place}`,
    usedAt: (item: string, place: string) => `${item}: folosit la ${place}`,
    notUsed: "nefolosit",
    deck: "Turul sistemului",
    deckRole: "prezentare",
    slideRole: "slide",
    slideOf: (n: number, total: number) => `${n} din ${total}`,
    slideStatus: (n: number, total: number, title: string) => `Slide ${n} din ${total}: ${title}`,
    beforeNow: "Înainte|Acum",
  },
} satisfies Record<Lang, Record<string, unknown>>;

export function pageLang(): Lang {
  const lang = document.documentElement.lang.slice(0, 2);
  return lang === "es" || lang === "ro" ? lang : "en";
}

export function words() {
  return WORDS[pageLang()];
}

/** The first number in a figure ("1.5 hours", "1,5 horas", "360.000"), read the page's way. */
export function numberIn(text: string): number {
  const match = text.match(/\d[\d.,]*/);
  if (!match) return Number.NaN;
  const raw = match[0].replace(/[.,]+$/, "");
  const [group, decimal] = pageLang() === "en" ? [",", "."] : [".", ","];
  return Number(raw.split(group).join("").replace(decimal, "."));
}
