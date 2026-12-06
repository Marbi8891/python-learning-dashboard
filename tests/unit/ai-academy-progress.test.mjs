// Progreso de AI Academy (ai-academy-progress.js): formato, migración de la primera versión y fusión.
import assert from "node:assert/strict";
import { test } from "node:test";
import { AI_ACADEMY_COURSES, aiCourseLessons } from "../../frontend/js/ai-academy-data.js";
import {
  LEGACY_AT,
  LESSON_ID,
  cleanAIAcademy,
  doneCount,
  fromLegacy,
  isLessonDone,
  mergeAIAcademy,
  setLesson,
} from "../../frontend/js/ai-academy-progress.js";

const T1 = new Date("2026-12-01T10:00:00Z");
const T2 = new Date("2026-12-02T10:00:00Z");

test("todos los temas del catálogo tienen un id que el progreso acepta", () => {
  for (const course of AI_ACADEMY_COURSES) for (const lesson of aiCourseLessons(course)) assert.match(lesson.id, LESSON_ID);
});

test("un documento cualquiera queda limpio, sin tirar el progreso válido por una entrada rota", () => {
  for (const raw of [null, "x", [], 7]) assert.deepEqual(cleanAIAcademy(raw), { v: 1, lessons: {} });
  const doc = cleanAIAcademy({
    lessons: { "ai-01-l1": { done: true, at: T1.toISOString() }, "ai-01-l2": null, "otra": { done: true, at: T1.toISOString() }, "ai-01-l3": { done: "sí", at: T1.toISOString() } },
    futuro: 1,
  });
  assert.deepEqual(Object.keys(doc.lessons), ["ai-01-l1"]);
  assert.equal(doc.futuro, 1);
});

test("el formato de la primera versión se migra sin perder temas", () => {
  const doc = fromLegacy({ "ai-01": ["ai-01-l1", "ai-01-l2", "basura"], "ai-02": "no" });
  assert.deepEqual(doc.lessons, { "ai-01-l1": { done: true, at: LEGACY_AT }, "ai-01-l2": { done: true, at: LEGACY_AT } });
  assert.deepEqual(fromLegacy(null), { v: 1, lessons: {} });
});

test("marcar y desmarcar cambia la fecha solo cuando cambia el estado", () => {
  const doc = cleanAIAcademy(null);
  setLesson(doc, "ai-01-l1", true, T1);
  setLesson(doc, "ai-01-l1", true, T2);
  assert.equal(doc.lessons["ai-01-l1"].at, T1.toISOString());
  setLesson(doc, "ai-01-l1", false, T2);
  assert.equal(isLessonDone(doc, "ai-01-l1"), false);
  setLesson(doc, "ai-01-l2", true, T2);
  assert.equal(doneCount(doc, ["ai-01-l1", "ai-01-l2", "ai-01-l3"]), 1);
});

test("al fusionar gana el cambio más reciente y el resultado no depende del orden", () => {
  const local = cleanAIAcademy({ lessons: { "ai-01-l1": { done: true, at: T1.toISOString() } } });
  assert.equal(mergeAIAcademy(local, { lessons: { "ai-01-l1": { done: false, at: T2.toISOString() } } }), true);
  assert.equal(isLessonDone(local, "ai-01-l1"), false);
  assert.equal(mergeAIAcademy(local, { lessons: { "ai-01-l1": { done: true, at: T1.toISOString() } } }), false);
  const a = { lessons: { "ai-02-l1": { done: true, at: LEGACY_AT } } };
  const b = { lessons: { "ai-02-l1": { done: false, at: LEGACY_AT } } };
  const ab = cleanAIAcademy(a);
  mergeAIAcademy(ab, b);
  const ba = cleanAIAcademy(b);
  mergeAIAcademy(ba, a);
  assert.deepEqual(ab, ba);
  assert.equal(mergeAIAcademy(ab, structuredClone(ab)), false);
});
