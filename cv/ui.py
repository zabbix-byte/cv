"""Interface words shared by every page (header, footer, labels), in each language.

Page copy lives in the page templates (templates/i18n/<lang>/ for Spanish and Romanian) and the CV
itself in cv/content.py and its translations. The words a script writes on screen are in
frontend/src/core/i18n.ts.

The Spanish and Romanian copy avoids words that mark the writer's gender (soy ingeniero/ingeniera,
mândru/mândră): it says what the work is and what was done instead.
"""

UI = {
    "en": {
        "title": "Vasile Ovidiu Ichim · Software engineer & technical leader",
        "description": "Software engineer who leads teams and still writes code every day: platforms, "
                       "data and AI at work, Windows internals in my own time.",
        "og_locale": "en_US",
        "skip": "Skip to content",
        "site_nav": "Site",
        "nav": {
            "experience": "Experience",
            "projects": "Projects",
            "research": "Research",
            "skills": "Skills",
            "education": "Education",
        },
        "quick_read": "Quick read",
        "cv_pdf": "CV (PDF)",
        "menu": "Menu",
        "print": "Print this page",
        "language": "Language",
        "roles_rail": "Roles on this page",
        "tools_in_role": "Tools in this role",
        "matrix_caption": "Tools and where I used them",
        "tool": "Tool",
        "used_at": "used at",
        "not_used": "not used",
    },
    "es": {
        "title": "Vasile Ovidiu Ichim · Ingeniería de software y liderazgo técnico",
        "description": "Lidero equipos de ingeniería y sigo escribiendo código cada día: plataformas, "
                       "datos e IA en el trabajo, y el interior de Windows en mi tiempo libre.",
        "og_locale": "es_ES",
        "skip": "Saltar al contenido",
        "site_nav": "Sitio",
        "nav": {
            "experience": "Experiencia",
            "projects": "Proyectos",
            "research": "Investigación",
            "skills": "Habilidades",
            "education": "Formación",
        },
        "quick_read": "Lectura rápida",
        "cv_pdf": "CV en inglés (PDF)",
        "menu": "Menú",
        "print": "Imprimir esta página",
        "language": "Idioma",
        "roles_rail": "Puestos en esta página",
        "tools_in_role": "Herramientas en este puesto",
        "matrix_caption": "Herramientas y dónde las usé",
        "tool": "Herramienta",
        "used_at": "usado en",
        "not_used": "sin uso",
    },
    "ro": {
        "title": "Vasile Ovidiu Ichim · Inginerie software și conducere tehnică",
        "description": "Conduc echipe de ingineri și scriu cod în fiecare zi: platforme, date și AI la "
                       "muncă, iar în timpul liber, interiorul Windows.",
        "og_locale": "ro_RO",
        "skip": "Salt la conținut",
        "site_nav": "Site",
        "nav": {
            "experience": "Experiență",
            "projects": "Proiecte",
            "research": "Cercetare",
            "skills": "Competențe",
            "education": "Educație",
        },
        "quick_read": "Citire rapidă",
        "cv_pdf": "CV în engleză (PDF)",
        "menu": "Meniu",
        "print": "Tipăriți pagina",
        "language": "Limba",
        "roles_rail": "Rolurile de pe această pagină",
        "tools_in_role": "Instrumente în acest rol",
        "matrix_caption": "Instrumentele și unde le-am folosit",
        "tool": "Instrument",
        "used_at": "folosit la",
        "not_used": "nefolosit",
    },
}

# How each language names itself, and its short form in the switcher.
NAMES = {"en": ("English", "EN"), "es": ("Español", "ES"), "ro": ("Română", "RO")}
