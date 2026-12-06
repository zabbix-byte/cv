"""Render an HTML or SVG file to an exact-size PNG with headless Edge, then shrink it.

python -X utf8 render.py SRC OUT W H [--quantize N] [--min-window 400]
SVGs are wrapped in a tiny HTML page so they are drawn at exactly W x H.
"""
import argparse
import subprocess
import tempfile
from pathlib import Path

from PIL import Image

from paths import BUILD as HERE, EDGE


def render(src: Path, out: Path, w: int, h: int, quantize: int = 0, min_window: int = 400, scheme: str = "light"):
    src = src.resolve()
    page = src
    if src.suffix == ".svg":
        page = HERE / f"_wrap_{src.stem}_{w}.html"
        page.write_text(
            "<!DOCTYPE html><html><head><meta charset='utf-8'>"
            f"<meta name='color-scheme' content='{scheme}'>"
            "<style>html,body{margin:0;background:transparent}img{display:block}</style></head><body>"
            f"<img src='{src.as_uri()}' width='{w}' height='{h}'></body></html>",
            encoding="utf-8",
        )
    ww, wh = max(w, min_window), max(h, min_window)
    with tempfile.TemporaryDirectory() as tmp:
        shot = Path(tmp) / "shot.png"
        cmd = [
            EDGE, "--headless=new", "--disable-gpu", "--hide-scrollbars",
            "--force-device-scale-factor=1", "--disable-lcd-text", f"--window-size={ww},{wh}",
            "--virtual-time-budget=4000", "--default-background-color=00000000",
            f"--screenshot={shot}", page.as_uri(),
        ]
        if scheme == "dark":
            cmd.insert(1, "--force-dark-mode")
            cmd.insert(1, "--blink-settings=preferredColorScheme=0")
        subprocess.run(cmd, check=True, capture_output=True, timeout=120)
        img = Image.open(shot).convert("RGBA").crop((0, 0, w, h))
    if img.getextrema()[3][0] == 255:  # fully opaque: drop alpha
        img = img.convert("RGB")
    out.parent.mkdir(parents=True, exist_ok=True)
    if quantize:
        q = img.quantize(colors=quantize, method=Image.Quantize.MEDIANCUT if img.mode == "RGB" else Image.Quantize.FASTOCTREE,
                         dither=Image.Dither.NONE)
        q.save(out, optimize=True)
    else:
        img.save(out, optimize=True)
    return out


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("src")
    ap.add_argument("out")
    ap.add_argument("w", type=int)
    ap.add_argument("h", type=int)
    ap.add_argument("--quantize", type=int, default=0)
    ap.add_argument("--min-window", type=int, default=400)
    ap.add_argument("--scheme", default="light")
    a = ap.parse_args()
    o = render(Path(a.src), Path(a.out), a.w, a.h, a.quantize, a.min_window, a.scheme)
    im = Image.open(o)
    print(o, im.size, im.mode, o.stat().st_size, "bytes")
