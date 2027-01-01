/* Zona de examen PCAP: panel de preparación, simulacro cronometrado, práctica por bloque y fichas.
   Rutas: #/pcap · #/pcap/simulacro · #/pcap/practica/<bloque> · #/pcap/fichas[/<bloque>] */

import { locale } from "./i18n.js";
import hljs from "../vendor/highlight/core.min.js";
import { recordPcap } from "./game.js";
import { escapeHtml, renderInline } from "./markdown.js";
import { notFoundHtml } from "./not-found.js";
import { blockStats, dueIds, enoughEvidence, isoDay, MIN_EVIDENCE, pcap, readiness, recordAnswer, review, savePcap } from "./pcap-store.js";
import { state as progress } from "./store.js";
import { canVerify, refreshVerified, startVerifiedExam, submitVerifiedExam, verifiedLine, verifiedSummary } from "./verified.js";
import { releaseStatusMarkup } from "./course-release.js";

const DATA_URL = "data/pcap.json";
const PRACTICE_SIZE = 10;
const READY = { readiness: 80, blockRate: 0.6, blockAnswered: 5, lastExam: 75 };
const MASTERED = { answered: 10, rate: 0.9 };
const REVIEW_SIZE = 15;
const OUT_OF_EXAM = "especializacion"; // módulo «Después del PCAP»: no cuenta para el plan

const $ = (selector) => document.querySelector(selector);
const root = () => $("#pcap-view");

let data = null;
let loading = null;
let lessonsByBlock = {};
let lessonTitles = {};
let examLessons = []; // lecciones que entran en el examen, en orden
let session = null; // simulacro, práctica o fichas en curso
let ticker = null;

/* ---------- Utilidades ---------- */

const t = (value) => (typeof value === "string" ? value : value[pcap.lang]);
const md = (text) => renderInline(text);
const block = (slug) => data.exam.blocks.find((b) => b.slug === slug);
const same = (a, b) => a.length === b.length && a.every((x) => b.includes(x));
const pad = (n) => String(n).padStart(2, "0");
const clock = (seconds) => `${pad(Math.floor(seconds / 60))}:${pad(Math.max(0, seconds) % 60)}`;
const percent = (value) => `${Math.round(value * 100)} %`;

function shuffle(list) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function code(source) {
  if (!source) return "";
  const html = hljs.highlight(source, { language: "python" }).value;
  return `<pre class="quiz__code" tabindex="0" aria-label="Código"><code>${html}</code></pre>`;
}

function langSwitch() {
  return `
    <fieldset class="lang-switch">
      <legend>Idioma de las preguntas</legend>
      <label><input type="radio" name="pcap-lang" value="es"${pcap.lang === "es" ? " checked" : ""}> Español</label>
      <label><input type="radio" name="pcap-lang" value="en"${pcap.lang === "en" ? " checked" : ""}> English (como el examen)</label>
    </fieldset>`;
}

function meter(value, label, gold = false) {
  const pct = Math.round((value ?? 0) * 100);
  return `<span class="meter${gold ? " meter--gold" : ""}" role="progressbar" aria-label="${escapeHtml(label)}"
    aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><span class="meter__fill" data-meter="${pct}"></span></span>`;
}

/* ---------- Preparación y logros ---------- */

function status() {
  const stats = blockStats(data.questions, data.exam.blocks);
  const score = readiness(stats, data.exam.blocks);
  const lastExam = pcap.exams.at(-1);
  const weak = data.exam.blocks.filter(
    (b) => stats[b.slug].answered < READY.blockAnswered || stats[b.slug].rate < READY.blockRate,
  );
  const ready = score >= READY.readiness && !weak.length && lastExam?.score >= READY.lastExam;
  return { stats, score, lastExam, weak, ready };
}

/** Actualiza los indicadores que usan los logros y avisa a la gamificación. */
function commit(events = []) {
  const { stats, ready } = status();
  pcap.flags.mastered ||= data.exam.blocks.some(
    (b) => stats[b.slug].answered >= MASTERED.answered && stats[b.slug].rate >= MASTERED.rate,
  );
  pcap.flags.ready ||= ready;
  pcap.flags.allCards ||= data.cards.every((card) => pcap.known.includes(card.id));
  savePcap();
  recordPcap(events);
}

/* ---------- Panel ---------- */

const DAY_MS = 86_400_000;
const longDate = (day) => new Date(`${day}T00:00`).toLocaleDateString(locale, { day: "numeric", month: "long", year: "numeric" });

function renderToday() {
  const questions = dueQuestions().length;
  const cards = dueCards().length;
  return `
    <section class="course-section" aria-labelledby="pcap-today-title">
      <h2 class="section-title" id="pcap-today-title">Repaso de hoy</h2>
      <ul class="today-list">
        <li class="today"><strong>${questions}</strong><span>${questions === 1 ? "pregunta" : "preguntas"} para repasar</span>
          ${questions ? `<a class="btn btn--primary" href="#/pcap/repaso">Repasar preguntas</a>` : ""}</li>
        <li class="today"><strong>${cards}</strong><span>${cards === 1 ? "ficha" : "fichas"} para repasar</span>
          ${cards ? `<a class="btn btn--ghost" href="#/pcap/fichas/repaso">Repasar fichas</a>` : ""}</li>
      </ul>
      <p class="readiness__note">Repaso espaciado: lo que fallas vuelve al día siguiente y lo que aciertas, cada vez más tarde (1, 3, 7, 14 y 30 días).</p>
    </section>`;
}

function renderPlan(stats) {
  const date = pcap.plan.examDate;
  const form = `
    <form class="plan-form" id="plan-form">
      <label>Fecha de tu examen <input type="date" name="exam-date" min="${isoDay()}" value="${escapeHtml(date ?? "")}" required></label>
      <button class="btn btn--ghost" type="submit">Guardar fecha</button>
      ${date ? `<button class="btn btn--ghost" type="button" data-pcap="clear-date">Quitar fecha</button>` : ""}
    </form>`;
  const section = (body) => `
    <section class="course-section" aria-labelledby="pcap-plan-title">
      <h2 class="section-title" id="pcap-plan-title">Tu plan de estudio</h2>
      ${body}${form}
    </section>`;
  if (!date) return section(`<p class="plan-intro">Pon la fecha de tu examen y te reparto el trabajo por semanas según tus bloques más flojos.</p>`);

  const days = Math.round((new Date(`${date}T00:00`) - new Date(`${isoDay()}T00:00`)) / DAY_MS);
  if (days < 0) return section(`<p class="plan-intro">La fecha (${longDate(date)}) ya ha pasado. Si vas a volver a presentarte, pon la nueva.</p>`);

  const weeks = Math.max(1, Math.ceil(days / 7));
  const pending = examLessons.filter((slug) => !progress.completed.has(slug));
  const perWeek = Math.min(pending.length, Math.ceil(pending.length / weeks));
  // Primero los bloques donde más puntos se pierden: lo que falta por acertar × peso en el examen
  const loss = (b) => (1 - (stats[b.slug].rate ?? 0)) * b.weight;
  const focus = data.exam.blocks.toSorted((a, b) => loss(b) - loss(a)).slice(0, 2);
  const recentExams = pcap.exams.filter((e) => Date.now() - new Date(e.date) < 7 * DAY_MS).length;
  const examTarget = weeks <= 1 ? 2 : weeks <= 3 || !pending.length ? 1 : 0;
  const due = dueQuestions().length + dueCards().length;

  const tasks = [
    pending.length
      ? `Completa <strong>${perWeek} ${perWeek === 1 ? "lección" : "lecciones"}</strong> esta semana (te quedan ${pending.length}). Siguiente: <a href="#/leccion/${pending[0]}">${escapeHtml(lessonTitles[pending[0]])}</a>.`
      : "Has completado todas las lecciones del examen. Céntrate en practicar y en los simulacros.",
    `Practica <strong>${focus.map((b) => `<a href="#/pcap/practica/${b.slug}">${escapeHtml(b.title.es)}</a>`).join(" y ")}</strong>: dos tandas de cada uno. Son los bloques donde más puntos puedes ganar.`,
    `Haz el repaso diario${due ? `: hoy tienes ${due} pendientes` : ""}.`,
    examTarget
      ? `Haz <strong>${examTarget} ${examTarget === 1 ? "simulacro" : "simulacros"}</strong> esta semana (llevas ${recentExams}).`
      : "Los simulacros, cuando termines las lecciones o falten 3 semanas.",
  ];
  return section(`
    <p class="plan-intro">Quedan <strong>${days} ${days === 1 ? "día" : "días"}</strong> para tu examen del ${longDate(date)}. Esta semana:</p>
    <ol class="plan-tasks">${tasks.map((task) => `<li>${task}</li>`).join("")}</ol>`);
}

function renderPanel() {
  const { stats, score, lastExam, weak, ready } = status();
  const advice = ready
    ? "Cumples los criterios: preparación del 80 % o más, todos los bloques por encima del 60 % y el último simulacro con 75 % o más."
    : [
        score < READY.readiness && `sube tu preparación al ${READY.readiness} % (ahora ${score} %)`,
        weak.length && `practica ${weak.map((b) => b.title.es).join(", ")} (mínimo ${READY.blockAnswered} preguntas y 60 % de acierto)`,
        !(lastExam?.score >= READY.lastExam) && `aprueba un simulacro con ${READY.lastExam} % o más`,
      ]
        .filter(Boolean)
        .join("; ");

  const blocks = data.exam.blocks
    .map((b) => {
      const s = stats[b.slug];
      const lesson = lessonsByBlock[b.slug];
      return `
        <li class="block-row">
          <div class="block-row__head">
            <span class="block-row__name">${escapeHtml(b.title.es)}</span>
            <span class="block-row__weight">${b.weight} % del examen</span>
          </div>
          ${meter(s.rate, `Acierto en ${b.title.es}`)}
          <div class="block-row__foot">
            <span>${s.answered ? `${percent(s.rate)} de acierto · ${s.answered} preguntas respondidas` : "Sin datos todavía"}</span>
            <span class="block-row__actions">
              ${lesson ? `<a href="#/leccion/${lesson}">Teoría</a>` : ""}
              <a class="btn btn--ghost" href="#/pcap/practica/${b.slug}">Practicar</a>
            </span>
          </div>
        </li>`;
    })
    .join("");

  const history = pcap.exams
    .slice(-8)
    .reverse()
    .map(
      (e) => `<tr><td>${new Date(e.date).toLocaleDateString(locale, { day: "numeric", month: "short" })}</td>
        <td>${e.score} %</td><td>${e.correct}/${e.total}</td><td>${clock(e.seconds)}</td>
        <td class="${e.score >= data.exam.pass ? "is-pass" : "is-fail"}">${e.score >= data.exam.pass ? "Aprobado" : "No aprobado"}</td></tr>`,

    )
    .join("");

  return `
    <header class="course-hero">
      <p class="eyebrow">Examen ${data.exam.code} · Python Institute</p>
      ${releaseStatusMarkup("in_development")}
      <h1 class="course-hero__title" id="pcap-title" tabindex="-1">Prepara el <em>examen PCAP</em></h1>
      <p class="course-hero__lead">${data.exam.questions} preguntas · ${data.exam.minutes} minutos · ${data.exam.pass} % para aprobar.
        ${data.questions.length} preguntas originales de práctica con el mismo formato y reparto del temario que el examen oficial.</p>
      <div class="course-hero__cta">
        <a class="btn btn--primary btn--lg" href="#/pcap/simulacro">Hacer un simulacro →</a>
        <a class="btn btn--ghost btn--lg" href="#/pcap/fichas">Fichas de repaso</a>
      </div>
      ${langSwitch()}
    </header>

    <section class="course-section" aria-labelledby="pcap-ready-title">
      <h2 class="section-title" id="pcap-ready-title">Tu preparación</h2>
      <div class="readiness" data-ready="${ready}">
        <div class="readiness__score">${enoughEvidence(stats) ? `<strong>${score} %</strong><span>preparación estimada</span>` : `<strong>Sin datos</strong><span>responde al menos el ${MIN_EVIDENCE * 100} % de las preguntas para estimarla</span>`}</div>
        <div class="readiness__text">
          ${meter(score / 100, "Preparación estimada", true)}
          <p><strong>${ready ? "Listo para examinarte." : "Aún no."}</strong> ${ready ? advice : `Para estar listo: ${advice}.`}</p>
          <p class="readiness__note">Es tu acierto en cada bloque ponderado por su peso en el examen y por cuánto del bloque has respondido (cuenta entero a partir de la mitad). Orientativo: no es una predicción oficial.</p>
        </div>
      </div>
      <ul class="block-list">${blocks}</ul>
    </section>

    ${renderToday()}
    ${renderPlan(stats)}

    <section class="course-section" aria-labelledby="pcap-history-title">
      <h2 class="section-title" id="pcap-history-title">Simulacros</h2>
      <p class="verified-line" data-verified="${Boolean(verifiedSummary()?.passed)}">${escapeHtml(verifiedLine())}</p>
      <p class="readiness__note">El historial de abajo se guarda en este navegador: es orientativo. Solo cuenta como verificado lo que corrige el servidor.</p>
      ${
        history
          ? `<div class="table-wrap" tabindex="0" role="region" aria-labelledby="pcap-history-title"><table class="history">
          <thead><tr><th scope="col">Fecha</th><th scope="col">Nota</th><th scope="col">Aciertos</th><th scope="col">Tiempo</th><th scope="col">Resultado</th></tr></thead>
          <tbody>${history}</tbody></table></div>`
          : `<p class="empty-state">Todavía no has hecho ningún simulacro. Cuando domines algún bloque, pruébate con uno completo.</p>`
      }
    </section>`;
}

/** Resultado de un simulacro: corregido por el servidor o solo en este navegador. */
function verifiedBadge(verified, note) {
  const text = verified
    ? "Verificado: el servidor eligió las preguntas, controló el tiempo y puso la nota."
    : "Simulacro local: corregido en este navegador. Es orientativo.";
  return `<p class="verified-badge" data-verified="${verified}">${escapeHtml(text)}</p>${
    note ? `<p class="readiness__note" role="status">${escapeHtml(note)}</p>` : ""
  }`;
}

/* ---------- Pregunta (común a simulacro y práctica) ---------- */

function questionHtml(q, chosen, { number, reveal = false } = {}) {
  const multi = q.answer.length > 1;
  const type = multi ? "checkbox" : "radio";
  // Las de «elige dos» ya lo dicen en el enunciado, como en el examen real
  const limit = multi && !/\((Elige|Choose)/.test(t(q.q))
    ? ` <span class="exam-choose">(${pcap.lang === "en" ? `Choose ${q.answer.length}.` : `Elige ${q.answer.length}.`})</span>`
    : "";
  const result = reveal ? (same(chosen, q.answer) ? "ok" : "ko") : null;
  const options = q.options
    .map(
      (option, i) => `
      <label class="quiz__option"${reveal && q.answer.includes(i) ? ' data-correct="true"' : ""}>
        <input type="${type}" name="pcap-option-${q.id}" value="${i}"${chosen.includes(i) ? " checked" : ""}${reveal ? " disabled" : ""}>
        ${typeof option === "string" ? `<code class="opt-code">${escapeHtml(option)}</code>` : `<span>${md(t(option))}</span>`}
      </label>`,
    )
    .join("");
  return `
    <fieldset class="quiz__q exam-q"${result ? ` data-result="${result}"` : ""} data-limit="${q.answer.length}">
      <legend>${number ? `<span class="quiz__num">${number}</span> ` : ""}${md(t(q.q))}${limit}</legend>
      ${code(q.code)}
      <div class="quiz__options">${options}</div>
      ${
        reveal
          ? `<div class="quiz__feedback" tabindex="-1"><p class="quiz__verdict">${result === "ok" ? "¡Correcto!" : "No es correcta."}</p><p>${md(t(q.explain))}</p>
              ${result === "ko" ? studyLinks(q) : ""}</div>`
          : ""
      }
    </fieldset>`;
}

/** Del fallo a la teoría: la lección que lo explica y una tanda de práctica de su bloque. */
function studyLinks(item) {
  const lesson = lessonTitles[item.lesson];
  return `<p class="study-links">
    ${lesson ? `<a href="#/leccion/${item.lesson}">Repasar la teoría: ${escapeHtml(lesson)}</a>` : ""}
    <a href="#/pcap/practica/${item.block}">Practicar ${escapeHtml(block(item.block).title.es)}</a></p>`;
}

function chosenFrom(form) {
  return [...form.querySelectorAll('input[name^="pcap-option"]:checked')].map((input) => Number(input.value));
}

/* ---------- Simulacro ---------- */

/** Con cuenta, las preguntas, la hora y la nota las pone el servidor (#109). Sin cuenta o si no
    responde, el simulacro es local, como siempre, y se dice en el resultado. */
async function startExam() {
  let verified = null;
  let note = "";
  if (canVerify()) {
    try {
      const exam = await startVerifiedExam();
      const byId = new Map(data.questions.map((q) => [q.id, q]));
      const questions = exam.question_ids.map((id) => byId.get(id));
      if (questions.every(Boolean)) verified = { id: exam.id, questions, deadline: Date.parse(exam.deadline) };
      else note = "El servidor tiene otra versión del banco de preguntas: recarga la página.";
    } catch (error) {
      note = error.message;
    }
  }
  const items =
    verified?.questions ??
    shuffle(data.exam.blocks.flatMap((b) => shuffle(data.questions.filter((q) => q.block === b.slug)).slice(0, b.items)));
  session = {
    kind: "exam",
    items: items.map((q) => ({ q, chosen: [], flagged: false })),
    verified: verified && { id: verified.id },
    note: canVerify() && !verified ? `No se ha podido empezar un simulacro verificado (${note}). Este es local.` : "",
    index: 0,
    started: Date.now(),
    deadline: verified?.deadline ?? Date.now() + data.exam.minutes * 60_000,
    announced: new Set(),
    result: null,
  };
  clearInterval(ticker);
  ticker = setInterval(tick, 1000);
}

function tick() {
  if (session?.kind !== "exam" || session.result) return clearInterval(ticker);
  const left = Math.round((session.deadline - Date.now()) / 1000);
  const timer = $("#exam-timer");
  if (timer) {
    timer.textContent = clock(left);
    timer.dataset.low = String(left <= 300);
  }
  const minutes = Math.ceil(left / 60);
  if ([10, 5, 1].includes(minutes) && !session.announced.has(minutes)) {
    session.announced.add(minutes);
    const live = $("#exam-announce");
    if (live) live.textContent = `Quedan ${minutes} ${minutes === 1 ? "minuto" : "minutos"}.`;
  }
  if (left <= 0) finishExam();
}

async function finishExam() {
  if (session.finishing) return; // el tiempo y el botón a la vez
  session.finishing = true;
  clearInterval(ticker);
  const blocks = {};
  let correct = 0;
  for (const item of session.items) {
    const ok = same(item.chosen, item.q.answer);
    item.ok = ok;
    correct += ok;
    recordAnswer(item.q.id, ok);
    const tally = (blocks[item.q.block] ??= [0, 0]);
    tally[0] += ok;
    tally[1] += 1;
  }
  const total = session.items.length;
  const score = Math.round((correct / total) * 100);
  const seconds = Math.min(Math.round((Date.now() - session.started) / 1000), data.exam.minutes * 60);
  session.result = { date: new Date().toISOString(), correct, total, score, seconds, blocks, verified: false };
  if (session.verified) {
    const answers = Object.fromEntries(session.items.filter((i) => i.chosen.length).map((i) => [i.q.id, i.chosen]));
    try {
      const graded = await submitVerifiedExam(session.verified.id, answers);
      // La nota que cuenta es la del servidor (con el mismo banco, coincide con la de aquí)
      Object.assign(session.result, { correct: graded.correct, total: graded.total, score: graded.score, verified: true });
    } catch (error) {
      session.note = `El servidor no ha podido corregirlo (${error.message}). Queda como simulacro local.`;
    }
  }
  pcap.exams.push(session.result);
  if (pcap.exams.length > 30) pcap.exams.shift();
  commit([`Simulacro terminado: ${score} %${score >= data.exam.pass ? " · ¡aprobado!" : ""}`]);
  if (location.hash.startsWith("#/pcap/simulacro")) render(location.hash, { focus: true });
}

function renderExamIntro() {
  const b = data.exam.blocks.map((x) => `<li>${escapeHtml(x.title.es)}: ${x.items} preguntas (${x.weight} %)</li>`).join("");
  return `
    <header class="profile-hero">
      <p class="eyebrow"><a href="#/pcap">Examen PCAP</a> · Simulacro</p>
      <h1 class="profile-hero__title" id="pcap-title" tabindex="-1">Simulacro de examen</h1>
    </header>
    <section class="course-section exam-intro">
      <ul class="checklist">
        <li>${data.exam.questions} preguntas elegidas al azar con el reparto oficial del temario:</li>
      </ul>
      <ul class="exam-intro__blocks">${b}</ul>
      <ul class="checklist">
        <li>${data.exam.minutes} minutos. Al acabar el tiempo se corrige automáticamente.</li>
        <li>Aprobado con ${data.exam.pass} %. Las de «elige dos» solo cuentan si aciertas las dos.</li>
        <li>Puedes marcar preguntas para revisarlas y moverte entre ellas.</li>
        <li>Las respuestas y explicaciones se muestran al terminar.</li>
        <li>${
          canVerify()
            ? "Con tu cuenta, el servidor elige las preguntas, controla el tiempo y pone la nota: el resultado queda verificado."
            : "Sin cuenta se corrige en este navegador y es orientativo. Inicia sesión para que el servidor lo verifique."
        }</li>
      </ul>
      ${langSwitch()}
      <button class="btn btn--primary btn--lg" type="button" data-pcap="start-exam">Empezar el simulacro</button>
    </section>`;
}

function renderExamQuestion() {
  const item = session.items[session.index];
  const unanswered = session.items.filter((i) => !i.chosen.length).length;
  const left = Math.round((session.deadline - Date.now()) / 1000);
  const grid = session.items
    .map((it, i) => {
      const state = [i === session.index && "current", it.chosen.length && "answered", it.flagged && "flagged"]
        .filter(Boolean)
        .join(" ");
      const label = `Pregunta ${i + 1}${it.chosen.length ? ", respondida" : ""}${it.flagged ? ", marcada" : ""}`;
      return `<li><button type="button" class="exam-grid__item" data-go="${i}" data-state="${state}" aria-label="${label}"${i === session.index ? ' aria-current="step"' : ""}>${i + 1}</button></li>`;
    })
    .join("");
  return `
    <div class="exam-bar">
      <span class="exam-bar__title" id="pcap-title" tabindex="-1">Pregunta ${session.index + 1} de ${session.items.length}</span>
      <span class="exam-bar__timer">Tiempo: <span id="exam-timer" role="timer" data-low="${left <= 300}">${clock(left)}</span></span>
      <p class="visually-hidden" id="exam-announce" aria-live="polite"></p>
    </div>
    <form class="exam-form" id="exam-form">
      ${questionHtml(item.q, item.chosen, { number: session.index + 1 })}
      <div class="exam-actions">
        <button class="btn btn--ghost" type="button" data-pcap="prev"${session.index === 0 ? " disabled" : ""}>← Anterior</button>
        <button class="btn btn--ghost" type="button" data-pcap="flag" aria-pressed="${item.flagged}">${item.flagged ? "Desmarcar" : "Marcar para revisar"}</button>
        ${
          session.index < session.items.length - 1
            ? `<button class="btn btn--primary" type="button" data-pcap="next">Siguiente →</button>`
            : `<button class="btn btn--primary" type="button" data-pcap="ask-finish">Terminar examen</button>`
        }
      </div>
    </form>
    <nav class="exam-nav" aria-label="Preguntas del simulacro">
      <ol class="exam-grid">${grid}</ol>
      <p class="exam-nav__legend">${session.items.length - unanswered} respondidas · ${session.items.filter((i) => i.flagged).length} marcadas</p>
      <button class="btn btn--ghost" type="button" data-pcap="ask-finish">Terminar examen</button>
      <div class="exam-confirm" id="exam-confirm" role="alertdialog" aria-labelledby="exam-confirm-text" hidden>
        <p id="exam-confirm-text">${unanswered ? `Te quedan ${unanswered} preguntas sin responder. ` : ""}¿Terminar y corregir el simulacro?</p>
        <button class="btn btn--primary" type="button" data-pcap="finish">Sí, terminar</button>
        <button class="btn btn--ghost" type="button" data-pcap="cancel-finish">Seguir con el examen</button>
      </div>
    </nav>`;
}

function renderExamResult() {
  const r = session.result;
  const passed = r.score >= data.exam.pass;
  const blocks = data.exam.blocks
    .map((b) => {
      const [ok, total] = r.blocks[b.slug] ?? [0, 0];
      return `<li class="module-progress"><span class="module-progress__name">${escapeHtml(b.title.es)}</span>
        <span class="module-progress__count">${ok}/${total}</span>${meter(total ? ok / total : 0, b.title.es)}</li>`;
    })
    .join("");
  const review = session.items
    .map(
      (item, i) => `
      <details class="review-item" data-ok="${item.ok}">
        <summary><span class="review-item__mark" aria-hidden="true">${item.ok ? "✓" : "✗"}</span>
          <span class="visually-hidden">${item.ok ? "Correcta" : "Incorrecta"}:</span>
          <span>${i + 1}. ${md(t(item.q.q))} <span class="review-item__block">${escapeHtml(block(item.q.block).title.es)}</span></span></summary>
        ${questionHtml(item.q, item.chosen, { reveal: true })}
      </details>`,
    )
    .join("");
  return `
    <header class="profile-hero">
      <p class="eyebrow"><a href="#/pcap">Examen PCAP</a> · Resultado</p>
      <h1 class="profile-hero__title" id="pcap-title" tabindex="-1">${r.score} % · <em>${passed ? "Aprobado" : "No aprobado"}</em></h1>
      <p class="course-hero__lead">${r.correct} de ${r.total} correctas en ${clock(r.seconds)}. Para aprobar hace falta un ${data.exam.pass} %.</p>
      ${verifiedBadge(r.verified, session.note)}
      <div class="course-hero__cta">
        <button class="btn btn--primary" type="button" data-pcap="new-exam">Nuevo simulacro</button>
        <a class="btn btn--ghost" href="#/pcap">Volver al panel</a>
      </div>
    </header>
    <section class="course-section" aria-labelledby="exam-blocks-title">
      <h2 class="section-title" id="exam-blocks-title">Por bloque</h2>
      <ul class="module-progress-list">${blocks}</ul>
    </section>
    <section class="course-section" aria-labelledby="exam-review-title">
      <div class="section-head">
        <h2 class="section-title" id="exam-review-title">Revisión</h2>
        <label class="section-head__meta"><input type="checkbox" id="only-wrong"> Ver solo las falladas</label>
      </div>
      <div class="review-list" id="review-list">${review}</div>
    </section>`;
}

/* ---------- Práctica por bloque ---------- */

const dueQuestions = () => {
  const due = new Set(dueIds(data.questions.map((q) => q.id)));
  return data.questions.filter((q) => due.has(q.id));
};
const dueCards = () => {
  const due = new Set(dueIds(data.cards.map((c) => c.id)));
  return data.cards.filter((c) => due.has(c.id));
};

/** @param {string} slug bloque, o "repaso" para las preguntas que toca repasar hoy */
function startPractice(slug) {
  let items;
  if (slug === "repaso") {
    items = shuffle(dueQuestions()).slice(0, REVIEW_SIZE);
  } else {
    const pool = data.questions.filter((q) => q.block === slug);
    const fresh = shuffle(pool.filter((q) => !pcap.answers[q.id]));
    const failed = shuffle(pool.filter((q) => pcap.answers[q.id]?.at(-1) === false));
    const rest = shuffle(pool.filter((q) => pcap.answers[q.id]?.at(-1) === true));
    items = [...failed, ...fresh, ...rest].slice(0, PRACTICE_SIZE);
  }
  session = {
    kind: "practice",
    block: slug,
    items: items.map((q) => ({ q, chosen: [] })),
    index: 0,
    checked: false,
    correct: 0,
    combo: 0,
    masteredBefore: Object.values(pcap.answers).filter((h) => h.includes(true)).length,
  };
}

function renderPractice() {
  const name = session.block === "repaso" ? "Repaso de hoy" : block(session.block).title.es;
  const head = `
    <div class="exam-bar">
      <span class="exam-bar__title" id="pcap-title" tabindex="-1">${session.block === "repaso" ? "" : "Práctica · "}${escapeHtml(name)}</span>
      <span>Pregunta ${Math.min(session.index + 1, session.items.length)} de ${session.items.length}</span>
      <span class="combo" data-hot="${session.combo >= 3}" aria-live="polite">Racha: ${session.combo}</span>
    </div>`;
  if (!session.items.length) {
    return `${head}
      <section class="course-section practice-end">
        <h2 class="section-title">Nada que repasar hoy</h2>
        <p>Las preguntas vuelven aquí cuando toca repasarlas: al día siguiente si fallas y cada vez más espaciadas si aciertas.</p>
        <a class="btn btn--ghost" href="#/pcap">Volver al panel</a>
      </section>`;
  }
  if (session.index >= session.items.length) {
    const gained = (Object.values(pcap.answers).filter((h) => h.includes(true)).length - session.masteredBefore) * 5;
    return `${head}
      <section class="course-section practice-end">
        <h2 class="section-title">${session.correct} de ${session.items.length} correctas</h2>
        <p>${gained ? `+${gained} XP por preguntas nuevas acertadas. ` : ""}Tu mejor racha: ${pcap.bestCombo} aciertos seguidos.</p>
        <div class="course-hero__cta">
          ${session.block === "repaso" ? "" : `<button class="btn btn--primary" type="button" data-pcap="again">Otra tanda de ${escapeHtml(name)}</button>`}
          <a class="btn btn--ghost" href="#/pcap">Volver al panel</a>
        </div>
      </section>`;
  }
  const item = session.items[session.index];
  return `${head}
    <form class="exam-form" id="practice-form">
      ${questionHtml(item.q, item.chosen, { number: session.index + 1, reveal: session.checked })}
      <div class="exam-actions">
        ${
          session.checked
            ? `<button class="btn btn--primary" type="button" data-pcap="practice-next">${session.index + 1 < session.items.length ? "Siguiente →" : "Ver resultado"}</button>`
            : `<button class="btn btn--primary" type="button" data-pcap="check">Comprobar</button>`
        }
      </div>
      <p class="quiz__message" id="practice-message" role="alert"></p>
    </form>
    ${langSwitch()}`;
}

function checkPractice() {
  const item = session.items[session.index];
  if (!item.chosen.length) {
    $("#practice-message").textContent = "Elige una respuesta.";
    return;
  }
  const ok = same(item.chosen, item.q.answer);
  recordAnswer(item.q.id, ok);
  session.checked = true;
  session.correct += ok;
  session.combo = ok ? session.combo + 1 : 0;
  pcap.bestCombo = Math.max(pcap.bestCombo, session.combo);
  commit();
}

/* ---------- Fichas ---------- */

/** @param {string|null} slug bloque, "repaso" (las que tocan hoy) o null (todas) */
function startCards(slug) {
  const deck = slug === "repaso" ? dueCards() : data.cards.filter((c) => !slug || c.block === slug);
  session = {
    kind: "cards",
    block: slug,
    deck: [...shuffle(deck.filter((c) => !pcap.known.includes(c.id))), ...shuffle(deck.filter((c) => pcap.known.includes(c.id)))],
    index: 0,
    flipped: false,
  };
}

function renderCards() {
  const known = data.cards.filter((c) => pcap.known.includes(c.id)).length;
  const chips = [["", "Todas"], ["repaso", `Para hoy (${dueCards().length})`], ...data.exam.blocks.map((b) => [b.slug, b.title.es])]
    .map(
      ([slug, title]) =>
        `<a class="chip"${(session.block ?? "") === slug ? ' aria-current="page"' : ""} href="#/pcap/fichas${slug ? `/${slug}` : ""}">${escapeHtml(title)}</a>`,
    )
    .join("");
  if (!session.deck.length) {
    return `
    <header class="profile-hero">
      <p class="eyebrow"><a href="#/pcap">Examen PCAP</a> · Fichas</p>
      <h1 class="profile-hero__title" id="pcap-title" tabindex="-1">Fichas de repaso</h1>
      <nav class="chips" aria-label="Filtrar fichas por bloque">${chips}</nav>
    </header>
    <p class="empty-state">No te toca repasar ninguna ficha hoy.</p>`;
  }
  const card = session.deck[session.index % session.deck.length];
  const isKnown = pcap.known.includes(card.id);
  return `
    <header class="profile-hero">
      <p class="eyebrow"><a href="#/pcap">Examen PCAP</a> · Fichas</p>
      <h1 class="profile-hero__title" id="pcap-title" tabindex="-1">Fichas de repaso</h1>
      <p class="course-hero__lead">${known} de ${data.cards.length} fichas dominadas.</p>
      <nav class="chips" aria-label="Filtrar fichas por bloque">${chips}</nav>
    </header>
    <section class="course-section">
      <article class="flashcard" data-flipped="${session.flipped}">
        <p class="flashcard__meta">${escapeHtml(block(card.block).title.es)} · ${(session.index % session.deck.length) + 1}/${session.deck.length}${isKnown ? " · dominada" : ""}</p>
        <h2 class="flashcard__front">${md(t(card.front))}</h2>
        ${
          session.flipped
            ? `<div class="flashcard__back" id="card-back" tabindex="-1"><p>${md(t(card.back))}</p>${code(card.code)}
                ${lessonTitles[card.lesson] ? `<p class="study-links"><a href="#/leccion/${card.lesson}">Lección: ${escapeHtml(lessonTitles[card.lesson])}</a></p>` : ""}</div>`
            : ""
        }
        <div class="exam-actions">
          ${
            session.flipped
              ? `<button class="btn btn--primary" type="button" data-pcap="card-known">Lo sé →</button>
                 <button class="btn btn--ghost" type="button" data-pcap="card-again">Repasar otra vez</button>`
              : `<button class="btn btn--primary" type="button" data-pcap="card-flip">Ver respuesta</button>`
          }
        </div>
      </article>
      ${langSwitch()}
    </section>`;
}

/* ---------- Render y eventos ---------- */

function render(route, { focus = false } = {}) {
  let [, , view, arg] = route.split("/"); // "#/pcap/<view>/<arg>"
  let html;
  if (view === "simulacro") {
    html = session?.kind !== "exam" ? renderExamIntro() : session.result ? renderExamResult() : renderExamQuestion();
  } else if (view === "repaso" || (view === "practica" && block(arg))) {
    arg = view === "repaso" ? "repaso" : arg;
    if (session?.kind !== "practice" || session.block !== arg) startPractice(arg);
    html = renderPractice();
  } else if (view === "fichas") {
    const slug = block(arg) || arg === "repaso" ? arg : null;
    if (session?.kind !== "cards" || session.block !== slug) startCards(slug);
    html = renderCards();
  } else if (view) {
    // #/pcap/<algo que no existe> (por ejemplo, un bloque mal escrito)
    html = notFoundHtml({ titleId: "pcap-title", route, back: { href: "#/pcap", label: "Ver la preparación del PCAP" } });
  } else {
    html = renderPanel();
  }
  root().innerHTML = html;
  if (focus) $("#pcap-title")?.focus();
}

let finishOpener = null; // botón «Terminar examen» que abrió la confirmación

/** Cierra «¿Terminar el examen?» y devuelve el foco al botón que la abrió (sin perderlo en <body>). */
function closeFinishConfirm() {
  $("#exam-confirm").hidden = true;
  (finishOpener?.isConnected ? finishOpener : $('[data-pcap="ask-finish"]'))?.focus();
}

function onClick(event) {
  const target = event.target.closest("[data-pcap], [data-go]");
  if (!target) return;
  const rerender = (focus = true) => render(location.hash, { focus });
  if (target.dataset.go !== undefined) {
    session.index = Number(target.dataset.go);
    return rerender();
  }
  switch (target.dataset.pcap) {
    case "start-exam":
    case "new-exam":
      // Con cuenta hay que esperar al servidor, que elige las preguntas
      target.disabled = true;
      target.textContent = "Preparando el simulacro…";
      return startExam().then(() => rerender());
    case "prev":
      session.index -= 1;
      return rerender();
    case "next":
      session.index += 1;
      return rerender();
    case "flag":
      session.items[session.index].flagged = !session.items[session.index].flagged;
      return rerender(false);
    case "ask-finish":
      finishOpener = target;
      $("#exam-confirm").hidden = false;
      return $('#exam-confirm [data-pcap="finish"]').focus();
    case "cancel-finish":
      return closeFinishConfirm();
    case "finish":
      target.disabled = true;
      target.textContent = "Corrigiendo…";
      return finishExam();
    case "clear-date":
      pcap.plan.examDate = null;
      commit();
      return rerender(false);
    case "check":
      checkPractice();
      render(location.hash);
      return $(".quiz__feedback")?.focus();
    case "practice-next":
      session.index += 1;
      session.checked = false;
      return rerender();
    case "again":
      startPractice(session.block);
      return rerender();
    case "card-flip":
      session.flipped = true;
      render(location.hash);
      return $("#card-back")?.focus();
    case "card-known":
    case "card-again": {
      const card = session.deck[session.index % session.deck.length];
      const known = target.dataset.pcap === "card-known";
      pcap.known = pcap.known.filter((id) => id !== card.id);
      if (known) pcap.known.push(card.id);
      review(card.id, known);
      commit();
      session.index += 1;
      session.flipped = false;
      return rerender();
    }
    default:
      return undefined;
  }
}

function onSubmit(event) {
  if (event.target.id !== "plan-form") return;
  event.preventDefault();
  pcap.plan.examDate = event.target.elements["exam-date"].value || null;
  commit();
  render(location.hash);
  $("#pcap-plan-title")?.scrollIntoView({ block: "start" });
}

function onChange(event) {
  const input = event.target;
  if (input.name === "pcap-lang") {
    pcap.lang = input.value;
    savePcap();
    render(location.hash);
    document.querySelector(`input[name="pcap-lang"][value="${pcap.lang}"]`)?.focus();
    return;
  }
  if (input.name.startsWith("pcap-option") && session?.items) {
    const form = input.closest("form");
    const item = session.items[session.index];
    const limit = Number(form.querySelector("fieldset").dataset.limit);
    let chosen = chosenFrom(form);
    if (chosen.length > limit) {
      input.checked = false; // «elige dos»: no deja marcar una tercera
      chosen = chosenFrom(form);
    }
    item.chosen = chosen;
    if (session.kind === "exam") {
      const button = document.querySelector(`[data-go="${session.index}"]`);
      if (button) button.dataset.state = `current${chosen.length ? " answered" : ""}${item.flagged ? " flagged" : ""}`;
    }
  }
  if (input.id === "only-wrong") {
    $("#review-list").dataset.onlyWrong = String(input.checked);
  }
}

/**
 * Muestra la zona PCAP. Carga el banco de preguntas la primera vez.
 * @param {string} route  el hash actual (#/pcap...)
 * @param {object} modules módulos de lecciones, para enlazar cada bloque con su teoría
 */
export async function openPcap(route, modules, { moveFocus = true } = {}) {
  if (!data) {
    root().innerHTML = `<p class="empty-state" id="pcap-title" tabindex="-1">Cargando el banco de preguntas…</p>`;
    try {
      loading ??= fetch(DATA_URL).then((response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.json();
      });
      data = await loading;
    } catch {
      loading = null;
      root().innerHTML = `<p class="empty-state" id="pcap-title" tabindex="-1">No se pudo cargar el banco de preguntas. Recarga la página.</p>`;
      return;
    }
    lessonsByBlock = Object.fromEntries(modules.map((m) => [m.slug, m.lessons[0]?.slug]));
    lessonTitles = Object.fromEntries(modules.flatMap((m) => m.lessons.map((l) => [l.slug, l.title])));
    examLessons = modules.filter((m) => m.slug !== OUT_OF_EXAM).flatMap((m) => m.lessons.map((l) => l.slug));
    root().addEventListener("click", onClick);
    root().addEventListener("change", onChange);
    root().addEventListener("submit", onSubmit);
    // Esc cierra «¿Terminar el examen?» como cualquier diálogo (WCAG 2.1.2)
    root().addEventListener("keydown", (event) => {
      if (event.key === "Escape" && event.target.closest("#exam-confirm")) closeFinishConfirm();
    });
  }
  if (!location.hash.startsWith("#/pcap")) return; // el alumno se fue mientras cargaba
  render(route, { focus: moveFocus });
  if (!verifiedSummary()) refreshVerified();
}

/** Repinta la zona PCAP si está a la vista (p. ej. al llegar la copia de la cuenta),
    salvo durante un simulacro, que no se toca. */
export function refreshPcap() {
  const examRunning = session?.kind === "exam" && !session.result;
  if (data && location.hash.startsWith("#/pcap") && !examRunning) render(location.hash);
}
