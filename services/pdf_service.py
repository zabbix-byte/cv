"""
PDF generation service for CV.

Editorial, monochrome layout, in the same spirit as the site (serif, quiet hierarchy). One PDF per
language, from cv/content.py or its translation; the headings are in cv/ui.py (PDF).
"""

import io
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import mm
from reportlab.lib.colors import HexColor
from reportlab.platypus import (
    BaseDocTemplate,
    PageTemplate,
    Frame,
    Paragraph,
    Spacer,
    Table,
    TableStyle,
    HRFlowable,
    KeepTogether,
)
from reportlab.lib.enums import TA_LEFT, TA_RIGHT
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from django.http import HttpResponse
from pathlib import Path
from xml.sax.saxutils import escape

from cv.languages import CONTENT, DEFAULT
from cv.ui import PDF


# ---- Palette (leerob-aligned) -------------------------------------------
INK = HexColor("#171717")
MUTED = HexColor("#737373")
LINE = HexColor("#e5e5e5")

# STIX Two Text, the site's serif, as TrueType: the fonts built into PDF readers have no ă, ș
# or ț for Romanian. docs/brand-src/build_pdf_fonts.py makes these files.
FONTS = Path(__file__).resolve().parent / "fonts"
_FONT = "STIXTwo"
_FONT_BOLD = "STIXTwo-SemiBold"
_FONT_ITALIC = "STIXTwo-Italic"
for _name, _file in ((_FONT, "Regular"), (_FONT_BOLD, "SemiBold"), (_FONT_ITALIC, "Italic")):
    pdfmetrics.registerFont(TTFont(_name, str(FONTS / f"STIXTwoText-{_file}.ttf")))
# So <b> and <i> inside a paragraph switch face.
pdfmetrics.registerFontFamily(_FONT, normal=_FONT, bold=_FONT_BOLD, italic=_FONT_ITALIC, boldItalic=_FONT_BOLD)
# Bullets in Times/Helvetica are written as code 127, which pdfminer and pypdf (and so
# many ATS parsers) can't map back to "•". The Symbol font's bullet extracts cleanly.
_BULLET_FONT = "Symbol"


def bolded(text, phrases):
    """Escape `text` for ReportLab, with each phrase in `phrases` in bold: the phrases the site puts
    behind the highlighter (the `marked` filter), so paper and screen point at the same things.
    `phrases` is one phrase, or a list of phrases or (phrase, company) pairs; any not in this text
    are skipped."""
    text = escape(text)
    for item in [phrases] if isinstance(phrases, str) else phrases or ():
        phrase = escape(item if isinstance(item, str) else item[0])
        text = text.replace(phrase, f"<b>{phrase}</b>", 1)
    return text


class CVPDFGenerator:
    """Quiet, editorial two-page CV, in one language."""

    PAGE_SIZE = A4
    MARGIN = 16 * mm

    def __init__(self, lang=DEFAULT):
        self.lang = lang if lang in CONTENT else DEFAULT
        self.cv = CONTENT[self.lang]
        self.words = PDF[self.lang]
        self.styles = getSampleStyleSheet()
        self._setup_custom_styles()
        self.content_width = self.PAGE_SIZE[0] - 2 * self.MARGIN

    def _setup_custom_styles(self):
        add = self.styles.add

        add(ParagraphStyle(
            name="Name", fontName=_FONT_BOLD, fontSize=18,
            textColor=INK, leading=20, spaceAfter=2,
        ))
        add(ParagraphStyle(
            name="JobTitle", fontName=_FONT, fontSize=10.5,
            textColor=MUTED, leading=14, spaceAfter=4,
        ))
        add(ParagraphStyle(
            name="Contact", fontName=_FONT, fontSize=8.5,
            textColor=MUTED, leading=12, spaceAfter=10,
        ))
        add(ParagraphStyle(
            name="Section", fontName=_FONT_BOLD, fontSize=10,
            textColor=INK, leading=12, spaceBefore=6, spaceAfter=0,
        ))
        add(ParagraphStyle(
            name="Summary", fontName=_FONT, fontSize=9.4,
            textColor=INK, leading=13, alignment=TA_LEFT,
        ))
        add(ParagraphStyle(
            name="Role", fontName=_FONT_BOLD, fontSize=10,
            textColor=INK, leading=12,
        ))
        add(ParagraphStyle(
            name="Stage", fontName=_FONT_BOLD, fontSize=9.2,
            textColor=INK, leading=12,
        ))
        add(ParagraphStyle(
            name="Date", fontName=_FONT, fontSize=9,
            textColor=INK, leading=12, alignment=TA_RIGHT,
        ))
        add(ParagraphStyle(
            name="StageDate", fontName=_FONT_ITALIC, fontSize=8.6,
            textColor=MUTED, leading=12, alignment=TA_RIGHT,
        ))
        add(ParagraphStyle(
            name="ExpBullet", fontName=_FONT, fontSize=9,
            textColor=INK, leading=12.2,
            leftIndent=10, bulletIndent=0, spaceAfter=0.5,
            bulletFontName=_BULLET_FONT,
        ))
        add(ParagraphStyle(
            name="StageBullet", fontName=_FONT, fontSize=9,
            textColor=INK, leading=12.2,
            leftIndent=18, bulletIndent=8, spaceAfter=0.5,
            bulletFontName=_BULLET_FONT,
        ))
        add(ParagraphStyle(
            name="SkillCat", fontName=_FONT_BOLD, fontSize=9,
            textColor=INK, leading=12,
        ))
        add(ParagraphStyle(
            name="SkillVal", fontName=_FONT, fontSize=9,
            textColor=INK, leading=12,
        ))
        add(ParagraphStyle(
            name="Project", fontName=_FONT_BOLD, fontSize=9.2,
            textColor=INK, leading=12,
        ))
        add(ParagraphStyle(
            name="ProjectDesc", fontName=_FONT, fontSize=9,
            textColor=INK, leading=12,
        ))
        add(ParagraphStyle(
            name="Tech", fontName=_FONT_ITALIC, fontSize=8.2,
            textColor=MUTED, leading=11,
        ))
        add(ParagraphStyle(
            name="EduTitle", fontName=_FONT_BOLD, fontSize=9.2,
            textColor=INK, leading=12,
        ))
        add(ParagraphStyle(
            name="EduMeta", fontName=_FONT, fontSize=8.8,
            textColor=MUTED, leading=11,
        ))

    def generate_cv_pdf(self):
        buffer = io.BytesIO()

        doc = BaseDocTemplate(
            buffer,
            pagesize=self.PAGE_SIZE,
            leftMargin=self.MARGIN,
            rightMargin=self.MARGIN,
            topMargin=self.MARGIN,
            bottomMargin=14 * mm,
            title=f"{self.cv.NAME} · CV",
            author=self.cv.NAME,
            lang=self.lang,
        )
        frame = Frame(
            doc.leftMargin, doc.bottomMargin, doc.width, doc.height,
            id="main", leftPadding=0, rightPadding=0, topPadding=0, bottomPadding=0,
        )
        doc.addPageTemplates([PageTemplate(id="cv", frames=[frame])])

        elements = []
        elements += self._header()
        elements += self._summary()
        elements += self._experience()
        elements += self._bottom()

        doc.build(elements)
        pdf_value = buffer.getvalue()
        buffer.close()
        return io.BytesIO(pdf_value)

    def _header(self):
        cv = self.cv
        title = escape(f"{cv.HEADLINE} · {cv.HEADLINE_FOCUS}")
        # WORK_MODE reads "Remote, open to relocation": the city goes between its two halves.
        mode, _, relocation = cv.WORK_MODE.partition(", ")
        location = escape(" · ".join(part for part in (mode, cv.LOCATION, relocation) if part))

        def link(url, label):
            return f'<a href="{url}" color="#171717"><u>{label}</u></a>'

        # Where and how on one line, the links on the next: together they don't fit in any language.
        contact = location + "<br/>" + "&nbsp;&nbsp;·&nbsp;&nbsp;".join([
            link(cv.LINKEDIN, "linkedin.com/in/zabbix-byte"),
            link(cv.GITHUB, "github.com/zabbix-byte"),
            link(f"mailto:{cv.EMAIL}", cv.EMAIL),
            link("https://ztrunk.space/", "ztrunk.space"),
        ])

        return [
            Paragraph(escape(cv.NAME), self.styles["Name"]),
            Paragraph(title, self.styles["JobTitle"]),
            Paragraph(contact, self.styles["Contact"]),
            HRFlowable(width="100%", thickness=0.6, color=LINE,
                       spaceBefore=0, spaceAfter=8, lineCap="round"),
        ]

    def _section_header(self, key):
        return [
            Paragraph(escape(self.words[key]), self.styles["Section"]),
            HRFlowable(width="100%", thickness=0.5, color=LINE,
                       spaceBefore=0, spaceAfter=2, lineCap="round"),
        ]

    def _summary(self):
        first, second = self.cv.PROFILE
        marks = self.cv.PROFILE_MARKS
        press = escape(self.words["press"]) + " · ".join(
            f'<a href="{escape(url)}" color="#737373"><u>{escape(label)}</u></a>'
            for label, url, _ in self.cv.PRESS
        )
        return self._section_header("profile") + [
            Paragraph(bolded(first, marks), self.styles["Summary"]),
            Spacer(1, 2),
            Paragraph(bolded(second, marks), self.styles["Summary"]),
            Spacer(1, 3),
            Paragraph(press, self.styles["Tech"]),
            Spacer(1, 2),
        ]

    def _dated_row(self, left, dates, style="Role", indent=0, date_style="Date"):
        head = Table(
            [[Paragraph(left, self.styles[style]),
              Paragraph(dates, self.styles[date_style])]],
            colWidths=[self.content_width * 0.70, self.content_width * 0.30],
        )
        head.setStyle(TableStyle([
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ("LEFTPADDING", (0, 0), (0, 0), indent),
            ("LEFTPADDING", (1, 0), (1, 0), 0),
            ("RIGHTPADDING", (0, 0), (-1, -1), 0),
            ("TOPPADDING", (0, 0), (-1, -1), 0),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 1),
        ]))
        return head

    def _exp_entry(self, role, company, dates, bullets, mark=None):
        flow = [self._dated_row(f"{escape(role)} · {escape(company)}", dates)]
        for b in bullets:
            flow.append(Paragraph(bolded(b, mark), self.styles["ExpBullet"], bulletText="•"))
        flow.append(Spacer(1, 5))
        return KeepTogether(flow)

    def _stage(self, title, dates, bullets, mark=None, lead=None):
        """One Valerdat stage, kept on a single page; `lead` rows go above it (the company row)."""
        flow = list(lead or [])
        flow.append(self._dated_row(escape(title), dates, "Stage", 8, "StageDate"))
        flow += [Paragraph(bolded(b, mark), self.styles["StageBullet"], bulletText="•") for b in bullets]
        return KeepTogether(flow)

    def _valerdat(self):
        # Whole-tenure results sit under the company row, so they don't read as CTO-only.
        v = self.cv.VALERDAT
        company = [self._dated_row(v["org"], v["dates"])]
        company += [Paragraph(bolded(b, v["mark"]), self.styles["ExpBullet"], bulletText="•") for b in v["overview"]]
        company.append(Spacer(1, 3))
        stages = []
        for i, stage in enumerate(v["stages"]):
            lead = company if i == 0 else None
            stages.append(self._stage(stage["title"], stage["dates"], stage["bullets"], stage["mark"], lead=lead))
        return stages + [Spacer(1, 2)]

    def _experience(self):
        entries = [*self._valerdat()]
        for role in self.cv.ROLES:
            entries.append(self._exp_entry(role["title"], role["org"], role["dates"], role["bullets"], role["mark"]))
        return self._section_header("experience") + entries

    def _skills_block(self):
        rows = [(escape(label), escape(", ".join(items))) for label, items in self.cv.SKILLS]
        return [KeepTogether(self._section_header("skills") + [self._label_table(rows)])]

    def _label_table(self, rows):
        """Two-column table: bold label on the left, text on the right."""
        data = [
            [Paragraph(label, self.styles["SkillCat"]),
             Paragraph(val, self.styles["SkillVal"])]
            for label, val in rows
        ]
        t = Table(data, colWidths=[36 * mm, self.content_width - 36 * mm])
        t.setStyle(TableStyle([
            ("VALIGN", (0, 0), (-1, -1), "TOP"),
            ("LEFTPADDING", (0, 0), (-1, -1), 0),
            ("RIGHTPADDING", (0, 0), (-1, -1), 0),
            ("RIGHTPADDING", (0, 0), (0, -1), 6),  # a label that wraps stays clear of its text
            ("TOPPADDING", (0, 0), (-1, -1), 1.5),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 1.5),
            ("LINEBELOW", (0, 0), (-1, -2), 0.4, LINE),
        ]))
        return t

    def _projects_block(self):
        rows = [
            (f'<a href="{escape(url)}" color="#171717"><u>{escape(label)}</u></a>', escape(desc))
            for label, url, desc in self.cv.FEATURED_PROJECTS
        ]
        return self._section_header("projects") + [self._label_table(rows)]

    def _edu_block(self):
        flow = self._section_header("education")
        flow.append(Paragraph(escape(self.cv.EDUCATION), self.styles["EduTitle"]))
        flow.append(Paragraph(escape(" · ".join(self.cv.CERTIFICATIONS)), self.styles["EduMeta"]))
        langs = " · ".join(f"{name} ({level})" for name, level in self.cv.LANGUAGES)
        flow.append(Paragraph(escape(langs), self.styles["EduMeta"]))
        flow.append(Paragraph(escape(self.cv.COURSES), self.styles["EduMeta"]))
        return flow

    def _bottom(self):
        flow = [Spacer(1, 2)]
        flow += self._skills_block()
        flow += self._projects_block()
        flow.append(KeepTogether(self._edu_block()))
        return flow


def generate_cv_pdf_response(lang=DEFAULT):
    """The CV in `lang` as a PDF download."""
    generator = CVPDFGenerator(lang)
    pdf_buffer = generator.generate_cv_pdf()

    response = HttpResponse(content_type="application/pdf")
    response["Content-Disposition"] = f'attachment; filename="{generator.words["file"]}"'
    response["Content-Language"] = generator.lang
    response.write(pdf_buffer.getvalue())
    return response
