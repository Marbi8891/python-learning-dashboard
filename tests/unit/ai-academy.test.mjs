// AI Academy: contenido (data/ai-academy/course.json) y progreso (ai-academy-data.js).
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import {
  PASS_SCORE,
  cleanAIAcademy,
  isUnitDone,
  mergeAIAcademy,
  setUnitQuizScore,
  toggleUnit,
  unitQuizScore,
} from "../../frontend/js/ai-academy-data.js";

const course = JSON.parse(await readFile(new URL("../../frontend/data/ai-academy/course.json", import.meta.url), "utf8"));
const T1 = new Date("2026-12-01T10:00:00Z");
const T2 = new Date("2026-12-02T10:00:00Z");

test("cada unidad tiene contenidos, prácticas, entregables, documentación y cuestionario", () => {
  assert.ok(course.units.length >= 6);
  assert.ok(course.hoursPerUnit > 0);
  for (const [index, unit] of course.units.entries()) {
    assert.equal(unit.number, index + 1);
    assert.equal(unit.id, `unidad-${String(index + 1).padStart(2, "0")}`);
    assert.ok(unit.title.length > 5 && unit.goal.length > 15);
    assert.ok(unit.topics.length >= 4);
    assert.ok(unit.labs.length >= 3);
    assert.ok(unit.deliverables.length >= 2);
    assert.ok(unit.resources.length >= 2);
    assert.equal(unit.quiz.length, 3);
    for (const question of unit.quiz) {
      assert.equal(question.options.length, 4);
      assert.equal(new Set(question.options).size, 4, question.question);
      assert.ok(Number.isInteger(question.answer) && question.answer >= 0 && question.answer < 4, question.question);
    }
  }
});

test("las respuestas correctas no están siempre en la misma posición", () => {
  const positions = new Set(course.units.flatMap((unit) => unit.quiz.map((q) => q.answer)));
  assert.ok(positions.size >= 3);
});

test("sin APIs de pago: la documentación es gratuita y por https", () => {
  assert.ok(course.bibliography.length >= 4);
  for (const item of course.bibliography) assert.match(item.url, /^https:\/\//, item.title);
  const text = JSON.stringify(course).toLowerCase();
  for (const paid of ["api.openai.com", "api.anthropic.com", "api_key", "apikey"]) assert.ok(!text.includes(paid), paid);
});

test("un documento cualquiera queda limpio y conserva los campos que no conoce", () => {
  for (const raw of [null, "x", [], 7]) assert.deepEqual(cleanAIAcademy(raw), { v: 1, units: {}, quiz: {} });
  const doc = cleanAIAcademy({
    units: { "unidad-01": { done: true, at: T1.toISOString() }, "otra": { done: true, at: T1.toISOString() }, "unidad-02": { done: "sí", at: T1.toISOString() } },
    quiz: { "unidad-01": { score: 3, at: T1.toISOString() }, "unidad-02": { score: 9, at: T1.toISOString() } },
    futuro: { a: 1 },
  });
  assert.deepEqual(Object.keys(doc.units), ["unidad-01"]);
  assert.deepEqual(Object.keys(doc.quiz), ["unidad-01"]);
  assert.deepEqual(doc.futuro, { a: 1 });
});

test("una entrada nula no tira el resto del progreso", () => {
  const doc = cleanAIAcademy({
    units: { "unidad-01": null, "unidad-02": { done: true, at: T1.toISOString() } },
    quiz: { "unidad-01": null, "unidad-02": { score: 2, at: T1.toISOString() } },
  });
  assert.deepEqual(Object.keys(doc.units), ["unidad-02"]);
  assert.deepEqual(Object.keys(doc.quiz), ["unidad-02"]);
  const local = cleanAIAcademy(null);
  assert.equal(mergeAIAcademy(local, { units: { "unidad-03": null } }), false);
});

test("solo se completa una unidad con el cuestionario superado, y se puede desmarcar", () => {
  const doc = cleanAIAcademy(null);
  toggleUnit(doc, "unidad-01", T1);
  assert.equal(isUnitDone(doc, "unidad-01"), false);
  setUnitQuizScore(doc, "unidad-01", PASS_SCORE - 1, T1);
  toggleUnit(doc, "unidad-01", T1);
  assert.equal(isUnitDone(doc, "unidad-01"), false);
  setUnitQuizScore(doc, "unidad-01", PASS_SCORE, T1);
  assert.equal(unitQuizScore(doc, "unidad-01"), PASS_SCORE);
  toggleUnit(doc, "unidad-01", T1);
  assert.equal(isUnitDone(doc, "unidad-01"), true);
  toggleUnit(doc, "unidad-01", T2);
  assert.equal(isUnitDone(doc, "unidad-01"), false);
});

test("al fusionar gana el cambio más reciente y el resultado no depende del orden", () => {
  const local = cleanAIAcademy({ units: { "unidad-01": { done: true, at: T1.toISOString() } } });
  assert.equal(mergeAIAcademy(local, { units: { "unidad-01": { done: false, at: T2.toISOString() } } }), true);
  assert.equal(isUnitDone(local, "unidad-01"), false);
  assert.equal(mergeAIAcademy(local, { units: { "unidad-01": { done: true, at: T1.toISOString() } } }), false);

  const a = { units: { "unidad-02": { done: true, at: T1.toISOString() } }, quiz: { "unidad-02": { score: 2, at: T1.toISOString() } } };
  const b = { units: { "unidad-02": { done: false, at: T1.toISOString() } }, quiz: { "unidad-02": { score: 3, at: T1.toISOString() } } };
  const ab = cleanAIAcademy(a);
  mergeAIAcademy(ab, b);
  const ba = cleanAIAcademy(b);
  mergeAIAcademy(ba, a);
  assert.deepEqual(ab, ba);
  assert.equal(isUnitDone(ab, "unidad-02"), true);
  assert.equal(unitQuizScore(ab, "unidad-02"), 3);
  assert.equal(mergeAIAcademy(ab, structuredClone(ab)), false);
});
