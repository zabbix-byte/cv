"""Halftone portrait for the home page hero, from a photo.

    python -X utf8 docs/brand-src/build_portrait.py PHOTO [--crop LEFT,TOP,WIDTH,HEIGHT] [--cols 64]
                                                          [--gamma 1.0] [--vignette 0.18]

Writes to static/img/portrait/ (the photo itself is not copied into the repo):
- tones.png      one grey pixel per halftone cell, dark = more ink. The WebGL field reads it and
                 prints one dot per cell (frontend/src/islands/sku-field.tsx).
- halftone.png   the same dots as a transparent mask, for phones, reduced motion and Quick read.
                 CSS fills it with the ink colour, so it follows light and dark mode.
- portrait.json  its size, which the template uses for the aspect ratio.
Dot diameter is cell * sqrt(tone) * 1.15, in both places, so the two prints match.

The crop is in the photo's pixels; without it, the largest centred 3:4 box is used. The edges fade
to paper (vignette) so the background doesn't print as a grey block.
"""
import argparse
import json
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageOps

from paths import REPO

OUT = REPO / "static/img/portrait"
SCALE = 12  # px per cell in halftone.png
DOT = 1.15  # dot diameter = cell * sqrt(tone) * DOT


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("photo")
    ap.add_argument("--crop", help="LEFT,TOP,WIDTH,HEIGHT in the photo's pixels")
    ap.add_argument("--cols", type=int, default=64)
    ap.add_argument("--gamma", type=float, default=1.0, help=">1 lightens the mid-tones")
    ap.add_argument("--vignette", type=float, default=0.18, help="width of the fade to paper, 0 to 0.5")
    args = ap.parse_args()

    photo = ImageOps.exif_transpose(Image.open(args.photo)).convert("L")
    if args.crop:
        left, top, width, height = (int(v) for v in args.crop.split(","))
    else:
        width = min(photo.width, round(photo.height * 3 / 4))
        height = round(width * 4 / 3)
        left, top = (photo.width - width) // 2, (photo.height - height) // 2
    photo = photo.crop((left, top, left + width, top + height))

    cols = args.cols
    rows = round(cols * height / width)
    small = photo.filter(ImageFilter.GaussianBlur(radius=max(1, width / cols / 3)))
    small = ImageOps.autocontrast(small.resize((cols, rows), Image.LANCZOS), cutoff=2)

    tones = []
    for y in range(rows):
        for x in range(cols):
            tone = 1 - (small.getpixel((x, y)) / 255) ** (1 / args.gamma)
            # Fade to paper towards the edges (an oval vignette).
            dx = abs((x + 0.5) / cols - 0.5) * 2
            dy = abs((y + 0.5) / rows - 0.5) * 2
            d = (dx ** 2 + dy ** 2) ** 0.5
            edge = 1 - args.vignette * 2
            fade = 1 if d <= edge else max(0.0, 1 - (d - edge) / (1.42 - edge) * 1.6)
            tones.append(max(0.0, min(1.0, tone * fade)))

    OUT.mkdir(parents=True, exist_ok=True)
    tone_map = Image.new("L", (cols, rows))
    tone_map.putdata([round(255 * (1 - t)) for t in tones])
    tone_map.save(OUT / "tones.png", optimize=True)

    # Draw at 2x and scale down, for round dots.
    ss = 2
    big = Image.new("L", (cols * SCALE * ss, rows * SCALE * ss), 0)
    draw = ImageDraw.Draw(big)
    cell = SCALE * ss
    for i, t in enumerate(tones):
        if t <= 0.04:
            continue
        x, y = i % cols, i // cols
        r = cell * (t ** 0.5) * DOT / 2
        cx, cy = (x + 0.5) * cell, (y + 0.5) * cell
        draw.ellipse((cx - r, cy - r, cx + r, cy + r), fill=255)
    alpha = big.resize((cols * SCALE, rows * SCALE), Image.LANCZOS)
    mask = Image.new("LA", alpha.size, 0)
    mask.putalpha(alpha)
    mask.save(OUT / "halftone.png", optimize=True)

    (OUT / "portrait.json").write_text(
        json.dumps({"width": cols * SCALE, "height": rows * SCALE, "cols": cols, "rows": rows}) + "\n",
        encoding="utf-8",
    )
    for name in ("tones.png", "halftone.png", "portrait.json"):
        print(OUT / name, (OUT / name).stat().st_size, "bytes")


if __name__ == "__main__":
    main()
