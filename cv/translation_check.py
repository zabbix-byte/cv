"""Checks that a translation of the site matches the English one in everything but the words.

    python -X utf8 cv/translation_check.py es            # content and templates
    python -X utf8 cv/translation_check.py ro templates  # one part only

- Content (cv/content_<lang>.py, a translated copy of cv/content.py):
  - same names and the same shape: dict keys, list and tuple lengths;
  - addresses, ids, sizes, places and numbers untouched;
  - each highlighter phrase still inside the text it marks;
  - the tools in each role are named as in the stack matrix.
- Templates (templates/i18n/<lang>/, translated copies of the English pages):
  - every expected file is there;
  - same markup and template tags, in the same order. Only the words change: text, and the
    attributes people read (alt, aria-label, title...).
- Both:
  - no em dashes, and none of the words in cv/wordlist.local.json when that file is there;
  - no English left over;
  - Romanian with its own letters (ș and ț with a comma below).

cv/tests.py runs the same checks for every language.
"""
import json
import re
import sys
from html.parser import HTMLParser
from importlib import import_module
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TEMPLATES = ROOT / "templates"

# Pages with words in their markup, and the page-head drawings (their labels).
EXPECTED_TEMPLATES = [
    "pages/home.html",
    "pages/experience.html",
    "pages/projects.html",
    "pages/walkthrough.html",
    "pages/research.html",
    "pages/skills.html",
    "pages/education.html",
    "pages/press.html",
    "partials/heads/experience.svg",
    "partials/heads/projects.svg",
    "partials/heads/research.svg",
    "partials/heads/skills.svg",
    "partials/heads/education.svg",
]

# Attributes whose values are words for people, so they are translated.
TEXT_ATTRS = {
    "alt", "aria-label", "aria-roledescription", "title", "content", "placeholder",
    "data-default", "data-detail", "data-labels", "data-texts",
}
# Keys in cv/content.py whose values are never translated.
FIXED_KEYS = {"id", "url", "size", "src", "width", "height", "count", "org"}

EM_DASH = "—"
# Words the copy must never use, as regular expressions per language ("all" applies to every
# one). The list is kept on the author's machine, out of the repository; without it this check
# is skipped.
WORDLIST = ROOT / "cv" / "wordlist.local.json"
FORBIDDEN = json.loads(WORDLIST.read_text(encoding="utf-8")) if WORDLIST.exists() else {}
# Romanian is written with a comma below s and t, not a cedilla.
CEDILLA = re.compile("[ŞşŢţ]")


# ---- Content ----------------------------------------------------------------------------------

def _names(module):
    return {n for n in dir(module) if n.isupper() and not n.startswith("_")}


def _shape(en, xx, where, problems, key=None):
    if en is None or isinstance(en, (int, float, bool)):
        if en != xx:
            problems.append(f"{where}: must stay {en!r}, is {xx!r}")
        return
    if isinstance(en, str):
        if not isinstance(xx, str):
            problems.append(f"{where}: must be text, is {type(xx).__name__}")
        elif key in FIXED_KEYS or en.startswith(("http", "img/")) or "@" in en:
            if en != xx:
                problems.append(f"{where}: must stay {en!r}, is {xx!r}")
        return
    if type(en) is not type(xx):
        problems.append(f"{where}: must be a {type(en).__name__}, is a {type(xx).__name__}")
        return
    if isinstance(en, dict):
        if set(en) != set(xx):
            problems.append(f"{where}: keys {sorted(set(en) ^ set(xx))} differ")
            return
        for k in en:
            _shape(en[k], xx[k], f"{where}[{k!r}]", problems, k)
        return
    if len(en) != len(xx):
        problems.append(f"{where}: {len(en)} items in English, {len(xx)} here")
        return
    for i, (a, b) in enumerate(zip(en, xx)):
        _shape(a, b, f"{where}[{i}]", problems)


def _strings(value):
    if isinstance(value, str):
        yield value
    elif isinstance(value, dict):
        for v in value.values():
            yield from _strings(v)
    elif isinstance(value, (list, tuple)):
        for v in value:
            yield from _strings(v)


def _marks(c, lang, problems):
    def need(phrase, texts, where):
        if not any(phrase in t for t in texts):
            problems.append(f"{lang} {where}: highlighter phrase {phrase!r} is not in its text")

    need(c.TAGLINE_MARK, [c.TAGLINE], "TAGLINE_MARK")
    need(c.STORY_MARK, c.STORY, "STORY_MARK")
    for phrase, _company in c.PROFILE_MARKS:
        need(phrase, c.PROFILE, "PROFILE_MARKS")
    need(c.VALERDAT["mark"], c.VALERDAT["overview"], "VALERDAT mark")
    for stage in c.VALERDAT["stages"]:
        need(stage["mark"], stage["bullets"], f"VALERDAT stage {stage['id']} mark")
    for role in c.ROLES:
        need(role["mark"], role["bullets"], f"role {role['id']} mark")


def _places_and_tools(en, c, lang, problems):
    if [p for p, _ in en.PLACES] != [p for p, _ in c.PLACES]:
        problems.append(f"{lang} PLACES: the ids must stay {[p for p, _ in en.PLACES]}")
    for (_, en_items), (_, items) in zip(en.STACK, c.STACK):
        for (_, en_where), (_, where) in zip(en_items, items):
            if en_where != where:
                problems.append(f"{lang} STACK: where a tool was used must not change ({en_where} -> {where})")
    # A badge in a role finds its row in the matrix by name: same name in both places.
    tool_names = {e: x for (_, ei), (_, xi) in zip(en.STACK, c.STACK) for (e, _), (x, _) in zip(ei, xi)}
    roles = [*zip(en.VALERDAT["stages"], c.VALERDAT["stages"]), *zip(en.ROLES, c.ROLES)]
    for en_role, role in roles:
        for en_tool, tool in zip(en_role["stack"], role["stack"]):
            want = tool_names.get(en_tool, en_tool)
            if tool != want:
                problems.append(f"{lang} {role['id']} stack: {tool!r} must be {want!r}, as in STACK")


def content_problems(lang):
    sys.path.insert(0, str(ROOT))
    en = import_module("cv.content")
    try:
        c = import_module(f"cv.content_{lang}")
    except ModuleNotFoundError:
        return [f"cv/content_{lang}.py is missing"]
    problems = []
    missing, extra = _names(en) - _names(c), _names(c) - _names(en)
    if missing:
        problems.append(f"{lang} content: missing {sorted(missing)}")
    if extra:
        problems.append(f"{lang} content: not in English {sorted(extra)}")
    for name in sorted(_names(en) & _names(c)):
        _shape(getattr(en, name), getattr(c, name), f"{lang} {name}", problems)
    if problems:
        return problems
    _marks(c, lang, problems)
    _places_and_tools(en, c, lang, problems)
    english = {s for n in _names(en) for s in _strings(getattr(en, n))}
    for name in sorted(_names(c)):
        for s in _strings(getattr(c, name)):
            problems += [f"{lang} {name}: {p}" for p in text_problems(s, lang)]
            if s in english and _is_prose(s):
                problems.append(f"{lang} {name}: still in English: {s[:70]!r}")
    return problems


# ---- Templates --------------------------------------------------------------------------------

TOKEN = re.compile(r"\{%.*?%\}|\{\{.*?\}\}", re.S)
COMMENT = re.compile(r"\{#.*?#\}|\{%\s*comment\s*%\}.*?\{%\s*endcomment\s*%\}", re.S)


class _Skeleton(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.tags, self.text = [], []

    def handle_starttag(self, tag, attrs):
        kept = tuple(sorted((k, "*" if k in TEXT_ATTRS else v) for k, v in attrs))
        self.tags.append(("<", tag, kept))
        self.text += [v for k, v in attrs if k in TEXT_ATTRS and v]

    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag, attrs)

    def handle_endtag(self, tag):
        self.tags.append(("/", tag))

    def handle_data(self, data):
        if data.strip():
            self.text.append(data)


def skeleton(source):
    """Template tags, and the markup with its words taken out, in document order."""
    source = COMMENT.sub("", source)
    tokens = [re.sub(r"\s+", " ", t) for t in TOKEN.findall(source)]
    parser = _Skeleton()
    parser.feed(TOKEN.sub("\x00", source))
    parser.close()
    return tokens, parser.tags, [re.sub(r"\s+", " ", t.replace("\x00", " ")).strip() for t in parser.text]


def _first_difference(a, b):
    for i, (x, y) in enumerate(zip(a, b)):
        if x != y:
            return i, x, y
    return min(len(a), len(b)), (a[len(b)] if len(a) > len(b) else None), (b[len(a)] if len(b) > len(a) else None)


def template_problems(lang):
    problems = []
    base = TEMPLATES / "i18n" / lang
    for name in EXPECTED_TEMPLATES:
        if not (base / name).exists():
            problems.append(f"templates/i18n/{lang}/{name} is missing")
    if not base.exists():
        return problems
    for path in sorted(p for p in base.rglob("*") if p.is_file()):
        name = path.relative_to(base).as_posix()
        source = TEMPLATES / name
        if not source.exists():
            problems.append(f"templates/i18n/{lang}/{name}: no English templates/{name}")
            continue
        en_tokens, en_tags, en_text = skeleton(source.read_text(encoding="utf-8"))
        tokens, tags, text = skeleton(path.read_text(encoding="utf-8"))
        where = f"templates/i18n/{lang}/{name}"
        if tokens != en_tokens:
            i, want, got = _first_difference(en_tokens, tokens)
            problems.append(f"{where}: template tag #{i + 1} is {got!r}, English has {want!r}")
        if tags != en_tags:
            i, want, got = _first_difference(en_tags, tags)
            problems.append(f"{where}: markup differs at tag #{i + 1}: {got!r}, English has {want!r}")
        english = set(en_text)
        for chunk in text:
            problems += [f"{where}: {p}" for p in text_problems(chunk, lang)]
            if chunk in english and _is_prose(chunk):
                problems.append(f"{where}: still in English: {chunk[:70]!r}")
    return problems


# ---- Words ------------------------------------------------------------------------------------

def _is_prose(text):
    """Running words (not names, numbers or an address), which a translation must change."""
    if not re.search(r"\s", text.strip()):
        return False  # one token: an address, a file name, an identifier
    words = re.findall(r"(?<![\w-])[a-z]{3,}(?![\w-])", text)  # not class-names-like-these
    return len(words) >= 3 and not text.startswith("http")


def text_problems(text, lang):
    problems = []
    if EM_DASH in text:
        problems.append(f"em dash in {text[:60]!r}")
    for pattern in FORBIDDEN.get("all", []) + FORBIDDEN.get(lang, []):
        if re.search(pattern, text, re.I):
            problems.append(f"{pattern!r} in {text[:60]!r}")
    if lang == "ro" and CEDILLA.search(text):
        problems.append(f"cedilla (ş ţ) instead of comma below (ș ț) in {text[:60]!r}")
    return problems


def main(argv):
    if not argv:
        print(__doc__)
        return 2
    lang, parts = argv[0], argv[1:] or ["content", "templates"]
    if not FORBIDDEN:
        print(f"{WORDLIST.relative_to(ROOT).as_posix()} not found: words not checked")
    problems = []
    if "content" in parts:
        problems += content_problems(lang)
    if "templates" in parts:
        problems += template_problems(lang)
    for p in problems:
        print(p)
    print(f"{len(problems)} problem(s)")
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
