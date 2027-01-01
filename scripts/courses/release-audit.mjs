#!/usr/bin/env node
/**
 * Auditoría de publicación D5. Solo lectura: no modifica contenido, progreso ni estados de la UI.
 * Los adaptadores detectan evidencias presentes en los formatos actuales; cualquier evidencia
 * no representada explícitamente queda como bloqueante. No sustituye la revisión humana.
 */
import { readdir, readFile } from "node:fs/promises";
import { resolve } from "node:path";
import vm from "node:vm";

const root = process.cwd();
const readJson = async (path) => JSON.parse(await readFile(resolve(root, path), "utf8"));
const nonEmpty = (value) => typeof value === "string" && value.trim().length > 0;
const arr = (value) => Array.isArray(value) ? value : [];
const textOf = (value) => typeof value === "string" ? value : "";
const makeReport = (id, title, lessons, assessment, hours, review) => {
  const blockers = [];
  if (!nonEmpty(id) || !nonEmpty(title)) blockers.push("Identificador o título ausente.");
  if (!lessons.length) blockers.push("No hay lecciones desarrolladas.");
  for (const [i, lesson] of lessons.entries()) {
    if (!nonEmpty(lesson.title) || !nonEmpty(lesson.content)) blockers.push(`Lección ${i + 1}: falta título o contenido didáctico.`);
    if (!arr(lesson.objectives).some(nonEmpty)) blockers.push(`Lección ${i + 1}: no constan objetivos.`);
    if (!nonEmpty(lesson.practice)) blockers.push(`Lección ${i + 1}: no consta práctica con instrucciones.`);
  }
  if (!(Number.isInteger(assessment?.questions) && assessment.questions > 0 &&
      Number.isFinite(assessment.passScore) && assessment.passScore > 0 && assessment.passScore <= 1)) {
    blockers.push("No se acredita una evaluación puntuable con nota mínima.");
  }
  const parts = ["lessons", "practice", "assessment", "project"];
  if (!hours || !parts.every((key) => Number.isFinite(hours[key]) && hours[key] >= 0) ||
      !(hours.total > 0) || Math.abs(parts.reduce((sum, key) => sum + hours[key], 0) - hours.total) > 0.01) {
    blockers.push("No hay desglose de horas verificable.");
  }
  if (!(review?.technical === true && review?.pedagogical === true &&
      nonEmpty(review?.version) && !Number.isNaN(Date.parse(review?.reviewedAt)))) {
    blockers.push("No consta revisión humana técnica y pedagógica.");
  }
  const onlyReviewMissing = blockers.length > 0 && blockers.every((b) => b.startsWith("No consta revisión humana"));
  return { id, title, status: blockers.length === 0 ? "available" : onlyReviewMissing ? "in_review" : "in_development", blockers };
};

const reports = [];
const dawDir = resolve(root, "frontend/data/courses");
for (const entry of await readdir(dawDir, { withFileTypes: true })) {
  if (!entry.isDirectory()) continue;
  const base = `frontend/data/courses/${entry.name}`;
  try {
    const data = await readJson(`${base}/lessons.json`);
    const bank = await readJson(`${base}/bank.json`).catch(() => ({}));
    const questions = arr(bank.questions);
    for (const module of arr(data.modules)) {
      const lessons = arr(module.lessons).map((lesson) => ({
        title: lesson.title,
        content: textOf(lesson.theory),
        objectives: arr(lesson.objectives),
        practice: textOf(lesson.exercise) || textOf(lesson.challenge?.exercise),
      }));
      const lessonIds = new Set(arr(module.lessons).map((lesson) => lesson.slug));
      const qCount = questions.filter((q) => lessonIds.has(q.lesson)).length;
      reports.push(makeReport(`daw:${entry.name}:${module.slug}`, module.title, lessons,
        { questions: qCount, passScore: Number(bank.exam?.pass) > 1 ? Number(bank.exam.pass) / 100 : Number(bank.exam?.pass) },
        null, null));
    }
  } catch (error) {
    reports.push({ id: `daw:${entry.name}`, title: entry.name, status: "in_development", blockers: [`No se pudo auditar el formato: ${error.message}`] });
  }
}

const python = await readJson("frontend/data/lessons.json");
const pcapBank = await readJson("frontend/data/pcap.json");
for (const module of arr(python.modules)) {
  const lessons = arr(module.lessons).map((lesson) => ({
    title: lesson.title, content: textOf(lesson.theory), objectives: arr(lesson.objectives),
    practice: textOf(lesson.exercise) || textOf(lesson.challenge?.exercise),
  }));
  const moduleQuestions = arr(pcapBank.questions).filter((question) => question.block === module.slug);
  reports.push(makeReport("python:" + module.slug, module.title, lessons,
    { questions: moduleQuestions.length, passScore: Number(pcapBank.exam?.pass) / 100 },
    null, null));
}
const excel = await readJson("frontend/data/academia/excel/lessons.json");
const excelBank = await readJson("frontend/data/academia/excel/bank.json");
for (const module of arr(excel.modules)) {
  const lessons = arr(module.lessons).map((lesson) => ({
    title: lesson.title, content: textOf(lesson.theory), objectives: arr(lesson.objectives),
    practice: textOf(lesson.exercise) || textOf(lesson.challenge?.exercise),
  }));
  const ids = new Set(arr(module.lessons).map((lesson) => lesson.slug));
  const qCount = arr(excelBank.questions).filter((q) => ids.has(q.lesson)).length;
  reports.push(makeReport(`excel:${module.slug}`, module.title, lessons,
    { questions: qCount, passScore: Number(excelBank.exam?.pass) > 1 ? Number(excelBank.exam.pass) / 100 : Number(excelBank.exam?.pass) },
    null, null));
}

const cyber = await readJson("frontend/data/cybersecurity/course.json");
const cyberLessons = arr(cyber.weeks).map((week) => ({
  title: week.title, content: [week.goal, ...arr(week.topics)].filter(nonEmpty).join("\\n"),
  objectives: nonEmpty(week.goal) ? [week.goal] : [],
  practice: arr(week.labs).filter(nonEmpty).join("\\n"),
}));
const cyberQuestions = arr(cyber.weeks).reduce((sum, week) => sum + arr(week.quiz).length, 0);
reports.push(makeReport("cybersecurity", cyber.title, cyberLessons,
  { questions: cyberQuestions, passScore: Number(cyber.assessment?.passScore ?? cyber.assessment?.pass) },
  null, null));

const programming = await readJson("frontend/data/academia/programming.json");
for (const module of arr(programming.modules)) {
  const projectEvidence = arr(module.projects).map((project) =>
    [project.title, project.summary, ...arr(project.requirements).map((item) => item.text)].filter(nonEmpty).join(" "));
  const lessons = arr(module.lessons).map((lesson) => ({
    title: lesson.title,
    content: [textOf(lesson.content), textOf(lesson.theory), ...arr(lesson.summary)].filter(nonEmpty).join("\n"),
    objectives: arr(lesson.objectives),
    practice: textOf(lesson.exercise) || textOf(lesson.practice) || projectEvidence.join("\n"),
  }));
  reports.push(makeReport(`programming:${module.id}`, module.title, lessons,
    { questions: arr(module.test?.questions).length, passScore: Number(module.test?.pass) },
    null, null));
}

const loadPlainJsExports = async (path, names) => {
  let source = await readFile(resolve(root, path), "utf8");
  for (const name of names) source = source.replace("export const " + name + " =", "const " + name + " =");
  const context = {};
  vm.runInNewContext(source + "\n;globalThis.__exports = { " + names.join(", ") + " };", context, { timeout: 1000 });
  return context.__exports;
};
const { AI_ACADEMY_COURSES } = await loadPlainJsExports("frontend/js/ai-academy-data.js", ["AI_ACADEMY_COURSES"]);
const { AI_LESSONS } = await loadPlainJsExports("frontend/js/ai-academy-lessons.js", ["AI_LESSONS"]);
for (const course of AI_ACADEMY_COURSES) {
  const lessons = Object.values(AI_LESSONS).filter((lesson) => lesson.courseId === course.id).map((lesson) => ({
    title: lesson.title,
    content: arr(lesson.sections).map((section) => [section.heading, ...arr(section.paragraphs), ...arr(section.bullets)].filter(nonEmpty).join(" ")).join("\\n"),
    objectives: arr(lesson.objectives),
    practice: textOf(lesson.practice?.prompt) || textOf(lesson.exercise),
  }));
  const questions = lessons.reduce((sum, lesson) => sum + (lesson.quiz ? 1 : 0), 0);
  reports.push(makeReport(`ai:${course.id}`, course.title, lessons,
    { questions, passScore: null }, null, null));
}

const counts = reports.reduce((out, report) => {
  out[report.status] = (out[report.status] || 0) + 1;
  return out;
}, {});
console.log(JSON.stringify({ generatedAt: new Date().toISOString(), readOnly: true, counts, courses: reports }, null, 2));
if (reports.some((report) => report.status === "available" && report.blockers.length)) process.exitCode = 1;
