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
# Site only: what the highlighter draws on the hero once the name has set.
TAGLINE_MARK = "where technology is going"
LOCATION = "Barcelona, Spain"
WORK_MODE = "Remote, open to relocation"
EMAIL = "zabbix@ztrunk.space"
LINKEDIN = "https://www.linkedin.com/in/zabbix-byte/"
GITHUB = "https://github.com/zabbix-byte"

PROFILE = [
    "I'm a software engineer who leads teams and still writes code every day. I've been programming "
    "for over 13 years, eight of them professionally, and I work across the whole stack: backends, "
    "data pipelines, machine learning, optimization and cloud infrastructure.",
    "I started by taking apart how Windows works on the inside, and I still write kernel drivers in "
    "my own time. At work I've kept public services running at IBM, built a planning platform at "
    "Inditex, and at Valerdat went from founding engineer to CTO, leading a team of up to 8 engineers.",
]
# Site only: each employer in the profile behind its own pen, the colours the home chapter and
# the inner pages use for it.
PROFILE_MARKS = [
    ("kept public services running at IBM", "ibm"),
    ("built a planning platform at Inditex", "inditex"),
    ("at Valerdat went from founding engineer to CTO", "valerdat"),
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
    # Site only: the phrase each block puts behind the highlighter (one per role or stage).
    "mark": "from 2 companies to more than 50 enterprise B2B clients",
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
            "mark": "about 20 times cheaper",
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
            "mark": "from about 6 hours to 1.5 hours",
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
            "mark": "from the ground up",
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
        "mark": "internal strategic planning platform",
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
        "mark": "public services of the Catalan government",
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
        "mark": "the start of my later ERP integration work",
        "bullets": [
            "Installed and configured physical servers and networks, from CGNAT to on-site MikroTik "
            "routers, looked after security and Linux web servers, and built Python web apps.",
            "Built extensions and custom reports for Sage 50 and Sage 200, the start of my later ERP "
            "integration work.",
        ],
        "stack": ["Python", "Linux", "Networking", "ERP integrations"],
        # Site only (the experience page), not the PDF. Made by docs/brand-src/build_prints.py.
        "photos": [
            {
                "src": "img/prints/dataxip-rack",
                "alt": "A rack server on a meeting table, next to its box and rails",
                "caption": "A new HPE rack server, out of the box. 2020",
            },
            {
                "src": "img/prints/dataxip-nas",
                "alt": "An HP ProLiant MicroServer with its door open and four drive bays",
                "caption": "An HP MicroServer, set up as a NAS. 2021",
            },
        ],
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
        ("Networking", ["dataxip"]),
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

# Site only: the words inside the drawing beside each step of the pipeline on the Projects page
# (templates/partials/pipeline/). Short labels; the numbers are the ones the steps give.
PIPELINE_ART = {
    "rules": {"client": "Client", "rules": "rules and constraints", "schema": "own schema"},
    "ingest": {"sftp": "SFTP", "validate": "validate", "apply": "apply rules", "features": "features"},
    "forecast": {"history": "history", "models": "11 models", "best": "best fit"},
    "optimizer": {"need": "need", "minimum": "minimum order", "pallets": "pallets", "days": "delivery days"},
    "platform": {"night": "each night", "contracts": "74 contracts", "checked": "checked", "schemas": "one schema per client"},
    "agents": {"question": "question", "lead": "lead agent", "helpers": "helpers", "tools": "about 50 tools",
               "proposal": "proposed change", "approve": "approve"},
}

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

# The PDF's Featured Projects. Game internals stay off the PDF; the site shows them (INTERNALS).
FEATURED_PROJECTS = [
    ("Windows kernel drivers", "https://github.com/zabbix-byte/ztdriver",
     "A kernel-mode driver in C++ with a user-mode library: it attaches to a process, finds its modules "
     "and reads or writes its memory through IOCTL requests."),
    ("PyPulse", "https://github.com/zabbix-byte/PyPulse",
     "Open-source framework for desktop apps with a Python backend and a web interface, published on PyPI."),
    ("real-tars", "https://github.com/zabbix-byte/real-tars",
     "A walking robot that sees and talks through an AI agent (ESP32-S3, Radxa)."),
]

# Site only. Work I'm proud of, oldest first; the home page tells it as a pinned story and the
# field draws one picture per step (servers, a plan, uptime, a conversation).
ACHIEVEMENTS = [
    {
        "where": "IBM",
        "title": "Keeping public services running",
        "text": "I coordinated and ran the releases of public services for the Catalan government, such "
                "as tax and agriculture, and kept the application and web servers behind them running "
                "on Linux and Windows Server.",
        "machine": "WebSphere  WebLogic  Tomcat  Apache  Nginx",
    },
    {
        "where": "Inditex",
        "title": "A planning platform for Inditex",
        "text": "I built Inditex's internal strategic planning platform with Django, React and Azure, and "
                "designed the services behind it so it could grow with the department's day-to-day work.",
        "machine": "",
    },
    {
        "where": "Valerdat, technical lead",
        "title": "Making a failing platform reliable",
        "text": "When I took over, the original forecasting and purchasing systems kept failing. I rebuilt "
                "the platform end to end: uptime went from about 50% to 99%, the average run from about "
                "6 hours to 1.5, and it grew from 2 clients to more than 50.",
        "machine": "uptime   ~50%  >  99%",
    },
    {
        "where": "Valerdat, CTO",
        "title": "Purchasing that buyers build and automate with AI",
        "text": "I designed and built Maat, an AI agent that works side by side with the platform's "
                "optimization algorithms, its machine learning models and about 200 TB of data. With it, "
                "buyers build their own purchasing process in plain language and then automate it; "
                "nothing changes until they approve it. I made each answer about 20 times cheaper.",
        "machine": "cost per answer   ~20x lower",
    },
]

# Site only: how I started, and what I still do in my own time. Facts come from each repo's code.
INTERNALS_INTRO = (
    "Game cheats are where it started: I began reading game memory with Cheat Engine and kept going "
    "as anti-cheat protections got harder. Kernel drivers, hooks, DLL injection, overlays and memory "
    "reading are still what I do in my own time, and they shape how I think about the systems I build "
    "at work."
)
INTERNALS = [
    {
        "id": "driver",
        "name": "A Windows kernel driver",
        "url": "https://github.com/zabbix-byte/ztdriver",
        "size": "wide",
        "what": "A kernel-mode driver in C++ with a small user-mode library: attach to a process, find "
                "its modules, and read or write its memory through IOCTL requests.",
        "tag": "Kernel mode, C++",
        "steps": [
            "The driver is mapped into the kernel and creates a device.",
            "A user-mode program sends it requests (IOCTL) through that device.",
            "The driver attaches to the target process and finds its modules.",
            "It reads or writes that process's memory and returns the result.",
        ],
    },
    {
        "id": "overlay",
        "name": "An overlay on top of any window",
        "url": "https://github.com/zabbix-byte/ztui",
        "size": "small",
        "what": "Draws on top of another app with DirectX 11 and an ImGui menu, fed by the kernel driver.",
        "tag": "DirectX 11, ImGui",
        "steps": [
            "A transparent window stays on top of the target.",
            "Clicks pass through it unless the menu is open.",
            "Each frame it reads the target's state through the driver.",
            "ImGui draws the menu and the overlay with DirectX 11.",
        ],
    },
    {
        "id": "esp",
        "name": "An OpenGL overlay",
        "url": "https://github.com/zabbix-byte/esp-opengl-csgo",
        "size": "small",
        "what": "Follows chains of pointers through another process's memory and draws what it finds "
                "on a click-through OpenGL window.",
        "tag": "C++, OpenGL",
        "steps": [
            "A transparent, click-through window covers the screen.",
            "The tool finds the target's module in memory.",
            "It follows pointer chains to the values it needs.",
            "It draws them with OpenGL every frame.",
        ],
    },
    {
        "id": "injector",
        "name": "DLL injection, from Python",
        "url": "https://github.com/zabbix-byte/zt_cs_cheat",
        "size": "wide",
        "what": "A Python tool that loads a DLL into another running process, and reads its memory using "
                "the game's own table of offsets.",
        "tag": "Python, Win32 API",
        "steps": [
            "Open the target process.",
            "Reserve memory inside it and write the DLL's path there.",
            "Start a thread in the target that calls LoadLibrary.",
            "The DLL now runs inside the other process.",
        ],
    },
]
# Site only: how I got here, in short. Positive and plain; no ages, no money, no internal history.
STORY = [
    "I got my first computer when I was eight, and the first thing I did was take it apart to see how "
    "it worked. As a teenager I was building PCs, installing operating systems, running game servers "
    "and writing my first tools, game cheats among them. That's where my interest in how software "
    "works on the inside, and in security, began.",
    "My first job in IT, in 2018, was as a systems administrator at Dataxip. I installed and configured "
    "physical servers, and networks too, from setting up CGNAT to putting in a MikroTik router on site. "
    "I was curious about ERP systems and programming, so I convinced my boss to let me do both, and I "
    "ended up building Python apps and Sage extensions as well. That was the start of the ERP work I "
    "went on to do at Valerdat.",
    "In 2021 came IBM, my first job at a large company and my first fully remote one. I loved the way "
    "they worked. I kept public services running for the Catalan government, such as tax and "
    "agriculture, and that context showed me how much what we were doing mattered. Later I spent a "
    "year at Inditex, building an internal planning platform. Seeing a company of that size from the "
    "inside, and building a tool for a department's day-to-day work, taught me to design for the way "
    "people really work and to leave room to grow.",
    "Since the end of 2021 I've been at Valerdat, which helps companies decide what to buy, and how "
    "much, for each of their warehouses. I started as founding engineer, building its platform from "
    "the first lines. As technical lead I rebuilt it the way I believed it should be built, and it "
    "grew from 2 clients to more than 50. Today I'm the CTO, and I'm building Maat, an AI agent with "
    "which buyers set up their purchasing in plain language and then automate it.",
    "I started a Computer Science degree with The Open University, but with all of this there wasn't "
    "enough time for it, so I've put it on hold. For now I'm studying for two certifications: "
    "Databricks Data Engineer Professional and AWS Solutions Architect Professional.",
]
# Site only: the phrase the story puts behind the highlighter.
STORY_MARK = "take it apart to see how it worked"
OUTSIDE = (
    "Outside work: building my own circuits, video games and the communities around them on Discord, "
    "and above all, time with my family."
)
# Site only, beside OUTSIDE on the home page. Made by docs/brand-src/build_prints.py.
OUTSIDE_PHOTO = {
    "src": "img/prints/home-rig",
    "width": 720,
    "height": 1066,
    "alt": "An empty server rack at home, by a window, with crypto mining rigs on the desk beside it",
    "caption": "Setting up a rack at home for my crypto mining rigs. 2022",
}

ALSO = ("PyPulse", "https://github.com/zabbix-byte/PyPulse",
        "an open-source framework for desktop apps with a Python backend, published on PyPI")

EDUCATION = "B.Sc. Computer Science, The Open University (on hold)"
CERTIFICATIONS = [
    "Databricks Certified Data Engineer Professional (in progress)",
    "AWS Certified Solutions Architect – Professional (in progress)",
]
LANGUAGES = [("Romanian", "Native"), ("Spanish", "Bilingual / Native"), ("English", "Full Professional Proficiency")]
COURSES = (
    "29 courses on Platzi, 2020 to 2023: Python, Django, Flask, FastAPI, C, C++, SQL, AWS, Azure, "
    "Google Cloud, Linux, Jenkins, Git"
)
# The education page lists them by topic (from platzi.com/p/zabbix; five English courses not listed).
PLATZI = {
    "url": "https://platzi.com/p/zabbix/",
    "count": 29,
    "years": "2020 to 2023",
    "topics": [
        ("Programming", "Python (five courses, from the basics to pip and virtual environments, plus a "
                        "CRUD app), Django, Flask, FastAPI, C, C++ and object-oriented C++, object-oriented "
                        "programming, computational thinking and algorithmic complexity"),
        ("Data", "Database fundamentals, SQL and MySQL"),
        ("Cloud and operations", "AWS, Azure IaaS, Google Cloud Platform, Linux server administration, the "
                                 "command line, Jenkins, Git and GitHub"),
    ],
}


def all_bullets():
    """Every experience bullet, in CV order (used by the alignment test)."""
    bullets = list(VALERDAT["overview"])
    for stage in VALERDAT["stages"]:
        bullets += stage["bullets"]
    for role in ROLES:
        bullets += role["bullets"]
    return bullets
