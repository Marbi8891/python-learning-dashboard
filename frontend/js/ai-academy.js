/* AI Academy (#/ai-academy): curso de inteligencia artificial con Python.
   El contenido está en data/ai-academy/course.json; el progreso, en ai-academy-store.js.
   Todo funciona sin servicios de pago: las prácticas usan librerías libres y modelos locales.
   La vista la pinta showPage() de app.js con renderAIAcademy(); aquí solo se atienden los botones. */

import { escapeHtml } from "./markdown.js";
import { focusSelector, keepForms } from "./form-keep.js";
import { PASS_SCORE, isUnitDone, setUnitQuizScore, toggleUnit, unitQuizScore } from "./ai-academy-data.js";
import { aiAcademy, onAIAcademyMerged, saveAIAcademy } from "./ai-academy-store.js";

export const AI_ACADEMY_ROUTE = "#/ai-academy";
const COURSE_URL = "data/ai-academy/course.json";
const SITE = "Python Learning Dashboard";
const $ = (selector) => document.querySelector(selector);
let course = null;
let loadError = null;

const list = (items) => items.map((item) => `<li>${escapeHtml(item)}</li>`).join("");
const unitLink = (unit) => `${AI_ACADEMY_ROUTE}/${unit.id}`;
const pad = (n) => String(n).padStart(2, "0");

// Solo cuentan las unidades del curso: el documento puede traer otras de una versión más nueva
const doneCount = () => course.units.filter((unit) => isUnitDone(aiAcademy, unit.id)).length;
const progress = () => Math.round((doneCount() / course.units.length) * 100);

function unitFromHash(hash) {
  const match = hash.match(/^#\/ai-academy\/(unidad-\d{2})$/);
  if (!match) return { unit: null, missing: hash.startsWith(`${AI_ACADEMY_ROUTE}/`) };
  const unit = course.units.find((item) => item.id === match[1]);
  return { unit, missing: !unit };
}

function header() {
  const pct = progress();
  const hours = course.units.length * course.hoursPerUnit;
  return `<header class="aia-hero"><p class="eyebrow">AI Academy · gratis y en local</p><h1 id="ai-academy-title" tabindex="-1">${escapeHtml(course.title)}</h1><p class="aia-lead">${escapeHtml(course.subtitle)}</p><ul class="aia-stats"><li><strong>${course.units.length}</strong> unidades</li><li><strong>${hours}</strong> horas orientativas</li><li><strong>0 €</strong> sin APIs de pago</li></ul><div class="aia-progress" role="progressbar" aria-label="Progreso de AI Academy" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><span data-meter="${pct}"></span></div><p class="aia-progress-label">${doneCount()} de ${course.units.length} unidades completadas · ${pct}%</p></header>`;
}

function catalog() {
  const units = course.units
    .map((unit) => {
      const done = isUnitDone(aiAcademy, unit.id);
      return `<li><a class="aia-unit${done ? " is-done" : ""}" href="${unitLink(unit)}"><span class="aia-unit__n" aria-hidden="true">${pad(unit.number)}</span><span class="aia-unit__main"><strong>${escapeHtml(unit.title)}</strong><small>${escapeHtml(unit.goal)}</small></span><span class="aia-unit__state">${done ? "Completada" : "Ver unidad"}</span></a></li>`;
    })
    .join("");
  const links = course.bibliography
    .map((item) => `<li><a href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(item.title)}</a></li>`)
    .join("");
  return `${header()}<section class="aia-section" aria-labelledby="aia-req"><h2 id="aia-req">Antes de empezar</h2><ul>${list(course.requirements)}</ul></section><section class="aia-section" aria-labelledby="aia-env"><h2 id="aia-env">Entorno de prácticas</h2><ul>${list(course.environment)}</ul><p class="aia-note">Esta web no envía tus datos a ningún servicio de IA: las prácticas se hacen en tu ordenador con herramientas libres.</p></section><section class="aia-section" aria-labelledby="aia-plan"><h2 id="aia-plan">Plan de estudios</h2><p class="aia-note">Cada unidad tiene contenidos, prácticas, entregables y un cuestionario de ${course.units[0].quiz.length} preguntas. El progreso se guarda en este navegador y, si inicias sesión, también en tu cuenta.</p><ol class="aia-units">${units}</ol></section><section class="aia-section" aria-labelledby="aia-bib"><h2 id="aia-bib">Documentación gratuita</h2><ul>${links}</ul></section>`;
}

function unitPage(unit) {
  const score = unitQuizScore(aiAcademy, unit.id);
  const done = isUnitDone(aiAcademy, unit.id);
  const total = course.units.length;
  const prev = unit.number > 1 ? unitLink(course.units[unit.number - 2]) : AI_ACADEMY_ROUTE;
  const next = unit.number < total ? unitLink(course.units[unit.number]) : AI_ACADEMY_ROUTE;
  const quiz = unit.quiz
    .map(
      (q, i) =>
        `<fieldset><legend>${i + 1}. ${escapeHtml(q.question)}</legend>${q.options.map((option, j) => `<label><input type="radio" id="aia-q-${i}-${j}" name="aia-q-${i}" value="${j}"> ${escapeHtml(option)}</label>`).join("")}</fieldset>`,
    )
    .join("");
  return `<nav class="aia-breadcrumb" aria-label="Ruta"><a href="${AI_ACADEMY_ROUTE}">← Volver a AI Academy</a><span>Unidad ${unit.number} de ${total}</span></nav><article class="aia-detail"><p class="eyebrow">Unidad ${pad(unit.number)} · ${course.hoursPerUnit} horas orientativas</p><h1 id="ai-academy-title" tabindex="-1">${escapeHtml(unit.title)}</h1><p class="aia-lead">${escapeHtml(unit.goal)}</p><section><h2>Contenidos</h2><ul>${list(unit.topics)}</ul></section><section><h2>Prácticas</h2><ol>${list(unit.labs)}</ol></section><section><h2>Entregables</h2><ul>${list(unit.deliverables)}</ul></section><section><h2>Documentación</h2><ul>${list(unit.resources)}</ul></section><section class="aia-quiz"><h2>Comprueba lo aprendido</h2><p>Responde a las ${unit.quiz.length} preguntas. Necesitas al menos ${PASS_SCORE} aciertos para superar la unidad.</p><form id="aia-quiz-${unit.id}" class="aia-quiz-form">${quiz}<button class="btn btn--primary" type="button" data-aia-action="quiz" data-unit="${unit.id}">Corregir cuestionario</button><p class="aia-quiz-result" role="status">${score === undefined ? "" : `Último resultado: ${score}/${unit.quiz.length}`}</p></form></section><div class="aia-complete"><span>${done ? "Unidad completada" : "Completa la unidad al superar el cuestionario"}</span><button class="btn ${done ? "btn--ghost" : "btn--success"}" type="button" data-aia-action="complete" data-unit="${unit.id}"${!done && (score ?? 0) < PASS_SCORE ? " disabled" : ""}>${done ? "Marcar como pendiente" : "Marcar unidad como completada"}</button></div><nav class="aia-pager" aria-label="Unidades"><a href="${prev}">${unit.number > 1 ? "← Unidad anterior" : "← Volver al curso"}</a><a href="${next}">${unit.number < total ? "Unidad siguiente →" : "Volver al curso"}</a></nav></article>`;
}

/** HTML de la vista para la ruta (#/ai-academy o #/ai-academy/unidad-NN). */
export function renderAIAcademy(hash) {
  if (!course) {
    return `<h1 id="ai-academy-title" tabindex="-1">No se pudo cargar AI Academy</h1><p>Comprueba la conexión y vuelve a intentarlo.${loadError ? ` ${escapeHtml(loadError)}` : ""}</p>`;
  }
  const { unit, missing } = unitFromHash(hash);
  if (missing) return `<h1 id="ai-academy-title" tabindex="-1">Unidad no encontrada</h1><p><a href="${AI_ACADEMY_ROUTE}">Volver a AI Academy</a></p>`;
  return unit ? unitPage(unit) : catalog();
}

/** Título de la pestaña para la ruta. */
export function aiAcademyTitle(hash) {
  const unit = course ? unitFromHash(hash).unit : null;
  return unit ? `Unidad ${unit.number} · AI Academy · ${SITE}` : `AI Academy · ${SITE}`;
}

function repaint(focusSelector) {
  $("#ai-academy-view").innerHTML = renderAIAcademy(location.hash);
  if (focusSelector) $(`#ai-academy-view ${focusSelector}`)?.focus();
}

/** Repinta por un cambio que llega de la cuenta sin perder las respuestas aún sin corregir ni el foco
    (el cuestionario es un formulario con id: keepForms lo conserva, igual que en los repintados de app.js). */
function repaintInBackground() {
  const view = $("#ai-academy-view");
  const focused = focusSelector(view);
  keepForms(view, () => {
    view.innerHTML = renderAIAcademy(location.hash);
  });
  if (focused) view.querySelector(focused)?.focus({ preventScroll: true });
}

function onClick(event) {
  const button = event.target.closest("[data-aia-action]");
  if (!button || !course) return;
  const unit = course.units.find((item) => item.id === button.dataset.unit);
  if (!unit) return;
  const result = $("#ai-academy-view .aia-quiz-result");
  if (button.dataset.aiaAction === "quiz") {
    const chosen = unit.quiz.map((_, i) => $(`#ai-academy-view input[name="aia-q-${i}"]:checked`));
    if (chosen.some((input) => !input)) {
      result.textContent = `Responde las ${unit.quiz.length} preguntas antes de corregir.`;
      return;
    }
    const score = chosen.reduce((n, input, i) => n + (Number(input.value) === unit.quiz[i].answer ? 1 : 0), 0);
    setUnitQuizScore(aiAcademy, unit.id, score);
    saveAIAcademy();
    const passed = score >= PASS_SCORE;
    result.textContent = `Resultado: ${score}/${unit.quiz.length}. ${passed ? "Cuestionario superado. Ya puedes marcar la unidad como completada." : `Necesitas al menos ${PASS_SCORE} aciertos. Repasa los contenidos y vuelve a intentarlo.`}`;
    const complete = $('#ai-academy-view [data-aia-action="complete"]');
    if (complete && !isUnitDone(aiAcademy, unit.id)) complete.disabled = !passed;
  } else if (button.dataset.aiaAction === "complete") {
    if (!isUnitDone(aiAcademy, unit.id) && (unitQuizScore(aiAcademy, unit.id) ?? 0) < PASS_SCORE) return;
    toggleUnit(aiAcademy, unit.id);
    saveAIAcademy();
    repaint('[data-aia-action="complete"]');
  }
}

/** Descarga el contenido (una vez) y atiende la vista. Lo llama app.js al cargar la zona. */
export async function initAIAcademy() {
  try {
    const response = await fetch(COURSE_URL);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    course = await response.json();
  } catch (error) {
    loadError = error.message; // la vista lo explica; recargar la página lo vuelve a intentar
  }
  $("#ai-academy-view").addEventListener("click", onClick);
  // El cuestionario se corrige con su botón, nunca enviando el formulario (Intro en un campo)
  $("#ai-academy-view").addEventListener("submit", (event) => event.preventDefault());
  // La copia de la cuenta puede traer unidades de otro dispositivo: se repinta sin mover el foco
  onAIAcademyMerged(() => {
    if (course && (location.hash === AI_ACADEMY_ROUTE || location.hash.startsWith(`${AI_ACADEMY_ROUTE}/`))) repaintInBackground();
  });
}
