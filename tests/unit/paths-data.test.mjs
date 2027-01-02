// Rutas de aprendizaje (DEC-023): catálogo coherente con los cursos reales, progreso y fusión.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { aiCourseById, aiCourseLessons, AI_ACADEMY_COURSES } from "../../frontend/js/ai-academy-data.js";
import { AI_LESSONS } from "../../frontend/js/ai-academy-lessons.js";
import { DAW_COURSES } from "../../frontend/js/catalog.js";
import {
  cleanPaths,
  followedPaths,
  isFollowing,
  LEARNING_PATHS,
  measuredSteps,
  measuresOf,
  mergePaths,
  pathById,
  pathProgress,
  setFollowing,
  STEP_KINDS,
} from "../../frontend/js/paths/paths-data.js";

const read = (path) => readFileSync(new URL(`../../frontend/${path}`, import.meta.url), "utf8");
const app = read("js/paths/paths-app.js");
const value = (done, total) => ({ done, total, unit: "lecciones" });

test("están las seis rutas previstas, sin ids repetidos y con toda su ficha", () => {
  assert.deepEqual(LEARNING_PATHS.map((p) => p.id), ["python-developer", "daw-developer", "web-developer", "cybersecurity", "ai-engineer", "excel-professional"]);
  for (const path of LEARNING_PATHS) {
    for (const field of ["title", "goal", "level", "entry"]) assert.ok(path[field].length > 3, `${path.id}.${field}`);
    assert.ok(path.skills.length > 0 && measuredSteps(path).length > 0, path.id);
    assert.equal(new Set(path.steps.map((s) => s.id)).size, path.steps.length, path.id);
    for (const step of path.steps) {
      assert.ok(STEP_KINDS[step.kind], `${path.id}/${step.id}`);
      assert.match(step.href, /^#\//);
      assert.equal(step.kind === "guide", step.measure === null, `${path.id}/${step.id}: solo la consulta se queda sin medir`);
      assert.equal(Boolean(step.criterion), Boolean(step.measure), `${path.id}/${step.id}: cada paso medido dice cuándo está hecho`);
    }
  }
});

test("cada medida apunta a algo que existe: ningún paso lleva a un curso vacío", () => {
  const daw = new Set(DAW_COURSES.map((c) => c.id));
  const roadmaps = JSON.parse(read("data/academia/programming.json")).roadmaps;
  for (const key of measuresOf(LEARNING_PATHS)) {
    const [name, arg] = key.split(":");
    assert.ok(app.includes(`  ${name}: `) || app.includes(`  "${name}": `), `paths-app.js no sabe medir «${key}»`);
    if (name === "course") assert.ok(daw.has(arg) && existsSync(new URL(`../../frontend/data/courses/${arg}/lessons.json`, import.meta.url)), key);
    if (name === "ai") assert.ok(aiCourseLessons(aiCourseById(arg)).some((l) => AI_LESSONS[l.id]), `${key} no tiene lecciones escritas`);
    if (name === "academy") assert.equal(roadmaps.find((r) => r.id === arg)?.status, "active", key);
  }
});

test("lo que dice que falta en AI Academy coincide con las lecciones escritas", () => {
  const empty = AI_ACADEMY_COURSES.filter((c) => !aiCourseLessons(c).some((l) => AI_LESSONS[l.id])).length;
  assert.ok(pathById("ai-engineer").missing[0].startsWith(`${empty} de los ${AI_ACADEMY_COURSES.length} cursos`), "actualiza `missing` al publicar lecciones");
});

test("progreso: hecho, en curso, pendiente y siguiente paso", () => {
  const path = pathById("web-developer");
  const progress = pathProgress(path, new Map([["academy:full-stack", value(11, 11)], ["course:marcas", value(2, 6)], ["course:js", value(0, 10)]]));
  assert.deepEqual(progress.steps.map((s) => s.status), ["done", "started", "todo"]);
  assert.equal(progress.done, 1);
  assert.equal(progress.next.id, "marcas");
  assert.equal(progress.complete, false);
});

test("la consulta no cuenta: la ruta se termina con los pasos medidos", () => {
  const path = pathById("ai-engineer");
  const all = new Map(measuresOf([path]).map((key) => [key, value(3, 3)]));
  const progress = pathProgress(path, all);
  assert.equal(progress.complete, true);
  assert.equal(progress.total, 2);
  assert.equal(progress.next, null);
});

test("si falta un dato no se afirma nada: ni terminada ni a cero", () => {
  const path = pathById("web-developer");
  const progress = pathProgress(path, new Map([["academy:full-stack", value(11, 11)], ["course:marcas", null], ["course:js", value(10, 10)]]));
  assert.equal(progress.known, false);
  assert.equal(progress.complete, false);
  assert.equal(progress.steps[1].status, "unknown");
  assert.equal(pathProgress(path, new Map([["academy:full-stack", value(0, 0)]])).steps[0].status, "unknown", "un curso sin lecciones no está hecho");
});

test("seguir y dejar rutas; una ruta que no existe no se guarda", () => {
  const doc = cleanPaths(null);
  assert.equal(setFollowing(doc, "web-developer", true), true);
  assert.equal(setFollowing(doc, "web-developer", true), false);
  assert.equal(setFollowing(doc, "no-existe", true), false);
  assert.deepEqual(followedPaths(doc).map((p) => p.id), ["web-developer"]);
});

test("fusión: gana el cambio más reciente, en cualquier orden", () => {
  const a = cleanPaths({ paths: { "web-developer": { active: true, at: "2026-12-01T10:00:00.000Z" } } });
  const b = cleanPaths({ paths: { "web-developer": { active: false, at: "2026-12-02T10:00:00.000Z" }, cybersecurity: { active: true, at: "2026-12-01T10:00:00.000Z" } } });
  const ab = structuredClone(a);
  const ba = structuredClone(b);
  assert.equal(mergePaths(ab, b), true);
  assert.equal(mergePaths(ba, a), false);
  assert.deepEqual(ab, ba);
  assert.equal(isFollowing(ab, "web-developer"), false);
  assert.equal(isFollowing(ab, "cybersecurity"), true);
});

test("un reloj atrasado no deja el cambio por detrás del anterior", () => {
  const doc = cleanPaths({ paths: { "web-developer": { active: true, at: "2030-01-01T00:00:00.000Z" } } });
  setFollowing(doc, "web-developer", false, new Date("2026-12-30T00:00:00Z"));
  assert.ok(doc.paths["web-developer"].at > "2030-01-01T00:00:00.000Z");
});

test("limpieza: descarta lo dañado y conserva lo que no conoce (DEC-007)", () => {
  const doc = cleanPaths({ nuevo: 1, paths: { futura: { active: true, at: "2026-12-01T10:00:00Z" }, "<x>": { active: true, at: "2026-12-01T10:00:00Z" }, "web-developer": { active: "sí", at: "x" } } });
  assert.deepEqual(doc, { v: 1, nuevo: 1, paths: { futura: { active: true, at: "2026-12-01T10:00:00.000Z" } } });
  for (const bad of [null, [], "x", { paths: [] }]) assert.deepEqual(cleanPaths(bad), { v: 1, paths: {} });
  assert.deepEqual(followedPaths(doc), [], "una ruta desconocida no se pinta");
});
