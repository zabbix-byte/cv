"""Monogram and favicon sources. Letters are converted to paths, so nothing depends on fonts.

python -X utf8 build_mark.py preview   -> mark-preview.html (options side by side)
python -X utf8 build_mark.py final     -> monogram.svg, favicon.svg in OUT
"""
import sys
from pathlib import Path

from glyphs import outline
from marker import band, streaks

from paths import BRAND as OUT, BUILD as HERE

PAPER, INK, MARKER, ON_MARKER = "#F6F7F4", "#1C2541", "#F5E663", "#11172A"
D_PAPER, D_INK, D_MARKER = "#11172A", "#E9ECF2", "#E8D84A"


def mark_group(text, wght, band_y, pad_x=60, seed=7, rot=-3, tracking=0, ragged=0.22, with_streaks=True):
    """Returns (inner svg, bbox) in font units: letters over a highlighter band."""
    d, adv, (bx0, by0, bx1, by1) = outline(text, wght, tracking)
    y0, y1 = band_y
    bx = (bx0 - pad_x, bx1 + pad_x)
    bd = band(bx[0], bx[1], y0, y1, seed=seed, ragged=ragged)
    cx, cy = (bx0 + bx1) / 2, (y0 + y1) / 2
    parts = [f'<g transform="rotate({rot} {cx:.0f} {cy:.0f})"><path class="mk" d="{bd}"/>']
    if with_streaks:
        for a, ya, b, yb in streaks(bx[0], bx[1], y0, y1, seed=seed + 1, n=2):
            parts.append(
                f'<path class="st" d="M{a:.0f} {ya:.0f} L{b:.0f} {yb:.0f}" stroke-width="{(y1 - y0) * 0.035:.0f}" fill="none"/>'
            )
    parts.append("</g>")
    parts.append(f'<path class="ink" d="{d}"/>')
    # overall box, including the band
    top = min(by0, y0 - 40)
    bot = max(by1, y1 + 40)
    left = bx[0] - 60
    right = bx[1] + 60
    return "".join(parts), (left, top, right, bot), d, bd, (cx, cy)


def svg_tile(inner, box, size, margin=0.16, bg=True, extra_style=""):
    left, top, right, bot = box
    w, h = right - left, bot - top
    avail = 1 - 2 * margin
    s = min(avail / w, avail / h)
    tx = 0.5 - s * (left + w / 2)
    ty = 0.5 - s * (top + h / 2)
    style = (
        f".bg{{fill:{PAPER}}}.ink{{fill:{INK}}}.mk{{fill:{MARKER}}}"
        f".st{{stroke:#E8D84A;stroke-linecap:round;opacity:.55}}{extra_style}"
    )
    bgrect = '<rect class="bg" width="1" height="1"/>' if bg else ""
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1" width="{size}" height="{size}">'
        f"<style>{style}</style>{bgrect}"
        f'<g transform="translate({tx:.5f} {ty:.5f}) scale({s:.6f})">{inner}</g></svg>'
    )


OPTIONS = {
    "a r.06": dict(text="vi", wght=560, band_y=(-360, 70), ragged=0.06),
    "b r.10": dict(text="vi", wght=560, band_y=(-360, 70), ragged=0.10, seed=11),
    "c r.10 s4": dict(text="vi", wght=580, band_y=(-380, 60), ragged=0.10, seed=4, rot=-2),
    "fav": dict(text="vi", wght=700, band_y=(-330, 50), ragged=0.05, seed=4, rot=-2, pad_x=30, with_streaks=False),
}


def preview():
    cells = []
    for name, o in OPTIONS.items():
        inner, box, *_ = mark_group(**o)
        m = 0.02 if name == "fav" else 0.14
        row = "".join(svg_tile(inner, box, s, margin=m) for s in (256, 64, 32, 16))
        cells.append(f'<div class="row"><p>{name}</p>{row}</div>')
    html = (
        "<!DOCTYPE html><html><head><meta charset='utf-8'><style>"
        "body{margin:0;padding:24px;background:#fff;font:14px sans-serif}"
        ".row{display:flex;align-items:center;gap:24px;margin-bottom:16px}.row p{width:70px}"
        "</style></head><body>" + "".join(cells) + "</body></html>"
    )
    (HERE / "mark-preview.html").write_text(html, encoding="utf-8")


MONOGRAM = dict(text="vi", wght=560, band_y=(-360, 70), ragged=0.10, seed=11)
FAVICON = dict(text="vi", wght=700, band_y=(-330, 50), ragged=0.05, seed=4, rot=-2, pad_x=30, with_streaks=False)


def fit(box, margin, unit=1000):
    left, top, right, bot = box
    w, h = right - left, bot - top
    s = min((1 - 2 * margin) * unit / w, (1 - 2 * margin) * unit / h)
    return unit / 2 - s * (left + w / 2), unit / 2 - s * (top + h / 2), s


def monogram_svg(margin=0.14):
    inner, box, *_ = mark_group(**MONOGRAM)
    tx, ty, s = fit(box, margin)
    return (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000" width="512" height="512" '
        'role="img" aria-label="Vasile Ovidiu Ichim">'
        f"<style>.bg{{fill:{PAPER}}}.ink{{fill:{INK}}}.mk{{fill:{MARKER}}}"
        ".st{stroke:#E8D84A;stroke-linecap:round;opacity:.55}</style>"
        '<rect class="bg" width="1000" height="1000"/>'
        f'<g transform="translate({tx:.1f} {ty:.1f}) scale({s:.5f})">{inner}</g></svg>\n'
    )


def favicon_svg(margin=0.035, radius=140):
    _, box, letters, bd, (cx, cy) = mark_group(**FAVICON)
    rot = FAVICON["rot"]
    tx, ty, s = fit(box, margin)
    rt = f'rotate({rot} {cx:.0f} {cy:.0f})'
    return (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000">'
        f"<style>.bg{{fill:{PAPER}}}.ink{{fill:{INK}}}.mk{{fill:{MARKER}}}.on{{fill:{INK}}}"
        "@media (prefers-color-scheme: dark){"
        f".bg{{fill:{D_PAPER}}}.ink{{fill:{D_INK}}}.mk{{fill:{D_MARKER}}}.on{{fill:{ON_MARKER}}}}}</style>"
        f'<defs><clipPath id="b"><path transform="{rt}" d="{bd}"/></clipPath></defs>'
        f'<rect class="bg" width="1000" height="1000" rx="{radius}"/>'
        f'<g transform="translate({tx:.1f} {ty:.1f}) scale({s:.5f})">'
        f'<path class="mk" transform="{rt}" d="{bd}"/>'
        f'<path class="ink" d="{letters}"/>'
        f'<path class="on" clip-path="url(#b)" d="{letters}"/></g></svg>\n'
    )


def final():
    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / "monogram.svg").write_text(monogram_svg(), encoding="utf-8")
    (OUT / "favicon.svg").write_text(favicon_svg(), encoding="utf-8")
    # render sources: favicon in dark mode forced (to check the swap) and the touch icon
    dark = favicon_svg().replace("@media (prefers-color-scheme: dark){", "@media all{")
    (HERE / "favicon-dark-check.svg").write_text(dark, encoding="utf-8")


if __name__ == "__main__":
    if sys.argv[1:] == ["final"]:
        final()
    else:
        preview()
