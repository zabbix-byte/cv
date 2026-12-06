"""Site checks: every public page renders, the site says exactly what the CV says, and the PDF
stays on two pages. Run with `python manage.py test cv` (uses in-memory SQLite)."""
import html
import re
from unittest.mock import patch
from xml.etree import ElementTree

from django.test import TestCase
from django.urls import reverse

from cv import content

EM_DASH = chr(0x2014)

PUBLIC_PAGES = [
    "/",
    "/experience/",
    "/projects/",
    "/projects/walkthrough/",
    "/research/",
    "/skills/",
    "/education/",
    "/press/",
    "/github/",
    "/lab/",
]


def _plain(markup: str) -> str:
    """Visible text of an HTML page, with typographic apostrophes made straight again."""
    text = re.sub(r"<script\b.*?</script>", " ", markup, flags=re.S)
    text = re.sub(r"</?span\b[^>]*>", "", text)  # highlighter marks sit inside sentences
    text = re.sub(r"<[^>]+>", " ", text)
    text = html.unescape(text).replace("’", "'")
    return re.sub(r"\s+", " ", text)


class PagesTest(TestCase):
    def test_public_pages_render(self):
        for path in PUBLIC_PAGES:
            with self.subTest(path=path):
                self.assertEqual(self.client.get(path).status_code, 200)

    def test_no_old_stylesheet(self):
        for path in PUBLIC_PAGES:
            with self.subTest(path=path):
                self.assertNotContains(self.client.get(path), "css/style.css")


class AlignmentTest(TestCase):
    """The website and the PDF read from cv/content.py; this guards against drift."""

    def test_experience_page_has_every_cv_bullet(self):
        page = _plain(self.client.get("/experience/").content.decode())
        for bullet in content.all_bullets():
            with self.subTest(bullet=bullet[:60]):
                self.assertIn(re.sub(r"\s+", " ", bullet), page)

    def test_home_has_profile_and_every_bullet(self):
        page = _plain(self.client.get("/").content.decode())
        for text in [*content.PROFILE, *content.all_bullets()]:
            with self.subTest(text=text[:60]):
                self.assertIn(re.sub(r"\s+", " ", text), page)

    def test_copy_has_no_em_dashes(self):
        for path in PUBLIC_PAGES:
            with self.subTest(path=path):
                self.assertNotIn(EM_DASH, _plain(self.client.get(path).content.decode()))


class GitHubCardTest(TestCase):
    """The README card is drawn from cv/content.py, with its fonts inside (GitHub can't load any)."""

    def test_card_renders_in_both_themes(self):
        metrics = {"stars": 12, "forks": 3, "langs": ["Python"], "github_year": 2016, "years_coding": 13}
        with patch("cv.views.GitHubService") as service:
            service.return_value.get_card_metrics.return_value = metrics
            for theme in ("light", "dark"):
                with self.subTest(theme=theme):
                    response = self.client.get(f"/github.svg?theme={theme}")
                    self.assertEqual(response.status_code, 200)
                    self.assertTrue(response["Content-Type"].startswith("image/svg+xml"))
                    svg = response.content.decode()
                    ElementTree.fromstring(svg)  # well-formed, or GitHub shows a broken image
                    self.assertIn("data:font/woff2;base64,", svg)
                    text = _plain(re.sub(r"<style>.*?</style>", " ", svg, flags=re.S))
                    for phrase, _ in content.PROFILE_MARKS:
                        self.assertIn(phrase, text)
                    self.assertNotIn(EM_DASH, text)


class StudyPageTest(TestCase):
    """The study page is private by its address: it renders, is not indexed, and the site, the
    sitemap and robots.txt never mention it."""

    def test_renders_without_indexing(self):
        response = self.client.get(reverse("study"))
        self.assertEqual(response.status_code, 200)
        self.assertIn("noindex", response["X-Robots-Tag"])
        self.assertContains(response, 'name="robots" content="noindex')

    def test_nothing_links_to_it(self):
        path = reverse("study")
        for page in [*PUBLIC_PAGES, "/robots.txt", "/sitemap.xml"]:
            with self.subTest(page=page):
                response = self.client.get(page)
                body = b"".join(response.streaming_content) if response.streaming else response.content
                self.assertNotIn(path.encode(), body)


class PdfTest(TestCase):
    def test_pdf_has_two_pages(self):
        response = self.client.get("/download-cv/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response["Content-Type"], "application/pdf")
        body = b"".join(response.streaming_content) if response.streaming else response.content
        # ReportLab writes one "/Type /Page" object per page (plus a "/Pages" tree).
        self.assertEqual(len(re.findall(rb"/Type\s*/Page[^s]", body)), 2)
