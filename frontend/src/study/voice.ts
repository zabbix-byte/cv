// Narration with the browser's own speech engine (Web Speech API): no files, no network, the voices
// installed on the device. English first, because the exam is in English; Spanish or Romanian after it
// as a second pass when chosen. Settings live in localStorage.
import { useEffect, useState } from "react";

export type VoiceLang = "en" | "es" | "en-es" | "en-ro";
export type VoiceSettings = { on: boolean; lang: VoiceLang; rate: number };
export type Line = { text: string; lang: "en" | "es" | "ro" };

const KEY = "dep-voice-v1";
const DEFAULT: VoiceSettings = { on: false, lang: "en", rate: 1 };
export const VOICE_LANGS: [VoiceLang, string][] = [
  ["en", "EN"],
  ["es", "ES"],
  ["en-es", "EN → ES"],
  ["en-ro", "EN → RO"],
];
export const RATES = [0.8, 1, 1.2, 1.4];

export const canSpeak = () => typeof window !== "undefined" && "speechSynthesis" in window;

export function loadVoice(): VoiceSettings {
  try {
    return { ...DEFAULT, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") };
  } catch {
    return DEFAULT;
  }
}

/** Settings shared by every narrator on the page, kept in sync between components. */
const subs = new Set<(v: VoiceSettings) => void>();
let current = loadVoice();
export function useVoice(): [VoiceSettings, (v: Partial<VoiceSettings>) => void] {
  const [v, setV] = useState(current);
  useEffect(() => {
    subs.add(setV);
    return () => void subs.delete(setV);
  }, []);
  const set = (p: Partial<VoiceSettings>) => {
    current = { ...current, ...p };
    localStorage.setItem(KEY, JSON.stringify(current));
    subs.forEach((f) => f(current));
    if (!current.on) stop();
  };
  return [v, set];
}

const BCP: Record<Line["lang"], string> = { en: "en-US", es: "es-ES", ro: "ro-RO" };

function pickVoice(lang: Line["lang"]) {
  const all = speechSynthesis.getVoices().filter((x) => x.lang.toLowerCase().startsWith(lang));
  // Prefer the natural (neural) voices Edge and Windows ship, then any local one.
  return all.find((x) => /natural|online|neural/i.test(x.name)) ?? all.find((x) => x.localService) ?? all[0];
}

/** Plain text to say: no backticks, code-ish symbols read sensibly. */
const clean = (s: string) =>
  s
    .replace(/`/g, "")
    .replace(/\{\{([^}]*)\}\}/g, "$1")
    .replace(/→/g, ", then ")
    .replace(/\s*[|·]\s*/g, ", ")
    .replace(/_/g, " ");

/** 32-bit FNV-1a as 8 hex digits; must match fnv() in scripts/study-tts.mjs. */
export function fnv(s: string) {
  let h = 0x811c9dc5;
  for (const ch of s) {
    h ^= ch.codePointAt(0)!;
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, "0");
}

// Recorded English (ElevenLabs, made with scripts/study-tts.mjs): played instead of the browser
// voice when a line has a file. The list loads once; without it everything uses the browser voice.
const AUDIO = "/static/audio/study/";
let recorded: Set<string> | null = null;
const loading = fetch(AUDIO + "index.json")
  .then((r) => (r.ok ? r.json() : []))
  .catch(() => [])
  .then((ids: string[]) => void (recorded = new Set(ids)));
let audio: HTMLAudioElement | null = null;

let run = 0;

export function stop() {
  run++;
  if (canSpeak()) speechSynthesis.cancel();
  audio?.pause();
  audio = null;
}

/** Says the lines one after another; a new call (or stop) interrupts the previous one. */
export function speak(lines: Line[], rate: number, onEnd?: () => void) {
  if (!canSpeak()) return;
  stop();
  const me = run;
  let i = 0;
  const next = () => {
    if (me !== run) return;
    const l = lines[i++];
    if (!l) return onEnd?.();
    const id = l.lang === "en" ? fnv(l.text) : l.lang === "es" ? fnv("es|" + l.text) : "";
    if (recorded?.has(id)) {
      audio = new Audio(AUDIO + id + ".mp3");
      audio.playbackRate = rate;
      audio.onended = next;
      audio.onerror = () => sayWithBrowser(l);
      audio.play().catch(() => sayWithBrowser(l));
      return;
    }
    sayWithBrowser(l);
  };
  const sayWithBrowser = (l: Line) => {
    if (me !== run) return;
    const u = new SpeechSynthesisUtterance(clean(l.text));
    u.lang = BCP[l.lang];
    const vc = pickVoice(l.lang);
    if (vc) u.voice = vc;
    u.rate = rate;
    u.onend = next;
    u.onerror = next;
    speechSynthesis.speak(u);
  };
  // Wait for the list of recordings, then for the voices (they load late in some browsers).
  const start = () => {
    if (speechSynthesis.getVoices().length) return next();
    let started = false;
    const go = () => {
      if (started) return;
      started = true;
      next();
    };
    speechSynthesis.addEventListener("voiceschanged", go, { once: true });
    setTimeout(go, 600);
  };
  if (recorded) start();
  else void loading.then(() => me === run && start());
}

/** Lines for a list of strings, in the chosen languages: the whole list in English, then translated. */
export function linesOf(items: { en: string; es?: string; ro?: string }[], lang: VoiceLang): Line[] {
  const en = items.map((x) => ({ text: x.en, lang: "en" as const }));
  const es = items.map((x) => ({ text: x.es ?? x.en, lang: (x.es ? "es" : "en") as Line["lang"] }));
  const ro = items.map((x) => ({ text: x.ro ?? x.en, lang: (x.ro ? "ro" : "en") as Line["lang"] }));
  if (lang === "en") return en;
  if (lang === "es") return es;
  return [...en, ...(lang === "en-es" ? es : ro)];
}

/** The chosen languages that have no installed voice (the browser would read them with another one). */
export function useMissingVoices(lang: VoiceLang): string[] {
  const [voices, setVoices] = useState<string[]>(() => (canSpeak() ? speechSynthesis.getVoices().map((v) => v.lang.toLowerCase()) : []));
  useEffect(() => {
    if (!canSpeak()) return;
    const upd = () => setVoices(speechSynthesis.getVoices().map((v) => v.lang.toLowerCase()));
    speechSynthesis.addEventListener("voiceschanged", upd);
    return () => speechSynthesis.removeEventListener("voiceschanged", upd);
  }, []);
  if (!voices.length) return [];
  const want = lang === "en" ? ["en"] : lang === "es" ? ["es"] : lang === "en-es" ? ["en", "es"] : ["en", "ro"];
  return want.filter((l) => !voices.some((v) => v.startsWith(l))).map((l) => l.toUpperCase());
}
