"""Records the study page's English text with Kokoro-82M on the local GPU (free, Apache-2.0 voices).

Pairs with study-tts.mjs, which collects the texts and names each file by the hash the page computes:

    node scripts/study-tts.mjs --set all --dump texts.json
    python scripts/study-tts-local.py texts.json [--voice af_heart] [--speed 1.0]
    python scripts/study-tts-local.py --samples <dir>     (one sentence per voice, to choose one)

Needs: pip install torch (CUDA build) kokoro lameenc. Output: ../static/audio/study/<id>.mp3 (mono, 32 kbps,
small enough to keep in the repo) and index.json. Resumable: ids already in index.json are skipped.
"""

import argparse
import json
import sys
from pathlib import Path

import lameenc
import numpy as np
from kokoro import KPipeline

OUT = Path(__file__).resolve().parents[2] / "static" / "audio" / "study"
RATE = 24000
SAMPLE = (
    "Liquid clustering replaces partitioning and Z-order: you can change the clustering keys at any time, "
    "and OPTIMIZE only rewrites the files that need it."
)
VOICES = ["af_heart", "af_bella", "af_nicole", "am_michael", "am_fenrir", "bf_emma", "bm_george", "bm_fable"]


def mp3(audio: np.ndarray) -> bytes:
    enc = lameenc.Encoder()
    enc.set_bit_rate(32)
    enc.set_in_sample_rate(RATE)
    enc.set_channels(1)
    enc.set_quality(2)
    pcm = (np.clip(audio, -1, 1) * 32767).astype(np.int16).tobytes()
    return bytes(enc.encode(pcm) + enc.flush())


def synth(pipes: dict, text: str, voice: str, speed: float) -> np.ndarray:
    lang = voice[0]  # a = American English, b = British English
    if lang not in pipes:
        pipes[lang] = KPipeline(lang_code=lang, repo_id="hexgrad/Kokoro-82M")
    parts = [a.cpu().numpy() if hasattr(a, "cpu") else a for _, _, a in pipes[lang](text, voice=voice, speed=speed)]
    gap = np.zeros(int(RATE * 0.12), dtype=np.float32)
    return np.concatenate([x for p in parts for x in (p, gap)]) if parts else gap


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("texts", nargs="?")
    ap.add_argument("--voice", default="af_heart")
    ap.add_argument("--speed", type=float, default=1.0)
    ap.add_argument("--samples")
    a = ap.parse_args()
    pipes: dict = {}

    if a.samples:
        d = Path(a.samples)
        d.mkdir(parents=True, exist_ok=True)
        for v in VOICES:
            (d / f"{v}.mp3").write_bytes(mp3(synth(pipes, SAMPLE, v, a.speed)))
            print("muestra", v)
        return

    if not a.texts:
        sys.exit("Falta el fichero de textos (node scripts/study-tts.mjs --set all --dump texts.json).")
    todo = json.loads(Path(a.texts).read_text(encoding="utf8"))
    OUT.mkdir(parents=True, exist_ok=True)
    index_file = OUT / "index.json"
    index = set(json.loads(index_file.read_text())) if index_file.exists() else set()
    todo = [t for t in todo if t["id"] not in index]
    print(f"{len(todo)} textos por grabar con {a.voice}")
    for i, t in enumerate(todo, 1):
        (OUT / f"{t['id']}.mp3").write_bytes(mp3(synth(pipes, t["say"], a.voice, a.speed)))
        index.add(t["id"])
        if i % 25 == 0 or i == len(todo):
            index_file.write_text(json.dumps(sorted(index), separators=(",", ":")))
            print(f"{i}/{len(todo)}", flush=True)


if __name__ == "__main__":
    main()
