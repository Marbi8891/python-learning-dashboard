"""Full Stack Developer: itinerario profesional reutilizando el contenido existente de PLD."""

ID = "full-stack-developer"
VERSION = 1
TITLE = {"es": "Full Stack Developer", "en": "Full Stack Developer"}
SPECIALIZATION = {
    "es": "Desarrollo web de extremo a extremo con JavaScript/TypeScript, React, Python, FastAPI, SQL, pruebas y despliegue. El itinerario enlaza recursos y contenidos existentes; PLD conserva su arquitectura actual.",
    "en": "End-to-end web development with JavaScript/TypeScript, React, Python, FastAPI, SQL, testing and deployment. The roadmap reuses existing resources; PLD keeps its current architecture.",
}
LEVELS = [
    {"id": "fundamentos", "title": {"es": "Fundamentos", "en": "Fundamentals"}},
    {"id": "intermedio", "title": {"es": "Intermedio", "en": "Intermediate"}},
    {"id": "avanzado", "title": {"es": "Avanzado", "en": "Advanced"}},
    {"id": "profesional", "title": {"es": "Profesional", "en": "Professional"}},
]
CATEGORIES = {
    "web": {"es": "Desarrollo web", "en": "Web development"},
    "programming": {"es": "Programación", "en": "Programming"},
    "frontend": {"es": "Frontend", "en": "Frontend"},
    "backend": {"es": "Backend", "en": "Backend"},
    "databases": {"es": "Bases de datos", "en": "Databases"},
    "engineering": {"es": "Ingeniería de software", "en": "Software engineering"},
    "devops": {"es": "DevOps", "en": "DevOps"},
    "security": {"es": "Seguridad", "en": "Security"},
    "professional": {"es": "Carrera profesional", "en": "Professional development"},
}
SALARY_SOURCE = {
    "es": "No se incluyen estimaciones salariales. Consulta ofertas actuales de tu mercado.",
    "en": "No salary estimates are included. Check current job postings in your market.",
}
SALARY_BANDS = []
DEFAULT_TARGET = None

def _skill(sid, category, es, en, module_id):
    return {
        "id": sid,
        "category": category,
        "title": {"es": es, "en": en},
        "sources": {
            "concepts": [],
            "blocks": [],
            "assessments": [module_id],
            "criteria": [],
            "checklists": [],
        },
    }

def _unit(mid, suffix, level, es, en, objectives, sid, links):
    return {
        "id": f"{mid}.{suffix}",
        "level": level,
        "title": {"es": es, "en": en},
        "objectives": objectives,
        "skills": [sid],
        "links": [{"kind": kind, "id": ref} for kind, ref in links],
        "pending": not bool(links),
    }

def _module(mid, requires, es, en, summary_es, summary_en, specs):
    units = []
    for suffix, level, title_es, title_en, objectives, skill_id, links in specs:
        units.append(_unit(mid, suffix, level, title_es, title_en, objectives, skill_id, links))
    return {
        "id": mid,
        "requires": requires,
        "title": {"es": es, "en": en},
        "summary": {"es": summary_es, "en": summary_en},
        "units": units,
        "assessment": {"id": mid, "pass": 0.7, "bank": None},
        "project": {"criteria": [], "checklists": []},
    }

MODULES = []
SKILLS = []

def add(mid, requires, category, title_es, title_en, summary_es, summary_en, specs):
    MODULES.append(_module(mid, requires, title_es, title_en, summary_es, summary_en, specs))
    for suffix, level, title_es, title_en, objectives, skill_id, links in specs:
        SKILLS.append(_skill(skill_id, category, title_es, title_en, mid))

add("fs01", [], "web", "Fundamentos de la web", "Web foundations",
    "Cómo funciona la web, HTML semántico y accesibilidad.",
    "How the web works, semantic HTML and accessibility.", [
    ("http", "fundamentos", "Internet, HTTP y navegador", "Internet, HTTP and the browser",
     ["Explicar cliente, servidor, DNS y ciclo de una petición", "Leer métodos y códigos HTTP habituales"],
     "fs-web-protocols", [("resource", "res-mdn-http")]),
    ("html", "fundamentos", "HTML semántico", "Semantic HTML",
     ["Construir páginas con estructura semántica", "Crear formularios y asociar etiquetas correctamente"],
     "fs-html", [("resource", "res-mdn-html"), ("block", "marcas:mar-html")]),
    ("a11y", "intermedio", "Accesibilidad web", "Web accessibility",
     ["Aplicar estructura, nombres accesibles y navegación por teclado", "Detectar barreras comunes"],
     "fs-accessibility", [("resource", "res-w3c-wai-tutorials")]),
])
add("fs02", ["fs01"], "web", "CSS y diseño adaptable", "CSS and responsive design",
    "Maquetación, responsive design y buenas prácticas visuales.",
    "Layout, responsive design and maintainable styling.", [
    ("css", "fundamentos", "CSS, cascada y especificidad", "CSS, cascade and specificity",
     ["Aplicar selectores y entender la cascada", "Organizar estilos reutilizables"],
     "fs-css", [("resource", "res-mdn-css")]),
    ("layout", "intermedio", "Flexbox, Grid y responsive", "Flexbox, Grid and responsive design",
     ["Crear layouts con Flexbox y Grid", "Adaptar interfaces a móvil y escritorio"],
     "fs-layout", [("resource", "res-mdn-css")]),
    ("design", "intermedio", "Diseño de interfaces", "Interface design",
     ["Mantener jerarquía visual y consistencia", "Probar interfaces con distintos tamaños"],
     "fs-ui", [("resource", "res-fullstackopen")]),
])
add("fs03", ["fs02"], "frontend", "JavaScript moderno", "Modern JavaScript",
    "Lenguaje, DOM, asincronía, módulos y consumo de APIs.",
    "Language fundamentals, DOM, async, modules and API consumption.", [
    ("syntax", "fundamentos", "JavaScript y estructuras de datos", "JavaScript and data structures",
     ["Usar funciones, arrays, objetos y módulos", "Aplicar scope y manejo de errores"],
     "fs-javascript", [("resource", "res-mdn-js"), ("block", "js:js-fundamentos")]),
    ("dom", "fundamentos", "DOM y eventos", "DOM and events",
     ["Actualizar la interfaz desde JavaScript", "Gestionar eventos y formularios"],
     "fs-dom", [("block", "js:js-dom")]),
    ("async", "intermedio", "Promesas, async/await y fetch", "Promises, async/await and fetch",
     ["Consumir APIs con fetch", "Gestionar estados de carga y error"],
     "fs-async", [("resource", "res-mdn-js"), ("block", "js:js-asincronia")]),
])
add("fs04", ["fs03"], "frontend", "TypeScript y React", "TypeScript and React",
    "Tipado estático y construcción de interfaces con componentes.",
    "Static typing and component-based user interfaces.", [
    ("ts", "intermedio", "TypeScript", "TypeScript",
     ["Definir tipos, interfaces y generics", "Tipar funciones y respuestas de API"],
     "fs-typescript", [("resource", "res-typescript-handbook")]),
    ("react", "intermedio", "React: componentes y estado", "React: components and state",
     ["Componer interfaces con componentes", "Gestionar props, estado, efectos y formularios"],
     "fs-react", [("resource", "res-react-learn"), ("resource", "res-fullstackopen")]),
    ("frontend-arch", "avanzado", "Arquitectura frontend", "Frontend architecture",
     ["Separar componentes, servicios y estado", "Gestionar rutas y errores de interfaz"],
     "fs-frontend-architecture", [("resource", "res-fullstackopen")]),
])
add("fs05", ["fs03"], "programming", "Python profesional", "Professional Python",
    "Python mantenible, tipado, entornos, paquetes y pruebas.",
    "Maintainable Python, typing, environments, packages and tests.", [
    ("python", "fundamentos", "Sintaxis y estructuras de Python", "Python syntax and data structures",
     ["Usar tipos, control, funciones y colecciones", "Leer y escribir módulos"],
     "fs-python", [("resource", "res-python-tutorial"), ("block", "programacion:prog-ut2")]),
    ("oop", "intermedio", "POO y diseño modular", "OOP and modular design",
     ["Aplicar clases, composición y encapsulación", "Separar responsabilidades"],
     "fs-python-oop", [("concept", "poo"), ("block", "programacion:prog-ut4")]),
    ("quality", "intermedio", "Tipado, excepciones y testing", "Typing, exceptions and testing",
     ["Añadir anotaciones de tipos", "Crear pruebas unitarias con pytest"],
     "fs-python-quality", [("resource", "res-pytest-docs"), ("resource", "res-python-typing")]),
])
add("fs06", ["fs05"], "backend", "Backend y APIs con FastAPI", "Backend and APIs with FastAPI",
    "HTTP, REST, validación, autenticación y diseño de servicios.",
    "HTTP, REST, validation, authentication and service design.", [
    ("rest", "fundamentos", "Diseño de APIs REST", "REST API design",
     ["Diseñar recursos, métodos y códigos de estado", "Documentar contratos OpenAPI"],
     "fs-rest", [("resource", "res-mdn-http")]),
    ("fastapi", "intermedio", "FastAPI y Pydantic", "FastAPI and Pydantic",
     ["Crear endpoints y validar esquemas", "Usar dependencias y separar capas"],
     "fs-fastapi", [("resource", "res-fastapi-tutorial")]),
    ("auth", "avanzado", "Autenticación y autorización", "Authentication and authorization",
     ["Aplicar control de acceso por roles", "Proteger sesiones, secretos y datos"],
     "fs-api-security", [("resource", "res-owasp-cheatsheets"), ("resource", "res-fastapi-tutorial")]),
])
add("fs07", ["fs06"], "databases", "Bases de datos", "Databases",
    "Modelado relacional, SQL, PostgreSQL y persistencia.",
    "Relational modelling, SQL, PostgreSQL and persistence.", [
    ("model", "fundamentos", "Modelado relacional", "Relational modelling",
     ["Diseñar tablas, claves y relaciones", "Aplicar normalización básica"],
     "fs-data-model", [("resource", "res-harvard-cs50sql"), ("block", "sql:bd-ud2")]),
    ("sql", "fundamentos", "SQL y consultas", "SQL and queries",
     ["Escribir SELECT, JOIN y agregaciones", "Usar transacciones e índices"],
     "fs-sql", [("resource", "res-postgresql-docs"), ("block", "sql:bd-ud3")]),
    ("persistence", "avanzado", "ORM y migraciones", "ORM and migrations",
     ["Separar persistencia y lógica de negocio", "Gestionar cambios de esquema"],
     "fs-persistence", [("resource", "res-fastapi-tutorial"), ("resource", "res-postgresql-docs")]),
])
add("fs08", ["fs04", "fs07"], "engineering", "Integración full stack y seguridad", "Full-stack integration and security",
    "Integración frontend-backend, validación y protección de datos.",
    "Frontend-backend integration, validation and data protection.", [
    ("integration", "intermedio", "Integrar React con FastAPI", "Integrating React with FastAPI",
     ["Consumir APIs desde el frontend", "Gestionar CORS, errores y estados de carga"],
     "fs-integration", [("resource", "res-fullstackopen")]),
    ("validation", "avanzado", "Validación y gestión de errores", "Validation and error handling",
     ["Validar entradas en cliente y servidor", "Evitar filtraciones en mensajes de error"],
     "fs-validation", [("resource", "res-owasp-cheatsheets")]),
    ("security", "avanzado", "Seguridad web y OWASP", "Web security and OWASP",
     ["Reconocer riesgos web frecuentes", "Aplicar controles de autorización y protección de secretos"],
     "fs-web-security", [("resource", "res-owasp-top10"), ("resource", "res-owasp-api-top10")]),
])
add("fs09", ["fs08"], "devops", "Testing, CI/CD y despliegue", "Testing, CI/CD and deployment",
    "Pruebas automatizadas, contenedores y despliegue reproducible.",
    "Automated testing, containers and reproducible deployment.", [
    ("tests", "intermedio", "Testing unitario, integración y E2E", "Unit, integration and E2E testing",
     ["Probar backend y frontend", "Crear pruebas de flujos críticos"],
     "fs-testing", [("resource", "res-pytest-docs"), ("resource", "res-fullstackopen")]),
    ("docker", "intermedio", "Docker y Compose", "Docker and Compose",
     ["Crear imágenes reproducibles", "Levantar frontend, API y base de datos con Compose"],
     "fs-docker", [("resource", "res-docker-docs")]),
    ("cicd", "avanzado", "GitHub Actions y despliegue", "GitHub Actions and deployment",
     ["Automatizar lint, tests y build", "Desplegar con configuración y secretos separados"],
     "fs-delivery", [("resource", "res-github-actions"), ("resource", "res-12factor")]),
])
add("fs10", ["fs09"], "professional", "Arquitectura y proyecto final", "Architecture and capstone",
    "Diseño de sistemas, documentación técnica y portfolio demostrable.",
    "System design, technical documentation and a demonstrable portfolio.", [
    ("architecture", "avanzado", "Arquitectura de aplicaciones", "Application architecture",
     ["Separar capas y definir límites", "Justificar decisiones con sus trade-offs"],
     "fs-architecture", [("resource", "res-harvard-cs50web")]),
    ("observability", "profesional", "Observabilidad y mantenimiento", "Observability and maintenance",
     ["Añadir logs y health checks", "Diagnosticar errores en un entorno desplegado"],
     "fs-observability", [("resource", "res-google-sre")]),
    ("capstone", "profesional", "Proyecto full stack y portfolio", "Full-stack project and portfolio",
     ["Construir y desplegar una aplicación completa", "Documentar arquitectura, tests, seguridad y demo"],
     "fs-capstone", [("resource", "res-fullstackopen")]),
])

STAGES = [
    {"id": "fs-stage-01", "months": 2, "modules": ["fs01", "fs02"], "title": {"es": "Fundamentos web y CSS", "en": "Web and CSS foundations"}},
    {"id": "fs-stage-02", "months": 2, "modules": ["fs03", "fs04"], "title": {"es": "JavaScript, TypeScript y React", "en": "JavaScript, TypeScript and React"}},
    {"id": "fs-stage-03", "months": 2, "modules": ["fs05", "fs06"], "title": {"es": "Python y backend", "en": "Python and backend"}},
    {"id": "fs-stage-04", "months": 2, "modules": ["fs07", "fs08"], "title": {"es": "Datos e integración", "en": "Data and integration"}},
    {"id": "fs-stage-05", "months": 2, "modules": ["fs09", "fs10"], "title": {"es": "Calidad, despliegue y portfolio", "en": "Quality, deployment and portfolio"}},
]
PROJECTS = []
CHECKLISTS = {}
ROLES = []
