/* Rutas de aprendizaje (#/rutas, DEC-023): catálogo, progreso y documento de la selección. Sin DOM ni red:
   se prueba con node --test.

   Una ruta solo ORDENA cursos que ya existen. No guarda progreso ni da XP: cada paso se mide con el
   almacén de su curso (`measures`, que calcula paths-app.js) y el mismo criterio que usa ese curso.
   Lo único propio es qué rutas sigue el alumno:

     { v: 1, paths: { "python-developer": { active, at } } }

   Al fusionar dos copias gana el cambio más reciente de cada ruta, así que dejar una ruta en un dispositivo
   no la vuelve a activar el otro. */

/* Tipos de paso. «consulta» no se mide: es material de apoyo y no cuenta para terminar la ruta. */
export const STEP_KINDS = Object.freeze({
  course: "Curso",
  practice: "Práctica",
  exam: "Evaluación",
  guide: "Consulta",
});

/* measure: clave del resultado que mide el paso (null si no se mide).
   criterion: cuándo está hecho, con las palabras del curso. */
export const LEARNING_PATHS = Object.freeze([
  {
    id: "python-developer",
    title: "Python Developer",
    goal: "Programar en Python con soltura: resolver problemas, organizar el código con objetos y preparar el examen PCAP.",
    level: "Desde cero",
    entry: "No necesitas saber programar.",
    skills: ["Fundamentos de Python", "Funciones y estructuras de datos", "Programación orientada a objetos", "Excepciones y módulos"],
    duration: null,
    steps: [
      { id: "conceptos", kind: "practice", title: "Conceptos de programación con ejercicios", href: "#/aprender", measure: "concepts", criterion: "Todos los conceptos dominados" },
      { id: "programacion", kind: "course", title: "Programación en Python", href: "#/daw/programacion", measure: "course:programacion", criterion: "Todas las lecciones completadas" },
      { id: "poo", kind: "exam", title: "Evaluación final de programación orientada a objetos", href: "#/poo", measure: "poo-final", criterion: "21 aciertos de 30 en la evaluación final" },
      { id: "pcap", kind: "course", title: "Curso PCAP", href: "#/inicio", measure: "pcap-lessons", criterion: "Todas las lecciones completadas" },
      { id: "simulacro", kind: "exam", title: "Simulacro del examen PCAP", href: "#/pcap/simulacro", measure: "pcap-exam", criterion: "Un simulacro aprobado con el 70 %" },
    ],
    certificate: { href: "#/certificado", label: "Certificado de finalización del curso PCAP" },
    missing: [],
  },
  {
    id: "daw-developer",
    title: "DAW Developer",
    goal: "Practicar los módulos técnicos del ciclo de Desarrollo de Aplicaciones Web con los cursos disponibles.",
    level: "Ciclo formativo de grado superior",
    entry: "Pensada para quien cursa DAW. No sustituye las clases ni la evaluación del centro.",
    skills: ["Programación", "Bases de datos SQL", "Entornos de desarrollo", "XML, HTML y JSON", "JavaScript en el navegador"],
    duration: null,
    steps: [
      { id: "curriculo", kind: "guide", title: "Currículo oficial del ciclo", href: "#/daw/curriculo", measure: null, criterion: "" },
      { id: "programacion", kind: "course", title: "Programación", href: "#/daw/programacion", measure: "course:programacion", criterion: "Todas las lecciones completadas" },
      { id: "sql", kind: "course", title: "Bases de datos", href: "#/daw/sql", measure: "course:sql", criterion: "Todas las lecciones completadas" },
      { id: "entornos", kind: "course", title: "Entornos de desarrollo", href: "#/daw/entornos", measure: "course:entornos", criterion: "Todas las lecciones completadas" },
      { id: "marcas", kind: "course", title: "Lenguajes de marcas", href: "#/daw/marcas", measure: "course:marcas", criterion: "Todas las lecciones completadas" },
      { id: "js", kind: "course", title: "JavaScript", href: "#/daw/js", measure: "course:js", criterion: "Todas las lecciones completadas" },
    ],
    certificate: { href: "#/panel/logros", label: "Certificados de cada curso, en Mi panel" },
    missing: ["Sistemas informáticos (0483)", "Desarrollo web en entorno servidor (0613)", "Despliegue de aplicaciones web (0614)", "Diseño de interfaces web (0615)"],
  },
  {
    id: "web-developer",
    title: "Web Developer",
    goal: "Entender cómo funciona la web y construir páginas con HTML, CSS y JavaScript.",
    level: "Desde cero",
    entry: "Basta con manejar el ordenador y un navegador.",
    skills: ["Cómo funciona la web", "HTML y documentos estructurados", "JavaScript", "Git y herramientas"],
    duration: null,
    steps: [
      { id: "full-stack", kind: "course", title: "Desarrollo web full stack: fundamentos", href: "#/academia/full-stack", measure: "academy:full-stack", criterion: "Todas las lecciones publicadas completadas" },
      { id: "marcas", kind: "course", title: "Lenguajes de marcas", href: "#/daw/marcas", measure: "course:marcas", criterion: "Todas las lecciones completadas" },
      { id: "js", kind: "course", title: "JavaScript", href: "#/daw/js", measure: "course:js", criterion: "Todas las lecciones completadas" },
    ],
    certificate: null,
    missing: ["Los módulos 2 a 8 de la ruta full stack (HTML y CSS, React, backend…)"],
  },
  {
    id: "cybersecurity",
    title: "Cybersecurity",
    goal: "Aprender los fundamentos de la seguridad ofensiva y defensiva en un laboratorio propio y autorizado.",
    level: "Fundamentos a nivel técnico",
    entry: "Conviene tener soltura con el ordenador y nociones de Python.",
    skills: ["Redes y Linux", "Pentesting web", "Detección y respuesta", "Python para seguridad"],
    duration: "320 horas (16 semanas), según el plan del curso",
    steps: [
      { id: "programacion", kind: "course", title: "Base recomendada: Programación en Python", href: "#/daw/programacion", measure: "course:programacion", criterion: "Todas las lecciones completadas" },
      { id: "cyber", kind: "course", title: "Curso de Ciberseguridad", href: "#/ciberseguridad", measure: "cyber", criterion: "Las 16 semanas completadas, con su cuestionario aprobado" },
    ],
    certificate: null,
    missing: ["Los laboratorios se hacen en tu equipo: la plataforma no los comprueba"],
  },
  {
    id: "ai-engineer",
    title: "AI Engineer",
    goal: "Prepararte para integrar modelos de IA en aplicaciones, empezando por Python y los fundamentos de IA.",
    level: "Fundamentos (el resto está en preparación)",
    entry: "Conviene saber programar o hacer antes la ruta Python Developer.",
    skills: ["Python", "Fundamentos de IA"],
    duration: null,
    steps: [
      { id: "conceptos", kind: "practice", title: "Conceptos de programación con ejercicios", href: "#/aprender", measure: "concepts", criterion: "Todos los conceptos dominados" },
      { id: "fundamentos-ia", kind: "course", title: "Fundamentos de Inteligencia Artificial", href: "#/ai-academy/curso/ai-01", measure: "ai:ai-01", criterion: "Todas las lecciones completadas" },
      { id: "carrera", kind: "guide", title: "Mi Carrera en IA: competencias y plan profesional", href: "#/carrera", measure: null, criterion: "" },
      { id: "catalogo-ia", kind: "guide", title: "Temarios de los demás cursos de AI Academy", href: "#/ai-academy", measure: null, criterion: "" },
    ],
    certificate: null,
    missing: ["19 de los 20 cursos de AI Academy: solo está publicado su temario"],
  },
  {
    id: "excel-professional",
    title: "Excel Professional",
    goal: "Usar Excel en el trabajo: fórmulas, formato, funciones lógicas y cálculos con condiciones.",
    level: "Desde cero",
    entry: "No necesitas experiencia con hojas de cálculo.",
    skills: ["Fórmulas y referencias", "Formato profesional", "Funciones lógicas", "Agregación condicional"],
    duration: "120 horas el itinerario completo, según el plan del curso",
    steps: [
      { id: "excel", kind: "course", title: "Excel profesional", href: "#/academia/excel", measure: "excel", criterion: "Todas las unidades publicadas superadas (80 % del test y fórmulas obligatorias)" },
    ],
    certificate: null,
    missing: ["Los módulos a partir del M06"],
  },
]);

const BY_ID = new Map(LEARNING_PATHS.map((path) => [path.id, path]));
export const pathById = (id) => BY_ID.get(id) ?? null;

/** Pasos que cuentan para terminar la ruta. */
export const measuredSteps = (path) => path.steps.filter((step) => step.measure);
/** Medidas que necesita una lista de rutas, sin repetir. */
export const measuresOf = (paths) => [...new Set(paths.flatMap((path) => measuredSteps(path).map((step) => step.measure)))];

/**
 * Estado de cada paso y de la ruta.
 * @param {Map<string, {done: number, total: number, unit: string} | null>} measures null = no se pudo leer
 * @returns {{ steps: object[], done: number, total: number, known: boolean, complete: boolean, next: object | null }}
 *   `known` es false si falta alguna medida: entonces no se afirma ningún total.
 */
export function pathProgress(path, measures) {
  const steps = path.steps.map((step) => {
    if (!step.measure) return { ...step, status: "guide", value: null };
    const value = measures.get(step.measure) ?? null;
    if (!value || value.total <= 0) return { ...step, status: "unknown", value: null };
    return { ...step, status: value.done >= value.total ? "done" : value.done > 0 ? "started" : "todo", value };
  });
  const counted = steps.filter((step) => step.measure);
  const done = counted.filter((step) => step.status === "done").length;
  const known = counted.every((step) => step.status !== "unknown");
  return {
    steps,
    done,
    total: counted.length,
    known,
    complete: known && done === counted.length,
    next: counted.find((step) => step.status === "started" || step.status === "todo") ?? null,
  };
}

/* ---------- Documento de la selección ---------- */

const KNOWN = new Set(["v", "paths"]);
const PATH_ID = /^[a-z0-9][a-z0-9-]{0,39}$/;
const MAX_PATHS = 50;
const isObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);

function isoOrNull(value) {
  if (typeof value !== "string" || value.length > 40) return null;
  const time = Date.parse(value);
  return Number.isNaN(time) ? null : new Date(time).toISOString();
}

/** Documento válido a partir de cualquier cosa. Conserva los campos y rutas que no conoce (DEC-007). */
export function cleanPaths(raw) {
  const source = isObject(raw) ? raw : {};
  const doc = { v: 1, paths: {} };
  for (const [key, value] of Object.entries(source)) if (!KNOWN.has(key)) doc[key] = value;
  for (const [id, entry] of Object.entries(isObject(source.paths) ? source.paths : {}).slice(0, MAX_PATHS)) {
    const at = isObject(entry) ? isoOrNull(entry.at) : null;
    if (PATH_ID.test(id) && typeof entry?.active === "boolean" && at) doc.paths[id] = { active: entry.active, at };
  }
  return doc;
}

// Con la misma fecha se queda activa: la fusión no depende del orden
const newer = (a, b) => a.at > b.at || (a.at === b.at && a.active && !b.active);

/** Fusiona en `local` la copia `remote`. Devuelve si `local` ha cambiado. */
export function mergePaths(local, remote) {
  const other = cleanPaths(remote);
  let changed = false;
  for (const [id, entry] of Object.entries(other.paths)) {
    if (!local.paths[id] || newer(entry, local.paths[id])) {
      local.paths[id] = entry;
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

export const isFollowing = (doc, id) => doc.paths[id]?.active === true;
export const followedPaths = (doc) => LEARNING_PATHS.filter((path) => isFollowing(doc, path.id));

/** Sigue o deja una ruta. La fecha es siempre posterior a la del cambio anterior (relojes atrasados). */
export function setFollowing(doc, id, active, now = new Date()) {
  if (!BY_ID.has(id) || isFollowing(doc, id) === active) return false;
  const before = doc.paths[id]?.at;
  const time = before ? Math.max(now.getTime(), Date.parse(before) + 1) : now.getTime();
  doc.paths[id] = { active, at: new Date(time).toISOString() };
  return true;
}
