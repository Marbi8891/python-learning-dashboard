# ruff: noqa: E501  (textos del curso: una frase por línea se revisa mejor que partida)
"""Ruta «Desarrollo web full stack» de la Academia de programación.

Estructura propia de PLD inspirada en la metodología de The Odin Project (aprender haciendo
proyectos). No reproduce su currículo: las diferencias están en docs/academy/ACADEMIA_PROGRAMACION.md.
Los módulos son reutilizables: otras rutas (Frontend, Backend…) los citan por id y comparten el
progreso del alumno, que se guarda por lección, no por ruta.
"""

import fullstack_m1
import rust_engineer

SKILLS = [
    {"id": "web-basics", "title": "Cómo funciona la web", "requires": []},
    {"id": "cli-git", "title": "Terminal y control de versiones con Git", "requires": []},
    {"id": "html", "title": "HTML semántico", "requires": ["web-basics"]},
    {"id": "css-layout", "title": "CSS y maquetación con Flexbox", "requires": ["html"]},
    {"id": "js-basics", "title": "Fundamentos de JavaScript", "requires": []},
    {"id": "dom-events", "title": "DOM y eventos", "requires": ["html", "js-basics"]},
    {"id": "problem-solving", "title": "Resolución de problemas y depuración", "requires": []},
]

SKILLS += rust_engineer.SKILLS

MODULES = [
    {
        "id": "fs-fundamentos",
        "title": "Fundamentos",
        "status": "active",
        "requires": [],
        "summary": "Cómo funciona la web, terminal, Git, HTML, CSS, Flexbox y los primeros pasos con JavaScript y el DOM.",
        "objectives": [
            "Publicar en GitHub una página propia hecha con HTML y CSS.",
            "Maquetar una página sencilla con Flexbox.",
            "Programar en JavaScript una pequeña aplicación interactiva que manipule el DOM.",
        ],
        "lessons": fullstack_m1.LESSONS,
        "test": fullstack_m1.TEST,
        "projects": fullstack_m1.PROJECTS,
    },
    {
        "id": "fs-html-css",
        "title": "HTML y CSS intermedio",
        "status": "planned",
        "requires": ["fs-fundamentos"],
        "summary": "HTML semántico, formularios, accesibilidad, CSS avanzado, Grid, diseño adaptable y animaciones.",
    },
    {
        "id": "fs-javascript",
        "title": "JavaScript",
        "status": "planned",
        "requires": ["fs-fundamentos"],
        "summary": "Arrays y objetos, funciones, ámbito y closures, asincronía, Fetch y APIs, módulos, herramientas y testing.",
    },
    {
        "id": "fs-js-avanzado",
        "title": "JavaScript avanzado",
        "status": "planned",
        "requires": ["fs-javascript"],
        "summary": "Programación orientada a objetos, SOLID, programación funcional, dependencias y arquitectura frontend.",
    },
    {
        "id": "fs-react",
        "title": "React",
        "status": "planned",
        "requires": ["fs-javascript"],
        "summary": "Componentes, props, estado, hooks, rutas, contexto y testing. Se practica en tu equipo, no dentro de PLD.",
    },
    {
        "id": "fs-backend",
        "title": "Backend con Node.js y PostgreSQL",
        "status": "planned",
        "requires": ["fs-javascript"],
        "summary": "HTTP, Express, APIs REST, SQL y PostgreSQL, autenticación, autorización, seguridad, validación y testing.",
    },
    {
        "id": "fs-proyectos",
        "title": "Proyectos full stack",
        "status": "planned",
        "requires": ["fs-react", "fs-backend"],
        "summary": "Proyectos integradores: inventario, club privado, mensajería, API de blog y una aplicación completa.",
    },
    {
        "id": "fs-profesional",
        "title": "Desarrollo profesional",
        "status": "planned",
        "requires": ["fs-fundamentos"],
        "summary": "Git avanzado, portfolio, entrevistas, ejercicios técnicos, buenas prácticas y despliegue.",
    },
]

MODULES += rust_engineer.MODULES

ROADMAPS = [
    {
        "id": "full-stack",
        "title": "Desarrollo web full stack",
        "status": "active",
        "summary": "Del primer HTML a una aplicación completa con frontend, backend y base de datos, aprendiendo con proyectos.",
        "modules": [m["id"] for m in MODULES],
    },
    rust_engineer.ROADMAP,
    {
        "id": "frontend",
        "title": "Frontend Developer",
        "status": "planned",
        "summary": "Interfaces web accesibles y adaptables con HTML, CSS, JavaScript y React.",
        "modules": [
            "fs-fundamentos",
            "fs-html-css",
            "fs-javascript",
            "fs-js-avanzado",
            "fs-react",
            "fs-profesional",
        ],
    },
    {
        "id": "backend",
        "title": "Backend Developer",
        "status": "planned",
        "summary": "APIs, bases de datos, autenticación y seguridad en el servidor.",
        "modules": ["fs-fundamentos", "fs-javascript", "fs-backend", "fs-profesional"],
    },
    {
        "id": "python-developer",
        "title": "Python Developer",
        "status": "planned",
        "summary": "Reunirá en una ruta el núcleo de Python, la POO y el PCAP que ya tiene PLD.",
        "modules": [],
    },
    {
        "id": "data-analyst",
        "title": "Data Analyst",
        "status": "planned",
        "summary": "Análisis de datos con SQL, Python y hojas de cálculo.",
        "modules": [],
    },
    {
        "id": "data-engineer",
        "title": "Data Engineer",
        "status": "planned",
        "summary": "Canalizaciones de datos, modelado y bases de datos.",
        "modules": [],
    },
    {
        "id": "ai-engineer",
        "title": "AI Engineer",
        "status": "planned",
        "summary": "Aplicaciones con modelos de IA, sin servicios de pago.",
        "modules": [],
    },
    {
        "id": "cybersecurity-developer",
        "title": "Cybersecurity Developer",
        "status": "planned",
        "summary": "Desarrollo seguro y pruebas de seguridad de aplicaciones.",
        "modules": [],
    },
]
