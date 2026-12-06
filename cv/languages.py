"""The site in English, Spanish and Romanian, and who sees which.

English lives at the bare addresses (/experience/), Spanish under /es/ and Romanian under /ro/.

- An address with a language in it is always served as asked, so a shared link opens the way it
  was sent.
- A bare address sends the visitor to their language:
  - The one in the `lang` cookie, if any. The switcher in the header sets it
    (frontend/src/core/lang.ts).
  - Otherwise a guess, which is then kept in the cookie. Where they connect from comes first:
    Spain and Spanish-speaking America read Spanish; Romania and Moldova read Romanian. The
    browser's languages refine that: someone in Spain whose browser lists only English stays in
    English. Anyone else gets the first of the three their browser lists, and English after that.
- Crawlers and link previews are never sent anywhere. They read English, and every page lists its
  translations in its head (hreflang).
"""
import re
from functools import cache
from importlib import import_module

from django.conf import settings
from django.http import HttpResponseRedirect
from django.urls import reverse
from django.utils import translation
from django.utils.cache import patch_vary_headers

from cv import content
from services.geo import client_ip, lookup_ip

CODES = [code for code, _ in settings.LANGUAGES]
DEFAULT = settings.LANGUAGE_CODE


def _content(code):
    """The CV in one language: cv/content.py, or its translation cv/content_<code>.py."""
    if code == DEFAULT:
        return content
    try:
        return import_module(f"cv.content_{code}")
    except ModuleNotFoundError:
        return content


# The CV in each language, for the pages and the PDF.
CONTENT = {code: _content(code) for code in CODES}

# Countries whose visitors are sent to Spanish or Romanian by default.
COUNTRY_LANGUAGE = {
    **dict.fromkeys(
        ["ES", "AD", "MX", "AR", "CO", "CL", "PE", "VE", "EC", "GT", "CU", "BO", "DO", "HN", "PY",
         "SV", "NI", "CR", "PA", "UY", "PR", "GQ"],
        "es",
    ),
    **dict.fromkeys(["RO", "MD"], "ro"),
}

BOTS = re.compile(
    r"bot|crawl|spider|slurp|preview|facebookexternalhit|embedly|whatsapp|telegram|discord|slack|"
    r"lighthouse|headless|curl|wget|python-requests|httpx",
    re.I,
)


@cache
def page_names():
    """The views that exist in every language (cv/urls.py, `pages`)."""
    from cv.urls import pages

    return {p.name for p in pages}


def country_of(request):
    """Two-letter country of the visitor: Cloudflare's header when it sends one, else a lookup."""
    code = (request.META.get("HTTP_CF_IPCOUNTRY") or "").upper()
    if len(code) == 2 and code not in ("XX", "T1"):
        return code
    return (lookup_ip(client_ip(request)).get("country_code") or "").upper()


def browser_languages(header):
    """Primary language tags from an Accept-Language header, most wanted first."""
    ranked = []
    for part in (header or "").split(","):
        tag, _, params = part.strip().partition(";")
        quality = 1.0
        params = params.strip()
        if params.startswith("q="):
            try:
                quality = float(params[2:])
            except ValueError:
                quality = 0.0
        primary = tag.strip().lower().split("-")[0]
        if primary and primary != "*" and quality > 0:
            ranked.append((quality, primary))
    ranked.sort(key=lambda pair: -pair[0])  # stable: equal weights keep the browser's order
    return [primary for _, primary in ranked]


def guess(request):
    """The language a first-time visitor most likely reads (see the module docstring)."""
    browser = [code for code in browser_languages(request.META.get("HTTP_ACCEPT_LANGUAGE")) if code in CODES]
    local = COUNTRY_LANGUAGE.get(country_of(request))
    if local and (not browser or local in browser):
        return local
    if browser:
        return browser[0]
    return local or DEFAULT


def path_in(language, match):
    """The address of a resolved page in another language."""
    with translation.override(language):
        return reverse(match.view_name, args=match.args, kwargs=match.kwargs)


class LanguageMiddleware:
    """Sends a bare (English) address to the visitor's language. After LocaleMiddleware."""

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        response = self.get_response(request)
        if getattr(request, "_language_negotiated", False):
            # A bare address answers differently with and without the cookie.
            patch_vary_headers(response, ("Cookie", "Accept-Language"))
        remember = getattr(request, "_language_guessed", None)
        if remember:
            response.set_cookie(
                settings.LANGUAGE_COOKIE_NAME,
                remember,
                max_age=settings.LANGUAGE_COOKIE_AGE,
                samesite=settings.LANGUAGE_COOKIE_SAMESITE,
                secure=request.is_secure(),
            )
        return response

    def process_view(self, request, view_func, view_args, view_kwargs):
        match = request.resolver_match
        if request.method not in ("GET", "HEAD") or match is None or match.url_name not in page_names():
            return None
        if translation.get_language_from_path(request.path_info):
            return None
        request._language_negotiated = True
        language = request.COOKIES.get(settings.LANGUAGE_COOKIE_NAME)
        if language not in CODES:
            if BOTS.search(request.META.get("HTTP_USER_AGENT", "")):
                return None
            language = guess(request)
            request._language_guessed = language
        if language == DEFAULT:
            return None
        target = path_in(language, match)
        query = request.META.get("QUERY_STRING")
        return HttpResponseRedirect(f"{target}?{query}" if query else target)
