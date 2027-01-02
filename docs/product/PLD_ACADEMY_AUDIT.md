# PLD Academy: auditoría inicial (Fase 0)

**Fecha:** 30/12/2026 · **Commit auditado:** `41d2a3e` (`main`) · Es una foto: no se actualiza. El estado vivo está en
[PLD_ACADEMY_LOOP_STATE.md](PLD_ACADEMY_LOOP_STATE.md) y el plan en [PLD_ACADEMY_MASTER_ROADMAP.md](PLD_ACADEMY_MASTER_ROADMAP.md).

Marcas: **[H]** comprobado ejecutándolo o leyendo el código · **[U]** no se ha podido comprobar.

## 1. Conclusión

`main` está sano y es bastante más que un prototipo: arquitectura coherente, sincronización con versiones, 100 % de cobertura en
el backend y todas las pruebas en verde. No hace falta reescribir nada. Los tres problemas de fondo son otros:

1. **Más anchura que profundidad.** Hay muchas áreas de estudio y varias son sobre todo temarios. AI Academy anuncia 20 cursos y 296 temas: hay 8
   lecciones escritas, con unas 1.000 palabras en total y una pregunta cada una, para un curso que anuncia 8 horas.
2. **26 pull requests abiertos**, casi todos borradores, sobre dos bases distintas. Es la mayor fuente de trabajo perdido.
3. **Decisiones escritas que se contradicen.** DEC-001 dice «sin SaaS, sin aulas»; el encargo de PLD Academy pide lo contrario.

## 2. Pruebas ejecutadas sobre `main` [H]

| Comprobación | Resultado |
|---|---|
| Ruff (lint y formato) | Correcto |
| Backend (pytest, SQLite) | 1006 pasan, 17 omitidas (necesitan PostgreSQL), cobertura 100 % |
| Backend en PostgreSQL 16 real: migraciones, límites, versiones, concurrencia, copia y restauración | 34 pasan |
| `alembic upgrade head`, `alembic check` y `downgrade base` | Correcto; modelos y esquema coinciden |
| Frontend unitarias | 613 pasan |
| E2E y axe (Chromium 1243) | 301 pasan |
| 13 comprobaciones de contenido (`--check`) | Al día |
| `pip-audit` y `npm audit` | Sin vulnerabilidades conocidas |
| WebKit | [U] en este entorno; en la CI del mismo commit pasa |
| Producción (`/api/v1/ready`, IP real tras Cloudflare, Google, correo) | [U] |

## 3. Pull requests y ramas citados en el encargo [H]

| PR | Estado real | Observación |
|---|---|---|
| #199 AI Academy | **Fusionado** en `main` el 06/12/2026 | Nada pendiente |
| #216 AI Academy para la beta | **Fusionado** en `release/beta-0.1.0` el 26/11/2026 | Superado por #199 |
| #223 Academia institucional | Abierto, borrador, base `release/beta-0.1.0` | Demo con datos sintéticos en `localStorage`. 19 archivos en conflicto con `main` |
| #229 Learning Paths | Abierto, borrador, CI en rojo | 17 archivos en conflicto con `main`. Causa del fallo encontrada (§4) |
| #270 `release/1.1.0-beta.1` | Abierto, borrador, CI en verde | 4 commits sobre `main`, sin conflictos. Recoge lo útil de la beta anterior |

`release/beta-0.1.0` está 22 commits por detrás de `main` y choca en 17 archivos: **#270 la sustituye**. Los PR que apuntan a ella (#223,
#229, #237, #246 y #258) no llegarán a `main` tal como están. No se ha borrado ni cerrado nada.

Otros PR vivos con código: Milo #255 → #256 → #257 (pila sobre `main`; #255 se fusiona sin conflictos), diseño #253 (solo choca en el
CHANGELOG), cabeceras de Cloudflare #264 (choca en 4 archivos), Rust #260 y recursos #265.

## 4. Defectos encontrados

| Id | Prioridad | Defecto | Evidencia | Estado |
|---|---|---|---|---|
| PA-01 | P0 | Si no cabía el apartado del progreso de otra cuenta, el error se ignoraba con el dueño ya cambiado: la fusión subía a la cuenta B lo de la A | Reproducido con cuota llena y con un apartado dañado | Corregido en rama |
| PA-02 | P1 | Un `%` mal codificado en la dirección dejaba en blanco 6 rutas; en las lecciones, además, cortaba el arranque y no se recuperaba la sesión | Reproducido en Chromium | Corregido en rama |
| PA-03 | P1 | Una lección completada mientras respondía `/progress/import` desaparecía; un 5xx en ese momento rompía el inicio de sesión y no se reintentaba | E2E que falla con el código anterior | Corregido en rama |
| PA-04 | P2 | La exportación RGPD no incluía `entitlements` | Lectura del código | Corregido en rama |
| PA-05 | P2 | Cada semana de ciberseguridad tenía dos `<h1>` con el mismo `id` y el foco iba al equivocado | Código y E2E | Corregido en rama |
| PA-06 | P2 | El certificado del PCAP afirmaba «con ejercicios corregidos» aunque las lecciones se marquen a mano | Código | Texto corregido en rama; el criterio es la decisión D3 |
| PA-07 | P2 | #229: `VIEWS.paths.render` devuelve `""` y `refreshProgressViews()` vacía la vista si `lessons.json` llega tarde | Reproducido reteniendo el archivo; sin ese `render` no ocurre | Resuelto en la versión nueva (`feat/rutas-aprendizaje`) |
| PA-08 | P2 | Marcar temas de AI Academy sin contenido suma progreso al curso y al itinerario | Código (`setLesson` sobre temas «En preparación») | Decisión D4 |

## 5. Inventario funcional

| Sistema | Qué hay de verdad [H] | Estado |
|---|---|---|
| Autenticación | Registro, login, Google, recuperación por email, cookie HttpOnly, renovación, cierre en todos los dispositivos, exportar y borrar | Verificado |
| Progreso | Documentos por curso con versión (409/428), fusión y reintentos; lecciones e intentos en tablas | Verificado |
| Núcleo de Python | 31 conceptos (10 de POO) y 387 ejercicios | Verificado |
| Curso y examen PCAP | 27 lecciones, 126 preguntas; simulacro corregido por el servidor | Verificado |
| Cursos de DAW | 6 cursos, 56 lecciones, 520 preguntas. Faltan 0483, 0613, 0614 y 0615 | Verificado, cobertura parcial |
| Excel profesional | 15 unidades, 190 ejercicios y motor de fórmulas propio | Verificado, 5 módulos publicados |
| Academia de programación | Ruta full stack: 1 módulo de 8 con contenido (11 lecciones) | Implementado, parcial |
| Ciberseguridad | 16 semanas de guion con cuestionario; los laboratorios no se comprueban | Implementado |
| AI Academy | 8 lecciones breves de 296 temas | En desarrollo |
| Mi Carrera en IA | 8 módulos, 90 unidades y competencias; las unidades enlazan, sin contenido propio | Implementado como guía |
| Ejecución de Python | Pyodide en Worker, aislada, límite de tiempo y botón Detener | Verificado |
| Otros lenguajes en Coding Labs | JavaScript, SQL, HTML y CSS se estudian, no se ejecutan en la web | Pendiente |
| XP, niveles, rachas y logros | Calculados a partir de hechos: repetir no duplica. Solo cuentan el curso y el examen PCAP | Verificado, alcance limitado |
| Repaso adaptativo | Repaso espaciado común, dominio, olvido y planificador | Verificado; sin validar con alumnos (#112) |
| Tutor de IA | Backend desacoplado y panel, desactivados por defecto. Según #255, el de `main` usa un contrato de NEXARO que ya no existe; ese PR lo adapta | Bloqueado por #255 |
| Certificados | Se generan en el navegador; solo el simulacro del PCAP está verificado por el servidor | Implementado, no verificable |
| Planes y derechos | Tabla `entitlements` y pantalla informativa, sin cobros ni bloqueos | Implementado |
| Institucional | Solo el prototipo de #223; en `main` no hay roles, centros ni grupos | Pendiente |
| Comunidad, analítica para docentes, administración | No existe nada | Pendiente |
| PWA | Instalable, 180 archivos sin conexión, avisa de versión nueva. Sin notificaciones | Verificado |

## 6. Deuda técnica

| Deuda | Impacto | Propuesta |
|---|---|---|
| Nueve almacenes repiten unas 60 líneas de `createSyncGate` + `createDocSync` + `createUploader` | Cada curso nuevo copia el bloque y hay que acordarse de `flushAll()` y `COURSES` | Fábrica `createSyncedStore`, migrando de uno en uno |
| Tres formatos de curso (DAW/Excel, Academia de programación y AI Academy) | AI Academy no tiene generador ni registro de ids, y su código está compactado | Llevar AI Academy al generador de la Academia (decisión D5) |
| `app.js` (1042 líneas): cada zona se declara en 5 sitios | Los conflictos de #223 y #229 nacen ahí | Registro único de zonas, después de fusionar #270 |
| `index.html` carga 23 hojas de estilo en todas las rutas | Bloquean el primer pintado | Cargar la de cada zona con su módulo; medir antes |
| `CHANGELOG.md`: casi todo el historial está en «Sin publicar» | Choca en cada rama | Cerrar versión al publicar 1.1.0-beta.1 |

## 7. Qué no se ha comprobado

Producción (base de datos, IP del cliente, correo y Google), WebKit en local, lector de pantalla, móvil real, rendimiento con Lighthouse,
la protección de `main` (GitHub no deja leerla con este acceso; no hay *rulesets* definidos) y el contenido pedagógico de cada curso.
