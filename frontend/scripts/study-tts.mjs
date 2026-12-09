// Records the study page's English text with ElevenLabs, so the narrator plays a real voice instead of
// the browser's. Resumable: files already recorded are skipped, and it stops at the character budget
// (and at what the account has left). The page falls back to the browser voice for anything missing.
//
// Usage (from frontend/):
//   node scripts/study-tts.mjs --set traps [--budget 35000] [--voice <id>] [--model <id>] [--dry]
// Sets: traps (exam traps of every topic), points (key points), titles, screens (notes of the recreated
// screens). Several: --set traps,titles.
// Output: ../static/audio/study/<id>.mp3 and index.json (the list of ids). id = fnv1a(English text),
// the same hash the page computes (src/study/voice.ts).
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const study = join(here, "..", "src", "study");
const out = join(here, "..", "..", "static", "audio", "study");
const arg = (k, d) => {
  const i = process.argv.indexOf(k);
  return i > 0 ? process.argv[i + 1] : d;
};
const sets = arg("--set", "traps").split(",");
const budget = Number(arg("--budget", "1000000"));
// Alice: clear British "educational" voice, a premade voice available on every account.
const voice = arg("--voice", "Xb7hH8MSUJpSbSDYk0k2");
const model = arg("--model", "eleven_multilingual_v2");
const dry = process.argv.includes("--dry");
// The key: ELEVENLABS_API_KEY from the environment or from frontend/.env.local (git-ignored).
const envFile = join(here, "..", ".env.local");
const fromFile = existsSync(envFile) ? /^ELEVENLABS_API_KEY=(.+)$/m.exec(readFileSync(envFile, "utf8"))?.[1]?.trim() : undefined;
const key = process.env.ELEVENLABS_API_KEY || fromFile;
if (!dry && !key) {
  console.log("Falta ELEVENLABS_API_KEY (en el entorno o en frontend/.env.local), o usa --dry.");
  process.exit(1);
}

/** 32-bit FNV-1a as 8 hex digits; must match fnv() in src/study/voice.ts. */
export function fnv(s) {
  let h = 0x811c9dc5;
  for (const ch of s) {
    h ^= ch.codePointAt(0);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, "0");
}
/** What the voice says: same cleaning as the page. */
const clean = (s) =>
  s
    .replace(/`/g, "")
    .replace(/\{\{([^}]*)\}\}/g, "$1")
    .replace(/→/g, ", then ")
    .replace(/\s*[|·]\s*/g, ", ")
    .replace(/_/g, " ");

// The content, with the extras merged in, like the app does.
const imp = async (p) => import(pathToFileURL(join(study, p)).href);
const { STUDY, DOM } = await imp("data.ts");
const PRACTICE = {};
for (let n = 1; n <= 9; n++) PRACTICE[n] = (await imp(`practice/s${n}.ts`))[`S${n}`];
const { mergeExtras } = await imp("extra/merge.ts");
const extras = [];
for (const [f, name] of [["s1", "EXTRA_S1"], ["s2s6", "EXTRA_S2S6"], ["s4s9", "EXTRA_S4S9"]]) extras.push(...(await imp(`extra/${f}.ts`))[name]);
mergeExtras(STUDY, PRACTICE, extras);
const dict = {};
for (const f of readdirSync(join(study, "i18n")).filter((f) => f.endsWith(".json"))) Object.assign(dict, JSON.parse(readFileSync(join(study, "i18n", f), "utf8")));
const en = (s) => dict[s]?.en ?? s;

const texts = [];
const add = (s) => s && !texts.includes(en(s)) && texts.push(en(s));
for (const d of DOM)
  for (const tp of STUDY[d.n] ?? []) {
    if (sets.includes("titles")) add(tp.t);
    if (sets.includes("points")) tp.b.forEach(add);
    if (sets.includes("traps")) (tp.x ?? []).forEach(add);
  }
if (sets.includes("screens")) {
  const src = readFileSync(join(study, "mocks.tsx"), "utf8");
  for (const m of src.matchAll(/notes: \[([\s\S]*?)\n    \]/g)) for (const x of m[1].matchAll(/"((?:[^"\\]|\\.)*)"/g)) add(JSON.parse('"' + x[1] + '"'));
}

mkdirSync(out, { recursive: true });
const indexFile = join(out, "index.json");
const index = new Set(existsSync(indexFile) ? JSON.parse(readFileSync(indexFile, "utf8")) : []);
const todo = texts.filter((t) => !index.has(fnv(t)));
const cost = todo.reduce((a, t) => a + clean(t).length, 0);
console.log(`${texts.length} textos en [${sets}], ${texts.length - todo.length} ya grabados, faltan ${todo.length} (${cost} caracteres).`);

let left = budget;
if (!dry) {
  const s = await (await fetch("https://api.elevenlabs.io/v1/user/subscription", { headers: { "xi-api-key": key } })).json();
  const acc = s.character_limit - s.character_count;
  console.log(`Cuenta: quedan ${acc} caracteres (se renueva ${new Date(s.next_character_count_reset_unix * 1000).toISOString().slice(0, 10)}).`);
  left = Math.min(budget, acc);
}
if (dry) process.exit(0);

let spent = 0;
for (const t of todo) {
  const say = clean(t);
  if (say.length > left - spent) {
    console.log(`Presupuesto agotado: ${spent} caracteres gastados.`);
    break;
  }
  const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voice}?output_format=mp3_44100_64`, {
    method: "POST",
    headers: { "xi-api-key": key, "content-type": "application/json" },
    body: JSON.stringify({ text: say, model_id: model, language_code: model.includes("multilingual_v2") ? undefined : "en", voice_settings: { stability: 0.5, similarity_boost: 0.75, style: 0.1, use_speaker_boost: true } }),
  });
  if (!r.ok) {
    console.log(`Error ${r.status}: ${(await r.text()).slice(0, 200)}`);
    break;
  }
  const id = fnv(t);
  writeFileSync(join(out, id + ".mp3"), Buffer.from(await r.arrayBuffer()));
  index.add(id);
  writeFileSync(indexFile, JSON.stringify([...index].sort()));
  spent += say.length;
  console.log(`✓ ${id} (${say.length}) ${say.slice(0, 60)}`);
}
console.log(`Hecho: ${spent} caracteres, ${index.size} audios en total.`);
