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
        text = (
            "I'm a software engineer who leads teams and still writes code every day. "
            "I joined <b>Valerdat</b> as its founding engineer and became CTO, and along the way I've "
            "owned the entire technical stack end-to-end: the backend, the data pipelines, the ML forecasting models "
            "and the purchase optimization algorithms. Before that I worked at <b>Inditex</b> and <b>IBM</b>."
        )
        text2 = (
            "The product helps companies decide what to buy and when: it reads their ERP data, "
            "forecasts demand and proposes purchase orders for about 360,000 SKUs across 160+ warehouses, and its AI agent, "
            "Maat, helps buyers act on them. "
            "I've been coding for over 13 years, eight of them professionally."
        )
        press = (
            'Featured in <a href="https://www.viaempresa.cat/es/empresa/'
            'como-inteligencia-artificial-redefine-cadena-suministro-caso-valerdat_2202088_102.html" '
            'color="#737373"><u>VIA Empresa</u></a>'
            ' · <a href="https://valerdat.com/casosdeexito" '
            'color="#737373"><u>valerdat.com/casosdeexito</u></a>'
        )
        return self._section_header("Profile") + [
            Paragraph(text, self.styles["Summary"]),
            Spacer(1, 2),
            Paragraph(text2, self.styles["Summary"]),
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
        flow = [self._dated_row(f"{role} · {company}", dates)]
        for b in bullets:
            flow.append(Paragraph(b, self.styles["ExpBullet"], bulletText="•"))
        flow.append(Spacer(1, 5))
        return KeepTogether(flow)

    def _stage(self, title, dates, bullets, lead=None):
        """One Valerdat stage, kept on a single page; `lead` rows go above it (the company row)."""
        flow = list(lead or [])
        flow.append(self._dated_row(title, dates, "Stage", 8, "StageDate"))
        flow += [Paragraph(b, self.styles["StageBullet"], bulletText="•") for b in bullets]
        return KeepTogether(flow)

    def _valerdat(self):
        # Whole-tenure results sit under the company row, so they don't read as CTO-only.
        overview = [
            "I've led the platform since my first day as technical lead, taking it from 2 companies "
            "using it to more than 50 enterprise B2B clients; it now manages about 200 TB of data and "
            "processes about 1 TB a day.",
            "Raised uptime from about 50% to 99% and cut running costs almost fivefold.",
        ]
        cto = [
            "I own the architecture, cloud, security and technical hiring, and still write code on the "
            "hardest parts. The platform is multi-tenant end to end: an Angular 22 app (signals, TanStack), "
            "a Django REST API with one Postgres schema per tenant (django-tenants, MFA, RBAC) and a "
            "Databricks lakehouse.",
            "Designed and built Maat, the platform's AI agent: a multi-agent system on Claude (an Opus lead "
            "with parallel Sonnet helpers) with about 50 tools, guarded read-only SQL over each tenant's data, "
            "RAG on pgvector and streamed answers. It proposes changes that apply only after the user approves "
            "them, and prompt caching and compaction cut the average cost per question about 20x.",
            "Designed the multi-tenant ML forecasting system on Databricks: per-SKU selection among 11 "
            "statistical and deep learning models (Prophet, SARIMAX, N-HiTS, NBEATSx, PatchTST on GPU), "
            "Optuna tuning, backtesting and MLflow tracking.",
            "Designed the purchase optimizer: a global LP per warehouse (HiGHS) feeding per-supplier MILP "
            "models in OR-Tools CP-SAT that respect minimum orders, pallets and delivery calendars, "
            "A/B-tested against the previous engine; running the solver in waves cut a nightly run from "
            "175 to 25 minutes.",
            "Replaced the per-table sync jobs with about 74 versioned serving contracts that publish "
            "lakehouse results to Lakebase Postgres per tenant, with reconciliation checks and automatic "
            "setup for new tenants.",
            "Built the internal operations console (Django, OAuth2, TOTP) for onboarding tenants, cloning "
            "their Databricks jobs and tracking Databricks and AI costs, and the public website with its "
            "own CMS (Astro, React, bilingual).",
            "Set the engineering standards: about 2,500 automated tests across the API and the data "
            "platform, CI that blocks migrations needing downtime, and continuous deployment that "
            "migrates every tenant.",
        ]
        tech_lead = [
            "When I took over as technical lead, the original forecasting and purchasing systems were "
            "unstable, so I re-architected the platform end to end on Databricks and Spark: the average "
            "run went from ~6h to ~1.5h, and the platform became stable enough to take on many more clients.",
            "Led a cross-functional team of up to 8 engineers (backend, frontend, full-stack, data scientists "
            "and ML engineers): architecture decisions, code reviews and mentoring, while keeping the "
            "Databricks pipelines and infrastructure stable.",
        ]
        founding = [
            "Built the platform's core from the ground up: the Django backend, the Angular frontend and "
            "the AWS infrastructure, plus ERP integrations for Sage, Business Central and SAP through "
            "SFTP data feeds (listed on the Sage Marketplace).",
        ]
        company = [self._dated_row("Valerdat", "Nov 2021 – Present")]
        company += [Paragraph(b, self.styles["ExpBullet"], bulletText="•") for b in overview]
        company.append(Spacer(1, 3))
        return [
            self._stage("Chief Technology Officer", "Oct 2025 – Present", cto, lead=company),
            self._stage("Technical Lead", "Oct 2023 – Oct 2025", tech_lead),
            self._stage("Founding Engineer", "Nov 2021 – Oct 2023", founding),
            Spacer(1, 2),
        ]

    def _experience(self):
        entries = [
            *self._valerdat(),
            self._exp_entry(
                "Python Software Engineer", "Inditex", "Oct 2023 – Sep 2024",
                [
                    "Built Inditex's strategic planning platform (Django, React, Azure).",
                    "Designed the REST APIs and microservices behind it, built to scale with the department's internal operations.",
                ],
            ),
            self._exp_entry(
                "Middleware &amp; Application Operations", "IBM", "Feb 2021 – Mar 2022",
                [
                    "Coordinated and executed application deployments and updates for CTTI (Generalitat de Catalunya) public services (tax, agriculture, etc.).",
                    "Administered application and web servers: IBM WebSphere, Oracle WebLogic, Apache Tomcat, Apache HTTP Server and Nginx.",
                    "Operated across Red Hat Linux and Windows Server environments, ensuring reliable release rollouts.",
                ],
            ),
            self._exp_entry(
                "Software &amp; Systems Engineer", "Dataxip SL", "Feb 2018 – Feb 2021",
                [
                    "Built and operated physical servers, networking &amp; security (MikroTik), Linux services (Apache/Nginx) and Python web apps.",
                    "Developed Sage 50 and 200 ERP extensions and custom reports, which became the base for my later ERP integration work.",
                ],
            ),
        ]
        return self._section_header("Experience") + entries

    def _skills_block(self):
        rows = [
            ("Languages", "Python, TypeScript/JavaScript, C/C++, SQL, Bash"),
            ("Backend", "Django, DRF, django-tenants, FastAPI, Celery, Redis, PostgreSQL, pgvector"),
            ("Data", "Databricks, Spark, Delta Lake, Unity Catalog, Lakebase, ETL, MLflow"),
            ("Frontend", "Angular (signals, zoneless), React, Astro, TanStack, Tailwind, ECharts"),
            ("Cloud &amp; DevOps", "AWS, Azure, Docker, Kubernetes, Terraform, GitHub Actions, CI/CD, Linux"),
            ("AI &amp; Optimization", "Time-series forecasting (Prophet, SARIMAX, N-HiTS, PatchTST), Optuna, "
             "MIP/MILP (OR-Tools, HiGHS), LLM agents (Claude, tool use, RAG)"),
            ("Architecture", "Distributed systems, multi-tenant SaaS, hexagonal architecture, ERP integrations"),
            ("Leadership", "Cross-functional teams of up to 8 engineers, architecture &amp; design reviews, "
             "technical direction, hiring, mentoring"),
        ]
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
        gh = "https://github.com/zabbix-byte/"

        def name(label, repo):
            return f'<a href="{gh}{repo}" color="#171717"><u>{label}</u></a>'

        rows = [
            (name("Windows kernel drivers", "ztdriver"),
             "Kernel-mode drivers in C++: user/kernel communication and IOCTL paths."),
            (name("PyPulse", "PyPulse"),
             "Open-source framework for Chromium-based desktop apps with a Python backend, published on PyPI."),
            (name("cefpythonX", "cefpythonX"),
             "Modern fork of cefpython (Chromium Embedded Framework bindings) for Python 3.10–3.13."),
            (name("real-tars", "real-tars"),
             "Real-life TARS robot: ESP32-S3 and Radxa, streaming voice and vision LLM agent, walking gait."),
        ]
        return self._section_header("Featured Projects") + [self._label_table(rows)]

    def _edu_block(self):
        flow = self._section_header("Education &amp; Languages")
        flow.append(Paragraph(
            "B.Sc. Computer Science, The Open University (in progress)",
            self.styles["EduTitle"],
        ))
        flow.append(Paragraph(
            "Romanian (Native) · Spanish (Bilingual / Native) · English (Full Professional Proficiency)",
            self.styles["EduMeta"],
        ))
        flow.append(Paragraph(
            "Platzi courses: Python, C++, AWS, FastAPI",
            self.styles["EduMeta"],
        ))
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
