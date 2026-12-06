"""Halftone portrait for the home page hero, from a photo.

    python -X utf8 docs/brand-src/build_portrait.py PHOTO [--crop LEFT,TOP,WIDTH,HEIGHT] [--cols 64]
                                                          [--gamma 1.0] [--vignette 0.18] [--mask MASK]
                                                          [--fade-from 0.6] [--dark-gamma 1.8]

Writes to static/img/portrait/ (the photo itself is not copied into the repo):
- tones.png         one pixel per halftone cell, dark = more ink: red for light mode, green for
                    dark mode. The WebGL field reads it and prints one dot per cell
                    (frontend/src/islands/sku-field.tsx).
- halftone.png      the light mode dots as a transparent mask, for phones, reduced motion and
                    Quick read. CSS fills it with the ink colour.
- halftone-dark.png the same for dark mode.
- portrait.json     its size, which the template uses for the aspect ratio.
Dot diameter is cell * sqrt(tone) * 1.15, in both places, so the two prints match.

On paper the dots are dark, so they grow where the photo is dark. In dark mode they are light,
and the same dots would print a negative (a bright beard, dark skin): there they grow where the
photo is light, and only inside the person, so the background stays empty.

The crop is in the photo's pixels; without it, the largest centred 3:4 box is used. The edges fade
to paper (vignette) so the background doesn't print as a grey block. A busy background (leaves, a
wall) still would: --mask takes a greyscale image the size of the photo, white where the person
is, and everything else turns to paper before the dots are made. Like the photo, the mask stays
out of the repo. Dark clothes print as a heavy block under the face: --fade-from lightens
everything below that fraction of the height, down to a quarter at the bottom edge.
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
    ap.add_argument("--mask", help="greyscale image the size of the photo: white keeps, black turns to paper")
    ap.add_argument("--fade-from", type=float, help="fraction of the height where the fade towards the bottom starts")
    ap.add_argument("--dark-gamma", type=float, default=1.8, help="dark mode: >1 keeps only the brighter parts")
    args = ap.parse_args()

    photo = ImageOps.exif_transpose(Image.open(args.photo)).convert("L")
    keep = Image.open(args.mask).convert("L").resize(photo.size) if args.mask else Image.new("L", photo.size, 255)
    on_paper = Image.composite(photo, Image.new("L", photo.size, 255), keep)
    if args.crop:
        left, top, width, height = (int(v) for v in args.crop.split(","))
    else:
        width = min(photo.width, round(photo.height * 3 / 4))
        height = round(width * 4 / 3)
        left, top = (photo.width - width) // 2, (photo.height - height) // 2
    box = (left, top, left + width, top + height)

    cols = args.cols
    rows = round(cols * height / width)
    blur = ImageFilter.GaussianBlur(radius=max(1, width / cols / 3))

    def cells(image):
        return image.crop(box).filter(blur).resize((cols, rows), Image.LANCZOS)

    small = ImageOps.autocontrast(cells(on_paper), cutoff=2)
    raw = cells(photo)
    cover = keep.crop(box).resize((cols, rows), Image.BOX)
    # Light and dark in the person alone, for dark mode (the white paper would set the top).
    inside = sorted(raw.getpixel((x, y)) for y in range(rows) for x in range(cols) if cover.getpixel((x, y)) > 128)
    lo, hi = inside[len(inside) * 2 // 100], inside[len(inside) * 98 // 100]

    light, dark = [], []
    for y in range(rows):
        for x in range(cols):
            # Fade to paper towards the edges (an oval vignette).
            dx = abs((x + 0.5) / cols - 0.5) * 2
            dy = abs((y + 0.5) / rows - 0.5) * 2
            d = (dx ** 2 + dy ** 2) ** 0.5
            edge = 1 - args.vignette * 2
            fade = 1 if d <= edge else max(0.0, 1 - (d - edge) / (1.42 - edge) * 1.6)
            fy = (y + 0.5) / rows
            if args.fade_from is not None and fy > args.fade_from:
                fade *= 1 - 0.75 * (fy - args.fade_from) / (1 - args.fade_from)
            ink = 1 - (small.getpixel((x, y)) / 255) ** (1 / args.gamma)
            lum = min(1.0, max(0.0, (raw.getpixel((x, y)) - lo) / max(1, hi - lo)))
            light.append(max(0.0, min(1.0, ink * fade)))
            dark.append(max(0.0, min(1.0, lum ** args.dark_gamma * cover.getpixel((x, y)) / 255 * fade)))

    OUT.mkdir(parents=True, exist_ok=True)
    tone_map = Image.new("RGB", (cols, rows))
    tone_map.putdata([(round(255 * (1 - a)), round(255 * (1 - b)), 0) for a, b in zip(light, dark)])
    tone_map.save(OUT / "tones.png", optimize=True)
    print_dots(light, cols, rows, OUT / "halftone.png")
    print_dots(dark, cols, rows, OUT / "halftone-dark.png")

    (OUT / "portrait.json").write_text(
        json.dumps({"width": cols * SCALE, "height": rows * SCALE, "cols": cols, "rows": rows}) + "\n",
        encoding="utf-8",
    )
    for name in ("tones.png", "halftone.png", "halftone-dark.png", "portrait.json"):
        print(OUT / name, (OUT / name).stat().st_size, "bytes")


def print_dots(tones, cols, rows, path):
    """The dots as a transparent mask. Drawn at 2x and scaled down, for round dots."""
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
    mask.save(path, optimize=True)


if __name__ == "__main__":
    main()
