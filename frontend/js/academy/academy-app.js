/* Vistas de la Academia de programación (DEC-022). Rutas:

     #/academia                                 inicio: rutas activas, siguiente actividad y otros cursos
     #/academia/rutas                           todas las rutas (activar varias a la vez)
     #/academia/progreso                        progreso por ruta e historial de actividad
     #/academia/competencias                    competencias y sus dependencias
     #/academia/<ruta>                          ruta: módulos con estado y siguiente actividad
     #/academia/<ruta>/<módulo>                 módulo: objetivos, lecciones, evaluación y proyectos
     #/academia/<ruta>/<módulo>/<lección>       lección: objetivos, resumen, recursos, notas y quiz
     #/academia/<ruta>/<módulo>/<proyecto>      espacio del proyecto: requisitos, enlaces, rúbrica y entrega

   #/academia/excel es Excel profesional y lo atiende su propia zona (app.js lo comprueba antes).
   No calcula nada aquí: todo sale de academy-data.js. Todo texto del catálogo y del alumno se escapa;
   las notas se escriben en un <textarea> y nunca se pintan como HTML. Los enlaces de los proyectos solo se
   guardan si son https (academy-data.js los valida) y se pintan escapados: un javascript: no llega al href.
   PLD no abre, ejecuta ni revisa el código del alumno: la entrega es una autoevaluación. */

import { escapeHtml, renderInline } from "../markdown.js";
import { notFoundHtml } from "../not-found.js";
import { decodePart } from "../route-parts.js";
import { ACADEMY_COURSES } from "../catalog.js";
import { focusSelector, keepForms } from "../form-keep.js";
import {
  bestScore,
  deliverProject,
  gradeQuiz,
  indexCatalog,
  isLessonDone,
  LIMITS,
  missingRequirements,
  moduleProgress,
  moduleStatus,
  nextActivity,
  noteOf,
  projectMissing,
  projectOf,
  projectStatus,
  QUIZ_PASS,
  quizPassed,
  recordQuiz,
  roadmapProgress,
  RUBRIC_LEVELS,
  setLessonDone,
  setNote,
  setProjectCheck,
  setProjectRubric,
  setProjectUrl,
  setRoadmapActive,
  SKILL_LEVELS,
  skillStatus,
} from "./academy-data.js";
import { academy, onAcademyMerged, saveAcademy } from "./academy-store.js";
import { releaseStatusMarkup } from "../course-release.js";

export const BASE = "#/academia";
const CATALOG_URL = "data/academia/programming.json";
const SECTIONS = Object.freeze([
  { id: "", label: "Inicio" },
  { id: "rutas", label: "Rutas" },
  { id: "progreso", label: "Progreso" },
  { id: "competencias", label: "Competencias" },
]);
const STATUS_TEXT = Object.freeze({
  planned: "En preparación",
  locked: "Bloqueado",
  available: "Disponible",
  started: "En curso",
  done: "Superado",
});
const PROJECT_TEXT = Object.freeze({ pending: "Sin empezar", started: "En curso", delivered: "Entregado" });
const NOTE_DELAY_MS = 600;

const $ = (selector) => document.querySelector(selector);
const root = () => $("#academy-view");
let loading;
let index;
/** Último quiz corregido en esta vista: { id, chosen, grade }, para repintarlo con sus respuestas. */
let lastGrade = null;
let noteTimer = null;
/** Enlace de proyecto rechazado: { project, kind, value, problem }. Se pinta con la vista (no se pierde al repintar). */
let urlErrors = [];

function loadCatalog() {
  loading ??= fetch(CATALOG_URL).then((response) => {
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return response.json();
  });
  loading.catch(() => {
    loading = null; // sin conexión: se reintenta la próxima vez
  });
  return loading;
}

/** Ruta del hash troceada: { section } para las secciones fijas o { roadmap, module, lesson }. */
export function parseRoute(hash) {
  const parts = hash.slice(BASE.length).split("/").filter(Boolean).map(decodePart);
  if (parts.length === 0) return { section: "" };
  if (parts.length === 1 && SECTIONS.some((s) => s.id === parts[0])) return { section: parts[0] };
  if (parts.length > 3) return { invalid: true };
  const [roadmap, module, lesson] = parts;
  return { roadmap, module, lesson };
}

/* ---------- Piezas ---------- */

function meter(value, label) {
  const p = Math.max(0, Math.min(100, Math.round(value)));
  return `<span class="meter" role="progressbar" aria-label="${escapeHtml(label)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${p}"><span class="meter__fill" data-meter="${p}"></span></span>`;
}

const badge = (status) => `<span class="pa-badge" data-status="${escapeHtml(status)}">${escapeHtml(STATUS_TEXT[status] ?? status)}</span>`;
const lessonHref = (roadmap, module, lesson) => `${BASE}/${roadmap.id}/${module.id}/${lesson.id}`;
const moduleHref = (roadmap, module) => `${BASE}/${roadmap.id}/${module.id}`;
const projectHref = (roadmap, module, project) => `${BASE}/${roadmap.id}/${module.id}/${project.id}`;
const projectBadge = (status) => `<span class="pa-badge" data-status="${status === "delivered" ? "done" : status === "started" ? "started" : "planned"}">${PROJECT_TEXT[status]}</span>`;
const minutes = (total) => (total >= 60 ? `${Math.floor(total / 60)} h ${total % 60 ? `${total % 60} min` : ""}`.trim() : `${total} min`);
const external = (url, text) =>
  `<a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(text)}<span class="visually-hidden"> (se abre en otra pestaña)</span></a>`;
const activeRoadmaps = () => academy.roadmaps.active.map((id) => index.roadmaps.get(id)).filter((r) => r?.status === "active");
const defaultRoadmap = () => activeRoadmaps()[0] ?? index.catalog.roadmaps.find((r) => r.status === "active");

function nav(section) {
  return `<nav class="dash-nav pa-nav" aria-label="Secciones de la Academia de programación"><ul>${SECTIONS.map(
    (s) => `<li><a href="${BASE}${s.id ? `/${s.id}` : ""}"${s.id === section ? ' aria-current="page"' : ""}>${s.label}</a></li>`,
  ).join("")}</ul></nav>`;
}

function crumbs(items) {
  return `<nav class="pa-crumbs" aria-label="Estás en"><ol>${items
    .map((item, i) => (i < items.length - 1 ? `<li><a href="${item.href}">${escapeHtml(item.label)}</a></li>` : `<li aria-current="page">${escapeHtml(item.label)}</li>`))
    .join("")}</ol></nav>`;
}

const notice = () => `<p class="pa-notice">${escapeHtml(index.catalog.notice)}</p>`;

function nextHtml(roadmap) {
  const next = nextActivity(academy, index, roadmap);
  if (!next) {
    const planned = roadmapProgress(academy, index, roadmap).planned;
    return `<p class="pa-next">Has terminado todo lo publicado de esta ruta.${planned ? ` Quedan ${planned} módulos en preparación.` : ""}</p>`;
  }
  if (next.kind === "project") return `<p class="pa-next"><span>Siguiente:</span> <a class="btn btn--primary" href="${projectHref(roadmap, next.module, next.project)}">Proyecto «${escapeHtml(next.project.title)}»</a></p>`;
  if (next.kind === "test") return `<p class="pa-next"><span>Siguiente:</span> <a class="btn btn--primary" href="${moduleHref(roadmap, next.module)}#pa-test">${escapeHtml(next.module.test.title)}</a></p>`;
  const what = next.kind === "lesson" ? "Estudiar" : "Aprobar el quiz de";
  return `<p class="pa-next"><span>Siguiente:</span> <a class="btn btn--primary" href="${lessonHref(roadmap, next.module, next.lesson)}">${what} «${escapeHtml(next.lesson.title)}»</a></p>`;
}

function quizHtml(id, title, questions, pass) {
  const graded = lastGrade?.id === id ? lastGrade : null;
  const best = bestScore(academy, id);
  const state = best < 0 ? "Aún no lo has intentado." : `Tu mejor nota: ${Math.round(best * 100)} %${best >= pass ? " · aprobado" : ""}.`;
  const fields = questions
    .map((q, n) => {
      const chosen = graded?.chosen[n];
      const options = q.options
        .map((option, o) => `<label class="pa-option"><input type="radio" name="q-${n}" value="${o}"${chosen === o ? " checked" : ""} required> <span>${renderInline(option)}</span></label>`)
        .join("");
      const feedback = graded
        ? `<p class="pa-feedback" data-ok="${graded.grade.results[n]}">${graded.grade.results[n] ? "Correcto." : `Incorrecto. La respuesta es «${renderInline(q.options[q.answer])}».`} ${renderInline(q.explanation)}</p>`
        : "";
      return `<fieldset class="pa-question"><legend>${n + 1}. ${renderInline(q.question)}</legend>${options}${feedback}</fieldset>`;
    })
    .join("");
  const result = graded
    ? `${graded.grade.correct} de ${graded.grade.total} aciertos (${Math.round(graded.grade.score * 100)} %). ${graded.grade.score >= pass ? "Aprobado." : `Necesitas un ${Math.round(pass * 100)} % para aprobar: repasa y vuelve a intentarlo.`}`
    : "";
  return `<form class="pa-quiz" id="pa-form-${escapeHtml(id)}" data-pa-quiz="${escapeHtml(id)}" aria-labelledby="pa-quiz-${escapeHtml(id)}">
      <h2 class="section-title" id="pa-quiz-${escapeHtml(id)}">${escapeHtml(title)}</h2>
      <p class="pa-muted">Se aprueba con un ${Math.round(pass * 100)} % o más. ${state} Corrige cuando quieras: se guarda tu mejor nota.</p>
      ${fields}
      <button class="btn btn--primary" type="submit">Corregir</button>
      <p class="pa-quiz-result" id="pa-result-${escapeHtml(id)}" role="status" tabindex="-1">${result}</p>
    </form>`;
}

/* ---------- Vistas ---------- */

function roadmapCard(roadmap) {
  const p = roadmapProgress(academy, index, roadmap);
  const active = academy.roadmaps.active.includes(roadmap.id);
  const action =
    roadmap.status !== "active"
      ? `<span class="pa-badge" data-status="planned">Próximamente</span>`
      : `<button class="btn ${active ? "btn--ghost" : "btn--primary"}" type="button" data-pa-action="${active ? "leave" : "join"}" data-roadmap="${escapeHtml(roadmap.id)}">${active ? "Quitar de mis rutas" : "Añadir a mis rutas"}</button>`;
  const modules = roadmap.modules.length ? `${roadmap.modules.length} módulos${p.planned ? ` (${p.planned} en preparación)` : ""}` : "Módulos en diseño";
  return `<li class="pa-card">
      <h3><a href="${BASE}/${escapeHtml(roadmap.id)}">${escapeHtml(roadmap.title)}</a></h3>
      <p>${escapeHtml(roadmap.summary)}</p>
      <p class="pa-muted">${modules}${active ? ` · ${p.percent} % hecho` : ""}</p>
      ${active ? meter(p.percent, `Progreso de ${roadmap.title}`) : ""}
      <div class="pa-actions">${action}</div>
    </li>`;
}

function homeView() {
  const mine = activeRoadmaps();
  const others = ACADEMY_COURSES.filter((c) => c.status === "active" && c.route)
    .map((c) => `<li class="pa-card"><h3><a href="${escapeHtml(c.route)}">${escapeHtml(c.title)}</a></h3><p>${escapeHtml(c.subtitle)}</p>${releaseStatusMarkup(c.releaseStatus)}</li>`)
    .join("");
  const first = index.catalog.roadmaps.find((r) => r.status === "active");
  const body = mine.length
    ? `<ul class="pa-grid">${mine
        .map((r) => {
          const p = roadmapProgress(academy, index, r);
          return `<li class="pa-card"><h3><a href="${BASE}/${escapeHtml(r.id)}">${escapeHtml(r.title)}</a></h3>${meter(p.percent, `Progreso de ${r.title}`)}<p class="pa-muted">${p.percent} % · ${p.lessonsDone} de ${p.lessons} lecciones publicadas</p>${nextHtml(r)}</li>`;
        })
        .join("")}</ul>`
    : `<div class="pa-empty"><p>Aún no tienes ninguna ruta activa. Empieza por la de desarrollo web full stack: puedes tener varias a la vez y compartirán lo que ya hayas hecho.</p><button class="btn btn--primary" type="button" data-pa-action="join" data-roadmap="${escapeHtml(first.id)}">Empezar «${escapeHtml(first.title)}»</button></div>`;
  return `<header class="course-hero pa-hero">
      <p class="eyebrow">Academia de programación</p>
      ${releaseStatusMarkup("in_development")}
      <h1 class="course-hero__title" id="pa-title" tabindex="-1">Aprende a programar con rutas y proyectos</h1>
      <p class="course-hero__lead">Rutas por especialidad hechas de módulos con lecciones breves, recursos seleccionados, quizzes y proyectos. Tu progreso se guarda solo, en este navegador y, si inicias sesión, en tu cuenta.</p>
    </header>${nav("")}
    <section class="course-section" aria-labelledby="pa-mine"><h2 class="section-title" id="pa-mine">Mis rutas</h2>${body}</section>
    ${others ? `<section class="course-section" aria-labelledby="pa-others"><h2 class="section-title" id="pa-others">Otros itinerarios de la academia</h2><ul class="pa-grid">${others}</ul></section>` : ""}`;
}

function roadmapsView() {
  return `<header class="course-hero pa-hero"><p class="eyebrow">Academia de programación</p><h1 class="course-hero__title" id="pa-title" tabindex="-1">Rutas de programación</h1>
      <p class="course-hero__lead">Cada ruta reúne módulos reutilizables. Si dos rutas comparten un módulo, lo que hagas en una cuenta en las dos.</p></header>${nav("rutas")}
    <section class="course-section"><ul class="pa-grid">${index.catalog.roadmaps.map(roadmapCard).join("")}</ul></section>`;
}

function moduleCard(roadmap, module) {
  const status = moduleStatus(academy, index, module);
  const p = moduleProgress(academy, module);
  const missing = status === "locked" ? `<p class="pa-muted">Antes: ${missingRequirements(academy, index, module).map((m) => escapeHtml(m.title)).join(", ")}.</p>` : "";
  const facts = module.status === "active" ? `<p class="pa-muted">${module.lessons.length} lecciones · ${module.projects.length} proyectos · ${p.percent} % hecho</p>${meter(p.percent, `Progreso de ${module.title}`)}` : "";
  return `<li class="pa-card pa-module" data-status="${status}">
      <h3><a href="${moduleHref(roadmap, module)}">${escapeHtml(module.title)}</a> ${badge(status)}</h3>
      <p>${escapeHtml(module.summary)}</p>${facts}${missing}
    </li>`;
}

function roadmapView(roadmap) {
  const p = roadmapProgress(academy, index, roadmap);
  const active = academy.roadmaps.active.includes(roadmap.id);
  const join =
    roadmap.status === "active" && !active
      ? `<button class="btn btn--primary" type="button" data-pa-action="join" data-roadmap="${escapeHtml(roadmap.id)}">Añadir a mis rutas</button>`
      : "";
  const planned = roadmap.status !== "active" ? `<p class="pa-notice">Esta ruta está en preparación. Puedes ver sus módulos; los que ya existen se pueden estudiar desde la ruta full stack.</p>` : "";
  return `${crumbs([{ href: BASE, label: "Academia" }, { href: `${BASE}/rutas`, label: "Rutas" }, { label: roadmap.title }])}
    <header class="course-hero pa-hero"><p class="eyebrow">Ruta</p><h1 class="course-hero__title" id="pa-title" tabindex="-1">${escapeHtml(roadmap.title)}</h1>
      <p class="course-hero__lead">${escapeHtml(roadmap.summary)}</p>
      <dl class="pa-facts">
        <div><dt>Avance</dt><dd>${p.percent} %</dd></div>
        <div><dt>Módulos superados</dt><dd>${p.completed} de ${p.modules}</dd></div>
        <div><dt>Lecciones hechas</dt><dd>${p.lessonsDone} de ${p.lessons}</dd></div>
        <div><dt>Tiempo estimado completado</dt><dd>${minutes(p.minutes)}</dd></div>
      </dl>
      ${meter(p.percent, `Progreso de ${roadmap.title}`)}
      ${roadmap.status === "active" ? nextHtml(roadmap) : ""}${join}
    </header>${planned}
    <section class="course-section" aria-labelledby="pa-modules"><h2 class="section-title" id="pa-modules">Módulos</h2>
      <ol class="pa-grid pa-modules">${roadmap.modules.map((id) => moduleCard(roadmap, index.modules.get(id))).join("")}</ol>
    </section>${notice()}`;
}

function moduleView(roadmap, module) {
  const status = moduleStatus(academy, index, module);
  const head = `${crumbs([{ href: BASE, label: "Academia" }, { href: `${BASE}/${roadmap.id}`, label: roadmap.title }, { label: module.title }])}
    <header class="course-hero pa-hero"><p class="eyebrow">Módulo ${roadmap.modules.indexOf(module.id) + 1} · ${badge(status)}</p>
      <h1 class="course-hero__title" id="pa-title" tabindex="-1">${escapeHtml(module.title)}</h1><p class="course-hero__lead">${escapeHtml(module.summary)}</p></header>`;
  if (module.status !== "active") return `${head}<p class="pa-notice">Este módulo está en preparación: aún no tiene lecciones publicadas.</p>`;
  const p = moduleProgress(academy, module);
  const locked =
    status === "locked"
      ? `<p class="pa-notice">Te recomendamos superar antes: ${missingRequirements(academy, index, module).map((m) => `<a href="${moduleHref(roadmap, m)}">${escapeHtml(m.title)}</a>`).join(", ")}. Puedes leerlo igualmente.</p>`
      : "";
  const lessons = module.lessons
    .map((lesson) => {
      const done = isLessonDone(academy, lesson.id);
      const passed = quizPassed(academy, lesson.id);
      return `<li class="pa-lesson" data-done="${done}"><a href="${lessonHref(roadmap, module, lesson)}">${escapeHtml(lesson.title)}</a>
          <span class="pa-muted">${lesson.minutes} min · ${done ? "hecha" : "pendiente"} · quiz ${passed ? "aprobado" : "sin aprobar"}</span></li>`;
    })
    .join("");
  const projects = module.projects
    .map((project) => `<li class="pa-project-item"><a href="${projectHref(roadmap, module, project)}">${escapeHtml(project.title)}</a> ${projectBadge(projectStatus(academy, project))} <span class="pa-muted">· después de «${escapeHtml(index.lessons.get(project.after).title)}»</span></li>`)
    .join("");
  return `${head}${locked}
    <dl class="pa-facts">
      <div><dt>Lecciones hechas</dt><dd>${p.done} de ${p.lessons}</dd></div>
      <div><dt>Quizzes aprobados</dt><dd>${p.quizzes} de ${p.lessons}</dd></div>
      <div><dt>Proyectos entregados</dt><dd>${p.delivered} de ${p.projects}</dd></div>
      <div><dt>Evaluación del módulo</dt><dd>${p.test ? "Aprobada" : "Pendiente"}</dd></div>
    </dl>${meter(p.percent, `Progreso de ${module.title}`)}
    <section class="course-section" aria-labelledby="pa-goals"><h2 class="section-title" id="pa-goals">Al terminar este módulo podrás…</h2><ul>${module.objectives.map((o) => `<li>${escapeHtml(o)}</li>`).join("")}</ul>
      <p class="pa-muted">Para superarlo: todas las lecciones hechas, sus quizzes aprobados, sus proyectos entregados y la evaluación del módulo con un ${Math.round(module.test.pass * 100)} % o más.</p></section>
    <section class="course-section" aria-labelledby="pa-lessons"><h2 class="section-title" id="pa-lessons">Lecciones</h2><ol class="pa-lessons">${lessons}</ol></section>
    <section class="course-section" aria-labelledby="pa-projects"><h2 class="section-title" id="pa-projects">Proyectos</h2>
      <p class="pa-muted">Cada proyecto se hace en tu equipo y se entrega aquí: requisitos comprobados, enlace al repositorio de GitHub, demo publicada y autoevaluación con su rúbrica.</p><ol class="pa-lessons">${projects}</ol></section>
    <section class="course-section" id="pa-test">${quizHtml(module.test.id, module.test.title, module.test.questions, module.test.pass)}</section>${notice()}`;
}

function lessonView(roadmap, module, lesson) {
  const done = isLessonDone(academy, lesson.id);
  const at = module.lessons.findIndex((l) => l.id === lesson.id);
  const prev = module.lessons[at - 1];
  const next = module.lessons[at + 1];
  const projects = module.projects.filter((p) => p.after === lesson.id);
  const resources = lesson.resources
    .map(
      (r) => `<li>${external(r.url, r.title)} <span class="pa-muted">· ${escapeHtml(r.provider)} · ${r.lang === "es" ? "español" : "inglés"} · licencia: ${escapeHtml(r.license)}</span></li>`,
    )
    .join("");
  return `${crumbs([{ href: BASE, label: "Academia" }, { href: `${BASE}/${roadmap.id}`, label: roadmap.title }, { href: moduleHref(roadmap, module), label: module.title }, { label: lesson.title }])}
    <article class="pa-lesson-view" lang="es">
      <header class="course-hero pa-hero"><p class="eyebrow">Lección ${at + 1} de ${module.lessons.length} · ${lesson.minutes} min</p>
        <h1 class="course-hero__title" id="pa-title" tabindex="-1">${escapeHtml(lesson.title)}</h1>
        <p class="pa-status" role="status">${done ? "Lección completada." : "Lección pendiente."}</p>
      </header>
      <section class="course-section" aria-labelledby="pa-goals"><h2 class="section-title" id="pa-goals">Objetivos</h2><ul>${lesson.objectives.map((o) => `<li>${escapeHtml(o)}</li>`).join("")}</ul></section>
      <section class="course-section pa-summary" aria-labelledby="pa-sum"><h2 class="section-title" id="pa-sum">Lo esencial</h2>${lesson.summary.map((p) => `<p>${renderInline(p)}</p>`).join("")}</section>
      <section class="course-section" aria-labelledby="pa-res"><h2 class="section-title" id="pa-res">Para estudiar a fondo</h2>
        <p class="pa-muted">Recursos externos, con su autor y su licencia. Los textos de arriba son un resumen propio de PLD.</p><ul class="pa-resources">${resources}</ul></section>
      ${projects.length ? `<section class="course-section" aria-labelledby="pa-proj"><h2 class="section-title" id="pa-proj">Proyecto relacionado</h2><ul>${projects.map((p) => `<li><a href="${projectHref(roadmap, module, p)}">${escapeHtml(p.title)}</a> ${projectBadge(projectStatus(academy, p))}</li>`).join("")}</ul><p class="pa-muted">Ya sabes lo suficiente para empezarlo: hazlo antes de seguir con la siguiente lección.</p></section>` : ""}
      <section class="course-section" aria-labelledby="pa-notes-title"><h2 class="section-title" id="pa-notes-title">Mis notas</h2>
        <label class="pa-muted" for="pa-note">Solo para ti. Se guardan solas mientras escribes (máximo ${LIMITS.note} caracteres).</label>
        <textarea class="pa-note" id="pa-note" data-lesson="${escapeHtml(lesson.id)}" maxlength="${LIMITS.note}" rows="5">${escapeHtml(noteOf(academy, lesson.id))}</textarea>
        <p class="pa-muted" id="pa-note-state" role="status"></p></section>
      <section class="course-section">${quizHtml(lesson.id, "Comprueba lo que has aprendido", lesson.quiz, QUIZ_PASS)}</section>
      <div class="pa-complete">
        <button class="btn ${done ? "btn--ghost" : "btn--success"}" type="button" data-pa-action="${done ? "undone" : "done"}" data-lesson="${escapeHtml(lesson.id)}">${done ? "Marcar como pendiente" : "Marcar como completada"}</button>
        <p class="pa-muted">Completar la lección cuenta para tu avance. Tus competencias solo suben con los quizzes y los proyectos entregados.</p>
      </div>
      <nav class="pa-pager" aria-label="Otras lecciones del módulo">
        ${prev ? `<a href="${lessonHref(roadmap, module, prev)}">← ${escapeHtml(prev.title)}</a>` : `<a href="${moduleHref(roadmap, module)}">← Volver al módulo</a>`}
        ${next ? `<a href="${lessonHref(roadmap, module, next)}">${escapeHtml(next.title)} →</a>` : `<a href="${moduleHref(roadmap, module)}#pa-test">Evaluación del módulo →</a>`}
      </nav>
    </article>`;
}

/** Texto del estado de la entrega (texto plano: quien lo pinta en HTML lo escapa). */
function projectStateText(project) {
  if (projectStatus(academy, project) === "delivered") return `Entregado el ${new Date(projectOf(academy, project.id).delivered).toLocaleDateString("es-ES")}.`;
  const missing = projectMissing(academy, project);
  return missing.length ? `Para entregarlo: ${missing.join(" ")}` : "Todo listo para entregar.";
}

const savedLink = (url) => (url ? ` Guardado: ${external(url, "abrir")}.` : "");
const DELIVER_BUTTON = Object.freeze({
  deliver: { text: "Marcar como entregado", className: "btn btn--success" },
  reopen: { text: "Volver a abrir la entrega", className: "btn btn--ghost" },
});

function projectView(roadmap, module, project) {
  const saved = projectOf(academy, project.id);
  const status = projectStatus(academy, project);
  const missing = projectMissing(academy, project);
  const delivered = status === "delivered";
  const field = (kind, label, hint) => {
    const value = saved[kind];
    const error = urlErrors.find((e) => e.project === project.id && e.kind === kind);
    return `<div class="pa-field"><label for="pa-${kind}">${label}</label>
        <input type="url" id="pa-${kind}" name="${kind}" inputmode="url" autocomplete="url" maxlength="${LIMITS.url}" placeholder="https://" value="${escapeHtml(error ? error.value : value)}" data-pa-url="${kind}" aria-describedby="pa-${kind}-hint pa-${kind}-error"${error ? ' aria-invalid="true"' : ""}>
        <p class="pa-muted" id="pa-${kind}-hint">${hint}<span data-pa-saved="${kind}">${savedLink(value)}</span></p>
        <p class="pa-error" id="pa-${kind}-error" role="alert">${error ? `${escapeHtml(error.problem)} No se ha guardado.` : ""}</p></div>`;
  };
  const checks = project.requirements
    .map((r) => `<li><label class="pa-option"><input type="checkbox" name="req-${escapeHtml(r.id)}" data-pa-check="${escapeHtml(r.id)}"${saved.checks.includes(r.id) ? " checked" : ""}> <span>${renderInline(r.text)}</span></label></li>`)
    .join("");
  const rubric = project.rubric
    .map(
      (c) => `<fieldset class="pa-question"><legend>${escapeHtml(c.title)}</legend><p class="pa-muted">Conseguido: ${renderInline(c.good)}</p>
        <div class="pa-levels">${Object.entries(RUBRIC_LEVELS)
          .map(([level, text]) => `<label class="pa-option"><input type="radio" id="pa-rub-${escapeHtml(c.id)}-${level}" name="rub-${escapeHtml(c.id)}" value="${level}" data-pa-rubric="${escapeHtml(c.id)}"${saved.rubric[c.id] === Number(level) ? " checked" : ""}> <span>${text}</span></label>`)
          .join("")}</div></fieldset>`,
    )
    .join("");
  const resources = (project.resources ?? [])
    .map((r) => `<li>${external(r.url, r.title)} <span class="pa-muted">· ${escapeHtml(r.provider)} · licencia: ${escapeHtml(r.license)}</span></li>`)
    .join("");
  const skills = project.skills.map((id) => escapeHtml(index.skills.get(id)?.title ?? id)).join(", ");
  const after = index.lessons.get(project.after);
  const state = escapeHtml(projectStateText(project));
  return `${crumbs([{ href: BASE, label: "Academia" }, { href: `${BASE}/${roadmap.id}`, label: roadmap.title }, { href: moduleHref(roadmap, module), label: module.title }, { label: project.title }])}
    <article class="pa-project" lang="es">
      <header class="course-hero pa-hero"><p class="eyebrow">Proyecto · ${projectBadge(status)}</p>
        <h1 class="course-hero__title" id="pa-title" tabindex="-1">${escapeHtml(project.title)}</h1>
        <p class="course-hero__lead">${renderInline(project.summary)}</p>
        <p class="pa-muted">Competencias: ${skills}. Lo tienes todo desde «<a href="${lessonHref(roadmap, module, after)}">${escapeHtml(after.title)}</a>».</p>
      </header>
      <p class="pa-notice">Tú haces el proyecto en tu equipo y PLD solo guarda tu lista de comprobación, tus enlaces y tu autoevaluación: no descarga, ejecuta ni corrige tu código. Una competencia solo se considera dominada cuando una persona (docente, mentor o compañero) revisa el proyecto contigo.</p>
      <form class="pa-quiz" id="pa-project-form" data-pa-project="${escapeHtml(project.id)}" aria-labelledby="pa-title" novalidate>
        <section class="course-section" aria-labelledby="pa-req"><h2 class="section-title" id="pa-req">Requisitos</h2>
          <p class="pa-muted">Marca cada uno cuando lo hayas comprobado en tu proyecto. Se guarda al momento.</p><ul class="pa-checklist">${checks}</ul></section>
        <section class="course-section" aria-labelledby="pa-links"><h2 class="section-title" id="pa-links">Enlaces</h2>
          ${field("repo", "Repositorio en GitHub", "Por ejemplo https://github.com/tu-usuario/recetas. Se guarda al salir del campo.")}
          ${field("demo", project.demo ? "Demo publicada" : "Demo publicada (opcional)", "La dirección donde se ve funcionando, por ejemplo con GitHub Pages.")}</section>
        <section class="course-section" aria-labelledby="pa-rubric"><h2 class="section-title" id="pa-rubric">Autoevaluación con la rúbrica</h2>
          <p class="pa-muted">Sé sincero: sirve para que veas qué repasar, no da puntos.</p>${rubric}</section>
        <section class="course-section pa-complete" aria-labelledby="pa-deliver"><h2 class="section-title" id="pa-deliver">Entrega</h2>
          <p class="pa-project-state" id="pa-project-state" role="status" tabindex="-1">${state}</p>
          <button class="${DELIVER_BUTTON[delivered ? "reopen" : "deliver"].className}" type="submit" data-deliver="${delivered ? "reopen" : "deliver"}">${DELIVER_BUTTON[delivered ? "reopen" : "deliver"].text}</button></section>
      </form>
      ${resources ? `<section class="course-section" aria-labelledby="pa-ref"><h2 class="section-title" id="pa-ref">Referencia</h2><p class="pa-muted">El enunciado de arriba es de PLD. Si quieres comparar, este es un proyecto parecido de otra plataforma.</p><ul class="pa-resources">${resources}</ul></section>` : ""}
      <nav class="pa-pager" aria-label="Volver"><a href="${moduleHref(roadmap, module)}#pa-projects">← Proyectos del módulo</a></nav>
    </article>`;
}

function progressView() {
  const mine = activeRoadmaps();
  const rows = mine
    .map((r) => {
      const p = roadmapProgress(academy, index, r);
      return `<tr><th scope="row"><a href="${BASE}/${escapeHtml(r.id)}">${escapeHtml(r.title)}</a></th><td>${p.percent} %</td><td>${p.completed} de ${p.modules}</td><td>${p.lessonsDone} de ${p.lessons}</td><td>${p.projectsDelivered} de ${p.projects}</td><td>${minutes(p.minutes)}</td></tr>`;
    })
    .join("");
  const events = [];
  for (const [id, l] of Object.entries(academy.lessons)) if (l.done && index.lessons.has(id)) events.push({ at: l.done, text: `Completaste «${index.lessons.get(id).title}»` });
  for (const [id, attempts] of Object.entries(academy.quizzes)) {
    const title = index.lessons.get(id)?.title ?? index.catalog.modules.find((m) => m.test?.id === id)?.test.title;
    if (title) for (const a of attempts) events.push({ at: a.at, text: `Quiz de «${title}»: ${Math.round(a.score * 100)} %` });
  }
  for (const [id, p] of Object.entries(academy.projects)) if (p.delivered && index.projects.has(id)) events.push({ at: p.delivered, text: `Entregaste el proyecto «${index.projects.get(id).title}»` });
  events.sort((a, b) => b.at.localeCompare(a.at));
  const history = events.length
    ? `<ol class="pa-history">${events
        .slice(0, 15)
        .map((e) => `<li><time datetime="${escapeHtml(e.at)}">${escapeHtml(new Date(e.at).toLocaleDateString("es-ES"))}</time> ${escapeHtml(e.text)}</li>`)
        .join("")}</ol>`
    : `<p class="pa-muted">Aún no hay actividad.</p>`;
  return `<header class="course-hero pa-hero"><p class="eyebrow">Academia de programación</p><h1 class="course-hero__title" id="pa-title" tabindex="-1">Mi progreso</h1>
      <p class="course-hero__lead">El tiempo es el estimado de las lecciones que has completado, no un cronómetro.</p></header>${nav("progreso")}
    <section class="course-section" aria-labelledby="pa-routes"><h2 class="section-title" id="pa-routes">Por ruta</h2>
      ${mine.length ? `<div class="table-wrap" tabindex="0"><table class="md-table"><thead><tr><th scope="col">Ruta</th><th scope="col">Avance</th><th scope="col">Módulos superados</th><th scope="col">Lecciones</th><th scope="col">Proyectos</th><th scope="col">Tiempo estimado</th></tr></thead><tbody>${rows}</tbody></table></div>` : `<p class="pa-muted">No tienes rutas activas. <a href="${BASE}/rutas">Elige una</a>.</p>`}</section>
    <section class="course-section" aria-labelledby="pa-history-title"><h2 class="section-title" id="pa-history-title">Actividad reciente</h2>${history}</section>`;
}

function skillsView() {
  const items = index.catalog.skills
    .map((s) => {
      const st = skillStatus(academy, index, s.id);
      const requires = st.requires.length ? `<p class="pa-muted">Se apoya en: ${st.requires.map((id) => escapeHtml(index.skills.get(id)?.title ?? id)).join(", ")}.</p>` : "";
      return `<li class="pa-card"><h3>${escapeHtml(st.title)} <span class="pa-badge" data-status="${st.level}">${SKILL_LEVELS[st.level]}</span></h3>
          <p class="pa-muted">${st.passed} de ${st.total} quizzes que la evalúan, aprobados${st.projects ? ` · ${st.delivered} de ${st.projects} proyectos entregados` : ""}.</p>${requires}</li>`;
    })
    .join("");
  return `<header class="course-hero pa-hero"><p class="eyebrow">Academia de programación</p><h1 class="course-hero__title" id="pa-title" tabindex="-1">Mis competencias</h1>
      <p class="course-hero__lead">Una competencia solo sube con quizzes aprobados y proyectos entregados, nunca por abrir o marcar una lección. Ningún nivel significa dominio: eso necesita que una persona revise tus proyectos.</p></header>${nav("competencias")}
    <section class="course-section"><ul class="pa-grid">${items}</ul></section>`;
}

/** HTML de la ruta pedida, o null si no existe. */
function html(hash) {
  const route = parseRoute(hash);
  if (route.invalid) return null;
  if (route.section === "") return homeView();
  if (route.section === "rutas") return roadmapsView();
  if (route.section === "progreso") return progressView();
  if (route.section === "competencias") return skillsView();
  const roadmap = index.roadmaps.get(route.roadmap);
  if (!roadmap) return null;
  if (!route.module) return roadmapView(roadmap);
  if (!roadmap.modules.includes(route.module)) return null;
  const module = index.modules.get(route.module);
  if (!route.lesson) return moduleView(roadmap, module);
  const lesson = (module.lessons ?? []).find((l) => l.id === route.lesson);
  if (lesson) return lessonView(roadmap, module, lesson);
  const project = (module.projects ?? []).find((p) => p.id === route.lesson);
  return project ? projectView(roadmap, module, project) : null;
}

function titleOf(hash) {
  const route = parseRoute(hash);
  const label = SECTIONS.find((s) => s.id === route.section)?.label;
  const parts = [route.lesson && (index.lessons.get(route.lesson) ?? index.projects.get(route.lesson))?.title, route.module && index.modules.get(route.module)?.title, route.roadmap && index.roadmaps.get(route.roadmap)?.title];
  const first = route.section !== undefined ? (route.section ? label : "") : parts.find(Boolean);
  return `${first ? `${first} · ` : ""}Academia de programación · Python Learning Dashboard`;
}

async function render(hash, { focus = false } = {}) {
  if (!index) root().innerHTML = `<p class="empty-state" id="pa-title" tabindex="-1">Cargando la academia…</p>`;
  try {
    index ??= indexCatalog(await loadCatalog());
  } catch {
    root().innerHTML = `<div class="course-section"><h1 class="section-title" id="pa-title" tabindex="-1">No se pudo cargar la academia</h1><p>Comprueba la conexión y vuelve a intentarlo.</p><button class="btn btn--primary" type="button" data-pa-action="retry">Reintentar</button></div>`;
    if (focus) $("#pa-title")?.focus();
    return;
  }
  if (location.hash.split("#")[1] !== hash.split("#")[1]) return; // el alumno se fue mientras cargaba
  const view = html(hash.split("#").slice(0, 2).join("#"));
  if (lastGrade && lastGrade.route !== hash.split("#")[1]) lastGrade = null;
  root().innerHTML =
    view ?? notFoundHtml({ titleId: "pa-title", route: hash, what: "esta página de la academia", back: { href: BASE, label: "Volver a la Academia de programación" } });
  document.title = view ? titleOf(hash) : "Página no encontrada · Python Learning Dashboard";
  // #/academia/<ruta>/<módulo>#pa-test: con rutas por hash el navegador no baja solo hasta el ancla
  const anchor = hash.split("#")[2];
  const target = anchor && root().querySelector(`#${CSS.escape(anchor)}`);
  if (target) {
    target.scrollIntoView({ block: "start" });
    if (focus) (target.querySelector("h2") ?? target).setAttribute("tabindex", "-1");
    if (focus) (target.querySelector("h2") ?? target).focus({ preventScroll: true });
  } else if (focus) $("#pa-title")?.focus();
}

/** Repinta la vista sin perder el foco ni lo que se está escribiendo. No toca nada mientras se escribe una nota. */
function repaint() {
  const container = root();
  if (!index || container.hidden || !location.hash.startsWith(BASE)) return;
  if (document.activeElement?.id === "pa-note") return;
  const focused = focusSelector(container);
  keepForms(container, () => {
    container.innerHTML = html(location.hash.split("#").slice(0, 2).join("#")) ?? container.innerHTML;
  });
  if (focused) container.querySelector(focused)?.focus({ preventScroll: true });
}

/* ---------- Acciones ---------- */

function onClick(event) {
  const button = event.target.closest("[data-pa-action]");
  if (!button) return;
  const action = button.dataset.paAction;
  if (action === "retry") return render(location.hash, { focus: true });
  if (action === "join" || action === "leave") {
    if (setRoadmapActive(academy, button.dataset.roadmap, action === "join")) saveAcademy();
    repaint();
    root().querySelector(`[data-roadmap="${CSS.escape(button.dataset.roadmap)}"]`)?.focus();
    return;
  }
  if (action === "done" || action === "undone") {
    setLessonDone(academy, button.dataset.lesson, action === "done");
    saveAcademy();
    repaint();
    root().querySelector("[data-pa-action='done'], [data-pa-action='undone']")?.focus();
  }
}

/** Requisitos y rúbrica: se guardan al momento. Enlaces: al salir del campo, si son válidos. */
function onChange(event) {
  const form = event.target.closest("[data-pa-project]");
  if (!form) return;
  const id = form.dataset.paProject;
  const el = event.target;
  if (el.dataset.paCheck) setProjectCheck(academy, id, el.dataset.paCheck, el.checked);
  else if (el.dataset.paRubric) setProjectRubric(academy, id, el.dataset.paRubric, Number(el.value));
  else if (el.dataset.paUrl) {
    const project = index.projects.get(id);
    const wasDelivered = project && projectStatus(academy, project) === "delivered";
    // Una entrega que deja de estar completa se reabre: la fecha de entrega no sobrevive a un enlace borrado
    if (saveUrl(id, el) && wasDelivered && projectMissing(academy, project).length) deliverProject(academy, project, false);
    // Sin repintar: este change llega al salir del campo, a veces por pulsar «Marcar como entregado», y
    // sustituir el formulario en ese momento haría que el navegador perdiera el clic
    saveAcademy();
    updateUrlField(id, el);
    return;
  } else return;
  saveAcademy();
  repaint();
}

/** Pinta en su sitio el resultado de guardar un enlace: error, marca de inválido, enlace guardado y estado. */
function updateUrlField(projectId, input) {
  const kind = input.dataset.paUrl;
  const error = urlErrors.find((e) => e.project === projectId && e.kind === kind);
  if (error) input.setAttribute("aria-invalid", "true");
  else input.removeAttribute("aria-invalid");
  const box = $(`#pa-${kind}-error`);
  if (box) box.textContent = error ? `${error.problem} No se ha guardado.` : "";
  const saved = root().querySelector(`[data-pa-saved="${kind}"]`);
  if (saved) saved.innerHTML = savedLink(projectOf(academy, projectId)[kind]);
  const project = index.projects.get(projectId);
  if (!project) return;
  // Estado, insignia y botón de entrega, cambiando atributos y texto: el botón sigue en su sitio (un clic en
  // curso no se pierde)
  const status = projectStatus(academy, project);
  const badge = root().querySelector(".pa-hero .pa-badge");
  if (badge) badge.outerHTML = projectBadge(status);
  const mode = status === "delivered" ? "reopen" : "deliver";
  const button = root().querySelector("[data-deliver]");
  if (button && button.dataset.deliver !== mode) {
    button.dataset.deliver = mode;
    button.className = DELIVER_BUTTON[mode].className;
    button.textContent = DELIVER_BUTTON[mode].text;
  }
  const state = $("#pa-project-state");
  if (state) state.textContent = projectStateText(project);
}

/** Guarda un enlace si ha cambiado. false si no es válido (el error queda en urlErrors y se pinta). */
function saveUrl(projectId, input) {
  const kind = input.dataset.paUrl;
  urlErrors = urlErrors.filter((e) => !(e.project === projectId && e.kind === kind));
  if (input.value.trim() === projectOf(academy, projectId)[kind]) return true;
  const problem = setProjectUrl(academy, projectId, kind, input.value);
  if (problem) urlErrors.push({ project: projectId, kind, value: input.value, problem });
  return !problem;
}

function onSubmit(event) {
  const project = event.target.closest("[data-pa-project]");
  if (project) {
    event.preventDefault();
    const item = index.projects.get(project.dataset.paProject);
    if (!item) return;
    // La acción del botón tal como estaba al pulsarlo: el blur del enlace puede cambiarlo antes del submit
    const reopen = (pendingAction ?? project.querySelector("[data-deliver]")?.dataset.deliver) === "reopen";
    pendingAction = null;
    // Un enlace escrito y sin salir del campo (Intro) también cuenta al entregar; reabrir no depende de él
    const urls = [...project.querySelectorAll("[data-pa-url]")];
    const urlsOk = urls.map((input) => saveUrl(item.id, input)).every(Boolean);
    for (const input of urls) updateUrlField(item.id, input); // que el repintado no conserve marcas viejas
    const missing = reopen ? deliverProject(academy, item, false) : urlsOk ? deliverProject(academy, item, true) : ["Corrige los enlaces marcados."];
    saveAcademy();
    repaint();
    const state = $("#pa-project-state");
    if (state && missing.length) state.textContent = `Aún no se puede entregar. ${missing.join(" ")}`;
    state?.focus();
    return;
  }
  const form = event.target.closest("[data-pa-quiz]");
  if (!form) return;
  event.preventDefault();
  const id = form.dataset.paQuiz;
  const lesson = index.lessons.get(id);
  const test = index.catalog.modules.find((m) => m.test?.id === id)?.test;
  const questions = lesson?.quiz ?? test?.questions;
  if (!questions) return;
  const chosen = questions.map((_, n) => {
    const input = form.querySelector(`input[name="q-${n}"]:checked`);
    return input ? Number(input.value) : null;
  });
  const grade = gradeQuiz(questions, chosen);
  recordQuiz(academy, id, grade.score);
  saveAcademy();
  lastGrade = { id, chosen, grade, route: location.hash.split("#")[1] };
  repaint();
  root().querySelector(`#pa-result-${CSS.escape(id)}`)?.focus();
}

let pendingNote = null;
/** Acción del botón de entrega en el momento de pulsarlo (antes de que el blur de un enlace lo actualice). */
let pendingAction = null;
function rememberAction(event) {
  if (event.type === "keydown" && event.key !== "Enter" && event.key !== " ") return;
  // Solo cuenta si se pulsa el propio botón; cualquier otra pulsación borra lo recordado
  pendingAction = event.target.closest?.("[data-deliver]")?.dataset.deliver ?? null;
}

/** Guarda ya la nota que se está escribiendo (al salir del campo o de la lección). */
function flushNote() {
  clearTimeout(noteTimer);
  if (!pendingNote) return;
  const { lesson, text } = pendingNote;
  pendingNote = null;
  if (noteOf(academy, lesson) === text) return;
  setNote(academy, lesson, text);
  const where = saveAcademy();
  const state = $("#pa-note-state");
  if (state)
    state.textContent =
      where === "memory"
        ? "No se ha podido guardar en este navegador (almacenamiento lleno o bloqueado). Copia la nota o inicia sesión para no perderla."
        : "Nota guardada.";
}

function onInput(event) {
  if (event.target.id !== "pa-note") return;
  pendingNote = { lesson: event.target.dataset.lesson, text: event.target.value };
  clearTimeout(noteTimer);
  $("#pa-note-state").textContent = "";
  noteTimer = setTimeout(flushNote, NOTE_DELAY_MS);
}

/* ---------- Entrada ---------- */

let listening = false;

/** Muestra la Academia de programación en la ruta `hash`. */
export function openAcademy(hash, { moveFocus = true } = {}) {
  if (!listening) {
    const view = root();
    view.addEventListener("click", onClick);
    view.addEventListener("submit", onSubmit);
    view.addEventListener("input", onInput);
    view.addEventListener("change", onChange);
    view.addEventListener("pointerdown", rememberAction, true);
    view.addEventListener("keydown", rememberAction, true);
    window.addEventListener("pagehide", flushNote);
    view.addEventListener("focusout", (event) => {
      if (event.target.id === "pa-note") flushNote();
    });
    onAcademyMerged(repaint); // lo que llega de la cuenta (otro dispositivo)
    listening = true;
  }
  flushNote(); // la nota de la lección anterior no se pierde al cambiar de página
  urlErrors = [];
  return render(hash, { focus: moveFocus });
}

/** Repinta si está a la vista. */
export function refreshAcademy() {
  repaint();
}
