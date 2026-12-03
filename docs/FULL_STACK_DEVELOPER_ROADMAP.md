# Full Stack Developer Roadmap — PLD

## Estado

Diseño de integración sobre `release/beta-0.1.0`. Esta especificación no activa todavía un catálogo de runtime ni modifica el progreso de usuarios. La activación requiere generar el catálogo con `scripts/career/build_career.py`, validar IDs y referencias, ejecutar las pruebas y revisar la interfaz.

## Objetivo

Añadir un itinerario profesional Full Stack Developer a Career Roadmap, compatible con el itinerario Applied AI Engineer y con Programming Path. El itinerario guía al alumno desde fundamentos web hasta diseñar, probar, desplegar y mantener una aplicación Full Stack.

El itinerario es una capa de navegación y evaluación. Los cursos, ejercicios, bancos, proyectos y mecanismos de progreso existentes siguen siendo la fuente de verdad.

## Decisiones de arquitectura

- Mantener HTML, CSS y JavaScript ES Modules. No introducir React en el propio frontend de PLD.
- Mantener FastAPI como backend de PLD.
- Catálogo bilingüe estático generado desde `scripts/career/`.
- Reutilizar el documento `career`, `career-store.js`, `career-data.js`, sincronización y fusión existentes.
- No añadir tablas, endpoints, migraciones ni almacenes de progreso paralelos.
- No editar manualmente JSON generado.
- No activar el itinerario hasta que el generador y CI validen catálogo, IDs, recursos y referencias.
- El progreso de unidad no equivale a dominio de competencia. Las competencias deben derivarse de evaluaciones, práctica y evidencias verificables.
- El itinerario debe funcionar sin conexión cuando se haya descargado el catálogo y no debe depender de servicios externos para mostrar el currículo.

## Itinerario propuesto

| Módulo | Contenido | Evidencia esperada |
|---|---|---|
| FS01. Fundamentos web | Internet, HTTP, HTML semántico, CSS, responsive y accesibilidad | Sitio responsive con formularios accesibles |
| FS02. JavaScript | ES modules, DOM, eventos, asincronía, Fetch, JSON y manejo de errores | Aplicación cliente que consume una API |
| FS03. TypeScript y frontend | Tipos, interfaces, componentes, React, estado, routing y formularios | Panel de administración con React y TypeScript |
| FS04. Python profesional | POO, typing, excepciones, módulos, async, testing y packaging | Servicio Python modular con pruebas |
| FS05. Backend y APIs | FastAPI, REST, HTTP, Pydantic, validación, OpenAPI y arquitectura por capas | API documentada con operaciones CRUD |
| FS06. Datos | SQL, PostgreSQL, modelado, relaciones, transacciones, índices, ORM y migraciones | Esquema relacional y migraciones reproducibles |
| FS07. Integración y seguridad | Autenticación, autorización, sesiones/tokens, CORS, validación, OWASP y secretos | Aplicación con roles, permisos y pruebas negativas |
| FS08. Calidad | Pytest, pruebas de frontend, integración, E2E, accesibilidad y revisión de código | Pipeline de pruebas con cobertura y criterios |
| FS09. Entrega y operación | Git, Docker, Compose, variables, Nginx, CI/CD, logs y despliegue | Aplicación desplegada y documentada |
| FS10. Arquitectura y proyecto final | Diseño modular, rendimiento, caché, observabilidad, decisiones técnicas y mantenimiento | SaaS Full Stack desplegado con demo, tests y documentación |

### Especialización tecnológica

Stack principal del itinerario:

- Frontend: HTML5, CSS3, JavaScript moderno, TypeScript y React.
- Backend: Python y FastAPI.
- Datos: PostgreSQL; Redis como contenido avanzado opcional.
- Testing: Pytest, Vitest y Playwright.
- Infraestructura: GitHub Actions, Docker, Docker Compose y Nginx.

Next.js, Node.js/Express, Kubernetes y cloud avanzado quedan como ampliaciones optativas. No deben bloquear la finalización del itinerario Full Stack con Python.

## Reutilización de PLD y proyectos del alumno

| Área | Fuente que debe auditarse y reutilizarse |
|---|---|
| HTML y CSS | Curso Lenguajes de Marcas y recursos MDN/W3C existentes |
| JavaScript | Unidades y bloques existentes de JavaScript |
| Python | Curso Python, conceptos, ejercicios y proyectos existentes |
| SQL | Curso SQL y bancos actuales |
| Git y Linux | Curso Entornos y recursos MIT Missing Semester / Pro Git |
| FastAPI y PostgreSQL | Unidades del roadmap Applied AI Engineer que ya cubren backend y datos |
| Docker y CI/CD | Recursos y evidencias ya presentes en Career / proyectos |
| Seguridad | Cursos y recursos OWASP existentes |
| Proyecto integrador | JobRadar, NEXARO AI y Python Learning Dashboard como repositorios/laboratorios externos |

No se deben duplicar las lecciones de DAW ni copiar teoría de recursos externos. Una unidad debe enlazar a IDs existentes; si falta contenido, debe declarar un gap específico y justificarlo.

## Proyectos y evidencias

Los repositorios existentes se reutilizan como laboratorios, sin clonar su progreso ni crear copias dentro de PLD:

1. **Portfolio profesional:** HTML, CSS, JavaScript, responsive y accesibilidad.
2. **JobRadar:** frontend, API, persistencia, autenticación, filtros, pruebas y despliegue.
3. **NEXARO AI:** API, arquitectura modular, Docker, configuración y observabilidad.
4. **Python Learning Dashboard:** calidad de código, PWA, integración frontend/backend y documentación.

Una evidencia puede ser un enlace HTTPS a un repositorio, pull request, commit, demo, informe de pruebas o despliegue. La evidencia debe asociarse a criterios concretos y no debe elevar automáticamente el dominio sin evaluación.

## Modelo de evaluación

- Evaluación de módulo: umbral inicial 70 %, configurable por catálogo y validado por pruebas.
- Competencias: derivadas de evaluaciones, práctica y criterios de proyecto según las reglas existentes.
- Proyecto: criterios verificables; no basta con marcar una casilla.
- Revisión: las competencias y evidencias pueden caducar o requerir revisión según las reglas ya existentes.
- Los módulos opcionales se identifican como ampliación y no bloquean el objetivo Full Stack con Python.

## Plan de implementación

### Fase 0 — Auditoría de reutilización
- Comparar el borrador Programming Path con los cursos, bloques, conceptos y recursos de release.
- Comparar Applied AI Engineer para identificar unidades reutilizables de FastAPI, PostgreSQL, Docker y seguridad.
- Inventariar proyectos y criterios existentes.
- Identificar brechas reales de TypeScript, React, frontend testing e integración Full Stack.

### Fase 1 — Catálogo
- Definir fuente de datos independiente `full_stack_developer.py`.
- Registrar IDs estables y únicos bajo `full-stack-developer`.
- Añadir la fuente al generador sin alterar los roadmaps actuales.
- Generar JSON e índice mediante el script oficial.
- Ejecutar `python scripts/career/build_career.py --check`.

### Fase 2 — Experiencia de usuario
- Permitir seleccionar el itinerario desde Career sin perder el progreso de Applied AI Engineer.
- Mostrar resumen, etapas, módulos, unidades, competencias y proyectos.
- Mantener el itinerario actual por defecto para usuarios existentes.
- Conservar foco, estado de formularios, navegación por teclado y compatibilidad con tema claro/oscuro.

### Fase 3 — Evaluación y evidencias
- Reutilizar evaluaciones existentes cuando cubran los objetivos.
- Añadir evaluaciones solo para brechas verificadas.
- Asociar JobRadar, NEXARO AI y PLD a criterios del itinerario.
- Guardar evidencias en el documento Career existente y probar la fusión entre dispositivos.

### Fase 4 — Calidad y publicación
- Pruebas del generador, IDs y referencias.
- Pruebas unitarias de selección, progreso y competencias.
- E2E de inscripción, cambio de itinerario, evaluaciones y evidencias.
- Accesibilidad WCAG 2.2 AA, responsive, tema claro/oscuro e idioma inglés.
- Comprobar precache y funcionamiento offline.
- No fusionar a `main` ni desplegar producción automáticamente.

## Criterios de aceptación

- El usuario puede elegir Full Stack Developer y conservar el progreso del itinerario anterior.
- El catálogo tiene entre 8 y 10 módulos, unidades con objetivos medibles y prerrequisitos explicables.
- Todas las referencias a conceptos, bloques y recursos existen.
- Ninguna lección, banco, proyecto o almacén de progreso se duplica.
- Las competencias se calculan con las fuentes de evaluación existentes.
- El itinerario no se considera completado solo por marcar unidades como estudiadas.
- Los proyectos permiten adjuntar evidencias verificables.
- La interfaz funciona en español e inglés, con teclado, móvil, tema claro/oscuro y sin conexión.
- El generador `--check`, las pruebas y CI pasan sin debilitar tests existentes.
- No hay cambios en producción hasta una revisión y aprobación explícitas.
