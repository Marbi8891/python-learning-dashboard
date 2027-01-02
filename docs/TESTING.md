
# Pruebas

Los comandos se ejecutan desde la raíz del repositorio, salvo que se indique otra carpeta.

## Preparar el entorno

```bash
# Python 3.11 o superior (la CI usa 3.12)
python -m venv .venv
.venv\Scripts\activate                 # Linux/Mac: source .venv/bin/activate
pip install -r backend/requirements-dev.txt

# Node 22 (solo para las pruebas del frontend)
npm ci
npx playwright install chromium        # solo para las e2e
python scripts/web/vendor_pyodide.py   # Python para la consola (frontend/pyodide/, sin CDN)
```

Las e2e arrancan solas el frontend (`e2e/serve_frontend.py`, un `http.server` con HTTP/1.1) y el backend (`e2e/start_backend.py`, con una SQLite temporal). Está en `playwright.config.js`.

## Qué hay

| Tipo | Comando | Qué prueba |
|---|---|---|
| Lint y formato | `cd backend && ruff check . ../e2e ../scripts && ruff format --check . ../e2e ../scripts` | Estilo PEP 8 |
| Backend | `cd backend && python -m pytest -q --cov=app --cov-fail-under=100` | API, autenticación, RGPD, contenido y banco del PCAP |
| Núcleo por conceptos | `python scripts/learning/build_learning.py --check` | `learning.json` al día, cada respuesta comprobada e ids registrados en `scripts/learning/ids.lock.json` (también `tests/test_learning_ids.py`) |
| Currículo de DAW | `python scripts/curriculum/build_curriculum.py --check` | Catálogo al día; las pruebas están en `test_curriculum.py` |
| Cursos de DAW | `python scripts/courses/<curso>_course.py --check` (`sql`, `js`, `java`, `entornos`, `marcas`, `programacion`) | Cada respuesta de código se ejecuta (SQLite, Node, Java y Python) |
| Coherencia de los cursos de DAW | `cd backend && python -m pytest -q tests/test_daw_courses.py` | Ids estables (`scripts/courses/ids.lock.json`), contenidos vacíos, preguntas repetidas, referencias a unidades, lecciones, módulos y RA, enlaces y soluciones |
| Itinerarios profesionales | `python scripts/career/build_career.py --check` | Catálogo de `frontend/data/career/` al día y válido (referencias, prerrequisitos sin ciclos, ids registrados); las pruebas del validador están en `test_career_catalog.py` |
| Datos de la demo | `python scripts/demo/build_demo.py --check` | `frontend/data/demo/alex.json` al día y con ids que existen en el temario (las pruebas están en `tests/unit/demo-data.test.mjs` y `e2e/demo.spec.js`) |
| Academia de programación | `python scripts/academy/build_academy.py --check` | Catálogo `frontend/data/academia/programming.json` al día y válido (ids registrados en `scripts/academy/ids.lock.json`, prerrequisitos sin ciclos, recursos https con licencia, preguntas, proyectos con requisitos y rúbrica, competencias evaluables); pruebas del validador en `test_academy_catalog.py`, del progreso en `tests/unit/academy-data.test.mjs` y de las vistas en `e2e/programming-academy.spec.js` |
| Recursos de DAW | `python scripts/resources/build_resources.py --check` | Catálogo de recursos al día y válido (ids, módulos, lecciones, URL, licencias); las pruebas están en `test_resources.py` |
| Frontend | `npm run test:unit` | Lógica del aprendizaje (dominio, confianza, retención), repaso espaciado común, recomendación, planificador, panel y Markdown seguro. También el aislamiento entre ejecuciones con el Pyodide real (`runner-isolation-pyodide.test.mjs`, PLD-004) |
| End-to-end y WCAG | `npm run test:e2e` | La web entera con el backend real y auditoría de accesibilidad (axe-core con las reglas de WCAG 2.2 A/AA, foco y letra al 200 %) |
| Migraciones en PostgreSQL | `MIGRATION_TEST_DATABASE_URL=postgresql://… python -m pytest -q tests/test_migrations.py` (en `backend/`) | Migraciones sobre una BD vacía y con datos |
| Límites compartidos | `RATE_LIMIT_TEST_DATABASE_URL=postgresql://postgres:…@localhost:5432/pld python -m pytest -q tests/test_shared_rate_limit.py` (en `backend/`) | 40 intentos a la vez desde 4 instancias contra PostgreSQL: pasan exactamente los del límite; sin la variable se prueba la lógica con SQLite |
| Versiones de documentos en PostgreSQL | `STATE_TEST_DATABASE_URL=postgresql://postgres:…@localhost:5432/pld python -m pytest -q tests/test_state_versions_postgres.py` (en `backend/`) | PLD-003: 16 guardados a la vez con la misma versión (gana uno), 16 creaciones a la vez, pestañas que releen y fusionan sin perder nada, clientes sin versión que no pisan, usuarios y cursos independientes y rollback; usa su propio esquema. Sin la variable se omite (la lógica se prueba con SQLite en `test_state_versions.py`) |
| Inicios simultáneos de simulacros | `VERIFIED_TEST_DATABASE_URL=postgresql://postgres:…@localhost:5432/pld python -m pytest -q tests/test_verified_concurrency.py` (en `backend/`) | Ráfagas de inicios de la misma cuenta contra PostgreSQL: nunca pasan del límite diario ni dejan dos abiertos; cuentas distintas no se esperan; rollback si falla (PLD-001). Borra y crea las tablas en esa base: usa una de pruebas |
| Copia y restauración | `BACKUP_TEST_DATABASE_URL=postgresql://postgres:…@localhost:5432/postgres python -m pytest -q tests/test_copia_bd.py` (en `backend/`, con `pg_dump`) | Ensayo completo: migrar, copiar, restaurar en otra base y comparar filas; sin la variable solo corren las comprobaciones de seguridad |
| Archivos sin conexión | `node scripts/web/build_precache.mjs --check` (también `tests/unit/precache.test.mjs`) | `frontend/precache.js`, la lista que el service worker guarda al instalarse, está al día |
| Safari (WebKit) | `PW_WEBKIT=1 npx playwright test --project=webkit e2e/navigation.spec.js e2e/landing.spec.js e2e/account.spec.js` | Prueba de humo en WebKit, con la cuenta y el cierre de sesión (trabajo `webkit` de CI) |
| Inspección de la web | `node scripts/web/inspeccionar_web.mjs [--rutas a,b] [--tema claro\|oscuro\|ambos] [--comparar <carpeta>]` | Capturas en móvil y escritorio (y en tema oscuro con `--tema`), axe, errores de consola, desbordamiento y peso de cada ruta (no es una prueba que falle: es evidencia de antes y después) |
| Dependencias | `pip-audit -r backend/requirements.txt` y `npm audit --audit-level=high` | Vulnerabilidades conocidas |
| Despliegue (sin desplegar) | `cp -r frontend _site && python scripts/security/production_csp.py _site && python scripts/qa/verify_pages_artifact.py _site` y `node --experimental-vm-modules scripts/qa/frontend_static.mjs --root _site` | Lo que publicaría Pages: archivos necesarios, CSP sin orígenes de desarrollo, sin restos ni secretos, imports y referencias. En CI (`deployment-check.yml`) también construye la imagen Docker de Render, comprueba `/api/health` y valida los workflows con actionlint |

GitHub Actions (`ci.yml`) lo pasa todo en cada push y pull request.

En CI cada e2e que falla se reintenta una vez para guardar su traza (`playwright-report`, se sube como artefacto),
pero una prueba que solo pasa al reintentar hace fallar el trabajo (`failOnFlakyTests`): hay que arreglarla, no
reintentarla. Para comprobar que una prueba es estable, repítela: `npx playwright test <archivo> -g "<nombre>" --repeat-each=5`.

El portapapeles no se prueba igual en todos los motores, porque Playwright no da los mismos permisos:
Chromium acepta `clipboard-read` y `clipboard-write`, WebKit solo `clipboard-read` y Firefox ninguno. Usa
`watchClipboard(page, browserName)` de `e2e/fixtures.js`: anota lo que la web copia de verdad y, donde se puede,
lee el portapapeles real.

En un portátil, las e2e en paralelo pueden agotar el tiempo de espera, porque cada navegador descarga Pyodide (unos 10 MB) a la vez. Si pasa, ejecútalas en serie: `npx playwright test --workers=1`.

Python (Pyodide) se sirve desde la propia web, en `frontend/pyodide/v<versión>/` (RT-002). Esa carpeta no está en
el repositorio: créala una vez, después de `npm ci`, con

```bash
python scripts/web/vendor_pyodide.py   # copia y comprueba la sha256 de cada archivo
```

Sin ella, fallan las e2e que ejecutan Python. Si cambias la versión, cámbiala a la vez en `package.json`
(exacta), en `PYODIDE_VERSION` de `frontend/js/python-runner.js` y en las sha256 de `vendor_pyodide.py`.

## Qué ejecutar según lo que cambies

| Si cambias… | Ejecuta |
|---|---|
| `frontend/js/learn/*` o `frontend/js/srs.js` | `npm run test:unit` y, si cambian vistas, `npm run test:e2e`. Qué prueba cada archivo del motor: [`ADAPTIVE_ENGINE.md`](ADAPTIVE_ENGINE.md) §9 |
| `frontend/i18n/*.json` o `frontend/js/i18n.js` | `npm run test:unit` y `npx playwright test e2e/idiomas.spec.js` (guía en [`IDIOMAS.md`](IDIOMAS.md)) |
| HTML o CSS | `npm run test:e2e` |
| Archivos de `frontend/` (nuevos, borrados o renombrados) o `frontend/sw.js` | `node scripts/web/build_precache.mjs` y `npx playwright test e2e/study.spec.js -g PWA` |
| `frontend/data/lessons.json` o `pcap.json` | `cd backend && python -m pytest -q tests/test_content.py tests/test_pcap.py` |
| `scripts/learning/**` | `python scripts/learning/build_learning.py` y después `--check` |
| Módulo de POO (`scripts/learning/poo_module.py`, `frontend/js/learn/poo-view.js`) | Lo anterior, `cd backend && python -m pytest -q tests/test_poo_module.py`, `npm run test:unit` y `npx playwright test e2e/poo.spec.js` |
| `scripts/courses/**` | `python scripts/courses/<curso>_course.py --check`, `python scripts/courses/lock_ids.py` si hay ids nuevos y `cd backend && python -m pytest -q tests/test_daw_courses.py` |
| Motor de fórmulas de Excel (`frontend/js/excel/**`) | `npm run test:unit` (casos de referencia en `tests/fixtures/excel/reference-cases.json`; reglas de criterios en `excel-conditional.test.mjs`; el motor tiene que pesar < 60 KB), `npx playwright test e2e/excel.spec.js` y, si cambian casos con fuente «libreoffice», `python scripts/excel/oracle_libreoffice.py` (necesita LibreOffice y openpyxl) |
| Contenido de Excel profesional (`scripts/courses/excel_course.py`, `scripts/courses/excel/m01.py`…`m05.py`) | `python scripts/courses/excel_course.py` y después `--check` (comprueba con el motor cada ejemplo y cada ejercicio de fórmula), `python scripts/courses/lock_ids.py --check` (ids en `scripts/courses/academia.lock.json`), `cd backend && python -m pytest -q tests/test_excel_course.py`, `npm run test:unit` y `npx playwright test e2e/excel.spec.js` |
| Academia de programación (`scripts/academy/**`, `frontend/js/academy/**`) | `python scripts/academy/build_academy.py` y después `--check`, `cd backend && python -m pytest -q tests/test_academy_catalog.py tests/test_course_state.py`, `npm run test:unit` y `npx playwright test e2e/programming-academy.spec.js` |
| `frontend/py/runner.py`, `frontend/js/python-runner.js` o `frontend/js/pyodide-worker.js` | `cd backend && python -m pytest -q tests/test_runner_isolation.py tests/test_content.py`, `npm run test:unit` y `npx playwright test e2e/console.spec.js e2e/learn.spec.js`. Qué aísla cada ejecución: [`AISLAMIENTO_PYTHON.md`](AISLAMIENTO_PYTHON.md) |
| Rutas de aprendizaje (`frontend/js/paths/*`) o publicar lecciones de un curso que use una ruta | `npm run test:unit` (`paths-data.test.mjs`: cada paso lleva a contenido real) y `npx playwright test e2e/learning-paths.spec.js` |
| `scripts/courses/course_builder.py` | Lo de `scripts/courses/**` y `python -m unittest discover -s scripts/courses/tests` |
| `backend/**` | Lint, formato y pytest con cobertura |
| Modo demo, laboratorio o centro de cursos (`frontend/js/demo/**`, `lab/**`, `hub/**`, `scripts/demo/**`) | `python scripts/demo/build_demo.py --check`, `npm run test:unit` y `npx playwright test e2e/demo.spec.js` ([`DEMO-TESTING.md`](DEMO-TESTING.md)) |
| `scripts/resources/**` | `python scripts/resources/build_resources.py --check` y `cd backend && python -m pytest -q tests/test_resources.py` |
| `scripts/career/**` | `python scripts/career/build_career.py` y después `--check`; `cd backend && python -m pytest -q tests/test_career_catalog.py` |
| `frontend/js/career/*` | `npm run test:unit` y `npx playwright test e2e/career.spec.js` |
| `frontend/js/cybersecurity*.js` | `npm run test:unit` y `npx playwright test e2e/cybersecurity.spec.js` |
| `scripts/curriculum/**` | `python scripts/curriculum/build_curriculum.py --check` y `cd backend && python -m pytest -q tests/test_curriculum.py` |
| `docs/memoria/img/*.dot` | `dot -Tpng <archivo>.dot -o <archivo>.png` (Graphviz) para regenerar el diagrama |

## Lo que falta

- Pruebas manuales de accesibilidad (lector de pantalla, solo teclado, zoom al 200 %).
- Pruebas en un móvil real y medición de rendimiento con Lighthouse (memoria, 6.3 y 6.5).
- El modo sin conexión tiene una prueba automática (`e2e/study.spec.js`, «PWA») que recarga «¿Qué estudio ahora?» sin red y abre el PCAP, que no se había visitado (se guarda al instalarse, AUD-008). No cubre Pyodide sin conexión si nunca se ha ejecutado código.
