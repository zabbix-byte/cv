import json

from django.conf import settings

from cv import content

NAV = [
    ("experience", "Experience"),
    ("projects", "Projects"),
    ("research", "Research"),
    ("skills", "Skills"),
    ("education", "Education"),
]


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


def site(request):
    """CV content for every template, as `cv` (see cv/content.py), plus the site navigation."""
    return {
        "cv": content,
        "nav": NAV,
        "portrait": PORTRAIT,
        "stack_data": {"places": content.PLACES, "stack": content.STACK},
    }
