import assert from "node:assert/strict";
import { test } from "node:test";
import { evaluateCourseRelease, releaseStatusLabel, releaseStatusMarkup } from "../../frontend/js/course-release.js";

const readyCourse = () => ({
  id: "curso-demo",
  title: "Curso de demostración",
  lessons: [{
    id: "leccion-01",
    title: "Primera lección",
    objectives: ["Explicar el concepto"],
    content: "Explicación original con ejemplos.",
    practice: { prompt: "Resuelve el caso", criteria: ["Resultado correcto", "Justificación"] },
    assessment: { questions: 5, passScore: 0.7 },
  }],
  hours: { lessons: 2, practice: 1, assessment: 0.5, project: 0.5, total: 4 },
  review: { technical: true, pedagogical: true, reviewedAt: "2027-01-01T10:00:00Z", version: "1.0.0" },
});

test("un curso completo y revisado puede publicarse", () => {
  assert.deepEqual(evaluateCourseRelease(readyCourse()), { status: "available", blockers: [] });
});

test("sin lecciones se queda en Próximamente", () => {
  assert.equal(evaluateCourseRelease({ id: "futuro", title: "Futuro" }).status, "upcoming");
});

test("una lección sin práctica bloquea la disponibilidad", () => {
  const course = readyCourse();
  course.lessons[0].practice = null;
  const result = evaluateCourseRelease(course);
  assert.equal(result.status, "in_development");
  assert.ok(result.blockers.some((item) => item.includes("práctica")));
});

test("una evaluación sin nota mínima bloquea la disponibilidad", () => {
  const course = readyCourse();
  course.lessons[0].assessment.passScore = 0;
  const result = evaluateCourseRelease(course);
  assert.equal(result.status, "in_development");
  assert.ok(result.blockers.some((item) => item.includes("evaluación puntuable")));
});

test("una evaluación final puntuable cubre las lecciones sin evaluación individual", () => {
  const course = readyCourse();
  course.lessons[0].assessment = null;
  course.assessment = { questions: 20, passScore: 0.7 };
  assert.deepEqual(evaluateCourseRelease(course), { status: "available", blockers: [] });
});

test("el desglose de horas debe sumar el total declarado", () => {
  const course = readyCourse();
  course.hours.total = 8;
  const result = evaluateCourseRelease(course);
  assert.equal(result.status, "in_development");
  assert.ok(result.blockers.some((item) => item.includes("no coincide")));
});

test("contenido completo sin revisión humana queda En revisión", () => {
  const course = readyCourse();
  course.review.pedagogical = false;
  const result = evaluateCourseRelease(course);
  assert.equal(result.status, "in_review");
  assert.ok(result.blockers.some((item) => item.includes("revisión técnica")));
});

test("las etiquetas tienen fallback seguro y marcado estable", () => {
  assert.equal(releaseStatusLabel("available"), "Disponible");
  assert.equal(releaseStatusLabel("unexpected"), "En desarrollo");
  assert.match(releaseStatusMarkup("in_development"), /data-release-status="in_development"/);
});
