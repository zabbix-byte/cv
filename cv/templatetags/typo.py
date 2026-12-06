"""Typographic touches for copy that is stored as plain text in cv/content.py."""
from django import template
from django.utils.html import conditional_escape
from django.utils.safestring import mark_safe

register = template.Library()


@register.filter(needs_autoescape=True)
def smart(value, autoescape=True):
    """Straight apostrophes to typographic ones (the copy has no quotation marks)."""
    text = conditional_escape(value) if autoescape else str(value)
    return mark_safe(str(text).replace("&#x27;", "’").replace("'", "’"))


@register.filter(needs_autoescape=True)
def marked(value, marks, autoescape=True):
    """Like `smart`, with each phrase in `marks` (when it is in the text) behind the highlighter.

    `marks` is one phrase, or a list of phrases or (phrase, company) pairs: a company gives the
    phrase that employer's pen (app.css, .company-*). Phrases not in this text are skipped, so one
    list can serve every paragraph of a section."""
    text = smart(value, autoescape)
    if not marks:
        return text
    for item in [marks] if isinstance(marks, str) else marks:
        phrase, company = (item, "") if isinstance(item, str) else item
        target = smart(phrase, autoescape)
        at = text.find(target)
        if at < 0:
            continue
        end = at + len(target)
        # Punctuation right after the phrase sits on the stroke's padding anyway: take it in, so
        # in dark mode it gets the dark ink too instead of vanishing into the marker.
        if text[end:end + 1] in (",", ".", ";", ":"):
            end += 1
        cls = f"mark company-{company}" if company else "mark"
        text = mark_safe(f'{text[:at]}<span class="{cls}">{text[at:end]}</span>{text[end:]}')
    return text
