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
- Un módulo se supera con todas sus lecciones hechas, sus quizzes y su evaluación aprobados (los proyectos se
  añadirán a la regla cuando tengan espacio de entrega).
- Niveles de competencia: «Sin empezar», «En progreso» y «Demostrada en ejercicios». No hay «dominada»: eso
  requiere proyectos revisados por una persona.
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
- Ningún código de alumno se ejecuta en el servidor. Sin subida de archivos.

## 5. Ampliar la ruta

1. Escribe el módulo en `scripts/academy/fullstack_mN.py` y cámbialo a `"status": "active"` en `fullstack.py`.
2. `python scripts/academy/build_academy.py` y después `--check`.
3. Pruebas de `docs/TESTING.md` (fila «Academia de programación»).
