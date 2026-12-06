/* Academia de programación (DEC-022): documento `academy` y cálculos puros. No toca el DOM ni
   localStorage (eso lo hace academy-store.js), así que se prueba con node --test.

   El catálogo (data/academia/programming.json) lo genera scripts/academy/build_academy.py. El progreso
   se guarda por lección, quiz y proyecto, nunca por ruta: varias rutas activas que comparten un módulo
   comparten también lo hecho en él, sin copias.

   Documento (clave pld:academy y /api/course-state/academy):
   {
     v: 1,
     roadmaps: { active: [idRuta…], at: ISO | null },
     lessons:  { [idLección]: { done: ISO | null, at } },        done null = se desmarcó (gana el último)
     notes:    { [idLección]: { text, at } },                     texto plano; "" = nota borrada
     quizzes:  { [idLección | idEvaluación]: [ { score: 0-1, at } ] },   últimos LIMITS.attempts + el mejor
   }
   Los campos que esta versión no conoce se conservan (DEC-007): una versión más nueva puede añadir
   proyectos o registro de horas sin que esta los borre al fusionar.

   Regla de evaluación: abrir o marcar una lección solo cuenta para el avance. Una competencia sube con
   quizzes aprobados (y, cuando existan, proyectos), y nunca se declara «dominada» sin revisión humana. */

export const LIMITS = Object.freeze({ roadmaps: 8, lessons: 500, notes: 300, note: 2000, attempts: 10 });
/** Nota mínima de un quiz de lección. La evaluación de cada módulo trae la suya (`test.pass`). */
export const QUIZ_PASS = 0.7;

const ISO = /^\d{4}-\d{2}-\d{2}T[\d:.+-]+Z?$/;
const ID = /^[a-z0-9][a-z0-9-]{0,60}$/;
const EXTRA_KEY = /^[a-zA-Z][a-zA-Z0-9]{0,30}$/;
const isObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const isIso = (value) => typeof value === "string" && ISO.test(value);
export const isId = (value) => typeof value === "string" && ID.test(value);
const later = (a, b) => ((a?.at ?? "") >= (b?.at ?? "") ? a : b);
/** Entrada propia de un mapa del documento: un id como «constructor» no lee lo heredado de Object. */
const own = (map, id) => (Object.hasOwn(map, id) ? map[id] : undefined);

/** Intentos en orden de fecha, como mucho LIMITS.attempts: los más recientes y, siempre, el de mejor
    nota (la vista dice «se guarda tu mejor nota»: diez suspensos seguidos no quitan un aprobado). */
export function trimAttempts(list) {
  const sorted = [...list].sort((a, b) => a.at.localeCompare(b.at));
  if (sorted.length <= LIMITS.attempts) return sorted;
  const best = sorted.reduce((top, a) => (a.score > top.score ? a : top), sorted[0]);
  const recent = sorted.slice(-LIMITS.attempts);
  return recent.includes(best) ? recent : [best, ...sorted.slice(-(LIMITS.attempts - 1))];
}

/** Fusiona un bloque que esta versión no conoce sin perder entradas de ninguna copia: en los objetos se
    unen las claves (recursivamente) y en las listas se añaden los elementos que falten. */
function mergeUnknown(mine, other) {
  if (isObject(mine) && isObject(other)) {
    for (const [key, value] of Object.entries(other)) mine[key] = Object.hasOwn(mine, key) ? mergeUnknown(mine[key], value) : value;
    return mine;
  }
  if (Array.isArray(mine) && Array.isArray(other)) {
    const seen = new Set(mine.map((item) => JSON.stringify(item)));
    return [...mine, ...other.filter((item) => !seen.has(JSON.stringify(item)))];
  }
  return mine;
}

export const emptyAcademy = () => ({ v: 1, roadmaps: { active: [], at: null }, lessons: {}, notes: {}, quizzes: {} });
const KNOWN = new Set(Object.keys(emptyAcademy()));

/** Texto de una nota: sin caracteres de control salvo saltos de línea y tabuladores, recortado. */
export const cleanNote = (value) =>
  typeof value === "string" ? value.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "").slice(0, LIMITS.note) : "";

function cleanMap(raw, clean, max) {
  const out = {};
  if (!isObject(raw)) return out;
  for (const [id, value] of Object.entries(raw)) {
    if (Object.keys(out).length >= max) break;
    if (!isId(id)) continue;
    const item = clean(value);
    if (item) out[id] = item;
  }
  return out;
}

const cleanAttempts = (list) =>
  trimAttempts(
    (Array.isArray(list) ? list : [])
      .filter((a) => isObject(a) && typeof a.score === "number" && a.score >= 0 && a.score <= 1 && isIso(a.at))
      .map((a) => ({ score: a.score, at: a.at })),
  );

/** Valida un documento que llega de fuera (localStorage o la cuenta). Conserva los bloques que no conoce. */
export function cleanAcademy(value) {
  const doc = emptyAcademy();
  if (!isObject(value)) return doc;
  for (const [key, raw] of Object.entries(value)) if (!KNOWN.has(key) && EXTRA_KEY.test(key)) doc[key] = raw;
  if (isObject(value.roadmaps)) {
    const active = Array.isArray(value.roadmaps.active) ? value.roadmaps.active.filter(isId) : [];
    doc.roadmaps.active = [...new Set(active)].slice(0, LIMITS.roadmaps);
    doc.roadmaps.at = isIso(value.roadmaps.at) ? value.roadmaps.at : null;
  }
  doc.lessons = cleanMap(value.lessons, (l) => (isObject(l) && isIso(l.at) && (l.done === null || isIso(l.done)) ? { done: l.done, at: l.at } : null), LIMITS.lessons);
  doc.notes = cleanMap(value.notes, (n) => (isObject(n) && isIso(n.at) && typeof n.text === "string" ? { text: cleanNote(n.text), at: n.at } : null), LIMITS.notes);
  doc.quizzes = cleanMap(value.quizzes, (list) => {
    const attempts = cleanAttempts(list);
    return attempts.length ? attempts : null;
  }, LIMITS.lessons);
  return doc;
}

/** Fusiona la copia de la cuenta con la local sin perder nada: en cada elemento gana el cambio más reciente.
    Devuelve si cambió algo de lo que se ve. */
export function mergeAcademy(local, remote) {
  const other = cleanAcademy(remote);
  const before = JSON.stringify(local);
  if ((other.roadmaps.at ?? "") > (local.roadmaps.at ?? "")) local.roadmaps = other.roadmaps;
  for (const field of ["lessons", "notes"]) {
    for (const [id, item] of Object.entries(other[field])) local[field][id] = own(local[field], id) ? later(local[field][id], item) : item;
  }
  for (const [id, attempts] of Object.entries(other.quizzes)) {
    const all = new Map([...(own(local.quizzes, id) ?? []), ...attempts].map((a) => [a.at, a]));
    local.quizzes[id] = trimAttempts([...all.values()]);
  }
  // Bloques de una versión más nueva (DEC-007): se conservan y se fusionan sin perder entradas (DEC-002)
  for (const [key, raw] of Object.entries(other)) {
    if (KNOWN.has(key)) continue;
    local[key] = Object.hasOwn(local, key) ? mergeUnknown(local[key], raw) : raw;
  }
  return JSON.stringify(local) !== before;
}

/* ---------- Cambios (los llama la interfaz; después, saveAcademy) ---------- */

/** Activa o desactiva una ruta. Varias pueden estar activas a la vez. */
export function setRoadmapActive(doc, roadmapId, active, now = new Date()) {
  if (!isId(roadmapId)) return false;
  const list = doc.roadmaps.active.filter((id) => id !== roadmapId);
  if (active) {
    if (list.length >= LIMITS.roadmaps) return false;
    list.push(roadmapId);
  }
  doc.roadmaps = { active: list, at: now.toISOString() };
  return true;
}

export function setLessonDone(doc, lessonId, done, now = new Date()) {
  if (!isId(lessonId)) return;
  const at = now.toISOString();
  doc.lessons[lessonId] = { done: done ? (own(doc.lessons, lessonId)?.done ?? at) : null, at };
}

export function setNote(doc, lessonId, text, now = new Date()) {
  if (!isId(lessonId)) return;
  if (!own(doc.notes, lessonId) && Object.keys(doc.notes).length >= LIMITS.notes) return;
  doc.notes[lessonId] = { text: cleanNote(text), at: now.toISOString() };
}

/** Guarda un intento de quiz (score entre 0 y 1). */
export function recordQuiz(doc, quizId, score, now = new Date()) {
  if (!isId(quizId) || typeof score !== "number" || !(score >= 0 && score <= 1)) return;
  doc.quizzes[quizId] = trimAttempts([...(own(doc.quizzes, quizId) ?? []), { score, at: now.toISOString() }]);
}

/* ---------- Lecturas ---------- */

export const isLessonDone = (doc, lessonId) => Boolean(own(doc.lessons, lessonId)?.done);
export const noteOf = (doc, lessonId) => own(doc.notes, lessonId)?.text ?? "";
export const bestScore = (doc, quizId) => Math.max(-1, ...(own(doc.quizzes, quizId) ?? []).map((a) => a.score));
export const quizPassed = (doc, quizId, pass = QUIZ_PASS) => bestScore(doc, quizId) >= pass;

/** Corrige un quiz: `chosen` es la opción elegida en cada pregunta (null si falta). */
export function gradeQuiz(questions, chosen) {
  const results = questions.map((q, i) => chosen[i] === q.answer);
  const correct = results.filter(Boolean).length;
  return { correct, total: questions.length, score: questions.length ? correct / questions.length : 0, results };
}

/** Índice del catálogo: módulos, lecciones y rutas por id, y en qué módulo está cada lección. */
export function indexCatalog(catalog) {
  const modules = new Map(catalog.modules.map((m) => [m.id, m]));
  const lessons = new Map();
  for (const m of catalog.modules) for (const lesson of m.lessons ?? []) lessons.set(lesson.id, { ...lesson, module: m.id });
  const roadmaps = new Map(catalog.roadmaps.map((r) => [r.id, r]));
  const skills = new Map(catalog.skills.map((s) => [s.id, s]));
  return { catalog, modules, lessons, roadmaps, skills };
}

/** Avance de un módulo: lecciones hechas, quizzes de lección aprobados y evaluación del módulo. */
export function moduleProgress(doc, module) {
  const lessons = module.lessons ?? [];
  const done = lessons.filter((l) => isLessonDone(doc, l.id)).length;
  const quizzes = lessons.filter((l) => quizPassed(doc, l.id)).length;
  const test = module.test ? quizPassed(doc, module.test.id, module.test.pass) : false;
  const total = lessons.length * 2 + (module.test ? 1 : 0);
  const reached = done + quizzes + (test ? 1 : 0);
  return { lessons: lessons.length, done, quizzes, test, minutes: lessons.filter((l) => isLessonDone(doc, l.id)).reduce((s, l) => s + l.minutes, 0), percent: total ? Math.round((reached / total) * 100) : 0 };
}

/** Un módulo con contenido está superado cuando están hechas sus lecciones, aprobados sus quizzes y su
    evaluación. Los proyectos se suman a esta regla cuando tengan su espacio de entrega. */
export function moduleComplete(doc, module) {
  if (module.status !== "active") return false;
  const p = moduleProgress(doc, module);
  return p.done === p.lessons && p.quizzes === p.lessons && p.test;
}

/** Estado de un módulo: planned (aún sin contenido), locked (faltan módulos previos), done, started o available. */
export function moduleStatus(doc, index, module) {
  if (module.status !== "active") return "planned";
  const missing = module.requires.filter((id) => !moduleComplete(doc, index.modules.get(id) ?? { status: "planned" }));
  if (missing.length) return "locked";
  if (moduleComplete(doc, module)) return "done";
  const p = moduleProgress(doc, module);
  return p.done || p.quizzes ? "started" : "available";
}

/** Módulos previos que faltan por superar. */
export const missingRequirements = (doc, index, module) =>
  module.requires.filter((id) => !moduleComplete(doc, index.modules.get(id) ?? { status: "planned" })).map((id) => index.modules.get(id));

/** Avance de una ruta sobre sus módulos con contenido, y cuántos tiene aún en preparación. */
export function roadmapProgress(doc, index, roadmap) {
  const modules = roadmap.modules.map((id) => index.modules.get(id)).filter(Boolean);
  const active = modules.filter((m) => m.status === "active");
  const parts = active.map((m) => moduleProgress(doc, m));
  const weights = active.map((m) => (m.lessons?.length ?? 0) * 2 + (m.test ? 1 : 0));
  const total = weights.reduce((a, b) => a + b, 0);
  const reached = parts.reduce((sum, p, i) => sum + (p.percent * weights[i]) / 100, 0);
  return {
    modules: modules.length,
    available: active.length,
    planned: modules.length - active.length,
    completed: active.filter((m) => moduleComplete(doc, m)).length,
    lessonsDone: parts.reduce((s, p) => s + p.done, 0),
    lessons: parts.reduce((s, p) => s + p.lessons, 0),
    minutes: parts.reduce((s, p) => s + p.minutes, 0),
    percent: total ? Math.round((reached / total) * 100) : 0,
  };
}

/** Siguiente actividad de una ruta, en orden: lección sin hacer, quiz sin aprobar y evaluación del módulo.
    Se salta los módulos bloqueados o en preparación. null si no queda nada disponible. */
export function nextActivity(doc, index, roadmap) {
  for (const id of roadmap.modules) {
    const module = index.modules.get(id);
    if (!module || moduleStatus(doc, index, module) === "planned" || moduleStatus(doc, index, module) === "locked") continue;
    for (const lesson of module.lessons) {
      if (!isLessonDone(doc, lesson.id)) return { kind: "lesson", module, lesson };
      if (!quizPassed(doc, lesson.id)) return { kind: "quiz", module, lesson };
    }
    if (module.test && !quizPassed(doc, module.test.id, module.test.pass)) return { kind: "test", module };
  }
  return null;
}

export const SKILL_LEVELS = Object.freeze({
  none: "Sin empezar",
  progress: "En progreso",
  exercises: "Demostrada en ejercicios",
});

/** Estado de una competencia a partir de los quizzes (nunca de lecciones abiertas o marcadas).
    «Demostrada en ejercicios» = aprobados todos los quizzes que la trabajan y la evaluación de su módulo.
    No existe un nivel «dominada»: eso requiere proyectos revisados por una persona. */
export function skillStatus(doc, index, skillId) {
  const quizzes = [];
  for (const m of index.catalog.modules) {
    if (m.status !== "active") continue;
    for (const lesson of m.lessons) if (lesson.skills.includes(skillId)) quizzes.push({ id: lesson.id, pass: QUIZ_PASS });
    if (m.test?.skills?.includes(skillId)) quizzes.push({ id: m.test.id, pass: m.test.pass });
  }
  const passed = quizzes.filter((q) => quizPassed(doc, q.id, q.pass)).length;
  const level = !quizzes.length || !passed ? "none" : passed === quizzes.length ? "exercises" : "progress";
  const skill = index.skills.get(skillId);
  return { id: skillId, title: skill?.title ?? skillId, requires: skill?.requires ?? [], passed, total: quizzes.length, level };
}
