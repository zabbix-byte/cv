"""The GitHub README card (/github.svg) and the lab's card for any user (/lab/github.svg).

A ruled sheet in the site's paper and ink, the text sitting on the rules, and the buyer's
highlighter behind the phrases that matter: the tagline in yellow, then each employer in its own
pen (IBM yellow, Inditex pink, Valerdat green), as on the home page. The copy comes from
cv/content.py, so the card says what the site and the PDF say.

GitHub shows the card as an image, and an SVG shown as an image can't load anything, so the fonts
travel inside it (services/card_fonts.json, from docs/brand-src/build_card_fonts.py). They have no
kerning or ligatures, so a line is exactly as wide as the sum of its advances: that is how lines
wrap and where the highlighter goes, without a browser to measure them.
"""

import json
import random
from functools import lru_cache
from pathlib import Path
from xml.sax.saxutils import escape

from cv import content

THEMES = {
    "light": {
        "paper": "#F6F7F4",
        "ink": "#1C2541",
        "ink2": "#4A5578",
        "rule": "#D5DAE3",
        "margin": "#C9CFDA",
        "on": "#1C2541",
        "pens": {"yellow": "#F5E663", "pink": "#F7B5D2", "green": "#BDEBA5", "blue": "#AEDCF3"},
    },
    "dark": {
        "paper": "#11172A",
        "ink": "#E9ECF2",
        "ink2": "#98A2B8",
        "rule": "#273150",
        "margin": "#323D60",
        "on": "#11172A",
        "pens": {"yellow": "#E8D84A", "pink": "#E29BBD", "green": "#A3D48B", "blue": "#8FC6E4"},
    },
}
COMPANY_PEN = {"ibm": "yellow", "inditex": "pink", "valerdat": "green", "dataxip": "blue"}
# The home chapter's pens, one per piece of work, oldest first (IBM, Inditex, the rebuild, Maat).
WORK_PENS = ["yellow", "pink", "green", "blue"]

WIDTH = 880
P = 32  # rule pitch: every line of text sits on a rule
X = 76  # text starts right of the double margin line
RIGHT = WIDTH - 56
YEARS_CODING = 13

FAMILY = {
    "serif": "'Card Serif', Georgia, serif",
    "italic": "'Card Italic', Georgia, serif",
    "medium": "'Card Medium', Georgia, serif",
    "mono": "'Card Mono', ui-monospace, Menlo, Consolas, monospace",
}


@lru_cache(maxsize=1)
def _fonts():
    return json.loads((Path(__file__).with_name("card_fonts.json")).read_text(encoding="utf-8"))


def _width(text, face, size):
    adv = _fonts()[face]["adv"]
    fallback = adv.get("n", 0.5)
    return sum(adv.get(ch, fallback) for ch in text) * size


def _smart(text):
    return (text or "").replace("'", "’")


def _fmt(v):
    return f"{v:.1f}".rstrip("0").rstrip(".")


def _band(x0, x1, y0, y1, seed=7, wobble=0.012, ragged=0.22, end_pts=6, edge_pts=10, slant=0.18):
    """The felt-tip stroke with chisel-cut ends: the same shape as docs/brand-src/marker.py."""
    rnd = random.Random(seed)
    h = y1 - y0
    pts = []
    for i in range(edge_pts + 1):
        t = i / edge_pts
        pts.append((x0 + (x1 - x0) * t + h * slant * 0.5, y0 + h * wobble * rnd.uniform(-1, 1)))
    for i in range(1, end_pts):
        t = i / end_pts
        pts.append((x1 + h * slant * (0.5 - t) + h * ragged * rnd.uniform(-0.5, 0.35), y0 + h * t))
    for i in range(edge_pts + 1):
        t = i / edge_pts
        pts.append((x1 - (x1 - x0) * t - h * slant * 0.5, y1 + h * wobble * rnd.uniform(-1, 1)))
    for i in range(1, end_pts):
        t = i / end_pts
        pts.append((x0 - h * slant * (0.5 - t) + h * ragged * rnd.uniform(-0.35, 0.5), y1 - h * t))
    return "M" + " L".join(f"{_fmt(x)} {_fmt(y)}" for x, y in pts) + " Z"


class Sheet:
    """Collects the card's layers: highlighter strokes go under the text."""

    def __init__(self, theme):
        self.t = theme
        self.marks = []
        self.text = []
        self.delay = 350  # ms; each stroke is drawn a little after the one before

    def line(self, x, y, text, face="serif", size=16, fill=None, anchor="start", on_mark=False):
        """One line of text. on_mark: it sits on the stroke drawn last, so it takes the dark ink
        as that stroke arrives."""
        extra = f' text-anchor="{anchor}"' if anchor != "start" else ""
        if on_mark:
            extra += f' class="on" style="--d:{self.delay - 260}ms"'
        self.text.append(
            f'<text x="{_fmt(x)}" y="{_fmt(y)}" font-family="{FAMILY[face]}" font-size="{size}" '
            f'fill="{fill or self.t["ink"]}"{extra}>{escape(text)}</text>'
        )

    def stroke(self, x0, x1, baseline, size, pen, seed):
        """A highlighter stroke behind text set at `size` on `baseline`, drawn in after a pause."""
        d = _band(x0, x1, baseline - 0.8 * size, baseline + 0.26 * size, seed=seed)
        self.marks.append(f'<path class="k" style="--d:{self.delay}ms" fill="{self.t["pens"][pen]}" d="{d}"/>')
        self.delay += 260

    def marked(self, x, y, text, spans, face="serif", size=16, fill=None):
        """One line of text with some character ranges behind a pen: spans are (start, end, pen)."""
        parts, at = [], 0
        for start, end, pen in sorted(spans):
            parts.append(escape(text[at:start]))
            x0 = x + _width(text[:start], face, size) - 0.2 * size
            x1 = x + _width(text[:end], face, size) + 0.2 * size
            self.stroke(x0, x1, y, size, pen, seed=len(self.marks) * 7 + 3)
            # The ink on the stroke turns dark once the stroke reaches it (it matters in dark mode).
            parts.append(f'<tspan class="on" style="--d:{self.delay - 260}ms">{escape(text[start:end])}</tspan>')
            at = end
        parts.append(escape(text[at:]))
        self.text.append(
            f'<text x="{_fmt(x)}" y="{_fmt(y)}" font-family="{FAMILY[face]}" font-size="{size}" '
            f'fill="{fill or self.t["ink"]}" xml:space="preserve">{"".join(parts)}</text>'
        )


def _find_marks(text, marks):
    """Character ranges of each (phrase, pen) in text; punctuation right after a phrase goes in."""
    spans = []
    for phrase, pen in marks:
        at = text.find(phrase)
        if at < 0:
            continue
        end = at + len(phrase)
        if text[end:end + 1] in (",", ".", ";", ":"):
            end += 1
        spans.append((at, end, pen))
    return spans


def _wrap(text, face, size, width):
    """Line breaks by measured width, as (start, end) ranges into text."""
    lines, start, brk = [], 0, -1  # brk: the last space the current line could break at
    for i, ch in enumerate(text + " "):
        if ch != " ":
            continue
        if brk >= start and _width(text[start:i], face, size) > width:
            lines.append((start, brk))
            start = brk + 1
        brk = i
    lines.append((start, len(text)))
    return lines


def _paragraph(sheet, y, text, marks=(), face="serif", size=16, fill=None):
    """Sets a paragraph on consecutive rules from y; returns the rule after its last line."""
    spans = _find_marks(text, marks)
    for start, end in _wrap(text, face, size, RIGHT - X):
        line = text[start:end]
        local = [(max(s, start) - start, min(e, end) - start, pen) for s, e, pen in spans if s < end and e > start]
        local = [(s, e, pen) for s, e, pen in local if line[s:e].strip()]
        sheet.marked(X, y, line, local, face, size, fill)
        y += P
    return y


def _fmt_n(value):
    try:
        number = int(value)
    except (TypeError, ValueError):
        return None
    if number <= 0:
        return None
    if number >= 10000:
        return f"{number / 1000:.0f}k"
    if number >= 1000:
        return f"{number / 1000:.1f}".rstrip("0").rstrip(".") + "k"
    return str(number)


def _figures(sheet, y, figures):
    """Up to four totals in a row: the number on one rule, what it counts on the next."""
    figures = [(value, label) for value, label in figures if value][:4]
    if not figures:
        return y
    for i, (value, label) in enumerate(figures):
        x = X + i * 190
        sheet.line(x, y - 2, value, "medium", 28)
        sheet.line(x, y + P - 2, label, "serif", 13, sheet.t["ink2"])
    return y + 3 * P


def render_github_card(theme="light", metrics=None):
    """The README card for zabbix-byte: who I am, what I've done, and totals GitHub hides."""
    sheet = Sheet(THEMES.get(theme, THEMES["light"]))
    t = sheet.t
    metrics = metrics or {}
    y = 2 * P
    sheet.line(X, y - 2, "ztrunk.space", "mono", 13, t["ink2"])
    sheet.line(RIGHT, y - 2, content.LOCATION, "mono", 13, t["ink2"], anchor="end")
    y += 2 * P
    sheet.line(X, y - 3, content.NAME, "medium", 40)
    y += P
    sheet.line(X, y - 2, _smart(content.HEADLINE), "serif", 18)
    y += P
    tagline = _smart(content.TAGLINE)
    sheet.marked(X, y - 2, tagline, _find_marks(tagline, [(content.TAGLINE_MARK, "yellow")]), "italic", 18, t["ink2"])
    y += 2 * P

    years = metrics.get("years_coding") or YEARS_CODING
    github_year = metrics.get("github_year")
    y = _figures(sheet, y, [
        (_fmt_n(metrics.get("stars")), "stars on my public work"),
        (_fmt_n(metrics.get("forks")), "forks of my repos"),
        (str(years), "years writing code"),
        (str(github_year) if github_year else None, "on GitHub since"),
    ])

    profile_marks = [(_smart(phrase), COMPANY_PEN[company]) for phrase, company in content.PROFILE_MARKS]
    for paragraph in content.PROFILE:
        y = _paragraph(sheet, y - 2, _smart(paragraph), profile_marks) + 2 + P

    sheet.line(X, y - 2, "Work I’m proud of", "medium", 16)
    y += P
    for i, item in enumerate(content.ACHIEVEMENTS):
        base = y - 2
        pen = WORK_PENS[i % len(WORK_PENS)]
        sheet.stroke(X - 2, X + 20, base, 16, pen, seed=40 + i)
        sheet.line(X + 9, base, str(i + 1), "medium", 15, anchor="middle", on_mark=True)
        title = _smart(item["title"])
        sheet.line(X + 36, base, title, "serif", 16)
        sheet.line(X + 36 + _width(title, "serif", 16) + 14, base, item["where"], "serif", 14, t["ink2"])
        y += P

    langs = [name for name in (metrics.get("langs") or []) if name][:4]
    if langs:
        y += P
        sheet.line(X, y - 2, "Public work in " + ", ".join(langs), "serif", 14, t["ink2"])
    y += 2 * P
    sheet.line(X, y - 2, content.EMAIL, "mono", 13, t["ink2"])
    sheet.line(RIGHT, y - 2, content.LINKEDIN.replace("https://www.", "").rstrip("/"), "mono", 13, t["ink2"], anchor="end")
    return _assemble(sheet, y + P, f"{content.NAME}, {content.HEADLINE}")


def render_user_github_card(theme="light", metrics=None):
    """The lab's card for any GitHub user: the same sheet, their name, bio and totals."""
    sheet = Sheet(THEMES.get(theme, THEMES["light"]))
    t = sheet.t
    metrics = metrics or {}
    login = metrics.get("login") or "github"
    name = metrics.get("name") or login
    bio = (metrics.get("bio") or "").strip()
    role = ", ".join(bit for bit in ((metrics.get("company") or "").lstrip("@"), metrics.get("location") or "") if bit)
    y = 2 * P
    sheet.line(X, y - 2, f"github.com/{login}", "mono", 13, t["ink2"])
    y += 2 * P
    sheet.line(X, y - 3, name, "medium", 40)
    y += P
    if role:
        sheet.line(X, y - 2, role, "serif", 18)
        y += P
    y += P
    years_on = metrics.get("years_on_github")
    github_year = metrics.get("github_year")
    y = _figures(sheet, y, [
        (_fmt_n(metrics.get("stars")), "stars across public work"),
        (_fmt_n(metrics.get("forks")), "forks of their repos"),
        (str(years_on) if years_on else None, "years on GitHub"),
        (str(github_year) if github_year else None, "on GitHub since"),
    ])
    if bio:
        y = _paragraph(sheet, y - 2, bio) + 2 + P
    langs = [item for item in (metrics.get("langs") or []) if item][:4]
    if langs:
        sheet.line(X, y - 2, "Public work in " + ", ".join(langs), "serif", 14, t["ink2"])
        y += 2 * P
    sheet.line(X, y - 2, "ztrunk.space/lab", "mono", 13, t["ink2"])
    return _assemble(sheet, y + P, f"{name} on GitHub")


def render_error_card(theme="light", message="GitHub user not found"):
    sheet = Sheet(THEMES.get(theme, THEMES["light"]))
    sheet.line(X, 2 * P - 2, "ztrunk.space/lab", "mono", 13, sheet.t["ink2"])
    sheet.line(X, 4 * P - 2, message, "medium", 24)
    sheet.line(X, 5 * P - 2, "Check the username and try again.", "serif", 16, sheet.t["ink2"])
    return _assemble(sheet, 7 * P, message)


def _assemble(sheet, height, aria):
    t = sheet.t
    height = int(height)
    fonts = _fonts()
    faces = "".join(
        f"@font-face{{font-family:'Card {label}';src:url(data:font/woff2;base64,{fonts[key]['woff2']}) format('woff2')}}"
        for key, label in (("serif", "Serif"), ("italic", "Italic"), ("medium", "Medium"), ("mono", "Mono"))
    )
    style = (
        "<style>"
        + faces
        + "text{font-kerning:none;font-variant-ligatures:none;font-variant-numeric:lining-nums tabular-nums}"
        ".k{transform-box:fill-box;transform-origin:0 50%;animation:draw 700ms cubic-bezier(.22,1,.36,1) both;"
        "animation-delay:var(--d)}"
        f".on{{fill:{t['on']};animation:ink 240ms linear both;animation-delay:calc(var(--d) + 320ms)}}"
        "@keyframes draw{from{transform:scaleX(0)}}"
        f"@keyframes ink{{from{{fill:{t['ink']}}}}}"
        "@media (prefers-reduced-motion:reduce){.k,.on{animation:none}}"
        "</style>"
    )
    rules = "".join(
        f'<line x1="0" x2="{WIDTH}" y1="{y}" y2="{y}"/>' for y in range(P, height, P)
    )
    margin = f'<line x1="44" x2="44" y1="0" y2="{height}"/><line x1="48" x2="48" y1="0" y2="{height}"/>'
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{WIDTH}" height="{height}" '
        f'viewBox="0 0 {WIDTH} {height}" role="img" aria-label="{escape(aria)}">'
        + style
        + f'<rect x="0.5" y="0.5" width="{WIDTH - 1}" height="{height - 1}" rx="4" fill="{t["paper"]}" stroke="{t["rule"]}"/>'
        + f'<g stroke="{t["rule"]}" stroke-width="1">{rules}</g>'
        + f'<g stroke="{t["margin"]}" stroke-width="1">{margin}</g>'
        + "".join(sheet.marks)
        + "".join(sheet.text)
        + "</svg>"
    )
