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
