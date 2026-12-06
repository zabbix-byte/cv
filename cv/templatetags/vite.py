"""Load the Vite bundle (frontend/ -> static/dist/) from its manifest.

`{% vite_entry 'src/main.ts' %}` prints the entry's stylesheets, module preloads for its static
imports and the module script. Paths go through `static()`, so WhiteNoise's manifest hashing
applies in production.
"""
import json
from functools import lru_cache
from pathlib import Path

from django import template
from django.conf import settings
from django.templatetags.static import static
from django.utils.html import format_html, format_html_join
from django.utils.safestring import mark_safe

register = template.Library()

MANIFEST = Path(settings.BASE_DIR) / "static" / "dist" / ".vite" / "manifest.json"


def _read_manifest():
    if not MANIFEST.exists():
        return {}
    return json.loads(MANIFEST.read_text(encoding="utf-8"))


_cached_manifest = lru_cache(maxsize=1)(_read_manifest)


def _manifest():
    # Rebuilds land while runserver is up in development; re-read there.
    return _read_manifest() if settings.DEBUG else _cached_manifest()


def _walk(manifest, key, seen):
    """CSS files and static imports reachable from `key`, depth first."""
    if key in seen or key not in manifest:
        return [], []
    seen.add(key)
    chunk = manifest[key]
    css, imports = list(chunk.get("css", [])), []
    for child in chunk.get("imports", []):
        child_css, child_imports = _walk(manifest, child, seen)
        css += child_css
        imports += [manifest[child]["file"], *child_imports]
    return css, imports


def _url(file):
    return static(f"dist/{file}")


@register.simple_tag
def vite_entry(name):
    manifest = _manifest()
    if name not in manifest:
        if settings.DEBUG:
            return format_html("<!-- vite: '{}' not built; run `npm run build` in frontend/ -->", name)
        return ""
    css, imports = _walk(manifest, name, set())
    parts = [
        format_html_join("", '<link rel="stylesheet" href="{}">', ((_url(f),) for f in dict.fromkeys(css))),
        format_html_join("", '<link rel="modulepreload" href="{}">', ((_url(f),) for f in dict.fromkeys(imports))),
        format_html('<script type="module" src="{}"></script>', _url(manifest[name]["file"])),
    ]
    return mark_safe("".join(parts))
