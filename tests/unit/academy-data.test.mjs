// Academia de programación (academy-data.js): documento, fusión, desbloqueo, avance y competencias.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import {
  bestScore,
  cleanAcademy,
  emptyAcademy,
  gradeQuiz,
  indexCatalog,
  isLessonDone,
  LIMITS,
  mergeAcademy,
  missingRequirements,
  moduleComplete,
  moduleProgress,
  moduleStatus,
  nextActivity,
  noteOf,
  QUIZ_PASS,
  quizPassed,
  recordQuiz,
  roadmapProgress,
  setLessonDone,
  setNote,
  setRoadmapActive,
  skillStatus,
  trimAttempts,
} from "../../frontend/js/academy/academy-data.js";

const catalog = JSON.parse(readFileSync(new URL("../../frontend/data/academia/programming.json", import.meta.url), "utf8"));
const index = indexCatalog(catalog);
const fundamentos = index.modules.get("fs-fundamentos");
const fullStack = index.roadmaps.get("full-stack");
const T1 = new Date("2026-12-06T10:00:00.000Z");
const T2 = new Date("2026-12-06T11:00:00.000Z");

/** Completa y aprueba todo el módulo de fundamentos. */
function finishFoundations(doc) {
  for (const lesson of fundamentos.lessons) {
    setLessonDone(doc, lesson.id, true, T1);
    recordQuiz(doc, lesson.id, 1, T1);
  }
  recordQuiz(doc, fundamentos.test.id, 0.8, T1);
}

test("un documento manipulado se limpia: ids, fechas, notas y notas de quiz", () => {
  const doc = cleanAcademy({
    v: 1,
    roadmaps: { active: ["full-stack", "full-stack", "<script>", 3], at: "ayer" },
    lessons: { "fs1-web": { done: T1.toISOString(), at: T1.toISOString() }, "../x": { done: null, at: T1.toISOString() }, "fs1-git": { done: "no", at: T1.toISOString() } },
    notes: { "fs1-web": { text: "hola\u0000\nmundo", at: T1.toISOString() }, "fs1-css": { text: 3, at: T1.toISOString() } },
    quizzes: { "fs1-web": [{ score: 2, at: T1.toISOString() }, { score: 0.5, at: T1.toISOString() }], "fs1-css": [{ score: 0.1 }] },
    futuro: { algo: 1 },
    "no válido": 1,
  });
  assert.deepEqual(doc.roadmaps, { active: ["full-stack"], at: null });
  assert.deepEqual(Object.keys(doc.lessons), ["fs1-web"]);
  assert.equal(doc.notes["fs1-web"].text, "hola\nmundo");
  assert.equal(doc.notes["fs1-css"], undefined);
  assert.deepEqual(doc.quizzes, { "fs1-web": [{ score: 0.5, at: T1.toISOString() }] });
  // Lo que traiga una versión más nueva se conserva
  assert.deepEqual(doc.futuro, { algo: 1 });
  assert.equal(doc["no válido"], undefined);
  assert.deepEqual(cleanAcademy("basura"), emptyAcademy());
});

test("notas: texto plano recortado al límite y sin pasar del número máximo", () => {
  const doc = emptyAcademy();
  setNote(doc, "fs1-web", "x".repeat(LIMITS.note + 50), T1);
  assert.equal(noteOf(doc, "fs1-web").length, LIMITS.note);
  setNote(doc, "fs1-web", "<img src=x onerror=alert(1)>", T2);
  assert.equal(noteOf(doc, "fs1-web"), "<img src=x onerror=alert(1)>"); // se guarda tal cual; la vista lo escapa
  for (let i = 0; i < LIMITS.notes + 5; i += 1) setNote(doc, `n-${i}`, "a", T1);
  assert.equal(Object.keys(doc.notes).length, LIMITS.notes);
});

test("varias rutas activas a la vez, con límite", () => {
  const doc = emptyAcademy();
  assert.ok(setRoadmapActive(doc, "full-stack", true, T1));
  assert.ok(setRoadmapActive(doc, "frontend", true, T1));
  assert.deepEqual(doc.roadmaps.active, ["full-stack", "frontend"]);
  setRoadmapActive(doc, "full-stack", false, T2);
  assert.deepEqual(doc.roadmaps, { active: ["frontend"], at: T2.toISOString() });
  assert.equal(setRoadmapActive(doc, "Mal id", true), false);
  for (let i = 0; i < LIMITS.roadmaps; i += 1) setRoadmapActive(doc, `r-${i}`, true);
  assert.equal(doc.roadmaps.active.length, LIMITS.roadmaps);
});

test("la fusión no pierde nada: gana el cambio más reciente de cada lección y se unen los intentos", () => {
  const local = emptyAcademy();
  const remote = emptyAcademy();
  setLessonDone(local, "fs1-web", true, T1);
  setLessonDone(remote, "fs1-web", false, T2); // desmarcada después en otro dispositivo
  setLessonDone(remote, "fs1-git", true, T1);
  setNote(local, "fs1-git", "mía", T2);
  setNote(remote, "fs1-git", "vieja", T1);
  recordQuiz(local, "fs1-web", 0.5, T1);
  recordQuiz(remote, "fs1-web", 1, T2);
  setRoadmapActive(remote, "full-stack", true, T2);
  remote.futuro = [1];
  assert.equal(mergeAcademy(local, remote), true);
  assert.equal(isLessonDone(local, "fs1-web"), false);
  assert.equal(isLessonDone(local, "fs1-git"), true);
  assert.equal(noteOf(local, "fs1-git"), "mía");
  assert.deepEqual(local.quizzes["fs1-web"].map((a) => a.score), [0.5, 1]);
  assert.deepEqual(local.roadmaps.active, ["full-stack"]);
  assert.deepEqual(local.futuro, [1]);
  // Fusionar otra vez lo mismo no cambia nada
  assert.equal(mergeAcademy(local, remote), false);
});

test("marcar como completada conserva la fecha de la primera vez", () => {
  const doc = emptyAcademy();
  setLessonDone(doc, "fs1-web", true, T1);
  setLessonDone(doc, "fs1-web", true, T2);
  assert.equal(doc.lessons["fs1-web"].done, T1.toISOString());
});

test("quizzes: corrección, mejor nota, umbral y como mucho los últimos intentos", () => {
  const questions = fundamentos.lessons[0].quiz;
  const right = questions.map((q) => q.answer);
  const oneWrong = right.map((a, i) => (i === 0 ? (a + 1) % questions[0].options.length : a));
  assert.deepEqual(gradeQuiz(questions, right), { correct: 4, total: 4, score: 1, results: [true, true, true, true] });
  assert.equal(gradeQuiz(questions, oneWrong).score, 0.75);
  assert.equal(gradeQuiz(questions, [null, null, null, null]).correct, 0);
  const doc = emptyAcademy();
  assert.equal(bestScore(doc, "fs1-web"), -1);
  recordQuiz(doc, "fs1-web", 0.5, T1);
  assert.equal(quizPassed(doc, "fs1-web"), false);
  recordQuiz(doc, "fs1-web", 0.75, T2);
  assert.equal(quizPassed(doc, "fs1-web"), true);
  recordQuiz(doc, "fs1-web", 7);
  recordQuiz(doc, "Mal id", 1);
  assert.equal(doc.quizzes["fs1-web"].length, 2);
  for (let i = 0; i < 20; i += 1) recordQuiz(doc, "fs1-web", 0, T2);
  assert.equal(doc.quizzes["fs1-web"].length, LIMITS.attempts);
  assert.ok(QUIZ_PASS <= 0.75 && QUIZ_PASS > 0.5, "3 de 4 aprueba y 2 de 4 no");
});

test("estados de módulo: en preparación, disponible, en curso, superado y bloqueado", () => {
  const doc = emptyAcademy();
  const htmlCss = index.modules.get("fs-html-css");
  assert.equal(moduleStatus(doc, index, fundamentos), "available");
  assert.equal(moduleStatus(doc, index, htmlCss), "planned");
  setLessonDone(doc, fundamentos.lessons[0].id, true, T1);
  assert.equal(moduleStatus(doc, index, fundamentos), "started");
  // Un módulo activo que depende de otro sin superar está bloqueado
  const later = { ...htmlCss, status: "active", lessons: fundamentos.lessons, test: fundamentos.test };
  assert.equal(moduleStatus(doc, index, later), "locked");
  assert.deepEqual(missingRequirements(doc, index, later).map((m) => m.id), ["fs-fundamentos"]);
  finishFoundations(doc);
  assert.equal(moduleComplete(doc, fundamentos), true);
  assert.equal(moduleStatus(doc, index, fundamentos), "done");
  assert.notEqual(moduleStatus(doc, index, later), "locked");
});

test("marcar lecciones sin aprobar quizzes no supera el módulo", () => {
  const doc = emptyAcademy();
  for (const lesson of fundamentos.lessons) setLessonDone(doc, lesson.id, true, T1);
  const p = moduleProgress(doc, fundamentos);
  assert.equal(p.done, 11);
  assert.equal(p.percent, 48); // 11 de 23 pasos
  assert.equal(moduleComplete(doc, fundamentos), false);
  assert.equal(p.minutes, fundamentos.lessons.reduce((s, l) => s + l.minutes, 0));
});

test("siguiente actividad: lección, después su quiz y al final la evaluación del módulo", () => {
  const doc = emptyAcademy();
  const first = fundamentos.lessons[0];
  assert.deepEqual(nextActivity(doc, index, fullStack).lesson.id, first.id);
  setLessonDone(doc, first.id, true, T1);
  const quiz = nextActivity(doc, index, fullStack);
  assert.equal(quiz.kind, "quiz");
  assert.equal(quiz.lesson.id, first.id);
  for (const lesson of fundamentos.lessons) {
    setLessonDone(doc, lesson.id, true, T1);
    recordQuiz(doc, lesson.id, 1, T1);
  }
  assert.equal(nextActivity(doc, index, fullStack).kind, "test");
  recordQuiz(doc, fundamentos.test.id, 0.8, T1);
  // Lo demás está en preparación: no queda nada publicado
  assert.equal(nextActivity(doc, index, fullStack), null);
});

test("el progreso de una ruta comparte lo hecho con otra ruta que usa el mismo módulo", () => {
  const doc = emptyAcademy();
  finishFoundations(doc);
  const full = roadmapProgress(doc, index, fullStack);
  const frontend = roadmapProgress(doc, index, index.roadmaps.get("frontend"));
  assert.equal(full.percent, 100);
  assert.equal(frontend.percent, 100);
  assert.equal(full.completed, 1);
  assert.equal(full.planned, 7);
  assert.equal(frontend.planned, 5);
  assert.equal(roadmapProgress(doc, index, index.roadmaps.get("data-analyst")).percent, 0);
});

test("una competencia no sube por abrir o marcar lecciones, solo con quizzes, y nunca a «dominada»", () => {
  const doc = emptyAcademy();
  for (const lesson of fundamentos.lessons) setLessonDone(doc, lesson.id, true, T1);
  assert.equal(skillStatus(doc, index, "html").level, "none");
  recordQuiz(doc, "fs1-html", 1, T1);
  const html = skillStatus(doc, index, "html");
  assert.equal(html.level, "progress");
  assert.deepEqual(html.requires, ["web-basics"]);
  finishFoundations(doc);
  for (const skill of catalog.skills) assert.equal(skillStatus(doc, index, skill.id).level, "exercises");
  assert.equal(skillStatus(doc, index, "no-existe").level, "none");
});

test("el mejor intento de un quiz sobrevive al recorte, al limpiar y al fusionar", () => {
  const doc = emptyAcademy();
  recordQuiz(doc, "fs1-web", 1, T1);
  for (let i = 0; i < 15; i += 1) recordQuiz(doc, "fs1-web", 0.25, new Date(T2.getTime() + i * 1000));
  assert.equal(doc.quizzes["fs1-web"].length, LIMITS.attempts);
  assert.ok(quizPassed(doc, "fs1-web"));
  assert.equal(doc.quizzes["fs1-web"].at(-1).score, 0.25, "los demás huecos son los más recientes");
  assert.ok(quizPassed(cleanAcademy(JSON.parse(JSON.stringify(doc))), "fs1-web"));
  const other = emptyAcademy();
  for (let i = 0; i < 12; i += 1) recordQuiz(other, "fs1-web", 0, new Date(T2.getTime() + 60_000 + i * 1000));
  mergeAcademy(other, doc);
  assert.ok(quizPassed(other, "fs1-web"));
  assert.deepEqual(trimAttempts([]), []);
});

test("un id como «constructor» no lee lo heredado de Object", () => {
  const doc = emptyAcademy();
  assert.equal(bestScore(doc, "constructor"), -1);
  assert.equal(isLessonDone(doc, "constructor"), false);
  assert.equal(noteOf(doc, "constructor"), "");
  recordQuiz(doc, "constructor", 1, T1);
  setLessonDone(doc, "constructor", true, T1);
  setNote(doc, "constructor", "x", T1);
  assert.equal(bestScore(doc, "constructor"), 1);
  assert.equal(isLessonDone(doc, "constructor"), true);
  assert.equal(noteOf(doc, "constructor"), "x");
  const merged = emptyAcademy();
  mergeAcademy(merged, doc);
  assert.equal(bestScore(merged, "constructor"), 1);
});

test("un bloque de una versión más nueva se fusiona sin perder entradas de ninguna copia", () => {
  const local = { ...emptyAcademy(), projects: { p1: { repo: "https://a.example" } }, log: [{ d: "2026-12-01" }] };
  const remote = { ...emptyAcademy(), projects: { p1: { demo: "https://b.example" }, p2: { repo: "https://c.example" } }, log: [{ d: "2026-12-02" }] };
  mergeAcademy(local, remote);
  assert.deepEqual(local.projects, { p1: { repo: "https://a.example", demo: "https://b.example" }, p2: { repo: "https://c.example" } });
  assert.deepEqual(local.log, [{ d: "2026-12-01" }, { d: "2026-12-02" }]);
});
