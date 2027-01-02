# ruff: noqa: E501  (textos del curso: una frase por línea se revisa mejor que partida)
"""Módulo 1 de la ruta Full Stack: Fundamentos.

Todo el texto (objetivos, resúmenes, preguntas y explicaciones) es propio de PLD. De The Odin Project
solo se enlazan sus lecciones (CC BY-NC-SA 4.0): no se copia ni se adapta su texto.
Las preguntas usan `answer` con el índice (desde 0) de la opción correcta.
"""

from common import mdn, odin, q

LESSONS = [
    {
        "id": "fs1-web",
        "title": "Qué es el desarrollo web",
        "minutes": 40,
        "skills": ["web-basics"],
        "objectives": [
            "Distinguir frontend, backend y full stack por lo que hace cada parte.",
            "Saber qué papel tienen HTML, CSS y JavaScript en una página.",
            "Organizar un hábito de estudio basado en proyectos y en pedir ayuda bien.",
        ],
        "summary": [
            "Una aplicación web tiene dos mitades. El **frontend** es lo que se ejecuta en el navegador: "
            "la estructura (HTML), el aspecto (CSS) y el comportamiento (JavaScript). El **backend** se "
            "ejecuta en un servidor: guarda datos, comprueba permisos y responde a las peticiones del "
            "navegador. Quien trabaja en las dos mitades es *full stack*.",
            "Esta ruta se aprende **haciendo proyectos**. Cada lección te da lo justo para el siguiente "
            "proyecto y el proyecto es donde de verdad aprendes: te atascarás, buscarás, probarás y "
            "volverás a intentarlo. Eso es parte del trabajo, no una señal de que no sirves.",
            "Cuando pidas ayuda, explica qué intentas conseguir, qué has probado y qué error ves, con el "
            "código mínimo que lo reproduce. Así te ayudan antes y, muchas veces, encuentras el fallo "
            "mientras lo escribes.",
        ],
        "resources": [
            odin("foundations-introduction-to-web-development", "Introduction to Web Development"),
            odin("foundations-motivation-and-mindset", "Motivation and Mindset"),
            odin("foundations-asking-for-help", "Asking For Help"),
            mdn("Learn_web_development/Getting_started", "Primeros pasos en la web"),
        ],
        "quiz": [
            q(
                "¿Qué parte de una aplicación web comprueba si un usuario tiene permiso para ver unos datos?",
                [
                    "El CSS de la página",
                    "El backend",
                    "El HTML del formulario",
                    "La caché del navegador",
                ],
                1,
                "Los permisos se comprueban en el servidor: lo que hay en el navegador lo puede cambiar el usuario.",
            ),
            q(
                "¿Qué lenguaje se encarga del comportamiento de una página (reaccionar a un clic, por ejemplo)?",
                ["HTML", "CSS", "JavaScript", "SQL"],
                2,
                "HTML da la estructura, CSS el aspecto y JavaScript el comportamiento.",
            ),
            q(
                "Llevas una hora atascado con un error. ¿Qué pregunta tiene más posibilidades de recibir ayuda útil?",
                [
                    "«No me funciona el código, ¿alguien sabe por qué?»",
                    "«Quiero X, he probado Y, sale este error; aquí está el código mínimo»",
                    "«¿Me podéis hacer el ejercicio?»",
                    "Una captura de pantalla de todo el editor",
                ],
                1,
                "Contexto, intento y error concreto con un ejemplo mínimo: así quien ayuda no tiene que adivinar.",
            ),
            q(
                "¿Qué significa trabajar como desarrollador *full stack*?",
                [
                    "Saber solo diseño gráfico",
                    "Trabajar tanto en el navegador como en el servidor",
                    "Usar todos los lenguajes que existen",
                    "Administrar el hardware de los servidores",
                ],
                1,
                "Full stack = frontend + backend de una aplicación.",
            ),
        ],
    },
    {
        "id": "fs1-internet",
        "title": "Cómo funciona Internet",
        "minutes": 45,
        "skills": ["web-basics"],
        "objectives": [
            "Explicar qué pasa desde que escribes una dirección hasta que ves la página.",
            "Diferenciar cliente, servidor, DNS, IP y HTTP.",
            "Reconocer qué significan los códigos de estado más comunes.",
        ],
        "summary": [
            "Internet es una red de redes: millones de equipos que se pasan paquetes de datos. Cada equipo "
            "tiene una **dirección IP**. Como las IP son difíciles de recordar, usamos **nombres de dominio** "
            "y el **DNS** traduce el nombre a la IP del servidor.",
            "Tu navegador es el **cliente**: abre una conexión con el **servidor** y le envía una petición "
            "**HTTP** (por ejemplo `GET /index.html`). El servidor responde con un **código de estado** "
            "(200 correcto, 404 no encontrado, 500 error del servidor) y el contenido. Con **HTTPS** esa "
            "conversación va cifrada.",
            "Una página casi nunca llega en una sola respuesta: el HTML pide después hojas de estilo, "
            "scripts e imágenes, y cada recurso es otra petición. Las herramientas de desarrollo del "
            "navegador (pestaña *Red*) te enseñan todas.",
        ],
        "resources": [
            odin("foundations-how-does-the-web-work", "How Does the Web Work?"),
            mdn(
                "Learn_web_development/Getting_started/Web_standards/How_the_web_works",
                "Cómo funciona la web",
            ),
            mdn("Web/HTTP/Reference/Status", "Códigos de estado HTTP"),
        ],
        "quiz": [
            q(
                "¿Qué hace el DNS?",
                [
                    "Cifra la conexión entre navegador y servidor",
                    "Traduce un nombre de dominio a una dirección IP",
                    "Guarda las páginas en la caché",
                    "Ejecuta el JavaScript de la página",
                ],
                1,
                "El DNS es como una agenda: nombre → dirección IP.",
            ),
            q(
                "El servidor responde con el código 404. ¿Qué significa?",
                [
                    "Todo ha ido bien",
                    "El recurso no existe",
                    "El servidor ha fallado",
                    "Hace falta iniciar sesión",
                ],
                1,
                "404 Not Found: la dirección no corresponde a ningún recurso. 500 sería un fallo del servidor.",
            ),
            q(
                "En una visita a una web, ¿quién es el cliente?",
                [
                    "El servidor DNS",
                    "El navegador",
                    "El router de casa",
                    "El proveedor de Internet",
                ],
                1,
                "El navegador pide (cliente) y el servidor responde.",
            ),
            q(
                "¿Qué añade HTTPS respecto a HTTP?",
                [
                    "Más velocidad siempre",
                    "Cifrado y comprobación de la identidad del servidor",
                    "Compatibilidad con imágenes",
                    "Que la página funcione sin conexión",
                ],
                1,
                "HTTPS es HTTP sobre TLS: la conversación va cifrada y el certificado identifica al servidor.",
            ),
        ],
    },
    {
        "id": "fs1-terminal",
        "title": "Terminal y línea de comandos",
        "minutes": 60,
        "skills": ["cli-git"],
        "objectives": [
            "Moverte por carpetas y crear, copiar, mover y borrar archivos desde la terminal.",
            "Entender rutas absolutas y relativas.",
            "Preparar tu entorno: editor, navegador y terminal.",
        ],
        "summary": [
            "La terminal te deja dar órdenes al sistema escribiendo. Al principio parece lenta, pero es "
            "la forma en que vas a usar Git, instalar dependencias y arrancar servidores.",
            "Órdenes básicas (Linux, macOS y Git Bash en Windows): `pwd` dice dónde estás, `ls` lista, "
            "`cd carpeta` entra, `cd ..` sube un nivel, `mkdir` crea una carpeta, `touch` crea un archivo "
            "vacío, `cp` copia, `mv` mueve o renombra y `rm` borra. **`rm` no pasa por la papelera**: "
            "revisa siempre lo que vas a borrar, y nunca ejecutes una orden copiada que no entiendas.",
            "Una **ruta absoluta** empieza en la raíz (`/home/ana/proyectos`); una **relativa** parte de "
            "donde estás (`../imagenes`). La tecla Tab completa nombres y la flecha arriba repite órdenes.",
        ],
        "resources": [
            odin("foundations-installations", "Installations"),
            odin("foundations-text-editors", "Text Editors"),
            odin("foundations-command-line-basics", "Command Line Basics"),
            {
                "title": "The Missing Semester: The Shell",
                "provider": "MIT",
                "url": "https://missing.csail.mit.edu/2020/course-shell/",
                "kind": "curso",
                "lang": "en",
                "license": "CC BY-NC-SA 4.0",
            },
        ],
        "quiz": [
            q(
                "Estás en `/home/ana/web/css`. ¿Adónde te lleva `cd ..`?",
                ["/home/ana", "/home/ana/web", "/", "/home/ana/web/css/.."],
                1,
                "`..` es la carpeta padre de la actual.",
            ),
            q(
                "¿Qué orden cambia el nombre de `viejo.html` a `nuevo.html`?",
                [
                    "cp viejo.html nuevo.html",
                    "mv viejo.html nuevo.html",
                    "rm viejo.html",
                    "touch nuevo.html",
                ],
                1,
                "`mv` mueve, y mover a otro nombre en la misma carpeta es renombrar. `cp` dejaría los dos.",
            ),
            q(
                "¿Cuál de estas rutas es absoluta?",
                ["img/logo.png", "../index.html", "/var/www/index.html", "./script.js"],
                2,
                "Las rutas absolutas empiezan en la raíz `/`.",
            ),
            q(
                "Un foro te sugiere pegar una orden larga que empieza por `sudo rm -rf`. ¿Qué haces?",
                [
                    "Pegarla: si está en un foro, será segura",
                    "No ejecutarla hasta entender qué borra",
                    "Ejecutarla sin `sudo`",
                    "Ejecutarla dos veces para asegurarse",
                ],
                1,
                "`rm -rf` borra sin preguntar y sin papelera; con `sudo`, puede borrar el sistema.",
            ),
        ],
    },
    {
        "id": "fs1-git",
        "title": "Git y GitHub",
        "minutes": 75,
        "skills": ["cli-git"],
        "objectives": [
            "Crear un repositorio y guardar cambios con commits que expliquen el porqué.",
            "Entender working directory, staging area e historial.",
            "Publicar tu trabajo en GitHub con push.",
        ],
        "summary": [
            "**Git** guarda la historia de tu proyecto en *commits*: fotos de los archivos con un mensaje. "
            "**GitHub** es un servicio que aloja repositorios de Git para compartirlos y colaborar.",
            "El ciclo básico: cambias archivos (*working directory*), eliges qué cambios van juntos con "
            '`git add` (*staging area*) y los guardas con `git commit -m "mensaje"`. `git status` te '
            "dice en qué punto está cada archivo y `git log` enseña el historial. Para subir los commits "
            "a GitHub, `git push`.",
            "Un buen mensaje de commit es corto, en imperativo y dice qué cambia y por qué: "
            "«Añade la receta de tortilla a la portada» es mucho más útil que «cambios». Haz commits "
            "pequeños: si algo se rompe, es fácil saber dónde. Y nunca subas contraseñas ni claves: "
            "una vez en el historial, son difíciles de borrar.",
        ],
        "resources": [
            odin("foundations-setting-up-git", "Setting up Git"),
            odin("foundations-introduction-to-git", "Introduction to Git"),
            odin("foundations-git-basics", "Git Basics"),
            odin("foundations-commit-messages", "Commit Messages"),
            {
                "title": "Pro Git (libro)",
                "provider": "Scott Chacon y Ben Straub",
                "url": "https://git-scm.com/book/es/v2",
                "kind": "libro",
                "lang": "es",
                "license": "CC BY-NC-SA 3.0",
            },
        ],
        "quiz": [
            q(
                "¿Qué hace `git add index.html`?",
                [
                    "Sube el archivo a GitHub",
                    "Prepara los cambios de ese archivo para el próximo commit",
                    "Crea un commit con el archivo",
                    "Borra el archivo del historial",
                ],
                1,
                "`add` lleva los cambios a la staging area; `commit` los guarda; `push` los sube.",
            ),
            q(
                "¿Qué mensaje de commit es mejor?",
                [
                    "arreglos",
                    "asdf",
                    "Corrige el enlace roto del menú a la receta",
                    "cambios del martes",
                ],
                2,
                "Dice qué cambia de forma que se entiende sin abrir el diff.",
            ),
            q(
                "¿Qué orden te dice qué archivos han cambiado y cuáles están preparados?",
                ["git log", "git status", "git push", "git init"],
                1,
                "`git status` enseña el estado de cada archivo.",
            ),
            q(
                "Has hecho commit de un archivo `.env` con una contraseña y aún no lo has subido. ¿Qué es lo más importante?",
                [
                    "Subirlo y borrarlo en el siguiente commit",
                    "No subirlo: sacarlo del commit, añadirlo a .gitignore y cambiar la contraseña si ya salió",
                    "Renombrar el archivo",
                    "Nada, los repositorios son privados por defecto",
                ],
                1,
                "Lo que llega al historial sigue en él aunque lo borres después. Si la clave se publicó, hay que cambiarla.",
            ),
        ],
    },
    {
        "id": "fs1-html",
        "title": "HTML: estructura y contenido",
        "minutes": 90,
        "skills": ["html"],
        "objectives": [
            "Escribir la estructura mínima de un documento HTML válido.",
            "Usar encabezados, párrafos, listas, enlaces e imágenes con su significado correcto.",
            "Escribir texto alternativo útil en las imágenes.",
        ],
        "summary": [
            "HTML describe **qué es** cada parte del contenido mediante **elementos**: una etiqueta de "
            "apertura, el contenido y una de cierre (`<p>Hola</p>`). Algunos elementos llevan "
            '**atributos** (`<a href="recetas.html">`) y otros no tienen cierre (`<img>`).',
            'Todo documento empieza igual: `<!DOCTYPE html>`, `<html lang="es">`, un `<head>` con '
            '`<meta charset="utf-8">` y `<title>`, y un `<body>` con lo que se ve.',
            "Elige la etiqueta por su significado, no por cómo se ve: un solo `<h1>` por página y "
            "encabezados en orden, `<ul>` para listas sin orden y `<ol>` para pasos, `<a>` para ir a "
            'otro sitio y `<img alt="…">` con un texto que diga lo que aporta la imagen (o `alt=""` si '
            "es decorativa). Los lectores de pantalla y los buscadores dependen de esto.",
        ],
        "resources": [
            odin("foundations-elements-and-tags", "Elements and Tags"),
            odin("foundations-html-boilerplate", "HTML Boilerplate"),
            odin("foundations-working-with-text", "Working with Text"),
            odin("foundations-lists", "Lists"),
            odin("foundations-links-and-images", "Links and Images"),
            mdn("Web/HTML", "HTML"),
        ],
        "quiz": [
            q(
                "¿Qué etiqueta usarías para los pasos numerados de una receta?",
                ["<ul>", "<ol>", "<dl>", "<p> con números escritos"],
                1,
                "`<ol>` es una lista ordenada: el orden forma parte del significado.",
            ),
            q(
                "¿Cuál es un buen `alt` para la foto de un plato en una página de recetas?",
                [
                    'alt="imagen"',
                    'alt="foto.jpg"',
                    'alt="Tortilla de patatas cortada en triángulos"',
                    "Sin atributo alt",
                ],
                2,
                "Describe lo que aporta la imagen a quien no la ve.",
            ),
            q(
                "¿Dónde va el `<title>` de la página?",
                [
                    "Dentro de <body>",
                    "Dentro de <head>",
                    "Antes de <!DOCTYPE html>",
                    "Dentro de <h1>",
                ],
                1,
                "Los metadatos (título, codificación) van en `<head>`.",
            ),
            q(
                "¿Qué atributo indica el destino de un enlace `<a>`?",
                ["src", "href", "alt", "link"],
                1,
                "`href` en enlaces; `src` es para imágenes y scripts.",
            ),
        ],
    },
    {
        "id": "fs1-css",
        "title": "CSS: selectores, cascada y modelo de caja",
        "minutes": 90,
        "skills": ["css-layout"],
        "objectives": [
            "Enlazar una hoja de estilos y aplicar reglas con selectores de tipo, clase e id.",
            "Predecir qué regla gana gracias a la especificidad y la cascada.",
            "Explicar el modelo de caja y la diferencia entre bloque y en línea.",
        ],
        "summary": [
            "Una regla CSS tiene un **selector** y **declaraciones**: `p { color: navy; }`. Lo habitual es "
            'escribir el CSS en un archivo aparte y enlazarlo con `<link rel="stylesheet" href="estilos.css">`.',
            "Cuando dos reglas chocan, decide la **cascada**. Entre declaraciones normales (sin "
            "`!important`) de tu hoja de estilos, gana la más específica (id > clase > etiqueta) y, a "
            "igualdad, la que va después; `!important` y el origen de la hoja pesan antes que la "
            "especificidad, por eso conviene no abusar de `!important`. Las clases son la herramienta del día a "
            "día; los id, para casos únicos. Las herramientas de desarrollo te enseñan qué regla ganó.",
            "Cada elemento es una **caja**: contenido, `padding` (relleno), `border` y `margin` "
            "(separación). Con `box-sizing: border-box` el ancho incluye relleno y borde, que es más fácil "
            "de calcular. Los elementos de **bloque** (`<p>`, `<div>`) ocupan toda la fila; los **en "
            "línea** (`<a>`, `<span>`) solo lo que miden.",
        ],
        "resources": [
            odin("foundations-intro-to-css", "Intro to CSS"),
            odin("foundations-the-cascade", "The Cascade"),
            odin("foundations-inspecting-html-and-css", "Inspecting HTML and CSS"),
            odin("foundations-the-box-model", "The Box Model"),
            odin("foundations-block-and-inline", "Block and Inline"),
            mdn("Web/CSS", "CSS"),
        ],
        "quiz": [
            q(
                'Un `<p class="aviso">` tiene `p { color: blue }` y `.aviso { color: red }`. ¿De qué color sale?',
                ["Azul", "Rojo", "Depende del navegador", "Negro"],
                1,
                "Un selector de clase es más específico que uno de etiqueta.",
            ),
            q(
                "¿Qué propiedad separa el borde de una caja de las cajas vecinas?",
                ["padding", "margin", "border", "content"],
                1,
                "`margin` está fuera del borde; `padding`, dentro.",
            ),
            q(
                "Con `box-sizing: border-box`, `width: 200px; padding: 20px; border: 5px` mide de ancho…",
                ["200px", "250px", "240px", "210px"],
                0,
                "En border-box, `width` ya incluye el relleno y el borde.",
            ),
            q(
                "¿Cuál de estos elementos es en línea por defecto?",
                ["<div>", "<p>", "<span>", "<h2>"],
                2,
                "`<span>` y `<a>` son en línea; `<div>`, `<p>` y los encabezados, de bloque.",
            ),
        ],
    },
    {
        "id": "fs1-flexbox",
        "title": "Flexbox",
        "minutes": 75,
        "skills": ["css-layout"],
        "objectives": [
            "Colocar elementos en fila o en columna con un contenedor flex.",
            "Alinear en el eje principal y en el transversal.",
            "Repartir el espacio con flex-grow, flex-shrink y flex-basis.",
        ],
        "summary": [
            "Con `display: flex` un contenedor coloca a sus hijos directos en una línea. "
            "`flex-direction` elige el **eje principal**: `row` (horizontal, por defecto) o `column`.",
            "`justify-content` reparte los elementos a lo largo del eje principal (`center`, "
            "`space-between`…) y `align-items` los alinea en el **eje transversal**. Si cambias a "
            "`column`, los ejes se intercambian: es el error más común al empezar. `gap` pone espacio "
            "entre elementos sin márgenes.",
            "`flex: 1` en un hijo es un atajo de `flex-grow: 1; flex-shrink: 1; flex-basis: 0%`: ocupa el "
            "espacio libre a partes iguales con sus hermanos. Con `flex-wrap: wrap` los elementos "
            "pasan a otra línea cuando no caben.",
        ],
        "resources": [
            odin("foundations-introduction-to-flexbox", "Introduction to Flexbox"),
            odin("foundations-growing-and-shrinking", "Growing and Shrinking"),
            odin("foundations-axes", "Axes"),
            odin("foundations-alignment", "Alignment"),
            mdn("Learn_web_development/Core/CSS_layout/Flexbox", "Flexbox"),
        ],
        "quiz": [
            q(
                "Con `flex-direction: row`, ¿qué propiedad centra los elementos horizontalmente?",
                [
                    "align-items: center",
                    "justify-content: center",
                    "text-align: center",
                    "flex-wrap: center",
                ],
                1,
                "En fila, el eje principal es horizontal y lo controla justify-content.",
            ),
            q(
                "Con `flex-direction: column`, ¿qué controla `justify-content`?",
                ["La posición horizontal", "La posición vertical", "El tamaño de la letra", "Nada"],
                1,
                "En columna, el eje principal pasa a ser vertical.",
            ),
            q(
                "Tres hijos con `flex: 1`, texto corto y sin márgenes, relleno ni bordes, en un contenedor de 900px sin gap. ¿Cuánto mide cada uno?",
                ["300px", "900px", "Lo que mida su contenido", "1px"],
                0,
                "flex: 1 reparte el espacio a partes iguales: 900 / 3.",
            ),
            q(
                "¿Qué propiedad deja que los elementos pasen a una nueva línea si no caben?",
                ["flex-wrap: wrap", "flex-grow: 1", "align-content: start", "overflow: hidden"],
                0,
                "Por defecto `flex-wrap` es `nowrap` y los elementos se encogen en una sola línea.",
            ),
        ],
    },
    {
        "id": "fs1-js-basics",
        "title": "Fundamentos de JavaScript",
        "minutes": 120,
        "skills": ["js-basics"],
        "objectives": [
            "Declarar variables con let y const y usar los tipos básicos.",
            "Escribir condiciones, bucles y funciones que devuelven un valor.",
            "Trabajar con arrays y objetos sencillos.",
        ],
        "summary": [
            "Declara con `const` lo que no vas a reasignar y con `let` lo que sí; evita `var`. Los tipos "
            "básicos son número, cadena, booleano, `null`, `undefined`, objeto y array. Compara con `===`, "
            'que no convierte tipos (`"5" == 5` es `true`, pero `"5" === 5` es `false`).',
            "Una **función** recibe parámetros y **devuelve** un valor con `return`: "
            "`function doble(n) { return n * 2; }`. Mostrar algo con `console.log` no es devolverlo. "
            "Las condiciones (`if`, `else`) y los bucles (`for`, `for...of`, `while`) controlan el flujo.",
            "Un **array** guarda una lista ordenada (`const notas = [7, 9]`, `notas.length`, "
            '`notas.push(8)`) y un **objeto** agrupa datos con nombre (`const alumno = { nombre: "Ana" }`, '
            "`alumno.nombre`). Para practicar, Node.js ejecuta JavaScript fuera del navegador.",
        ],
        "resources": [
            odin("foundations-variables-and-operators", "Variables and Operators"),
            odin("foundations-installing-node-js", "Installing Node.js"),
            odin("foundations-data-types-and-conditionals", "Data Types and Conditionals"),
            odin("foundations-function-basics", "Function Basics"),
            odin("foundations-loops-and-arrays", "Loops and Arrays"),
            odin("foundations-object-basics", "Object Basics"),
            {
                "title": "javascript.info: The JavaScript language",
                "provider": "Ilya Kantor",
                "url": "https://javascript.info/first-steps",
                "kind": "tutorial",
                "lang": "en",
                "license": "CC BY-NC-SA 4.0",
            },
        ],
        "quiz": [
            q(
                '¿Qué devuelve `"5" === 5`?',
                ["true", "false", '"5"', "Un error"],
                1,
                "`===` compara también el tipo: cadena y número no son iguales.",
            ),
            q(
                "`const lista = [1, 2]; lista.push(3);` ¿Qué pasa?",
                [
                    "Error: no se puede cambiar un const",
                    "lista pasa a ser [1, 2, 3]",
                    "lista sigue siendo [1, 2]",
                    "lista pasa a ser 3",
                ],
                1,
                "`const` impide reasignar la variable, no modificar el array al que apunta.",
            ),
            q(
                "`function f(n) { console.log(n * 2); }` ¿Qué vale `f(4)`?",
                ["8", "undefined", '"8"', "4"],
                1,
                "La función muestra 8 pero no tiene `return`, así que devuelve undefined.",
            ),
            q(
                '`const p = { nombre: "Ana", edad: 20 };` ¿Cómo lees la edad?',
                ["p[edad]", "p.edad", "p->edad", "edad.p"],
                1,
                'Con punto (`p.edad`) o con corchetes y cadena (`p["edad"]`).',
            ),
        ],
    },
    {
        "id": "fs1-dom",
        "title": "El DOM",
        "minutes": 90,
        "skills": ["dom-events"],
        "objectives": [
            "Seleccionar elementos con querySelector y querySelectorAll.",
            "Crear, modificar y quitar elementos desde JavaScript.",
            "Cambiar texto de forma segura con textContent en vez de innerHTML.",
        ],
        "summary": [
            "El **DOM** es el árbol de objetos que el navegador crea a partir del HTML. JavaScript lo lee y "
            'lo cambia: `document.querySelector(".tarjeta")` devuelve el primer elemento que encaja con '
            "un selector CSS y `querySelectorAll` todos (una lista que puedes recorrer con `for...of`).",
            'Para crear contenido: `const li = document.createElement("li")`, `li.textContent = "Pan"` y '
            "`lista.append(li)`. Para quitarlo, `li.remove()`. Las clases se cambian con "
            "`elemento.classList.add/remove/toggle`, que es mejor que tocar `style` uno a uno.",
            "**Seguridad:** `textContent` trata el texto como texto. `innerHTML` lo interpreta como HTML, así "
            "que meter en él algo que ha escrito un usuario permite inyectar código (XSS). Usa "
            "`textContent` para datos y reserva `innerHTML` para HTML que controlas tú.",
            "El script tiene que ejecutarse cuando el HTML ya existe: ponlo al final de `<body>` o usa "
            '`<script src="app.js" defer>`.',
        ],
        "resources": [
            odin("foundations-dom-manipulation-and-events", "DOM Manipulation and Events"),
            mdn("Web/API/Document_Object_Model/Introduction", "Introduction to the DOM", lang="en"),
            mdn("Web/API/Node/textContent", "Node.textContent"),
        ],
        "quiz": [
            q(
                '¿Qué devuelve `document.querySelector(".item")` si hay cinco elementos con esa clase?',
                ["Los cinco", "El primero", "El último", "null"],
                1,
                "querySelector devuelve el primero; querySelectorAll, todos.",
            ),
            q(
                "Quieres mostrar el nombre que ha escrito un usuario. ¿Qué es más seguro?",
                [
                    "el.innerHTML = nombre",
                    "el.textContent = nombre",
                    "document.write(nombre)",
                    "eval(nombre)",
                ],
                1,
                "textContent no interpreta HTML, así que no permite inyectar etiquetas ni scripts.",
            ),
            q(
                'Tu script en `<head>` sin `defer` hace `document.querySelector("#menu")` y obtiene null. ¿Por qué?',
                [
                    "El id está mal escrito seguro",
                    "El script se ejecuta antes de que exista el HTML del menú",
                    "querySelector no admite id",
                    "Hay que usar getElementByName",
                ],
                1,
                "Sin defer, el script corre antes de que el navegador lea el resto del documento.",
            ),
            q(
                "¿Qué método añade una clase sin borrar las demás?",
                [
                    'el.className = "activo"',
                    'el.classList.add("activo")',
                    'el.class = "activo"',
                    'el.style = "activo"',
                ],
                1,
                "className reemplaza todas las clases; classList.add solo añade.",
            ),
        ],
    },
    {
        "id": "fs1-events",
        "title": "Eventos",
        "minutes": 75,
        "skills": ["dom-events"],
        "objectives": [
            "Reaccionar a clics, teclas y envíos de formulario con addEventListener.",
            "Usar el objeto event (target, preventDefault).",
            "Aplicar delegación de eventos en listas que cambian.",
        ],
        "summary": [
            '`boton.addEventListener("click", manejador)` ejecuta `manejador` cada vez que ocurre el '
            "evento. Pasa la función, no su resultado: `manejador`, no `manejador()`.",
            "El manejador recibe un **objeto evento**: `event.target` es el elemento donde ocurrió y "
            "`event.preventDefault()` evita la acción por defecto (por ejemplo, que un formulario recargue "
            "la página al enviarse). Para formularios escucha `submit` en el `<form>`, no `click` en el "
            "botón: así también funciona al pulsar Intro.",
            "Los eventos **suben** por el árbol (*bubbling*). Por eso puedes poner un solo escuchador en la "
            'lista y mirar `event.target.closest("button")` para saber qué elemento se pulsó, aunque los '
            "elementos se creen después: es la **delegación de eventos**.",
            "Usa `<button>` para acciones: funciona con teclado y lector de pantalla sin trabajo extra, "
            "cosa que un `<div>` con `click` no hace.",
        ],
        "resources": [
            odin("foundations-dom-manipulation-and-events", "DOM Manipulation and Events"),
            odin("foundations-revisiting-rock-paper-scissors", "Revisiting Rock Paper Scissors"),
            mdn("Learn_web_development/Core/Scripting/Events", "Introducción a los eventos"),
        ],
        "quiz": [
            q(
                '¿Qué está mal en `boton.addEventListener("click", saludar())`?',
                [
                    "Nada",
                    "Se ejecuta saludar al registrar el evento y se pasa su resultado",
                    '"click" debería ser "onclick"',
                    "Falta un tercer parámetro obligatorio",
                ],
                1,
                "Hay que pasar la función (`saludar`), no llamarla.",
            ),
            q(
                "¿Qué evita que un formulario recargue la página al enviarse?",
                [
                    "event.stopPropagation()",
                    "event.preventDefault()",
                    "return true",
                    "form.reset()",
                ],
                1,
                "preventDefault cancela la acción por defecto del navegador.",
            ),
            q(
                "Tienes una lista cuyos botones se crean y borran todo el rato. ¿Qué es más sencillo?",
                [
                    "Un escuchador en cada botón cada vez que se crea",
                    "Un escuchador en la lista y comprobar event.target",
                    "setInterval que revise los botones",
                    "Un onclick en el HTML de cada uno",
                ],
                1,
                "Con delegación, un solo escuchador sirve para los elementos presentes y futuros.",
            ),
            q(
                "¿Por qué es mejor un `<button>` que un `<div>` con click para una acción?",
                [
                    "Porque es más bonito",
                    "Porque funciona con teclado y lectores de pantalla sin código extra",
                    "Porque los div no admiten eventos",
                    "No hay diferencia",
                ],
                1,
                "El botón es enfocable y se activa con Intro y Espacio por defecto.",
            ),
        ],
    },
    {
        "id": "fs1-problemas",
        "title": "Resolver problemas y entender errores",
        "minutes": 60,
        "skills": ["problem-solving"],
        "objectives": [
            "Descomponer un problema en pasos antes de escribir código (pseudocódigo).",
            "Leer un mensaje de error: tipo, descripción y línea.",
            "Depurar con console.log y con el depurador del navegador.",
        ],
        "summary": [
            "Antes de programar, **entiende** el problema: qué entra, qué sale y algún ejemplo hecho a "
            "mano. Después escribe los pasos en lenguaje normal (pseudocódigo) y traduce cada paso a "
            "código, probando a menudo. Si un paso es grande, divídelo otra vez.",
            "Un error de JavaScript te dice tres cosas: **tipo** (`ReferenceError`: una variable que no "
            "existe; `TypeError`: usar un valor de una forma que no admite, como llamar a algo que no es "
            "función; `SyntaxError`: el código está mal escrito), **mensaje** y **archivo y línea**. Lee el "
            "primero de la lista: los demás suelen ser consecuencia.",
            "Para depurar, comprueba tus suposiciones: `console.log` de los valores en cada paso, o un punto "
            "de ruptura en la pestaña *Fuentes* del navegador para ejecutar línea a línea. Escribe código "
            "claro (nombres que expliquen, funciones cortas): se depura mucho mejor.",
        ],
        "resources": [
            odin("foundations-problem-solving", "Problem Solving"),
            odin("foundations-understanding-errors", "Understanding Errors"),
            odin("foundations-javascript-developer-tools", "JavaScript Developer Tools"),
            odin("foundations-clean-code", "Clean Code"),
            mdn("Web/JavaScript/Reference/Errors", "Referencia de errores de JavaScript"),
        ],
        "quiz": [
            q(
                "`ReferenceError: total is not defined`. ¿Qué es lo más probable?",
                [
                    "total vale 0",
                    "Usas una variable que no se ha declarado (o está fuera de alcance o mal escrita)",
                    "Hay un problema de red",
                    "Falta un punto y coma",
                ],
                1,
                "ReferenceError = el nombre no existe donde lo usas.",
            ),
            q(
                "`TypeError: precio.toFixed is not a function`. ¿Qué indica?",
                [
                    "toFixed no existe en JavaScript",
                    "precio no es un número (puede ser una cadena o undefined)",
                    "Falta importar toFixed",
                    "Error de sintaxis",
                ],
                1,
                "toFixed es de los números; si precio es otra cosa, no tiene ese método.",
            ),
            q(
                "¿Qué es lo primero que conviene hacer ante un enunciado nuevo?",
                [
                    "Empezar a escribir código cuanto antes",
                    "Entender entradas, salidas y un ejemplo resuelto a mano",
                    "Buscar la solución completa en Internet",
                    "Elegir un framework",
                ],
                1,
                "Si no sabes resolverlo a mano, tampoco sabrás decírselo al ordenador.",
            ),
            q(
                "La consola muestra 6 errores. ¿Por cuál empiezas?",
                ["Por el último", "Por el primero", "Por el más largo", "Da igual"],
                1,
                "Los errores siguientes suelen ser consecuencia del primero.",
            ),
        ],
    },
]

TEST = {
    "id": "fs1-test",
    "title": "Evaluación del módulo Fundamentos",
    "pass": 0.7,
    "skills": [
        "web-basics",
        "cli-git",
        "html",
        "css-layout",
        "js-basics",
        "dom-events",
        "problem-solving",
    ],
    "questions": [
        q(
            "Un usuario ve un 500 al enviar un formulario. ¿Dónde buscas primero el fallo?",
            ["En el CSS", "En el servidor", "En el DNS", "En el alt de las imágenes"],
            1,
            "Los 5xx son errores del servidor.",
        ),
        q(
            "¿Qué secuencia guarda un cambio en el historial y lo publica en GitHub?",
            ["commit, add, push", "add, commit, push", "push, add, commit", "init, push"],
            1,
            "Preparar, guardar y subir.",
        ),
        q(
            "¿Qué selector es más específico?",
            ["div p", ".menu a", "#principal", "a"],
            2,
            "Un id tiene más especificidad que clases y etiquetas.",
        ),
        q(
            "Quieres tres tarjetas en fila con el mismo ancho y 16px entre ellas. ¿Qué es más directo?",
            [
                "float: left y márgenes",
                "display: flex; gap: 16px en el contenedor y flex: 1 en las tarjetas",
                "position: absolute en cada tarjeta",
                "Una tabla",
            ],
            1,
            "Flexbox reparte el espacio y gap separa sin márgenes.",
        ),
        q(
            "`let x; console.log(x);` muestra…",
            ["0", "null", "undefined", "Un ReferenceError"],
            2,
            "Una variable declarada sin valor vale undefined.",
        ),
        q(
            "¿Qué método crea un elemento nuevo en el DOM?",
            [
                "document.querySelector",
                "document.createElement",
                "element.remove",
                "element.classList",
            ],
            1,
            "createElement lo crea; append lo inserta.",
        ),
        q(
            "¿Qué evento escuchas para validar un formulario antes de enviarlo?",
            ["click en el body", "submit en el form", "load en la ventana", "change en el botón"],
            1,
            "submit cubre el clic en el botón y la tecla Intro.",
        ),
        q(
            "Un comentario de un visitante se muestra con `innerHTML`. ¿Qué riesgo hay?",
            [
                "Ninguno",
                "Que inyecte HTML o scripts (XSS)",
                "Que la página cargue más lenta",
                "Que se pierdan las tildes",
            ],
            1,
            "Para texto de usuarios, textContent.",
        ),
        q(
            "¿Qué etiqueta es la adecuada para el título principal de la página?",
            ["<title>", "<h1>", "<header>", "<strong>"],
            1,
            "`<title>` es el nombre de la pestaña; el título visible es `<h1>`.",
        ),
        q(
            "Al descomponer un problema, ¿cuándo pruebas el código?",
            [
                "Solo al final",
                "Después de cada paso pequeño",
                "Nunca, si compila",
                "Cuando falla en producción",
            ],
            1,
            "Probar a menudo hace que los errores sean pequeños y fáciles de localizar.",
        ),
    ],
}


def req(rid: str, text: str) -> dict:
    return {"id": rid, "text": text}


def crit(cid: str, title: str, good: str) -> dict:
    """Criterio de la rúbrica: `good` describe el nivel «Conseguido»."""
    return {"id": cid, "title": title, "good": good}


GIT = crit(
    "git",
    "Historial de Git",
    "Varios commits pequeños con mensajes que dicen qué cambia, no un único commit al final.",
)
CODE = crit(
    "codigo",
    "Código legible",
    "Nombres claros, sangría coherente y nada de código comentado o sin usar.",
)

# Proyectos: enunciado, requisitos y rúbrica propios de PLD. Se enlaza el proyecto equivalente de
# The Odin Project como referencia (CC BY-NC-SA 4.0), sin copiar su enunciado.
PROJECTS = [
    {
        "id": "fs1-p-recetas",
        "title": "Página de recetas",
        "after": "fs1-html",
        "skills": ["html", "cli-git"],
        "demo": True,
        "summary": "Una web pequeña de recetas hecha solo con HTML: una página principal con la lista de recetas y una página por receta, enlazadas entre sí. Sin CSS todavía: el objetivo es la estructura.",
        "requirements": [
            req(
                "repo",
                "El proyecto está en un repositorio de GitHub creado por ti, con un README que explica qué es.",
            ),
            req(
                "index",
                "Hay un `index.html` con un título y una lista de enlaces a al menos tres recetas.",
            ),
            req(
                "pages",
                "Cada receta tiene su propia página en una carpeta `recetas/`, con un enlace para volver al inicio.",
            ),
            req(
                "content",
                "Cada receta tiene una imagen con texto alternativo, una descripción, una lista desordenada de ingredientes y una lista ordenada de pasos.",
            ),
            req("valid", "El HTML pasa el validador de W3C sin errores."),
            req(
                "pages-live",
                "La web está publicada (por ejemplo con GitHub Pages) y los enlaces funcionan allí.",
            ),
        ],
        "rubric": [
            crit(
                "semantica",
                "HTML semántico",
                "Usa títulos en orden (h1, h2…), listas y párrafos según lo que es cada contenido, no por cómo se ve.",
            ),
            crit(
                "enlaces",
                "Navegación",
                "Todos los enlaces son relativos y funcionan tanto en local como publicados.",
            ),
            crit(
                "a11y",
                "Accesibilidad básica",
                "Cada imagen tiene un texto alternativo que describe la foto; el idioma de la página está declarado.",
            ),
            GIT,
        ],
        "resources": [odin("foundations-recipes", "Project: Recipes (referencia en inglés)")],
    },
    {
        "id": "fs1-p-landing",
        "title": "Landing page",
        "after": "fs1-flexbox",
        "skills": ["css-layout", "html"],
        "demo": True,
        "summary": "Una página de presentación de un producto o servicio inventado, maquetada con Flexbox: cabecera, sección principal con llamada a la acción, una fila de tarjetas, una cita y un pie.",
        "requirements": [
            req(
                "sections",
                "Tiene cabecera con logo y menú, sección principal, fila de al menos cuatro tarjetas, una cita destacada, una llamada a la acción y pie.",
            ),
            req(
                "flex",
                "Todo el reparto en filas y columnas está hecho con Flexbox, sin `float` ni posiciones absolutas para maquetar.",
            ),
            req("css-file", "Los estilos están en un archivo CSS aparte, no en atributos `style`."),
            req("width", "El contenido no se sale de la pantalla en un ancho de 360 px."),
            req("pages-live", "La página está publicada y el enlace a la demo funciona."),
        ],
        "rubric": [
            crit(
                "layout",
                "Maquetación con Flexbox",
                "Usa `justify-content`, `align-items` y `gap` con intención; no hay márgenes mágicos para cuadrar cosas.",
            ),
            crit(
                "cascada",
                "CSS ordenado",
                "Selectores de clase sencillos, sin `!important` y sin repetir las mismas reglas en varios sitios.",
            ),
            crit(
                "contraste",
                "Legibilidad",
                "El texto se lee bien sobre su fondo y los tamaños de letra siguen una jerarquía clara.",
            ),
            GIT,
        ],
        "resources": [
            odin("foundations-landing-page", "Project: Landing Page (referencia en inglés)")
        ],
    },
    {
        "id": "fs1-p-ppt",
        "title": "Piedra, papel o tijera",
        "after": "fs1-js-basics",
        "skills": ["js-basics", "problem-solving"],
        "demo": False,
        "summary": "El juego de piedra, papel o tijera contra el ordenador, primero en la consola del navegador. Te obliga a partir un problema en funciones pequeñas antes de pensar en la interfaz.",
        "requirements": [
            req("computer", "Una función devuelve al azar la jugada del ordenador."),
            req(
                "human", "Una función pide la jugada a la persona y acepta mayúsculas o minúsculas."
            ),
            req(
                "round",
                "Una función juega una ronda y devuelve quién gana, también en caso de empate.",
            ),
            req(
                "game",
                "Una partida son cinco rondas, lleva el marcador y anuncia el ganador al final.",
            ),
            req(
                "plan",
                "Antes de programar escribiste el plan en pseudocódigo (en el README o en comentarios).",
            ),
        ],
        "rubric": [
            crit(
                "funciones",
                "Funciones con una sola tarea",
                "Cada función hace una cosa, recibe lo que necesita por parámetros y devuelve un resultado.",
            ),
            crit(
                "casos",
                "Casos límite",
                "Contempla el empate y una entrada que no es piedra, papel ni tijera.",
            ),
            CODE,
            GIT,
        ],
        "resources": [
            odin(
                "foundations-rock-paper-scissors",
                "Project: Rock Paper Scissors (referencia en inglés)",
            )
        ],
    },
    {
        "id": "fs1-p-pizarra",
        "title": "Pizarra de dibujo en cuadrícula",
        "after": "fs1-events",
        "skills": ["dom-events", "css-layout"],
        "demo": True,
        "summary": "Una cuadrícula de casillas creada con JavaScript que se colorea al pasar el ratón por encima, con un botón para elegir el tamaño y empezar de nuevo.",
        "requirements": [
            req(
                "grid",
                "La cuadrícula de 16 × 16 casillas se crea con JavaScript, no está escrita a mano en el HTML.",
            ),
            req("hover", "Al pasar el puntero por una casilla, cambia de color."),
            req(
                "size",
                "Un botón pide un tamaño nuevo (como mucho 100 por lado) y rehace la cuadrícula ocupando el mismo espacio.",
            ),
            req("reset", "Se puede borrar el dibujo sin recargar la página."),
            req("pages-live", "La pizarra está publicada y el enlace a la demo funciona."),
        ],
        "rubric": [
            crit(
                "dom",
                "Uso del DOM",
                "Crea los elementos con `createElement` y los añade de una vez; al cambiar de tamaño quita las casillas viejas.",
            ),
            crit(
                "eventos",
                "Eventos",
                "Los escuchadores están en el sitio adecuado (o se usa delegación) y no se duplican al rehacer la cuadrícula.",
            ),
            crit(
                "entrada",
                "Validación de la entrada",
                "Un tamaño vacío, no numérico o mayor que 100 no rompe la página.",
            ),
            GIT,
        ],
        "resources": [
            odin("foundations-etch-a-sketch", "Project: Etch-a-Sketch (referencia en inglés)")
        ],
    },
    {
        "id": "fs1-p-calculadora",
        "title": "Calculadora",
        "after": "fs1-problemas",
        "skills": ["problem-solving", "dom-events", "js-basics"],
        "demo": True,
        "summary": "Una calculadora con botones en pantalla que hace sumas, restas, multiplicaciones y divisiones encadenadas. Es el proyecto final del módulo: junta HTML, CSS, JavaScript y resolución de problemas.",
        "requirements": [
            req(
                "ops",
                "Funciones separadas para sumar, restar, multiplicar y dividir, y una función `operar` que elige la correcta.",
            ),
            req(
                "display",
                "Los botones de dígitos, operaciones, `=` y borrar actualizan una pantalla.",
            ),
            req(
                "chain",
                "Las operaciones se encadenan: `12 + 7 - 1 =` da 18, evaluando un par de números cada vez.",
            ),
            req("zero", "Dividir entre cero muestra un mensaje en lugar de romper la calculadora."),
            req("round", "Los resultados largos se redondean para que quepan en la pantalla."),
            req("pages-live", "La calculadora está publicada y el enlace a la demo funciona."),
        ],
        "rubric": [
            crit(
                "estado",
                "Estado de la calculadora",
                "Guarda primer número, operador y segundo número de forma clara y lo limpia al borrar.",
            ),
            crit(
                "errores",
                "Casos raros",
                "Pulsar `=` sin operación, dos operadores seguidos o un decimal repetido no producen resultados absurdos.",
            ),
            CODE,
            GIT,
        ],
        "resources": [odin("foundations-calculator", "Project: Calculator (referencia en inglés)")],
    },
]
