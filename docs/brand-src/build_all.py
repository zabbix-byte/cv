"""Regenerate every brand image from source.

    python -X utf8 docs/brand-src/build_all.py

Needs fonttools + brotli + Pillow, and Microsoft Edge (set EDGE to another Chromium if needed).
Writes static/img/brand/* and static/img/og/*. Fonts come from static/fonts.
"""
from concurrent.futures import ThreadPoolExecutor

import build_mark
import build_og
from paths import BRAND, BUILD, OG
from render import render

OG_PAGES = ["home", "experience", "projects", "research", "skills", "press", "education", "walkthrough"]


def main():
    build_mark.final()
    build_og.build_og()
    build_og.banner()
    build_og.github(build_og.LIGHT, "github-header")
    build_og.github(build_og.DARK, "github-header-dark")
    pages = BUILD / "pages"
    jobs = [
        (BRAND / "favicon.svg", BRAND / "favicon-32.png", 32, 32),
        (BRAND / "monogram.svg", BRAND / "apple-touch-icon.png", 180, 180),
        (BRAND / "monogram.svg", BRAND / "icon-512.png", 512, 512),
        (pages / "linkedin-banner.html", BRAND / "linkedin-banner.png", 1584, 396),
        (pages / "github-header.html", BRAND / "github-header.png", 1280, 320),
        (pages / "github-header-dark.html", BRAND / "github-header-dark.png", 1280, 320),
    ] + [(pages / f"{n}.html", OG / f"{n}.png", 1200, 630) for n in OG_PAGES]
    with ThreadPoolExecutor(max_workers=4) as pool:
        for out in pool.map(lambda j: render(*j), jobs):
            print(out.relative_to(BRAND.parents[2]), out.stat().st_size, "bytes")


if __name__ == "__main__":
    main()
