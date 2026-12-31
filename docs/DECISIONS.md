# Decisiones de arquitectura

Registro breve de las decisiones que condicionan la evolución de PLD. Cada una dice qué se decidió,
por qué y qué consecuencias tiene. Las decisiones anteriores a este registro están explicadas en la
memoria del proyecto (`docs/memoria/memoria.md`).

## DEC-001 · Plataforma personal, sin SaaS (04/11/2026)

**Decisión:** el objetivo actual es una plataforma personal de estudio para DAM/DAW y PCAP. No se
desarrollan profesores, aulas, pagos ni multi-tenancy.
**Por qué:** lo pidió el autor en el plan de evolución adaptativa.
**Consecuencia:** el PR #84 (estrategia de negocio) no se fusiona tal cual. De él se conservan aquí
DEC-002 y DEC-003, que coinciden con este plan.

## DEC-002 · Sincronización sin conflictos (recogida del PR #84, ADR-005)

**Decisión:** cada documento de progreso se fusiona con la copia de la cuenta antes de subir nada,
lleva la versión leída (409 → releer, fusionar, reintentar) y nunca borra datos de la otra copia.
**Por qué:** pérdidas de progreso reales (AUD-001, SYNC-01).
**Consecuencia:** todo almacén nuevo usa `sync-gate.js`, `doc-sync.js` y `uploader.js`, como `planner-store.js`.

## DEC-003 · Recomendaciones transparentes primero (recogida del PR #84, ADR-006)

**Decisión:** el motor usa reglas y fórmulas explicables y deterministas, no modelos opacos.
**Por qué:** el alumno tiene que poder entender por qué se le recomienda algo.
**Consecuencia:** cada acción del plan lleva su motivo y sus factores (`why`).

## DEC-004 · Alcance de la Fase 1 (D1 de la auditoría, 04/11/2026)

**Decisión:** el motor 2.0 trabaja sobre los 22 conceptos del núcleo (Programación en Python). El
repaso espaciado se unifica para el PCAP y los cursos. Los cursos de DAW entrarán en el grafo de
conceptos en una fase aparte.
**Por qué:** dar conceptos, prerrequisitos y errores típicos a 520 preguntas es trabajo de contenido, no de motor.

## DEC-005 · Documento `planner` separado (D2 de la auditoría, 04/11/2026)

**Decisión:** el planificador se guarda en un documento propio (`/api/course-state/planner`) en lugar
de dentro de `learn`.
**Por qué:** las pestañas abiertas con una versión anterior no lo conocen y no pueden pisarlo.

## DEC-006 · El dominio puede bajar (D3 de la auditoría, 04/11/2026)

**Decisión:** con evidencias, confianza y retención, algunos conceptos que antes salían como
«dominado» pasan a «en progreso», «Pocas evidencias» o «Se está olvidando».
**Por qué:** el estado anterior confundía actividad con dominio y no tenía en cuenta el olvido.

## DEC-007 · Compatibilidad hacia delante de los documentos (F1.0)

**Decisión:** las funciones de limpieza conservan los campos y bloques que no conocen. Los ids de
conceptos, ejercicios, errores, preguntas y lecciones solo pueden crecer (`ids.lock.json`).
**Por qué:** una versión antigua de la web no debe borrar datos de una nueva al sincronizar (EVO-10).

## DEC-008 · Repaso espaciado sin compresión (F1.1)

**Decisión:** una caja solo sube cuando el repaso ha vencido.
**Por qué:** antes, cinco sesiones en una tarde llevaban el repaso a 30 días (AUD-004). Cambia el
comportamiento que fijaba el test anterior: lo aprobó el autor al aprobar la auditoría.

## DEC-009 · Pesos de la prioridad provisionales (F1.7)

**Decisión:** P = 0,25 R + 0,25 E + 0,20 D + 0,15 W + 0,15 T, como hipótesis inicial.
**Por qué:** no hay datos de uso real para ajustarlos. Las pruebas fijan propiedades, no valores.
**Consecuencia:** revisar los pesos cuando haya semanas de uso (porcentaje de recomendaciones hechas en el planificador).

## DEC-010 · Sin dependencias nuevas en la Fase 1

**Decisión:** todo el motor se escribe en JavaScript sin bibliotecas nuevas. El backend solo gana un id de documento.
**Por qué:** coste de mantenimiento y arquitectura actual (HTML, CSS, ES modules, FastAPI).

## DEC-012 · Itinerario profesional «AI Engineer & AI Product Developer» (18/11/2026)

DEC-011 está reservado por la rama `feature/tutor-nexaro` (tutor con NEXARO), todavía sin fusionar.

**Estado:** aceptada por el autor (Fase A, [AI_CAREER_PATH_AUDIT.md](AI_CAREER_PATH_AUDIT.md) §9).
**Contexto:** el autor quiere una ruta profesional de 8 módulos hacia Applied AI Engineer que conviva
con DAW, use sus proyectos como laboratorios y siga un objetivo económico. El Career Roadmap (Sprint 0,
04/11) ya había diseñado la capa y sus decisiones D1-D4 seguían pendientes.
**Opciones:** (A) tablas y endpoints nuevos; (B) catálogo estático generado + un documento por usuario.
**Decisión:** B, con estas reglas:
- D1. Catálogo en `frontend/data/career/` generado por `scripts/career/build_career.py` (`--check` en CI,
  ids en `ids.lock.json`, que solo crece) y progreso en el documento `career` de
  `/api/v1/course-state/career` (un id más en `COURSES`). Sin migraciones.
- D2. El itinerario «Python Backend Junior» del Sprint 0 queda dentro de M1 y M2: un solo itinerario activo.
- D3. Los datos económicos no se suben a la cuenta: solo en el navegador, con exportación e importación JSON.
- D4. Contenido propio completo primero para M1 y M4 (Fase D); el resto, esqueleto con enlaces.
- D5. El tutor sobre la ruta espera a que `feature/tutor-nexaro` esté fusionada.
- D6. Se reutilizan los agentes existentes; no se crean agentes `career-*`.
- D7. Pendiente: NEXARO Risk Engine no se asocia a ningún repositorio hasta que el autor lo confirme.
- Una competencia agrega fuentes que ya miden otros módulos (dominio de conceptos de `mastery.js`,
  bloques de los cursos con la cobertura de `pcap-store.js`, evaluación del módulo y criterios de
  proyecto con evidencia). **Marcar una unidad como estudiada no suma nada.** Pesos: evaluación 0,4,
  práctica 0,3, proyecto 0,3, normalizados sobre los grupos que declara la competencia.
- Los módulos «bloqueados» son orientativos: se pueden abrir; solo dejan de recomendarse.
- DAW primero: con un examen o entrega del planificador a 7 días o menos, la ruta no propone nada.
**Por qué:** reutiliza sincronización, versiones, aislamiento entre usuarios y límites; funciona sin
backend y sin conexión; añadir un itinerario es añadir datos.
**Trade-offs:** las evidencias de proyecto las declara el alumno (se exige evidencia **y** evaluación);
los datos económicos no se ven en otro dispositivo; los umbrales (0,7 adquirida, 180 días de validez,
7 días de prioridad DAW) son hipótesis iniciales sin datos de uso.
**Consecuencias:** `frontend/js/career/` (`career-data.js`, `career-store.js`, `career-finance.js`).
**Almacén de los datos económicos (decidido por el autor el 18/11/2026, opción C):** clave
`pld:career-finance`, en `LOCAL_ONLY_KEYS` de `local-owner.js`. Cerrar sesión (`clearLocalData`) ya no la
borra, porque no tiene copia en la cuenta y se perdería; sigue contando como progreso, así que si entra
otra cuenta en el mismo navegador se aparta para su dueño (AUTH-02). Trade-off aceptado: sin sesión, quien
use ese navegador la ve. Ver `AI_CAREER_PATH.md` §6.

## DEC-016 · El módulo de POO vive en el núcleo por conceptos

(DEC-011 a DEC-015 están reservadas por el Career Roadmap, PR #101.)

**Decisión:** las 10 unidades de POO son conceptos del área `poo` de `learning.json`, con campos de unidad opcionales; no un curso de DAW aparte. El id `poo` pasa a ser la Unidad 2.
**Por qué:** reutiliza el runner de Pyodide, los errores típicos, el repaso espaciado y las recomendaciones sin crear otro motor; los cursos de DAW no corrigen código en la web. Lo eligió el autor el 11/11/2026.
**Consecuencia:** `#/teoria/poo` y el progreso existente se conservan; las unidades de POO quedan fuera del simulacro DAW y de la prueba de nivel hasta el Sprint 7 (`docs/MODULO_POO.md`).

## DEC-017 · Correspondencias curriculares con estado

**Decisión:** cada relación unidad → CE lleva `status` (`verified`, `proposed`, `unassigned`), `source` y `reviewed`. Todas nacen `proposed`; solo una persona puede marcarlas `verified` (`by`).
**Por qué:** no se pueden presentar como oficiales relaciones que nadie ha validado (auditoría del piloto DAW).
**Consecuencia:** la web enseña «pendiente de validar» junto a cada CE propuesto; el validador rechaza un `verified` sin autor.

## DEC-018 · Catálogo de cursos por familias (Excel profesional, P0)

**Decisión:** los cursos con documento de progreso se registran en `frontend/js/catalog.js` en dos familias: `daw` (`DAW_COURSES`, sin cambios) y `academia` (`ACADEMY_COURSES`, hoy solo `excel`). La sincronización recorre `SYNCED_COURSES` (las dos); las vistas, el panel por módulo, la portada y los certificados de DAW siguen usando solo `DAW_COURSES`.
**Por qué:** Excel profesional no es un módulo del ciclo y no debe contarse ni certificarse como DAW, pero tiene que reutilizar el progreso, la sincronización con versión y 409, la exportación y el borrado de la cuenta sin duplicarlos. Lo aprobó el autor el 16/11/2026, junto con el nombre visible «Excel profesional» y la ruta `#/academia/excel`.
**Consecuencia:** el backend solo gana el id `excel` en `COURSES` (sin tablas ni migraciones). Una prueba comprueba que el catálogo y `COURSES` coinciden y otra que `DAW_COURSES` es idéntico al anterior. El curso está registrado (`status: "planned"`) pero no tiene contenido ni ruta visibles hasta P1.

## DEC-019 · Motor de fórmulas propio para Excel profesional (P1)

**Decisión:** los ejercicios de Excel se corrigen con un motor de fórmulas propio, en `frontend/js/excel/formula/` (analizador léxico por estados, parser de descenso recursivo, AST inmutable y evaluador con presupuesto de pasos), sin `eval` ni `Function` y sin dependencias. La v1 calcula 8 funciones (SUMA, PROMEDIO, MIN, MAX, CONTAR, CONTARA, PRODUCTO, REDONDEAR), operadores, referencias relativas, absolutas y mixtas, otras hojas y la copia de fórmulas; las otras 37 de la especificación están registradas como previstas y dan #¿NOMBRE? con el aviso «todavía no está disponible en PLD». Los ejercicios se comprueban por lo que hacen (valor, copia, otros datos, referencias, números escritos a mano), nunca comparando el texto de la fórmula.
**Por qué:** ninguna biblioteca gratuita calcula y encaja a la vez (SheetJS CE y ExcelJS no calculan; Formula.js no tiene BUSCARX ni FILTRAR; HyperFormula es GPL), y el mismo código tiene que corregir en el navegador y comprobar las respuestas al generar el curso. Lo autorizó el autor el 17/11/2026 (P1).
**Consecuencia:** el generador (`course_builder.py`) acepta cursos sin módulo oficial y los tipos `formula` y `formula-result`, y los comprueba con el motor en Node (`scripts/courses/excel/eval.mjs`). La corrección es formativa: las soluciones están en el JSON público. Detalle en [`docs/excel-academy/FORMULA_ENGINE_SPEC.md`](excel-academy/FORMULA_ENGINE_SPEC.md).

## DEC-020 · Excel profesional con vista y carpeta de datos propias (P2)

**Decisión:** el curso se ve en `#/academia/excel` (alias `#/excel-academy`) con su propio módulo, `frontend/js/excel/course.js`, que se carga solo en esas rutas, y sus JSON van en `frontend/data/academia/excel/`, generados por `scripts/courses/excel_course.py`. Reutiliza el generador, el documento de progreso de la cuenta (`course-store.js`, `lesson-progress.js` y el repaso de `srs.js`), el Markdown seguro, la página 404 y los estilos de DAW. La unidad se da por «superada» con el 80 % del test (último intento) y sus fórmulas obligatorias resueltas (`excel/progress.js`); «completada» sigue siendo el botón.
**Por qué:** `daw.js` y `frontend/data/courses/` están atados a DAW (migas, currículo oficial, `DAW_COURSES`, pruebas, recursos y registro de ids que recorren esa carpeta). Ampliarlos era el riesgo R-05 de la especificación; así, DAW no cambia ni un byte y el motor no se descarga fuera de Excel. Lo autorizó el autor el 17/11/2026 (P2), con el curso visible al fusionar; la especificación consolidada prevalece sobre la propuesta «Excel Academy» de ese día (sin XP, sin tutor, sin tablas nuevas). Detalle en `docs/excel-academy/MASTER_SPECIFICATION.md` §6 (DA-22 a DA-27, DT-05 y DT-06).
**Consecuencia:** los ids de Excel tienen su propio registro estable (`scripts/courses/academia.lock.json`, comprobado por `backend/tests/test_excel_course.py` y `lock_ids.py --check` en CI). Un curso nuevo de la academia seguiría el mismo camino.

## DEC-021 · Funciones `lazy` en el motor de Excel (P4.1)

**Decisión:** las funciones que no pueden recibir sus argumentos ya calculados llevan la marca `lazy` en el registro (`frontend/js/excel/formula/functions/registry.js`) y reciben un objeto `lazyArgs` del evaluador: SI, SI.CONJUNTO y SI.ERROR (solo calculan la rama que toca) y la familia SUMAR.SI (necesita la posición de cada rango). Los criterios se comparan con un algoritmo propio de comodines, sin expresiones regulares.
**Por qué:** con los argumentos ya calculados, `=SI(B2=0;0;A2/B2)` daría #¡DIV/0! y SUMAR.SI no podría ajustar el rango de suma como Excel. Una marca en el registro deja igual las 8 funciones de la v1 y su prueba de referencia. Sin expresiones regulares no hay riesgo de vuelta atrás exponencial con un patrón como `*A*A*A…`. El autor pidió el 17/11/2026 seguir con las lecciones (DA-28: P4.1, M03-M05, antes de P3).
**Consecuencia:** el motor ocupa 61 387 bytes de los 61 440 del presupuesto (RNF-10). Antes de M06 hay que decidir si cada módulo carga sus funciones aparte o si se amplía el límite con una medida de rendimiento (DP-17).

## DEC-022 · Academia de programación y ruta Full Stack (M2)

**Decisión:** la «Academia de programación» vive en `#/academia` (zona `frontend/js/academy/`, cargada solo en sus rutas) y su primera ruta es «Desarrollo web full stack» (`#/academia/full-stack`). El contenido es un catálogo estático generado por `scripts/academy/build_academy.py` (`frontend/data/academia/programming.json`): rutas formadas por módulos reutilizables, lecciones con objetivos, resumen propio, recursos con licencia y quiz, evaluación por módulo, proyectos y competencias con dependencias. El progreso es **un solo documento** `academy` en `/api/course-state` (sin tablas, endpoints ni migraciones nuevas), guardado por lección, quiz y nota, no por ruta: varias rutas activas comparten lo hecho en los módulos comunes. `#/academia/excel` sigue siendo Excel profesional (app.js lo atiende antes); los ids `excel`, `rutas`, `progreso` y `competencias` están reservados.
**Por qué:** el encargo del 06/12/2026 pide una ruta inspirada en la metodología de The Odin Project. Su currículo está bajo CC BY-NC-SA 4.0 y sus términos limitan el uso a personal y no comercial y prohíben usar su marca sin permiso; PLD tiene planes de pago, así que no se copia ni se adapta nada: solo se enlazan sus lecciones con atribución y aviso de no afiliación, y todo el texto, preguntas y proyectos son propios. Reutilizar `course_states` sigue lo aprobado para Excel profesional (sin tablas nuevas). El nombre evita «Academy», que es el plan comercial para centros, y `#/academy` (PR #223).
**Consecuencia:** abrir o marcar una lección solo cuenta para el avance; una competencia sube con quizzes aprobados y no existe el nivel «dominada» sin revisión humana. La ruta no suma XP, niveles ni logros (decisión del autor del 06/12/2026, igual que POO y Excel profesional). Los proyectos se entregan en su espacio (requisitos, enlaces a GitHub y a la demo, autoevaluación con rúbrica) y cuentan para superar el módulo; es una autoevaluación: PLD no ejecuta ni revisa el código. Informe completo de auditoría y diseño: `/mnt/project-files/odin-academy/INFORME_M0_M1.md` (resumen en `docs/academy/ACADEMIA_PROGRAMACION.md`).

## DEC-023 · Rutas de aprendizaje sobre los cursos que ya existen

**Estado:** propuesta (30/12/2026). La acepta el autor al fusionar el PR.
**Contexto:** el encargo de PLD Academy pide seis itinerarios (Python, DAW, Web, Ciberseguridad, IA y Excel) que usen el progreso y la XP actuales, sin un segundo sistema. El PR #229 los prototipó sobre `release/beta-0.1.0`, ya sustituida: chocaba con `main` en 17 archivos, su vista se quedaba vacía si `lessons.json` llegaba tarde (`render: () => ""` en `VIEWS`), leía `localStorage` con claves propias (la de AI Academy ya había cambiado y siempre daba 0) y guardaba la selección solo en el navegador.
**Opciones:** (A) arreglar #229 en su rama; (B) añadir las rutas al catálogo de la Academia de programación (DEC-022); (C) una capa nueva de solo lectura.
**Decisión:** C, en `#/rutas` (`frontend/js/paths/`). Una ruta es una lista ordenada de pasos que enlazan a cursos existentes; cada paso se mide con las funciones y el criterio de su curso (`MEASURES`), nunca leyendo `localStorage`. Un paso está hecho o no; la ruta se termina con todos los pasos medidos. Los pasos de «consulta» no cuentan. Lo que falta por publicar se dice en la propia ruta, y una prueba impide enlazar un curso sin lecciones.
**Por qué:** B mezclaría cursos con progreso en otros documentos dentro de un catálogo que solo conoce los suyos. No hay porcentaje global de la ruta: sumar conceptos, lecciones y simulacros daría un número sin significado.
**Consecuencia:** un documento más, `paths`, en `/api/course-state` (qué rutas se siguen, con fecha por ruta), sin tablas ni migraciones. No suma XP: la XP sigue saliendo de los hechos de cada curso (DEC-022). Las rutas de la Academia de programación y «Mi Carrera en IA» siguen donde estaban. Pendiente de decidir: si se unifican los nombres de los tres sitios que hoy hablan de rutas.
