"""Fonts for the PDF CV (services/pdf_service.py): STIX Two Text as static TrueType files.

    python -X utf8 docs/brand-src/build_pdf_fonts.py DIR

DIR holds the variable fonts from Google Fonts (github.com/google/fonts, ofl/stixtwotext):
STIXTwoText[wght].ttf, STIXTwoText-Italic[wght].ttf and OFL.txt. ReportLab needs one static
TrueType file per face, so this cuts the regular (400), semibold (600, for headings and bold) and
italic (400) instances out of them. It keeps the Latin the CV is written in (English, Spanish, and
Romanian with its ă, ș and ț) plus the typographer's marks, and drops hinting and layout features,
which a PDF doesn't use.

Writes services/fonts/STIXTwoText-{Regular,SemiBold,Italic}.ttf and the licence beside them.
Needs fonttools.
"""
import shutil
import sys
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

from paths import REPO

OUT = REPO / "services/fonts"
FACES = {
    "Regular": ("STIXTwoText[wght].ttf", 400),
    "SemiBold": ("STIXTwoText[wght].ttf", 600),
    "Italic": ("STIXTwoText-Italic[wght].ttf", 400),
}
UNICODES = [
    *range(0x20, 0x7F),  # Basic Latin
    *range(0xA0, 0x180),  # Latin-1 (Spanish) and Latin Extended-A (ă)
    *range(0x218, 0x21C),  # Ș ș Ț ț, with the comma below
    *range(0x2010, 0x2027),  # dashes, quotes, bullet, ellipsis
    *range(0x2030, 0x203B),
    0x20AC, 0x2122, *range(0x2190, 0x2194), 0x2212, 0x2248,  # € ™ arrows − ≈
]


def build(source, weight, style):
    font = instancer.instantiateVariableFont(TTFont(source), {"wght": weight})
    # One PostScript name per face, so the three never share a name inside the PDF.
    font["name"].setName(f"STIXTwoText-{style}", 6, 3, 1, 0x409)
    opts = subset.Options()
    opts.layout_features = []
    opts.hinting = False
    opts.notdef_outline = True
    sub = subset.Subsetter(opts)
    sub.populate(unicodes=UNICODES)
    sub.subset(font)
    return font


def main():
    if len(sys.argv) != 2:
        print(__doc__)
        return 2
    src = Path(sys.argv[1])
    OUT.mkdir(exist_ok=True)
    for style, (file, weight) in FACES.items():
        path = OUT / f"STIXTwoText-{style}.ttf"
        build(src / file, weight, style).save(path)
        print(path.relative_to(REPO).as_posix(), path.stat().st_size, "bytes")
    shutil.copyfile(src / "OFL.txt", OUT / "OFL.txt")
    return 0


if __name__ == "__main__":
    sys.exit(main())
