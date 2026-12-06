"""The buyer's highlighter as SVG path data: a felt-tip stroke with slightly ragged ends.

band(x0, x1, y0, y1, seed) returns a closed path. Top and bottom edges wobble a hair,
the ends are cut unevenly the way a chisel tip leaves the paper.
"""
import math
import random


def _fmt(v):
    return f"{v:.1f}".rstrip("0").rstrip(".")


def band(x0, x1, y0, y1, seed=7, wobble=0.012, ragged=0.22, end_pts=6, edge_pts=10, slant=0.18):
    """x0..x1 horizontal extent, y0 top, y1 bottom (y down). Proportions are relative to height.

    slant: chisel tip angle, the ends lean (top further right than bottom), as a fraction of height.
    """
    rnd = random.Random(seed)
    h = y1 - y0
    pts = []
    # top edge, left to right
    for i in range(edge_pts + 1):
        t = i / edge_pts
        x = x0 + (x1 - x0) * t
        pts.append((x + h * slant * 0.5, y0 + h * wobble * rnd.uniform(-1, 1)))
    # right end, top to bottom: ragged, leaning with the chisel
    for i in range(1, end_pts):
        t = i / end_pts
        x = x1 + h * slant * (0.5 - t) + h * ragged * rnd.uniform(-0.5, 0.35)
        pts.append((x, y0 + h * t))
    # bottom edge, right to left
    for i in range(edge_pts + 1):
        t = i / edge_pts
        x = x1 - (x1 - x0) * t
        pts.append((x - h * slant * 0.5, y1 + h * wobble * rnd.uniform(-1, 1)))
    # left end, bottom to top
    for i in range(1, end_pts):
        t = i / end_pts
        x = x0 - h * slant * (0.5 - t) + h * ragged * rnd.uniform(-0.35, 0.5)
        pts.append((x, y1 - h * t))
    d = "M" + " L".join(f"{_fmt(x)} {_fmt(y)}" for x, y in pts) + " Z"
    return d


def streaks(x0, x1, y0, y1, seed=3, n=2):
    """Thin darker lines along the band, where the felt overlapped itself."""
    rnd = random.Random(seed)
    h = y1 - y0
    out = []
    for _ in range(n):
        y = y0 + h * rnd.uniform(0.2, 0.8)
        a = x0 + (x1 - x0) * rnd.uniform(0.0, 0.25)
        b = x1 - (x1 - x0) * rnd.uniform(0.0, 0.3)
        out.append((a, y, b, y + h * rnd.uniform(-0.03, 0.03)))
    return out
