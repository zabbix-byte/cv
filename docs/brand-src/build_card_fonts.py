"""Fonts for the GitHub card (/github.svg), embedded in the SVG itself.

    python -X utf8 docs/brand-src/build_card_fonts.py

GitHub shows the card as an image, and an SVG shown as an image can't load fonts from anywhere,
so the card carries its own: STIX Two Text (regular, italic, medium) and Fragment Mono, cut down
to Latin and with every layout feature dropped. Without kerning or ligatures the text sets at
exactly the sum of its advances, which this file also records (in em), so services/github_card.py
can wrap lines and put the highlighter behind a phrase without a browser to measure it.

Writes services/card_fonts.json. Needs fonttools and brotli.
"""
import base64
import io
import json

from fontTools import subset
from fontTools.ttLib import TTFont

from paths import REPO

FONTS = REPO / "static/fonts"
OUT = REPO / "services/card_fonts.json"
FACES = {
    "serif": "STIXTwoText-Regular.woff2",
    "italic": "STIXTwoText-Italic.woff2",
    "medium": "STIXTwoText-Medium.woff2",
    "mono": "FragmentMono-Regular-latin.woff2",
}
# Basic Latin, the Latin-1 letters (names in the lab card), and the typographer's marks the copy uses.
CHARS = [chr(c) for c in range(0x20, 0x7F)] + [chr(c) for c in range(0xC0, 0x100)] + list("’‘“”–…·×")


def build(file):
    font = TTFont(FONTS / file)
    opts = subset.Options()
    opts.layout_features = []  # no kerning, no ligatures: what is measured is what is drawn
    opts.flavor = "woff2"
    opts.name_IDs = []
    opts.notdef_outline = True
    sub = subset.Subsetter(opts)
    sub.populate(text="".join(CHARS))
    sub.subset(font)
    buf = io.BytesIO()
    font.flavor = "woff2"
    font.save(buf)
    upm = font["head"].unitsPerEm
    cmap, hmtx = font.getBestCmap(), font["hmtx"]
    adv = {ch: round(hmtx[cmap[ord(ch)]][0] / upm, 4) for ch in CHARS if ord(ch) in cmap}
    return {"woff2": base64.b64encode(buf.getvalue()).decode("ascii"), "adv": adv}


def main():
    data = {name: build(file) for name, file in FACES.items()}
    OUT.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    for name, face in data.items():
        print(f"{name}: {len(face['woff2']) * 3 // 4} bytes, {len(face['adv'])} characters")
    print(OUT, OUT.stat().st_size, "bytes")


if __name__ == "__main__":
    main()
