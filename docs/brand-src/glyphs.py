"""Glyph outlines from the self-hosted STIX Two Text variable font, as SVG path data.

Usage (as a module): outline("vi", wght=560) -> (path_d, advance, bbox)
Coordinates are font units (1000/em), y pointing down, baseline at y=0, origin at the pen start.
"""
import io
import sys
from functools import lru_cache
from pathlib import Path

from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

from paths import REPO

VAR = REPO / "static/fonts/stix-var-latin.woff2"


@lru_cache(maxsize=None)
def font_at(wght: int) -> TTFont:
    f = TTFont(VAR)
    inst = instancer.instantiateVariableFont(f, {"wght": wght})
    buf = io.BytesIO()
    inst.flavor = None
    inst.save(buf)
    buf.seek(0)
    return TTFont(buf)


def outline(text: str, wght: int = 560, tracking: float = 0.0):
    f = font_at(wght)
    gs = f.getGlyphSet()
    cmap = f.getBestCmap()
    hmtx = f["hmtx"]
    pen = SVGPathPen(gs, ntos=lambda v: f"{v:.1f}".rstrip("0").rstrip("."))
    bp = BoundsPen(gs)
    x = 0.0
    names = [cmap[ord(c)] for c in text]
    # kerning via GPOS is skipped: two-letter monogram, spacing is set by hand with `tracking`.
    for i, name in enumerate(names):
        t = TransformPen(pen, (1, 0, 0, -1, x, 0))
        gs[name].draw(t)
        tb = TransformPen(bp, (1, 0, 0, -1, x, 0))
        gs[name].draw(tb)
        x += hmtx[name][0] + (tracking if i < len(names) - 1 else 0)
    return pen.getCommands(), x, bp.bounds


if __name__ == "__main__":
    for s in sys.argv[1:]:
        d, adv, bb = outline(s)
        print(s, adv, bb)
