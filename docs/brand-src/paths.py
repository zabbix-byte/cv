"""Where things are. Sources live in docs/brand-src; outputs go to static/img; scratch pages to the temp dir."""
import os
import tempfile
from pathlib import Path

REPO = Path(__file__).resolve().parents[2]
BUILD = Path(tempfile.gettempdir()) / "ztrunk-brand-build"
BUILD.mkdir(exist_ok=True)
BRAND = REPO / "static/img/brand"
OG = REPO / "static/img/og"
EDGE = os.environ.get("EDGE", r"C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe")
