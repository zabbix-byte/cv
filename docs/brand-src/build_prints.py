"""Photos for the inner pages, printed in the site's one ink (see the role photos in app.css).

    python -X utf8 docs/brand-src/build_prints.py PHOTO NAME [--crop LEFT,TOP,WIDTH,HEIGHT]
                                                  [--width 720] [--gamma 1.0]

Writes static/img/prints/NAME.webp, ink on paper, and NAME-dark.webp, light ink on the dark page.
The dark one is a positive (light stays light), not the paper print inverted. A halftone, as in
the portrait, only works for a simple subject like a face; a room full of hardware turns to mush.
Only the prints reach the repo: not the photo, and not its EXIF (a phone stores where each photo
was taken). The colours are the tokens' paper and ink (frontend/src/styles/tokens.css).
"""
import argparse

from PIL import Image, ImageOps

from paths import REPO

OUT = REPO / "static/img/prints"
LIGHT = ((0xF6, 0xF7, 0xF4), (0x1C, 0x25, 0x41))  # --color-bg, --color-ink
DARK = ((0x11, 0x17, 0x2A), (0xE9, 0xEC, 0xF2))  # the same in dark mode


def tint(grey, paper, ink):
    """grey 0..255 to a colour between paper (0) and ink (255)."""
    return Image.merge("RGB", [grey.point(lambda v, p=p, i=i: round(p + (i - p) * v / 255)) for p, i in zip(paper, ink)])


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("photo")
    ap.add_argument("name")
    ap.add_argument("--crop", help="LEFT,TOP,WIDTH,HEIGHT in the upright photo's pixels")
    ap.add_argument("--width", type=int, default=720, help="twice the widest it is shown")
    ap.add_argument("--gamma", type=float, default=1.0, help=">1 lightens the mid-tones")
    args = ap.parse_args()

    photo = ImageOps.exif_transpose(Image.open(args.photo)).convert("L")
    if args.crop:
        left, top, width, height = (int(v) for v in args.crop.split(","))
        photo = photo.crop((left, top, left + width, top + height))
    size = (args.width, round(args.width * photo.height / photo.width))
    lum = ImageOps.autocontrast(photo.resize(size, Image.LANCZOS), cutoff=1)
    lum = lum.point(lambda v: round(255 * (v / 255) ** (1 / args.gamma)))

    OUT.mkdir(parents=True, exist_ok=True)
    tint(ImageOps.invert(lum), *LIGHT).save(OUT / f"{args.name}.webp", quality=80, method=6)
    tint(lum, *DARK).save(OUT / f"{args.name}-dark.webp", quality=80, method=6)
    for suffix in (".webp", "-dark.webp"):
        path = OUT / f"{args.name}{suffix}"
        print(path, size, path.stat().st_size, "bytes")


if __name__ == "__main__":
    main()
