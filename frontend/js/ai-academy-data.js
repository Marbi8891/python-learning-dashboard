/* Progreso de AI Academy: forma del documento, limpieza, fusión y cambios.
   No toca el DOM ni la red (eso lo hace ai-academy-store.js), así que se prueba con node --test.

   Documento (pld:ai-academy:v1 en el navegador y /api/course-state/aiacademy en la cuenta):
     { v: 1, units: { "unidad-01": { done, at } }, quiz: { "unidad-01": { score, at } } }
   Igual que en el curso de ciberseguridad, cada unidad y cada cuestionario llevan la fecha de su
   último cambio: al fusionar dos copias gana el cambio más reciente. */

export const UNIT_ID = /^unidad-\d{2}$/;
export const MAX_SCORE = 3;
/** Aciertos necesarios para superar el cuestionario de una unidad. */
export const PASS_SCORE = 2;

const KNOWN = new Set(["v", "units", "quiz"]);

const isObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const isScore = (value) => Number.isInteger(value) && value >= 0 && value <= MAX_SCORE;

function isoOrNull(value) {
  if (typeof value !== "string" || value.length > 40) return null;
  const time = Date.parse(value);
  return Number.isNaN(time) ? null : new Date(time).toISOString();
}

/** Documento válido a partir de cualquier cosa. Conserva los campos que no conoce (DEC-007). */
export function cleanAIAcademy(raw) {
  const source = isObject(raw) ? raw : {};
  const doc = { v: 1, units: {}, quiz: {} };
  for (const [key, value] of Object.entries(source)) if (!KNOWN.has(key)) doc[key] = value;
  for (const [id, entry] of Object.entries(isObject(source.units) ? source.units : {})) {
    const at = isoOrNull(entry?.at);
    if (UNIT_ID.test(id) && isObject(entry) && typeof entry.done === "boolean" && at) doc.units[id] = { done: entry.done, at };
  }
  for (const [id, entry] of Object.entries(isObject(source.quiz) ? source.quiz : {})) {
    const at = isoOrNull(entry?.at);
    if (UNIT_ID.test(id) && isObject(entry) && isScore(entry.score) && at) doc.quiz[id] = { score: entry.score, at };
  }
  return doc;
}

// Gana el cambio más reciente; con la misma fecha, el que conserva más progreso (fusión conmutativa)
const newerUnit = (a, b) => a.at > b.at || (a.at === b.at && a.done && !b.done);
const newerQuiz = (a, b) => a.at > b.at || (a.at === b.at && a.score > b.score);

/** Fusiona en `local` la copia `remote`. Devuelve si `local` ha cambiado. */
export function mergeAIAcademy(local, remote) {
  const other = cleanAIAcademy(remote);
  let changed = false;
  for (const [field, newer] of [["units", newerUnit], ["quiz", newerQuiz]]) {
    for (const [id, entry] of Object.entries(other[field])) {
      if (!local[field][id] || newer(entry, local[field][id])) {
        local[field][id] = entry;
        changed = true;
      }
    }
  }
  for (const [key, value] of Object.entries(other)) {
    if (!(key in local)) {
      local[key] = value;
      changed = true;
    }
  }
  return changed;
}

export const isUnitDone = (doc, id) => doc.units[id]?.done === true;
/** Último resultado del cuestionario de la unidad, o undefined si no se ha hecho. */
export const unitQuizScore = (doc, id) => doc.quiz[id]?.score;

export function setUnitQuizScore(doc, id, score, now = new Date()) {
  if (UNIT_ID.test(id) && isScore(score)) doc.quiz[id] = { score, at: now.toISOString() };
}

/** Marca la unidad como completada o pendiente. Solo se completa con el cuestionario superado. */
export function toggleUnit(doc, id, now = new Date()) {
  if (!UNIT_ID.test(id)) return;
  const done = !isUnitDone(doc, id);
  if (done && (unitQuizScore(doc, id) ?? 0) < PASS_SCORE) return;
  doc.units[id] = { done, at: now.toISOString() };
}
