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
    // The order game on Projects (islands/order-game.tsx).
    game: {
      day: ["Monday", "Thursday"],
      dayLabel: ["Monday", "Thursday"],
      days: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
      legend: { stock: "Stock in the warehouse", forecast: "Forecast sales", lost: "Sales lost", theirs: "The optimizer’s order" },
      perPallet: (n: number) => `${n} units per pallet`,
      stockNow: (n: number) => `${n} in stock on Monday morning`,
      pallets: (n: number) => (n === 1 ? "1 pallet" : `${n} pallets`),
      units: (n: number, s: string) => (n === 1 ? "1 unit" : `${s} units`),
      more: (code: string, day: string) => `One more pallet of ${code} on ${day}`,
      less: (code: string, day: string) => `One pallet less of ${code} on ${day}`,
      runsOut: (n: number, s: string) => (n === 1 ? "Runs out: 1 unit not sold" : `Runs out: ${s} units not sold`),
      covers: (_n: number, s: string) => `Covers the week, ${s} left on Sunday`,
      forecastSr: (list: string) => `Forecast sales: ${list}`,
      noTruck: (day: string) => `${day}: no truck`,
      short: (day: string, load: string, missing: number) => `${day}: ${load}, ${missing} short of the minimum`,
      truck: (day: string, load: string) => `${day}: one truck with ${load}`,
      trucks: "Trucks",
      held: "Units kept overnight",
      lost: "Sales lost",
      total: "Total",
      compare: "Compare with the optimizer",
      another: "Another week",
      load: "Load its order",
      theirs: (n: number) => `optimizer: ${n}`,
      same: "Same cost as the optimizer. Well played.",
      worse: (best: string, pct: string) => `The optimizer’s order costs ${best}; yours costs ${pct} more.`,
      invalid: (best: string) => `The optimizer’s order costs ${best}. Yours can’t ship: a truck is below the minimum.`,
      how: (n: string) =>
        `Here there are ${n} possible orders, so it simply tries them all. With thousands of SKUs that stops being possible, which is why the real one is written as a MILP.`,
    },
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
    game: {
      day: ["lunes", "jueves"],
      dayLabel: ["Lunes", "Jueves"],
      days: ["lun", "mar", "mié", "jue", "vie", "sáb", "dom"],
      legend: { stock: "Stock en el almacén", forecast: "Ventas previstas", lost: "Ventas perdidas", theirs: "El pedido del optimizador" },
      perPallet: (n: number) => `${n} uds. por palé`,
      stockNow: (n: number) => `${n} en stock el lunes a primera hora`,
      pallets: (n: number) => (n === 1 ? "1 palé" : `${n} palés`),
      units: (n: number, s: string) => (n === 1 ? "1 ud." : `${s} uds.`),
      more: (code: string, day: string) => `Un palé más de ${code} el ${day}`,
      less: (code: string, day: string) => `Un palé menos de ${code} el ${day}`,
      runsOut: (n: number, s: string) => (n === 1 ? "Se agota: 1 ud. sin vender" : `Se agota: ${s} uds. sin vender`),
      covers: (n: number, s: string) => (n === 1 ? "Cubre la semana y sobra 1 ud. el domingo" : `Cubre la semana y sobran ${s} uds. el domingo`),
      forecastSr: (list: string) => `Ventas previstas: ${list}`,
      noTruck: (day: string) => `${day}: sin camión`,
      short: (day: string, load: string, missing: number) =>
        `${day}: ${load}, ${missing === 1 ? "falta 1" : `faltan ${missing}`} para el mínimo`,
      truck: (day: string, load: string) => `${day}: un camión con ${load}`,
      trucks: "Camiones",
      held: "Unidades que pasan la noche",
      lost: "Ventas perdidas",
      total: "Total",
      compare: "Comparar con el optimizador",
      another: "Otra semana",
      load: "Cargar su pedido",
      theirs: (n: number) => `optimizador: ${n}`,
      same: "Mismo coste que el optimizador. Bien jugado.",
      worse: (best: string, pct: string) => `El pedido del optimizador cuesta ${best}; el tuyo, un ${pct} más.`,
      invalid: (best: string) => `El pedido del optimizador cuesta ${best}. El tuyo no puede salir: hay un camión por debajo del mínimo.`,
      how: (n: string) =>
        `Aquí hay ${n} pedidos posibles, así que los prueba todos. Con miles de SKUs eso deja de ser posible, y por eso el de verdad se plantea como un MILP.`,
    },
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
    game: {
      day: ["luni", "joi"],
      dayLabel: ["Luni", "Joi"],
      days: ["lun", "mar", "mie", "joi", "vin", "sâm", "dum"],
      legend: { stock: "Stocul din depozit", forecast: "Vânzări prognozate", lost: "Vânzări pierdute", theirs: "Comanda optimizatorului" },
      perPallet: (n: number) => `${n} buc. per palet`,
      stockNow: (n: number) => `${n} în stoc luni dimineață`,
      pallets: (n: number) => (n === 1 ? "1 palet" : n >= 20 ? `${n} de paleți` : `${n} paleți`),
      units: (_n: number, s: string) => `${s} buc.`,
      more: (code: string, day: string) => `Încă un palet de ${code} ${day}`,
      less: (code: string, day: string) => `Un palet mai puțin de ${code} ${day}`,
      runsOut: (n: number, s: string) => (n === 1 ? "Se epuizează: 1 buc. nevândută" : `Se epuizează: ${s} buc. nevândute`),
      covers: (n: number, s: string) => (n === 1 ? "Acoperă săptămâna și rămâne 1 buc. duminică" : `Acoperă săptămâna și rămân ${s} buc. duminică`),
      forecastSr: (list: string) => `Vânzări prognozate: ${list}`,
      noTruck: (day: string) => `${day}: fără camion`,
      short: (day: string, load: string, missing: number) =>
        `${day}: ${load}, ${missing === 1 ? "lipsește 1" : `lipsesc ${missing}`} până la minim`,
      truck: (day: string, load: string) => `${day}: un camion cu ${load}`,
      trucks: "Camioane",
      held: "Bucăți care rămân peste noapte",
      lost: "Vânzări pierdute",
      total: "Total",
      compare: "Comparați cu optimizatorul",
      another: "Altă săptămână",
      load: "Încărcați comanda lui",
      theirs: (n: number) => `optimizator: ${n}`,
      same: "Același cost ca optimizatorul. Foarte bine.",
      worse: (best: string, pct: string) => `Comanda optimizatorului costă ${best}; a dumneavoastră, cu ${pct} mai mult.`,
      invalid: (best: string) => `Comanda optimizatorului costă ${best}. A dumneavoastră nu poate pleca: un camion este sub minim.`,
      how: (n: string) =>
        `Aici există ${n} comenzi posibile, așa că le încearcă pe toate. Cu mii de SKU-uri asta nu mai este posibil, de aceea cel real este formulat ca MILP.`,
    },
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
