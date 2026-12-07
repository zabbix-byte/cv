"""Romanian translation of cv/content.py, for the site and the PDF. Same names and shape as the English; cv/translation_check.py checks it."""

NAME = "Vasile Ovidiu Ichim"
HEADLINE = "Inginerie software și conducere tehnică"
HEADLINE_FOCUS = "platforme de date la scară mare și AI"
# Site only: the PDF keeps HEADLINE_FOCUS, which is what ATS filters look for.
TAGLINE = "Mă pasionează încotro merge tehnologia și am grijă cum ajunge acolo."
# Site only: what the highlighter draws on the hero once the name has set.
TAGLINE_MARK = "încotro merge tehnologia"
LOCATION = "Barcelona, Spania"
WORK_MODE = "La distanță, cu posibilitate de relocare"
EMAIL = "zabbix@ztrunk.space"
LINKEDIN = "https://www.linkedin.com/in/zabbix-byte/"
GITHUB = "https://github.com/zabbix-byte"

PROFILE = [
    "Conduc echipe de ingineri și continui să scriu cod în fiecare zi. Programez de peste 13 ani, "
    "dintre care opt în mod profesionist, și lucrez pe toate nivelurile: backend, pipeline-uri de date, "
    "machine learning, optimizare și infrastructură cloud.",
    "Am început prin a desface pe bucăți felul în care funcționează Windows pe dinăuntru și încă scriu "
    "drivere de kernel în timpul liber. La muncă am ținut în funcțiune servicii publice la IBM, am "
    "construit o platformă de planificare la Inditex, iar la Valerdat am trecut de la Founding Engineer "
    "la CTO, conducând o echipă de până la 8 ingineri.",
]
# Site only: each employer in the profile behind its own pen, the colours the home chapter and
# the inner pages use for it.
PROFILE_MARKS = [
    ("am ținut în funcțiune servicii publice la IBM", "ibm"),
    ("am construit o platformă de planificare la Inditex", "inditex"),
    ("la Valerdat am trecut de la Founding Engineer la CTO", "valerdat"),
]

PRESS = [
    ("VIA Empresa",
     "https://www.viaempresa.cat/es/empresa/como-inteligencia-artificial-redefine-cadena-suministro-caso-valerdat_2202088_102.html",
     "Cum redefinește inteligența artificială lanțul de aprovizionare"),
    ("valerdat.com/casosdeexito", "https://valerdat.com/casosdeexito", "Studii de caz ale clienților"),
]

VALERDAT = {
    "org": "Valerdat",
    "url": "https://valerdat.com",
    "dates": "nov. 2021 – prezent",
    # Site only: the phrase each block puts behind the highlighter (one per role or stage).
    "mark": "de la 2 companii la peste 50 de clienți corporativi B2B",
    # Whole-tenure results sit under the company, so they don't read as CTO-only.
    "overview": [
        "Conduc platforma din prima mea zi ca Tech Lead și am dus-o de la 2 companii la peste 50 de "
        "clienți corporativi B2B. Astăzi gestionează circa 200 TB de date și procesează circa 1 TB pe zi.",
        "Am făcut-o fiabilă și mai ieftină de operat: disponibilitatea a crescut de la circa 50% la 99%, "
        "iar costurile de operare au scăzut de aproape cinci ori.",
    ],
    "stages": [
        {
            "id": "cto",
            "title": "Chief Technology Officer",
            "dates": "oct. 2025 – prezent",
            "mark": "de circa 20 de ori mai ieftin",
            "bullets": [
                "Conduc partea tehnologică a companiei (arhitectură, cloud, securitate, angajări în "
                "echipa tehnică) și scriu în continuare cod la părțile cele mai dificile.",
                "Am proiectat și construit Maat, agentul AI din platformă. Achizitorii îi pun întrebări "
                "în limbaj natural; el le analizează datele, explică ce se întâmplă și propune schimbări "
                "care se aplică doar după ce ei le aprobă. Am făcut, de asemenea, fiecare răspuns de "
                "circa 20 de ori mai ieftin.",
                "Am proiectat sistemul de machine learning care face prognoza cererii: pentru fiecare "
                "produs și depozit încearcă 11 modele și îl păstrează pe cel care prezice cel mai bine.",
                "Am proiectat optimizatorul de achiziții, care transformă aceste prognoze în propuneri "
                "de achiziție ce respectă comenzile minime, dimensiunile de palet și zilele de livrare "
                "ale fiecărui furnizor. Împărțirea muncii în loturi a redus o rulare de noapte de la "
                "175 la 25 de minute.",
                "Am refăcut felul în care rezultatele fiecărei nopți ajung la fiecare client: circa 74 "
                "de fluxuri de date care își compară cifrele cu sursa și configurează automat clienții noi.",
                "Am construit instrumentul intern cu care echipa adaugă clienți noi pe platformă și ține "
                "sub control costurile de cloud și AI, precum și site-ul public bilingv al companiei, cu "
                "propriul editor de conținut.",
                "Am stabilit standardele de inginerie: circa 2.500 de teste automate și lansări care "
                "ajung la toți clienții fără întreruperi în funcționare.",
            ],
            "stack": ["Python", "Django", "PostgreSQL", "pgvector", "Databricks", "Angular",
                      "Claude", "RAG", "OR-Tools", "HiGHS", "MLflow", "AWS"],
        },
        {
            "id": "tech-lead",
            "title": "Technical Lead",
            "dates": "oct. 2023 – oct. 2025",
            "mark": "de la circa 6 ore la 1,5 ore",
            "bullets": [
                "Când am preluat ștafeta, sistemele inițiale de prognoză și de achiziții cădeau întruna. "
                "Am reconstruit platforma de la un capăt la altul pe Databricks: rularea medie a scăzut "
                "de la circa 6 ore la 1,5 ore, iar platforma a devenit destul de stabilă încât să poată "
                "primi mult mai mulți clienți.",
                "Am condus o echipă multidisciplinară de până la 8 ingineri (backend, frontend, "
                "full-stack, data science și machine learning): am stabilit direcția tehnică, le-am "
                "revizuit munca și i-am îndrumat.",
            ],
            "stack": ["Databricks", "Spark", "Delta Lake", "Unity Catalog", "Python", "AWS"],
        },
        {
            "id": "founding",
            "title": "Founding Engineer",
            "dates": "nov. 2021 – oct. 2023",
            "mark": "de la zero",
            "bullets": [
                "Am construit de la zero nucleul platformei: backend-ul, aplicația web și infrastructura "
                "cloud pe AWS.",
                "Am conectat-o la sistemele ERP ale clienților (Sage, Business Central, SAP) prin fluxuri "
                "de date SFTP; platforma este listată pe Sage Marketplace.",
            ],
            "stack": ["Python", "Django", "Angular", "PostgreSQL", "AWS", "Integrări ERP"],
        },
    ],
}

ROLES = [
    {
        "id": "inditex",
        "title": "Python Software Engineer",
        "org": "Inditex",
        "url": "https://www.inditex.com",
        "dates": "oct. 2023 – sept. 2024",
        "mark": "platforma internă de planificare strategică",
        "bullets": [
            "Am construit platforma internă de planificare strategică a Inditex (Django, React, Azure).",
            "Am proiectat serviciile din spatele ei astfel încât să poată crește odată cu munca de zi "
            "cu zi a departamentului.",
        ],
        "stack": ["Python", "Django", "React", "Azure"],
    },
    {
        "id": "ibm",
        "title": "Middleware & Application Operations",
        "org": "IBM",
        "url": "https://www.ibm.com",
        "dates": "feb. 2021 – mar. 2022",
        "mark": "servicii publice ale guvernului catalan",
        "bullets": [
            "Am coordonat și am executat puneri în producție și actualizări pentru servicii publice ale "
            "guvernului catalan (CTTI, Generalitat de Catalunya), din domenii precum fiscalitatea și "
            "agricultura.",
            "Am ținut în funcțiune serverele de aplicații și serverele web din spatele lor, pe Linux și "
            "Windows Server (IBM WebSphere, Oracle WebLogic, Tomcat, Apache, Nginx), ca lansările să "
            "decurgă fără probleme.",
        ],
        "stack": ["Linux"],
    },
    {
        "id": "dataxip",
        "title": "Software & Systems Engineer",
        "org": "Dataxip SL",
        "url": "https://dataxip.com",
        "dates": "feb. 2018 – feb. 2021",
        "mark": "începutul muncii mele ulterioare cu integrări ERP",
        "bullets": [
            "Am instalat și configurat servere fizice și rețele, de la configurarea CGNAT până la "
            "montarea routerelor MikroTik la fața locului. M-am ocupat de securitate și de servere web "
            "Linux și am construit aplicații web în Python.",
            "Am construit extensii și rapoarte personalizate pentru Sage 50 și Sage 200, începutul "
            "muncii mele ulterioare cu integrări ERP.",
        ],
        "stack": ["Python", "Linux", "Rețele", "Integrări ERP"],
        # Site only (the experience page), not the PDF. Made by docs/brand-src/build_prints.py.
        "photos": [
            {
                "src": "img/prints/dataxip-rack",
                "alt": "Un server rack pe o masă de ședințe, lângă cutia și șinele lui",
                "caption": "Un server rack HPE nou, abia scos din cutie. 2020",
            },
            {
                "src": "img/prints/dataxip-nas",
                "alt": "Un HP ProLiant MicroServer cu ușa deschisă și patru locașuri pentru discuri",
                "caption": "Un HP MicroServer, configurat ca NAS. 2021",
            },
        ],
    },
]

SKILLS = [
    ("Limbaje", ["Python", "TypeScript/JavaScript", "C/C++", "SQL", "Bash"]),
    ("Backend", ["Django", "DRF", "django-tenants", "FastAPI", "Celery", "Redis", "PostgreSQL", "pgvector"]),
    ("Date", ["Databricks", "Spark", "Delta Lake", "Unity Catalog", "Lakebase", "pipeline-uri de date", "ETL", "MLflow"]),
    ("Frontend", ["Angular (signals, zoneless)", "React", "Astro", "TanStack", "Tailwind", "ECharts"]),
    ("Cloud și DevOps", ["AWS", "Azure", "Docker", "Kubernetes", "Terraform", "GitHub Actions", "CI/CD", "Linux"]),
    ("AI și optimizare", ["Machine learning", "prognoză pe serii temporale (Prophet, SARIMAX, N-HiTS, PatchTST)",
                          "Optuna", "MIP/MILP (OR-Tools, HiGHS)", "agenți LLM (Claude, tool use, RAG)"]),
    ("Arhitectură", ["Sisteme distribuite", "SaaS multi-tenant", "arhitectură hexagonală", "integrări ERP"]),
    ("Conducere", ["Echipe multidisciplinare de până la 8 ingineri", "revizuiri de arhitectură și design",
                   "direcție tehnică", "angajări", "mentorat"]),
]

# Where each skill was used. Only places backed by the CV, the Projects page or the code itself;
# anything else stays unlinked rather than guessed.
PLACES = [
    ("valerdat", "Valerdat"),
    ("inditex", "Inditex"),
    ("ibm", "IBM"),
    ("dataxip", "Dataxip"),
    ("own", "Proiecte proprii"),
]
STACK = [
    ("Limbaje", [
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
    ("Date", [
        ("Databricks", ["valerdat"]),
        ("Spark", ["valerdat"]),
        ("Delta Lake", ["valerdat"]),
        ("Unity Catalog", ["valerdat"]),
        ("Lakebase", ["valerdat"]),
        ("MLflow", ["valerdat"]),
        ("Pipeline-uri de date", ["valerdat"]),
    ]),
    ("Frontend", [
        ("Angular", ["valerdat"]),
        ("React", ["valerdat", "inditex", "own"]),
        ("Astro", ["valerdat"]),
        ("TanStack", ["valerdat"]),
        ("Tailwind", ["valerdat", "own"]),
        ("ECharts", ["valerdat"]),
    ]),
    ("Cloud și DevOps", [
        ("AWS", ["valerdat"]),
        ("Azure", ["inditex"]),
        ("Docker", ["valerdat", "own"]),
        ("GitHub Actions", ["valerdat"]),
        ("Linux", ["valerdat", "ibm", "dataxip"]),
        ("Rețele", ["dataxip"]),
        ("Kubernetes", []),
        ("Terraform", []),
    ]),
    ("AI și optimizare", [
        ("Modele de prognoză", ["valerdat"]),
        ("Optuna", ["valerdat"]),
        ("OR-Tools", ["valerdat"]),
        ("HiGHS", ["valerdat"]),
        ("Claude", ["valerdat", "own"]),
        ("RAG", ["valerdat"]),
    ]),
    ("Arhitectură", [
        ("SaaS multi-tenant", ["valerdat"]),
        ("Arhitectură hexagonală", ["valerdat"]),
        ("Integrări ERP", ["valerdat", "dataxip"]),
    ]),
    ("Conducere", [
        ("Echipă de până la 8", ["valerdat"]),
        ("Angajări", ["valerdat"]),
        ("Mentorat", ["valerdat"]),
    ]),
]

# Before -> today, for the ledger on the home page. Same figures as the CV.
LEDGER = [
    ("Clienți care folosesc platforma", "2", "50+"),
    ("Disponibilitate", "circa 50%", "99%"),
    ("Durata medie a unei rulări", "circa 6 ore", "1,5 ore"),
    ("O rulare de noapte a solverului", "175 de minute", "25 de minute"),
    ("Costuri de operare", None, "de aproape 5× mai mici"),
    ("Costul fiecărui răspuns Maat", None, "de circa 20× mai mic"),
]
SCALE = "Circa 200 TB de date, circa 1 TB procesat pe zi, circa 360.000 de SKU-uri în peste 160 de depozite."

# Site only: the words inside the drawing beside each step of the pipeline on the Projects page
# (templates/partials/pipeline/). Short labels; the numbers are the ones the steps give.
PIPELINE_ART = {
    "rules": {"client": "Client", "rules": "reguli și constrângeri", "schema": "schemă proprie"},
    "ingest": {"sftp": "SFTP", "validate": "validare", "apply": "aplicare reguli", "features": "variabile"},
    "forecast": {"history": "istoric", "models": "11 modele", "best": "cel mai potrivit"},
    "optimizer": {"need": "necesar", "minimum": "comandă minimă", "pallets": "paleți", "days": "zile de livrare"},
    "platform": {"night": "în fiecare noapte", "contracts": "74 de contracte", "checked": "verificat", "schemas": "o schemă per client"},
    "agents": {"question": "întrebare", "lead": "agent principal", "helpers": "auxiliari", "tools": "circa 50 de instrumente",
               "proposal": "modificare propusă", "approve": "aprobați"},
}

# Systems shown as sheets on the home page. Steps are plain-language and only repeat what the
# Projects page already says in public.
SYSTEMS = [
    {
        "id": "maat",
        "name": "Maat, agentul AI",
        "size": "wide",
        "what": "Achizitorii îi pun întrebări în limbaj natural; el le analizează datele, explică ce se "
                "întâmplă și propune schimbări care se aplică doar după ce ei le aprobă.",
        "result": "Fiecare răspuns, de circa 20 de ori mai ieftin",
        "steps": [
            "Un achizitor pune o întrebare în limbaj natural.",
            "Un agent principal planifică răspunsul și trimite asistenți să aducă ce îi trebuie.",
            "Asistenții folosesc circa 50 de instrumente, toate doar în citire, pe datele proprii ale "
            "acelui client.",
            "Răspunsul apare pe măsură ce este scris, cu grafice atunci când ajută.",
            "Orice schimbare este o propunere: nu se aplică nimic până nu o aprobă achizitorul.",
        ],
    },
    {
        "id": "forecast",
        "name": "Prognoza cererii",
        "size": "small",
        "what": "Pentru fiecare produs și depozit încearcă 11 modele și îl păstrează pe cel care prezice "
                "cel mai bine.",
        "result": "11 modele comparate pentru fiecare produs",
        "steps": [
            "Istoricul vânzărilor vine în fiecare noapte din ERP-ul clientului.",
            "Fiecare produs și depozit este testat cu 11 modele de prognoză.",
            "Câștigătorul trebuie să treacă verificări de bun-simț față de istoricul real.",
            "Se reantrenează doar produsele a căror cerere s-a schimbat.",
            "Prognoza este punctul de plecare pentru fiecare achiziție.",
        ],
    },
    {
        "id": "optimizer",
        "name": "Optimizatorul de achiziții",
        "size": "wide",
        "what": "Transformă prognozele în propuneri de achiziție care respectă comenzile minime, "
                "dimensiunile de palet și zilele de livrare ale fiecărui furnizor.",
        "result": "O rulare de noapte redusă de la 175 la 25 de minute",
        "steps": [
            "Niște reguli stabilesc de ce are nevoie fiecare produs și când.",
            "Un plan la nivel de depozit împarte spațiul de depozitare și bugetul.",
            "Pentru fiecare furnizor, comenzile respectă cantitățile minime, paleții și zilele de livrare.",
            "Rezultatul este încărcat în camioane și afișat ca propunere.",
            "Versiunile noi sunt testate mai întâi față de cea anterioară, pe date reale.",
        ],
    },
    {
        "id": "feeds",
        "name": "Transferul de noapte",
        "size": "small",
        "what": "Circa 74 de fluxuri de date care își compară cifrele cu sursa și configurează automat "
                "clienții noi.",
        "result": "Cifrele fiecărui client, verificate în fiecare noapte",
        "steps": [
            "Rezultatele nopții sunt gata în platforma de date.",
            "Circa 74 de fluxuri le publică în baza de date proprie a fiecărui client.",
            "Fiecare flux își compară cifrele cu sursa.",
            "Un client nou este configurat automat la prima rulare.",
        ],
    },
    {
        "id": "rebuild",
        "name": "Reconstrucția",
        "size": "small",
        "what": "Am reconstruit platforma de la un capăt la altul când sistemele inițiale cădeau întruna.",
        "result": "Rulări de la circa 6 ore la 1,5",
        "steps": [
            "Sistemele inițiale de prognoză și de achiziții cădeau întruna.",
            "Am reconstruit platforma de la un capăt la altul pe Databricks.",
            "Rularea medie a scăzut de la circa 6 ore la 1,5 ore.",
            "Disponibilitatea a crescut de la circa 50% la 99%.",
        ],
    },
    {
        "id": "console",
        "name": "Consola și site-ul",
        "size": "wide",
        "what": "Instrumentul intern cu care echipa adaugă clienți noi pe platformă și ține sub control "
                "costurile de cloud și AI, plus site-ul public bilingv, cu propriul editor de conținut.",
        "result": "Clienții noi și costurile, într-un singur loc",
        "steps": [
            "Echipa adaugă un client nou dintr-un singur ecran.",
            "Costurile de cloud și AI sunt urmărite pentru fiecare client.",
            "Site-ul public funcționează în spaniolă și engleză.",
            "Conținutul lui se editează în propriul editor, servit de același backend.",
        ],
    },
]

# The PDF's Featured Projects. Game internals stay off the PDF; the site shows them (INTERNALS).
FEATURED_PROJECTS = [
    ("Drivere de kernel pentru Windows", "https://github.com/zabbix-byte/ztdriver",
     "Un driver în modul kernel, scris în C++, cu o bibliotecă în modul utilizator: se atașează la un "
     "proces, îi găsește modulele și îi citește sau îi scrie memoria prin cereri IOCTL."),
    ("PyPulse", "https://github.com/zabbix-byte/PyPulse",
     "Framework open-source pentru aplicații desktop cu backend în Python și interfață web, publicat pe PyPI."),
    ("real-tars", "https://github.com/zabbix-byte/real-tars",
     "Un robot pe picioare, care vede și vorbește printr-un agent AI (ESP32-S3, Radxa)."),
]

# Site only. Work I'm proud of, oldest first; the home page tells it as a pinned story and the
# field draws one picture per step (servers, a plan, uptime, a conversation).
ACHIEVEMENTS = [
    {
        "where": "IBM",
        "title": "Menținerea serviciilor publice în funcțiune",
        "text": "Am coordonat și am executat lansările serviciilor publice ale guvernului catalan, din "
                "domenii precum fiscalitatea și agricultura, și am ținut în funcțiune serverele de "
                "aplicații și serverele web din spatele lor, pe Linux și Windows Server.",
        "machine": "WebSphere  WebLogic  Tomcat  Apache  Nginx",
    },
    {
        "where": "Inditex",
        "title": "O platformă de planificare pentru Inditex",
        "text": "Am construit platforma internă de planificare strategică a Inditex cu Django, React și "
                "Azure și am proiectat serviciile din spatele ei astfel încât să poată crește odată cu "
                "munca de zi cu zi a departamentului.",
        "machine": "",
    },
    {
        "where": "Valerdat, Tech Lead",
        "title": "De la o platformă care cădea la una fiabilă",
        "text": "Când am preluat ștafeta, sistemele inițiale de prognoză și de achiziții cădeau întruna. "
                "Am reconstruit platforma de la un capăt la altul: disponibilitatea a crescut de la circa "
                "50% la 99%, rularea medie a scăzut de la circa 6 ore la 1,5, iar numărul de clienți a "
                "crescut de la 2 la peste 50.",
        "machine": "disponibilitate   ~50%  >  99%",
    },
    {
        "where": "Valerdat, CTO",
        "title": "Procesul de achiziții, construit și automatizat de achizitori cu AI",
        "text": "Am proiectat și construit Maat, un agent AI care lucrează alături de algoritmii de "
                "optimizare ai platformei, de modelele ei de machine learning și de circa 200 TB de date. "
                "Cu el, achizitorii își construiesc propriul proces de achiziții în limbaj natural și apoi "
                "îl automatizează; nimic nu se schimbă până nu îl aprobă ei. Am făcut fiecare răspuns de "
                "circa 20 de ori mai ieftin.",
        "machine": "cost pe răspuns   ~20x mai mic",
    },
]

# Site only: how I started, and what I still do in my own time. Facts come from each repo's code.
INTERNALS_INTRO = (
    "Totul a pornit de la cheat-urile pentru jocuri: am început să citesc memoria jocurilor cu Cheat "
    "Engine și am continuat pe măsură ce protecțiile anti-cheat deveneau tot mai dure. Driverele de "
    "kernel, hook-urile, injectarea de DLL, overlay-urile și citirea memoriei sunt în continuare ce fac "
    "în timpul liber și influențează felul în care gândesc sistemele pe care le construiesc la muncă."
)
INTERNALS = [
    {
        "id": "driver",
        "name": "Un driver de kernel pentru Windows",
        "url": "https://github.com/zabbix-byte/ztdriver",
        "size": "wide",
        "what": "Un driver în modul kernel, scris în C++, cu o mică bibliotecă în modul utilizator: se "
                "atașează la un proces, îi găsește modulele și îi citește sau îi scrie memoria prin "
                "cereri IOCTL.",
        "tag": "Modul kernel, C++",
        "steps": [
            "Driverul este mapat în kernel și creează un dispozitiv.",
            "Un program din modul utilizator îi trimite cereri (IOCTL) prin acel dispozitiv.",
            "Driverul se atașează la procesul țintă și îi găsește modulele.",
            "Citește sau scrie memoria acelui proces și returnează rezultatul.",
        ],
    },
    {
        "id": "overlay",
        "name": "Un overlay peste orice fereastră",
        "url": "https://github.com/zabbix-byte/ztui",
        "size": "small",
        "what": "Desenează peste o altă aplicație, cu DirectX 11 și un meniu ImGui; datele vin de la "
                "driverul de kernel.",
        "tag": "DirectX 11, ImGui",
        "steps": [
            "O fereastră transparentă stă deasupra țintei.",
            "Clicurile trec prin ea cât timp meniul nu este deschis.",
            "La fiecare cadru citește starea țintei prin driver.",
            "ImGui desenează meniul și overlay-ul cu DirectX 11.",
        ],
    },
    {
        "id": "esp",
        "name": "Un overlay OpenGL",
        "url": "https://github.com/zabbix-byte/esp-opengl-csgo",
        "size": "small",
        "what": "Urmează lanțuri de pointeri prin memoria altui proces și desenează ce găsește pe o "
                "fereastră OpenGL prin care trec clicurile.",
        "tag": "C++, OpenGL",
        "steps": [
            "O fereastră transparentă, prin care trec clicurile, acoperă ecranul.",
            "Instrumentul găsește în memorie modulul țintei.",
            "Urmează lanțurile de pointeri până la valorile de care are nevoie.",
            "Le desenează cu OpenGL la fiecare cadru.",
        ],
    },
    {
        "id": "injector",
        "name": "Injectare de DLL, din Python",
        "url": "https://github.com/zabbix-byte/zt_cs_cheat",
        "size": "wide",
        "what": "Un instrument în Python care încarcă un DLL într-un alt proces aflat în execuție și îi "
                "citește memoria folosind chiar tabelul de offseturi al jocului.",
        "tag": "Python, Win32 API",
        "steps": [
            "Deschide procesul țintă.",
            "Rezervă memorie în el și scrie acolo calea DLL-ului.",
            "Pornește în țintă un fir de execuție care apelează LoadLibrary.",
            "DLL-ul rulează acum în celălalt proces.",
        ],
    },
]
# Site only: how I got here, in short. Positive and plain; no ages, no money, no internal history.
STORY = [
    "Am primit primul meu calculator la opt ani, iar primul lucru pe care l-am făcut a fost să-l desfac "
    "ca să văd cum funcționează. În adolescență asamblam PC-uri, instalam sisteme de operare, "
    "administram servere de jocuri și scriam primele mele instrumente, printre care și cheat-uri pentru "
    "jocuri. De acolo a pornit interesul meu pentru felul în care funcționează software-ul pe dinăuntru "
    "și pentru securitate.",
    "Prima mea slujbă în IT, în 2018, a fost la Dataxip, în administrarea de sisteme. Instalam și "
    "configuram servere fizice, dar și rețele, de la configurarea CGNAT până la montarea unui MikroTik "
    "la fața locului. Mă atrăgeau sistemele ERP și programarea, așa că mi-am convins șeful să mă lase "
    "să le fac pe amândouă și am ajuns să construiesc și aplicații în Python și extensii pentru Sage. "
    "De acolo a pornit munca cu ERP-uri pe care am făcut-o apoi la Valerdat.",
    "În 2021 a venit IBM, prima mea experiență într-o companie mare și primul loc unde am lucrat cu "
    "adevărat la distanță. Mi-a plăcut enorm felul în care lucrau. Am ținut în funcțiune servicii "
    "publice ale guvernului catalan, din domenii precum fiscalitatea și agricultura, iar contextul m-a "
    "făcut să înțeleg cât de important era ceea ce făceam. Mai târziu am petrecut un an la Inditex, "
    "unde am dezvoltat o platformă internă de planificare. Faptul că am văzut din interior o companie "
    "de asemenea dimensiuni și am construit un instrument pentru munca de zi cu zi a unui departament "
    "m-a învățat să proiectez pentru felul în care oamenii lucrează cu adevărat și să las loc de "
    "creștere.",
    "De la sfârșitul lui 2021 lucrez la Valerdat, care ajută companiile să decidă ce să cumpere, și "
    "cât, pentru fiecare dintre depozitele lor. Am început ca Founding Engineer, construind platforma "
    "de la primele ei linii de cod. Ca Tech Lead am reconstruit-o așa cum credeam că trebuie "
    "construită, iar numărul de clienți a crescut de la 2 la peste 50. Astăzi sunt CTO și construiesc "
    "Maat, un agent AI cu care achizitorii își pun la punct procesul de achiziții în limbaj natural și "
    "apoi îl automatizează.",
    "Am început o licență în informatică la The Open University, dar, cu tot ce se întâmpla în paralel, "
    "nu mai aveam destul timp pentru ea, așa că am pus-o în pauză. Deocamdată învăț pentru două "
    "certificări: Databricks Data Engineer Professional și AWS Solutions Architect Professional.",
]
# Site only: the phrase the story puts behind the highlighter.
STORY_MARK = "să-l desfac ca să văd cum funcționează"
OUTSIDE = (
    "În afara muncii: circuite construite de mine, jocuri video și comunitățile din jurul lor pe "
    "Discord și, mai presus de toate, timpul petrecut cu familia."
)
# Site only, beside OUTSIDE on the home page. Made by docs/brand-src/build_prints.py.
OUTSIDE_PHOTO = {
    "src": "img/prints/home-rig",
    "width": 720,
    "height": 1066,
    "alt": "Un rack de servere gol, acasă, lângă o fereastră, cu rig-uri de minat criptomonede pe "
           "biroul de alături",
    "caption": "Pregătind acasă un rack pentru rig-urile mele de minat criptomonede. 2022",
}

ALSO = ("PyPulse", "https://github.com/zabbix-byte/PyPulse",
        "un framework open-source pentru aplicații desktop cu backend în Python, publicat pe PyPI")

EDUCATION = "Licență în informatică (B.Sc. Computer Science), The Open University (în pauză)"
CERTIFICATIONS = [
    "Databricks Certified Data Engineer Professional (în curs)",
    "AWS Certified Solutions Architect – Professional (în curs)",
]
LANGUAGES = [("Română", "Nativ"), ("Spaniolă", "Bilingv / nativ"), ("Engleză", "Competență profesională deplină")]
COURSES = (
    "29 de cursuri pe Platzi, din 2020 până în 2023: Python, Django, Flask, FastAPI, C, C++, SQL, AWS, "
    "Azure, Google Cloud, Linux, Jenkins, Git"
)
# The education page lists them by topic (from platzi.com/p/zabbix; five English courses not listed).
PLATZI = {
    "url": "https://platzi.com/p/zabbix/",
    "count": 29,
    "years": "din 2020 până în 2023",
    "topics": [
        ("Programare", "Python (cinci cursuri, de la noțiunile de bază până la pip și mediile virtuale, "
                       "plus o aplicație CRUD), Django, Flask, FastAPI, C, C++ și C++ orientat pe obiecte, "
                       "programare orientată pe obiecte, gândire computațională și complexitate algoritmică"),
        ("Date", "Fundamentele bazelor de date, SQL și MySQL"),
        ("Cloud și operațiuni", "AWS, Azure IaaS, Google Cloud Platform, administrarea serverelor Linux, "
                                "linia de comandă, Jenkins, Git și GitHub"),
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
