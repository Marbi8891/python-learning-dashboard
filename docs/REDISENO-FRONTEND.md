# Rediseño del frontend

**Estado:** primera capa visual integrada en feat/cybersecurity-course.  
**Archivo principal:** frontend/css/redesign.css.

## Objetivo

Unificar la presentación de la plataforma sin cambiar el modelo de navegación, el contenido académico, el motor adaptativo ni la API. La capa nueva se carga al final de index.html, por lo que puede renovar los componentes existentes sin reescribir sus módulos JavaScript.

## Dirección visual

- Interfaz de estudio sobria, con jerarquía tipográfica y espacio suficiente para leer.
- Ámbar para acciones principales y foco; verde para progreso y aciertos; rojo para errores.
- Superficies claras y oscuras coherentes con la preferencia de tema.
- Tarjetas con bordes discretos y radios consistentes, sin sombras pesadas ni adornos.
- Código en superficies oscuras en ambos temas.
- Navegación lateral con estados activos claros y menú móvil.
- Contenido adaptable a pantallas pequeñas y escritorio.

## Áreas cubiertas

| Área | Tratamiento |
|---|---|
| Marco general | Anchos, márgenes, fondo y jerarquía |
| Navegación | Sidebar, enlaces, estado activo, módulos y lecciones |
| Panel del alumno | KPIs, tarjetas, navegación secundaria y avisos |
| Aprender | Plan diario, conceptos, paneles y estados |
| Lecciones | Cabecera, pasos, pestañas, teoría y ejemplos |
| Consola Python | Editor, estado, acciones y salida |
| PCAP y DAW | Portadas de cursos, temario, ejercicios y exámenes |
| Perfil y cuenta | Formularios, tarjetas y estados |
| Portada pública | Navegación, hero, llamadas a la acción y rutas |
| Asistente y notificaciones | Panel flotante y avisos |
| Ciberseguridad | Catálogo, semanas y detalle del curso |

## Restricciones técnicas

- No se introduce React, Vue, Tailwind ni otra dependencia.
- Se mantienen HTML, CSS, JavaScript ES Modules, Pyodide y Web Workers.
- No se cambian rutas hash, identificadores usados por JavaScript, contratos de API ni claves de almacenamiento.
- El CSS nuevo no debe ocultar controles ni eliminar indicadores de estado.
- frontend/precache.js debe incluir la nueva hoja para el uso offline. La lista se genera con node scripts/web/build_precache.mjs.

## Accesibilidad y validación

Se mantienen los controles de foco visible, el enlace para saltar al contenido, los tamaños táctiles, el tema de alto contraste, el zoom de texto y prefers-reduced-motion. El CSS por sí solo no acredita conformidad WCAG. Antes de publicar hay que ejecutar las pruebas unitarias y E2E, comprobar los temas claro y oscuro, revisar móvil y escritorio y hacer una pasada manual con teclado y lector de pantalla.

## Siguientes iteraciones

1. Capturas comparativas de portada, panel, lección, consola, PCAP, DAW y móvil.
2. Pruebas visuales de los estados vacíos, error, carga, progreso y cuenta.
3. Auditoría manual de accesibilidad y contraste de los componentes heredados.
4. Revisión de las páginas legales y de la experiencia de autenticación.


## Dirección developer (noviembre de 2026)

La segunda iteración adopta una estética de herramienta de desarrollo, manteniendo los dos temas:

- Grafito y superficies claras/oscuras según `data-theme`; la preferencia puede ser clara, oscura o automática según el sistema.
- Ámbar para acciones Python; cian para navegación activa, foco y detalles de interfaz. Verde y rojo conservan su significado de estado.
- Trama de cuadrícula muy tenue en el fondo, sin competir con el texto.
- Etiquetas técnicas y metadatos con JetBrains Mono.
- Consola y bloques de código con bordes y cabeceras de editor.
- Tarjetas más compactas y radios coherentes con herramientas de desarrollo.

La implementación se añade al final de `redesign.css` y reutiliza los tokens y las preferencias existentes. No añade dependencias, componentes JavaScript ni cambios en la lógica. La comprobación visual en navegador y la validación de accesibilidad siguen siendo tareas pendientes antes de publicar.

## Identidad «Taller del ingeniero» (diciembre de 2026)

**Rama:** `design/frontend-overhaul`. **Hoja nueva:** `frontend/css/identity.css` (última capa). **Sistema:** [`DISENO.md`](DISENO.md).

### Por qué

La iteración anterior era correcta pero genérica: grafito con un único acento ámbar, etiquetas en MAYÚSCULAS espaciadas sobre cada título, el mismo radio y la misma tarjeta para todo, una palabra del titular en color y una trama de fondo. Podría haber sido cualquier panel SaaS. El objetivo era una estética de **curso caro**: reconocible sin logotipo, sobria y centrada en el contenido.

### Qué cambia

| Área | Antes | Después |
|---|---|---|
| Paleta | Grafito `#101318` y ámbar `#f2b443`; claro gris `#f4f5f7` | Tinta `#0e1a2b` y latón `#d6b25e` (los colores de Python refinados); claro porcelana `#edf0f4` con botón de tinta; verdín y coral para acierto y error |
| Tipografía | Inter + Fraunces | Schibsted Grotesk (interfaz) + Newsreader variable con tamaño óptico (titulares y texto de lectura) + JetBrains Mono |
| Lectura | Texto de la lección en sans a 15 px | Serif a 19 px, 68ch, interlineado 1,7: se lee como un manual |
| Estructura | Tarjetas con borde, sombra y filete azul superior en todas partes | Secciones y portadas sin caja, separadas por filetes; tarjeta solo para objetos |
| Radios | 8-20 px casi iguales en todo | Por jerarquía: 3 / 5 / 8 / 12 px |
| Etiquetas | MAYÚSCULAS espaciadas, en mono | Caja normal, discretas |
| Navegación | Fondo ámbar suave con barra lateral | Prompt `>>>` en latón en lugar del icono |
| Consola | Panel claro en el tema claro, «›_» y semáforo | Instrumento de tinta en los dos temas: pestaña del archivo, gutter, estado mono, salida a sangre abajo como un IDE |
| Ejercicios | Fondo rojo o verde y avisos ámbar fijos | Filete de color con texto; error explicado como nota en latón que sigue el tema |
| Pasos y pestañas | Cajas y pestañas tipo segmento | Pasos en línea; pestañas subrayadas |
| Tutor | Burbuja ámbar redonda | Botón de tinta; cabecera de tinta con `>>>`; respuestas con filete azul Python |
| Portada | Titular con «entendiendo» en ámbar | Titular serif de 88 px en un solo tono; ventana de código sin semáforo |

### Archivos

- `frontend/css/identity.css` (nuevo), `frontend/css/tokens.css` (valores) y `frontend/css/base.css` (fuentes y respaldos métricos).
- `frontend/index.html`: carga `identity.css`, precarga las fuentes nuevas y `theme-color`. También `theme-color` en `404.html`, `privacidad.html`, `aviso-legal.html` y `manifest.webmanifest`.
- `frontend/fonts/`: se añaden Schibsted Grotesk y Newsreader (OFL) y se quitan Inter y Fraunces, que ya no se usan. `frontend/precache.js` se ha regenerado.
- Ningún archivo de JavaScript, ruta, id, clase usada por JS, dato generado ni contrato de API se ha tocado.

### Revisión (Web Interface Guidelines de Vercel, instantánea `434b7f9`)

La skill `web-design-guidelines` no está instalada en este entorno: se aplicó su lista de reglas a mano sobre lo que cambia esta rama.

- **Corregido en la rama:** la firma `>>>` entraba en el nombre accesible de los enlaces y títulos (lo detectaron las e2e): ahora usa `content: ">>>" / ""`. La guía de pasos es fija y había quedado transparente: vuelve a tener fondo, y los elementos que reciben el foco o un ancla tienen `scroll-margin-top` para no quedar debajo. Además: `text-wrap: balance` en titulares, cifras tabulares, `select` con colores del tema, `touch-action: manipulation`, `overscroll-behavior: contain` en cajón y diálogos.
- **Arreglado de paso (venía de antes):** en el tema claro, el traceback dentro de «Todavía no» usaba colores fijos del terminal oscuro y apenas se leía. Ahora sigue el tema (5,6:1).
- **Sin cambios:** no hay `transition: all`; el foco es visible en todos los controles; se respeta `prefers-reduced-motion`.

### Pendiente

1. `theme-color` es fijo (tinta): en el tema claro la barra del navegador móvil sigue oscura. Hay que actualizarlo desde `theme-init.js` según el tema.
2. Fundir en sus hojas de origen las reglas que `identity.css` pisa (deuda ya existente de `.btn`, `.course-hero` y navegación).
3. `ai-academy.css` está minificado en una línea: no se ha podido revisar a fondo; solo hereda tokens y las reglas generales.
4. El certificado imprimible (`certificate.css`) no se ha rediseñado.
5. Revisión manual con lector de pantalla (NVDA/VoiceOver) de la firma y de los diálogos.
6. **Fragilidad descubierta en la Academia de programación** (no la introduce esta rama, pero esta rama la destapó): al pulsar «Volver a abrir la entrega» con un enlace inválido, el `blur` del campo pinta el error encima y el botón se desplaza mientras el ratón está pulsado. Hoy solo funciona porque `.btn:active { transform: translateY(1px) }` (redesign.css) hace que el navegador ancle el scroll. `identity.css` lo conserva a propósito. La corrección de verdad es reservar el hueco del mensaje de error o no mover el botón al validar (`programming.css` / `academy-app.js`).
