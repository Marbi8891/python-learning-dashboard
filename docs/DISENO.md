# Sistema visual

Guía del diseño de la web. Los valores están en **`frontend/css/tokens.css`**, la primera hoja que se carga. Ninguna otra hoja define colores, tamaños ni radios nuevos: se usan las variables de aquí, y si falta alguna se añade aquí. La identidad se aplica en **`frontend/css/identity.css`**, la última hoja (ver «Capas»).

## Identidad: «Taller del ingeniero» (diciembre de 2026)

**Concepto.** Un curso caro no lleva más adornos que uno barato: tiene más silencio, mejor tipografía y un único detalle de lujo. PLD se construye con dos materiales:

- **El manual.** El contenido del curso es papel: titulares y texto de las lecciones en serif editorial, mucho aire, jerarquía con tipografía y filetes, no con cajas dentro de cajas.
- **El instrumento.** El código y la consola son siempre tinta, en los dos temas. Es el único sitio con la densidad de una herramienta profesional: pestaña del archivo, números de línea, estado del intérprete y la salida pegada abajo como el panel de un IDE.

**Firma.** El prompt de Python `>>>` en latón marca «estás aquí»: es el isotipo y señala la sección activa de la navegación, la siguiente tarea en Aprender, la consola y el tutor. Por esa marca, la paleta tinta y latón y la serif, PLD se reconoce sin ver el logotipo.

**Qué se evita a propósito:** etiquetas en MAYÚSCULAS espaciadas sobre los títulos, una palabra del titular en otro color, el mismo radio en todo, sombras bajo cada tarjeta, degradados de adorno, la trama de fondo, los semáforos de macOS en las ventanas de código y los brillos de los botones.

## Principios

1. **El contenido manda.** Primero el texto, el código y el ejercicio. La jerarquía la dan la tipografía y el espacio antes que las cajas.
2. **Una sola osadía.** El instrumento (consola y código) es lo memorable; todo lo demás es callado y disciplinado.
3. **Un color, un significado.** Latón para la acción principal y el foco. Verdín para el progreso y los aciertos. Coral para los errores. Azul Python para la información técnica. El color nunca va solo: siempre lo acompaña un texto o un icono (✓, ✗).
4. **Datos reales.** No se muestran cifras que la web no pueda calcular.
5. **Accesible por defecto.** Contraste AA, foco visible, objetivos táctiles de 44 px y respeto por `prefers-reduced-motion`.

## Color

Salen de los dos colores del logotipo de Python llevados a un registro sobrio: el azul se oscurece hasta **tinta de medianoche** y el amarillo se refina a **latón**. El tema claro es una **porcelana** fría con texto de tinta azul, no un crema ni una inversión del oscuro.

| Token | Uso | Oscuro (tinta) | Claro (porcelana) |
|---|---|---|---|
| `--color-bg` | Fondo de la página | `#0e1a2b` | `#edf0f4` |
| `--color-surface` | Paneles y objetos | `#132238` | `#ffffff` |
| `--color-surface-2` | Superficie secundaria | `#182a43` | `#f5f7fa` |
| `--color-border` | Filetes (decorativo) | `#243a57` | `#d8dee7` |
| `--color-border-control` | Borde de campos y botones secundarios | `#6f87a8` | `#7d8a9c` |
| `--color-text` | Texto | `#e4e9f0` | `#17243a` |
| `--color-text-muted` | Texto secundario | `#a9b7c9` | `#526077` |
| `--color-strong` | Titulares | `#f7f4ec` | `#0e1a2b` |
| `--color-primary` | Marcas, enlaces destacados, foco | `#d6b25e` latón | `#7a5810` latón oscuro |
| `--color-primary-strong` | Fondo del botón principal | `#d6b25e` latón | `#0e1a2b` tinta |
| `--color-on-primary` | Texto sobre el botón principal | `#1a1405` | `#f7f4ec` |
| `--color-link` | Enlaces | `#e3c57f` | `#7a5810` |
| `--color-accent` | Progreso, aciertos (verdín) | `#5cc49b` | `#17694a` |
| `--color-danger` | Errores (coral) | `#f08a7e` | `#b0372c` |
| `--color-python` | Información técnica | `#7fb0de` | `#2b5f94` |
| `--color-code-bg` | Fondo del código | `#0a1422` | `#0e1a2b` |

En claro, el botón principal es de tinta con texto hueso, y el latón oscuro queda para marcas, enlaces y foco. **El instrumento** (`.console`, `.code-block`, `.lp-window`) redefine en local los tokens del tema oscuro: así todo lo que vive dentro (botones, campos, etiquetas) se pinta bien en los dos temas sin reglas sueltas.

Contrastes calculados (WCAG 2.x) sobre fondo / `surface` / `surface-2` (script reproducible: fórmula de luminancia relativa de WCAG):

| Par | Oscuro | Claro | Mínimo AA |
|---|---|---|---|
| Texto | 14,3 / 13,1 / 11,9 | 13,6 / 15,6 / 14,5 | 4,5:1 |
| Texto secundario | 8,6 / 7,8 / 7,1 | 5,6 / 6,4 / 5,9 | 4,5:1 |
| Enlace | 10,5 / 9,6 / 8,7 | 5,7 / 6,5 / 6,1 | 4,5:1 |
| Latón (marcas y foco) | 8,7 / 7,9 / 7,2 | 5,7 / 6,5 / 6,1 | 3:1 (foco) |
| Texto del botón principal | 9,1 | 15,9 | 4,5:1 |
| Verdín | 8,2 / 7,5 / 6,8 | 5,8 / 6,7 / 6,2 | 4,5:1 |
| Coral de error | 7,2 / 6,6 / 6,0 | 5,4 / 6,1 / 5,7 | 4,5:1 |
| Azul Python | 7,6 / 7,0 / 6,3 | 5,8 / 6,6 / 6,2 | 4,5:1 |
| Borde de controles | 4,8 / 4,3 / 3,9 | 3,1 / 3,5 / 3,3 | 3:1 (WCAG 1.4.11) |
| Números de línea `#8796ad` sobre el editor | 6,2 | 6,2 | 4,5:1 |

## Tipografía

| Familia | Token | Uso |
|---|---|---|
| Schibsted Grotesk (400-700) | `--font-sans` | Interfaz: navegación, botones, formularios, etiquetas |
| Newsreader (variable: peso y tamaño óptico, con cursiva) | `--font-display`, `--font-serif` | Titulares y texto de lectura de las lecciones |
| JetBrains Mono (400-500) | `--font-mono` | Código, editor, salida y la firma `>>>` |

Las fuentes están en `frontend/fonts/` (sin peticiones a terceros, la CSP solo permite `font-src 'self'`) con sus licencias SIL OFL 1.1. `base.css` declara respaldos métricos (`Schibsted Fallback`, `Newsreader Fallback`, calculados con fontTools) para que el texto no salte al cargar. Se precargan la grotesca 400 y la serif.

**Escala modular 1,2** (en `rem`, para que respete el tamaño de letra del navegador):

| Token | Tamaño | Uso |
|---|---|---|
| `--text-xs` | 12 px | Contadores, notas al margen |
| `--text-sm` | 14 px | Interfaz secundaria, menús |
| `--text-md` | 16 px | Interfaz |
| `--text-lg` | 19 px | Texto de lectura de las lecciones (serif) |
| `--text-xl` | 23 px | Títulos de sección |
| `--text-2xl` | 33 px | Títulos de página |
| `--text-3xl` | 40-68 px | Portada y portadas de curso |

Interlineado: `--leading-tight` (1,12) para titulares, `--leading-body` (1,6) para la interfaz y `--leading-read` (1,7) para la serif de lectura, que respira más. Línea de lectura: `--measure` (68ch). Sin mayúsculas espaciadas: las etiquetas van en caja normal.

## Espaciado, radios y sombras

- **Espaciado:** múltiplos de 4 px, de `--space-1` (4 px) a `--space-8` (72 px).
- **Radios por jerarquía**, nunca el mismo en todo: `--radius-xs` (3 px) chips y teclas; `--radius-sm` (5 px) controles; `--radius-md` (8 px) paneles; `--radius-lg` (12 px) bloques destacados y el instrumento.
- **Sombras:** `--shadow-1` es `none` (el relieve lo dan el plano y el filete). `--shadow-2` solo para lo que flota: diálogos, menús, avisos y el tutor.
- **Filetes en vez de cajas:** las secciones de página (`.course-section`, `.lx-section`) y las portadas de curso no tienen caja; se separan con un filete. Quedan como tarjeta los objetos (un KPI, una pregunta, un concepto, «Tu siguiente paso»).

## Composición de las pantallas

| Pantalla | Composición |
|---|---|
| Portada pública | Titular serif muy grande a la izquierda; a la derecha, el instrumento con un concepto real del temario |
| Aprender | Título de página, tiempo disponible y un único bloque con peso, «Tu siguiente paso» (filete de latón y `>>>`) |
| Teoría | Índice de manual: filas separadas por filetes, títulos en serif |
| Lección | Dos columnas desde 1200 px: el manual (cabecera, pasos, pestañas subrayadas y texto serif) y el instrumento fijo a la derecha. En móvil, una sola columna |
| Consola | Barra con `>>>`, pestaña del archivo y estado del intérprete; editor con números de línea; acciones; salida a sangre abajo |
| Ejercicios | Resultado con filete de color (verdín o coral) y el error explicado como nota en latón |
| Curso PCAP, DAW, Excel, IA | Portada sin caja con titular serif y ficha del curso en una fila de datos |
| Progreso, XP y logros | Medidores finos de verdín; niveles y cifras en serif; logros en diálogo |
| Tutor (asistente y NEXARO AI) | Panel flotante con cabecera de tinta y `>>>`; las respuestas son notas con filete azul Python |

## Estados de interacción

| Estado | Cómo se ve |
|---|---|
| Hover | Fondo `*-hover` o subrayado del enlace |
| Foco | Contorno de 2 px en `--color-primary` (`:focus-visible`, `base.css`) y `--focus-ring` en los campos |
| Desactivado u ocupado | Opacidad reducida (`--state-disabled-opacity`; `.btn:disabled`, `widgets.css`) y el texto del botón dice qué pasa («Ejecutando…», «Comprobando…») |
| Cargando | Texto que dice qué se carga («Cargando Python…», «Cargando el curso…»). El estado de la consola se anuncia con `aria-live`; el resto de zonas aún no (pendiente de la fase de accesibilidad) |
| Error | Texto en `--color-danger` con la causa y qué hacer; nunca solo el color. En un formulario, el campo que falla lleva `aria-invalid="true"`, borde rojo y `aria-describedby` al mensaje, y recibe el foco (`js/form-errors.js`) |
| Vacío | `.empty-state`: borde discontinuo y una frase con el siguiente paso |
| No encontrado | `not-found.js`: título, la ruta pedida y enlaces para volver |

**Movimiento:** `--duration-fast` (120 ms), `--duration` (180 ms) y `--duration-slow` (320 ms) con la curva `--ease`; `--transition` las combina. Solo para responder a una acción (hover, abrir, progreso), nunca de adorno, y se anulan con `prefers-reduced-motion`.

## Componentes

Componentes que ya existen y se reutilizan (no se crean otros parecidos):

| Componente | Clase | Dónde está |
|---|---|---|
| Botón | `.btn`, `.btn--primary`, `.btn--ghost`, `.btn--success` | `content.css` (y retoques en `academy.css` y `pro.css`; ver deuda) |
| Cabecera de página | `.course-hero`, `.eyebrow` | `academy.css`, `pro.css` |
| Estado vacío | `.empty-state` | `pcap.css` |
| Pista | `.hint` | `content.css` |
| Aviso flotante | `.toast` | `content.css` |
| Chips de filtro | `.chips`, `.chip` | `pcap.css` |
| Página no encontrada | `notFoundHtml()` | `js/not-found.js` |
| Corrección de un ejercicio | `.check`, `.check__label`, `.check__retry` | `console.css` y `console.js`. Si falla, por partes: «Qué falta» (o «Error al ejecutar»), «Con esta entrada», «Lo que mostró tu programa» y cómo seguir. Nunca enseña la solución |
| Confirmación dentro de la página | `.exam-confirm` (`role="alertdialog"`) | `pcap.js`. El foco va al botón principal, Esc la cierra y el foco vuelve al botón que la abrió |

**Deuda conocida:** `.btn` y `.course-hero` se definen en varias hojas, que se pisan por orden de carga. En los siguientes PR de la Fase 2 se reúnen en un solo sitio, comprobándolo con capturas de pantalla como se hizo con `tokens.css`.

## Diseño adaptable

- Móvil primero. La barra lateral pasa a ser un menú deslizante por debajo de **900 px**.
- La lección pasa a dos columnas (manual | instrumento) desde **1200 px**; por debajo, la consola vuelve al flujo de lectura.
- Puntos de corte que se usan: 620, 900, 1100 y 1200 px.
- Sin desplazamiento horizontal a 320 y 640 px (`e2e/inclusion.spec.js`) y con la letra al 200 % (`e2e/a11y.spec.js`).
- El texto se mide en `rem`, para que crezca si el alumno agranda la letra en el navegador.

## Cómo comprobar un cambio visual

1. Capturas antes y después de las vistas principales en los dos temas y a 1280 y 375 px. Si el cambio debía ser invisible (como mover tokens), las capturas tienen que coincidir píxel a píxel.
2. `npm run test:e2e`: incluye axe-core en los dos temas.
3. Revisar con teclado: el foco se ve en todos los controles.


## Capas

`tokens.css` (valores) → hojas de cada zona (`base.css`, `sidebar.css`, `content.css`, `console.css`, `learn.css`, …) → `redesign.css` (composición de la iteración anterior) → **`identity.css`** (identidad «Taller del ingeniero»). `identity.css` solo cambia presentación: no toca rutas, ids, clases que usa JavaScript, contratos de API ni lógica. Para volver a la identidad anterior basta con quitar su `<link>` de `index.html` y restaurar los valores de `tokens.css`.

**Deuda conocida:** `.btn`, `.course-hero` y la navegación se siguen definiendo en varias hojas que se pisan por orden de carga; `identity.css` es la última palabra. El siguiente paso es fundir las reglas que pisa en sus hojas de origen, zona por zona y con capturas.
