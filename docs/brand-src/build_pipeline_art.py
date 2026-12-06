"""The drawings beside each step of the pipeline on the Projects page.

    python -X utf8 docs/brand-src/build_pipeline_art.py

Writes templates/partials/pipeline/<step>.svg, one per step: business rules, ingest, forecast,
purchase optimizer, platform, agents. They are Django templates: their words come from
cv.PIPELINE_ART, so the same drawing serves English, Spanish and Romanian. A highlighter behind a
label is as long as the label, measured in Fragment Mono (every character 0.618 em wide).

The drawings are illustrations, not data: the only figures in them are the ones the steps state
(11 models, about 74 contracts, about 50 tools). app.css (.art) inks them and plays them when they
scroll into view: every element with --i prints in, in that order; .draw lines are drawn; and a
few loops (.packet, .cell, .ping) run while the drawing is on screen.
"""
import math

from paths import REPO

OUT = REPO / "templates/partials/pipeline"
W, H = 320, 240
MONO = 0.618  # Fragment Mono advance, in em
SIZE = 11  # label size in the drawings


def f(x):
    return f"{x:.1f}".rstrip("0").rstrip(".")


class Art:
    """One drawing: elements in print order (--i counts up as they are added)."""

    def __init__(self, name):
        self.name = name
        self.parts = []
        self.i = 0

    def add(self, markup, order=True):
        if order:
            markup = markup.replace("/>", f' style="--i:{self.i}"/>', 1) if markup.endswith("/>") else markup.replace(
                ">", f' style="--i:{self.i}">', 1)
            self.i += 1
        self.parts.append(markup)

    def label(self, x, y, key, anchor="start", cls="m"):
        a = "" if anchor == "start" else f' text-anchor="{anchor}"'
        self.add(f'<text class="{cls}" x="{f(x)}" y="{f(y)}"{a}>{{{{ art.{key} }}}}</text>')

    def marked(self, x, y, key):
        """A label with the highlighter behind it, as long as the label (one character of air)."""
        per = SIZE * MONO
        width = "{% widthratio art." + key + "|length|add:1 1000 " + str(round(per * 1000)) + " %}"
        self.add(f'<rect class="k k-valerdat" x="{f(x - per / 2)}" y="{f(y - SIZE + 1)}" height="{SIZE + 4}" width="{width}"/>')
        self.label(x, y, key, cls="m on")

    def write(self):
        body = "\n".join(self.parts)
        svg = (
            f"{{% with art=cv.PIPELINE_ART.{self.name} %}}"
            f'<svg class="art art--{self.name}" viewBox="0 0 {W} {H}" aria-hidden="true" focusable="false">\n'
            f"{body}\n</svg>{{% endwith %}}\n"
        )
        OUT.mkdir(parents=True, exist_ok=True)
        (OUT / f"{self.name}.svg").write_text(svg, encoding="utf-8")
        print(f"templates/partials/pipeline/{self.name}.svg: {len(self.parts)} elements")


def check(x, y, s=1.0):
    return f"M{f(x)} {f(y)} l{f(4 * s)} {f(4 * s)} l{f(8 * s)} {f(-9 * s)}"


# ---- 1. Business logic: every client's own sheet, the pipeline inside its rules ---------------
def rules():
    a = Art("rules")
    sheets = [(56, 14), (38, 30), (20, 46)]
    for n, (x, y) in enumerate(sheets):
        a.add(f'<rect class="sheet" x="{x}" y="{y}" width="246" height="176" rx="2"/>')
        if n < 2:
            a.add(f'<text class="m" x="{x + 10}" y="{y + 12}">{{{{ art.client }}}} {3 - n}</text>')
    a.add('<text class="m m3" x="30" y="63">{{ art.client }} 1</text>')
    a.add('<rect class="ln2 dash" x="32" y="76" width="222" height="132" rx="3"/>')
    a.marked(44, 96, "rules")
    a.add('<rect class="node ln" x="46" y="108" width="194" height="20" rx="2"/>')
    a.add('<path class="ln2" d="M58 118h60"/>')
    for k in range(4):
        x = 46 + k * 50
        a.add(f'<rect class="node ln" x="{x}" y="146" width="44" height="34" rx="2"/>')
        a.add(f'<path class="ln2" d="M{x + 8} 157h24M{x + 8} 166h16"/>')
        if k < 3:
            a.add(f'<path class="ln" d="M{x + 44} 163h6"/>', order=False)
    a.add('<path class="ln2" d="M143 128v18"/>')
    a.label(244, 200, "schema", anchor="end")
    a.write()


# ---- 2. Ingest: ERP files over SFTP, validated, rules applied, features out --------------------
def ingest():
    a = Art("ingest")
    files = [("SAP", 26), ("D365 BC", 92), ("Sage", 158)]
    for name, y in files:
        a.add(f'<path class="sheet" d="M14 {y}h24l10 10v32h-34z"/>')
        a.add(f'<path class="ln2" d="M38 {y}v10h10"/>', order=False)
        a.add(f'<text class="m" x="31" y="{y + 56}" text-anchor="middle">{name}</text>')
    a.label(104, 18, "sftp", anchor="middle")
    a.add('<rect class="d" x="101" y="26" width="6" height="176" rx="1"/>')
    for _, y in files:
        a.add(f'<path class="ln2" d="M52 {y + 21}h45"/>', order=False)
        a.add(f'<circle class="d packet" cx="54" cy="{y + 21}" r="3" style="--dx:42px;--p:{files.index((_, y))}"/>',
              order=False)
    a.add('<path class="ln draw" pathLength="1" d="M107 46h17"/>')
    a.add('<rect class="sheet" x="124" y="30" width="184" height="32" rx="2"/>')
    a.label(136, 50, "validate", cls="t")
    a.add(f'<path class="ln draw" pathLength="1" d="{check(284, 44)}"/>')
    a.add('<path class="ln draw" pathLength="1" d="M150 62v18"/>')
    a.add('<rect class="sheet" x="124" y="80" width="184" height="32" rx="2"/>')
    a.label(136, 100, "apply", cls="t")
    a.add('<path class="ln draw" pathLength="1" d="M150 112v20"/>')
    a.label(308, 128, "features", anchor="end")
    a.add('<rect class="sheet" x="124" y="134" width="184" height="94" rx="2"/>')
    rows = ["A-1043  wk14  126", "A-1043  wk15  118", "B-2210  wk14   42", "B-2210  wk15   57", "C-0871  wk14    9"]
    for r, row in enumerate(rows):
        y = 152 + r * 16
        if r == 1:
            a.add(f'<rect class="k k-valerdat" x="130" y="{y - 11}" width="{f(len(row) * SIZE * MONO + 8)}" height="15"/>')
        cls = "m on" if r == 1 else "m"
        a.add(f'<text class="{cls}" x="134" y="{y}">{row}</text>')
    a.write()


# ---- 3. Forecast: history, 11 models tried, the best fit kept ----------------------------------
def forecast():
    a = Art("forecast")
    a.add('<path class="r" d="M14 196h292"/>')
    a.add('<path class="ln2 dash" d="M176 22v174"/>')
    pts = []
    for k in range(21):
        x = 16 + k * 8
        y = 140 - 22 * math.sin(k / 2.1) - 9 * math.sin(k / 0.9) - k * 1.1
        pts.append((x, y))
    a.add('<path class="ln draw" pathLength="1" d="M' + " L".join(f"{f(x)} {f(y)}" for x, y in pts) + '"/>')
    x0, y0 = pts[-1]
    ends = [66 + k * 12 for k in range(11)]
    order = [5, 2, 8, 0, 10, 4, 7, 1, 9, 3, 6]
    best = 4
    paths = {}
    for k in order:
        y1 = ends[k]
        bend = (k - 5) * 3
        paths[k] = f"M{f(x0)} {f(y0)} Q{f(240)} {f((y0 + y1) / 2 + bend)} {f(302)} {f(y1)}"
        if k != best:
            a.add(f'<path class="ln2 draw loser" pathLength="1" d="{paths[k]}"/>')
    a.add(f'<path class="band draw" pathLength="1" d="{paths[best]}"/>')
    a.add(f'<path class="ln ln--bold draw" pathLength="1" d="{paths[best]}"/>')
    a.label(96, 214, "history", anchor="middle")
    a.label(240, 214, "models", anchor="middle")
    a.label(302, ends[best] - 14, "best", anchor="end", cls="m m3")
    a.write()


# ---- 4. Purchase optimizer: need in, pallets loaded under the supplier's rules -----------------
def optimizer():
    a = Art("optimizer")
    for k, h in enumerate([46, 70, 38, 88, 60]):
        a.add(f'<rect class="d d2" x="{18 + k * 18}" y="{118 - h}" width="12" height="{h}"/>')
    a.add('<path class="r" d="M14 118h92"/>')
    a.label(16, 134, "need")
    a.add('<path class="ln draw" pathLength="1" d="M112 84h26"/>')
    a.add('<path class="ln" d="M133 80l5 4-5 4"/>', order=False)
    for k in range(7):
        on = k in (1, 4)
        a.add(f'<rect class="{"k k-valerdat" if on else "sheet"}" x="{150 + k * 22}" y="18" width="20" height="20" rx="1"/>')
    a.label(150, 54, "days")
    a.add('<rect class="sheet" x="150" y="78" width="110" height="88" rx="2"/>')
    a.add('<path class="ln" d="M260 102h26l14 22v42h-40z"/>')
    a.add('<path class="ln2" d="M266 108h18l9 14h-27z"/>', order=False)
    a.add('<path class="r" d="M140 182h170"/>', order=False)
    for k, x in enumerate([176, 236, 284]):
        a.add(f'<circle class="node ln" cx="{x}" cy="172" r="8"/>', order=False)
    for r in range(2):
        for c in range(4):
            x, y = 156 + c * 26, 132 - r * 32
            a.add(f'<g class="pallet"><rect class="node ln" x="{x}" y="{y}" width="22" height="28" rx="1"/>'
                  f'<path class="ln2" d="M{x} {y + 22}h22M{x + 7} {y + 22}v6M{x + 15} {y + 22}v6"/></g>')
    a.marked(18, 172, "minimum")
    a.label(18, 200, "pallets", cls="m m3")
    a.write()


# ---- 5. Platform: each night, about 74 contracts publish into one schema per client ------------
def platform():
    a = Art("platform")
    a.add('<path class="d" d="M28 18a12 12 0 1 0 12 15a9 9 0 1 1-12-15z"/>')
    a.label(50, 32, "night")
    cells = []
    for k in range(74):
        c, r = k % 10, k // 10
        cells.append((20 + c * 13, 56 + r * 13))
    a.add('<g class="cells">' + "".join(
        f'<rect class="cell" x="{x}" y="{y}" width="9" height="9" style="--c:{k}"/>' for k, (x, y) in enumerate(cells)) + "</g>")
    a.label(20, 172, "contracts", cls="m m3")
    a.add('<path class="ln draw" pathLength="1" d="M156 100h34"/>')
    a.add('<path class="ln" d="M185 96l5 4-5 4"/>', order=False)
    for k in range(3):
        x = 200 + k * 36
        a.add(f'<g class="cyl"><path class="node ln" d="M{x} 84v34a14 5 0 0 0 28 0v-34"/>'
              f'<ellipse class="node ln" cx="{x + 14}" cy="84" rx="14" ry="5"/>'
              f'<path class="ln2" d="M{x} 101a14 5 0 0 0 28 0"/></g>')
    a.marked(204, 56, "checked")
    a.add(f'<path class="ln draw" pathLength="1" d="{check(276, 47, 0.8)}"/>')
    a.label(308, 148, "schemas", anchor="end")
    a.write()


# ---- 6. Agents: a lead agent, helpers in parallel, about 50 tools, a change to approve --------
def agents():
    a = Art("agents")
    a.add('<path class="sheet" d="M16 14h82a8 8 0 0 1 8 8v16a8 8 0 0 1-8 8h-52l-10 9v-9h-20a8 8 0 0 1-8-8v-16a8 8 0 0 1 8-8z"/>')
    a.label(28, 34, "question")
    a.add('<path class="ln draw" pathLength="1" d="M48 56v34"/>')
    a.add('<circle class="d" cx="48" cy="106" r="16"/>')
    a.label(56, 177, "lead")
    helpers = [44, 76, 108, 140]
    a.label(150, 26, "helpers", anchor="middle")
    for y in helpers:
        a.add(f'<path class="ln2 draw" pathLength="1" d="M64 106C100 106 110 {y} 141 {y}"/>')
    for y in helpers:
        a.add(f'<circle class="node ln" cx="150" cy="{y}" r="9"/>')
        a.add(f'<path class="ln2 dash" d="M159 {y}h31"/>', order=False)
    dots, pings = [], 0
    for k in range(50):
        c, r = k % 5, k // 5
        if k % 7 == 3:  # a few tools answer, in turn, while the drawing is on screen
            dots.append(f'<circle class="dot ping" cx="{200 + c * 12}" cy="{40 + r * 11}" r="2.6" style="--c:{pings}"/>')
            pings += 1
        else:
            dots.append(f'<circle class="dot" cx="{200 + c * 12}" cy="{40 + r * 11}" r="2.6"/>')
    a.add('<g class="dots">' + "".join(dots) + "</g>")
    a.label(308, 163, "tools", anchor="end")
    a.add('<path class="ln draw" pathLength="1" d="M48 122V196Q48 208 60 208H140"/>')
    a.add('<rect class="sheet" x="140" y="182" width="168" height="50" rx="2"/>')
    a.label(150, 198, "proposal")
    a.add('<path class="ln2" d="M150 211h56M150 221h40"/>', order=False)
    a.add('<rect class="k k-valerdat" x="222" y="206" width="78" height="20" rx="1"/>')
    a.add(f'<path class="ln on-line" d="{check(228, 214, 0.7)}"/>', order=False)
    a.label(242, 220, "approve", cls="m on")
    a.write()


if __name__ == "__main__":
    for build in (rules, ingest, forecast, optimizer, platform, agents):
        build()
