"""Site checks: every public page renders in every language, the site says exactly what the CV
says, visitors land in their language, and the PDF stays on two pages. Run with
`python manage.py test cv` (uses in-memory SQLite)."""
import html
import json
import re
from unittest.mock import patch
from xml.etree import ElementTree

from django.test import TestCase
from django.urls import reverse

from cv import content
from cv.context_processors import CONTENT
from cv.translation_check import content_problems, template_problems

EM_DASH = chr(0x2014)

CV_PAGES = [
    "/",
    "/experience/",
    "/projects/",
    "/projects/walkthrough/",
    "/research/",
    "/skills/",
    "/education/",
    "/press/",
]
TRANSLATIONS = ["es", "ro"]
PUBLIC_PAGES = [
    *CV_PAGES,
    *(f"/{lang}{path}" for lang in TRANSLATIONS for path in CV_PAGES),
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


class TranslationTest(TestCase):
    """Spanish and Romanian say what the English says: same structure, same markup, every CV
    bullet on the page (cv/translation_check.py has the details)."""

    def test_content_matches_the_english(self):
        for lang in TRANSLATIONS:
            with self.subTest(lang=lang):
                self.assertEqual(content_problems(lang), [])

    def test_templates_match_the_english(self):
        for lang in TRANSLATIONS:
            with self.subTest(lang=lang):
                self.assertEqual(template_problems(lang), [])

    def test_pages_have_every_bullet_in_their_language(self):
        for lang in TRANSLATIONS:
            cv = CONTENT[lang]
            self.assertIsNot(cv, content, f"cv/content_{lang}.py is missing")
            page = _plain(self.client.get(f"/{lang}/experience/").content.decode())
            home = _plain(self.client.get(f"/{lang}/").content.decode())
            for bullet in cv.all_bullets():
                with self.subTest(lang=lang, bullet=bullet[:60]):
                    self.assertIn(re.sub(r"\s+", " ", bullet), page)
            for paragraph in cv.PROFILE:
                with self.subTest(lang=lang, paragraph=paragraph[:60]):
                    self.assertIn(re.sub(r"\s+", " ", paragraph), home)


class LanguageTest(TestCase):
    """Who lands in which language (cv/languages.py)."""

    def get(self, path, country="", cookie=None, **headers):
        """A first visit from `country`, or a return visit with the `lang` cookie set to `cookie`."""
        self.client.cookies.clear()
        if cookie:
            self.client.cookies["lang"] = cookie
        with patch("cv.languages.lookup_ip", return_value={"country_code": country}):
            return self.client.get(path, **headers)

    def test_every_page_says_its_language_and_lists_the_others(self):
        for path in CV_PAGES:
            for lang in ["en", *TRANSLATIONS]:
                address = path if lang == "en" else f"/{lang}{path}"
                with self.subTest(address=address):
                    response = self.get(address, cookie=lang)
                    self.assertEqual(response.status_code, 200)
                    self.assertContains(response, f'<html lang="{lang}">')
                    self.assertContains(response, f'<link rel="canonical" href="https://ztrunk.space{address}">')
                    for other in ["en", *TRANSLATIONS]:
                        href = path if other == "en" else f"/{other}{path}"
                        self.assertContains(response, f'hreflang="{other}" href="https://ztrunk.space{href}"')
                    self.assertContains(response, f'hreflang="x-default" href="https://ztrunk.space{path}"')

    def test_browser_language_leads_without_a_known_country(self):
        response = self.get("/experience/?from=link", HTTP_ACCEPT_LANGUAGE="es-ES,es;q=0.9")
        self.assertRedirects(response, "/es/experience/?from=link", fetch_redirect_response=False)
        self.assertEqual(response.cookies["lang"].value, "es")

    def test_country_leads_when_the_browser_reads_its_language(self):
        response = self.get("/", country="RO", HTTP_ACCEPT_LANGUAGE="en-US,en;q=0.9,ro;q=0.5")
        self.assertRedirects(response, "/ro/", fetch_redirect_response=False)
        response = self.get("/skills/", country="MX")
        self.assertRedirects(response, "/es/skills/", fetch_redirect_response=False)

    def test_english_only_browser_stays_in_english(self):
        response = self.get("/", country="ES", HTTP_ACCEPT_LANGUAGE="en-US,en;q=0.9")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.cookies["lang"].value, "en")
        self.assertIn("Cookie", response["Vary"])

    def test_the_choice_is_remembered(self):
        self.assertRedirects(self.get("/projects/", cookie="ro"), "/ro/projects/", fetch_redirect_response=False)
        self.assertEqual(self.get("/projects/", country="ES", cookie="en").status_code, 200)

    def test_an_address_with_a_language_is_served_as_asked(self):
        response = self.get("/ro/projects/", cookie="es", HTTP_ACCEPT_LANGUAGE="es")
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, '<html lang="ro">')

    def test_crawlers_read_english(self):
        response = self.get("/experience/", country="ES", HTTP_ACCEPT_LANGUAGE="es",
                            HTTP_USER_AGENT="Mozilla/5.0 (compatible; Googlebot/2.1)")
        self.assertEqual(response.status_code, 200)
        self.assertNotIn("lang", response.cookies)

    def test_one_language_addresses_stay_put(self):
        self.assertEqual(self.get("/github/", HTTP_ACCEPT_LANGUAGE="es").status_code, 200)
        self.assertEqual(self.get("/es/github/").status_code, 404)
        self.assertEqual(self.get("/lab/", HTTP_ACCEPT_LANGUAGE="ro").status_code, 200)

    def test_the_pdf_follows_its_address_not_the_visitor(self):
        response = self.get("/download-cv/", country="ES", cookie="ro", HTTP_ACCEPT_LANGUAGE="es")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response["Content-Language"], "en")
        self.assertEqual(self.get("/ro/download-cv/", cookie="es")["Content-Language"], "ro")
        for lang in ["en", *TRANSLATIONS]:
            page = self.get("/" if lang == "en" else f"/{lang}/", cookie=lang)
            pdf = "/download-cv/" if lang == "en" else f"/{lang}/download-cv/"
            with self.subTest(lang=lang):
                self.assertContains(page, f'href="{pdf}" hreflang="{lang}"')

    def test_sitemap_lists_every_translation(self):
        sitemap = self.client.get("/sitemap.xml")
        body = b"".join(sitemap.streaming_content).decode()
        for path in [*CV_PAGES, "/download-cv/"]:
            for lang in ["en", *TRANSLATIONS]:
                address = path if lang == "en" else f"/{lang}{path}"
                with self.subTest(address=address):
                    self.assertIn(f"<loc>https://ztrunk.space{address}</loc>", body)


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


class StudyAppTest(TestCase):
    """The study page installs as an app: a manifest scoped to the page and a service worker served
    from the page's own path (so it may control it), never cached, and neither indexed."""

    def test_manifest(self):
        response = self.client.get(reverse("study_manifest"))
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response["Content-Type"], "application/manifest+json")
        data = json.loads(response.content)
        self.assertEqual(data["scope"], reverse("study"))
        self.assertEqual(data["display"], "standalone")
        self.assertTrue(any(i.get("purpose") == "maskable" for i in data["icons"]))

    def test_service_worker(self):
        response = self.client.get(reverse("study_sw"))
        self.assertEqual(response.status_code, 200)
        self.assertIn("javascript", response["Content-Type"])
        self.assertEqual(response["Cache-Control"], "no-cache")
        self.assertIn("noindex", response["X-Robots-Tag"])

    def test_page_links_the_manifest(self):
        self.assertContains(self.client.get(reverse("study")), reverse("study_manifest"))


class PdfTest(TestCase):
    """The PDF CV in each language: two pages, named for its language."""

    FILES = {"en": "Vasile_Ovidiu_Ichim_CV.pdf", "es": "Vasile_Ovidiu_Ichim_CV_ES.pdf",
             "ro": "Vasile_Ovidiu_Ichim_CV_RO.pdf"}

    def test_pdf_has_two_pages_in_every_language(self):
        for lang, file in self.FILES.items():
            with self.subTest(lang=lang):
                response = self.client.get("/download-cv/" if lang == "en" else f"/{lang}/download-cv/")
                self.assertEqual(response.status_code, 200)
                self.assertEqual(response["Content-Type"], "application/pdf")
                self.assertIn(f'filename="{file}"', response["Content-Disposition"])
                body = b"".join(response.streaming_content) if response.streaming else response.content
                # ReportLab writes one "/Type /Page" object per page (plus a "/Pages" tree).
                self.assertEqual(len(re.findall(rb"/Type\s*/Page[^s]", body)), 2)
                self.assertIn(f"/Lang ({lang})".encode(), body)
