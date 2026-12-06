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

# Everything else has one address: tools, the PDF (English, the ATS version), feeds and files.
urlpatterns = [
    path("statistics/", statistics, name="statistics"),
    path("estudio/databricks/", study, name="study"),
    path("github/", github_widget, name="github_widget"),
    path("github.svg", github_card_svg, name="github_card_svg"),
    path("api/github-data/", github_data_api, name="github_data_api"),
    path("api/track/", track_visit, name="track_visit"),
    path("download-cv/", download_cv_pdf, name="download_cv_pdf"),
    path("robots.txt", robots_txt, name="robots_txt"),
    path("sitemap.xml", sitemap_xml, name="sitemap_xml"),
]
