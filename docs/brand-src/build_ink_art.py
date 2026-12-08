"""The hand-drawn ink drawings: night scenes with a pale moon, lines that bow and lean, ground
that curls, a few stripes.

    python -X utf8 docs/brand-src/build_ink_art.py

Writes templates/partials/ink/<name>.svg:
- story-1 to story-4, beside each paragraph of cv.STORY on the home page, in order: the first
  computer taken apart; a server rack and a router; a tall office and a small house far away (the
  first remote job); a tower built block by block. (A fifth, books by candlelight, is still drawn
  but no longer written: see books());
- internals and contact, on the home page: a window with a spider, a mailbox;
- skills, education and press, beside the title of those pages: a wall of tools, a stair of books
  up to the moon with two scrolls, newspapers flying off;
- night, on Projects after the pipeline: ERP files sliding into a machine, pallets on a belt to a
  warehouse, a truck leaving;
- step-1 to step-4, beside each piece of work in cv.ACHIEVEMENTS on the home page, in order, each in
  its step's pen: a public building whose clock keeps going, with the servers behind it (IBM); a
  planning board and a dress form (Inditex); a patched lighthouse and a fence that stands again
  (the rebuild); scales weighing a feather against the stock, and an order waiting for its stamp
  (Maat).
No words, so every language uses the same drawings. New drawings go at the end of the build order:
they share one seeded random, so the ones before them come out the same.

app.css (.art, .art--ink) inks them and plays them on scroll (islands/scroll-art.ts): every
element with --i prints in, in order; .draw lines are drawn; and while a drawing is on screen its
loops run: .flicker (a flame, a lit window), .spin (gears), .swing (a spanner, a needle), .bob
(things that float), .slide (files, pallets, the truck), .turn (a clock hand) and .sway (scales).
The step drawings are played by pages/home.ts instead, one step at a time while the chapter is
pinned.
"""
import math
import random

from paths import REPO

OUT = REPO / "templates/partials/ink"
R = random.Random(1408)


def f(x):
    return f"{x:.1f}".rstrip("0").rstrip(".")


def pt(p):
    return f"{f(p[0])} {f(p[1])}"


def bowed(a, b, bow):
    """The middle of a hand-drawn edge: pushed a little to one side."""
    dx, dy = b[0] - a[0], b[1] - a[1]
    length = math.hypot(dx, dy) or 1
    k = R.uniform(-bow, bow) * min(1, length / 40)
    return ((a[0] + b[0]) / 2 - dy / length * k, (a[1] + b[1]) / 2 + dx / length * k)


def poly(points, bow=1.4, closed=True):
    """Straight edges drawn by hand: each one bows a little, the corners stay sharp."""
    pts = list(points) + ([points[0]] if closed else [])
    d = f"M{pt(pts[0])}"
    for a, b in zip(pts, pts[1:]):
        d += f" Q{pt(bowed(a, b, bow))} {pt(b)}"
    return d + (" Z" if closed else "")


def curve(points):
    """A smooth line through the points (Catmull-Rom as cubic Béziers)."""
    p = [points[0]] + list(points) + [points[-1]]
    d = f"M{pt(p[1])}"
    for i in range(1, len(p) - 2):
        p0, p1, p2, p3 = p[i - 1], p[i], p[i + 1], p[i + 2]
        c1 = (p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6)
        c2 = (p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6)
        d += f" C{pt(c1)} {pt(c2)} {pt(p2)}"
    return d


def spiral(cx, cy, r_out, turns, start=0.0, sign=1, r_in=1.2, n=None):
    """Points of a spiral, from the outside in."""
    n = n or int(14 * turns) + 4
    out = []
    for k in range(n + 1):
        t = k / n
        r = r_out - (r_out - r_in) * t
        a = start + sign * turns * 2 * math.pi * t
        out.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return out


def moon(cx, cy, r):
    """A crescent opening to the right."""
    return (f"M{f(cx)} {f(cy - r)} A{f(r)} {f(r)} 0 1 0 {f(cx)} {f(cy + r)} "
            f"A{f(r * 0.68)} {f(r)} 0 1 1 {f(cx)} {f(cy - r)} Z")


def twinkle(x, y, s):
    return f"M{f(x - s)} {f(y)}h{f(2 * s)}M{f(x)} {f(y - s)}v{f(2 * s)}"


def circle(cx, cy, r):
    return (f"M{f(cx - r)} {f(cy)} a{f(r)} {f(r)} 0 1 0 {f(2 * r)} 0 "
            f"a{f(r)} {f(r)} 0 1 0 {f(-2 * r)} 0")


def gear(cx, cy, r, teeth):
    """A cog with square teeth and a hole in the middle."""
    pts = []
    for k in range(teeth * 2):
        a = k * math.pi / teeth
        rr = r + (3.2 if k % 2 == 0 else 0)
        pts.append((cx + rr * math.cos(a - 0.13), cy + rr * math.sin(a - 0.13)))
        pts.append((cx + rr * math.cos(a + 0.13), cy + rr * math.sin(a + 0.13)))
    return poly(pts, 0.25) + " " + circle(cx, cy, r * 0.32)


def lerp(a, b, t):
    return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)


class Art:
    """One drawing: elements in print order (--i counts up as they are added)."""

    def __init__(self, name, w=200, h=200):
        self.name = name
        self.w, self.h = w, h
        self.parts = []
        self.i = 0

    def add(self, markup, order=True):
        if order:
            head, rest = markup.split(" ", 1)
            markup = f'{head} style="--i:{self.i}" {rest}'
            self.i += 1
        self.parts.append(markup)

    def path(self, cls, d, draw=False, order=True):
        extra = ' pathLength="1"' if draw else ""
        self.add(f'<path class="{cls}{" draw" if draw else ""}"{extra} d="{d}"/>', order)

    @staticmethod
    def el(cls, d):
        return f'<path class="{cls}" d="{d}"/>'

    def group(self, inner):
        """Several shapes that print in together (not for .draw lines: they need their own --i)."""
        self.add('<g class="g">' + "".join(inner) + "</g>")

    def loop(self, kind, inner, **props):
        """Shapes that print in with the rest, then move while on screen (.spin, .swing...)."""
        style = ";".join(f"--{k}:{v}" for k, v in props.items())
        attr = f' style="{style}"' if style else ""
        self.add(f'<g class="g"><g class="{kind}"{attr}>' + "".join(inner) + "</g></g>")

    def text(self, x, y, words, cls="m"):
        self.add(f'<text class="{cls}" x="{f(x)}" y="{f(y)}">{words}</text>')

    def flicker(self, cls, d, c=0):
        """A shape that prints in with the rest, then flickers while on screen."""
        self.add(f'<g class="flick"><path class="{cls} flicker" style="--c:{c}" d="{d}"/></g>')

    def sky(self, moon_at, stars, cls="y ln"):
        """The moon (in the highlighter, or paper where another pen is the drawing's colour) and stars."""
        x, y, r = moon_at
        self.path(cls, moon(x, y, r))
        self.path("ln2", " ".join(twinkle(*s) for s in stars))

    def ground(self, y, curl_at=None, flip=False):
        """The ground, slightly wavy, ending in a curl."""
        W = self.w
        xs = [6 + k * (W - 56) / 4 for k in range(5)]
        pts = [(x, y + R.uniform(-2.2, 2.2)) for x in xs]
        if flip:
            pts = [(W - px, py) for px, py in pts]
        cx = curl_at or (W - 26 if not flip else 26)
        sign = -1 if not flip else 1
        start = math.pi / 2 if not flip else math.pi / 2
        curl = spiral(cx, y - 11, 11, 1.25, start=start, sign=sign, r_in=2)
        self.path("ln", curve(pts + curl), draw=True)
        # Stitches along it.
        stitches = []
        for x in range(30, int(W * 0.55), 36):
            x = W - x if flip else x
            stitches.append(f"M{f(x - 3)} {f(y + 3)} l6 -6 M{f(x - 3)} {f(y - 3)} l6 6")
        self.path("ln2", " ".join(stitches))

    def write(self):
        body = "\n".join(self.parts)
        svg = (f'<svg class="art art--ink art--{self.name}" viewBox="0 0 {self.w} {self.h}" aria-hidden="true" '
               f'focusable="false">\n{body}\n</svg>\n')
        OUT.mkdir(parents=True, exist_ok=True)
        (OUT / f"{self.name}.svg").write_text(svg, encoding="utf-8")
        print(f"templates/partials/ink/{self.name}.svg: {len(self.parts)} elements")


# ---- 1. The first computer, taken apart to see how it worked ---------------------------------
def computer():
    a = Art("story-1")
    a.sky((160, 34, 13), [(122, 20, 3), (186, 66, 2.5), (24, 38, 2.5), (60, 22, 2)])
    a.ground(180)
    case = [(66, 176), (110, 172), (103, 86), (74, 92)]
    a.path("ln ln--bold node", poly(case, 1.8), draw=True)
    a.path("ln2", poly([(80, 106), (98, 103)], closed=False) + " " + poly([(80, 116), (99, 113)], closed=False))
    a.path("ln2", curve(spiral(90, 145, 10, 1.7, start=0.4)), draw=True)
    a.path("ln2", f"M{pt((90, 135))} A10 10 0 1 1 {pt((89.9, 135))}")
    # The side panel, swung open on its hinge.
    panel = [(66, 176), (74, 92), (46, 102), (34, 182)]
    a.path("ln node", poly(panel, 2.2), draw=True)
    a.path("ln2", "M50 118 m-2 0 a2 2 0 1 0 4 0 a2 2 0 1 0 -4 0 M42 164 m-2 0 a2 2 0 1 0 4 0 a2 2 0 1 0 -4 0")
    # A spring jumping out of the top.
    coil = []
    for k in range(61):
        t = k / 60
        theta = t * 5.5 * 2 * math.pi
        c = lerp((88, 88), (102, 50), t)
        coil.append((c[0] + 6 * math.cos(theta), c[1] + 2.4 * math.sin(theta)))
    a.path("ln", curve(coil), draw=True)
    # Screws flying off towards the moon.
    a.path("ln2 dash", curve([(104, 50), (114, 42), (126, 40), (138, 44)]))
    for x, y in [(116, 58), (130, 52), (142, 58)]:
        a.path("ln", f"M{f(x - 3.2)} {f(y)} a3.2 3.2 0 1 0 6.4 0 a3.2 3.2 0 1 0 -6.4 0 M{f(x - 2)} {f(y + 2)} l4 -4")
    # A screwdriver left on the ground.
    a.path("ln", poly([(116, 179), (138, 174)], closed=False))
    a.path("ln node", poly([(138, 170), (158, 166), (160, 172), (140, 176)], 0.8))
    a.path("ln2", "M144 169.5 l1.2 5.4 M150 168.3 l1.2 5.4 M155 167.2 l1.2 5.4")
    a.write()


# ---- 2. Servers and networks: a rack that leans, cables that curl to a router ---------------
def rack():
    a = Art("story-2")
    a.sky((34, 34, 12), [(64, 18, 2.5), (172, 26, 3), (188, 64, 2), (14, 76, 2)])
    a.ground(182)
    bl, br, tr, tl = (66, 180), (112, 178), (104, 30), (80, 34)
    a.path("ln ln--bold node", poly([bl, br, tr, tl], 1.6), draw=True)
    a.path("ln", poly([(83, 34), (92, 14), (101, 30)], 1, closed=False), draw=True)

    def edges(y):
        t_l = (y - tl[1]) / (bl[1] - tl[1])
        t_r = (y - tr[1]) / (br[1] - tr[1])
        return lerp(tl, bl, t_l)[0] + 4, lerp(tr, br, t_r)[0] - 4

    for k in range(9):
        y0, y1 = 44 + 14 * k, 54 + 14 * k
        (l0, r0), (l1, r1) = edges(y0), edges(y1)
        unit = [(l0, y0), (r0, y0), (r1, y1), (l1, y1)]
        if k % 2 == 0:
            led = f"M{f(r0 - 6)} {f(y0 + 5)} m-1.6 0 a1.6 1.6 0 1 0 3.2 0 a1.6 1.6 0 1 0 -3.2 0"
            a.group([a.el("d", poly(unit, 0.6)), a.el("node", led)])
        else:
            a.path("ln2", poly(unit, 0.6))
            if k == 3:
                a.flicker("y", f"M{f(r0 - 6)} {f(y0 + 5)} m-2 0 a2 2 0 1 0 4 0 a2 2 0 1 0 -4 0", c=2)
    # Cables: out of the rack, a loop each, over to the router.
    a.path("ln", curve([(109, 112), (122, 116), (130, 128), (124, 138), (114, 134), (118, 124), (132, 128),
                        (142, 142), (150, 160)]), draw=True)
    a.path("ln2", curve([(111, 150), (124, 152), (128, 162), (120, 168), (114, 160), (124, 154), (138, 160),
                         (146, 166)]), draw=True)
    router = [(140, 164), (184, 161), (186, 177), (138, 179)]
    a.path("ln node", poly(router, 1), draw=True)
    a.path("ln2", "M150 171h0.1M157 170.6h0.1M164 170.2h0.1")
    for (x0, y0), (x1, y1) in [((148, 163), (140, 124)), ((176, 162), (186, 122))]:
        a.path("ln", curve([(x0, y0), ((x0 + x1) / 2 + 2, (y0 + y1) / 2), (x1, y1)]), draw=True)
        a.path("d", f"M{f(x1 - 2.2)} {f(y1)} a2.2 2.2 0 1 0 4.4 0 a2.2 2.2 0 1 0 -4.4 0")
    for c, (x, y) in enumerate([(140, 124), (186, 122)]):
        for k, r in enumerate((6, 10)):
            a.flicker("ln2", f"M{f(x - r * 0.8)} {f(y - r * 0.6)} A{r} {r} 0 0 1 {f(x + r * 0.8)} {f(y - r * 0.6)}",
                      c=c * 2 + k)
    a.write()


# ---- 3. The first large company and the first remote job: an office, a house far away -------
def office():
    a = Art("story-3")
    a.sky((116, 34, 12), [(90, 16, 2.5), (150, 22, 3), (186, 54, 2), (78, 62, 2)])
    a.ground(182, flip=False)
    bl, br, tr, tl = (20, 182), (62, 180), (55, 44), (30, 48)
    a.path("ln ln--bold node", poly([bl, br, tr, tl], 1.6), draw=True)
    a.path("ln node", poly([tl, tr, (40, 10)], 1.2), draw=True)
    a.path("ln2", f"M40 10 v-6 M37 6 h6")
    lit = (1, 4)
    for row in range(9):
        y0 = 56 + row * 13
        t_l = (y0 - tl[1]) / (bl[1] - tl[1])
        t_r = (y0 - tr[1]) / (br[1] - tr[1])
        xl, xr = lerp(tl, bl, t_l)[0] + 5, lerp(tr, br, t_r)[0] - 5
        step = (xr - xl) / 3
        dark = []
        for col in range(3):
            x0 = xl + col * step + 1.2
            win = [(x0, y0), (x0 + step - 2.6, y0 - 0.4), (x0 + step - 2.6, y0 + 7.6), (x0, y0 + 8)]
            if (col, row) == lit:
                lit_window = poly(win, 0.3)
            else:
                dark.append(a.el("ln2", poly(win, 0.3)))
        a.group(dark)
    a.flicker("y", lit_window, c=0)
    # A long cable from the office, a loop on the way, to a small house.
    a.path("ln", curve([(62, 172), (78, 176), (94, 168), (100, 154), (92, 146), (84, 154), (94, 168),
                        (114, 176), (132, 172), (144, 166)]), draw=True)
    house = [(142, 182), (184, 180), (182, 146), (144, 148)]
    a.path("ln ln--bold node", poly(house, 1.4), draw=True)
    a.path("ln node", poly([(136, 151), (190, 146), (168, 112)], 1.6), draw=True)
    a.path("ln node", poly([(174, 128), (182, 127), (182, 116), (174, 117)], 0.6))
    a.path("ln2", curve(spiral(181, 100, 9, 1.4, start=math.pi / 2, sign=-1, r_in=1.5)[::-1] + []), draw=True)
    a.flicker("y", poly([(150, 158), (164, 157), (164, 168), (150, 169)], 0.4), c=1)
    a.path("ln2", "M151 163.5h13M157 157.5v11")
    a.path("ln", poly([(170, 181), (170, 164), (178, 164), (178, 180)], 0.5, closed=False))
    a.write()


# ---- 4. Building from the first lines: a tower block by block, a crane bringing the next ------
def tower():
    a = Art("story-4")
    a.sky((30, 32, 11), [(132, 18, 2.5), (190, 58, 2), (56, 14, 2.5), (14, 66, 2)])
    a.ground(182)
    blocks = [(52, 112, 22), (58, 108, 20), (54, 104, 20), (60, 106, 19), (56, 100, 18), (62, 102, 17),
              (60, 96, 16)]
    y = 182
    for k, (x0, x1, h) in enumerate(blocks):
        lean = R.uniform(-2.5, 2.5)
        block = [(x0, y), (x1, y - R.uniform(-1, 1)), (x1 + lean, y - h), (x0 + lean, y - h)]
        a.path("ln node", poly(block, 1.1), draw=True)
        lines = 2 if k < 4 else 1
        a.path("ln2", " ".join(f"M{f(x0 + 6 + lean / 2)} {f(y - h + 7 + n * 6)} h{f(R.uniform(10, 24))}"
                               for n in range(lines)))
        y -= h
    top_x = (blocks[-1][0] + blocks[-1][1]) / 2
    a.path("ln", f"M{f(top_x)} {f(y)} v-22")
    a.path("y ln", curve([(top_x, y - 22), (top_x + 10, y - 20), (top_x + 16, y - 14), (top_x + 8, y - 13),
                          (top_x, y - 12)]) + " Z")
    # The crane.
    a.path("ln", poly([(150, 182), (152, 48)], 0.8, closed=False), draw=True)
    a.path("ln", poly([(158, 182), (158, 50)], 0.8, closed=False), draw=True)
    zig = [(150 if k % 2 == 0 else 158, 178 - k * 11) for k in range(12)]
    a.path("ln2", poly(zig, 0.4, closed=False))
    a.path("ln", poly([(160, 50), (108, 44), (152, 38), (176, 44), (160, 50)], 0.8, closed=False), draw=True)
    a.path("ln2", f"M120 46 v24")
    a.path("ln2", curve([(120, 70), (117, 73), (120, 76), (123, 73)]))
    a.path("ln node", poly([(108, 78), (132, 77), (133, 92), (107, 93)], 1))
    a.path("ln2", "M113 84h10M113 88h6")
    a.write()


# ---- 5. Studying by candlelight: a pile of books, the candle on top, smoke curling ------------
def books():
    a = Art("story-5")
    a.sky((40, 34, 12), [(70, 18, 2.5), (160, 20, 3), (186, 56, 2), (14, 70, 2)])
    a.ground(182, flip=True)
    pile = [
        [(46, 180), (152, 176), (151, 160), (48, 164)],
        [(58, 164), (144, 159), (142, 146), (56, 151)],
        [(50, 151), (134, 140), (131, 127), (48, 138)],
        [(66, 137), (126, 129), (124, 118), (64, 126)],
    ]
    for k, book in enumerate(pile):
        a.path("ln ln--bold node" if k == 0 else "ln node", poly(book, 1), draw=True)
        if k in (0, 2):
            stripes = []
            for s in range(1, 8, 2):
                p0, p1 = lerp(book[3], book[2], s / 8), lerp(book[0], book[1], s / 8)
                q0, q1 = lerp(book[3], book[2], (s + 1) / 8), lerp(book[0], book[1], (s + 1) / 8)
                stripes.append(a.el("d", poly([p0, q0, q1, p1], 0.2)))
            a.group(stripes)
        else:
            a.path("ln2", poly([lerp(book[3], book[0], 0.5), lerp(book[2], book[1], 0.5)], 0.6, closed=False))
    a.path("y ln", poly([(108, 128), (113, 127), (114, 152), (111, 148), (108, 153)], 0.4))
    # The candle, a little wax running down, the flame, the smoke.
    a.path("ln node", poly([(88, 124), (100, 123), (100, 92), (88, 93)], 0.8), draw=True)
    a.path("ln2", curve([(92, 93), (92, 100), (93.5, 103), (95, 100), (95, 94)]))
    a.flicker("y ln", curve([(94, 90), (90, 84), (93, 76), (95, 70), (98, 78), (99, 84), (94, 90)]), c=0)
    smoke = [(95, 68), (91, 60), (98, 52), (104, 56)] + spiral(100, 44, 10, 1.3, start=math.pi / 2, sign=-1)
    a.path("ln2", curve(smoke), draw=True)
    # An hourglass beside the pile.
    a.path("ln node", poly([(160, 176), (186, 175), (174, 148), (186, 120), (160, 121), (172, 148)], 1),
           draw=True)
    a.path("ln", poly([(156, 177), (190, 176)], 0.4, closed=False) + " " + poly([(156, 119), (190, 118)], 0.4,
                                                                                     closed=False))
    a.path("d", poly([(166, 173), (181, 172.5), (173.5, 162)], 0.3))
    a.path("ln2", "M173 150v12")
    # Not written: the story has four parts now. It is still drawn, so the shared random reaches
    # the drawings after it in the same state and they come out the same.


# ---- Skills: a wall of tools, a spanner swinging on its nail, a bench below -------------------
def skills():
    a = Art("skills", 260, 200)
    a.path("ln2", " ".join(twinkle(*s) for s in [(190, 12, 2.5), (12, 18, 2.5), (252, 84, 2)]))
    window = [(206, 64), (248, 62), (246, 18), (208, 20)]
    a.path("ln node", poly(window, 1), draw=True)
    a.path("y ln", moon(223, 41, 11))
    a.path("ln2", poly([(227, 19), (227, 63)], 0.4, closed=False) + " " + poly([(207, 41), (247, 40)], 0.4,
                                                                                    closed=False))
    board = [(14, 150), (196, 146), (191, 30), (20, 36)]
    a.path("ln ln--bold node", poly(board, 1.6), draw=True)
    holes = []
    for row in range(5):
        for col in range(8):
            x = 30 + col * 21 + row * 0.8
            y = 52 + row * 21 - col * 0.5
            holes.append(a.el("d2", circle(x, y, 0.9)))
    a.group(holes)
    a.group([a.el("d", circle(x, y, 1.8)) for x, y in [(46, 44), (90, 42), (126, 42), (164, 44)]])
    # A hammer.
    a.path("ln node", poly([(44, 46), (48, 46), (51, 110), (46, 110)], 0.4))
    a.path("ln node", poly([(36, 108), (62, 106), (63, 118), (37, 120)], 0.6))
    a.path("ln", curve([(37, 111), (30, 107), (27, 113)]))
    # A spanner, swinging on its nail.
    spanner = [
        a.el("ln", circle(90, 50, 5.5)),
        a.el("ln node", poly([(87, 55), (93, 55), (95, 110), (85, 110)], 0.4)),
        a.el("ln node", "M84 110 A9 9 0 1 0 96 110 L93 117 L87 117 Z"),
    ]
    a.loop("swing", spanner, ox="90px", oy="42px")
    # A screwdriver with a striped handle.
    a.path("ln node", poly([(120, 46), (130, 46), (131, 76), (119, 76)], 0.5))
    a.group([a.el("d", poly([(119.6, 52 + k * 8), (130.4, 52 + k * 8), (130.6, 56 + k * 8), (119.4, 56 + k * 8)], 0.1))
             for k in range(3)])
    a.path("ln ln--bold", poly([(125, 76), (126, 118)], 0.5, closed=False))
    # A coil of cable and its plug.
    coil = []
    for k in range(73):
        t = k / 72
        th = t * 3.6 * 2 * math.pi
        coil.append((164 + 15 * math.cos(th) + t * 3, 72 + 19 * math.sin(th) + t * 5))
    a.path("ln2", curve(coil), draw=True)
    a.path("ln", curve([(176, 92), (178, 108), (172, 120), (176, 128)]), draw=True)
    a.path("ln node", poly([(170, 128), (182, 127), (183, 138), (171, 139)], 0.4))
    a.path("ln", "M174 139 v5 M179 139 v5")
    # The bench, a board half soldered, the iron in its stand.
    a.path("ln ln--bold node", poly([(6, 160), (254, 156), (254, 167), (6, 171)], 1), draw=True)
    a.path("ln", poly([(22, 171), (17, 198)], 1, closed=False) + " " + poly([(238, 166), (244, 198)], 1, closed=False))
    a.path("ln node", poly([(64, 157), (124, 156), (126, 149), (66, 150)], 0.5))
    a.group([a.el("d", poly([(74 + k * 16, 151.5), (84 + k * 16, 151.3), (84 + k * 16, 155), (74 + k * 16, 155.2)], 0.1))
             for k in range(3)])
    stand = []
    for k in range(37):
        t = k / 36
        th = t * 3 * 2 * math.pi
        stand.append((214 + t * 14 + 4 * math.cos(th), 152 - t * 12 + 2 * math.sin(th)))
    a.path("ln2", curve(stand))
    a.path("ln ln--bold", poly([(188, 156), (240, 137)], 0.6, closed=False))
    a.path("ln node", poly([(184, 157), (202, 150), (204, 155), (186, 162)], 0.4))
    a.flicker("ln2", curve([(242, 134), (238, 125), (245, 117), (250, 121)] + spiral(246, 109, 7, 1.2, start=math.pi / 2,
                                                                                         sign=-1)), c=1)
    a.write()


# ---- Education: a stair of books up to the moon, a lamp on top, two scrolls floating ----------
def education():
    a = Art("education", 260, 200)
    a.sky((228, 34, 15), [(186, 14, 3), (250, 80, 2), (140, 24, 2.5), (20, 24, 2.5), (66, 46, 2), (100, 14, 2)])
    a.ground(186)
    steps = []
    for k in range(8):
        cx, y = 28 + k * 20 + R.uniform(-2, 2), 174 - k * 16
        lean = R.uniform(-1.5, 1.5)
        book = [(cx - 18, y + 9), (cx + 18, y + 8), (cx + 18 + lean, y), (cx - 18 + lean, y + 1)]
        steps.append((cx, y, book))
    stilts = []
    for k in (1, 3, 5, 7):
        cx, y, _ = steps[k]
        stilts.append(poly([(cx - 8, y + 9), (cx - 10 + R.uniform(-2, 2), 186)], 1.2, closed=False))
    a.path("ln2", " ".join(stilts))
    for k, (cx, y, book) in enumerate(steps):
        a.path("ln node", poly(book, 0.6), draw=True)
        if k % 3 == 1:
            (x0, y0), (x1, y1) = book[3], book[2]
            a.group([a.el("d", poly([lerp(book[3], book[2], s / 6), lerp(book[3], book[2], (s + 1) / 6),
                                     lerp(book[0], book[1], (s + 1) / 6), lerp(book[0], book[1], s / 6)], 0.1))
                     for s in range(1, 6, 2)])
        else:
            a.path("ln2", poly([lerp(book[3], book[0], 0.5), lerp(book[2], book[1], 0.5)], 0.4, closed=False))
    rail = [(cx - 12, y - 16) for cx, y, _ in steps]
    a.path("ln", curve(rail), draw=True)
    a.path("ln2", " ".join(f"M{f(cx - 12)} {f(y - 16)} V{f(y + 1)}" for cx, y, _ in steps[::2]))
    # A crooked lamp on the top step.
    cx, y, _ = steps[-1]
    a.path("ln", curve([(cx + 6, y), (cx + 4, y - 22), (cx + 8, y - 34), (cx + 18, y - 36), (cx + 22, y - 30)]),
           draw=True)
    a.path("ln node", poly([(cx + 16, y - 30), (cx + 28, y - 30), (cx + 25, y - 24), (cx + 19, y - 24)], 0.3))
    a.flicker("y", circle(cx + 22, y - 20, 3.2), c=0)
    # Two scrolls, one for each certification on the way.
    for c, (x, y0) in enumerate([(198, 64), (222, 88)]):
        scroll = [
            a.el("ln node", poly([(x, y0), (x + 20, y0 - 1), (x + 20, y0 + 10), (x, y0 + 11)], 0.4)),
            a.el("ln", circle(x - 1.5, y0 + 5.5, 3) + " " + circle(x + 21.5, y0 + 4.5, 3)),
            a.el("ln2", f"M{f(x + 4)} {f(y0 + 4)} h12 M{f(x + 4)} {f(y0 + 7.5)} h8"),
            a.el("y", circle(x + 15, y0 + 9, 2.4)),
        ]
        a.loop("bob", scroll, c=c)
    a.write()


# ---- Press: newspapers flying off a pile under a street lamp -----------------------------------
def press():
    a = Art("press", 260, 200)
    a.sky((232, 30, 13), [(182, 16, 3), (250, 76, 2), (120, 16, 2.5), (148, 44, 2)])
    a.ground(184)
    a.path("ln ln--bold", curve([(36, 184), (38, 120), (36, 70), (42, 46), (56, 38), (66, 44), (62, 52),
                                 (56, 48)]), draw=True)
    a.path("ln", poly([(64, 52), (64, 58)], 0.2, closed=False))
    a.path("ln node", poly([(56, 58), (72, 58), (76, 70), (52, 70)], 0.4))
    a.flicker("y", poly([(55, 70), (73, 70), (70, 76), (58, 76)], 0.3), c=0)
    # The pile, tied with string.
    for k, (x0, y0, x1) in enumerate([(78, 184, 158), (82, 172, 154), (76, 161, 150)]):
        a.path("ln node", poly([(x0, y0), (x1, y0 - 1), (x1 + 2, y0 - 11), (x0 + 2, y0 - 10)], 0.6))
        a.path("ln2", f"M{f(x0 + 8)} {f(y0 - 4)} h{f(x1 - x0 - 40)} M{f(x0 + 8)} {f(y0 - 7)} h{f(x1 - x0 - 56)}",
               order=False)
    a.path("ln", poly([(116, 151), (118, 184)], 0.6, closed=False) + " " + curve([(116, 151), (110, 144), (118, 142),
                                                                                 (122, 146)]))
    a.path("ln2 dash", curve([(132, 148), (150, 128), (164, 112), (170, 96)]))

    def paper_bird(x, y, s, c):
        """An open newspaper flying off, its two pages flapping on the fold."""
        left = [(x, y), (x - 22 * s, y - 9 * s), (x - 23 * s, y + 3 * s), (x, y + 11 * s)]
        right = [(x, y), (x + 24 * s, y - 11 * s), (x + 25 * s, y + 1 * s), (x, y + 11 * s)]
        lines = []
        for page in (left, right):
            for k in (0.3, 0.55, 0.8):
                p0, q0 = lerp(page[0], page[3], k), lerp(page[1], page[2], k)
                lines.append(f"M{pt(lerp(p0, q0, 0.15))} L{pt(lerp(p0, q0, 0.8))}")
        pages = [
            a.el("ln node", poly(left, 0.3)),
            a.el("ln node", poly(right, 0.3)),
            a.el("ln2", " ".join(lines)),
        ]
        a.add(f'<g class="g"><g class="bob" style="--c:{c}"><g class="flap" style="--c:{c}">' + "".join(pages)
              + "</g></g></g>")

    paper_bird(170, 88, 1, 0)
    paper_bird(196, 60, 0.75, 1)
    a.write()


# ---- Inside Windows: a window at night, a spider on its thread, a magnifying glass ------------
def internals():
    a = Art("internals", 220, 200)
    a.sky((190, 30, 11), [(152, 14, 2.5), (208, 66, 2), (16, 18, 2.5)])
    a.ground(186)
    frame = [(30, 150), (140, 146), (134, 30), (36, 36)]
    a.path("ln ln--bold node", poly(frame, 1.4), draw=True)
    a.flicker("y", poly([(90, 38), (131, 34), (134, 87), (90, 89)], 0.6), c=0)
    a.path("ln", poly([(86, 34), (87, 148)], 0.8, closed=False) + " " + poly([(33, 92), (137, 89)], 0.8, closed=False))
    a.text(44, 108, "0110")
    a.text(44, 122, "1001")
    a.text(44, 136, "0111")
    a.path("ln node", poly([(22, 150), (148, 145), (150, 154), (24, 159)], 0.6))
    legs = []
    for side in (-1, 1):
        for k in range(4):
            y0 = 104 + k * 3
            legs.append(f"M{f(120 + side * 4)} {f(y0)} q{f(side * 8)} {f(-8 + k * 2)} {f(side * 13)} {f(-2 + k * 4)}")
    spider = [
        a.el("ln2", "M120 34 V100"),
        a.el("ln", " ".join(legs)),
        a.el("d", circle(120, 109, 6.5)),
        a.el("d", circle(120, 100, 3.8)),
        a.el("node", circle(118.6, 99.4, 0.9) + " " + circle(121.4, 99.4, 0.9)),
    ]
    a.loop("bob", spider, c=1)
    # The magnifying glass leaning on the sill, reading the bits.
    a.path("ln ln--bold node", circle(170, 124, 17), draw=True)
    a.text(158, 129, "01", cls="m m3 big")
    a.path("ln2", f"M{f(160)} {f(114)} A12 12 0 0 1 {f(174)} {f(110)}")
    handle = [(180, 138), (186, 135), (204, 170), (198, 174)]
    a.path("ln node", poly(handle, 0.3))
    a.group([a.el("d", poly([lerp(handle[0], handle[3], s / 6), lerp(handle[1], handle[2], s / 6),
                             lerp(handle[1], handle[2], (s + 1) / 6), lerp(handle[0], handle[3], (s + 1) / 6)], 0.1))
             for s in range(0, 6, 2)])
    a.write()


# ---- Contact: a mailbox on a crooked post, a letter flying off --------------------------------
def contact():
    a = Art("contact", 200, 200)
    a.sky((164, 34, 12), [(126, 16, 2.5), (188, 72, 2), (98, 40, 2), (20, 30, 2.5)])
    a.ground(184)
    a.path("ln ln--bold node", poly([(52, 184), (64, 183), (62, 112), (54, 113)], 0.8), draw=True)
    a.path("ln2", curve([(52, 182), (44, 178), (42, 186)] ) + " " + curve([(64, 181), (72, 176), (75, 184)]))
    a.path("ln ln--bold node", "M26 114 L88 110 L87 84 Q86 62 57 63 Q28 64 27 88 Z", draw=True)
    a.path("ln", poly([(36, 90), (60, 89)], 0.4, closed=False) + " " + "M27 88 Q30 70 46 66")
    a.path("ln", poly([(86, 104), (89, 72)], 0.4, closed=False))
    a.path("y ln", poly([(89, 72), (104, 74), (103, 84), (88, 83)], 0.4))
    a.path("ln2 dash", curve([(62, 82), (80, 58), (104, 52), (118, 60)]))
    letter = [
        a.el("ln node", poly([(118, 60), (146, 56), (149, 74), (121, 78)], 0.4)),
        a.el("ln2", poly([(118, 60), (134, 69), (146, 56)], 0.3, closed=False)),
        a.el("y", circle(134, 70, 2.6)),
    ]
    a.loop("bob", letter, c=0)
    a.write()


# ---- Projects, after the pipeline: the night shift ---------------------------------------------
def night():
    a = Art("night", 640, 220)
    a.sky((598, 40, 16), [(546, 18, 3), (624, 92, 2), (474, 30, 2.5), (380, 20, 2.5), (306, 44, 2), (214, 16, 2.5),
                          (40, 16, 2), (98, 40, 2)])
    a.ground(200)
    # The chute, and the ERP files sliding down it into the funnel.
    a.path("ln", poly([(8, 34), (112, 70)], 1.2, closed=False) + " " + poly([(8, 50), (108, 84)], 1.2, closed=False),
           draw=True)
    top, mouth = (16, 30), (100, 60)
    for k in range(3):
        start = lerp(top, mouth, k * 0.3)
        dx, dy = mouth[0] - start[0], mouth[1] - start[1]
        x, y = start
        sheet = [
            a.el("ln node", poly([(x, y), (x + 13, y + 4), (x + 10, y + 16), (x - 3, y + 12)], 0.3)),
            a.el("ln2", f"M{f(x + 1)} {f(y + 6)} l8 2.5 M{f(x)} {f(y + 9)} l6 2"),
        ]
        a.loop("slide", sheet, dx=f"{f(dx)}px", dy=f"{f(dy)}px", c=k)
    # The machine: funnel, screen with the forecast, a dial, gears, a chimney.
    a.path("ln ln--bold node", poly([(116, 198), (216, 195), (208, 96), (122, 100)], 1.6), draw=True)
    a.path("ln node", poly([(102, 64), (176, 60), (152, 97), (130, 98)], 1), draw=True)
    a.path("ln node", poly([(186, 97), (198, 96), (197, 74), (187, 75)], 0.4))
    a.flicker("ln2", curve([(192, 72), (188, 62), (196, 54), (202, 58)] + spiral(198, 44, 9, 1.3, start=math.pi / 2,
                                                                                  sign=-1)), c=1)
    a.path("ln node", poly([(132, 114), (196, 112), (197, 146), (133, 148)], 0.6))
    a.path("yband", curve([(164, 130), (174, 124), (184, 128), (192, 120)]))
    a.path("ln", curve([(138, 140), (146, 132), (154, 138), (164, 130), (174, 124), (184, 128), (192, 120)]), draw=True)
    a.path("ln node", circle(150, 172, 10))
    a.loop("swing", [a.el("ln", "M150 172 L156 164")], ox="150px", oy="172px", c=0)
    a.loop("spin", [a.el("ln node", gear(216, 126, 12, 8))])
    a.loop("spin spin--back", [a.el("ln node", gear(226, 154, 9, 6))])
    # The belt, pallets riding it to the warehouse.
    a.path("ln", poly([(214, 176), (404, 172)], 0.8, closed=False) + " " + poly([(214, 186), (404, 182)], 0.8,
                                                                                closed=False), draw=True)
    a.group([a.el("ln2", circle(226 + k * 30, 181 - k * 0.6, 3.6)) for k in range(6)])
    a.path("ln2", " ".join(poly([(x, 186 - (x - 214) * 0.02), (x - 2, 200)], 0.6, closed=False) for x in (236, 330)))
    for k, x in enumerate((232, 290, 348)):
        y = 176 - (x - 214) * 0.02
        crate = [
            a.el("ln node", poly([(x, y), (x + 26, y - 0.5), (x + 26, y - 14), (x, y - 13.5)], 0.3)),
            a.el("d", poly([(x + 6, y - 0.2), (x + 10, y - 0.3), (x + 10, y - 13.6), (x + 6, y - 13.5)], 0.1) + " "
                 + poly([(x + 16, y - 0.4), (x + 20, y - 0.5), (x + 20, y - 13.8), (x + 16, y - 13.7)], 0.1)),
        ]
        a.loop("slide", crate, dx="56px", dy="-1px", c=k)
    # The warehouse, door open, a lit window.
    a.path("ln ln--bold node", poly([(402, 200), (512, 197), (508, 122), (406, 126)], 1.4), draw=True)
    a.path("ln node", poly([(394, 128), (518, 121), (462, 82)], 1.4), draw=True)
    a.path("d", poly([(412, 199), (450, 198), (450, 156), (412, 157)], 0.6))
    a.flicker("y", poly([(470, 138), (494, 137), (494, 154), (470, 155)], 0.4), c=2)
    a.path("ln2", "M471 146h23 M482 137v18")
    # The truck, leaving.
    truck = [
        a.el("ln node", poly([(520, 196), (564, 195), (563, 168), (521, 169)], 0.5)),
        a.el("d", poly([(530, 168.8), (538, 168.6), (538, 195.6), (530, 195.8)], 0.1) + " "
             + poly([(546, 168.4), (554, 168.2), (554, 195.3), (546, 195.5)], 0.1)),
        a.el("ln node", poly([(564, 195), (584, 194), (583, 180), (575, 172), (564, 172)], 0.4)),
        a.el("ln2", poly([(567, 182), (578, 181.5), (573, 175.5), (567, 176)], 0.2)),
        a.el("d", circle(532, 197, 5.5) + " " + circle(574, 196, 5.5)),
        a.el("node", circle(532, 197, 1.8) + " " + circle(574, 196, 1.8)),
    ]
    a.loop("slide slide--slow", truck, dx="54px", dy="0px", c=0)
    a.write()


# ---- Home, "Work I'm proud of": one drawing per step, in that step's pen ------------------------
# The moon is paper here, so the only colour in each drawing is its step's (app.css .step__art).
PAPER_MOON = "ln node"


def slanted(bl, br, tr, tl):
    """Left and right edges of a leaning shape, as x at a given y."""
    def side(a, b, y):
        return lerp(a, b, (y - a[1]) / (b[1] - a[1]))[0]
    return (lambda y: side(tl, bl, y)), (lambda y: side(tr, br, y))


# ---- 1. IBM: a public building whose clock keeps going, the servers behind it, releases going out
def step_ibm():
    a = Art("step-1", 240, 200)
    a.sky((212, 30, 11), [(176, 14, 2.5), (232, 66, 2), (132, 16, 2), (16, 24, 2.5), (46, 48, 2)], PAPER_MOON)
    a.ground(186, curl_at=229)
    # The steps, the columns, the pediment.
    a.path("ln ln--bold node", poly([(14, 186), (150, 184), (149, 176), (15, 178)], 1), draw=True)
    a.path("ln node", poly([(22, 178), (142, 176), (141, 169), (23, 171)], 0.8), draw=True)
    for x in (38, 64, 102, 128):
        lean = R.uniform(-2.5, 2.5)
        a.path("ln node", poly([(x - 5, 170), (x + 5, 170), (x + 5 + lean, 106), (x - 5 + lean, 106)], 0.6), draw=True)
        a.path("ln2", f"M{f(x - 1.5)} 166 L{f(x - 1.5 + lean)} 110 M{f(x + 1.5)} 166 L{f(x + 1.5 + lean)} 110")
    a.path("d", poly([(75, 170), (91, 170), (91, 149), (83, 142), (75, 149)], 0.4))
    a.path("ln node", poly([(22, 106), (146, 103), (146, 95), (22, 98)], 0.8), draw=True)
    a.path("ln ln--bold node", poly([(16, 98), (152, 94), (86, 56)], 1.4), draw=True)
    # The clock, its long hand going round.
    a.path("y ln", circle(85, 81, 9.5))
    a.path("ln", "M85 81 l-4.5 2.5")
    a.loop("turn", [a.el("ln", "M85 81 V73.5")], ox="85px", oy="81px")
    a.path("d", circle(85, 81, 1.4))
    # The servers behind it, two lights blinking.
    bl, br, tr, tl = (176, 186), (214, 185), (210, 98), (180, 100)
    a.path("ln ln--bold node", poly([bl, br, tr, tl], 1.4), draw=True)
    left, right = slanted(bl, br, tr, tl)
    for k in range(7):
        y0, y1 = 108 + 11 * k, 115 + 11 * k
        unit = [(left(y0) + 4, y0), (right(y0) - 4, y0), (right(y1) - 4, y1), (left(y1) + 4, y1)]
        led = circle(right(y0) - 9, y0 + 3.5, 1.5)
        if k % 2 == 0:
            a.group([a.el("d", poly(unit, 0.5)), a.el("node", led)])
        else:
            a.path("ln2", poly(unit, 0.5))
            a.flicker("y", circle(right(y0) - 9, y0 + 3.5, 2), c=k)
    # The cable to the building, a loop on the way.
    a.path("ln", curve([(178, 174), (166, 177), (158, 169), (162, 161), (170, 165), (164, 175), (151, 180)]),
           draw=True)
    # Releases going out: sheets flying from the servers over to the building.
    start, end = (184, 94), (136, 70)
    a.path("ln2 dash", curve([(188, 96), (174, 80), (156, 72), (138, 72)]))
    for k in range(3):
        x, y = lerp(start, end, k * 0.32)
        sheet = [
            a.el("ln node", poly([(x, y), (x + 10, y - 1), (x + 11, y + 12), (x + 1, y + 13)], 0.3)),
            a.el("ln2", f"M{f(x + 3)} {f(y + 4)} h5 M{f(x + 3)} {f(y + 7.5)} h4"),
        ]
        a.loop("slide", sheet, dx=f"{f(end[0] - x)}px", dy=f"{f(end[1] - y)}px", c=k)
    a.write()


# ---- 2. Inditex: a planning board on an easel, one workstream marked, a dress form beside it --
def step_inditex():
    a = Art("step-2", 240, 200)
    a.sky((30, 28, 11), [(70, 14, 2.5), (128, 20, 2), (168, 12, 2.5), (228, 30, 2), (230, 124, 2)], PAPER_MOON)
    a.ground(186, flip=True)
    a.path("ln", poly([(46, 142), (34, 186)], 1, closed=False) + " " + poly([(132, 140), (144, 186)], 1, closed=False),
           draw=True)
    a.path("ln2", poly([(90, 142), (92, 186)], 0.8, closed=False))
    a.path("ln ln--bold node", poly([(22, 142), (152, 138), (148, 50), (26, 54)], 1.6), draw=True)
    a.path("ln node", poly([(80, 52), (98, 51), (98, 44), (80, 45)], 0.4))
    a.path("d", circle(34, 61, 1.8) + " " + circle(140, 57, 1.8))
    # Weeks across, one bar per workstream; the highlighter on one of them.
    a.path("ln2 dash", " ".join(f"M{x} 64 L{x + 0.5} 132" for x in (56, 82, 108, 134)))
    rows = [(36, 70, 70), (48, 98, 81), (62, 122, 92), (40, 84, 103), (90, 138, 114), (56, 104, 125)]
    for k, (x0, x1, y) in enumerate(rows):
        bar = poly([(x0, y - 2.6), (x1, y - 3), (x1, y + 2.6), (x0, y + 3)], 0.3)
        if k == 2:
            # Left open, so the highlighter under it shows through.
            a.path("yband", f"M{x0 - 3} {y} L{x1 + 3} {f(y - 0.4)}", draw=True)
            a.path("ln", bar)
        else:
            a.path("ln node", bar)
    # The dress form, a tape measure hanging round its neck.
    torso = [(178, 80), (184, 73), (196, 70), (208, 73), (214, 80), (211, 94), (206, 106), (210, 118), (213, 130),
             (196, 135), (179, 130), (182, 118), (186, 106), (181, 94), (178, 80)]
    a.path("ln ln--bold node", curve(torso) + " Z", draw=True)
    a.path("ln2", curve([(196, 72), (194, 100), (197, 133)]) + " " + curve([(186, 106), (196, 109), (206, 106)]))
    a.path("ln node", poly([(192, 70), (200, 70), (200, 62), (192, 62)], 0.3))
    a.path("d", circle(196, 59, 3.2))
    a.path("ln ln--bold", poly([(196, 135), (196, 170)], 0.6, closed=False))
    a.path("ln", curve([(196, 170), (186, 178), (178, 186)]) + " " + curve([(196, 170), (206, 178), (214, 186)])
           + " M196 170 V186")
    strands = [((189, 72), (193, 71), (186, 122), (182, 121)), ((199, 71), (203, 72), (212, 114), (208, 115))]
    ticks = []
    for tl_, tr_, br_, bl_ in strands:
        for t in (0.2, 0.34, 0.48, 0.62, 0.76, 0.9):
            p = lerp(tl_, bl_, t)
            ticks.append(f"M{pt(p)} L{pt(lerp(p, lerp(tr_, br_, t), 0.55))}")
    tape = [a.el("ln node", poly(s, 0.3)) for s in strands] + [a.el("ln2", " ".join(ticks))]
    a.loop("swing", tape, ox="196px", oy="70px", c=0)
    # Scissors left on the ground.
    a.path("ln", circle(158, 180, 3.2) + " " + circle(166, 182.5, 3.2)
           + " M160.5 177.6 L180 168 M168.8 180.4 L181 172.4")
    a.write()


# ---- 3. The rebuild: a patched lighthouse that stays lit, and a fence of uptime: posts that had
# fallen on one side, standing on the other, the steady stretch marked --------------------------
def step_rebuild():
    a = Art("step-3", 240, 200)
    a.sky((206, 28, 11), [(166, 14, 2.5), (232, 62, 2), (128, 10, 2), (20, 16, 2.5)], PAPER_MOON)
    a.ground(186, flip=True)
    bl, br, tr, tl = (50, 186), (92, 185), (84, 84), (58, 86)
    a.path("ln ln--bold node", poly([bl, br, tr, tl], 1.4), draw=True)
    left, right = slanted(bl, br, tr, tl)
    a.group([a.el("d", poly([(left(y0), y0), (right(y0), y0), (right(y0 - 10), y0 - 10), (left(y0 - 10), y0 - 10)],
                            0.3)) for y0 in (148, 114)])
    # A patch, stitched on.
    a.path("ln node", poly([(57, 170), (72, 169), (71, 156), (58, 157)], 0.6))
    a.path("ln2", " ".join(f"M{f(x - 1.8)} {f(y - 1.8)} l3.6 3.6 M{f(x - 1.8)} {f(y + 1.8)} l3.6 -3.6"
                           for x, y in [(61, 156.6), (66, 156.3), (71.4, 160), (71.6, 165)]))
    a.path("d", poly([(66, 186), (78, 186), (78, 175), (72, 170), (66, 175)], 0.3))
    a.path("ln node", poly([(67, 124), (75, 124), (75, 132), (67, 132)], 0.3))
    # The gallery, the lantern, the roof.
    a.path("ln node", poly([(52, 86), (90, 84), (91, 79), (51, 81)], 0.6))
    a.path("ln2", " ".join(f"M{x} {f(80.5 - (x - 52) * 0.05)} v-7" for x in range(54, 90, 6)))
    a.path("ln", poly([(52, 73), (90, 71)], 0.4, closed=False))
    a.path("ln node", poly([(60, 79), (80, 78), (79, 61), (61, 62)], 0.6), draw=True)
    a.path("y ln", circle(70, 70, 5))
    a.path("ln node", poly([(56, 62), (84, 61), (70, 46)], 0.8))
    a.path("ln", "M70 46 V39")
    a.path("d", circle(70, 37.5, 1.8))
    # The beams, sweeping.
    beams = a.el("ln2", "M80 67 L156 50 M80 73 L158 88 M60 67 L8 52 M60 73 L6 86")
    a.loop("swing", [beams], ox="70px", oy="70px", c=0)
    # A ladder still leaning on it.
    a.path("ln", poly([(98, 186), (87, 112)], 0.6, closed=False) + " " + poly([(107, 186), (96, 112)], 0.6, closed=False))
    a.path("ln2", " ".join(f"M{f(98 - (186 - y) * 0.149)} {y} h9" for y in range(178, 116, -10)))
    # The fence: fallen and crooked posts first, then a steady run with its rails, marked.
    a.path("yband", "M168 166 L231 165", draw=True)
    a.path("ln", poly([(166, 167), (232, 166)], 0.5, closed=False) + " " + poly([(166, 177), (232, 176)], 0.5,
                                                                                  closed=False))
    a.path("ln2", poly([(118, 172), (132, 177)], 0.4, closed=False) + " " + poly([(140, 170), (153, 175)], 0.4,
                                                                                    closed=False))
    posts = []
    for k in range(13):
        x = 118 + k * 9
        if k < 6:
            h, lean = R.uniform(9, 20), R.uniform(-9, 9)
            if k == 3:
                posts.append(poly([(x - 6, 185), (x + 12, 184), (x + 12, 181), (x - 6, 182)], 0.3))
                continue
        else:
            h, lean = 24 + R.uniform(-0.8, 0.8), R.uniform(-0.6, 0.6)
        posts.append(poly([(x - 2, 186), (x + 2, 186), (x + 2 + lean, 186 - h), (x - 2 + lean, 186 - h)], 0.2))
    a.group([a.el("ln node", d) for d in posts])
    a.write()


# ---- 4. Maat: scales that weigh a feather against the stock, the agent's speech bubble, and the
# order waiting for its stamp, the check marked --------------------------------------------------
def step_maat():
    a = Art("step-4", 240, 200)
    a.sky((30, 28, 11), [(70, 12, 2.5), (126, 16, 2), (150, 36, 2), (232, 104, 2), (14, 78, 2)], PAPER_MOON)
    a.ground(186, flip=True)
    a.path("ln ln--bold node", poly([(90, 186), (130, 185), (125, 177), (95, 178)], 0.8), draw=True)
    a.path("ln ln--bold", poly([(110, 177), (110, 72)], 0.8, closed=False), draw=True)
    a.path("ln2", curve(spiral(110, 58, 7, 1.2, start=math.pi / 2, sign=-1)))
    barbs = " ".join(f"M{pt(p)} l{f(-5 + k * 0.6)} {f(-2 - k * 0.3)}" for k, p in
                     enumerate([(59, 106), (60, 100), (62, 94), (64, 88), (67, 82)]))
    beam = [
        a.el("ln ln--bold", poly([(60, 72), (160, 68)], 1, closed=False)),
        a.el("ln2", "M62 72 L46 112 M62 72 L78 112 M158 68 L142 108 M158 68 L174 108"),
        a.el("ln node", "M42 112 Q62 126 82 112 Z"),
        a.el("ln node", "M138 108 Q158 122 178 108 Z"),
        # The feather.
        a.el("ln node", curve([(58, 112), (54, 100), (56, 88), (64, 78), (71, 72), (69, 84), (66, 96), (62, 108),
                               (58, 112)]) + " Z"),
        a.el("ln2", curve([(58, 114), (60, 100), (64, 86), (71, 72)]) + " " + barbs),
        # The stock.
        a.el("ln node", poly([(146, 108), (170, 107), (170, 96), (146, 97)], 0.3) + " "
             + poly([(151, 96), (165, 96), (165, 87), (151, 87)], 0.3)),
        a.el("d", poly([(152, 107.6), (156, 107.5), (156, 96.6), (152, 96.7)], 0.1) + " "
             + poly([(160, 107.4), (164, 107.3), (164, 96.4), (160, 96.5)], 0.1)),
    ]
    a.loop("sway", beam, ox="110px", oy="70px")
    a.path("d", circle(110, 70, 3))
    # The agent's bubble, typing.
    bubble = poly([(168, 44), (226, 40), (228, 72), (186, 75), (176, 86), (178, 75), (170, 74)], 0.8)
    dots = "".join(f'<path class="d flicker" style="--c:{k}" d="{circle(182 + k * 8, 66, 1.8)}"/>' for k in range(3))
    a.add('<g class="g"><g class="bob" style="--c:1">' + a.el("ln node", bubble)
          + a.el("ln2", "M178 52 h38 M178 58.5 h28") + dots + "</g></g>")
    # The order on the ground, its check, and the stamp held over it.
    a.path("ln node", poly([(162, 186), (232, 184), (224, 166), (168, 168)], 0.6), draw=True)
    a.path("ln2", "M174 172 h20 M172 177 h16 M171 182 h22")
    a.path("yband", "M201 176 L206 180.5 L219 170", draw=True)
    stamp = [
        a.el("ln node", circle(196, 124, 4.5)),
        a.el("ln node", poly([(194, 128), (198, 128), (199, 139), (193, 139)], 0.2)),
        a.el("ln ln--bold node", poly([(184, 139), (208, 138), (207, 146), (185, 147)], 0.4)),
        a.el("d", poly([(186, 147), (206, 146), (206, 149.5), (186, 150.5)], 0.1)),
    ]
    a.loop("bob", stamp, c=0)
    a.write()


if __name__ == "__main__":
    for build in (computer, rack, office, tower, books, skills, education, press, internals, contact, night,
                  step_ibm, step_inditex, step_rebuild, step_maat):
        build()
