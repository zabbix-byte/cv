"""Templates per language.

A page rendered in Spanish or Romanian uses templates/i18n/<lang>/<name> when that file exists,
and the English templates/<name> otherwise. Includes and the page-head drawings go through the
same lookup, so a translated page only needs the files whose words change. Each translation keeps
its English file's markup and template tags, in the same order (cv/translation_check.py).
"""
from django.conf import settings
from django.template.loaders import cached, filesystem
from django.utils import translation

PREFIX = "i18n/"


class Loader(filesystem.Loader):
    def get_template_sources(self, template_name):
        lang = translation.get_language()
        if lang and lang != settings.LANGUAGE_CODE and not template_name.startswith(PREFIX):
            yield from super().get_template_sources(f"{PREFIX}{lang}/{template_name}")
        yield from super().get_template_sources(template_name)


class CachedLoader(cached.Loader):
    """The cached loader, with the language in the key: one name, one template per language."""

    def cache_key(self, template_name, skip=None):
        return f"{translation.get_language()}:{super().cache_key(template_name, skip)}"
