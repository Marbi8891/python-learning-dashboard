/* AI Academy (#/ai-academy): catálogo de 20 cursos, temario de cada curso y lecciones escritas.
   showPage() de app.js pinta la vista con renderAIAcademy(); aquí se atienden los controles por
   delegación (initAIAcademy), así que un repintado no deja escuchas colgando.
   El progreso (temas hechos) está en ai-academy-store.js: navegador y, con sesión, la cuenta.
   Sin estilos en línea (RT-004): las barras usan data-meter. */

import { AI_ACADEMY_TRACKS, AI_ACADEMY_COURSES, aiCourseById, aiCourseLessons } from "./ai-academy-data.js";
import { AI_LESSONS } from "./ai-academy-lessons.js";
import { escapeHtml } from "./markdown.js";
import { focusSelector, keepForms } from "./form-keep.js";
import { isLessonDone, resetLessons, setLesson } from "./ai-academy-progress.js";
import { aiAcademy, onAIAcademyMerged, saveAIAcademy } from "./ai-academy-store.js";

const ROOT="#/ai-academy";
const SITE="Python Learning Dashboard";
const $=(s,root=document)=>root.querySelector(s);
const lessonIds=(course)=>aiCourseLessons(course).map((lesson)=>lesson.id);
const progressFor=(courseId)=>{const course=aiCourseById(courseId);return course?lessonIds(course).filter((id)=>isLessonDone(aiAcademy,id)):[]};
let query=""; // búsqueda del catálogo: se conserva al repintar
const passedQuiz=new Set(); // lecciones con el quiz acertado en esta visita (habilita «completada»)
const matches=(course)=>!query||`${course.number} ${course.title} ${course.level} ${course.description} ${course.category}`.toLocaleLowerCase("es").includes(query);
/* Disponible = tiene lecciones escritas. Sale de AI_LESSONS: al añadir lecciones, el catálogo cambia solo. */
const writtenLessons=(course)=>aiCourseLessons(course).filter((lesson)=>AI_LESSONS[lesson.id]).length;
const isAvailable=(course)=>writtenLessons(course)>0;
const stateBadge=(course)=>isAvailable(course)?`<span class="ai-course-state ai-course-state--ready">Disponible</span>`:`<span class="ai-course-state">En preparación</span>`;
const totalLessons=(course)=>aiCourseLessons(course).length;
const courseProgress=(course)=>Math.round(progressFor(course.id).length/totalLessons(course)*100);
const courseHref=(id)=>`${ROOT}/curso/${encodeURIComponent(id)}`;
const lessonHref=(id)=>`${ROOT}/leccion/${encodeURIComponent(id)}`;

function courseCard(course){
 const done=progressFor(course.id).length, total=totalLessons(course);
 return `<article class="ai-course-card"${matches(course)?"":" hidden"}>
  <div class="ai-course-card__top"><span class="ai-course-number">${course.number}</span><span class="ai-course-tag">${escapeHtml(course.level)}</span>${stateBadge(course)}</div>
  <h3><a href="${courseHref(course.id)}">${escapeHtml(course.title)}</a></h3>
  <p>${escapeHtml(course.description)}</p>
  <div class="ai-course-card__meta"><span>${course.hours} h ${isAvailable(course)?"estimadas":"previstas"}${course.catalogHours?` · ${course.catalogHours} h catálogo`:""}</span><span>${done}/${total} temas</span></div>
  <div class="ai-meter" role="progressbar" aria-label="Progreso de ${escapeHtml(course.title)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${courseProgress(course)}"><span data-meter="${courseProgress(course)}"></span></div>
  <a class="btn btn--ghost ai-course-card__link" href="${courseHref(course.id)}">${isAvailable(course)?"Ver curso":"Ver temario"} <span aria-hidden="true">→</span></a>
 </article>`;
}
function trackCard(track){
 const courses=track.courseIds.map(aiCourseById).filter(Boolean), done=courses.reduce((n,c)=>n+progressFor(c.id).length,0), total=courses.reduce((n,c)=>n+totalLessons(c),0);
 return `<article class="ai-track-card"><div class="ai-track-card__head"><span class="ai-track-card__level">${escapeHtml(track.level)}</span><span>${track.hours} h previstas</span></div><h3>${escapeHtml(track.title)}</h3><p>${escapeHtml(track.description)}</p><p class="ai-track-card__state">${courses.filter(isAvailable).length} de ${courses.length} cursos disponibles</p><div class="ai-track-card__progress"><span>${done} de ${total} temas completados</span><span>${total?Math.round(done/total*100):0}%</span></div><div class="ai-meter" role="progressbar" aria-label="Progreso de ${escapeHtml(track.title)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${total?Math.round(done/total*100):0}"><span data-meter="${total?Math.round(done/total*100):0}"></span></div><div class="ai-track-card__courses">${courses.map(c=>`<a href="${courseHref(c.id)}">${escapeHtml(c.title)}${isAvailable(c)?" · disponible":""}</a>`).join("")}</div></article>`;
}
function renderCatalog(){
 const done=AI_ACADEMY_COURSES.reduce((n,c)=>n+progressFor(c.id).length,0), total=AI_ACADEMY_COURSES.reduce((n,c)=>n+totalLessons(c),0);
 const ready=AI_ACADEMY_COURSES.filter(isAvailable).length, pending=AI_ACADEMY_COURSES.length-ready;
 return `<div class="page ai-academy" id="ai-academy-page">
 <header class="ai-academy-hero"><div class="ai-academy-hero__copy"><p class="eyebrow">Python Learning Dashboard · Academy</p><h1 id="ai-academy-title" tabindex="-1">AI Academy</h1><p>Un currículo para aprender a utilizar la IA, desarrollar aplicaciones y desplegar sistemas inteligentes. Se publica por etapas: empieza por los cursos disponibles y consulta el temario del resto.</p><div class="ai-academy-hero__actions"><a class="btn btn--primary" href="${ROOT}" data-ai-section="ai-academy-tracks-title">Explorar itinerarios</a><a class="btn btn--ghost" href="${ROOT}" data-ai-section="ai-academy-courses-title">Ver cursos</a></div></div><div class="ai-academy-hero__stats"><div><strong>${ready}</strong><span>${ready===1?"curso disponible":"cursos disponibles"}</span></div><div><strong>${pending}</strong><span>en preparación</span></div><div><strong>${total?Math.round(done/total*100):0}%</strong><span>progreso personal</span></div></div></header>
 <div class="ai-academy-note" role="status"><strong>Currículo en desarrollo.</strong> Los cursos «Disponible» tienen lecciones con ejemplos y quiz. De los que están «En preparación» solo se ha publicado el temario. El progreso se guarda en este navegador y, si inicias sesión, también en tu cuenta.</div>
 <section id="ai-academy-tracks" class="ai-academy-section"><div class="ai-section-heading"><div><p class="eyebrow">Rutas formativas</p><h2 id="ai-academy-tracks-title" tabindex="-1">Elige tu itinerario</h2></div><p>Los cursos pueden compartirse entre rutas.</p></div><div class="ai-track-grid">${AI_ACADEMY_TRACKS.map(trackCard).join("")}</div></section>
 <section id="ai-academy-courses" class="ai-academy-section"><div class="ai-section-heading"><div><p class="eyebrow">Catálogo</p><h2 id="ai-academy-courses-title" tabindex="-1">Todos los cursos</h2></div><label class="ai-search-label">Buscar curso<input id="ai-academy-search" type="search" placeholder="Ej. agentes, Python, RAG…" autocomplete="off" value="${escapeHtml(query)}"></label></div><div class="ai-course-grid" id="ai-course-grid">${AI_ACADEMY_COURSES.map(courseCard).join("")}</div><p class="ai-empty" id="ai-course-empty" role="status"${AI_ACADEMY_COURSES.some(matches)?" hidden":""}>No hay cursos que coincidan con la búsqueda.</p></section>
 <section class="ai-academy-section ai-academy-final"><p class="eyebrow">Aprendizaje basado en proyectos</p><h2>Termina construyendo una solución</h2><p>El itinerario culmina en un proyecto con código, arquitectura, pruebas, evaluación de calidad, controles de seguridad, documentación y una demo.</p><a class="btn btn--primary" href="${courseHref("ai-20")}">Ver proyecto Capstone</a></section></div>`;
}
function renderCourse(course){
 const lessons=aiCourseLessons(course), completed=new Set(progressFor(course.id));
 const grouped=course.modules.map((module,moduleIndex)=>`<section class="ai-module"><header><span class="ai-module__index">M${String(moduleIndex+1).padStart(2,"0")}</span><div><h2>Unidad ${moduleIndex+1}</h2><p>${module.length} temas</p></div></header><ol class="ai-lesson-list">${module.map(title=>{const lesson=lessons.find(x=>x.title===title);return `<li><label class="ai-lesson-item"><input type="checkbox" id="ai-check-${lesson.id}" data-ai-lesson="${lesson.id}" ${AI_LESSONS[lesson.id]?"disabled":""} ${completed.has(lesson.id)?"checked":""}><span class="ai-lesson-item__title">${AI_LESSONS[lesson.id]?`<a href="${lessonHref(lesson.id)}">${escapeHtml(title)}</a>`:escapeHtml(title)}</span><span class="ai-lesson-item__status">${completed.has(lesson.id)?"Completado":AI_LESSONS[lesson.id]?"Lección":"En preparación"}</span></label></li>`}).join("")}</ol></section>`).join("");
 return `<div class="page ai-academy ai-course-detail"><a class="ai-back" href="${ROOT}">← Volver a AI Academy</a><header class="ai-course-hero"><p class="eyebrow">Curso ${course.number} · ${escapeHtml(course.category)}</p><h1 id="ai-academy-title" tabindex="-1">${escapeHtml(course.title)}</h1><p>${escapeHtml(course.description)}</p><div class="ai-course-hero__facts"><span>${course.hours} horas estimadas${course.catalogHours?` · ${course.catalogHours} h de optativas disponibles`:""}</span><span>${escapeHtml(course.level)}</span><span>${lessons.length} temas en el temario</span>${stateBadge(course)}</div><div class="ai-meter ai-meter--large" role="progressbar" aria-label="Progreso del curso" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${courseProgress(course)}"><span data-meter="${courseProgress(course)}"></span></div><p id="ai-course-progress-text">${progressFor(course.id).length} de ${lessons.length} temas marcados como completados</p></header><div class="ai-academy-note">${isAvailable(course)?`<strong>Curso disponible.</strong> ${writtenLessons(course)} de ${lessons.length} temas tienen lección con ejemplos y quiz. Completarlas es un seguimiento personal, no una acreditación.`:`<strong>Curso en preparación.</strong> Solo está publicado el temario. Marcar un tema sirve como seguimiento personal; no equivale a superar una evaluación ni acredita que el contenido esté impartido.`}</div><div class="ai-course-layout"><aside class="ai-course-summary"><h2>Sobre este curso</h2><p>${isAvailable(course)?"Cada lección tiene objetivos, explicación, un ejemplo y un quiz. Se completa al acertarlo.":"Esta versión muestra el índice curricular. Los temas tendrán lección, ejemplo y quiz cuando el curso se publique."}</p><div class="ai-course-summary__stats"><span><strong>${course.hours}</strong> horas</span><span><strong>${lessons.length}</strong> temas</span><span><strong>${courseProgress(course)}%</strong> progreso</span></div><button class="btn btn--ghost" id="ai-course-reset" type="button" data-course="${course.id}">Reiniciar progreso del curso</button></aside><div class="ai-course-modules">${grouped}</div></div></div>`;
}
const feedbackOf=new Map(); // último resultado del quiz de cada lección en esta visita

function renderLesson(lessonId){
 const lesson=AI_LESSONS[lessonId], course=lesson&&aiCourseById(lesson.courseId);
 if(!lesson||!course)return null;
 const all=aiCourseLessons(course), current=all.findIndex(x=>x.id===lessonId), previous=all[current-1], next=all[current+1];
 const done=isLessonDone(aiAcademy,lessonId), feedback=feedbackOf.get(lessonId);
 const sections=lesson.sections.map(section=>`<section class="ai-reading-section"><h2>${escapeHtml(section.heading)}</h2>${(section.paragraphs||[]).map(p=>`<p>${escapeHtml(p)}</p>`).join("")}${section.bullets?`<ul>${section.bullets.map(x=>`<li>${escapeHtml(x)}</li>`).join("")}</ul>`:""}</section>`).join("");
 const example=lesson.example?`<section class="ai-example"><h2>${escapeHtml(lesson.example.label)}</h2><pre><code>${escapeHtml(lesson.example.input)}</code></pre><p>${escapeHtml(lesson.example.explanation)}</p></section>`:"";
 const quiz=lesson.quiz?`<section class="ai-quiz" aria-labelledby="ai-quiz-title"><h2 id="ai-quiz-title">Comprueba lo aprendido</h2><p id="ai-quiz-question">${escapeHtml(lesson.quiz.question)}</p><form id="ai-lesson-quiz" data-lesson="${lessonId}" aria-labelledby="ai-quiz-question">${lesson.quiz.options.map((option,index)=>`<label class="ai-quiz-option"><input type="radio" id="ai-answer-${index}" name="answer" value="${index}" required><span>${escapeHtml(option)}</span></label>`).join("")}<button class="btn btn--primary" id="ai-quiz-check" type="submit">Comprobar respuesta</button></form><p id="ai-quiz-feedback" role="status" aria-live="polite"${feedback?` data-state="${feedback.state}"`:""}>${feedback?escapeHtml(feedback.text):""}</p><button class="btn btn--primary" id="ai-lesson-complete" type="button" data-lesson="${lessonId}" ${done?"hidden":""} ${passedQuiz.has(lessonId)?"":"disabled"}>Marcar lección como completada</button><p id="ai-lesson-done" tabindex="-1" ${done?"":"hidden"}>Lección completada. El progreso se guarda en este navegador y, si inicias sesión, también en tu cuenta.</p></section>`:"";
 return `<div class="page ai-academy ai-lesson-page"><a class="ai-back" href="${courseHref(course.id)}">← Volver al curso</a><header class="ai-lesson-header"><p class="eyebrow">${escapeHtml(course.title)} · Lección ${current+1} de ${all.length}</p><h1 id="ai-academy-title" tabindex="-1">${escapeHtml(lesson.title)}</h1><p>Objetivos de aprendizaje</p><ul>${lesson.objectives.map(x=>`<li>${escapeHtml(x)}</li>`).join("")}</ul></header>${sections}${example}${quiz}<nav class="ai-lesson-nav" aria-label="Navegación de lecciones">${previous?`<a class="btn btn--ghost" href="${lessonHref(previous.id)}">← Anterior</a>`:""}${next?`<a class="btn btn--primary" href="${lessonHref(next.id)}">Siguiente →</a>`:`<a class="btn btn--primary" href="${courseHref(course.id)}">Volver al índice del curso</a>`}</nav></div>`;
}

/** Qué hay en la ruta: { kind: "catalog" | "course" | "lesson" | "missing", course?, lesson? } */
/** decodeURIComponent que no rompe con una ruta mal escrita («%E0»…): null = no existe. */
function decode(text){try{return decodeURIComponent(text)}catch{return null}}

function routeOf(hash){
 if(hash.startsWith(ROOT+"/leccion/")){const id=decode(hash.slice((ROOT+"/leccion/").length));const lesson=id===null?null:AI_LESSONS[id];return lesson&&aiCourseById(lesson.courseId)?{kind:"lesson",id,lesson}:{kind:"missing"}}
 if(hash.startsWith(ROOT+"/curso/")){const id=decode(hash.slice((ROOT+"/curso/").length));const course=id===null?null:aiCourseById(id);return course?{kind:"course",course}:{kind:"missing"}}
 return hash===ROOT?{kind:"catalog"}:{kind:"missing"};
}

/** HTML de la vista para la ruta (#/ai-academy, …/curso/<id> o …/leccion/<id>). */
export function renderAIAcademy(hash){
 const route=routeOf(hash);
 if(route.kind==="lesson")return renderLesson(route.id);
 if(route.kind==="course")return renderCourse(route.course);
 if(route.kind==="missing")return `<div class="page ai-academy"><h1 id="ai-academy-title" tabindex="-1">Página no encontrada</h1><p>Este curso o esta lección no existe en AI Academy.</p><p><a href="${ROOT}">Volver a AI Academy</a></p></div>`;
 return renderCatalog();
}

/** Título de la pestaña para la ruta. */
export function aiAcademyTitle(hash){
 const route=routeOf(hash);
 if(route.kind==="lesson")return `${route.lesson.title} · AI Academy · ${SITE}`;
 if(route.kind==="course")return `${route.course.title} · AI Academy · ${SITE}`;
 return `AI Academy · ${SITE}`;
}

/** Repinta sin perder lo marcado en un formulario ni el foco (cambios que llegan de la cuenta). */
function repaint(){
 const view=$("#ai-academy-view"), focused=focusSelector(view);
 keepForms(view,()=>{view.innerHTML=renderAIAcademy(location.hash)});
 if(focused)view.querySelector(focused)?.focus({preventScroll:true});
}

const inAcademy=()=>location.hash===ROOT||location.hash.startsWith(ROOT+"/");

/** Atiende la vista. Lo llama app.js una vez, al cargar la zona. */
export function initAIAcademy(){
 const view=$("#ai-academy-view");
 view.addEventListener("input",(event)=>{
  if(event.target.id!=="ai-academy-search")return;
  query=event.target.value.trim().toLocaleLowerCase("es");
  let visible=0;
  view.querySelectorAll(".ai-course-card").forEach((card)=>{const course=aiCourseById(card.querySelector("a")?.getAttribute("href")?.split("/").pop());const show=course?matches(course):true;card.hidden=!show;if(show)visible++});
  $("#ai-course-empty").hidden=visible>0;
 });
 view.addEventListener("change",(event)=>{
  const input=event.target.closest("[data-ai-lesson]");
  if(!input)return;
  setLesson(aiAcademy,input.dataset.aiLesson,input.checked);saveAIAcademy();repaint();
 });
 view.addEventListener("submit",(event)=>{
  const form=event.target.closest("#ai-lesson-quiz");
  if(!form)return;
  event.preventDefault();
  const id=form.dataset.lesson, lesson=AI_LESSONS[id], selected=new FormData(form).get("answer");
  if(!lesson||selected===null)return;
  const correct=Number(selected)===lesson.quiz.answer;
  if(correct)passedQuiz.add(id);else passedQuiz.delete(id);
  feedbackOf.set(id,correct?{state:"success",text:"Respuesta correcta. "+lesson.quiz.feedback}:{state:"error",text:"No es correcta. Revisa el contenido y vuelve a intentarlo."});
  const feedback=$("#ai-quiz-feedback"), complete=$("#ai-lesson-complete");
  feedback.textContent=feedbackOf.get(id).text;feedback.dataset.state=feedbackOf.get(id).state;
  if(complete)complete.disabled=!correct;
 });
 view.addEventListener("click",(event)=>{
  const complete=event.target.closest("#ai-lesson-complete");
  if(complete&&passedQuiz.has(complete.dataset.lesson)){
   setLesson(aiAcademy,complete.dataset.lesson,true);saveAIAcademy();repaint();$("#ai-lesson-done")?.focus();return;
  }
  const reset=event.target.closest("#ai-course-reset");
  if(reset){const course=aiCourseById(reset.dataset.course);if(!course)return;resetLessons(aiAcademy,lessonIds(course));saveAIAcademy();repaint();$("#ai-course-reset")?.focus();return;}
  // Enlaces a secciones del catálogo: sin cambiar la ruta (un #ancla saldría de AI Academy)
  const section=event.target.closest("[data-ai-section]");
  if(section){event.preventDefault();const heading=document.getElementById(section.dataset.aiSection);heading?.scrollIntoView({block:"start"});heading?.focus({preventScroll:true});}
 });
 // La copia de la cuenta puede traer temas de otro dispositivo: se repinta sin mover el foco
 onAIAcademyMerged(()=>{if(inAcademy())repaint()});
}
