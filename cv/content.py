"""CV content: the single source for the PDF (services/pdf_service.py) and the site templates.

Plain text with straight apostrophes and a bare "&". The PDF escapes it for ReportLab and the
templates turn apostrophes into typographic ones with the `smart` filter (cv/templatetags/typo.py).
Keep the copy plain and human: what was done and what it achieved. Tool names belong in SKILLS.
"""

NAME = "Vasile Ovidiu Ichim"
HEADLINE = "Software engineer & technical leader"
HEADLINE_FOCUS = "data-intensive and AI platforms"
# Site only: the PDF keeps HEADLINE_FOCUS, which is what ATS filters look for.
TAGLINE = "In love with where technology is going, and careful about how it gets there."
LOCATION = "Barcelona, Spain"
WORK_MODE = "Remote, open to relocation"
EMAIL = "zabbix@ztrunk.space"
LINKEDIN = "https://www.linkedin.com/in/zabbix-byte/"
GITHUB = "https://github.com/zabbix-byte"

PROFILE = [
    "I'm a software engineer who leads teams and still writes code every day. I joined Valerdat "
    "as its founding engineer and became CTO, and along the way I've owned the entire technical "
    "stack end-to-end: the backend, the data pipelines, the ML forecasting models and the purchase "
    "optimization algorithms. Before that I worked at Inditex and IBM.",
    "The product helps companies decide what to buy and when: it reads their ERP data, forecasts "
    "demand and proposes purchase orders for about 360,000 SKUs across 160+ warehouses, and its AI "
    "agent, Maat, helps buyers act on them. I've been coding for over 13 years, eight of them "
    "professionally.",
]

PRESS = [
    ("VIA Empresa",
     "https://www.viaempresa.cat/es/empresa/como-inteligencia-artificial-redefine-cadena-suministro-caso-valerdat_2202088_102.html",
     "How AI is redefining the supply chain"),
    ("valerdat.com/casosdeexito", "https://valerdat.com/casosdeexito", "Customer case studies"),
]

VALERDAT = {
    "org": "Valerdat",
    "url": "https://valerdat.com",
    "dates": "Nov 2021 – Present",
    # Whole-tenure results sit under the company, so they don't read as CTO-only.
    "overview": [
        "I've led the platform since my first day as technical lead, growing it from 2 companies to "
        "more than 50 enterprise B2B clients. Today it manages about 200 TB of data and processes "
        "about 1 TB a day.",
        "Made it reliable and cheaper to run: uptime went from about 50% to 99%, and running costs "
        "fell almost fivefold.",
    ],
    "stages": [
        {
            "id": "cto",
            "title": "Chief Technology Officer",
            "dates": "Oct 2025 – Present",
            "bullets": [
                "Lead the company's technology (architecture, cloud, security, technical hiring) and "
                "still write code on the hardest parts.",
                "Designed and built Maat, the AI agent inside the platform. Buyers ask it questions in "
                "plain language; it looks into their data, explains what's going on and suggests "
                "changes that only apply once they approve them. I also made each answer about 20 "
                "times cheaper.",
                "Designed the machine learning system that forecasts demand: for every product and "
                "warehouse it tries 11 models and keeps the one that predicts best.",
                "Designed the purchase optimizer, which turns those forecasts into purchase proposals "
                "that respect each supplier's minimum orders, pallet sizes and delivery days. Splitting "
                "the work into batches cut a nightly run from 175 to 25 minutes.",
                "Rebuilt how each night's results reach every client: about 74 data feeds that check "
                "their numbers against the source and set up new clients automatically.",
                "Built the internal tool the team uses to onboard clients and keep cloud and AI costs in "
                "check, and the company's bilingual public website with its own content editor.",
                "Set the engineering standards: about 2,500 automated tests, and releases that reach "
                "every client without downtime.",
            ],
            "stack": ["Python", "Django", "PostgreSQL", "pgvector", "Databricks", "Angular",
                      "Claude", "RAG", "OR-Tools", "HiGHS", "MLflow", "AWS"],
        },
        {
            "id": "tech-lead",
            "title": "Technical Lead",
            "dates": "Oct 2023 – Oct 2025",
            "bullets": [
                "When I took over, the original forecasting and purchasing systems kept failing. I "
                "rebuilt the platform end to end on Databricks: the average run went from about 6 hours "
                "to 1.5 hours, and it became stable enough to take on many more clients.",
                "Led a cross-functional team of up to 8 engineers (backend, frontend, full-stack, data "
                "science and machine learning), setting the technical direction, reviewing their work "
                "and mentoring them.",
            ],
            "stack": ["Databricks", "Spark", "Delta Lake", "Unity Catalog", "Python", "AWS"],
        },
        {
            "id": "founding",
            "title": "Founding Engineer",
            "dates": "Nov 2021 – Oct 2023",
            "bullets": [
                "Built the platform's core from the ground up: the backend, the web app and the cloud "
                "infrastructure on AWS.",
                "Connected it to clients' ERP systems (Sage, Business Central, SAP) through SFTP data "
                "feeds; listed on the Sage Marketplace.",
            ],
            "stack": ["Python", "Django", "Angular", "PostgreSQL", "AWS", "ERP integrations"],
        },
    ],
}

ROLES = [
    {
        "id": "inditex",
        "title": "Python Software Engineer",
        "org": "Inditex",
        "url": "https://www.inditex.com",
        "dates": "Oct 2023 – Sep 2024",
        "bullets": [
            "Built Inditex's internal strategic planning platform (Django, React, Azure).",
            "Designed the services behind it so it could grow with the department's day-to-day work.",
        ],
        "stack": ["Python", "Django", "React", "Azure"],
    },
    {
        "id": "ibm",
        "title": "Middleware & Application Operations",
        "org": "IBM",
        "url": "https://www.ibm.com",
        "dates": "Feb 2021 – Mar 2022",
        "bullets": [
            "Coordinated and ran deployments and updates for public services of the Catalan government "
            "(CTTI, Generalitat de Catalunya), such as tax and agriculture.",
            "Kept the application and web servers behind them running on Linux and Windows Server "
            "(IBM WebSphere, Oracle WebLogic, Tomcat, Apache, Nginx), so releases went out smoothly.",
        ],
        "stack": ["Linux"],
    },
    {
        "id": "dataxip",
        "title": "Software & Systems Engineer",
        "org": "Dataxip SL",
        "url": "https://dataxip.com",
        "dates": "Feb 2018 – Feb 2021",
        "bullets": [
            "Set up and ran servers, networks, security and Linux web servers, and built Python web apps.",
            "Built extensions and custom reports for Sage 50 and Sage 200, the start of my later ERP "
            "integration work.",
        ],
        "stack": ["Python", "Linux", "ERP integrations"],
    },
]

SKILLS = [
    ("Languages", ["Python", "TypeScript/JavaScript", "C/C++", "SQL", "Bash"]),
    ("Backend", ["Django", "DRF", "django-tenants", "FastAPI", "Celery", "Redis", "PostgreSQL", "pgvector"]),
    ("Data", ["Databricks", "Spark", "Delta Lake", "Unity Catalog", "Lakebase", "data pipelines", "ETL", "MLflow"]),
    ("Frontend", ["Angular (signals, zoneless)", "React", "Astro", "TanStack", "Tailwind", "ECharts"]),
    ("Cloud & DevOps", ["AWS", "Azure", "Docker", "Kubernetes", "Terraform", "GitHub Actions", "CI/CD", "Linux"]),
    ("AI & Optimization", ["Machine learning", "time-series forecasting (Prophet, SARIMAX, N-HiTS, PatchTST)",
                           "Optuna", "MIP/MILP (OR-Tools, HiGHS)", "LLM agents (Claude, tool use, RAG)"]),
    ("Architecture", ["Distributed systems", "multi-tenant SaaS", "hexagonal architecture", "ERP integrations"]),
    ("Leadership", ["Cross-functional teams of up to 8 engineers", "architecture & design reviews",
                    "technical direction", "hiring", "mentoring"]),
]

# Where each skill was used. Only places backed by the CV, the Projects page or the code itself;
# anything else stays unlinked rather than guessed.
PLACES = [
    ("valerdat", "Valerdat"),
    ("inditex", "Inditex"),
    ("ibm", "IBM"),
    ("dataxip", "Dataxip"),
    ("own", "Own projects"),
]
STACK = [
    ("Languages", [
        ("Python", ["valerdat", "inditex", "dataxip", "own"]),
        ("TypeScript", ["valerdat", "inditex"]),
        ("C/C++", ["own"]),
        ("SQL", ["valerdat"]),
        ("Bash", []),
    ]),
    ("Backend", [
        ("Django", ["valerdat", "inditex"]),
        ("DRF", ["valerdat"]),
        ("django-tenants", ["valerdat"]),
        ("PostgreSQL", ["valerdat"]),
        ("pgvector", ["valerdat"]),
        ("Redis", ["valerdat"]),
        ("FastAPI", []),
        ("Celery", []),
    ]),
    ("Data", [
        ("Databricks", ["valerdat"]),
        ("Spark", ["valerdat"]),
        ("Delta Lake", ["valerdat"]),
        ("Unity Catalog", ["valerdat"]),
        ("Lakebase", ["valerdat"]),
        ("MLflow", ["valerdat"]),
        ("Data pipelines", ["valerdat"]),
    ]),
    ("Frontend", [
        ("Angular", ["valerdat"]),
        ("React", ["valerdat", "inditex", "own"]),
        ("Astro", ["valerdat"]),
        ("TanStack", ["valerdat"]),
        ("Tailwind", ["valerdat", "own"]),
        ("ECharts", ["valerdat"]),
    ]),
    ("Cloud & DevOps", [
        ("AWS", ["valerdat"]),
        ("Azure", ["inditex"]),
        ("Docker", ["valerdat", "own"]),
        ("GitHub Actions", ["valerdat"]),
        ("Linux", ["valerdat", "ibm", "dataxip"]),
        ("Kubernetes", []),
        ("Terraform", []),
    ]),
    ("AI & Optimization", [
        ("Forecasting models", ["valerdat"]),
        ("Optuna", ["valerdat"]),
        ("OR-Tools", ["valerdat"]),
        ("HiGHS", ["valerdat"]),
        ("Claude", ["valerdat", "own"]),
        ("RAG", ["valerdat"]),
    ]),
    ("Architecture", [
        ("Multi-tenant SaaS", ["valerdat"]),
        ("Hexagonal architecture", ["valerdat"]),
        ("ERP integrations", ["valerdat", "dataxip"]),
    ]),
    ("Leadership", [
        ("Team of up to 8", ["valerdat"]),
        ("Hiring", ["valerdat"]),
        ("Mentoring", ["valerdat"]),
    ]),
]

# Before -> today, for the ledger on the home page. Same figures as the CV.
LEDGER = [
    ("Clients using the platform", "2", "50+"),
    ("Uptime", "about 50%", "99%"),
    ("Average run", "about 6 hours", "1.5 hours"),
    ("A nightly solver run", "175 minutes", "25 minutes"),
    ("Running costs", None, "almost 5× lower"),
    ("Cost of each Maat answer", None, "about 20× lower"),
]
SCALE = "About 200 TB of data, about 1 TB processed a day, about 360,000 SKUs across 160+ warehouses."

# Systems shown as sheets on the home page. Steps are plain-language and only repeat what the
# Projects page already says in public.
SYSTEMS = [
    {
        "id": "maat",
        "name": "Maat, the AI agent",
        "size": "wide",
        "what": "Buyers ask it questions in plain language; it looks into their data, explains what's "
                "going on and suggests changes that only apply once they approve them.",
        "result": "Each answer about 20 times cheaper",
        "steps": [
            "A buyer asks a question in plain language.",
            "A lead agent plans the answer and sends helpers to fetch what it needs.",
            "The helpers use about 50 tools, all read-only over that client's own data.",
            "The answer streams back as it is written, with charts when they help.",
            "Any change is a proposal: nothing applies until the buyer approves it.",
        ],
    },
    {
        "id": "forecast",
        "name": "Demand forecasting",
        "size": "small",
        "what": "For every product and warehouse it tries 11 models and keeps the one that predicts best.",
        "result": "11 models compared per product",
        "steps": [
            "Sales history arrives from the client's ERP every night.",
            "Each product and warehouse is tested against 11 forecasting models.",
            "The winner has to pass sanity checks against the real history.",
            "Only products whose demand has changed get retrained.",
            "The forecast is the starting point for every purchase.",
        ],
    },
    {
        "id": "optimizer",
        "name": "Purchase optimizer",
        "size": "wide",
        "what": "Turns forecasts into purchase proposals that respect each supplier's minimum orders, "
                "pallet sizes and delivery days.",
        "result": "A nightly run cut from 175 to 25 minutes",
        "steps": [
            "Rules work out what each product needs and when.",
            "A warehouse plan shares out storage space and budget.",
            "Per supplier, orders respect minimums, pallets and delivery days.",
            "The result is loaded into trucks and shown as a proposal.",
            "New versions are tested against the previous one on real data first.",
        ],
    },
    {
        "id": "feeds",
        "name": "The nightly hand-off",
        "size": "small",
        "what": "About 74 data feeds that check their numbers against the source and set up new "
                "clients automatically.",
        "result": "Every client's numbers checked each night",
        "steps": [
            "The night's results are ready in the data platform.",
            "About 74 feeds publish them into each client's own database.",
            "Each feed checks its numbers against the source.",
            "A new client is set up automatically on its first run.",
        ],
    },
    {
        "id": "rebuild",
        "name": "The rebuild",
        "size": "small",
        "what": "Rebuilt the platform end to end when the original systems kept failing.",
        "result": "Runs from about 6 hours to 1.5",
        "steps": [
            "The original forecasting and purchasing systems kept failing.",
            "I rebuilt the platform end to end on Databricks.",
            "The average run went from about 6 hours to 1.5 hours.",
            "Uptime went from about 50% to 99%.",
        ],
    },
    {
        "id": "console",
        "name": "Console and website",
        "size": "wide",
        "what": "The internal tool the team uses to onboard clients and keep cloud and AI costs in "
                "check, and the bilingual public website with its own content editor.",
        "result": "Onboarding and costs in one place",
        "steps": [
            "The team onboards a new client from one screen.",
            "Cloud and AI costs are tracked per client.",
            "The public website runs in Spanish and English.",
            "Its content is edited in its own editor, served by the same backend.",
        ],
    },
]

FEATURED_PROJECTS = [
    ("Windows kernel drivers", "https://github.com/zabbix-byte/ztdriver",
     "Low-level Windows drivers in C++, exploring how programs talk to the operating system's kernel."),
    ("vigilNT", "https://github.com/zabbix-byte/vigilNT",
     "A Windows 11 service in Rust where a neural network manages processes and memory, within safety "
     "limits it can't override (in progress)."),
    ("PyPulse", "https://github.com/zabbix-byte/PyPulse",
     "Open-source framework for desktop apps with a Python backend and a web interface, published on PyPI."),
    ("cefpythonX", "https://github.com/zabbix-byte/cefpythonX",
     "Fork of cefpython, which embeds the Chromium browser in Python apps, updated for Python 3.10–3.13."),
]

EDUCATION = "B.Sc. Computer Science, The Open University (in progress)"
LANGUAGES = [("Romanian", "Native"), ("Spanish", "Bilingual / Native"), ("English", "Full Professional Proficiency")]
COURSES = "Platzi courses: Python, C++, AWS, FastAPI"


def all_bullets():
    """Every experience bullet, in CV order (used by the alignment test)."""
    bullets = list(VALERDAT["overview"])
    for stage in VALERDAT["stages"]:
        bullets += stage["bullets"]
    for role in ROLES:
        bullets += role["bullets"]
    return bullets
