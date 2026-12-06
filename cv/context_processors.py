import json
from importlib import import_module

from django.conf import settings
from django.utils import translation

from cv import content
from cv.languages import CODES, DEFAULT, page_names, path_in
from cv.ui import NAMES, UI

SITE = "https://ztrunk.space"
NAV = ["experience", "projects", "research", "skills", "education"]


def _content(code):
    """The CV in one language: cv/content.py, or its translation cv/content_<code>.py."""
    if code == DEFAULT:
        return content
    try:
        return import_module(f"cv.content_{code}")
    except ModuleNotFoundError:
        return content


CONTENT = {code: _content(code) for code in CODES}


def _portrait():
    """The halftone portrait, if docs/brand-src/build_portrait.py has made one (see its docstring)."""
    meta = settings.BASE_DIR / "static/img/portrait/portrait.json"
    if not meta.exists():
        return None
    data = json.loads(meta.read_text(encoding="utf-8"))
    return {
        "halftone": "img/portrait/halftone.png",
        "halftone_dark": "img/portrait/halftone-dark.png",
        "tones": "img/portrait/tones.png",
        "ratio": f"{data['width']} / {data['height']}",
    }


PORTRAIT = _portrait()


def _alternates(request, lang):
    """This page in every language, for the switcher and hreflang. Empty for one-language pages."""
    match = getattr(request, "resolver_match", None)
    if match is None or match.url_name not in page_names():
        return []
    return [
        {
            "code": code,
            "name": NAMES[code][0],
            "short": NAMES[code][1],
            "path": path_in(code, match),
            "current": code == lang,
        }
        for code in CODES
    ]


def site(request):
    """CV content for every template, as `cv` (cv/content.py or its translation), the interface
    words as `ui` (cv/ui.py), the navigation, and this page's other languages."""
    lang = translation.get_language() or DEFAULT
    if lang not in CONTENT:
        lang = DEFAULT
    cv = CONTENT[lang]
    ui = UI[lang]
    alternates = _alternates(request, lang)
    return {
        "cv": cv,
        "ui": ui,
        "lang": lang,
        "nav": [(name, ui["nav"][name]) for name in NAV],
        "alternates": alternates,
        "other_locales": [UI[a["code"]]["og_locale"] for a in alternates if not a["current"]],
        "site_url": SITE,
        "portrait": PORTRAIT,
        "stack_data": {"places": cv.PLACES, "stack": cv.STACK},
    }
