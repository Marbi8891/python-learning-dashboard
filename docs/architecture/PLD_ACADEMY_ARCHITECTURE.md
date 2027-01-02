# PLD Academy: mapa de arquitectura

Cómo encajan las piezas y dónde va lo nuevo. El detalle está en los documentos enlazados y las decisiones, en
[DECISIONS.md](../DECISIONS.md). Comprobado sobre `41d2a3e` (30/12/2026).

## 1. Vista general

```mermaid
flowchart LR
  subgraph Navegador["Navegador · GitHub Pages"]
    UI["index.html + app.js<br/>rutas #/…"]
    Z["Zonas con carga diferida<br/>learn · pcap · daw · excel · academy<br/>ai-academy · cyber · career · panel"]
    ST["Almacenes<br/>localStorage pld:*"]
    W["Web Worker<br/>Pyodide"]
    SW["Service worker<br/>sin conexión"]
    JSON[("frontend/data<br/>JSON generado")]
  end
  subgraph API["API · Render"]
    F["FastAPI /api/v1"]
    N["nexaro_client<br/>desactivado por defecto"]
  end
  DB[("PostgreSQL · Neon")]
  NX["NEXARO AI<br/>solo en local"]
  G["scripts/**<br/>generadores con --check"]
  G --> JSON --> Z
  UI --> Z --> ST
  Z --> W
  ST <-->|"documento + versión"| F
  F --> DB
  F -.-> N -.-> NX
  SW --- UI
```

## 2. Reglas que sostienen el diseño

| Regla | Dónde está | Consecuencia para lo nuevo |
|---|---|---|
| El contenido lo generan scripts y se comprueba en CI | `scripts/{learning,courses,academy,career,resources}` | Un curso nuevo es un generador o datos de uno existente, nunca un JSON a mano |
| El progreso es un documento por curso, con versión y fusión | `doc-sync.js`, `sync-gate.js`, `uploader.js`, `state_documents.py` · [SYNC_VERSIONING](../SYNC_VERSIONING.md) | Un id más en `COURSES`; sin tablas ni migraciones |
| Lo que corrige el navegador es orientativo; lo que tenga valor fuera, lo corrige el servidor | `verified_exams.py` · [HITOS_VERIFICADOS](../HITOS_VERIFICADOS.md) | Los certificados verificables necesitan evaluación en el servidor |
| La XP se calcula a partir de hechos | `game.js` | Una actividad no puntúa dos veces |
| El código del alumno solo se ejecuta en su navegador | `python-runner.js`, `runner.py` · [AISLAMIENTO_PYTHON](../AISLAMIENTO_PYTHON.md) | Los labs de otros lenguajes, también en Worker o iframe aislado |
| La IA es opcional, pasa por el backend y nunca escribe progreso | `routers/ai.py` · [contrato](NEXARO_INTEGRATION_CONTRACT.md) | Milo se puede apagar sin que falle nada |

## 3. Dónde va cada módulo de PLD Academy

| Módulo | Encaje | Tablas nuevas |
|---|---|---|
| Rutas | `frontend/js/paths/`, documento `paths` (DEC-023, en rama) | No |
| Catálogo único | Ficha común en `catalog.js` (nivel, horas, requisitos, versión, estado) | No |
| Coding Lab de JavaScript | Worker propio, con el contrato de `python-runner.js` | No |
| Evaluaciones en el servidor | Generalizar `verified_exams` a cualquier banco. Las preguntas y respuestas **no** pueden estar en `frontend/data` | Sí: banco e intentos |
| Certificados | Emisión al superar una evaluación del servidor y página pública de comprobación con datos mínimos | Sí |
| Institucional | Módulo aparte en el backend: centro, pertenencia con rol, grupo, asignación. Cada consulta filtra por centro en un único punto | Sí |
| Suscripciones | `entitlements` ya separa el derecho del plan y del pago; el proveedor solo concede derechos | Sí, cuando se autorice |

Sigue siendo un monolito modular: un frontend estático y una API. Separar servicios no aporta nada con esta carga y este equipo.

## 4. Lo que falta por decidir (necesita ADR)

- Motor de SQL en el navegador: SQLite en WebAssembly sería la primera dependencia de ejecución nueva desde Pyodide.
- Aislamiento entre centros: filtro en la aplicación o, además, *row-level security* en PostgreSQL.
- Banco privado de preguntas: hoy todo el contenido es público, también las respuestas.
