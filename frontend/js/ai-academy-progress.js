/* Progreso de AI Academy: forma del documento, limpieza, fusión y cambios.
   No toca el DOM ni la red (eso lo hace ai-academy-store.js), así que se prueba con node --test.

   Documento (pld:ai-academy:v1 en el navegador y /api/course-state/aiacademy en la cuenta):
     { v: 1, lessons: { "ai-01-l1": { done, at } } }
   Cada tema lleva la fecha de su último cambio: al fusionar dos copias gana el cambio más reciente,
   así que desmarcar un tema en un dispositivo no lo vuelve a marcar el otro.

   La primera versión guardaba { "ai-01": ["ai-01-l1", …] } en pld:ai-academy:progress, sin fechas y
   solo en el navegador. Se migra con la fecha 0 (LEGACY_AT): cualquier cambio con fecha lo sustituye. */

export const LESSON_ID = /^ai-\d{2}-l\d{1,3}$/;
export const LEGACY_AT = new Date(0).toISOString();
const KNOWN = new Set(["v", "lessons"]);

const isObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);

function isoOrNull(value) {
  if (typeof value !== "string" || value.length > 40) return null;
  const time = Date.parse(value);
  return Number.isNaN(time) ? null : new Date(time).toISOString();
}

/** Documento válido a partir de cualquier cosa. Conserva los campos que no conoce (DEC-007). */
export function cleanAIAcademy(raw) {
  const source = isObject(raw) ? raw : {};
  const doc = { v: 1, lessons: {} };
  for (const [key, value] of Object.entries(source)) if (!KNOWN.has(key)) doc[key] = value;
  for (const [id, entry] of Object.entries(isObject(source.lessons) ? source.lessons : {})) {
    const at = isObject(entry) ? isoOrNull(entry.at) : null;
    if (LESSON_ID.test(id) && typeof entry?.done === "boolean" && at) doc.lessons[id] = { done: entry.done, at };
  }
  return doc;
}

/** Documento a partir del formato de la primera versión ({ curso: [temas] }). */
export function fromLegacy(raw) {
  const doc = cleanAIAcademy(null);
  for (const list of Object.values(isObject(raw) ? raw : {})) {
    for (const id of Array.isArray(list) ? list : []) {
      if (typeof id === "string" && LESSON_ID.test(id)) doc.lessons[id] = { done: true, at: LEGACY_AT };
    }
  }
  return doc;
}

// Gana el cambio más reciente; con la misma fecha, el que conserva el tema hecho (fusión conmutativa)
const newer = (a, b) => a.at > b.at || (a.at === b.at && a.done && !b.done);

/** Fusiona en `local` la copia `remote`. Devuelve si `local` ha cambiado. */
export function mergeAIAcademy(local, remote) {
  const other = cleanAIAcademy(remote);
  let changed = false;
  for (const [id, entry] of Object.entries(other.lessons)) {
    if (!local.lessons[id] || newer(entry, local.lessons[id])) {
      local.lessons[id] = entry;
      changed = true;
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

export const isLessonDone = (doc, id) => doc.lessons[id]?.done === true;
/** Temas hechos de una lista de ids (los de un curso o un itinerario). */
export const doneCount = (doc, ids) => ids.filter((id) => isLessonDone(doc, id)).length;

/** Fecha para un cambio: la de ahora, pero siempre posterior a la del cambio anterior del tema (un
    reloj atrasado no puede dejar el cambio por detrás del que ya había y perderlo al fusionar). */
function stamp(doc, id, now) {
  const before = doc.lessons[id]?.at;
  const time = before ? Math.max(now.getTime(), Date.parse(before) + 1) : now.getTime();
  return new Date(time).toISOString();
}

/** Marca o desmarca un tema. */
export function setLesson(doc, id, done, now = new Date()) {
  if (LESSON_ID.test(id) && isLessonDone(doc, id) !== done) doc.lessons[id] = { done, at: stamp(doc, id, now) };
}

/** Reinicia los temas (de un curso): deja cada uno pendiente con fecha, aunque aquí no estuviera, para que
    la copia de la cuenta que aún no ha llegado no los vuelva a marcar al fusionarse. */
export function resetLessons(doc, ids, now = new Date()) {
  for (const id of ids) if (LESSON_ID.test(id)) doc.lessons[id] = { done: false, at: stamp(doc, id, now) };
}
