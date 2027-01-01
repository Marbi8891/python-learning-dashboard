/** Validación común de disponibilidad de cursos (D5).
 *
 * Los generadores y catálogos adaptan sus formatos al contrato normalizado de abajo.
 * Esta función no cambia progreso ni contenido: solo evalúa evidencias de publicación.
 */
export const RELEASE_STATUS = Object.freeze({
  upcoming: "Próximamente",
  in_development: "En desarrollo",
  in_review: "En revisión",
  available: "Disponible",
  retired: "Retirado",
});

const filled = (value) => typeof value === "string" && value.trim().length > 0;
const positive = (value) => Number.isFinite(value) && value > 0;
const nonNegative = (value) => Number.isFinite(value) && value >= 0;
const isDate = (value) => typeof value === "string" && !Number.isNaN(Date.parse(value));

/**
 * Contrato normalizado:
 * {
 *   id, title,
 *   lessons: [{ id, title, objectives: string[], content: string,
 *     practice: { prompt: string, criteria: string[] },
 *     assessment: { questions: number, passScore: number } }],
 *   assessment?: { questions: number, passScore: number }, // evaluación final del curso
 *   hours: { lessons, practice, assessment, project, total },
 *   review: { technical: true, pedagogical: true, reviewedAt: ISO, version: string }
 * }
 *
 * Cada lección puede evaluarse por separado. Una evaluación final del curso también es válida
 * si el adaptador la representa como una lección evaluable o añade el campo assessment al curso.
 */
export function evaluateCourseRelease(course) {
  const blockers = [];
  if (!course || typeof course !== "object" || Array.isArray(course)) {
    return { status: "upcoming", blockers: ["No hay datos del curso."] };
  }
  if (!filled(course.id)) blockers.push("Falta el identificador del curso.");
  if (!filled(course.title)) blockers.push("Falta el título del curso.");

  const lessons = Array.isArray(course.lessons) ? course.lessons : [];
  if (!lessons.length) {
    blockers.push("No hay lecciones desarrolladas.");
    return { status: "upcoming", blockers };
  }
  const validAssessment = (assessment) => Number.isInteger(assessment?.questions) && assessment.questions > 0 &&
    Number.isFinite(assessment?.passScore) && assessment.passScore > 0 && assessment.passScore <= 1;
  const courseAssessmentValid = validAssessment(course.assessment);

  for (const [index, lesson] of lessons.entries()) {
    const where = `Lección ${lesson?.id || index + 1}`;
    if (!filled(lesson?.id) || !filled(lesson?.title)) blockers.push(`${where}: falta ID o título.`);
    if (!Array.isArray(lesson?.objectives) || !lesson.objectives.length || !lesson.objectives.every(filled)) {
      blockers.push(`${where}: faltan objetivos de aprendizaje.`);
    }
    if (!filled(lesson?.content)) blockers.push(`${where}: falta explicación didáctica.`);
    if (!filled(lesson?.practice?.prompt) || !Array.isArray(lesson?.practice?.criteria) ||
        !lesson.practice.criteria.length || !lesson.practice.criteria.every(filled)) {
      blockers.push(`${where}: falta una práctica con criterios de corrección.`);
    }
    if (!courseAssessmentValid && !validAssessment(lesson?.assessment)) {
      blockers.push(`${where}: falta una evaluación puntuable con nota mínima (de unidad o final).`);
    }
  }

  const hours = course.hours;
  const hourParts = ["lessons", "practice", "assessment", "project"];
  if (!hours || !hourParts.every((key) => nonNegative(hours[key])) ||
      !positive(hours.total)) {
    blockers.push("Falta el desglose de horas de estudio, prácticas, evaluación y proyecto.");
  } else {
    const sum = hourParts.reduce((total, key) => total + hours[key], 0);
    if (Math.abs(sum - hours.total) > 0.01) blockers.push("El total de horas no coincide con el desglose.");
  }

  const review = course.review;
  const reviewed = review?.technical === true && review?.pedagogical === true &&
    isDate(review?.reviewedAt) && filled(review?.version);
  if (!reviewed) blockers.push("Falta la revisión técnica y pedagógica humana de una versión identificada.");

  const evidenceComplete = blockers.every((item) => item.startsWith("Falta la revisión"));
  const status = blockers.length === 0 ? "available" : evidenceComplete ? "in_review" : "in_development";
  return { status, blockers };
}

export function releaseStatusLabel(status) {
  return RELEASE_STATUS[status] ?? RELEASE_STATUS.in_development;
}

export function releaseStatusMarkup(status) {
  const label = releaseStatusLabel(status);
  return `<span class="eyebrow" data-release-status="${status in RELEASE_STATUS ? status : "in_development"}">Estado del curso: ${label}</span>`;
}
