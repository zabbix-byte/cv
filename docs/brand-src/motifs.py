"""Small SVG motifs for the share images. Ink only, deterministic, one per page.

Every function takes a box (x, y, w, h) in canvas pixels and returns an SVG fragment string.
Colours come from CSS classes set by the page: .d (dot ink), .r (rule), .m (mono label),
.k (highlighter fill), .on (ink on the highlighter).
"""
import math
import random
import sys

from paths import REPO  # noqa: E402

sys.path.insert(0, str(REPO))
from cv import content  # noqa: E402

from marker import band  # noqa: E402


def f(v):
    return f"{v:.1f}".rstrip("0").rstrip(".")


def smoothstep(a, b, x):
    t = min(1.0, max(0.0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)


def hash1(n):
    return (math.sin(n * 12.9898) * 43758.5453) % 1.0


def curve(t):
    """Same seasonal curve as the hero shader (frontend/src/islands/sku-field.tsx)."""
    return 0.5 + 0.17 * math.sin(t * 12.566 + 0.6) * (0.7 + 0.3 * t) + 0.14 * (t - 0.5)


# --------------------------------------------------------------------------------------------
# The hero field: warehouse columns of stock that morph into a forecast curve.
def field(box, cols=70, pitch=6.0, r=1.5, morph=(0.30, 0.62), fut=0.66, with_band=False, seed=5,
          fade_left=0.0):
    x0, y0, w, h = box
    rnd = random.Random(seed)
    rows = int(h / pitch)
    dots, band_dots = [], []
    for i in range(cols):
        u = (i + 0.5) / cols
        m = smoothstep(morph[0], morph[1], u)
        height = 0.10 + 0.82 * (hash1(i + 3.0) ** 1.4)
        k_col = max(2, round(height * rows))
        forecast = u >= fut
        k_curve = 8 if forecast else 13
        k = max(2, round(k_col + (k_curve - k_col) * m))
        spread = 0.022 if forecast else 0.075
        for j in range(k):
            v_col = (j + 0.5) / rows
            a, b = rnd.random(), rnd.random()
            v_cur = curve(u) + (a - 0.5) * 2 * spread * (0.4 + b)
            v = v_col + (v_cur - v_col) * m
            xx = x0 + w * u + (rnd.random() - 0.5) * (w / cols) * 0.7 * m
            yy = y0 + h * (1 - v)
            alpha = 0.5 + 0.3 * m + (0.15 if forecast else 0)
            if fade_left:
                alpha *= smoothstep(0, fade_left, u)
            if alpha < 0.03:
                continue
            on_band = with_band and forecast
            (band_dots if on_band else dots).append((xx, yy, alpha))
    out = []
    if with_band:
        # The highlighter along the forecast: a ribbon that follows the curve.
        top, bot = [], []
        n = 40
        thick = 0.11 * h
        for s in range(n + 1):
            t = fut - 0.012 + (1.0 + 0.012 - fut + 0.012) * s / n
            cx = x0 + w * t
            cy = y0 + h * (1 - curve(t))
            top.append((cx, cy - thick / 2))
            bot.append((cx, cy + thick / 2))
        rr = random.Random(seed + 9)
        pts = [(x, y + rr.uniform(-0.6, 0.6)) for x, y in top]
        # ragged right end
        ex = top[-1][0]
        for q in range(1, 5):
            pts.append((ex + rr.uniform(-3, 2), top[-1][1] + (bot[-1][1] - top[-1][1]) * q / 5))
        pts += [(x, y + rr.uniform(-0.6, 0.6)) for x, y in reversed(bot)]
        sx = bot[0][0]
        for q in range(1, 5):
            pts.append((sx + rr.uniform(-2, 3), bot[0][1] - (bot[0][1] - top[0][1]) * q / 5))
        d = "M" + " L".join(f"{f(x)} {f(y)}" for x, y in pts) + " Z"
        out.append(f'<path class="k" d="{d}"/>')
    for xx, yy, a in dots:
        out.append(f'<circle class="d" cx="{f(xx)}" cy="{f(yy)}" r="{r}" fill-opacity="{a:.2f}"/>')
    for xx, yy, a in band_dots:
        out.append(f'<circle class="on" cx="{f(xx)}" cy="{f(yy)}" r="{r}" fill-opacity="{min(1, a + 0.1):.2f}"/>')
    return "".join(out)


# --------------------------------------------------------------------------------------------
# Projects: purchase order lines, the last stage of the hero, on half-rules of the ledger.
# rules: list of y values the rows sit on. A double rule and a total close the order.
def order_lines(x0, w, rules, pitch=5.5, r=1.5, seed=21):
    rnd = random.Random(seed)
    out = []
    half = (rules[1] - rules[0]) / 2
    ys = []
    for a in rules[:-1]:
        ys += [a + half, a + 2 * half]
    ys = ys[:-1]
    for i, base in enumerate(ys):
        y = base - 6
        if i % 2 == 0:
            out.append(f'<line class="r" x1="{f(x0)}" x2="{f(x0 + w)}" y1="{f(base)}" y2="{f(base)}"/>')
        length = 0.30 + 0.48 * hash1(i + 11.0)
        n = int(w * length / pitch)
        q = 3 + int(hash1(i + 40.0) * 4)
        for j in range(n):
            out.append(f'<circle class="d" cx="{f(x0 + j * pitch)}" cy="{f(y + rnd.uniform(-0.3, 0.3))}" r="{r}" fill-opacity="0.5"/>')
        for j in range(q):
            out.append(f'<circle class="d" cx="{f(x0 + w - j * pitch)}" cy="{f(y)}" r="{r}" fill-opacity="0.85"/>')
    qx = x0 + w - 8 * pitch
    out.append(f'<line class="r" x1="{f(qx)}" x2="{f(qx)}" y1="{f(rules[0])}" y2="{f(ys[-1])}"/>')
    yt = rules[-1]
    out.append(f'<line class="ink-line" x1="{f(x0 + w * 0.6)}" x2="{f(x0 + w)}" y1="{f(yt - 17)}" y2="{f(yt - 17)}"/>')
    out.append(f'<line class="ink-line" x1="{f(x0 + w * 0.6)}" x2="{f(x0 + w)}" y1="{f(yt - 14)}" y2="{f(yt - 14)}"/>')
    for j in range(8):
        out.append(f'<circle class="d" cx="{f(x0 + w - j * pitch)}" cy="{f(yt - 6)}" r="{r + 0.3}" fill-opacity="1"/>')
    return "".join(out)


# --------------------------------------------------------------------------------------------
# Experience: each role a run of dots on its ledger line, on a time axis (dates from the CV).
def timeline(x0, w, rules, r=2.0, pitch=6.5):
    start, end = 2018.0, 2026.95
    sx = lambda yr: x0 + w * (yr - start) / (end - start)  # noqa: E731
    rows = [
        ("Dataxip", 2018 + 1 / 12, 2021 + 1 / 12),
        ("IBM", 2021 + 1 / 12, 2022 + 2 / 12),
        ("Valerdat", 2021 + 10 / 12, 2026.95),
        ("Inditex", 2023 + 9 / 12, 2024 + 8 / 12),
    ]
    stages = [2023 + 9 / 12, 2025 + 9 / 12]  # founding engineer, technical lead, CTO
    out = []
    for (label, a, b), base in zip(rows, rules):
        heavy = label == "Valerdat"
        y = base - 7
        n = max(1, int((sx(b) - sx(a)) / pitch))
        for j in range(n + 1):
            out.append(f'<circle class="d" cx="{f(sx(a) + j * pitch)}" cy="{f(y)}" r="{r + (0.5 if heavy else 0)}" '
                       f'fill-opacity="{1 if heavy else 0.55}"/>')
        out.append(f'<text class="lbl" x="{f(sx(a) - 2)}" y="{f(base - 21)}">{label}</text>')
        if heavy:
            for s in stages:
                out.append(f'<line class="paper-line" x1="{f(sx(s))}" x2="{f(sx(s))}" y1="{f(y - 5)}" y2="{f(y + 5)}"/>')
    ya = rules[len(rows)] + 0
    for yr in (2018, 2020, 2022, 2024, 2026):
        out.append(f'<line class="ink-line" x1="{f(sx(yr))}" x2="{f(sx(yr))}" y1="{f(ya - 30)}" y2="{f(ya - 22)}"/>')
        out.append(f'<text class="m" x="{f(sx(yr))}" y="{f(ya - 4)}" text-anchor="middle">{yr}</text>')
    return "".join(out)


# --------------------------------------------------------------------------------------------
# Research: the first bytes of every Windows executable, the MZ header and its DOS stub.
def _mz_bytes():
    head = [0x4D, 0x5A, 0x90, 0, 3, 0, 0, 0, 4, 0, 0, 0, 0xFF, 0xFF, 0, 0, 0xB8, 0, 0, 0, 0, 0, 0, 0, 0x40]
    b = head + [0] * (0x3C - len(head)) + [0xF8, 0, 0, 0]
    b += [0x0E, 0x1F, 0xBA, 0x0E, 0x00, 0xB4, 0x09, 0xCD, 0x21, 0xB8, 0x01, 0x4C, 0xCD, 0x21]
    b += list(b"This program cannot be run in DOS mode.\r\r\n$")
    b += [0] * (8 - len(b) % 8)
    return b


def hexdump(x0, rules, size=14.5):
    data = _mz_bytes()
    lines = []
    prev = None
    starred = False
    for off in range(0, len(data), 8):
        chunk = data[off:off + 8]
        if chunk == prev and off + 8 < len(data):
            if not starred:
                lines.append(None)
                starred = True
            continue
        starred = False
        prev = chunk
        lines.append((off, chunk))
    half = (rules[1] - rules[0]) / 2
    ys = []
    for a in rules[:-1]:
        ys += [a + half, a + 2 * half]
    out = []
    for item, base in zip(lines, ys):
        y = base - 6
        if item is None:
            out.append(f'<text class="m" x="{f(x0)}" y="{f(y)}" style="font-size:{size}px">*</text>')
            continue
        off, chunk = item
        hexs = " ".join(f"{c:02X}" for c in chunk)
        asc = "".join(chr(c) if 32 <= c < 127 else "." for c in chunk)
        asc = asc.replace("&", "&amp;").replace("<", "&lt;")
        out.append(f'<text class="m" x="{f(x0)}" y="{f(y)}" style="font-size:{size}px" xml:space="preserve">'
                   f'<tspan class="m2">{off:04X}</tspan>  {hexs}  <tspan class="m3">{asc}</tspan></text>')
    return "".join(out)


# --------------------------------------------------------------------------------------------
# Skills: part of the stack matrix from cv/content.py STACK: a dot where a tool was used.
PICK = ["Python", "TypeScript", "C/C++", "Django", "PostgreSQL", "Databricks", "Spark", "MLflow",
        "Angular", "React", "AWS", "Azure", "Docker", "Linux", "OR-Tools", "Claude"]


def matrix(x0, w, rules, r=3.0):
    places = [p for p, _ in content.PLACES]
    labels = {"valerdat": "Valerdat", "inditex": "Inditex", "ibm": "IBM", "dataxip": "Dataxip", "own": "Own"}
    where = {t: wh for _, items in content.STACK for t, wh in items}
    tools = [t for t in PICK if t in where]
    half = (rules[1] - rules[0]) / 2
    ys = []
    for a in rules[:-1]:
        ys += [a + half, a + 2 * half]
    name_w = 112
    cw = (w - name_w) / len(places)
    out = []
    for c, p in enumerate(places):
        cx = x0 + name_w + cw * (c + 0.5)
        hy = rules[0] - (8 if c % 2 == 0 else 26)
        out.append(f'<text class="lbl" x="{f(cx)}" y="{f(hy)}" text-anchor="middle">{labels[p]}</text>')
        if c % 2:
            out.append(f'<line class="r" x1="{f(cx)}" x2="{f(cx)}" y1="{f(hy + 5)}" y2="{f(rules[0] - 4)}"/>')
    for t, base in zip(tools, ys):
        y = base - 6
        out.append(f'<text class="lbl tool" x="{f(x0 + name_w - 14)}" y="{f(base - 1)}" text-anchor="end">{t}</text>')
        for c, p in enumerate(places):
            cx = x0 + name_w + cw * (c + 0.5)
            if p in where[t]:
                out.append(f'<circle class="d" cx="{f(cx)}" cy="{f(y)}" r="{r}"/>')
            else:
                out.append(f'<circle class="d" cx="{f(cx)}" cy="{f(y)}" r="0.9" fill-opacity="0.35"/>')
    return "".join(out)


# --------------------------------------------------------------------------------------------
# Press: a clipping with the article's real headline, body set as grey lines.
def clipping(box, headline_lines=("How AI is redefining", "the supply chain")):
    x0, y0, w, h = box
    out = [f'<g transform="rotate(-2.2 {f(x0 + w / 2)} {f(y0 + h / 2)})">',
           f'<rect class="sheet" x="{f(x0)}" y="{f(y0)}" width="{f(w)}" height="{f(h)}"/>']
    px = 26
    y = y0 + 52
    for ln in headline_lines:
        out.append(f'<text class="clip-h" x="{f(x0 + px)}" y="{f(y)}">{ln}</text>')
        y += 34
    y += 10
    out.append(f'<line class="r" x1="{f(x0 + px)}" x2="{f(x0 + w - px)}" y1="{f(y)}" y2="{f(y)}"/>')
    y += 24
    rnd = random.Random(8)
    colw = (w - 2 * px - 18) / 2
    for c in range(2):
        yy = y
        cx = x0 + px + c * (colw + 18)
        while yy < y0 + h - 22:
            ln = colw * (rnd.uniform(0.55, 1.0) if rnd.random() < 0.18 else 1.0)
            out.append(f'<rect class="bar" x="{f(cx)}" y="{f(yy)}" width="{f(ln)}" height="3.2" rx="1"/>')
            yy += 13
    out.append("</g>")
    return "".join(out)


# --------------------------------------------------------------------------------------------
# Education: squared exercise paper with a binary tree sketched on it.
def tree(box, sq=21, r=4.0):
    x0, y0, w, h = box
    nx, ny = 16, int(h / sq)
    gw, gh = nx * sq, ny * sq
    out = [f'<rect class="sheet" x="{f(x0 - 10)}" y="{f(y0 - 10)}" width="{f(gw + 20)}" height="{f(gh + 20)}" '
           f'transform="rotate(1.2 {f(x0 + gw / 2)} {f(y0 + gh / 2)})"/>',
           f'<g transform="rotate(1.2 {f(x0 + gw / 2)} {f(y0 + gh / 2)})">']
    for i in range(nx + 1):
        out.append(f'<line class="r" x1="{f(x0 + i * sq)}" x2="{f(x0 + i * sq)}" y1="{f(y0)}" y2="{f(y0 + gh)}"/>')
    for j in range(ny + 1):
        out.append(f'<line class="r" x1="{f(x0)}" x2="{f(x0 + gw)}" y1="{f(y0 + j * sq)}" y2="{f(y0 + j * sq)}"/>')
    levels = 4
    nodes = {}
    for lv in range(levels):
        n = 2 ** lv
        for k in range(n):
            # snap nodes to the grid
            gx = round((k + 0.5) / n * nx)
            gy = 1 + lv * 3
            nodes[(lv, k)] = (x0 + gx * sq, y0 + gy * sq)
    for (lv, k), (x, y) in nodes.items():
        if lv:
            px, py = nodes[(lv - 1, k // 2)]
            out.append(f'<line class="ink-line" x1="{f(px)}" y1="{f(py)}" x2="{f(x)}" y2="{f(y)}"/>')
    for (lv, k), (x, y) in nodes.items():
        out.append(f'<circle class="node" cx="{f(x)}" cy="{f(y)}" r="{r + 1.2}"/>')
        out.append(f'<circle class="d" cx="{f(x)}" cy="{f(y)}" r="{r}"/>')
    out.append("</g>")
    return "".join(out)


# --------------------------------------------------------------------------------------------
# Walkthrough: ten small sheets, the field moving from loose rows to an order across them.
def slides(box, cols=5, rows=2, gap=14, n_dots=60, seed=13):
    x0, y0, w, h = box
    sw = (w - gap * (cols - 1)) / cols
    sh = (h - gap * (rows - 1)) / rows
    out = []
    rnd = random.Random(seed)
    pts = [(rnd.random(), rnd.random(), rnd.random(), rnd.random()) for _ in range(n_dots)]
    for s in range(cols * rows):
        cx, cy = x0 + (s % cols) * (sw + gap), y0 + (s // cols) * (sh + gap)
        out.append(f'<rect class="sheet" x="{f(cx)}" y="{f(cy)}" width="{f(sw)}" height="{f(sh)}"/>')
        out.append(f'<text class="m" x="{f(cx + 7)}" y="{f(cy + 16)}" style="font-size:11px">{s + 1}</text>')
        stage = s / 9 * 3  # 0..3 as in the hero
        ix, iy, iw, ih = cx + 10, cy + 24, sw - 20, sh - 34
        for (a, b, c, d) in pts:
            col = math.floor(c * 10)
            hgt = 0.15 + 0.85 * hash1(col + 3) ** 1.4
            l0 = (a, b)
            l1 = ((col + 0.5) / 10, d * hgt)
            l2 = (a, curve(a) + (b - 0.5) * 0.14)
            row = math.floor(c * 6)
            ln = 0.35 + 0.6 * hash1(row + 11) if row < 5 else 0.98
            l3 = (a * ln, 1 - (row + 0.5) / 6)
            seq = [l0, l1, l2, l3]
            i0 = min(2, int(stage))
            t = smoothstep(0, 1, stage - i0)
            u = seq[i0][0] + (seq[i0 + 1][0] - seq[i0][0]) * t
            v = seq[i0][1] + (seq[i0 + 1][1] - seq[i0][1]) * t
            out.append(f'<circle class="d" cx="{f(ix + iw * u)}" cy="{f(iy + ih * (1 - v))}" r="1.15" fill-opacity="0.7"/>')
    return "".join(out)
