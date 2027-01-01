# PLD Academy: roadmap maestro

Plan priorizado para llevar PLD a PLD Academy sin cambiar la arquitectura. Punto de partida:
[auditoría del 30/12/2026](PLD_ACADEMY_AUDIT.md). Estado de cada sesión: [LOOP_STATE](PLD_ACADEMY_LOOP_STATE.md).

Estados: `PENDING`, `IN_PROGRESS`, `BLOCKED`, `IMPLEMENTED`, `TESTING`, `VERIFIED` (con pruebas; «en rama» = falta fusionar).
Tamaño: **S** un PR pequeño · **M** un PR grande o dos · **L** de 3 a 6 PR · **XL** más, y conviene partirlo. No son plazos: lo que manda
son las decisiones, la revisión y, en los cursos, la revisión del contenido por una persona.

## 1. Decisiones del autor

D5 está aprobada. Las demás decisiones siguen pendientes y bloquean únicamente sus dependencias.

| Id | Pregunta | Opciones | Recomendación |
|---|---|---|---|
| D1 | ¿Se sustituye DEC-001 («sin SaaS, aulas ni multi-tenancy»)? | A) Sí, PLD Academy es el objetivo. B) Solo la parte individual por ahora | **B**: LMS individual primero; lo institucional, tras el piloto (#112) |
| D2 | ¿Cambia ya el nombre visible a «PLD Academy»? | A) Ahora. B) Al publicar la versión que lo justifique | **B**. DEC-022 reserva «Academy» para el plan de centros: hay que resolver ese choque antes |
| D3 | ¿Se puede completar una lección del PCAP con el botón? Hoy da 50 XP y vale para el certificado | A) Como ahora. B) El botón marca «leída»; completar exige pasar los tests. C) B solo para el certificado | **C**: cumple el encargo sin quitar progreso ni XP a nadie |
| D4 | ¿Se pueden marcar temas de AI Academy sin contenido? | A) Sí. B) No, y lo ya marcado se conserva pero no suma | **B** |
| D5 | ¿Qué debe tener un curso para llamarse «disponible»? | A) Lecciones y una pregunta. B) Lecciones completas, prácticas, evaluación con nota y horas reales justificadas | **APROBADA: B**. Aplicable a todos los cursos y academias. Especificación: [PLD_COURSE_RELEASE_STANDARD.md](PLD_COURSE_RELEASE_STANDARD.md) |
| D6 | ¿Un nombre para los tres sitios que hablan de rutas (Rutas, Academia de programación, Mi Carrera en IA)? | A) Dejarlos. B) Una sola entrada de menú, «Rutas» | **B**, cuando `feat/rutas-aprendizaje` esté fusionada |
| D7 | Centros: ¿quién es responsable de los datos y qué edad tienen los alumnos? | Legal, no técnica | Resolver con asesoría antes de guardar un solo alumno real |
| D8 | ¿Milo sale a producción? NEXARO solo está en local | A) Seguir en local. B) Exponer NEXARO. C) Otro proveedor | **A** hasta tener medida la calidad y el coste (#113) |

## 2. Matriz de módulos y dependencias

| Módulo del encargo | Hoy | Falta | Depende de |
|---|---|---|---|
| LMS y catálogo | Cursos reales en 3 formatos | Catálogo único con nivel, horas, requisitos, versión y estado editorial derivado de evidencias | Estándar D5 aprobado |
| Learning Paths | `VERIFIED` en rama: 6 rutas | Unificar nombres | D6 |
| Lecciones | DAW, POO, PCAP y Excel completas; IA, breve | Formato común y control de completitud | Estándar D5 aprobado |
| Coding Labs | Python | JavaScript (Worker), SQL (SQLite en WASM), HTML y CSS (iframe aislado) | Decisión de arquitectura por la dependencia de SQL |
| Evaluaciones | Test, código, fórmulas y simulacros; servidor solo en el PCAP | Banco privado en el servidor, intentos configurables, respuesta abierta | D3 |
| Milo | Backend y panel; pila #255-#257 | Fusionar la pila y evaluar calidad | Revisión de #255 |
| Proyectos y portfolio | Entrega con rúbrica en la Academia | Portfolio público opcional | Privacidad |
| Gamificación | XP, niveles, rachas, 20 logros | Retos semanales; extender XP a otros cursos (DEC-022 lo descarta) | Decisión del autor |
| Certificados verificables | Impresos en el navegador | Emisión en el servidor, identificador y página pública | Evaluaciones en el servidor |
| Institucional | Prototipo (#223) | Centros, roles, permisos, aislamiento y auditoría | D1, D7 |
| Analítica docente | No | Eventos y consentimiento | Institucional, #115 |
| Comunidad | No | Moderación primero | LMS estable |
| Suscripciones | Derechos en el servidor | Productos, planes y proveedor de pago | #114 y autorización |

## 3. Fases

### Fase 0 · Auditoría — `VERIFIED`

### Fase 1 · Fundación — `IN_PROGRESS`

| Tarea | Tamaño | Estado |
|---|---|---|
| F1.1 Aislamiento del progreso entre cuentas (PA-01) · #272 | S | `VERIFIED` en rama |
| F1.2 Rutas mal codificadas (PA-02) · #273 | S | `VERIFIED` en rama |
| F1.3 Lecciones durante la sincronización (PA-03) · #274 | S | `VERIFIED` en rama |
| F1.4 Exportación RGPD completa (PA-04) · #275 | S | `VERIFIED` en rama |
| F1.5 Título de las semanas de ciberseguridad (PA-05) · #276 | S | `VERIFIED` en rama |
| F1.6 Texto del certificado (PA-06) · #277 | S | `VERIFIED` en rama |
| F1.7 Publicar #270 y ordenar los PR abiertos (§4) | M | `BLOCKED`: fusiona el autor |
| F1.8 Producción: IP del cliente, restauración en Neon, correo y Google (#111) | M | `BLOCKED`: necesita acceso |
| F1.9 Accesibilidad manual con lector de pantalla y móvil real (#108) | M | `BLOCKED`: necesita una persona |
| F1.10 `createSyncedStore` para los nueve almacenes (diez con las rutas) | M | `PENDING`, después de F1.7 |
| F1.11 Registro único de zonas en `app.js` | M | `PENDING`, después de F1.7 |

### Fase 2 · Academia — tamaño XL

| Tarea | Tamaño | Estado |
|---|---|---|
| F2.1 Learning Paths · #278 | M | `VERIFIED` en rama |
| F2.2 Estándar de curso y catálogo único | M | `IN_PROGRESS`: contrato normalizado, evaluador, tests y etiquetas conservadoras integrados; faltan adaptadores por formato, auditoría de datos y CI |
| F2.3 AI Fundamentals completo con ese estándar y, después, cursos 02-05 | L | `PENDING`: desbloqueada por D5; requiere autoría y revisión humana del contenido |
| F2.4 Completar lecciones y certificado con evidencia | S | `BLOCKED`: D3 |
| F2.5 Módulos de DAW que faltan (#107) | XL | `PENDING`; el contenido lo revisa una persona |
| F2.6 Coding Lab de JavaScript | M | `PENDING`, sin dependencias nuevas |
| F2.7 Coding Labs de SQL y HTML/CSS | L | `BLOCKED`: ADR previo |

### Fase 3 · Inteligencia artificial — tamaño L

F3.1 Revisar y fusionar #255, #256 y #257, en ese orden · F3.2 Evaluar la calidad con preguntas revisadas · F3.3 Milo en los demás
cursos · F3.4 Producción (`BLOCKED`: D8).

### Fase 4 · Plataforma profesional — tamaño XL

F4.1 Evaluaciones en el servidor con banco privado (L) · F4.2 Certificados verificables (M, tras F4.1) · F4.3 Institucional (XL, `BLOCKED`:
D1 y D7) · F4.4 Analítica (L) · F4.5 Comunidad (XL, la última).

### Fase 5 · Producto comercial — tamaño L

`BLOCKED`: validar la demanda (#114) y autorización expresa. Nada de cobros hasta entonces.

## 4. Orden propuesto de ramas y PR

1. **#270** (`release/1.1.0-beta.1`). Es la base estable. Lista de comprobación en su descripción.
2. Correcciones, en cualquier orden y empezando por **#272** (P0): #273, #274, #275, #276 y #277.
3. #278 (rutas, sustituye a #229) y la documentación (`docs/pld-academy`).
4. #255 → #256 → #257 (Milo).
5. Decidir #253 (diseño) antes de tocar más pantallas: afecta a todas.

Las ramas de 2 y 3 se han integrado juntas sobre #270 sin conflictos. Propuesta de cierre, **a decisión del autor**: #229 (sustituido),
#237 (lo cubre #269, ya fusionado), y #246 y #258, que habría que volver a proponer sobre `main` si siguen interesando. #223 se queda
como referencia visual hasta decidir D1 y D7.
