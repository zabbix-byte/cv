"""Bar lengths for the before-and-now figure on the Projects page, read from cv.LEDGER.

The figures stay text ("about 6 hours", "1,5 horas", "50+"); this only finds the number in each
so the bars can be drawn to scale, in any of the site's languages.
"""
import re

from django import template

register = template.Library()

NUMBER = re.compile(r"\d+(?:[.,]\d+)?")


def _number(text):
    match = NUMBER.search(text or "")
    return float(match.group().replace(",", ".")) if match else None


@register.simple_tag
def before_and_now(ledger):
    """Each LEDGER row with the length of its two bars, from 0 to 1.

    Percentages are drawn out of 100. A row with no figure before is a ratio ("almost 5× lower"):
    before is the whole bar and now is that fraction of it.
    """
    rows = []
    for label, before, now in ledger:
        b, n = _number(before), _number(now)
        if n is None:
            continue
        if b is None:
            before_w, now_w = 1.0, 1 / n
        else:
            top = 100.0 if "%" in f"{before}{now}" else max(b, n)
            before_w, now_w = b / top, n / top
        rows.append({
            "label": label,
            "before": before or "",
            "now": now,
            "before_w": f"{before_w:.3f}",
            "now_w": f"{now_w:.3f}",
        })
    return rows
