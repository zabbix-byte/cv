from django.urls import path
from .views import (
    home,
    experience,
    projects,
    walkthrough,
    research,
    skills,
    education,
    press,
    github_data_api,
    github_widget,
    github_card_svg,
    download_cv_pdf,
    robots_txt,
    sitemap_xml,
    track_visit,
    statistics,
    study,
    study_manifest,
    study_sw,
)

# The CV pages, in every language (settings/urls.py puts them under /es/ and /ro/ as well).
pages = [
    path("", home, name="home"),
    path("experience/", experience, name="experience"),
    path("projects/", projects, name="projects"),
    path("projects/walkthrough/", walkthrough, name="walkthrough"),
    path("research/", research, name="research"),
    path("skills/", skills, name="skills"),
    path("education/", education, name="education"),
    path("press/", press, name="press"),
]

# The PDF CV, in every language too. Not a page: a bare /download-cv/ is never redirected, and it
# has no alternates in the page head.
documents = [
    path("download-cv/", download_cv_pdf, name="download_cv_pdf"),
]

# Everything else has one address: tools, feeds and files.
urlpatterns = [
    path("statistics/", statistics, name="statistics"),
    path("estudio/databricks/", study, name="study"),
    path("estudio/databricks/manifest.webmanifest", study_manifest, name="study_manifest"),
    path("estudio/databricks/sw.js", study_sw, name="study_sw"),
    path("github/", github_widget, name="github_widget"),
    path("github.svg", github_card_svg, name="github_card_svg"),
    path("api/github-data/", github_data_api, name="github_data_api"),
    path("api/track/", track_visit, name="track_visit"),
    path("robots.txt", robots_txt, name="robots_txt"),
    path("sitemap.xml", sitemap_xml, name="sitemap_xml"),
]
