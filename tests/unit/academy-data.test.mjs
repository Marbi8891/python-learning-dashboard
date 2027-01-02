// Academia de programación (academy-data.js): documento, fusión, desbloqueo, avance y competencias.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import {
  bestScore,
  cleanAcademy,
  deliverProject,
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
  projectDelivered,
  projectMissing,
  projectOf,
  projectStatus,
  projectUrlProblem,
  QUIZ_PASS,
  quizPassed,
  recordQuiz,
  roadmapProgress,
  setLessonDone,
  setNote,
  setProjectCheck,
  setProjectRubric,
  setProjectUrl,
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

/** Rellena y entrega un proyecto. */
function deliver(doc, project, now = T1) {
  for (const r of project.requirements) setProjectCheck(doc, project.id, r.id, true, now);
  setProjectUrl(doc, project.id, "repo", `https://github.com/alumna/${project.id}`, now);
  if (project.demo) setProjectUrl(doc, project.id, "demo", `https://alumna.github.io/${project.id}/`, now);
  for (const c of project.rubric) setProjectRubric(doc, project.id, c.id, 3, now);
  assert.deepEqual(deliverProject(doc, project, true, now), []);
}

/** Completa y aprueba todo el módulo de fundamentos y entrega sus proyectos. */
function finishFoundations(doc) {
  for (const lesson of fundamentos.lessons) {
    setLessonDone(doc, lesson.id, true, T1);
    recordQuiz(doc, lesson.id, 1, T1);
  }
  for (const project of fundamentos.projects) deliver(doc, project);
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
  assert.equal(p.percent, 29); // 11 de 38 pasos (11 lecciones × 2 + 5 proyectos × 3 + evaluación)
  assert.equal(moduleComplete(doc, fundamentos), false);
  assert.equal(p.minutes, fundamentos.lessons.reduce((s, l) => s + l.minutes, 0));
});

test("siguiente actividad: lección, su quiz, el proyecto que toca y al final la evaluación del módulo", () => {
  const doc = emptyAcademy();
  const first = fundamentos.lessons[0];
  assert.deepEqual(nextActivity(doc, index, fullStack).lesson.id, first.id);
  setLessonDone(doc, first.id, true, T1);
  const quiz = nextActivity(doc, index, fullStack);
  assert.equal(quiz.kind, "quiz");
  assert.equal(quiz.lesson.id, first.id);
  recordQuiz(doc, first.id, 1, T1);
  // Las lecciones hasta la del primer proyecto (fs1-html), y entonces toca el proyecto antes de seguir
  for (const lesson of fundamentos.lessons.slice(0, fundamentos.lessons.findIndex((l) => l.id === "fs1-html") + 1)) {
    setLessonDone(doc, lesson.id, true, T1);
    recordQuiz(doc, lesson.id, 1, T1);
  }
  const project = nextActivity(doc, index, fullStack);
  assert.equal(project.kind, "project");
  assert.equal(project.project.id, "fs1-p-recetas");
  for (const lesson of fundamentos.lessons) {
    setLessonDone(doc, lesson.id, true, T1);
    recordQuiz(doc, lesson.id, 1, T1);
  }
  for (const p of fundamentos.projects) deliver(doc, p);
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
  // Con proyectos entregados sube a «aplicada en proyectos»; la que no tiene proyectos se queda en ejercicios
  assert.equal(skillStatus(doc, index, "web-basics").level, "exercises");
  for (const skill of catalog.skills.filter((s) => s.id !== "web-basics")) assert.equal(skillStatus(doc, index, skill.id).level, "projects", skill.id);
  for (const skill of catalog.skills) assert.notEqual(skillStatus(doc, index, skill.id).level, "dominada");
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
  const local = { ...emptyAcademy(), hours: { p1: { repo: "https://a.example" } }, log: [{ d: "2026-12-01" }] };
  const remote = { ...emptyAcademy(), hours: { p1: { demo: "https://b.example" }, p2: { repo: "https://c.example" } }, log: [{ d: "2026-12-02" }] };
  mergeAcademy(local, remote);
  assert.deepEqual(local.hours, { p1: { repo: "https://a.example", demo: "https://b.example" }, p2: { repo: "https://c.example" } });
  assert.deepEqual(local.log, [{ d: "2026-12-01" }, { d: "2026-12-02" }]);
});

test("proyectos: los enlaces solo se aceptan https, el repositorio en github.com y sin credenciales", () => {
  assert.equal(projectUrlProblem("repo", "https://github.com/alumna/recetas"), "");
  assert.equal(projectUrlProblem("repo", ""), "");
  assert.match(projectUrlProblem("repo", "https://gitlab.com/alumna/recetas"), /GitHub/);
  assert.match(projectUrlProblem("repo", "https://github.com/alumna"), /GitHub/);
  assert.match(projectUrlProblem("demo", "javascript:alert(1)"), /https/);
  assert.match(projectUrlProblem("demo", "http://alumna.github.io"), /https/);
  assert.match(projectUrlProblem("demo", "https://yo:clave@alumna.github.io"), /usuario/);
  assert.match(projectUrlProblem("demo", "recetas"), /completa/);
  assert.match(projectUrlProblem("demo", `https://a.example/${"x".repeat(400)}`), /caracteres/);
  const doc = emptyAcademy();
  assert.match(setProjectUrl(doc, "fs1-p-recetas", "demo", "javascript:alert(1)", T1), /https/);
  assert.equal(projectOf(doc, "fs1-p-recetas").demo, "", "lo rechazado no se guarda");
  // Un documento manipulado tampoco cuela un enlace peligroso ni un nivel de rúbrica inventado
  const clean = cleanAcademy({ projects: { "fs1-p-recetas": { checks: ["repo", "repo", "Malo!"], repo: "javascript:alert(1)", demo: "https://alumna.github.io/r/", rubric: { git: 3, codigo: 9, "x y": 1 }, delivered: "ayer", at: T1.toISOString() } } });
  assert.equal(clean.projects["fs1-p-recetas"], undefined, "fecha de entrega no válida: se descarta");
  const ok = cleanAcademy({ projects: { "fs1-p-recetas": { checks: ["repo", "repo", "Malo!"], repo: "javascript:alert(1)", demo: "https://alumna.github.io/r/", rubric: { git: 3, codigo: 9, "x y": 1 }, delivered: null, at: T1.toISOString() } } });
  assert.deepEqual(ok.projects["fs1-p-recetas"], { checks: ["repo"], repo: "", demo: "https://alumna.github.io/r/", rubric: { git: 3 }, delivered: null, at: T1.toISOString() });
});

test("proyectos: no se entrega sin requisitos, repositorio, demo y rúbrica; entregar cuenta para el módulo", () => {
  const doc = emptyAcademy();
  const recetas = index.projects.get("fs1-p-recetas");
  assert.equal(projectStatus(doc, recetas), "pending");
  const missing = deliverProject(doc, recetas, true, T1);
  assert.equal(missing.length, 4);
  assert.equal(projectDelivered(doc, recetas), false);
  setProjectCheck(doc, recetas.id, recetas.requirements[0].id, true, T1);
  assert.equal(projectStatus(doc, recetas), "started");
  setProjectCheck(doc, recetas.id, recetas.requirements[0].id, false, T2);
  assert.deepEqual(projectOf(doc, recetas.id).checks, []);
  deliver(doc, recetas, T2);
  assert.equal(projectStatus(doc, recetas), "delivered");
  assert.equal(moduleProgress(doc, fundamentos).delivered, 1);
  // Si el catálogo añade un requisito, la entrega vuelve a quedar pendiente
  const more = { ...recetas, requirements: [...recetas.requirements, { id: "nuevo", text: "Nuevo" }] };
  assert.equal(projectDelivered(doc, more), false);
  assert.match(projectMissing(doc, more)[0], /1 requisito/);
  // Reabrir la entrega
  assert.deepEqual(deliverProject(doc, recetas, false, T2), []);
  assert.equal(projectDelivered(doc, recetas), false);
  // Sin proyectos entregados el módulo no se supera aunque todo lo demás esté hecho
  const other = emptyAcademy();
  for (const lesson of fundamentos.lessons) {
    setLessonDone(other, lesson.id, true, T1);
    recordQuiz(other, lesson.id, 1, T1);
  }
  recordQuiz(other, fundamentos.test.id, 1, T1);
  assert.equal(moduleComplete(other, fundamentos), false);
  for (const p of fundamentos.projects) deliver(other, p);
  assert.equal(moduleComplete(other, fundamentos), true);
});

test("proyectos: la fusión se queda con la versión más reciente de cada entrega", () => {
  const a = emptyAcademy();
  const b = emptyAcademy();
  const recetas = index.projects.get("fs1-p-recetas");
  setProjectUrl(a, recetas.id, "repo", "https://github.com/alumna/viejo", T1);
  deliver(b, recetas, T2);
  setProjectUrl(a, "fs1-p-ppt", "repo", "https://github.com/alumna/ppt", T1);
  assert.equal(mergeAcademy(a, b), true);
  assert.equal(projectDelivered(a, recetas), true);
  assert.equal(projectOf(a, recetas.id).repo, "https://github.com/alumna/fs1-p-recetas");
  assert.equal(projectOf(a, "fs1-p-ppt").repo, "https://github.com/alumna/ppt");
  assert.equal(mergeAcademy(a, JSON.parse(JSON.stringify(a))), false);
});

test("proyectos: un criterio sin valorar con id «constructor» sigue faltando y los campos desconocidos se conservan", () => {
  const doc = emptyAcademy();
  const project = { id: "p-raro", demo: false, requirements: [{ id: "a", text: "A" }], rubric: [{ id: "constructor", title: "C", good: "G" }] };
  setProjectCheck(doc, project.id, "a", true, T1);
  setProjectUrl(doc, project.id, "repo", "https://github.com/ana/raro", T1);
  assert.match(projectMissing(doc, project).join(" "), /rúbrica/);
  assert.equal(deliverProject(doc, project, true, T1).length, 1);
  const clean = cleanAcademy({ projects: { "fs1-p-ppt": { checks: [], repo: "", demo: "", rubric: {}, delivered: null, at: T1.toISOString(), mentorFeedback: { ok: true }, "mal campo": 1 } } });
  assert.deepEqual(clean.projects["fs1-p-ppt"].mentorFeedback, { ok: true });
  assert.equal(clean.projects["fs1-p-ppt"]["mal campo"], undefined);
});
