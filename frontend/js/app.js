/* =========================================================
   app.js — carga el contenido y coordina los módulos
   ========================================================= */

import hljs from "../vendor/highlight/core.min.js";
import python from "../vendor/highlight/python.min.js";
import { apiEnabled } from "./api.js";
import { initI18n } from "./i18n.js";
import { initAccount, openAccount, openPasswordReset, takeFlash } from "./account.js";
import { initAssistant, setAssistantLesson } from "./assistant.js";
import { celebrate } from "./celebrate.js";
import {
  checkCode,
  initConsole,
  loadExample,
  loadStarter,
  setLesson as setConsoleLesson,
  setRunListener,
} from "./console.js";
import { lessonMinutes, stars } from "./course.js";
import { notFoundHtml } from "./not-found.js";
import { decodePart } from "./route-parts.js";
import {
  BADGES,
  game,
  initGame,
  refreshGame,
  levelInfo,
  recordChallenge,
  recordExercise,
  recordRead,
  recordRun,
  streak,
  xpTotal,
  subscribe as onGame,
} from "./game.js";
import { renderHome } from "./home.js";
import { escapeHtml, renderMarkdown, safeUrl } from "./markdown.js";
import { initCourseSync } from "./course-store.js";
import { initPcapSync } from "./pcap-sync.js";
import { isLearnRoute, learnNavKey } from "./learn/routes.js";
import { LANDING_ROUTE, closeLanding, isLandingRoute, openLanding } from "./landing.js";
import { initLearnSync, loadLearningContent } from "./learn/learn-store.js";
import { initPlannerSync } from "./learn/planner-store.js";
import { initCareerSync } from "./career/career-store.js";
import { initCyberSync } from "./cybersecurity-store.js";
import { initAcademySync } from "./academy/academy-store.js";
import { initAIAcademySync } from "./ai-academy-store.js";
import { initPathsSync } from "./paths/paths-store.js";
import { lightDismiss } from "./dialogs.js";
import { watchMeters } from "./meters.js";
import { initPrefs } from "./prefs.js";
import { badgesHtml, renderProfile } from "./profile.js";
import { focusSelector, keepForms } from "./form-keep.js";
import { setQuizLesson } from "./quiz.js";
import { recordAttempt, restoreSession, setCompleted, state, subscribe } from "./store.js";
import { initDemoBanner } from "./demo/demo-banner.js";

hljs.registerLanguage("python", python);

watchMeters(); // barras de progreso sin style="…" (RT-004), antes de pintar nada

/* ---------- Zonas con carga diferida (AUD-024) ----------
   Cada zona grande se descarga la primera vez que se abre su ruta, no al cargar la web: la portada
   y las lecciones ya no esperan a los ~340 KB de PCAP, DAW, el panel o el núcleo educativo.
   `zones` guarda el módulo ya cargado para usarlo sin esperar (repintados, menú). */
// Cada loader recibe load(ruta), que descarga el módulo. El navegador recuerda un import() fallido de una
// URL, así que tras un fallo (sin conexión) se pide la misma ruta con ?reintento=N para volver a descargarla.
const ZONE_LOADERS = {
  learn: (load) => load("./learn/learn-app.js"),
  pcap: (load) => load("./pcap.js"),
  daw: (load) => load("./daw.js"),
  // Excel profesional: el motor de fórmulas solo se descarga en sus rutas
  excel: (load) => load("./excel/course.js"),
  // Mi Carrera en IA (DEC-012): el itinerario profesional, solo en sus rutas
  career: (load) => load("./career/career-app.js"),
  // Academia de programación (DEC-022): rutas como Full Stack, solo en sus rutas
  academy: (load) => load("./academy/academy-app.js"),
  // Rutas de aprendizaje (DEC-023): ordenan los cursos que ya existen, sin progreso propio
  paths: (load) => load("./paths/paths-app.js").then((module) => (module.initPaths(), module)),
  // AI Academy: catálogo, temarios y lecciones (~45 KB) solo se descargan en sus rutas
  aiacademy: (load) => load("./ai-academy.js").then((module) => (module.initAIAcademy(), module)),
  cyber: (load) =>
    load("./cybersecurity.js").then((module) => {
      module.initCyber();
      return module;
    }),
  plans: (load) =>
    load("./plans.js").then((module) => {
      module.initPlans();
      return module;
    }),
  // Panel del alumno: lo pinta dashboard.js y sus acciones las atiende private.js
  panel: (load) =>
    Promise.all([load("./dashboard.js"), load("./private.js")]).then(([dashboard, privateZone]) => {
      dashboard.initDashboard({ toast: showToast, refresh: refreshProgressViews });
      privateZone.initPrivate({ toast: showToast, refresh: refreshProgressViews });
      return dashboard;
    }),
  certificate: (load) => load("./certificate.js"),
  // Laboratorio de Python: editor con color y ejercicios con pruebas reales
  lab: (load) => load("./lab/lab.js"),
  // Centro de aprendizaje: todos los cursos con su progreso
  hub: (load) => load("./hub/hub.js"),
};
const zones = {};
const zoneLoads = {};

let zoneRetries = 0;
let keepMenuOpen = false;
function loadModule(path) {
  const url = new URL(path, import.meta.url);
  if (zoneRetries) url.searchParams.set("reintento", zoneRetries);
  return import(url.href);
}

function loadZone(name) {
  zoneLoads[name] ??= ZONE_LOADERS[name](loadModule).then(
    (module) => (zones[name] = module),
    (error) => {
      delete zoneLoads[name]; // sin conexión: se reintenta la próxima vez
      zoneRetries += 1;
      throw error;
    },
  );
  return zoneLoads[name];
}

/** Si la zona aún no está, la carga y vuelve a navegar (si la ruta no ha cambiado). true = hay que esperar. */
function awaitZone(name, moveFocus) {
  if (zones[name]) return false;
  const hash = location.hash;
  if (mobile.matches) setMenu(false); // la navegación empieza ya, aunque la zona tarde
  loadZone(name).then(
    () => {
      if (location.hash !== hash) return;
      // Si mientras cargaba se abrió el menú, se deja abierto y con el foco donde está
      keepMenuOpen = document.body.classList.contains("nav-open");
      navigate({ moveFocus: moveFocus && !keepMenuOpen });
      keepMenuOpen = false;
    },
    (error) => {
      console.error(`No se pudo cargar la zona «${name}»:`, error);
      if (location.hash === hash) showLoadError({ moveFocus });
    },
  );
  return true;
}

const DATA_URL = "data/lessons.json";
const ROUTE_PREFIX = "#/leccion/";
const RESET_ROUTE = "#/restablecer";
const HOME_ROUTE = "#/inicio"; // portada del curso PCAP
const LEARN_ROUTE = "#/aprender"; // página principal: ¿qué estudio ahora?
const PROFILE_ROUTE = "#/perfil";
const PLANS_ROUTE = "#/planes";
const PCAP_ROUTE = "#/pcap";
const CERTIFICATE_ROUTE = "#/certificado";
const PRIVATE_ROUTE = "#/cuenta"; // antigua «Mi cuenta»: ahora es la sección «Mi perfil» del panel
const PANEL_ROUTE = "#/panel"; // panel del alumno: #/panel/<sección>
const DAW_ROUTE = "#/daw";
const EXCEL_ROUTE = "#/academia/excel";
const EXCEL_ALIAS = "#/excel-academy"; // nombre alternativo: se reescribe a EXCEL_ROUTE
const CYBER_ROUTE = "#/ciberseguridad";
const CAREER_ROUTE = "#/carrera";
const LAB_ROUTE = "#/laboratorio"; // laboratorio de Python (lab/lab.js)
const HUB_ROUTE = "#/cursos"; // centro de aprendizaje (hub/hub.js)
const ACADEMY_ROUTE = "#/academia"; // Academia de programación; #/academia/excel va antes, a su zona
const PATHS_ROUTE = "#/rutas";
const mobile = window.matchMedia("(max-width: 900px)");

const content = {
  course: null, // ficha del curso (título, qué aprenderás, requisitos)
  modules: [],
  lessons: new Map(), // slug -> { ...lesson, module, index }
  order: [], // slugs en el orden de la ruta
  current: null, // lección abierta (o la siguiente recomendada, en el inicio)
  view: "learn", // "learn" | "home" | "profile" | "pcap" | "daw" | "lesson" | "notfound" …
  loaded: false, // lessons.json ya está cargado
  failed: false, // no se pudo cargar lessons.json
  statusHtml: "", // contenido de la vista «notfound» (página no encontrada o error de carga)
  statusTitle: "",
  ready: null, // promesa de la carga de lessons.json (la portada la espera para contar lecciones)
};

const $ = (selector) => document.querySelector(selector);
const currentLesson = () => content.lessons.get(content.current);
const lessonAt = (index) => content.lessons.get(content.order[index]);

/* ---------- Avisos ---------- */

// Cola de avisos: si llegan varios a la vez (XP + logro + nivel), se muestran uno tras otro
const toastQueue = [];
let toastBusy = false;
function showToast(message) {
  toastQueue.push(message);
  if (!toastBusy) nextToast();
}
function nextToast() {
  const toast = $("#toast");
  const message = toastQueue.shift();
  if (!message) {
    toastBusy = false;
    return;
  }
  toastBusy = true;
  toast.textContent = message;
  toast.classList.add("toast--visible");
  setTimeout(() => {
    toast.classList.remove("toast--visible");
    setTimeout(nextToast, 250);
  }, 2600);
}

/* ---------- Barra lateral ---------- */

function renderSidebar() {
  $("#modules").innerHTML = content.modules
    .map(
      (module) => `
      <details class="module" data-module="${escapeHtml(module.slug)}">
        <summary class="module__summary">
          <span class="module__name">${escapeHtml(module.title)}</span>
          <span class="module__count"></span>
        </summary>
        <ol class="lessons">
          ${module.lessons
            .map(
              (lesson) => `
            <li><a class="lesson" href="${ROUTE_PREFIX}${escapeHtml(lesson.slug)}" data-slug="${escapeHtml(lesson.slug)}">
              <span class="lesson__icon" aria-hidden="true"></span>
              <span class="lesson__name">${escapeHtml(lesson.title)}</span>
              <span class="lesson__badge" aria-hidden="true">En curso</span>
              <span class="lesson__state visually-hidden"></span>
            </a></li>`,
            )
            .join("")}
        </ol>
      </details>`,
    )
    .join("");
}

const STATE_TEXT = {
  completed: "(Completado)",
  locked: "(Recomendado: completa antes la lección anterior)",
  active: "",
  available: "",
};

// Actualiza estados sin regenerar el HTML (respeta los módulos que el usuario abrió).
function updateSidebar() {
  for (const link of document.querySelectorAll(".lesson[data-slug]")) {
    const lesson = content.lessons.get(link.dataset.slug);
    const previous = lessonAt(lesson.index - 1);
    let status = "available";
    if (lesson.slug === content.current && content.view === "lesson") status = "active";
    else if (state.completed.has(lesson.slug)) status = "completed";
    // Bloqueo orientativo: se puede abrir igualmente, pero se recomienda seguir el orden
    else if (previous && !state.completed.has(previous.slug)) status = "locked";

    link.dataset.status = status;
    link.querySelector(".lesson__state").textContent = STATE_TEXT[status];
    if (status === "active") link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }

  for (const module of content.modules) {
    const details = document.querySelector(`.module[data-module="${module.slug}"]`);
    const done = module.lessons.filter((l) => state.completed.has(l.slug)).length;
    details.querySelector(".module__count").textContent = `${done}/${module.lessons.length}`;
    if (module.lessons.some((l) => l.slug === content.current)) details.open = true;
  }
  updateProgressRing();
}

function updateProgressRing() {
  const module = currentLesson()?.module;
  if (!module) return;
  const done = module.lessons.filter((l) => state.completed.has(l.slug)).length;
  const percent = Math.round((done / module.lessons.length) * 100);
  const ring = $("#progress");
  ring.style.setProperty("--progress", percent);
  ring.setAttribute("aria-valuenow", percent);
  ring.setAttribute("aria-label", `Progreso del módulo ${module.title}`);
  $("#progress-value").textContent = `${percent}%`;
  $("#progress-module").textContent = `${module.title} · ${done}/${module.lessons.length}`;
}

/* ---------- Contenido de la lección ---------- */

function renderSources(sources = []) {
  if (!sources.length) return "";
  const items = sources
    .map(
      (s) =>
        `<li><a href="${safeUrl(s.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(s.title)}</a></li>`,
    )
    .join("");
  return `
    <section class="sources" aria-labelledby="sources-title">
      <h2 class="sources__title" id="sources-title">Fuentes y ampliación</h2>
      <ul>${items}</ul>
      <p class="sources__note">Explicación propia basada en estas fuentes. Consúltalas para profundizar.</p>
    </section>`;
}

function renderLesson(lesson) {
  const prev = lessonAt(lesson.index - 1);
  const next = lessonAt(lesson.index + 1);

  document.title = `${lesson.title} · Python Learning Dashboard`;
  const moduleNumber = content.modules.indexOf(lesson.module) + 1;
  const star = stars(lesson.challenge.stars);
  $("#lesson-crumb").textContent = `Módulo ${moduleNumber} · ${lesson.module.title} — Lección ${lesson.index + 1} de ${content.order.length}`;
  $("#lesson-title").textContent = lesson.title;
  $("#lesson-meta").innerHTML = `
    <span>≈ ${lessonMinutes(lesson)} min</span>
    <span>Ejercicio con corrección automática</span>
    <span>Quiz de ${lesson.quiz.length} preguntas</span>
    <span>Reto <span aria-hidden="true">${star.visual}</span><span class="visually-hidden">de ${star.label}</span></span>`;

  $("#panel-theory").innerHTML = `
    <div class="prose">${renderMarkdown(lesson.theory)}</div>

    <figure class="code-block">
      <figcaption class="code-block__bar">
        <span class="code-block__file">${lesson.slug}.py</span>
        <span class="code-block__actions">
          <button class="btn btn--ghost" type="button" data-action="copy">Copiar al portapapeles</button>
          <button class="btn btn--ghost" type="button" data-action="to-console">Probar en la consola</button>
          <button class="btn btn--primary" type="button" data-action="pycharm">Abrir en PyCharm</button>
        </span>
      </figcaption>
      <pre tabindex="0" aria-label="Código de ejemplo"><code class="language-python">${escapeHtml(lesson.example_code)}</code></pre>
    </figure>

    <div class="hint" id="pycharm-hint" hidden>
      <p class="hint__title">Código copiado. Para abrirlo en PyCharm:</p>
      <ol>
        <li>Clic derecho en la carpeta de la lección → <strong>New → Python File</strong> → <code>${lesson.slug}</code>.</li>
        <li>Pega con <kbd>Ctrl</kbd>+<kbd>V</kbd>.</li>
        <li>Ejecuta con <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>F10</kbd>.</li>
      </ol>
      <p>¿Prefieres el archivo? <a href="#" data-action="download">Descargar ${lesson.slug}.py</a></p>
    </div>

    ${renderSources(lesson.sources)}`;

  $("#panel-practice").innerHTML = `
    <div class="prose exercise">${renderMarkdown(lesson.exercise)}</div>
    <p class="practice-note">Escribe tu solución en la <a href="#console-title">Consola Interactiva</a> y pulsa «Comprobar solución».</p>
    <div class="practice-actions">
      <button class="btn btn--ghost" type="button" data-action="load-starter">Cargar plantilla en la consola</button>
      <button class="btn btn--primary" type="button" id="check-button" data-action="check">Comprobar solución</button>
      <button class="btn" type="button" id="complete-button" data-action="toggle-complete"></button>
    </div>
    <div class="check" id="check-result" role="status" tabindex="-1" hidden></div>

    ${renderChallenge(lesson.challenge)}

    <nav class="lesson-nav" aria-label="Lecciones adyacentes">
      ${prev ? `<a class="btn btn--ghost" href="${ROUTE_PREFIX}${prev.slug}">← ${escapeHtml(prev.title)}</a>` : "<span></span>"}
      ${next ? `<a class="btn btn--ghost" href="${ROUTE_PREFIX}${next.slug}">${escapeHtml(next.title)} →</a>` : ""}
    </nav>`;

  updateCompleteButton();
  hljs.highlightElement($("#panel-theory pre code"));
}

function renderChallenge(challenge) {
  if (!challenge) return "";
  const stars = "★".repeat(challenge.stars) + "☆".repeat(3 - challenge.stars);
  return `
    <section class="challenge" aria-labelledby="challenge-title">
      <header class="challenge__head">
        <h2 id="challenge-title">Reto extra: ${escapeHtml(challenge.title)}</h2>
        <span class="challenge__stars" role="img" aria-label="Dificultad ${challenge.stars} de 3">${stars}</span>
        <span class="challenge__done" id="challenge-done" hidden>Superado</span>
      </header>
      <div class="prose">${renderMarkdown(challenge.exercise)}</div>
      <details class="challenge__hint"><summary>Ver pista</summary>${renderMarkdown(challenge.hint)}</details>
      <div class="practice-actions">
        <button class="btn btn--ghost" type="button" data-action="load-challenge">Cargar reto en la consola</button>
        <button class="btn btn--primary" type="button" id="challenge-button" data-action="check-challenge">Comprobar reto</button>
      </div>
      <div class="check" id="challenge-result" role="status" tabindex="-1" hidden></div>
    </section>`;
}

function updateChallengeDone() {
  const done = $("#challenge-done");
  if (done) done.hidden = !game.challenges.includes(content.current);
}

function updateCompleteButton() {
  const button = $("#complete-button");
  if (!button) return;
  const done = state.completed.has(content.current);
  button.textContent = done ? "Marcar como pendiente" : "Marcar como completada";
  button.className = `btn ${done ? "btn--ghost" : "btn--success"}`;
}

/* ---------- Pestañas (patrón ARIA tabs) ---------- */

let activeTab = "theory";

function selectTab(tab, { focus = false } = {}) {
  for (const t of document.querySelectorAll('[role="tab"]')) {
    const selected = t === tab;
    t.setAttribute("aria-selected", String(selected));
    t.tabIndex = selected ? 0 : -1;
    document.getElementById(t.getAttribute("aria-controls")).hidden = !selected;
  }
  activeTab = tab.id.replace("tab-", "");
  // Ir a practicar o al quiz cuenta como haber visto la teoría
  if (activeTab !== "theory" && content.current) recordRead(content.current);
  if (focus) tab.focus();
  renderGuide();
}

function openTab(name) {
  selectTab($(`#tab-${name}`));
  document.getElementById(`panel-${name}`).focus({ preventScroll: true });
  $("#lesson-title").scrollIntoView({ block: "start", behavior: "smooth" });
}

/* ---------- Guía de la lección: Aprende → Practica → Comprueba ---------- */

function lessonSteps(slug) {
  const practiced = state.completed.has(slug);
  return [
    { key: "learn", label: "Aprende", done: practiced || game.read.includes(slug) },
    { key: "practice", label: "Practica", done: practiced },
    { key: "quiz", label: "Comprueba", done: game.quiz[slug] !== undefined },
  ];
}

function nextAction() {
  const slug = content.current;
  const pending = lessonSteps(slug).find((step) => !step.done)?.key ?? "done";
  const next = lessonAt(currentLesson().index + 1);
  switch (pending) {
    case "learn":
      return { label: "Ya lo he leído: a practicar →", run: () => openTab("practice") };
    case "practice":
      return activeTab === "practice"
        ? {
            label: "Cargar la plantilla y empezar →",
            run: () => {
              loadStarter();
              $("#console-editor").scrollIntoView({ block: "center", behavior: "smooth" });
            },
          }
        : { label: "Ir al ejercicio →", run: () => openTab("practice") };
    case "quiz":
      return { label: "Hacer el mini-quiz →", run: () => openTab("quiz") };
    default:
      return next
        ? { label: `Siguiente lección: ${next.title} →`, run: () => goTo(next.slug) }
        : { label: "¡Curso completado! Ver mis logros", run: () => $("#badges-button").click() };
  }
}

function renderGuide() {
  if (!content.current || content.view !== "lesson") return;
  const steps = lessonSteps(content.current);
  const current = steps.findIndex((step) => !step.done);
  $("#guide-steps").innerHTML = steps
    .map((step, i) => {
      const status = step.done ? "done" : i === current ? "current" : "todo";
      const note = step.done ? " (hecho)" : i === current ? " (paso actual)" : "";
      return `<li class="step" data-state="${status}"${i === current ? ' aria-current="step"' : ""}>
        <span class="step__dot" aria-hidden="true">${step.done ? "✓" : i + 1}</span>${step.label}<span class="visually-hidden">${note}</span>
      </li>`;
    })
    .join("");
  $("#next-step").textContent = nextAction().label;
}

/* ---------- Inicio ---------- */

function refreshProgressViews() {
  renderGuide();
  const view = VIEWS[content.view];
  if (!view?.render) return;
  const container = $(view.element);
  // Al llegar el progreso de la cuenta se repinta en segundo plano: el foco no se puede perder
  // y lo que el alumno está escribiendo en un formulario tampoco (form-keep.js)
  const focused = focusSelector(container);
  keepForms(container, () => {
    container.innerHTML = view.render();
  });
  if (focused) container.querySelector(focused)?.focus();
}

const VIEWS = {
  // Núcleo educativo: Aprender, Teoría, Practicar, Progreso y sesiones (se pinta solo: openLearn)
  learn: { element: "#learn-view", title: "Aprender · Python Learning Dashboard", focus: null, render: null },
  home: { element: "#home-view", title: "Curso PCAP · Python Learning Dashboard", focus: "#home-title", render: () => renderHome(content, defaultSlug()) },
  profile: { element: "#profile-view", title: "Mi aprendizaje · Python Learning Dashboard", focus: "#profile-title", render: () => renderProfile(content) },
  plans: { element: "#plans-view", title: "Planes y cuenta · Python Learning Dashboard", focus: "#plans-title", render: () => zones.plans.renderPlans() },
  // Panel del alumno. Reúne lo que antes era «Mi cuenta»
  private: { element: "#private-view", title: () => zones.panel.dashboardTitle(), focus: "#private-title", render: () => zones.panel.renderDashboard(content, apiEnabled) },
  certificate: {
    element: "#certificate-view",
    title: "Certificado · Python Learning Dashboard",
    focus: "#certificate-title",
    // #/certificado (PCAP) o #/certificado/<curso> (cursos de DAW)
    render: () =>
      location.hash.startsWith(`${CERTIFICATE_ROUTE}/`)
        ? zones.certificate.renderCourseCertificate(location.hash.slice(CERTIFICATE_ROUTE.length + 1))
        : zones.certificate.renderCertificate(content),
  },
  // La zona PCAP se pinta sola (openPcap): tiene simulacros en curso que no se deben repintar
  pcap: { element: "#pcap-view", title: "Examen PCAP · Python Learning Dashboard", focus: null, render: null },
  // Los cursos de DAW también se pintan solos (openDaw): cargan su banco y tienen tandas en curso
  daw: { element: "#daw-view", title: "Cursos de DAW · Python Learning Dashboard", focus: null, render: null },
  cyber: { element: "#cyber-view", title: "Curso de Ciberseguridad · Python Learning Dashboard", focus: null, render: null },
  // Excel profesional se pinta solo (openExcel): tiene ejercicios a medio escribir que no se deben repintar
  excel: { element: "#excel-view", title: "Excel profesional · Python Learning Dashboard", focus: null, render: null },
  career: { element: "#career-view", title: "Mi Carrera en IA · Python Learning Dashboard", focus: null, render: null },
  // El laboratorio se pinta solo (openLab): tiene código a medio escribir que no se debe repintar
  lab: { element: "#lab-view", title: "Laboratorio de Python · Python Learning Dashboard", focus: null, render: null },
  // El centro de aprendizaje se pinta solo (openHub): conserva el estado de sus vistas
  hub: { element: "#hub-view", title: "Cursos · Python Learning Dashboard", focus: null, render: null },
  // La academia se pinta sola (openAcademy): tiene notas y quizzes a medio responder
  academy: { element: "#academy-view", title: "Academia de programación · Python Learning Dashboard", focus: null, render: null },
  // Las rutas se pintan solas (openPaths): esperan a los datos de cada curso
  paths: { element: "#paths-view", title: "Rutas de aprendizaje · Python Learning Dashboard", focus: null, render: null },
  aiacademy: { element: "#ai-academy-view", title: () => zones.aiacademy.aiAcademyTitle(location.hash), focus: "#ai-academy-title", render: () => renderAIacademy(location.hash) },
  // Página no encontrada (NAV-01) o contenido que no se pudo cargar
  notfound: { element: "#notfound-view", title: () => content.statusTitle, focus: "#notfound-title", render: () => content.statusHtml },
};

/** HTML de AI Academy para la ruta (la zona ya está cargada cuando se llama). */
const renderAIacademy = (hash) => zones.aiacademy.renderAIAcademy(hash);

/** Muestra una vista de página completa (portada o perfil) en lugar de la lección. */
function showPage(name, { moveFocus = true } = {}) {
  const view = VIEWS[name];
  // Si se vuelve a pintar la misma vista (p. ej. cuando termina de cargar el temario), el foco se queda donde estaba
  const focused = content.view === name && !moveFocus ? focusSelector($(view.element)) : null;
  content.view = name;
  content.current = defaultSlug();
  $("#lesson-view").hidden = true;
  for (const [key, other] of Object.entries(VIEWS)) $(other.element).hidden = key !== name;
  if (view.render) $(view.element).innerHTML = view.render();
  if (focused) $(view.element).querySelector(focused)?.focus();
  document.title = typeof view.title === "function" ? view.title() : view.title;
  updateSidebar();
  updateSiteNav();
  if (mobile.matches && !keepMenuOpen) setMenu(false);
  if (moveFocus && view.focus) $(view.focus).focus();
  window.scrollTo({ top: 0 });
}

/** «Mi cuenta» solo aparece en el menú con la sesión iniciada (o en la demo, con Alex). */
function updatePrivateNav() {
  $("#private-nav").hidden = !state.user && !state.demo;
}

/** Entrada del menú que corresponde a la vista actual. */
const NAV_OF_VIEW = {
  paths: "rutas",
  aiacademy: "ai-academy",
  academy: "academia",
  plans: "planes",
  cyber: "cyber",
  home: "pcap-curso",
  lesson: "pcap-curso",
  certificate: "pcap-curso",
  pcap: "pcap",
  daw: "daw",
  excel: "excel",
  career: "carrera",
  profile: "progreso",
  private: "panel",
  lab: "practicar",
  hub: "cursos"
};

function updateSiteNav() {
  const key = content.view === "learn" ? learnNavKey(location.hash) : NAV_OF_VIEW[content.view];
  for (const link of document.querySelectorAll(".site-nav a")) {
    if (link.dataset.nav === key) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
  // En el móvil, la barra superior dice en qué sección estás
  const active = document.querySelector(".site-nav a[aria-current] .site-nav__text")?.firstChild?.textContent?.trim();
  const activeAny = document.querySelector(".site-nav a[aria-current]")?.textContent?.trim();
  $(".topbar__brand").textContent = active || activeAny || "Python Learning";
  // La barra lateral del curso PCAP (lecciones, XP) solo se muestra en esa zona
  document.body.dataset.zone = ["home", "lesson", "certificate", "pcap"].includes(content.view) ? "pcap" : "core";
}

function initTabs() {
  const tabs = [...document.querySelectorAll('[role="tab"]')];
  for (const tab of tabs) {
    tab.addEventListener("click", () => selectTab(tab));
    tab.addEventListener("keydown", (event) => {
      const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
      if (!step) return;
      const nextIndex = (tabs.indexOf(tab) + step + tabs.length) % tabs.length;
      selectTab(tabs[nextIndex], { focus: true });
    });
  }
}

/* ---------- Acciones ---------- */

async function copyExample() {
  try {
    await navigator.clipboard.writeText(currentLesson().example_code);
    return true;
  } catch {
    showToast("No se pudo copiar automáticamente: selecciona el código y pulsa Ctrl+C");
    return false;
  }
}

function downloadExample() {
  const lesson = currentLesson();
  const blob = new Blob([`${lesson.example_code}\n`], { type: "text/x-python" });
  const url = URL.createObjectURL(blob);
  Object.assign(document.createElement("a"), { href: url, download: `${lesson.slug}.py` }).click();
  URL.revokeObjectURL(url);
}

async function onCheckResult(result, code) {
  const slug = content.current;
  const beforeXp = xpTotal();
  recordExercise(slug, result.passed);
  await recordAttempt(slug, code, result.passed);
  if (result.passed) {
    const gained = xpTotal() - beforeXp;
    const box = $("#check-result");
    box.insertAdjacentHTML(
      "beforeend",
      '<div class="check__next"><strong>Ejercicio completado</strong><span>Todos los tests han pasado' +
        (gained > 0 ? `: +${gained} XP.` : ".") +
        '</span><button class="btn btn--primary" type="button" data-action="open-quiz">Continuar al quiz →</button></div>',
    );
    showToast("¡Ejercicio superado! Lección completada.");
    celebrate();
  }
}

function onChallengeResult(result) {
  if (!result.passed) return;
  recordChallenge(content.current, currentLesson().challenge.stars);
  showToast("¡Reto superado!");
  celebrate();
}

function initActions() {
  $("#main").addEventListener("click", async (event) => {
    const target = event.target.closest("[data-action]");
    if (!target) return;
    const slug = content.current;

    switch (target.dataset.action) {
      case "copy":
        if (await copyExample()) showToast("Código copiado al portapapeles");
        break;
      case "pycharm":
        // Una web no puede abrir PyCharm con código nuevo: copiamos y guiamos al usuario.
        await copyExample();
        $("#pycharm-hint").hidden = false;
        break;
      case "download":
        event.preventDefault();
        downloadExample();
        break;
      case "to-console":
        loadExample();
        $("#console-editor").focus();
        break;
      case "load-starter":
        loadStarter();
        break;
      case "open-quiz":
        openTab("quiz");
        break;
      case "check":
        checkCode({
          checks: currentLesson().checks,
          button: $("#check-button"),
          box: $("#check-result"),
          onResult: onCheckResult,
        });
        break;
      case "load-challenge":
        loadStarter("challenge");
        break;
      case "check-challenge":
        checkCode({
          checks: currentLesson().challenge.checks,
          button: $("#challenge-button"),
          box: $("#challenge-result"),
          onResult: onChallengeResult,
        });
        break;
      case "print-certificate":
        window.print();
        break;
      case "toggle-complete": {
        const done = !state.completed.has(slug);
        await setCompleted(slug, done);
        showToast(done ? "¡Lección completada!" : "Lección marcada como pendiente");
        break;
      }
    }
  });
}

/* ---------- Menú lateral en móvil ---------- */

function setMenu(open) {
  document.body.classList.toggle("nav-open", open);
  $("#menu-toggle").setAttribute("aria-expanded", String(open));
  // En móvil, con el menú cerrado, sus enlaces no deben recibir el foco
  $("#sidebar").inert = mobile.matches && !open;
  if (open) $("#sidebar .lesson[aria-current]")?.focus();
}

function initMobileMenu() {
  $("#menu-toggle").addEventListener("click", () => setMenu(!document.body.classList.contains("nav-open")));
  $("#sidebar-backdrop").addEventListener("click", () => setMenu(false));
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && document.body.classList.contains("nav-open")) {
      setMenu(false);
      $("#menu-toggle").focus();
    }
  });
  mobile.addEventListener("change", () => setMenu(false));
  setMenu(false);
}

/* ---------- Navegación por hash ---------- */

function defaultSlug() {
  return content.order.find((slug) => !state.completed.has(slug)) ?? content.order[0];
}

function goTo(slug) {
  location.hash = `${ROUTE_PREFIX}${slug}`;
}

/** Rutas que necesitan lessons.json (curso PCAP, perfil, panel, certificado y lecciones). */
const needsLessons = (hash) =>
  [HOME_ROUTE, PROFILE_ROUTE, PRIVATE_ROUTE, PANEL_ROUTE, CERTIFICATE_ROUTE, PCAP_ROUTE].some(
    (route) => hash === route || hash.startsWith(`${route}/`),
  ) || hash.startsWith(ROUTE_PREFIX);

/** Muestra «Página no encontrada» sin cambiar la dirección (así se ve qué estaba mal escrito). */
function showNotFound(options = {}, { moveFocus = true } = {}) {
  content.statusTitle = "Página no encontrada · Python Learning Dashboard";
  content.statusHtml = notFoundHtml({ titleId: "notfound-title", route: location.hash, ...options });
  showPage("notfound", { moveFocus });
}

function navigate({ moveFocus = true } = {}) {
  if (location.hash.startsWith(RESET_ROUTE)) {
    const token = new URLSearchParams(location.hash.split("?")[1] ?? "").get("token");
    history.replaceState(null, "", LEARN_ROUTE);
    openPasswordReset(token);
  }

  // La raíz enseña siempre la portada; «Empezar a aprender» lleva a «¿Qué estudio ahora?»
  if (["", "#", "#/"].includes(location.hash)) history.replaceState(null, "", LANDING_ROUTE);

  if (isLandingRoute(location.hash)) {
    content.view = "landing";
    if (mobile.matches) setMenu(false);
    openLanding(location.hash, { content, moveFocus });
    return;
  }
  closeLanding();

  if (location.hash === PLANS_ROUTE) {
    if (awaitZone("plans", moveFocus)) return;
    showPage("plans", { moveFocus });
    zones.plans.openPlans();
    return;
  }
  if (isLearnRoute(location.hash)) {
    // El contenido (learning.json) se pide ya, a la vez que el módulo de la zona, no después (MWG-03)
    if (!zones.learn) loadLearningContent().catch(() => {});
    if (awaitZone("learn", moveFocus)) return;
    showPage("learn", { moveFocus: false });
    zones.learn.openLearn(location.hash, { moveFocus });
    return;
  }
  if (location.hash === CYBER_ROUTE || location.hash.startsWith(`${CYBER_ROUTE}/`)) {
    if (awaitZone("cyber", moveFocus)) return;
    showPage("cyber", { moveFocus: false });
    zones.cyber.openCyber(location.hash, { moveFocus });
    return;
  }
  if (location.hash === EXCEL_ALIAS || location.hash.startsWith(`${EXCEL_ALIAS}/`)) {
    history.replaceState(null, "", `${EXCEL_ROUTE}${location.hash.slice(EXCEL_ALIAS.length)}`);
  }
  if (location.hash === EXCEL_ROUTE || location.hash.startsWith(`${EXCEL_ROUTE}/`)) {
    if (awaitZone("excel", moveFocus)) return;
    showPage("excel", { moveFocus: false });
    zones.excel.openExcel(location.hash, { moveFocus });
    return;
  }
  if (location.hash === HUB_ROUTE) {
    if (awaitZone("hub", moveFocus)) return;
    showPage("hub", { moveFocus: false });
    zones.hub.openHub({ moveFocus });
    return;
  }
  if (location.hash === LAB_ROUTE || location.hash.startsWith(`${LAB_ROUTE}/`)) {
    if (awaitZone("lab", moveFocus)) return;
    showPage("lab", { moveFocus: false });
    zones.lab.openLab(location.hash, { moveFocus });
    return;
  }
  if (location.hash === ACADEMY_ROUTE || location.hash.startsWith(`${ACADEMY_ROUTE}/`)) {
    if (awaitZone("academy", moveFocus)) return;
    showPage("academy", { moveFocus: false });
    zones.academy.openAcademy(location.hash, { moveFocus });
    return;
  }
  if (location.hash === PATHS_ROUTE || location.hash.startsWith(`${PATHS_ROUTE}/`)) {
    if (awaitZone("paths", moveFocus)) return;
    showPage("paths", { moveFocus: false });
    zones.paths.openPaths({ moveFocus });
    return;
  }
  if (location.hash === "#/ai-academy" || location.hash.startsWith("#/ai-academy/")) {
    if (awaitZone("aiacademy", moveFocus)) return;
    showPage("aiacademy", { moveFocus: false });
    return;
  }
  if (location.hash === CAREER_ROUTE || location.hash.startsWith(`${CAREER_ROUTE}/`)) {
    if (awaitZone("career", moveFocus)) return;
    showPage("career", { moveFocus: false });
    zones.career.openCareer(location.hash, { moveFocus });
    return;
  }
  if (location.hash === DAW_ROUTE || location.hash.startsWith(`${DAW_ROUTE}/`)) {
    if (awaitZone("daw", moveFocus)) return;
    showPage("daw", { moveFocus: false });
    zones.daw.openDaw(location.hash, { moveFocus });
    return;
  }
  if (!needsLessons(location.hash)) {
    showNotFound({}, { moveFocus });
    return;
  }
  // El resto necesita lessons.json: si aún no ha llegado, se vuelve a navegar al cargarlo (init)
  if (!content.loaded) {
    if (content.failed) showLoadError({ moveFocus });
    return;
  }

  if (location.hash === PROFILE_ROUTE) {
    showPage("profile", { moveFocus });
    return;
  }
  if (location.hash === PRIVATE_ROUTE) history.replaceState(null, "", `${PANEL_ROUTE}/perfil`);
  if (location.hash === PANEL_ROUTE || location.hash.startsWith(`${PANEL_ROUTE}/`)) {
    if (!zones.panel) loadLearningContent().catch(() => {}); // el panel también lo usa (MWG-03)
    if (awaitZone("panel", moveFocus)) return;
    showPage("private", { moveFocus });
    return;
  }
  if (location.hash === CERTIFICATE_ROUTE || location.hash.startsWith(`${CERTIFICATE_ROUTE}/`)) {
    if (awaitZone("certificate", moveFocus)) return;
    showPage("certificate", { moveFocus });
    return;
  }
  if (location.hash === PCAP_ROUTE || location.hash.startsWith(`${PCAP_ROUTE}/`)) {
    if (awaitZone("pcap", moveFocus)) return;
    showPage("pcap", { moveFocus: false });
    zones.pcap.openPcap(location.hash, content.modules, { moveFocus });
    return;
  }
  if (location.hash === HOME_ROUTE) {
    showPage("home", { moveFocus });
    return;
  }

  // #/leccion/ sin nombre abre la lección por la que vas; un nombre que no existe, «no encontrada»
  const requested = decodePart(location.hash.slice(ROUTE_PREFIX.length));
  if (requested && !content.lessons.has(requested)) {
    showNotFound({ what: "esta lección", back: { href: HOME_ROUTE, label: "Ver las lecciones del curso" } }, { moveFocus });
    return;
  }
  const slug = requested || defaultSlug();
  if (location.hash !== `${ROUTE_PREFIX}${slug}`) history.replaceState(null, "", `${ROUTE_PREFIX}${slug}`);

  content.view = "lesson";
  for (const view of Object.values(VIEWS)) $(view.element).hidden = true;
  $("#lesson-view").hidden = false;
  updateSiteNav();
  content.current = slug;
  const lesson = currentLesson();
  renderLesson(lesson);
  updateSidebar();
  selectTab($("#tab-theory"));
  setConsoleLesson(lesson);
  setQuizLesson(lesson);
  updateChallengeDone();
  setAssistantLesson(lesson, lessonAt(lesson.index + 1), goTo);
  renderGuide();
  if (mobile.matches && !keepMenuOpen) setMenu(false);
  if (moveFocus) $("#lesson-title").focus();
  window.scrollTo({ top: 0 });
}

/* ---------- XP, nivel, racha y logros ---------- */

function updateGameCard() {
  const level = levelInfo();
  $("#xp-level").textContent = `Nivel ${level.number} · ${level.name}`;
  $("#xp-total").textContent = `${level.xp} XP`;
  $("#xp-next").textContent = level.next ? `${level.next.xp - level.xp} XP para «${level.next.name}»` : "¡Nivel máximo!";
  const bar = $("#xp-bar");
  bar.style.setProperty("--xp", `${level.progress}%`);
  bar.setAttribute("aria-valuenow", level.progress);
  const days = streak();
  $("#xp-streak").textContent = days === 1 ? "Racha: 1 día" : `Racha: ${days} días`;
  $("#badges-count").textContent = `${game.badges.length}/${BADGES.length}`;
}

function renderBadges() {
  $("#badges-list").innerHTML = badgesHtml();
}

function initGameUi() {
  onGame(({ events, unlocked, levelUp, level }) => {
    updateGameCard();
    updateChallengeDone();
    refreshProgressViews();
    if ($("#badges-dialog").open) renderBadges();
    for (const message of events) showToast(message);
    for (const badge of unlocked) showToast(`Logro desbloqueado: ${badge.name}`);
    if (levelUp) showToast(`¡Subes a nivel ${level.number}: ${level.name}!`);
    if (unlocked.length || levelUp) celebrate();
  });
  setRunListener(recordRun);
  $("#badges-button").addEventListener("click", () => {
    renderBadges();
    $("#badges-dialog").showModal();
  });
  $("#badges-close").addEventListener("click", () => $("#badges-dialog").close());
  lightDismiss($("#badges-dialog"));
}

/* ---------- Arranque ---------- */

function indexLessons(modules) {
  for (const module of modules) {
    for (const lesson of module.lessons) {
      content.lessons.set(lesson.slug, { ...lesson, module, index: content.order.length });
      content.order.push(lesson.slug);
    }
  }
}

/** lessons.json no se pudo cargar: las rutas que lo necesitan lo explican; el resto funciona igual. */
function showLoadError({ moveFocus = true } = {}) {
  content.statusTitle = "No se pudo cargar el contenido · Python Learning Dashboard";
  const local = location.protocol === "file:";
  content.statusHtml = `
    <header class="course-hero" data-load-error>
      <p class="eyebrow">Sin contenido</p>
      <h1 class="course-hero__title" id="notfound-title" tabindex="-1">No se pudo cargar el contenido</h1>
      <p class="course-hero__lead">${
        local
          ? "Abriste <code>index.html</code> con doble clic y el navegador bloquea la lectura de <code>data/lessons.json</code>. Sírvelo con un servidor local desde la carpeta <code>frontend</code>: <code>python -m http.server 5500</code>, y abre <a href=\"http://localhost:5500\">http://localhost:5500</a>."
          : "Comprueba tu conexión y recarga la página. Mientras tanto, «¿Qué estudio ahora?», los cursos de DAW y la portada siguen funcionando."
      }</p>
      <div class="course-hero__cta"><a class="btn btn--primary" href="#/aprender">¿Qué estudio ahora?</a><a class="btn btn--ghost" href="#/daw">Cursos de DAW</a></div>
    </header>`;
  showPage("notfound", { moveFocus });
}

/** «Saltar al contenido» lleva el foco al contenido visible sin cambiar el hash (que es la ruta). */
function initSkipLink() {
  $(".skip-link").addEventListener("click", (event) => {
    event.preventDefault();
    const target = $("#landing-view").hidden ? $("#main") : $("#landing-main");
    target?.focus();
  });
}

const UPDATE_MESSAGE = "Hay una versión nueva de la web: recarga la página para usarla.";

/** PWA: la web se puede instalar y funciona sin conexión tras la primera visita. */
function registerServiceWorker() {
  if (!window.PLD_CONFIG?.serviceWorker || !("serviceWorker" in navigator)) return;
  // Si ya había uno y otro toma el control, se ha publicado una versión nueva. No se recarga sola:
  // el alumno podría perder el código que está escribiendo (MWG-06)
  const hadController = Boolean(navigator.serviceWorker.controller);
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (hadController) showToast(UPDATE_MESSAGE);
  });
  // Se registra al terminar de cargar: su instalación guarda toda la web (~1 MB) y no debe competir
  // con la primera carga en un móvil (MWG-05)
  const register = () =>
    navigator.serviceWorker.register("sw.js").catch((error) => console.warn("Sin modo sin conexión:", error.message));
  if (document.readyState === "complete") register();
  else window.addEventListener("load", register, { once: true });
}

/** Carga lessons.json. Devuelve si se pudo; si no, las rutas que lo necesitan muestran el error. */
async function loadLessons() {
  try {
    const response = await fetch(DATA_URL);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    content.course = data.course;
    content.modules = data.modules;
    indexLessons(content.modules);
    content.loaded = true;
  } catch (error) {
    console.error("Error cargando las lecciones:", error);
    content.failed = true;
  }
  return content.loaded;
}

async function init() {
  registerServiceWorker();
  initSkipLink();
  initTabs();
  initActions();
  initMobileMenu();
  initConsole();
  initAssistant();
  initI18n();
  initAccount({ toast: showToast });
  initDemoBanner();
  initPrefs();

  // El enrutador no espera a lessons.json: la portada, «¿Qué estudio ahora?» y DAW no lo usan (AUD-010)
  content.ready = loadLessons();
  const lessonsLoaded = content.ready;
  navigate({ moveFocus: false });
  window.addEventListener("hashchange", () => navigate());

  const loaded = await lessonsLoaded;
  // En la misma tarea que el primer pintado de la lección: no hay un fotograma intermedio vacío
  $("#lesson-view").classList.remove("workspace--loading");
  $("#lesson-view").removeAttribute("aria-busy");
  if (loaded) {
    renderSidebar();
    initGameUi();
    initGame([...content.lessons.values()]);
  }
  subscribe(() => {
    updatePrivateNav();
    updateSidebar();
    updateCompleteButton();
    refreshProgressViews();
  });
  // Ahora sí se pueden abrir las rutas que esperaban a lessons.json
  if (needsLessons(location.hash)) navigate({ moveFocus: false });
  $("#next-step").addEventListener("click", () => nextAction().run());
  $("#private-view").addEventListener("click", (event) => {
    if (event.target.closest("[data-open-account]")) openAccount();
  });
  updatePrivateNav();
  $("#certificate-view").addEventListener("submit", (event) => {
    event.preventDefault();
    zones.certificate?.saveCertificateName(event.target.elements["cert-name"].value.trim());
    showPage("certificate");
  });
  initPcapSync(() => {
    if (content.loaded) refreshGame();
    zones.pcap?.refreshPcap(); // sin la zona cargada no hay nada que repintar
  });
  initCourseSync(() => {
    zones.daw?.refreshDaw();
    zones.excel?.refreshExcel();
    zones.career?.refreshCareer(); // las competencias usan la práctica de los cursos de DAW
  zones.academy?.refreshAcademy();
    zones.paths?.refreshPaths();
  });
  initLearnSync();
  initPlannerSync();
  initCareerSync();
  initCyberSync();
  initAcademySync();
  initAIAcademySync();
  initPathsSync();
  const flash = takeFlash(); // aviso tras cerrar sesión o borrar la cuenta
  if (flash) showToast(flash);
  restoreSession();
}

init();
