"""Page-head drawings for the inner pages: the share-image motifs, as inline SVG for the site.

    python -X utf8 docs/brand-src/build_heads.py

Writes templates/partials/heads/<page>.svg, included next to each page title, and the Spanish and
Romanian copies (their labels translated) to templates/i18n/<lang>/partials/heads/ (cv/loaders.py). Same motifs as the
share images (motifs.py), but coloured by the site's CSS (app.css, .head-art) so they follow light
and dark mode, and with a highlighter in each company's colour (IBM yellow, Inditex pink, Valerdat
green, Dataxip blue). Every printed element carries --i, its place in the print order: app.css
prints them in one by one on load, unless motion is reduced.
"""
import html
import re

import motifs
from marker import band
from motifs import f
from paths import REPO

from cv import content

OUT = REPO / "templates/partials/heads"
I18N = REPO / "templates/i18n"
# What each drawing shows, for screen readers, in every language.
LABELS = {
    "experience": {
        "en": "Timeline: Dataxip from 2018, IBM 2021 to 2022, Valerdat from late 2021, Inditex 2023 to 2024",
        "es": "Cronología: Dataxip desde 2018, IBM de 2021 a 2022, Valerdat desde finales de 2021, "
              "Inditex de 2023 a 2024",
        "ro": "Cronologie: Dataxip din 2018, IBM din 2021 până în 2022, Valerdat de la sfârșitul lui 2021, "
              "Inditex din 2023 până în 2024",
    },
    "projects": {
        "en": "Stock levels across warehouses turning into a demand forecast, with the forecast highlighted",
        "es": "Niveles de stock en varios almacenes que se convierten en una previsión de la demanda, con la "
              "previsión resaltada",
        "ro": "Niveluri de stoc din mai multe depozite care devin o prognoză a cererii, cu prognoza evidențiată",
    },
    "research": {
        "en": "Hex dump of the first bytes of a Windows executable, with the MZ signature and the DOS message "
              "highlighted",
        "es": "Volcado hexadecimal de los primeros bytes de un ejecutable de Windows, con la firma MZ y el "
              "mensaje de DOS resaltados",
        "ro": "Dump hexazecimal al primilor octeți dintr-un executabil Windows, cu semnătura MZ și mesajul DOS "
              "evidențiate",
    },
    "skills": {
        "en": "Matrix of tools and the places I used them",
        "es": "Matriz de herramientas y los sitios donde las usé",
        "ro": "Matricea instrumentelor și a locurilor unde le-am folosit",
    },
    "education": {
        "en": "A binary tree sketched on squared paper",
        "es": "Un árbol binario dibujado en papel cuadriculado",
        "ro": "Un arbore binar schițat pe hârtie cu pătrățele",
    },
}
# The skills drawing's column for my own projects. Every other word in the drawings is a name.
OWN = {"en": "Own", "es": "Propios", "ro": "Proprii"}
P, Y0 = 46, 8  # ledger pitch and first rule, as in the share images
R = lambda k: Y0 + P * k  # noqa: E731
MONO_ADVANCE = 0.618  # Fragment Mono advance width, in em
COMPANY = {"Valerdat": "valerdat", "Inditex": "inditex", "IBM": "ibm", "Dataxip": "dataxip"}


def ledger(x0, x1, ks):
    return "".join(f'<line class="r" x1="{f(x0)}" x2="{f(x1)}" y1="{R(k)}" y2="{R(k)}"/>' for k in ks)


def numbered(svg, start=0):
    """Give every printed element its place in the print order (--i). Rules stay put."""
    n = start

    def tag(m):
        nonlocal n
        el, attrs = m.group(1), m.group(2)
        if 'class="r"' in attrs:
            return m.group(0)
        n += 1
        if 'style="' in attrs:
            return f"<{el}" + attrs.replace('style="', f'style="--i:{n - 1};', 1)
        return f'<{el} style="--i:{n - 1}"{attrs}'

    return re.sub(r"<(circle|line|path|rect|text)\b([^>]*)", tag, svg), n


def write(name, view_box, body):
    """One file per language; "@OWN@" in the body is the skills drawing's own-projects column."""
    for lang, label in LABELS[name].items():
        out = OUT if lang == "en" else I18N / lang / "partials/heads"
        out.mkdir(parents=True, exist_ok=True)
        svg = (f'<svg class="head-art head-art--{name}" viewBox="{view_box}" role="img" '
               f'aria-label="{html.escape(label)}" xmlns="http://www.w3.org/2000/svg">'
               f'{body.replace("@OWN@", OWN[lang])}</svg>\n')
        (out / f"{name}.svg").write_text(svg, encoding="utf-8")
        print(out / f"{name}.svg", len(svg), "bytes")


# ----------------------------------------------------------------------------------------------
# Experience: each employer a run of dots on its own line of the ledger, over its highlighter.
def experience():
    x0, w = 20, 340
    start, end = 2018.0, 2026.95
    sx = lambda yr: x0 + w * (yr - start) / (end - start)  # noqa: E731
    rows = [
        ("Dataxip", 2018 + 1 / 12, 2021 + 1 / 12),
        ("IBM", 2021 + 1 / 12, 2022 + 2 / 12),
        ("Valerdat", 2021 + 10 / 12, 2026.95),
        ("Inditex", 2023 + 9 / 12, 2024 + 8 / 12),
    ]
    stages = [2023 + 9 / 12, 2025 + 9 / 12]  # founding engineer, technical lead, CTO
    pitch, r = 6.5, 2.0
    out = [ledger(0, 380, range(2, 7))]
    printed = []
    for i, ((label, a, b), base) in enumerate(zip(rows, [R(k) for k in range(2, 6)])):
        y = base - 7
        key = COMPANY[label]
        printed.append(f'<text class="lbl" x="{f(sx(a) - 2)}" y="{f(base - 21)}">{label}</text>')
        printed.append(f'<path class="k k-{key}" d="{band(sx(a) - 6, sx(b) + 6, y - 6.5, y + 6.5, seed=31 + i)}"/>')
        n = max(1, int((sx(b) - sx(a)) / pitch))
        for j in range(n + 1):
            printed.append(f'<circle class="on" cx="{f(sx(a) + j * pitch)}" cy="{f(y)}" r="{r}"/>')
        if label == "Valerdat":
            for s in stages:
                printed.append(f'<line class="cut" x1="{f(sx(s))}" x2="{f(sx(s))}" y1="{f(y - 5)}" y2="{f(y + 5)}"/>')
    ya = R(6)
    for yr in (2018, 2020, 2022, 2024, 2026):
        printed.append(f'<line class="ink-line" x1="{f(sx(yr))}" x2="{f(sx(yr))}" y1="{f(ya - 30)}" y2="{f(ya - 22)}"/>')
        printed.append(f'<text class="m" x="{f(sx(yr))}" y="{f(ya - 4)}" text-anchor="middle">{yr}</text>')
    body, _ = numbered("".join(printed))
    write("experience", f"0 {R(1)} 380 {R(6) - R(1) + 10}", out[0] + body)


# ----------------------------------------------------------------------------------------------
# Projects: the platform in one picture. Warehouse stock on the left turns into a forecast, and
# the forecast gets the highlighter (Valerdat green).
def projects():
    x0, cols = 10, 56
    box = (x0, R(1), 380, R(6) - R(1))
    field = motifs.field(box, cols=cols, pitch=6.0, r=1.45, with_band=True, seed=5)
    band_path = re.search(r'<path class="k"[^>]*/>', field).group(0).replace('class="k"', 'class="k k-valerdat"')
    # One trace per column (dots as zero-length round-capped strokes): far lighter than a
    # circle per dot, and the columns print in from left to right.
    groups = {}
    for cls, cx, cy, a in re.findall(r'<circle class="(\w+)" cx="([\d.]+)" cy="([\d.]+)" r="[\d.]+" fill-opacity="([\d.]+)"/>', field):
        col = max(0, min(cols - 1, int((float(cx) - x0) / (380 / cols))))
        g = groups.setdefault((col, cls), {"d": [], "a": []})
        g["d"].append(f"M{cx} {cy}h0")
        g["a"].append(float(a))
    traces = []
    for (col, cls), g in sorted(groups.items()):
        alpha = sum(g["a"]) / len(g["a"])
        traces.append(f'<path class="dots dots--{cls}" stroke-opacity="{alpha:.2f}" d="{"".join(g["d"])}"/>')
    body, _ = numbered(band_path + "".join(traces))
    write("projects", f"0 {R(1) - 10} 400 {R(6) - R(1) + 20}", ledger(0, 400, range(1, 7)) + body)


def hilite(line, reads):
    """Put the characters a highlighter covers in their own <tspan class="hi"> (with the read's
    --j), so dark mode can give them the dark ink once the highlighter reaches them. Columns count
    from the start of the line: offset, two spaces, the hex bytes (from column 6), two spaces, the
    text (from column 31)."""
    m = re.search(r'<tspan class="m2">([0-9A-F]{4})</tspan>  (.*?)  <tspan class="m3">(.*?)</tspan>', line)
    if not m:
        return line
    off = int(m.group(1), 16)
    hexs, asc = m.group(2), html.unescape(m.group(3))

    def wrap(text, start, ranges):
        out, at = [], 0
        for k, c0, c1 in sorted(ranges, key=lambda r: r[1]):
            a, b = c0 - start, c1 - start
            out += [html.escape(text[at:a], quote=False),
                    f'<tspan class="hi" style="--j:{k}">{html.escape(text[a:b], quote=False)}</tspan>']
            at = b
        return "".join(out) + html.escape(text[at:], quote=False)

    mine = [(k, c0, c1) for k, (o, c0, c1) in enumerate(reads) if o == off]
    new = (f'<tspan class="m2">{m.group(1)}</tspan>  '
           f'{wrap(hexs, 6, [r for r in mine if r[1] < 31])}  '
           f'<tspan class="m3">{wrap(asc, 31, [r for r in mine if r[1] >= 31])}</tspan>')
    return line[:m.start()] + new + line[m.end():]


# ----------------------------------------------------------------------------------------------
# Research: the first bytes of a Windows executable. The lines print one by one, then the
# highlighter reads the "MZ" signature and the DOS stub's message down the text column.
def research():
    x0, size = 10, 14.5
    cw = size * MONO_ADVANCE
    rules = [R(k) for k in range(1, 10)]
    dump = motifs.hexdump(x0, rules, size=size)
    lines = re.findall(r"<text\b.*?</text>", dump)
    hex_col = lambda i: 6 + 3 * i  # noqa: E731  first char of byte i
    asc_col = lambda i: 31 + i  # noqa: E731
    reads = [(0x00, hex_col(0), hex_col(1) + 2), (0x00, asc_col(0), asc_col(2)),
             (0x48, asc_col(6), asc_col(8)), (0x50, asc_col(0), asc_col(8)), (0x58, asc_col(0), asc_col(8)),
             (0x60, asc_col(0), asc_col(8)), (0x68, asc_col(0), asc_col(8)), (0x70, asc_col(0), asc_col(5))]
    lines = [hilite(t, reads) for t in lines]
    body, n = numbered("".join(lines))
    # Where each line sits, by its offset label.
    ys = {}
    for t in lines:
        m = re.search(r'y="([\d.]+)".*?<tspan class="m2">([0-9A-F]{4})</tspan>', t)
        if m:
            ys[int(m.group(2), 16)] = float(m.group(1))
    marks = []
    for k, (off, c0, c1) in enumerate(reads):
        y = ys[off]
        d = band(x0 + c0 * cw - 2.5, x0 + c1 * cw + 1.5, y - 0.78 * size, y + 0.24 * size, seed=50 + k)
        marks.append(f'<path class="k read" style="--j:{k}" d="{d}"/>')
    write("research", f"0 {R(1) + 6} 372 {R(9) - R(1) - 12}",
          ledger(0, 372, range(1, 10)) + '<g class="reads">' + "".join(marks) + "</g>" + body)


# ----------------------------------------------------------------------------------------------
# Skills: part of the matrix. A dot where a tool was used, in that place's colour.
def skills():
    tools = ["Python", "TypeScript", "C/C++", "Django", "Databricks", "Spark", "React", "AWS", "Azure", "Linux"]
    places = [p for p, _ in content.PLACES]
    labels = {"valerdat": "Valerdat", "inditex": "Inditex", "ibm": "IBM", "dataxip": "Dataxip", "own": "@OWN@"}
    where = {t: wh for _, items in content.STACK for t, wh in items}
    rules = [R(k) for k in range(1, 7)]
    # Two rows to each line of the ledger, evenly spaced, so the rules fall between pairs.
    ys = []
    for a in rules[:-1]:
        ys += [a + P / 4, a + 3 * P / 4]
    x0, w, name_w = 6, 356, 104
    cw = (w - name_w) / len(places)
    printed = []
    for c, p in enumerate(places):
        cx = x0 + name_w + cw * (c + 0.5)
        hy = rules[0] - (8 if c % 2 == 0 else 26)
        printed.append(f'<text class="lbl" x="{f(cx)}" y="{f(hy)}" text-anchor="middle">{labels[p]}</text>')
        if c % 2:
            printed.append(f'<line class="tick" x1="{f(cx)}" x2="{f(cx)}" y1="{f(hy + 5)}" y2="{f(rules[0] - 4)}"/>')
    for t, y in zip(tools, ys):
        printed.append(f'<text class="lbl tool" x="{f(x0 + name_w - 14)}" y="{f(y + 4.5)}" text-anchor="end">{t}</text>')
        for c, p in enumerate(places):
            cx = x0 + name_w + cw * (c + 0.5)
            if p in where[t]:
                printed.append(f'<circle class="used used-{p}" cx="{f(cx)}" cy="{f(y)}" r="4.2"/>')
            else:
                printed.append(f'<circle class="d" cx="{f(cx)}" cy="{f(y)}" r="0.9" fill-opacity="0.35"/>')
    body, _ = numbered("".join(printed))
    write("skills", f"0 {R(1) - 44} 372 {R(6) - R(1) + 50}", ledger(0, 372, range(1, 7)) + body)


# ----------------------------------------------------------------------------------------------
# Education: a tree sketched on squared exercise paper; the branches draw, then the nodes.
def education():
    tree = motifs.tree((14, 18, 336, 252))
    # The sheet and its squares are the paper: they stay put. Branches then nodes print in.
    body, _ = numbered(tree)
    write("education", "-4 0 372 296", body)


if __name__ == "__main__":
    experience()
    projects()
    research()
    skills()
    education()
