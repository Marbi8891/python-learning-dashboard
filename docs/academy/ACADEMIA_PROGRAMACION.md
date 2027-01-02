# Academia de programación

Rutas de aprendizaje por especialidad dentro de PLD (`#/academia`). La primera es **Desarrollo web full
stack**, inspirada en la metodología de aprendizaje de The Odin Project. Decisión de arquitectura: DEC-022.

## 1. Arquitectura

| Pieza | Dónde |
|---|---|
| Contenido (fuente) | `scripts/academy/fullstack.py` (rutas, módulos, competencias) y `fullstack_m1.py` (módulo 1) |
| Generador y validador | `scripts/academy/build_academy.py` → `frontend/data/academia/programming.json`; ids en `scripts/academy/ids.lock.json` (solo crece) |
| Lógica pura | `frontend/js/academy/academy-data.js` (documento, fusión, estados, avance, competencias) |
| Sincronización | `frontend/js/academy/academy-store.js` (`pld:academy` + `/api/course-state/academy`) |
| Vistas | `frontend/js/academy/academy-app.js`, `frontend/css/programming.css` |
| Backend | solo `"academy"` en `COURSES` (`backend/app/schemas.py`): sin tablas ni endpoints nuevos |

Rutas de la web: `#/academia` (inicio), `/rutas`, `/progreso`, `/competencias`, `/<ruta>`, `/<ruta>/<módulo>`,
`/<ruta>/<módulo>/<lección>`. `#/academia/excel` es Excel profesional.

Las rutas son listas de módulos reutilizables. El progreso se guarda por lección, quiz y nota, así que dos rutas
que comparten un módulo comparten lo hecho. Las rutas Frontend, Backend, Python Developer, Data Analyst, Data
Engineer, AI Engineer y Cybersecurity Developer existen como «en preparación».

### Reglas de evaluación
- Completar una lección cuenta para el avance, no para las competencias.
- Quiz de lección aprobado con un 70 %; cada módulo tiene su evaluación con su umbral.
- Un módulo se supera con todas sus lecciones hechas, sus quizzes y su evaluación aprobados y sus proyectos
  entregados. En el avance, cada lección pesa 2 (hecha + quiz), cada proyecto 3 y la evaluación 1.
- La siguiente actividad pone el proyecto justo después de la lección que lo habilita (`after`): se aprende
  haciendo, como en la metodología de referencia.
- Niveles de competencia: «Sin empezar», «En progreso», «Demostrada en ejercicios» y «Aplicada en proyectos
  (autoevaluada)». No hay «dominada»: eso requiere que una persona revise los proyectos.
- Sin XP, niveles ni logros (decisión del autor del 06/12/2026, igual que POO y Excel profesional).

### Espacio de proyecto (`#/academia/<ruta>/<módulo>/<proyecto>`)
- Enunciado, requisitos y rúbrica propios de PLD; el proyecto equivalente de TOP solo se enlaza como referencia.
- Lista de comprobación de requisitos y autoevaluación por criterio (Aún no / En parte / Conseguido): se
  guardan al marcarlas.
- Enlace al repositorio (solo `https://github.com/usuario/repositorio`) y a la demo publicada (cualquier https),
  validados en el cliente al guardar y otra vez al limpiar el documento; un enlace rechazado no se guarda.
- «Marcar como entregado» solo funciona con todo completo y dice lo que falta. Si el catálogo añade un requisito
  después, la entrega vuelve a quedar pendiente. Se puede reabrir.
- Bloque `projects` del documento: `{ [id]: { checks, repo, demo, rubric, delivered, at } }`, gana el más reciente.
- Un módulo cuyos prerrequisitos no están superados se marca «Bloqueado», pero se puede leer.

## 2. Licencias y relación con The Odin Project

Comprobado el 06/12/2026:
- `license.md` del repositorio `TheOdinProject/curriculum`: **CC BY-NC-SA 4.0**.
- Términos de uso de theodinproject.com: licencia de acceso personal y no comercial; marcas y logos solo con
  permiso escrito; todos los derechos no concedidos, reservados.
- Cada lección de TOP enlaza recursos de terceros con licencias propias (no uniformes).

Por eso, y porque PLD tiene planes de pago:
1. **No se copia ni se adapta** texto, ejercicios, imágenes ni proyectos de TOP.
2. Sus lecciones solo se **enlazan**, con proveedor, idioma y licencia visibles.
3. Objetivos, resúmenes, preguntas, explicaciones y enunciados de proyecto son **propios de PLD**.
4. Aviso visible de **no afiliación**; ni rutas ni ids usan su nombre; sin logo ni estilo de TOP.
5. Cada recurso del catálogo lleva URL https, proveedor, tipo, idioma y licencia (lo exige el validador).

## 3. Diferencias con el currículo de The Odin Project

| Módulo PLD | En TOP | Diferencias |
|---|---|---|
| Fundamentos | Foundations | Mismos proyectos tipo (recetas, landing, piedra-papel-tijera, pizarra, calculadora), con enunciado propio |
| HTML y CSS intermedio | Intermediate + Advanced HTML and CSS | En TOP accesibilidad, animación y responsive están en Advanced; «Portfolio personal» es propio |
| JavaScript | JavaScript | TOP tiene más proyectos (Tic Tac Toe, Restaurant Page, estructuras de datos) |
| JavaScript avanzado | — | No existe en TOP; módulo propio (POO, SOLID, funcional, arquitectura) |
| React | React | Se practica fuera de PLD; PLD no usa React |
| Backend con Node.js y PostgreSQL | NodeJS + Databases | Inventario, club privado y API de blog están en el curso NodeJS de TOP |
| Proyectos full stack | Proyectos finales de NodeJS | Agrupados aparte en PLD |
| Desarrollo profesional | Getting Hired + Intermediate Git | Git avanzado está en el curso de JavaScript de TOP |

## 4. Seguridad

- Todo texto del catálogo y del alumno se escapa; las notas son texto plano en un `<textarea>`.
- Enlaces externos con `rel="noopener noreferrer"`; solo URL https sin credenciales (validador).
- Documento limitado en cliente (notas de 2000 caracteres, 300 notas, 10 intentos por quiz) y en el servidor
  (200 KB, versión con 409, límite de escrituras). CSRF: cookie + cabecera `X-PLD-Session`.
- Ningún código de alumno se ejecuta en el servidor. Sin subida de archivos. De los proyectos solo se guardan
  dos URL https validadas (nunca `javascript:` ni con credenciales); PLD no las visita ni descarga nada.

### Deuda conocida
- Cerrar sesión con otra pestaña abierta: esa pestaña conserva el documento en memoria y, si el alumno sigue
  usándola, vuelve a escribir `pld:academy` en este navegador (no en la cuenta). Pasa igual con el resto de
  cursos; se resolvería para todos a la vez escuchando el evento `storage` de la limpieza. Del mismo modo, cada
  pestaña sube su propia copia: si otra pestaña guardó una nota en el navegador y se cerró antes de subirla,
  cerrar sesión desde esta puede borrarla. Es el modelo de sincronización común (sync-gate, uploader).
- Cada entrega de proyecto se fusiona entera (gana la más reciente): si en dos dispositivos se edita a la vez la
  misma entrega, un campo cambiado solo en la copia más antigua se pierde. Si hiciera falta, se fusionaría campo a
  campo con fecha propia.

## 5. Ampliar la ruta

1. Escribe el módulo en `scripts/academy/fullstack_mN.py` y cámbialo a `"status": "active"` en `fullstack.py`.
2. `python scripts/academy/build_academy.py` y después `--check`.
3. Pruebas de `docs/TESTING.md` (fila «Academia de programación»).
