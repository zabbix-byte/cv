"""Share images (1200x630), banner and GitHub headers, as HTML pages with one inline SVG.

python -X utf8 build_og.py            -> writes pages/*.html
Text baselines sit on the ledger rules. The highlighter is placed by a small script after
the fonts load, behind the one phrase wrapped in [brackets] in the copy.
"""
import re
from pathlib import Path

import motifs

from paths import BUILD, REPO

PAGES = BUILD / "pages"
# The site's tagline (cv/content.py TAGLINE), broken for the images.
TAGLINE = ("In love with where technology is going,", "and careful about how it gets there.")
FONTS = (REPO / "static/fonts").as_uri()

LIGHT = dict(paper="#F6F7F4", ink="#1C2541", ink2="#4A5578", rule="#D5DAE3", marker="#F5E663", on="#11172A",
             sheet="#FCFCFA")
DARK = dict(paper="#11172A", ink="#E9ECF2", ink2="#98A2B8", rule="#273150", marker="#E8D84A", on="#11172A",
            sheet="#171F37")

HEAD = """<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>{title}</title><style>
@font-face{{font-family:"STIX Two Text";src:url("{fonts}/stix-var-latin.woff2") format("woff2");font-weight:400 700;font-style:normal}}
@font-face{{font-family:"STIX Two Text";src:url("{fonts}/STIXTwoText-Italic.woff2") format("woff2");font-weight:400;font-style:italic}}
@font-face{{font-family:"Fragment Mono";src:url("{fonts}/FragmentMono-Regular-latin.woff2") format("woff2")}}
html,body{{margin:0;width:{w}px;height:{h}px;overflow:hidden;background:{paper}}}
svg{{display:block}}
text{{font-family:"STIX Two Text","Comic Sans MS";fill:{ink};font-kerning:normal;font-variant-numeric:lining-nums}}
.name{{font-size:{name_size}px;font-weight:500}}
.title{{font-weight:520;letter-spacing:-0.03em}}
.head{{font-weight:480;letter-spacing:-0.012em}}
.sup{{font-weight:400}}
.it{{font-style:italic;font-weight:400;fill:{ink2}}}
.ink2{{fill:{ink2}}}
.m,.url{{font-family:"Fragment Mono","Comic Sans MS";fill:{ink2};font-size:13px}}
.url{{font-size:{url_size}px}}
.m2{{fill:{ink2};fill-opacity:.55}}
.r{{stroke:{rule};stroke-width:1}}
.margin{{stroke:{ink2};stroke-opacity:.32;stroke-width:1}}
.ink-line{{stroke:{ink};stroke-width:1.2;stroke-opacity:.75}}
.d{{fill:{ink}}}
.on{{fill:{on}}}
.k{{fill:{marker}}}
.sheet{{fill:{sheet};stroke:{rule};stroke-width:1}}
.bar{{fill:{ink2};fill-opacity:.32}}
.node{{fill:{paper}}}
.clip-h{{font-style:italic;font-size:27px}}
.lbl{{font-size:15px;fill:{ink2}}}
.tool{{font-size:14.5px;fill:{ink}}}
.m3{{fill:{ink}}}
.paper-line{{stroke:{paper};stroke-width:2.5}}
</style></head><body>
"""

SCRIPT = """<script>
// The buyer's highlighter, same shape as marker.py: a felt-tip band with chisel-cut ends.
function rng(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function band(x0,x1,y0,y1,seed){
  const r=rng(seed),u=(a,b)=>a+(b-a)*r(),h=y1-y0,wob=.012,rag=.10,sl=.18,E=6,N=10,p=[];
  for(let i=0;i<=N;i++){p.push([x0+(x1-x0)*i/N+h*sl*.5,y0+h*wob*u(-1,1)])}
  for(let i=1;i<E;i++){const t=i/E;p.push([x1+h*sl*(.5-t)+h*rag*u(-.5,.35),y0+h*t])}
  for(let i=0;i<=N;i++){p.push([x1-(x1-x0)*i/N-h*sl*.5,y1+h*wob*u(-1,1)])}
  for(let i=1;i<E;i++){const t=i/E;p.push([x0-h*sl*(.5-t)+h*rag*u(-.35,.5),y1-h*t])}
  return 'M'+p.map(q=>q[0].toFixed(1)+' '+q[1].toFixed(1)).join(' L')+' Z'}
document.fonts.ready.then(()=>{
  const ns='http://www.w3.org/2000/svg',layer=document.getElementById('marks');
  document.querySelectorAll('tspan.hl').forEach((t,i)=>{
    const text=t.closest('text'),fs=parseFloat(getComputedStyle(text).fontSize);
    const n=t.getNumberOfChars(),x=t.getStartPositionOfChar(0).x,e=t.getEndPositionOfChar(n-1).x;
    const base=t.getStartPositionOfChar(0).y,pad=.2*fs;
    const p=document.createElementNS(ns,'path');
    p.setAttribute('d',band(x-pad,e+pad,base-.74*fs,base+.2*fs,7+i*13));
    p.setAttribute('class','k');
    p.setAttribute('transform',`rotate(-0.8 ${((x+e)/2).toFixed(1)} ${base})`);
    layer.appendChild(p);
  });
  document.body.dataset.ready='1';
});
</script></body></html>
"""


def esc(s):
    return s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace("'", "\u2019")


def line(text, x, y, cls, size, anchor="start"):
    """One line of copy; [phrase] gets the highlighter."""
    parts = re.split(r"(\[[^\]]+\])", text)
    spans = "".join(
        f'<tspan class="hl">{esc(p[1:-1])}</tspan>' if p.startswith("[") else esc(p) for p in parts if p
    )
    return f'<text class="{cls}" x="{x}" y="{y}" style="font-size:{size}px" text-anchor="{anchor}">{spans}</text>'


def ledger(w, h, pitch, start, x_from=0, x_to=None, skip=()):
    x_to = w if x_to is None else x_to
    out = []
    y = start
    while y < h:
        if y not in skip:
            out.append(f'<line class="r" x1="{x_from}" x2="{x_to}" y1="{y}" y2="{y}"/>')
        y += pitch
    return "".join(out)


def page(name, w, h, body, palette=LIGHT, name_size=30, url_size=19):
    html = HEAD.format(title=name, fonts=FONTS, w=w, h=h, name_size=name_size, url_size=url_size, **palette)
    html += f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">'
    html += f'<rect width="{w}" height="{h}" fill="{palette["paper"]}"/>'
    html += body
    html += "</svg>" + SCRIPT
    PAGES.mkdir(exist_ok=True)
    (PAGES / f"{name}.html").write_text(html, encoding="utf-8")


# ----------------------------------------------------------------------------------------------
# Open Graph: 1200 x 630. Rules every 46px from y=8; baselines land on them.
W, H, P, Y0 = 1200, 630, 46, 8
X = 84  # text column
R = lambda k: Y0 + P * k  # noqa: E731  rule k


def og(name, title_lines, sup_lines, motif_svg, title_size=128, rules_to=None, margin=True, extra=""):
    body = ledger(W, H, P, Y0, x_to=rules_to if rules_to else W, skip=(R(11),))
    if margin:
        body += f'<line class="margin" x1="52" x2="52" y1="0" y2="{H}"/><line class="margin" x1="56" x2="56" y1="0" y2="{H}"/>'
    body += extra
    body += '<g id="marks"></g>'
    body += line("Vasile Ovidiu Ichim", X, R(2), "name", 30) if title_lines[0] != "Vasile Ovidiu" else ""
    # title: one or two lines, last baseline on rule 6
    n = len(title_lines)
    for i, t in enumerate(title_lines):
        body += line(t, X - 4, R(6 - 2 * (n - 1 - i)), "title", title_size)
    # a sup line is its text, or (text, class, size) for a smaller or italic line
    for i, s in enumerate(sup_lines):
        text, cls, size = (s, "sup", 36) if isinstance(s, str) else s
        body += line(text, X, R(8 + i), cls, size)
    # the total line of the ledger, then the address
    body += f'<line class="ink-line" x1="{X}" x2="{W - 84}" y1="{R(11) - 2}" y2="{R(11) - 2}"/>'
    body += f'<line class="ink-line" x1="{X}" x2="{W - 84}" y1="{R(11) + 2}" y2="{R(11) + 2}"/>'
    body += line("ztrunk.space", X, R(12), "url", 19)
    body += motif_svg
    page(name, W, H, body)


def build_og():
    rules = [R(k) for k in range(1, 10)]
    og("home", ["Vasile Ovidiu", "Ichim"],
       ["Software engineer & [technical leader]", *[(t, "it", 31) for t in TAGLINE]],
       motifs.field((720, R(1), 396, R(9) - R(1)), cols=62, pitch=6.2, r=1.55), title_size=104)
    og("experience", ["Experience"],
       ["Founding engineer [turned CTO] at Valerdat,", "previously Inditex and IBM"],
       motifs.timeline(776, 340, [R(k) for k in range(2, 7)]))
    og("projects", ["Projects"],
       ["From ERP data to [purchase orders]"],
       motifs.order_lines(800, 316, rules))
    og("research", ["Research"],
       ["[Windows internals], a Rust service run by", "a neural network, open source"],
       motifs.hexdump(770, rules))
    og("skills", ["Skills"],
       ["Where I used [each tool]"],
       motifs.matrix(760, 356, rules))
    og("press", ["Press"],
       ["Written about in [VIA Empresa]"],
       motifs.clipping((790, R(1) - 8, 320, R(9) - R(1) - 10)))
    og("education", ["Education"],
       ["B.Sc. [Computer Science],", "The Open University (in progress)"],
       motifs.tree((776, R(1) + 2, 336, 252)))
    og("walkthrough", ["System walkthrough"],
       ["From ERP data to a purchase order, in [ten slides]"],
       motifs.slides((744, R(1) - 14, 372, 168)), title_size=84)


# ----------------------------------------------------------------------------------------------
# LinkedIn banner, 1584 x 396. The profile photo covers the lower left (about 450px wide, the
# lower two thirds), so that corner stays empty: rules only. Copy sits top right; the field runs
# along the bottom from the warehouses on the left to the highlighted forecast under the copy.
def banner():
    w, h, p = 1584, 396, 44
    rx = w - 96
    body = ledger(w, h, p, p)
    body += '<g id="marks"></g>'
    body += line("Software engineer & technical leader", rx, 2 * p, "title", 40, anchor="end")
    for i, t in enumerate(TAGLINE):
        body += line(t, rx, (3 + i) * p, "it", 30, anchor="end")
    body += line("ztrunk.space", rx, 5 * p, "url", 19, anchor="end")
    body += motifs.field((486, 5 * p + 18, rx - 486, 8 * p - 5 * p - 18), cols=150, pitch=5.2, r=1.45,
                         morph=(0.30, 0.58), with_band=True, fade_left=0.05)
    page("linkedin-banner", w, h, body.replace('class="title"', 'class="title head"'))


# GitHub profile header, 1280 x 320, light and dark.
def github(palette, name):
    w, h, p = 1280, 320, 44
    x = 72
    body = ledger(w, h, p, p)
    body += f'<line class="margin" x1="40" x2="40" y1="0" y2="{h}"/><line class="margin" x1="44" x2="44" y1="0" y2="{h}"/>'
    body += '<g id="marks"></g>'
    body += line("Vasile Ovidiu Ichim", x - 2, 2 * p, "title", 60)
    body += line("Software engineer & technical leader", x, 3 * p, "sup", 25)
    for i, t in enumerate(TAGLINE):
        body += line(t, x, (4 + i) * p, "it", 23)
    body += line("ztrunk.space", x, 6 * p, "url", 17)
    body += motifs.field((650, p - 6, 1208 - 650, 6 * p - p + 6), cols=96, pitch=5.4, r=1.45,
                         morph=(0.30, 0.6), with_band=True)
    page(name, w, h, body, palette=palette)


if __name__ == "__main__":
    build_og()
    banner()
    github(LIGHT, "github-header")
    github(DARK, "github-header-dark")
