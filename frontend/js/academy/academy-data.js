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
     projects: { [idProyecto]: { checks: [idRequisito…], repo, demo, rubric: { [idCriterio]: 1-3 },
                                 delivered: ISO | null, at } },      gana el cambio más reciente
   }
   Los campos que esta versión no conoce se conservan (DEC-007): una versión más nueva puede añadir
   un registro de horas sin que esta lo borre al fusionar.

   Regla de evaluación: abrir o marcar una lección solo cuenta para el avance. Una competencia sube con
   quizzes aprobados y proyectos entregados, y nunca se declara «dominada» sin revisión humana: la
   entrega de un proyecto es una autoevaluación, PLD no ejecuta ni revisa el código del alumno. */

export const LIMITS = Object.freeze({ roadmaps: 8, lessons: 500, notes: 300, note: 2000, attempts: 10, projects: 200, url: 300, items: 30 });
/** Niveles de la autoevaluación de cada criterio de la rúbrica. */
export const RUBRIC_LEVELS = Object.freeze({ 1: "Aún no", 2: "En parte", 3: "Conseguido" });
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

export const emptyAcademy = () => ({ v: 1, roadmaps: { active: [], at: null }, lessons: {}, notes: {}, quizzes: {}, projects: {} });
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

const GITHUB_REPO = /^\/[A-Za-z0-9-]{1,39}\/[A-Za-z0-9._-]{1,100}(\/.*)?$/;

/** Problema de un enlace de proyecto, o "" si vale. repo: repositorio de https://github.com; demo: cualquier
    página https (GitHub Pages, Netlify…). Vacío también vale: se guarda como «sin enlace». */
export function projectUrlProblem(kind, value) {
  const text = typeof value === "string" ? value.trim() : "";
  if (!text) return "";
  if (text.length > LIMITS.url) return `Como mucho ${LIMITS.url} caracteres.`;
  let url;
  try {
    url = new URL(text);
  } catch {
    return "No es una dirección web completa (empieza por https://).";
  }
  if (url.protocol !== "https:") return "Tiene que empezar por https://.";
  if (url.username || url.password) return "No puede llevar usuario ni contraseña.";
  if (kind === "repo") {
    if (url.hostname !== "github.com" || !GITHUB_REPO.test(url.pathname)) return "Tiene que ser un repositorio de GitHub: https://github.com/usuario/repositorio.";
  } else if (!url.hostname.includes(".")) return "La dirección no tiene un dominio válido.";
  return "";
}

const cleanUrl = (kind, value) => (typeof value === "string" && value.trim() && !projectUrlProblem(kind, value) ? new URL(value.trim()).href : "");

const PROJECT_KEYS = new Set(["checks", "repo", "demo", "rubric", "delivered", "at"]);

function cleanProject(p) {
  if (!isObject(p) || !isIso(p.at) || !(p.delivered === null || p.delivered === undefined || isIso(p.delivered))) return null;
  const checks = Array.isArray(p.checks) ? [...new Set(p.checks.filter(isId))].slice(0, LIMITS.items) : [];
  const rubric = {};
  if (isObject(p.rubric))
    for (const [id, level] of Object.entries(p.rubric)) {
      if (Object.keys(rubric).length >= LIMITS.items) break;
      if (isId(id) && [1, 2, 3].includes(level)) rubric[id] = level;
    }
  // Campos que esta versión no conoce (p. ej. comentarios de un mentor en una versión futura): se conservan (DEC-007)
  const extra = Object.fromEntries(Object.entries(p).filter(([key]) => !PROJECT_KEYS.has(key) && EXTRA_KEY.test(key)));
  return { ...extra, checks, repo: cleanUrl("repo", p.repo), demo: cleanUrl("demo", p.demo), rubric, delivered: p.delivered ?? null, at: p.at };
}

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
  doc.projects = cleanMap(value.projects, cleanProject, LIMITS.projects);
  return doc;
}

/** Fusiona la copia de la cuenta con la local sin perder nada: en cada elemento gana el cambio más reciente.
    Devuelve si cambió algo de lo que se ve. */
export function mergeAcademy(local, remote) {
  const other = cleanAcademy(remote);
  const before = JSON.stringify(local);
  if ((other.roadmaps.at ?? "") > (local.roadmaps.at ?? "")) local.roadmaps = other.roadmaps;
  for (const field of ["lessons", "notes", "projects"]) {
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

/** Entrega de un proyecto tal como está guardada (vacía si aún no se ha tocado). */
export const projectOf = (doc, projectId) => own(doc.projects, projectId) ?? { checks: [], repo: "", demo: "", rubric: {}, delivered: null, at: null };

function editProject(doc, projectId, change, now) {
  if (!isId(projectId)) return false;
  if (!own(doc.projects, projectId) && Object.keys(doc.projects).length >= LIMITS.projects) return false;
  const p = structuredClone(projectOf(doc, projectId));
  change(p);
  p.at = now.toISOString();
  doc.projects[projectId] = p;
  return true;
}

/** Marca o desmarca un requisito de la lista de comprobación. */
export function setProjectCheck(doc, projectId, requirementId, checked, now = new Date()) {
  if (!isId(requirementId)) return false;
  return editProject(doc, projectId, (p) => {
    p.checks = p.checks.filter((id) => id !== requirementId);
    if (checked) p.checks = [...p.checks, requirementId].slice(0, LIMITS.items);
  }, now);
}

/** Guarda el enlace al repositorio (kind "repo") o a la demo ("demo"). Devuelve el problema si no vale. */
export function setProjectUrl(doc, projectId, kind, value, now = new Date()) {
  if (kind !== "repo" && kind !== "demo") return "Enlace desconocido.";
  const problem = projectUrlProblem(kind, value);
  if (problem) return problem;
  editProject(doc, projectId, (p) => {
    p[kind] = cleanUrl(kind, value);
  }, now);
  return "";
}

/** Autoevaluación de un criterio de la rúbrica (1 aún no, 2 en parte, 3 conseguido). */
export function setProjectRubric(doc, projectId, criterionId, level, now = new Date()) {
  if (!isId(criterionId) || ![1, 2, 3].includes(level)) return false;
  return editProject(doc, projectId, (p) => {
    p.rubric = { ...p.rubric, [criterionId]: level };
  }, now);
}

/** Lo que falta para poder entregar un proyecto del catálogo (lista vacía = se puede entregar). */
export function projectMissing(doc, project) {
  const p = projectOf(doc, project.id);
  const missing = [];
  const pending = project.requirements.filter((r) => !p.checks.includes(r.id)).length;
  if (pending) missing.push(pending === 1 ? "Falta 1 requisito por comprobar." : `Faltan ${pending} requisitos por comprobar.`);
  if (!p.repo) missing.push("Falta el enlace al repositorio de GitHub.");
  if (project.demo && !p.demo) missing.push("Falta el enlace a la demo publicada.");
  const unrated = project.rubric.filter((c) => !own(p.rubric, c.id)).length;
  if (unrated) missing.push(unrated === 1 ? "Falta 1 criterio de la rúbrica por autoevaluar." : `Faltan ${unrated} criterios de la rúbrica por autoevaluar.`);
  return missing;
}

/** Entrega el proyecto (o la vuelve a abrir con `delivered` false). Devuelve lo que falta: si falta algo, no entrega. */
export function deliverProject(doc, project, delivered = true, now = new Date()) {
  const missing = delivered ? projectMissing(doc, project) : [];
  if (missing.length) return missing;
  editProject(doc, project.id, (p) => {
    p.delivered = delivered ? (p.delivered ?? now.toISOString()) : null;
  }, now);
  return [];
}

/** Entregado y todavía completo (si el catálogo añade un requisito, vuelve a quedar pendiente). */
export const projectDelivered = (doc, project) => Boolean(projectOf(doc, project.id).delivered) && !projectMissing(doc, project).length;

/** Estado de un proyecto: delivered, started (algo hecho) o pending. */
export function projectStatus(doc, project) {
  if (projectDelivered(doc, project)) return "delivered";
  const p = projectOf(doc, project.id);
  return p.at && (p.checks.length || p.repo || p.demo || Object.keys(p.rubric).length) ? "started" : "pending";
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
  const projects = new Map();
  for (const m of catalog.modules) for (const project of m.projects ?? []) projects.set(project.id, { ...project, module: m.id });
  return { catalog, modules, lessons, roadmaps, skills, projects };
}

/** Peso de un módulo en el avance: cada lección cuenta dos (hecha y quiz), cada proyecto tres y la evaluación uno. */
const PROJECT_WEIGHT = 3;
const moduleWeight = (module) => (module.lessons?.length ?? 0) * 2 + (module.projects?.length ?? 0) * PROJECT_WEIGHT + (module.test ? 1 : 0);

/** Avance de un módulo: lecciones hechas, quizzes de lección aprobados, proyectos entregados y evaluación. */
export function moduleProgress(doc, module) {
  const lessons = module.lessons ?? [];
  const projects = module.projects ?? [];
  const done = lessons.filter((l) => isLessonDone(doc, l.id)).length;
  const quizzes = lessons.filter((l) => quizPassed(doc, l.id)).length;
  const delivered = projects.filter((p) => projectDelivered(doc, p)).length;
  const test = module.test ? quizPassed(doc, module.test.id, module.test.pass) : false;
  const total = moduleWeight(module);
  const reached = done + quizzes + delivered * PROJECT_WEIGHT + (test ? 1 : 0);
  return {
    lessons: lessons.length,
    done,
    quizzes,
    projects: projects.length,
    delivered,
    test,
    minutes: lessons.filter((l) => isLessonDone(doc, l.id)).reduce((s, l) => s + l.minutes, 0),
    percent: total ? Math.round((reached / total) * 100) : 0,
  };
}

/** Un módulo con contenido está superado cuando están hechas sus lecciones, aprobados sus quizzes y su
    evaluación, y entregados sus proyectos. */
export function moduleComplete(doc, module) {
  if (module.status !== "active") return false;
  const p = moduleProgress(doc, module);
  return p.done === p.lessons && p.quizzes === p.lessons && p.delivered === p.projects && p.test;
}

/** Estado de un módulo: planned (aún sin contenido), locked (faltan módulos previos), done, started o available. */
export function moduleStatus(doc, index, module) {
  if (module.status !== "active") return "planned";
  const missing = module.requires.filter((id) => !moduleComplete(doc, index.modules.get(id) ?? { status: "planned" }));
  if (missing.length) return "locked";
  if (moduleComplete(doc, module)) return "done";
  const p = moduleProgress(doc, module);
  return p.done || p.quizzes || p.delivered || (module.projects ?? []).some((x) => projectStatus(doc, x) !== "pending") ? "started" : "available";
}

/** Módulos previos que faltan por superar. */
export const missingRequirements = (doc, index, module) =>
  module.requires.filter((id) => !moduleComplete(doc, index.modules.get(id) ?? { status: "planned" })).map((id) => index.modules.get(id));

/** Avance de una ruta sobre sus módulos con contenido, y cuántos tiene aún en preparación. */
export function roadmapProgress(doc, index, roadmap) {
  const modules = roadmap.modules.map((id) => index.modules.get(id)).filter(Boolean);
  const active = modules.filter((m) => m.status === "active");
  const parts = active.map((m) => moduleProgress(doc, m));
  const weights = active.map(moduleWeight);
  const total = weights.reduce((a, b) => a + b, 0);
  const reached = parts.reduce((sum, p, i) => sum + (p.percent * weights[i]) / 100, 0);
  return {
    modules: modules.length,
    available: active.length,
    planned: modules.length - active.length,
    completed: active.filter((m) => moduleComplete(doc, m)).length,
    lessonsDone: parts.reduce((s, p) => s + p.done, 0),
    lessons: parts.reduce((s, p) => s + p.lessons, 0),
    projectsDelivered: parts.reduce((s, p) => s + p.delivered, 0),
    projects: parts.reduce((s, p) => s + p.projects, 0),
    minutes: parts.reduce((s, p) => s + p.minutes, 0),
    percent: total ? Math.round((reached / total) * 100) : 0,
  };
}

/** Siguiente actividad de una ruta, en orden: lección sin hacer, quiz sin aprobar, proyecto que toca después
    de esa lección y evaluación del módulo (se aprende haciendo: el proyecto va antes de seguir).
    Se salta los módulos bloqueados o en preparación. null si no queda nada disponible. */
export function nextActivity(doc, index, roadmap) {
  for (const id of roadmap.modules) {
    const module = index.modules.get(id);
    if (!module || moduleStatus(doc, index, module) === "planned" || moduleStatus(doc, index, module) === "locked") continue;
    for (const lesson of module.lessons) {
      if (!isLessonDone(doc, lesson.id)) return { kind: "lesson", module, lesson };
      if (!quizPassed(doc, lesson.id)) return { kind: "quiz", module, lesson };
      const project = (module.projects ?? []).find((p) => p.after === lesson.id && !projectDelivered(doc, p));
      if (project) return { kind: "project", module, project };
    }
    if (module.test && !quizPassed(doc, module.test.id, module.test.pass)) return { kind: "test", module };
  }
  return null;
}

export const SKILL_LEVELS = Object.freeze({
  none: "Sin empezar",
  progress: "En progreso",
  exercises: "Demostrada en ejercicios",
  projects: "Aplicada en proyectos (autoevaluada)",
});

/** Estado de una competencia a partir de quizzes y proyectos (nunca de lecciones abiertas o marcadas).
    «Demostrada en ejercicios» = aprobados todos los quizzes que la trabajan y la evaluación de su módulo.
    «Aplicada en proyectos» = además, entregados todos los proyectos que la trabajan (autoevaluados).
    No existe un nivel «dominada»: eso requiere que una persona revise los proyectos. */
export function skillStatus(doc, index, skillId) {
  const quizzes = [];
  const projects = [];
  for (const m of index.catalog.modules) {
    if (m.status !== "active") continue;
    for (const lesson of m.lessons) if (lesson.skills.includes(skillId)) quizzes.push({ id: lesson.id, pass: QUIZ_PASS });
    if (m.test?.skills?.includes(skillId)) quizzes.push({ id: m.test.id, pass: m.test.pass });
    for (const project of m.projects ?? []) if (project.skills?.includes(skillId)) projects.push(project);
  }
  const passed = quizzes.filter((q) => quizPassed(doc, q.id, q.pass)).length;
  const delivered = projects.filter((p) => projectDelivered(doc, p)).length;
  let level = !quizzes.length || (!passed && !delivered) ? "none" : passed === quizzes.length ? "exercises" : "progress";
  if (level === "exercises" && projects.length && delivered === projects.length) level = "projects";
  const skill = index.skills.get(skillId);
  return { id: skillId, title: skill?.title ?? skillId, requires: skill?.requires ?? [], passed, total: quizzes.length, delivered, projects: projects.length, level };
}
