from django.conf.urls.i18n import i18n_patterns
from django.urls import include, path

from cv.urls import documents, pages

urlpatterns = [
    path("lab/", include("community.urls")),
    path("", include("cv.urls")),
    # English at the bare addresses, Spanish under /es/, Romanian under /ro/ (cv/languages.py).
    *i18n_patterns(*pages, *documents, prefix_default_language=False),
]
