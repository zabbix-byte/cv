"""
PDF generation service for CV.

Editorial, monochrome layout, in the same spirit as the site (serif, quiet hierarchy).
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
from django.conf import settings
from pathlib import Path
from xml.sax.saxutils import escape

from cv import content


# ---- Palette (leerob-aligned) -------------------------------------------
INK = HexColor("#171717")
MUTED = HexColor("#737373")
LINE = HexColor("#e5e5e5")

# Prefer Times (built-in serif). Optional STIX if present under static/fonts.
_FONT = "Times-Roman"
_FONT_BOLD = "Times-Bold"
_FONT_ITALIC = "Times-Italic"
# Bullets in Times/Helvetica are written as code 127, which pdfminer and pypdf (and so
# many ATS parsers) can't map back to "•". The Symbol font's bullet extracts cleanly.
_BULLET_FONT = "Symbol"


def _register_fonts():
    global _FONT, _FONT_BOLD, _FONT_ITALIC
    fonts_dir = Path(settings.BASE_DIR) / "static" / "fonts"
    regular = fonts_dir / "STIXTwoText-Regular.ttf"
    bold = fonts_dir / "STIXTwoText-Medium.ttf"
    if regular.exists() and bold.exists():
        try:
            pdfmetrics.registerFont(TTFont("STIXTwo", str(regular)))
            pdfmetrics.registerFont(TTFont("STIXTwo-Bold", str(bold)))
            _FONT = "STIXTwo"
            _FONT_BOLD = "STIXTwo-Bold"
            _FONT_ITALIC = "STIXTwo"
        except Exception:
            pass


class CVPDFGenerator:
    """Quiet, editorial two-page CV."""

    PAGE_SIZE = A4
    MARGIN = 16 * mm

    def __init__(self):
        _register_fonts()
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

    def generate_cv_pdf(self, context_data):
        buffer = io.BytesIO()

        doc = BaseDocTemplate(
            buffer,
            pagesize=self.PAGE_SIZE,
            leftMargin=self.MARGIN,
            rightMargin=self.MARGIN,
            topMargin=self.MARGIN,
            bottomMargin=14 * mm,
            title="Vasile Ovidiu Ichim · CV",
            author="Vasile Ovidiu Ichim",
        )
        frame = Frame(
            doc.leftMargin, doc.bottomMargin, doc.width, doc.height,
            id="main", leftPadding=0, rightPadding=0, topPadding=0, bottomPadding=0,
        )
        doc.addPageTemplates([PageTemplate(id="cv", frames=[frame])])

        elements = []
        elements += self._header(context_data)
        elements += self._summary()
        elements += self._experience()
        elements += self._bottom()

        doc.build(elements)
        pdf_value = buffer.getvalue()
        buffer.close()
        return io.BytesIO(pdf_value)

    def _header(self, ctx):
        name = ctx.get("name", "Vasile Ovidiu Ichim")
        title = ctx.get("title", "Software engineer &amp; technical leader · data-intensive and AI platforms")
        location = ctx.get("location", "Remote · Barcelona, Spain · open to relocation")
        email = ctx.get("email", "zabbix@ztrunk.space")

        def link(url, label):
            return f'<a href="{url}" color="#171717"><u>{label}</u></a>'

        contact = "&nbsp;&nbsp;·&nbsp;&nbsp;".join([
            location,
            link("https://www.linkedin.com/in/zabbix-byte/", "linkedin.com/in/zabbix-byte"),
            link("https://github.com/zabbix-byte", "github.com/zabbix-byte"),
            link(f"mailto:{email}", email),
            link("https://ztrunk.space/", "ztrunk.space"),
        ])

        return [
            Paragraph(name, self.styles["Name"]),
            Paragraph(title, self.styles["JobTitle"]),
            Paragraph(contact, self.styles["Contact"]),
            HRFlowable(width="100%", thickness=0.6, color=LINE,
                       spaceBefore=0, spaceAfter=8, lineCap="round"),
        ]

    def _section_header(self, text):
        return [
            Paragraph(text, self.styles["Section"]),
            HRFlowable(width="100%", thickness=0.5, color=LINE,
                       spaceBefore=0, spaceAfter=2, lineCap="round"),
        ]

    def _summary(self):
        def bold_names(text):
            text = escape(text)
            for name in ("Valerdat", "Inditex", "IBM"):
                text = text.replace(name, f"<b>{name}</b>", 1)
            return text

        first, second = content.PROFILE
        press = "Featured in " + " · ".join(
            f'<a href="{escape(url)}" color="#737373"><u>{escape(label)}</u></a>'
            for label, url, _ in content.PRESS
        )
        return self._section_header("Profile") + [
            Paragraph(bold_names(first), self.styles["Summary"]),
            Spacer(1, 2),
            Paragraph(bold_names(second), self.styles["Summary"]),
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

    def _exp_entry(self, role, company, dates, bullets):
        flow = [self._dated_row(f"{escape(role)} · {escape(company)}", dates)]
        for b in bullets:
            flow.append(Paragraph(escape(b), self.styles["ExpBullet"], bulletText="•"))
        flow.append(Spacer(1, 5))
        return KeepTogether(flow)

    def _stage(self, title, dates, bullets, lead=None):
        """One Valerdat stage, kept on a single page; `lead` rows go above it (the company row)."""
        flow = list(lead or [])
        flow.append(self._dated_row(escape(title), dates, "Stage", 8, "StageDate"))
        flow += [Paragraph(escape(b), self.styles["StageBullet"], bulletText="•") for b in bullets]
        return KeepTogether(flow)

    def _valerdat(self):
        # Whole-tenure results sit under the company row, so they don't read as CTO-only.
        v = content.VALERDAT
        company = [self._dated_row(v["org"], v["dates"])]
        company += [Paragraph(escape(b), self.styles["ExpBullet"], bulletText="•") for b in v["overview"]]
        company.append(Spacer(1, 3))
        stages = []
        for i, stage in enumerate(v["stages"]):
            lead = company if i == 0 else None
            stages.append(self._stage(stage["title"], stage["dates"], stage["bullets"], lead=lead))
        return stages + [Spacer(1, 2)]

    def _experience(self):
        entries = [*self._valerdat()]
        for role in content.ROLES:
            entries.append(self._exp_entry(role["title"], role["org"], role["dates"], role["bullets"]))
        return self._section_header("Experience") + entries

    def _skills_block(self):
        rows = [(escape(label), escape(", ".join(items))) for label, items in content.SKILLS]
        return [KeepTogether(self._section_header("Skills") + [self._label_table(rows)])]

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
            ("TOPPADDING", (0, 0), (-1, -1), 1.5),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 1.5),
            ("LINEBELOW", (0, 0), (-1, -2), 0.4, LINE),
        ]))
        return t

    def _projects_block(self):
        rows = [
            (f'<a href="{escape(url)}" color="#171717"><u>{escape(label)}</u></a>', escape(desc))
            for label, url, desc in content.FEATURED_PROJECTS
        ]
        return self._section_header("Featured Projects") + [self._label_table(rows)]

    def _edu_block(self):
        flow = self._section_header("Education &amp; Languages")
        flow.append(Paragraph(escape(content.EDUCATION), self.styles["EduTitle"]))
        flow.append(Paragraph(escape(" · ".join(content.CERTIFICATIONS)), self.styles["EduMeta"]))
        langs = " · ".join(f"{name} ({level})" for name, level in content.LANGUAGES)
        flow.append(Paragraph(escape(langs), self.styles["EduMeta"]))
        flow.append(Paragraph(escape(content.COURSES), self.styles["EduMeta"]))
        return flow

    def _bottom(self):
        flow = [Spacer(1, 2)]
        flow += self._skills_block()
        flow += self._projects_block()
        flow.append(KeepTogether(self._edu_block()))
        return flow


def generate_cv_pdf_response(context_data):
    """Generate PDF response for CV download."""
    generator = CVPDFGenerator()
    pdf_buffer = generator.generate_cv_pdf(context_data)

    response = HttpResponse(content_type="application/pdf")
    response["Content-Disposition"] = (
        'attachment; filename="Vasile_Ovidiu_Ichim_CV.pdf"'
    )
    response.write(pdf_buffer.getvalue())
    return response
