// Translations of the study content. The exam is in English, so English is the main text and
// Spanish and Romanian go underneath as support. One JSON per domain (s1.json … s9.json), keyed
// by the source string as written in data.ts and ./practice: Spanish sources carry en and ro,
// English sources (bank stems and options) carry es and ro. Loaded on demand, in its own chunk.
import { createContext, useContext } from "react";

export type Tr = { en?: string; es?: string; ro?: string };
export type Dict = Record<string, Tr>;

const files = import.meta.glob<{ default: Dict }>("./s*.json");

export async function loadDict(): Promise<Dict> {
  const mods = await Promise.all(Object.values(files).map((load) => load()));
  return Object.assign({}, ...mods.map((m) => m.default));
}

/** dict: null until loaded; es, ro: whether to show each translation under the English. */
export type Langs = { dict: Dict | null; es: boolean; ro: boolean };

export const LangContext = createContext<Langs>({ dict: null, es: true, ro: true });

/** The three versions of a source string. Before the dictionary loads, only the source. */
export function useTr(s: string): { en: string; es?: string; ro?: string; show: { es: boolean; ro: boolean } } {
  const { dict, es, ro } = useContext(LangContext);
  const d = dict?.[s];
  const show = { es, ro };
  if (!d) return { en: s, show };
  if (d.en != null) return { en: d.en, es: s, ro: d.ro, show };
  return { en: s, es: d.es, ro: d.ro, show };
}

/** The three versions of a source string, outside React (for narration). */
export function trOf(dict: Dict | null, s: string): { en: string; es?: string; ro?: string } {
  const d = dict?.[s];
  if (!d) return { en: s };
  if (d.en != null) return { en: d.en, es: s, ro: d.ro };
  return { en: s, es: d.es, ro: d.ro };
}
