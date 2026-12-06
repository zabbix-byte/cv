"""Site checks: every public page renders, the site says exactly what the CV says, and the PDF
stays on two pages. Run with `python manage.py test cv` (uses in-memory SQLite)."""
import html
import re

from django.test import TestCase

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


class PdfTest(TestCase):
    def test_pdf_has_two_pages(self):
        response = self.client.get("/download-cv/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response["Content-Type"], "application/pdf")
        body = b"".join(response.streaming_content) if response.streaming else response.content
        # ReportLab writes one "/Type /Page" object per page (plus a "/Pages" tree).
        self.assertEqual(len(re.findall(rb"/Type\s*/Page[^s]", body)), 2)
