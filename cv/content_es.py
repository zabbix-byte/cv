"""Spanish translation of cv/content.py, for the site and the PDF. Same names and shape as the English; cv/translation_check.py checks it."""

NAME = "Vasile Ovidiu Ichim"
HEADLINE = "Ingeniería de software y liderazgo técnico"
HEADLINE_FOCUS = "plataformas de datos a gran escala e IA"
# Site only: the PDF keeps HEADLINE_FOCUS, which is what ATS filters look for.
TAGLINE = "Me apasiona hacia dónde va la tecnología, y cuido cómo llega hasta allí."
# Site only: what the highlighter draws on the hero once the name has set.
TAGLINE_MARK = "hacia dónde va la tecnología"
LOCATION = "Barcelona, España"
WORK_MODE = "En remoto, con posibilidad de traslado"
EMAIL = "zabbix@ztrunk.space"
LINKEDIN = "https://www.linkedin.com/in/zabbix-byte/"
GITHUB = "https://github.com/zabbix-byte"

PROFILE = [
    "Me dedico a la ingeniería de software: lidero equipos y sigo escribiendo código cada día. Llevo "
    "más de 13 años programando, ocho de ellos de forma profesional, y trabajo en todo el stack: "
    "backends, pipelines de datos, machine learning, optimización e infraestructura en la nube.",
    "Empecé desmontando cómo funciona Windows por dentro, y todavía escribo drivers de kernel en mi "
    "tiempo libre. En el trabajo he mantenido en marcha servicios públicos en IBM, he construido una "
    "plataforma de planificación en Inditex y en Valerdat he pasado de Founding Engineer a CTO, al "
    "frente de un equipo de hasta 8 ingenieros.",
]
# Site only: each employer in the profile behind its own pen, the colours the home chapter and
# the inner pages use for it.
PROFILE_MARKS = [
    ("he mantenido en marcha servicios públicos en IBM", "ibm"),
    ("he construido una plataforma de planificación en Inditex", "inditex"),
    ("en Valerdat he pasado de Founding Engineer a CTO", "valerdat"),
]

PRESS = [
    ("VIA Empresa",
     "https://www.viaempresa.cat/es/empresa/como-inteligencia-artificial-redefine-cadena-suministro-caso-valerdat_2202088_102.html",
     "Cómo la inteligencia artificial redefine la cadena de suministro"),
    ("valerdat.com/casosdeexito", "https://valerdat.com/casosdeexito", "Casos de éxito de clientes"),
]

VALERDAT = {
    "org": "Valerdat",
    "url": "https://valerdat.com",
    "dates": "nov. 2021 – actualidad",
    # Site only: the phrase each block puts behind the highlighter (one per role or stage).
    "mark": "de 2 empresas a más de 50 clientes empresariales B2B",
    # Whole-tenure results sit under the company, so they don't read as CTO-only.
    "overview": [
        "He estado al frente de la plataforma desde mi primer día como Tech Lead, y la he hecho crecer "
        "de 2 empresas a más de 50 clientes empresariales B2B. Hoy gestiona unos 200 TB de datos y "
        "procesa cerca de 1 TB al día.",
        "La hice fiable y más barata de operar: la disponibilidad pasó de cerca del 50% al 99%, y los "
        "costes de operación se dividieron casi por cinco.",
    ],
    "stages": [
        {
            "id": "cto",
            "title": "Chief Technology Officer",
            "dates": "oct. 2025 – actualidad",
            "mark": "unas 20 veces más barata",
            "bullets": [
                "Dirijo la tecnología de la empresa (arquitectura, nube, seguridad, contratación "
                "técnica) y sigo escribiendo código en las partes más difíciles.",
                "Diseñé y construí Maat, el agente de IA integrado en la plataforma. Los compradores "
                "le hacen preguntas en lenguaje natural; Maat revisa sus datos, explica qué está "
                "pasando y propone cambios que solo se aplican cuando ellos los aprueban. Además, hice "
                "que cada respuesta fuera unas 20 veces más barata.",
                "Diseñé el sistema de machine learning que prevé la demanda: para cada producto y "
                "almacén prueba 11 modelos y se queda con el que mejor predice.",
                "Diseñé el optimizador de compras, que convierte esas previsiones en propuestas de "
                "compra que respetan los pedidos mínimos, los tamaños de palé y los días de entrega de "
                "cada proveedor. Al dividir el trabajo en lotes, una ejecución nocturna pasó de 175 a "
                "25 minutos.",
                "Rehíce la forma en que los resultados de cada noche llegan a cada cliente: unos 74 "
                "envíos de datos que cotejan sus cifras con las del origen y configuran "
                "automáticamente a los clientes nuevos.",
                "Construí la herramienta interna con la que el equipo da de alta a los clientes y "
                "tiene controlados los costes de nube e IA, y la web pública bilingüe de la empresa, "
                "con su propio editor de contenidos.",
                "Fijé los estándares de ingeniería: unas 2.500 pruebas automáticas y despliegues que "
                "llegan a todos los clientes sin interrumpir el servicio.",
            ],
            "stack": ["Python", "Django", "PostgreSQL", "pgvector", "Databricks", "Angular",
                      "Claude", "RAG", "OR-Tools", "HiGHS", "MLflow", "AWS"],
        },
        {
            "id": "tech-lead",
            "title": "Technical Lead",
            "dates": "oct. 2023 – oct. 2025",
            "mark": "de unas 6 horas a 1,5 horas",
            "bullets": [
                "Cuando tomé el relevo, los sistemas originales de previsión y de compras fallaban una "
                "y otra vez. Rehíce la plataforma de principio a fin sobre Databricks: la ejecución "
                "media pasó de unas 6 horas a 1,5 horas, y se volvió lo bastante estable para asumir "
                "muchos más clientes.",
                "Lideré un equipo multidisciplinar de hasta 8 ingenieros (backend, frontend, "
                "full-stack, ciencia de datos y machine learning): fijaba la dirección técnica, "
                "revisaba su trabajo y les daba mentoría.",
            ],
            "stack": ["Databricks", "Spark", "Delta Lake", "Unity Catalog", "Python", "AWS"],
        },
        {
            "id": "founding",
            "title": "Founding Engineer",
            "dates": "nov. 2021 – oct. 2023",
            "mark": "desde cero",
            "bullets": [
                "Construí el núcleo de la plataforma desde cero: el backend, la aplicación web y la "
                "infraestructura en la nube sobre AWS.",
                "La conecté con los sistemas ERP de los clientes (Sage, Business Central, SAP) mediante "
                "envíos de datos por SFTP; la plataforma figura en el Sage Marketplace.",
            ],
            "stack": ["Python", "Django", "Angular", "PostgreSQL", "AWS", "Integraciones con ERP"],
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
        "mark": "plataforma interna de planificación estratégica",
        "bullets": [
            "Construí la plataforma interna de planificación estratégica de Inditex (Django, React, "
            "Azure).",
            "Diseñé los servicios que la sostienen para que pudiera crecer con el trabajo diario del "
            "departamento.",
        ],
        "stack": ["Python", "Django", "React", "Azure"],
    },
    {
        "id": "ibm",
        "title": "Middleware & Application Operations",
        "org": "IBM",
        "url": "https://www.ibm.com",
        "dates": "feb. 2021 – mar. 2022",
        "mark": "servicios públicos del Gobierno catalán",
        "bullets": [
            "Coordiné y ejecuté despliegues y actualizaciones de servicios públicos del Gobierno "
            "catalán (CTTI, Generalitat de Catalunya), como los de impuestos y agricultura.",
            "Mantuve en marcha los servidores de aplicaciones y web que los sostenían, en Linux y "
            "Windows Server (IBM WebSphere, Oracle WebLogic, Tomcat, Apache, Nginx), para que los "
            "despliegues salieran sin problemas.",
        ],
        "stack": ["Linux"],
    },
    {
        "id": "dataxip",
        "title": "Software & Systems Engineer",
        "org": "Dataxip SL",
        "url": "https://dataxip.com",
        "dates": "feb. 2018 – feb. 2021",
        "mark": "el punto de partida de mi trabajo posterior en integraciones con ERP",
        "bullets": [
            "Instalé y configuré servidores físicos y redes, desde la configuración de CGNAT hasta la "
            "instalación in situ de routers MikroTik; me ocupé de la seguridad y de servidores web "
            "Linux, y desarrollé aplicaciones web en Python.",
            "Desarrollé extensiones e informes a medida para Sage 50 y Sage 200, el punto de partida de "
            "mi trabajo posterior en integraciones con ERP.",
        ],
        "stack": ["Python", "Linux", "Redes", "Integraciones con ERP"],
        # Site only (the experience page), not the PDF. Made by docs/brand-src/build_prints.py.
        "photos": [
            {
                "src": "img/prints/dataxip-rack",
                "alt": "Un servidor de rack sobre una mesa de reuniones, junto a su caja y sus raíles",
                "caption": "Un servidor de rack HPE nuevo, recién sacado de la caja. 2020",
            },
            {
                "src": "img/prints/dataxip-nas",
                "alt": "Un HP ProLiant MicroServer con la puerta abierta y cuatro bahías de disco",
                "caption": "Un HP MicroServer, configurado como NAS. 2021",
            },
        ],
    },
]

SKILLS = [
    ("Lenguajes", ["Python", "TypeScript/JavaScript", "C/C++", "SQL", "Bash"]),
    ("Backend", ["Django", "DRF", "django-tenants", "FastAPI", "Celery", "Redis", "PostgreSQL", "pgvector"]),
    ("Datos", ["Databricks", "Spark", "Delta Lake", "Unity Catalog", "Lakebase", "pipelines de datos", "ETL", "MLflow"]),
    ("Frontend", ["Angular (signals, zoneless)", "React", "Astro", "TanStack", "Tailwind", "ECharts"]),
    ("Cloud y DevOps", ["AWS", "Azure", "Docker", "Kubernetes", "Terraform", "GitHub Actions", "CI/CD", "Linux"]),
    ("IA y optimización", ["Machine learning", "previsión de series temporales (Prophet, SARIMAX, N-HiTS, PatchTST)",
                           "Optuna", "MIP/MILP (OR-Tools, HiGHS)", "agentes LLM (Claude, uso de herramientas, RAG)"]),
    ("Arquitectura", ["Sistemas distribuidos", "SaaS multiinquilino", "arquitectura hexagonal", "integraciones con ERP"]),
    ("Liderazgo", ["Equipos multidisciplinares de hasta 8 ingenieros", "revisiones de arquitectura y diseño",
                   "dirección técnica", "contratación", "mentoría"]),
]

# Where each skill was used. Only places backed by the CV, the Projects page or the code itself;
# anything else stays unlinked rather than guessed.
PLACES = [
    ("valerdat", "Valerdat"),
    ("inditex", "Inditex"),
    ("ibm", "IBM"),
    ("dataxip", "Dataxip"),
    ("own", "Proyectos propios"),
]
STACK = [
    ("Lenguajes", [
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
    ("Datos", [
        ("Databricks", ["valerdat"]),
        ("Spark", ["valerdat"]),
        ("Delta Lake", ["valerdat"]),
        ("Unity Catalog", ["valerdat"]),
        ("Lakebase", ["valerdat"]),
        ("MLflow", ["valerdat"]),
        ("Pipelines de datos", ["valerdat"]),
    ]),
    ("Frontend", [
        ("Angular", ["valerdat"]),
        ("React", ["valerdat", "inditex", "own"]),
        ("Astro", ["valerdat"]),
        ("TanStack", ["valerdat"]),
        ("Tailwind", ["valerdat", "own"]),
        ("ECharts", ["valerdat"]),
    ]),
    ("Cloud y DevOps", [
        ("AWS", ["valerdat"]),
        ("Azure", ["inditex"]),
        ("Docker", ["valerdat", "own"]),
        ("GitHub Actions", ["valerdat"]),
        ("Linux", ["valerdat", "ibm", "dataxip"]),
        ("Redes", ["dataxip"]),
        ("Kubernetes", []),
        ("Terraform", []),
    ]),
    ("IA y optimización", [
        ("Modelos de previsión", ["valerdat"]),
        ("Optuna", ["valerdat"]),
        ("OR-Tools", ["valerdat"]),
        ("HiGHS", ["valerdat"]),
        ("Claude", ["valerdat", "own"]),
        ("RAG", ["valerdat"]),
    ]),
    ("Arquitectura", [
        ("SaaS multiinquilino", ["valerdat"]),
        ("Arquitectura hexagonal", ["valerdat"]),
        ("Integraciones con ERP", ["valerdat", "dataxip"]),
    ]),
    ("Liderazgo", [
        ("Equipo de hasta 8", ["valerdat"]),
        ("Contratación", ["valerdat"]),
        ("Mentoría", ["valerdat"]),
    ]),
]

# Before -> today, for the ledger on the home page. Same figures as the CV.
LEDGER = [
    ("Clientes que usan la plataforma", "2", "50+"),
    ("Disponibilidad", "cerca del 50%", "99%"),
    ("Ejecución media", "unas 6 horas", "1,5 horas"),
    ("Una ejecución nocturna del solver", "175 minutos", "25 minutos"),
    ("Costes de operación", None, "casi 5× menos"),
    ("Coste de cada respuesta de Maat", None, "unas 20× menos"),
]
SCALE = "Unos 200 TB de datos, cerca de 1 TB procesado al día y unos 360.000 SKU en más de 160 almacenes."

# Site only: the words inside the drawing beside each step of the pipeline on the Projects page
# (templates/partials/pipeline/). Short labels; the numbers are the ones the steps give.
PIPELINE_ART = {
    "rules": {"client": "Cliente", "rules": "reglas y restricciones", "schema": "esquema propio"},
    "ingest": {"sftp": "SFTP", "validate": "validar", "apply": "aplicar reglas", "features": "variables"},
    "forecast": {"history": "histórico", "models": "11 modelos", "best": "mejor ajuste"},
    "optimizer": {"need": "necesidad", "minimum": "pedido mínimo", "pallets": "palés", "days": "días de entrega"},
    "platform": {"night": "cada noche", "contracts": "74 contratos", "checked": "verificado", "schemas": "un esquema por cliente"},
    "agents": {"question": "pregunta", "lead": "agente principal", "helpers": "auxiliares", "tools": "unas 50 herramientas",
               "proposal": "cambio propuesto", "approve": "aprobar"},
}

# Systems shown as sheets on the home page. Steps are plain-language and only repeat what the
# Projects page already says in public.
SYSTEMS = [
    {
        "id": "maat",
        "name": "Maat, el agente de IA",
        "size": "wide",
        "what": "Los compradores le hacen preguntas en lenguaje natural; Maat revisa sus datos, explica "
                "qué está pasando y propone cambios que solo se aplican cuando ellos los aprueban.",
        "result": "Cada respuesta, unas 20 veces más barata",
        "steps": [
            "Un comprador hace una pregunta en lenguaje natural.",
            "Un agente principal planifica la respuesta y manda a sus ayudantes a buscar lo que "
            "necesita.",
            "Los ayudantes usan unas 50 herramientas, todas de solo lectura sobre los datos de ese "
            "cliente.",
            "La respuesta llega a medida que se escribe, con gráficos cuando ayudan.",
            "Cualquier cambio es una propuesta: nada se aplica hasta que el comprador lo aprueba.",
        ],
    },
    {
        "id": "forecast",
        "name": "Previsión de la demanda",
        "size": "small",
        "what": "Para cada producto y almacén prueba 11 modelos y se queda con el que mejor predice.",
        "result": "11 modelos comparados por producto",
        "steps": [
            "El histórico de ventas llega cada noche desde el ERP del cliente.",
            "Cada producto y almacén se pone a prueba con 11 modelos de previsión.",
            "El ganador tiene que superar controles de coherencia con el histórico real.",
            "Solo se vuelven a entrenar los productos cuya demanda ha cambiado.",
            "La previsión es el punto de partida de cada compra.",
        ],
    },
    {
        "id": "optimizer",
        "name": "Optimizador de compras",
        "size": "wide",
        "what": "Convierte las previsiones en propuestas de compra que respetan los pedidos mínimos, los "
                "tamaños de palé y los días de entrega de cada proveedor.",
        "result": "Una ejecución nocturna, de 175 a 25 minutos",
        "steps": [
            "Unas reglas calculan qué necesita cada producto y cuándo.",
            "Un plan de almacén reparte el espacio y el presupuesto.",
            "Por proveedor, los pedidos respetan mínimos, palés y días de entrega.",
            "El resultado se carga en camiones y se muestra como una propuesta.",
            "Las versiones nuevas se prueban primero con datos reales frente a la anterior.",
        ],
    },
    {
        "id": "feeds",
        "name": "La entrega nocturna",
        "size": "small",
        "what": "Unos 74 envíos de datos que cotejan sus cifras con las del origen y configuran "
                "automáticamente a los clientes nuevos.",
        "result": "Las cifras de cada cliente, comprobadas cada noche",
        "steps": [
            "Los resultados de la noche están listos en la plataforma de datos.",
            "Unos 74 envíos los publican en la base de datos propia de cada cliente.",
            "Cada envío coteja sus cifras con las del origen.",
            "Un cliente nuevo se configura automáticamente en su primera ejecución.",
        ],
    },
    {
        "id": "rebuild",
        "name": "La reconstrucción",
        "size": "small",
        "what": "Rehíce la plataforma de principio a fin cuando los sistemas originales fallaban una y "
                "otra vez.",
        "result": "Ejecuciones de unas 6 horas a 1,5",
        "steps": [
            "Los sistemas originales de previsión y de compras fallaban una y otra vez.",
            "Rehíce la plataforma de principio a fin sobre Databricks.",
            "La ejecución media pasó de unas 6 horas a 1,5 horas.",
            "La disponibilidad pasó de cerca del 50% al 99%.",
        ],
    },
    {
        "id": "console",
        "name": "Consola y web",
        "size": "wide",
        "what": "La herramienta interna con la que el equipo da de alta a los clientes y tiene "
                "controlados los costes de nube e IA, y la web pública bilingüe con su propio editor de "
                "contenidos.",
        "result": "Altas de clientes y costes en un mismo sitio",
        "steps": [
            "El equipo da de alta a un cliente nuevo desde una sola pantalla.",
            "Los costes de nube e IA se siguen por cliente.",
            "La web pública funciona en español y en inglés.",
            "Su contenido se edita con su propio editor, servido por el mismo backend.",
        ],
    },
]

# The PDF's Featured Projects. Game internals stay off the PDF; the site shows them (INTERNALS).
FEATURED_PROJECTS = [
    ("Drivers de kernel para Windows", "https://github.com/zabbix-byte/ztdriver",
     "Un driver en modo kernel escrito en C++ con una biblioteca en modo usuario: se adjunta a un "
     "proceso, localiza sus módulos y lee o escribe su memoria mediante peticiones IOCTL."),
    ("PyPulse", "https://github.com/zabbix-byte/PyPulse",
     "Framework de código abierto para aplicaciones de escritorio con backend en Python e interfaz web, "
     "publicado en PyPI."),
    ("real-tars", "https://github.com/zabbix-byte/real-tars",
     "Un robot que camina, ve y habla a través de un agente de IA (ESP32-S3, Radxa)."),
]

# Site only. Work I'm proud of, oldest first; the home page tells it as a pinned story and the
# field draws one picture per step (servers, a plan, uptime, a conversation).
ACHIEVEMENTS = [
    {
        "where": "IBM",
        "title": "Mantener en marcha servicios públicos",
        "text": "Coordiné y ejecuté los despliegues de servicios públicos del Gobierno catalán, como los "
                "de impuestos y agricultura, y mantuve en marcha los servidores de aplicaciones y web que "
                "los sostenían, en Linux y Windows Server.",
        "machine": "WebSphere  WebLogic  Tomcat  Apache  Nginx",
    },
    {
        "where": "Inditex",
        "title": "Una plataforma de planificación para Inditex",
        "text": "Construí la plataforma interna de planificación estratégica de Inditex con Django, React "
                "y Azure, y diseñé los servicios que la sostienen para que pudiera crecer con el trabajo "
                "diario del departamento.",
        "machine": "",
    },
    {
        "where": "Valerdat, Tech Lead",
        "title": "Hacer fiable una plataforma que fallaba",
        "text": "Cuando tomé el relevo, los sistemas originales de previsión y de compras fallaban una y "
                "otra vez. Rehíce la plataforma de principio a fin: la disponibilidad pasó de cerca del "
                "50% al 99%, la ejecución media de unas 6 horas a 1,5, y creció de 2 clientes a más "
                "de 50.",
        "machine": "disponibilidad   ~50%  >  99%",
    },
    {
        "where": "Valerdat, CTO",
        "title": "Un proceso de compras que los compradores construyen y automatizan con IA",
        "text": "Diseñé y construí Maat, un agente de IA que trabaja codo con codo con los algoritmos de "
                "optimización de la plataforma, sus modelos de machine learning y unos 200 TB de datos. "
                "Con él, los compradores construyen su propio proceso de compras en lenguaje natural y "
                "después lo automatizan; nada cambia hasta que ellos lo aprueban. Hice que cada "
                "respuesta fuera unas 20 veces más barata.",
        "machine": "coste por respuesta   ~20x menor",
    },
]

# Site only: how I started, and what I still do in my own time. Facts come from each repo's code.
INTERNALS_INTRO = (
    "Todo comenzó con los cheats para videojuegos: empecé leyendo la memoria de los juegos con Cheat "
    "Engine y seguí adelante a medida que las protecciones anti-cheat se endurecían. Los drivers de "
    "kernel, los hooks, la inyección de DLL, los overlays y la lectura de memoria siguen siendo lo que "
    "hago en mi tiempo libre, y marcan cómo pienso los sistemas que construyo en el trabajo."
)
INTERNALS = [
    {
        "id": "driver",
        "name": "Un driver de kernel para Windows",
        "url": "https://github.com/zabbix-byte/ztdriver",
        "size": "wide",
        "what": "Un driver en modo kernel escrito en C++ con una pequeña biblioteca en modo usuario: "
                "adjuntarse a un proceso, localizar sus módulos y leer o escribir su memoria mediante "
                "peticiones IOCTL.",
        "tag": "Modo kernel, C++",
        "steps": [
            "El driver se mapea en el kernel y crea un dispositivo.",
            "Un programa en modo usuario le envía peticiones (IOCTL) a través de ese dispositivo.",
            "El driver se adjunta al proceso objetivo y localiza sus módulos.",
            "Lee o escribe la memoria de ese proceso y devuelve el resultado.",
        ],
    },
    {
        "id": "overlay",
        "name": "Un overlay encima de cualquier ventana",
        "url": "https://github.com/zabbix-byte/ztui",
        "size": "small",
        "what": "Dibuja encima de otra aplicación con DirectX 11 y un menú de ImGui, alimentado por el "
                "driver de kernel.",
        "tag": "DirectX 11, ImGui",
        "steps": [
            "Una ventana transparente se mantiene encima del objetivo.",
            "Los clics la atraviesan salvo cuando el menú está abierto.",
            "En cada fotograma lee el estado del objetivo a través del driver.",
            "ImGui dibuja el menú y el overlay con DirectX 11.",
        ],
    },
    {
        "id": "esp",
        "name": "Un overlay con OpenGL",
        "url": "https://github.com/zabbix-byte/esp-opengl-csgo",
        "size": "small",
        "what": "Sigue cadenas de punteros por la memoria de otro proceso y dibuja lo que encuentra en "
                "una ventana OpenGL que deja pasar los clics.",
        "tag": "C++, OpenGL",
        "steps": [
            "Una ventana transparente, que deja pasar los clics, cubre la pantalla.",
            "La herramienta localiza en memoria el módulo del objetivo.",
            "Sigue cadenas de punteros hasta los valores que necesita.",
            "Los dibuja con OpenGL en cada fotograma.",
        ],
    },
    {
        "id": "injector",
        "name": "Inyección de DLL, desde Python",
        "url": "https://github.com/zabbix-byte/zt_cs_cheat",
        "size": "wide",
        "what": "Una herramienta en Python que carga una DLL en otro proceso en ejecución y lee su "
                "memoria con la propia tabla de offsets del juego.",
        "tag": "Python, Win32 API",
        "steps": [
            "Abrir el proceso objetivo.",
            "Reservar memoria dentro de él y escribir ahí la ruta de la DLL.",
            "Iniciar en el objetivo un hilo que llama a LoadLibrary.",
            "La DLL ya se ejecuta dentro del otro proceso.",
        ],
    },
]
# Site only: how I got here, in short. Positive and plain; no ages, no money, no internal history.
STORY = [
    "Tuve mi primer ordenador a los ocho años, y lo primero que hice fue desmontarlo para ver cómo "
    "funcionaba. De adolescente montaba ordenadores, instalaba sistemas operativos, gestionaba "
    "servidores de juegos y escribía mis primeras herramientas, entre ellas cheats para videojuegos. "
    "Ahí empezó mi interés por cómo funciona el software por dentro, y por la seguridad.",
    "Mi primer trabajo en informática, en 2018, fue en administración de sistemas, en Dataxip. "
    "Instalaba y configuraba servidores físicos, y también redes, desde la configuración de CGNAT hasta "
    "la instalación in situ de un MikroTik. Tenía curiosidad por los sistemas ERP y por la "
    "programación, así que convencí a mi jefe para que me dejara hacer las dos cosas, y acabé "
    "desarrollando también aplicaciones en Python y extensiones para Sage. Ahí empezó el trabajo con "
    "ERP que después haría en Valerdat.",
    "En 2021 llegó IBM, mi primera experiencia en una gran empresa y la primera en remoto de verdad. "
    "Me encantó su forma de trabajar. Mantenía en marcha servicios públicos del Gobierno catalán, "
    "como los de impuestos y agricultura, y ese contexto me hizo ver la importancia de lo que "
    "estábamos haciendo. Más adelante pasé un año en Inditex, desarrollando una plataforma interna de "
    "planificación. Ver por dentro una empresa de ese tamaño, y hacer una herramienta para el día a "
    "día de un departamento, me enseñó a diseñar para la forma en que la gente trabaja de verdad y a "
    "dejar sitio para crecer.",
    "Desde finales de 2021 estoy en Valerdat, que ayuda a las empresas a decidir qué comprar, y "
    "cuánto, para cada uno de sus almacenes. Empecé como Founding Engineer, construyendo su "
    "plataforma desde las primeras líneas. Como Tech Lead la rehíce como creía que debía construirse, "
    "y pasó de 2 clientes a más de 50. Hoy soy CTO y estoy construyendo Maat, un agente de IA con el "
    "que los compradores montan su proceso de compras en lenguaje natural y después lo automatizan.",
    "Empecé un grado en Informática en The Open University, pero con todo esto no me daba el tiempo, "
    "así que lo he dejado en pausa. Por ahora me preparo para dos certificaciones: Databricks Data "
    "Engineer Professional y AWS Solutions Architect Professional.",
]
# Site only: the phrase the story puts behind the highlighter.
STORY_MARK = "desmontarlo para ver cómo funcionaba"
OUTSIDE = (
    "Fuera del trabajo: montar mis propios circuitos, los videojuegos y las comunidades que los rodean "
    "en Discord y, sobre todo, el tiempo con mi familia."
)
# Site only, beside OUTSIDE on the home page. Made by docs/brand-src/build_prints.py.
OUTSIDE_PHOTO = {
    "src": "img/prints/home-rig",
    "width": 720,
    "height": 1066,
    "alt": "Un rack de servidores vacío en casa, junto a una ventana, con equipos de minería de "
           "criptomonedas sobre la mesa de al lado",
    "caption": "Montando un rack en casa para mis equipos de minería de criptomonedas. 2022",
}

ALSO = ("PyPulse", "https://github.com/zabbix-byte/PyPulse",
        "un framework de código abierto para aplicaciones de escritorio con backend en Python, publicado "
        "en PyPI")

EDUCATION = "Grado en Informática (B.Sc. Computer Science), The Open University (en pausa)"
CERTIFICATIONS = [
    "Databricks Certified Data Engineer Professional (en curso)",
    "AWS Certified Solutions Architect – Professional (en curso)",
]
LANGUAGES = [("Rumano", "Nativo"), ("Español", "Bilingüe / nativo"), ("Inglés", "Competencia profesional completa")]
COURSES = (
    "29 cursos en Platzi, de 2020 a 2023: Python, Django, Flask, FastAPI, C, C++, SQL, AWS, Azure, "
    "Google Cloud, Linux, Jenkins, Git"
)
# The education page lists them by topic (from platzi.com/p/zabbix; five English courses not listed).
PLATZI = {
    "url": "https://platzi.com/p/zabbix/",
    "count": 29,
    "years": "de 2020 a 2023",
    "topics": [
        ("Programación", "Python (cinco cursos, desde lo básico hasta pip y los entornos virtuales, más "
                         "una aplicación CRUD), Django, Flask, FastAPI, C, C++ y C++ orientado a objetos, "
                         "programación orientada a objetos, pensamiento computacional y complejidad "
                         "algorítmica"),
        ("Datos", "Fundamentos de bases de datos, SQL y MySQL"),
        ("Cloud y operaciones", "AWS, Azure IaaS, Google Cloud Platform, administración de servidores "
                                "Linux, la línea de comandos, Jenkins, Git y GitHub"),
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
