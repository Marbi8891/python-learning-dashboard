/* Milo, el tutor IA, dentro del panel del asistente de cada lección.

   - Solo aparece si el servidor ofrece la IA (/health → ai) y la comprueba con sesión iniciada.
     Sin servidor, sin IA o sin conexión, el resto del asistente funciona igual que siempre.
   - El código solo viaja si el alumno marca la casilla (o pulsa «Revisar mi código», que lo dice).
   - Las respuestas se pintan con el Markdown seguro (escapa todo el HTML) y llevan la etiqueta
     «Milo · IA · no es la corrección oficial»: nunca cambian el progreso.
   - Las pistas son progresivas (1, 2 y 3) y el botón dice cuál toca.
   - Cada respuesta se puede valorar una vez («¿Te ha ayudado?»); no se guarda quién valora. */

import { escapeHtml, renderMarkdown } from "../markdown.js";
import { lastRunError } from "../console.js";
import { language, t } from "../i18n.js";
import { state, subscribe } from "../store.js";
import { aiOffered, aiStatus, askAi, sendFeedback } from "./ai-api.js";
import {
  buildRequest,
  createConversation,
  errorText,
  feedbackBody,
  hintButtonLabel,
  MAX_HINT_LEVEL,
  remember,
  STATUS_TEXT,
} from "./ai-logic.js";

const $ = (selector) => document.querySelector(selector);
const ASKED = {
  chat: null, // se muestra la pregunta
  hint: null, // se muestra «Pedir pista (n de 3)»
  "explain-error": "Explicar mi error",
  "review-code": "Revisar mi código",
};

let addMessage = () => null;
let lessonSlug = null;
let conversation = createConversation();
let pending = null;
let status = "checking";

function setBusy(busy) {
  const form = $("#assistant-ai-form");
  const focused = document.activeElement;
  $("#assistant-messages").setAttribute("aria-busy", String(busy));
  for (const control of form.elements) control.disabled = busy || status !== "available";
  // Un control desactivado pierde el foco (y Escape dejaría de cerrar el panel): pasa a la
  // conversación, que es donde aparece la respuesta
  if (focused?.disabled && form.contains(focused)) $("#assistant-messages").focus();
}

/** El botón de pista dice cuál es la siguiente (1, 2 o 3 de 3). */
function updateHintButton() {
  const button = $('#assistant-ai-form button[data-mode="hint"]');
  if (button) button.textContent = t(hintButtonLabel(conversation));
}

/** «¿Te ha ayudado?» bajo una respuesta. Se puede valorar una sola vez. */
function feedbackControls(result) {
  const body = (helpful) => feedbackBody(result, helpful);
  if (!body(true)) return null;
  const box = document.createElement("div");
  box.className = "assistant__ai-feedback";
  box.innerHTML = `<span>${escapeHtml(t("¿Te ha ayudado?"))}</span>
    <button type="button" class="btn btn--ghost" data-helpful="true" aria-pressed="false">${escapeHtml(t("Sí"))}</button>
    <button type="button" class="btn btn--ghost" data-helpful="false" aria-pressed="false">${escapeHtml(t("No"))}</button>
    <span class="assistant__ai-feedback-note" role="status"></span>`;
  box.addEventListener("click", async (event) => {
    const button = event.target.closest("button[data-helpful]");
    if (!button) return;
    const buttons = box.querySelectorAll("button");
    const note = box.querySelector(".assistant__ai-feedback-note");
    for (const each of buttons) each.disabled = true;
    try {
      await sendFeedback(body(button.dataset.helpful === "true"));
      button.setAttribute("aria-pressed", "true");
      note.textContent = t("Gracias: nos ayuda a mejorar a Milo.");
    } catch (error) {
      if (error?.status === 409) {
        note.textContent = t("Ya has valorado esta respuesta.");
      } else {
        note.textContent = t("No se ha podido guardar la valoración.");
        for (const each of buttons) each.disabled = false;
      }
    }
  });
  return box;
}

function setStatus(next) {
  status = next;
  const box = $("#assistant-ai-status");
  box.textContent = STATUS_TEXT[next];
  box.dataset.state = next;
  $("#assistant-ai-retry").hidden = !["unavailable", "error"].includes(next);
  setBusy(Boolean(pending));
}

/** Vuelve a mirar si el tutor está disponible (al abrir el panel, al iniciar sesión, Reintentar). */
export async function refreshAiPanel() {
  const section = $("#assistant-ai");
  if (!section) return;
  if (!(await aiOffered())) {
    section.hidden = true;
    return;
  }
  section.hidden = false;
  if (!state.user) {
    setStatus("login");
    return;
  }
  setStatus("checking");
  const result = await aiStatus();
  if (result === "off") section.hidden = true;
  else setStatus(result);
}

/** Lección nueva: se cancela la pregunta en curso y se empieza otra conversación. */
export function setAiLesson(lesson) {
  pending?.abort();
  pending = null;
  lessonSlug = lesson.slug;
  conversation = createConversation();
  if ($("#assistant-ai-form")) {
    setBusy(false);
    updateHintButton();
  }
}

async function ask(mode) {
  if (pending || status !== "available" || !lessonSlug) return;
  const field = $("#assistant-ai-question");
  const { body, problem } = buildRequest(mode, {
    lessonSlug,
    question: field.value,
    code: $("#console-editor")?.value ?? "",
    sendCode: $("#assistant-ai-code").checked,
    error: lastRunError(),
    locale: language,
    conversation,
  });
  if (problem) {
    addMessage(`<p>${escapeHtml(problem)}</p>`, "bot");
    return;
  }
  const asked = mode === "hint" ? hintButtonLabel(conversation) : (ASKED[mode] ?? body.question);
  addMessage(`<p>${escapeHtml(t(asked))}</p>`, "user");
  const reply = addMessage(`<p>${escapeHtml(t("Milo está pensando…"))}</p>`, "bot");
  const controller = new AbortController();
  pending = controller;
  setBusy(true);
  try {
    const result = await askAi(mode, body, controller.signal);
    if (controller.signal.aborted) return; // el alumno cambió de lección
    reply.classList.add("assistant__msg--ai");
    const badge = t("Milo · IA · no es la corrección oficial");
    const level = mode === "hint" ? `<p class="assistant__ai-level">${escapeHtml(t(`Pista ${body.hint_level} de ${MAX_HINT_LEVEL}`))}</p>` : "";
    reply.innerHTML = `<p class="assistant__ai-badge">${escapeHtml(badge)}</p>${level}${renderMarkdown(result.answer)}`;
    const controls = feedbackControls(result);
    if (controls) reply.append(controls);
    remember(conversation, mode, body.question ?? "", result.answer);
    if (mode === "hint") updateHintButton();
    if (mode === "chat") field.value = "";
  } catch (error) {
    if (controller.signal.aborted && pending !== controller) return;
    reply.innerHTML = `<p>${escapeHtml(errorText(error))}</p>`;
    if (error?.status === 401) setStatus("login");
    else if (error?.status === 503 || error?.status === 404) setStatus("unavailable");
  } finally {
    if (pending === controller) {
      pending = null;
      setBusy(false);
    }
  }
}

export function initAiPanel({ onMessage }) {
  addMessage = onMessage;
  const form = $("#assistant-ai-form");
  if (!form) return;
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    ask("chat");
  });
  form.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-mode]");
    if (button && button.type === "button") ask(button.dataset.mode);
  });
  $("#assistant-ai-retry").addEventListener("click", () => refreshAiPanel());
  updateHintButton();
  subscribe((change) => {
    if (change.type === "user") refreshAiPanel();
  });
  refreshAiPanel();
}
