# PLD: estándar de publicación de cursos

**Estado:** aprobado como criterio de producto (D5, opción B; 01/01/2027).  
**Alcance:** todos los cursos, rutas y academias de Python Learning Dashboard.  
**Relación:** PLD es un producto de NEXARO AI; este documento define el criterio editorial y funcional de disponibilidad, no una sociedad o producto independiente.

## 1. Regla de publicación

Un curso solo puede mostrarse como **Disponible** cuando cumple todos los requisitos de este documento. La presencia de una ficha, un índice, una ruta o una lección de muestra no basta.

Si falta cualquiera de los requisitos, el curso debe mostrarse como **En desarrollo** o **Próximamente**, según corresponda. No debe permitir que el alumno lo inicie como curso completo ni presentarlo como una formación terminada.

La regla se aplica por igual a Python, PCAP, DAW, Ciberseguridad, AI Academy, Excel y futuras academias. No se conceden excepciones por antigüedad, nombre o formato de curso.

## 2. Requisitos obligatorios

### R1. Lecciones completas

Cada lección necesaria para alcanzar los objetivos del curso debe incluir, según proceda:

- objetivos de aprendizaje observables;
- explicación original y suficiente del concepto;
- ejemplos desarrollados y contextualizados;
- conocimientos previos o dependencias;
- instrucciones y resultados esperados cuando haya una demostración;
- resumen o comprobación de lo aprendido;
- referencias fiables cuando se utilicen datos, normas o documentación externa.

No cuentan como lección completa un título, un enlace externo sin desarrollo, un índice, texto provisional, texto de relleno ni una descripción de lo que se escribirá más adelante.

### R2. Prácticas

El curso debe incluir actividades prácticas alineadas con sus objetivos. Cada actividad debe indicar qué debe hacer el alumno y cómo se comprueba el resultado.

Cuando el tipo de materia lo permita, las prácticas deben incluir:
- enunciado y contexto;
- datos o entorno necesarios;
- resultado esperado o criterios de corrección;
- solución razonada o retroalimentación que explique los errores habituales.

En materias sin ejecución de código, una práctica puede ser un caso, análisis, diseño, procedimiento o proyecto evaluable. No se exige un laboratorio ejecutable si no es adecuado para la materia.

### R3. Evaluación con nota

Debe existir una evaluación final o de unidad que:
- mida los objetivos declarados;
- tenga puntuación calculable;
- defina una nota mínima o criterio explícito de superación;
- tenga reglas de intentos y retroalimentación documentadas;
- no pueda superarse respondiendo a una pregunta aislada que solo compruebe lectura.

La nota y la superación deben derivarse de las respuestas y reglas de evaluación definidas. Si la evaluación se ejecuta en cliente, debe indicarse expresamente; no se debe describir como verificación del servidor.

### R4. Horas reales justificadas

La duración publicada debe calcularse a partir de actividades existentes. Debe desglosarse, al menos, en:
- lectura y estudio de lecciones;
- prácticas y laboratorios;
- evaluaciones;
- proyectos o trabajo final, si los hay.

El cálculo debe usar una metodología documentada y coherente para el tipo de actividad. No se permite copiar la duración de un catálogo, asignar horas para hacer atractivo el curso ni sumar contenido futuro. Si no puede justificarse la duración, no se publica una cifra de horas.

## 3. Estados del curso

| Estado | Significado | Acceso del alumno |
|---|---|---|
| Próximamente | Existe una ficha o planificación, pero el curso no está listo | No permite iniciar el curso |
| En desarrollo | Hay contenido parcial o se está revisando | Solo vista previa, si está habilitada explícitamente |
| En revisión | El contenido parece completo y está pendiente de validación editorial, pedagógica o técnica | No se presenta como disponible |
| Disponible | R1, R2, R3 y R4 están cumplidos y hay evidencias registradas | Se puede iniciar |
| Retirado | Ya no se ofrece; se conserva el historial necesario | No admite nuevas matrículas o inicios |

El estado **Disponible** no se asigna manualmente sin evidencias. La interfaz debe derivarlo de una validación o de un estado editorial respaldado por la validación. Un cambio posterior que invalide un requisito debe devolver el curso a revisión o bloquear su publicación.

## 4. Evidencias mínimas para aprobar la publicación

Antes de marcar un curso como Disponible, la ficha de revisión debe registrar:

1. objetivos y resultados de aprendizaje;
2. inventario de lecciones y comprobación de que están completas;
3. inventario de prácticas y sus criterios de corrección;
4. evaluación, distribución de puntuación y nota mínima;
5. cálculo de horas y desglose por actividad;
6. revisión de exactitud técnica y pedagógica;
7. revisión de enlaces, accesibilidad básica y funcionamiento;
8. versión del contenido y fecha de revisión.

La aprobación de contenido requiere revisión humana. Los tests automáticos pueden detectar campos ausentes, enlaces rotos, identificadores duplicados o errores de ejecución, pero no sustituyen la revisión de calidad pedagógica.

## 5. Criterios de aceptación para la implementación

La implementación de F2.2 no se considera terminada hasta que existan pruebas que demuestren que:

- un curso incompleto no aparece como Disponible;
- la falta de una práctica impide publicar;
- la falta de una evaluación con nota impide publicar;
- la ausencia de desglose de horas impide publicar horas y bloquea la disponibilidad;
- un curso que cumple todos los requisitos puede pasar a En revisión y, tras aprobación, a Disponible;
- una modificación que elimina o invalida un requisito retira el estado Disponible;
- los cursos existentes se migran sin borrar progreso, identificadores ni historial del alumno;
- los cursos parciales existentes se etiquetan correctamente y no se marcan como terminados;
- el catálogo, las rutas y las fichas muestran el mismo estado;
- las validaciones funcionan en CI y no dependen de que una persona recuerde comprobar manualmente cada campo.

## 6. Compatibilidad y límites

- Mantener la arquitectura existente de PLD: HTML, CSS, JavaScript ES Modules, Pyodide y Web Worker, con FastAPI y PostgreSQL.
- No introducir una migración a React ni duplicar los generadores de cursos.
- Reutilizar el generador y las validaciones de la Academia de programación cuando sean compatibles.
- No cambiar IDs estables de cursos, lecciones, ejercicios o preguntas sin una migración explícita que preserve el progreso.
- No copiar lecciones, preguntas, soluciones ni ejercicios de plataformas externas. La investigación puede apoyarse en fuentes públicas, pero el material de PLD debe ser original.
- No anunciar funciones como verificadas hasta que haya pruebas.
- La aprobación editorial de un curso no implica que la evaluación, los certificados o el progreso estén verificados por el servidor. Esas capacidades deben describirse según su implementación real.

## 7. Secuencia de trabajo

1. Auditar los formatos actuales de curso y el generador existente.
2. Definir un contrato común de metadatos y evidencias sin romper los formatos existentes.
3. Añadir validadores automáticos para R1-R4.
4. Incorporar el estado de publicación coherente en catálogo, rutas y fichas.
5. Auditar los cursos existentes y etiquetarlos según evidencias reales.
6. Añadir pruebas de regresión y CI.
7. Aplicar el estándar a AI Fundamentals antes de desarrollar los cursos 02-05.
8. Someter el contenido a revisión humana antes de publicar.

**No incluido en esta tarea:** escribir o completar el contenido de todos los cursos, cambiar la arquitectura, fusionar ramas, desplegar a producción o activar cobros.
