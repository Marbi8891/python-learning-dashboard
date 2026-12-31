/* Vistas de las rutas de aprendizaje (DEC-023):

     #/rutas         las rutas que sigues y todas las disponibles
     #/rutas/<id>    una ruta: objetivo, requisitos, pasos en orden y qué falta por publicar

   Solo lee: el progreso sale de los almacenes de cada curso, con sus propias funciones y criterios. */

import { indexCatalog, roadmapProgress } from "../academy/academy-data.js";
import { academy, onAcademyMerged } from "../academy/academy-store.js";
import { aiCourseById, aiCourseLessons } from "../ai-academy-data.js";
import { AI_LESSONS } from "../ai-academy-lessons.js";
import { doneCount } from "../ai-academy-progress.js";
import { aiAcademy, onAIAcademyMerged } from "../ai-academy-store.js";
import { courseState } from "../course-store.js";
import { isWeekDone } from "../cybersecurity-data.js";
import { cyber, onCyberMerged } from "../cybersecurity-store.js";
import { courseSummary } from "../excel/progress.js";
import { focusSelector } from "../form-keep.js";
import { learning, loadLearningContent, onLearningChange } from "../learn/learn-store.js";
import { allStats, quizResult } from "../learn/mastery.js";
import { completedCount } from "../lesson-progress.js";
import { escapeHtml } from "../markdown.js";
import { notFoundHtml } from "../not-found.js";
import { examsPassed } from "../pcap-store.js";
import { state, subscribe } from "../store.js";
import { followedPaths, isFollowing, LEARNING_PATHS, measuresOf, pathById, pathProgress, setFollowing, STEP_KINDS } from "./paths-data.js";
import { onPathsMerged, paths, savePaths } from "./paths-store.js";

const BASE = "#/rutas";
const SITE = "Python Learning Dashboard";
const POO_FINAL = "poo-final"; // id de la evaluación final en el documento `learn` (FINAL_ID de poo-view.js)
const root = () => document.querySelector("#paths-view");
const isHere = () => location.hash === BASE || location.hash.startsWith(`${BASE}/`);

/* ---------- Medidas: { done, total, unit } con los datos y criterios de cada curso ---------- */

const files = new Map();
function getJson(url) {
  if (!files.has(url)) {
    const loading = fetch(url).then((response) => {
      if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
      return response.json();
    });
    loading.catch(() => files.delete(url)); // se reintenta la próxima vez
    files.set(url, loading);
  }
  return files.get(url);
}
const lessonsOf = (data) => data.modules.flatMap((module) => module.lessons);

const MEASURES = {
  concepts: async () => {
    const stats = [...allStats(await loadLearningContent(), learning).values()];
    return { done: stats.filter((s) => s.status === "dominado").length, total: stats.length, unit: "conceptos dominados" };
  },
  "poo-final": () => ({ done: quizResult(learning, POO_FINAL)?.passedAt ? 1 : 0, total: 1, unit: "evaluación superada" }),
  "pcap-lessons": async () => {
    const lessons = lessonsOf(await getJson("data/lessons.json"));
    return { done: lessons.filter((lesson) => state.completed.has(lesson.slug)).length, total: lessons.length, unit: "lecciones" };
  },
  "pcap-exam": () => ({ done: Math.min(1, examsPassed()), total: 1, unit: "simulacro aprobado" }),
  course: async (id) => {
    const order = lessonsOf(await getJson(`data/courses/${id}/lessons.json`)).map((lesson) => lesson.slug);
    return { done: completedCount(courseState(id), order), total: order.length, unit: "lecciones" };
  },
  excel: async () => {
    const [lessons, bank] = await Promise.all([getJson("data/academia/excel/lessons.json"), getJson("data/academia/excel/bank.json")]);
    const summary = courseSummary(lessonsOf(lessons), bank, courseState("excel"));
    return { done: summary.passed, total: summary.units, unit: "unidades superadas" };
  },
  cyber: async () => {
    const { weeks } = await getJson("data/cybersecurity/course.json");
    return { done: weeks.filter((week) => isWeekDone(cyber, week.id)).length, total: weeks.length, unit: "semanas" };
  },
  academy: async (id) => {
    const index = indexCatalog(await getJson("data/academia/programming.json"));
    const progress = roadmapProgress(academy, index, index.roadmaps.get(id));
    return { done: progress.lessonsDone, total: progress.lessons, unit: "lecciones publicadas" };
  },
  ai: (id) => {
    // Solo las lecciones escritas: marcar un tema del temario que aún no tiene contenido no cuenta
    const ids = aiCourseLessons(aiCourseById(id)).map((lesson) => lesson.id).filter((lesson) => AI_LESSONS[lesson]);
    return { done: doneCount(aiAcademy, ids), total: ids.length, unit: "lecciones" };
  },
};

async function measure(list) {
  const entries = await Promise.all(
    measuresOf(list).map(async (key) => {
      const [name, arg] = key.split(":");
      try {
        return [key, await MEASURES[name](arg)];
      } catch (error) {
        console.warn(`Rutas: no se pudo medir «${key}»:`, error?.message ?? error);
        return [key, null];
      }
    }),
  );
  return new Map(entries);
}

/* ---------- Piezas ---------- */

const STATUS = { done: "Hecho", started: "En curso", todo: "Pendiente", unknown: "Sin datos", guide: "Consulta" };

function meter(value, label) {
  const percent = Math.round((value.done / value.total) * 100);
  return `<span class="meter" role="progressbar" aria-label="${escapeHtml(label)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${percent}"><span class="meter__fill" data-meter="${percent}"></span></span>`;
}

const summaryText = (progress) =>
  progress.known
    ? progress.complete
      ? "Ruta terminada"
      : `${progress.done} de ${progress.total} pasos hechos`
    : "No se pudo leer todo el progreso. Comprueba la conexión y recarga.";

const followButton = (path) => {
  const active = isFollowing(paths, path.id);
  return `<button class="btn ${active ? "btn--ghost" : "btn--primary"}" type="button" data-path-follow="${path.id}">${active ? "Dejar esta ruta" : "Seguir esta ruta"}<span class="visually-hidden"> ${escapeHtml(path.title)}</span></button>`;
};

function card(path, measures) {
  const progress = pathProgress(path, measures);
  return `
    <li class="path-card" data-following="${isFollowing(paths, path.id)}">
      <h3><a href="${BASE}/${path.id}">${escapeHtml(path.title)}</a></h3>
      <p>${escapeHtml(path.goal)}</p>
      <p class="path-card__meta">${escapeHtml(path.level)} · ${progress.total} ${progress.total === 1 ? "paso" : "pasos"}</p>
      <p class="path-card__progress">${summaryText(progress)}</p>
      <div class="path-card__actions">
        ${followButton(path)}
        ${isFollowing(paths, path.id) && progress.next ? `<a class="btn btn--primary" href="${progress.next.href}">Continuar: ${escapeHtml(progress.next.title)}</a>` : ""}
      </div>
    </li>`;
}

function renderIndex(measures) {
  const mine = followedPaths(paths);
  const rest = LEARNING_PATHS.filter((path) => !mine.includes(path));
  const list = (items) => `<ul class="path-grid">${items.map((path) => card(path, measures)).join("")}</ul>`;
  return `
    <header class="course-hero">
      <p class="eyebrow">Itinerarios</p>
      <h1 class="course-hero__title" id="paths-title" tabindex="-1">Rutas de <em>aprendizaje</em></h1>
      <p class="course-hero__lead">Cada ruta ordena cursos de la plataforma hacia un objetivo. Puedes seguir varias, o ninguna:
        todos los cursos siguen abiertos y lo que hagas cuenta en todas las rutas que los usen.</p>
    </header>
    ${mine.length ? `<section class="course-section" aria-labelledby="paths-mine"><h2 class="section-title" id="paths-mine">Mis rutas</h2>${list(mine)}</section>` : ""}
    ${rest.length ? `<section class="course-section" aria-labelledby="paths-all"><h2 class="section-title" id="paths-all">${mine.length ? "Otras rutas" : "Rutas disponibles"}</h2>${list(rest)}</section>` : ""}`;
}

function stepHtml(step) {
  const measured = step.value
    ? `<p class="path-step__value">${step.value.done} de ${step.value.total} ${escapeHtml(step.value.unit)}</p>${meter(step.value, `Progreso de ${step.title}`)}`
    : "";
  return `
    <li class="path-step" data-status="${step.status}">
      <div class="path-step__head"><h3><a href="${step.href}">${escapeHtml(step.title)}</a></h3><span class="path-badge" data-status="${step.status}">${STATUS[step.status]}</span></div>
      <p class="path-step__kind">${STEP_KINDS[step.kind]}${step.criterion ? ` · Hecho cuando: ${escapeHtml(step.criterion)}` : " · No cuenta para terminar la ruta"}</p>
      ${measured}
    </li>`;
}

function renderPath(path, measures) {
  const progress = pathProgress(path, measures);
  const fact = (label, text) => `<div><dt>${label}</dt><dd>${text}</dd></div>`;
  return `
    <p class="daw-crumb"><a href="${BASE}">Rutas de aprendizaje</a></p>
    <header class="course-hero">
      <p class="eyebrow">Ruta</p>
      <h1 class="course-hero__title" id="paths-title" tabindex="-1">${escapeHtml(path.title)}</h1>
      <p class="course-hero__lead">${escapeHtml(path.goal)}</p>
      <p class="path-summary" role="status">${summaryText(progress)}</p>
      <div class="course-hero__cta">
        ${followButton(path)}
        ${progress.next ? `<a class="btn ${isFollowing(paths, path.id) ? "btn--primary" : "btn--ghost"}" href="${progress.next.href}">Siguiente paso: ${escapeHtml(progress.next.title)}</a>` : ""}
      </div>
    </header>
    <section class="course-section" aria-labelledby="path-about">
      <h2 class="section-title" id="path-about">Sobre esta ruta</h2>
      <dl class="path-facts">
        ${fact("Nivel", escapeHtml(path.level))}
        ${fact("Antes de empezar", escapeHtml(path.entry))}
        ${fact("Duración", escapeHtml(path.duration ?? "Todavía sin estimar"))}
        ${fact("Qué aprenderás", escapeHtml(path.skills.join(", ")))}
        ${fact("Se termina", `${progress.total === 1 ? "Con su paso hecho" : `Con los ${progress.total} pasos que se miden hechos`}`)}
        ${fact("Certificado", path.certificate ? `<a href="${path.certificate.href}">${escapeHtml(path.certificate.label)}</a>` : "Esta ruta no tiene certificado")}
      </dl>
    </section>
    <section class="course-section" aria-labelledby="path-steps">
      <h2 class="section-title" id="path-steps">Pasos, en el orden recomendado</h2>
      <ol class="path-steps">${progress.steps.map(stepHtml).join("")}</ol>
      <p class="path-note">El progreso es el de cada curso, que se guarda como siempre: seguir una ruta no suma XP ni lo duplica.</p>
    </section>
    ${
      path.missing.length
        ? `<section class="course-section" aria-labelledby="path-missing"><h2 class="section-title" id="path-missing">Qué falta por publicar</h2><ul>${path.missing.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul></section>`
        : ""
    }`;
}

/* ---------- Pintado y eventos ---------- */

let turn = 0; // solo pinta la última petición: las medidas pueden llegar desordenadas

async function render({ focus = false } = {}) {
  const mine = ++turn;
  const route = location.hash;
  const id = route.slice(BASE.length + 1);
  const path = id ? pathById(id) : null;
  if (id && !path) {
    root().innerHTML = notFoundHtml({ titleId: "paths-title", route, what: "esta ruta", back: { href: BASE, label: "Ver las rutas de aprendizaje" } });
  } else {
    if (!root().querySelector("#paths-title")) root().innerHTML = `<p class="empty-state" id="paths-title" tabindex="-1">Cargando las rutas…</p>`;
    const measures = await measure(path ? [path] : LEARNING_PATHS);
    if (mine !== turn || location.hash !== route) return;
    const focused = focusSelector(root());
    root().innerHTML = path ? renderPath(path, measures) : renderIndex(measures);
    if (focused && !focus) root().querySelector(focused)?.focus({ preventScroll: true });
  }
  document.title = `${path ? `${path.title} · ` : ""}Rutas de aprendizaje · ${SITE}`;
  if (focus) root().querySelector("#paths-title")?.focus();
}

export function openPaths({ moveFocus = true } = {}) {
  return render({ focus: moveFocus });
}

/** Repinta si se está viendo (progreso nuevo de la cuenta), sin mover el foco. */
export function refreshPaths() {
  if (isHere()) render();
}

export function initPaths() {
  root().addEventListener("click", (event) => {
    const button = event.target.closest("[data-path-follow]");
    if (!button) return;
    const id = button.dataset.pathFollow;
    if (!setFollowing(paths, id, !isFollowing(paths, id))) return;
    savePaths();
    render(); // el botón conserva el foco aunque la tarjeta cambie de sección
  });
  for (const on of [onPathsMerged, onAcademyMerged, onAIAcademyMerged, onCyberMerged, onLearningChange]) on(refreshPaths);
  subscribe(refreshPaths);
}
