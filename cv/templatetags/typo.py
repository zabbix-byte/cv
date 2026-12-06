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
def marked(value, phrase, autoescape=True):
    """Like `smart`, with `phrase` (when it is in the text) behind the highlighter."""
    text = smart(value, autoescape)
    if not phrase:
        return text
    target = smart(phrase, autoescape)
    at = text.find(target)
    if at < 0:
        return text
    return mark_safe(f'{text[:at]}<span class="mark">{target}</span>{text[at + len(target):]}')
