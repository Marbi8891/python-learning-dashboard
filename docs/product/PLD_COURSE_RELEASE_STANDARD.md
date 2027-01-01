# PLD: estándar de publicación de cursos

**Estado:** aprobado como criterio de producto (D5, opción B; 01/01/2027).  
**Alcance:** todos los cursos, rutas y academias de Python Learning Dashboard.  
**Relación:** PLD es un producto de NEXARO AI; este documento define el criterio editorial y funcional de disponibilidad.

## 1. Regla de publicación

Un curso solo puede mostrarse como **Disponible** cuando cumple todos los requisitos de este documento. La presencia de una ficha, un índice, una ruta o una lección de muestra no basta.

Si falta cualquiera de los requisitos, el curso debe mostrarse como **En desarrollo** o **Próximamente**. No debe permitir que el alumno lo inicie como curso completo ni presentarlo como una formación terminada.

La regla se aplica a Python, PCAP, DAW, Ciberseguridad, AI Academy, Excel y futuras academias. No hay excepciones por antigüedad, nombre o formato.

## 2. Requisitos obligatorios

### R1. Lecciones completas

Cada lección necesaria para alcanzar los objetivos debe incluir, según proceda:

- objetivos de aprendizaje observables;
- explicación original y suficiente;
- ejemplos desarrollados y contextualizados;
- conocimientos previos o dependencias;
- instrucciones y resultados esperados cuando haya una demostración;
- resumen o comprobación de lo aprendido;
- referencias fiables cuando se utilicen datos, normas o documentación externa.

No cuentan como lección completa un título, un enlace externo sin desarrollo, un índice, texto provisional, texto de relleno ni una descripción de contenido futuro.

### R2. Prácticas

El curso debe incluir actividades prácticas alineadas con sus objetivos. Cada actividad debe indicar qué debe hacer el alumno y cómo se comprueba el resultado.

Cuando proceda, cada práctica incluye enunciado y contexto, datos o entorno necesarios, resultado esperado o criterios de corrección y solución razonada o retroalimentación sobre errores habituales.

En materias sin ejecución de código, una práctica puede ser un caso, análisis, diseño, procedimiento o proyecto evaluable. No se exige un laboratorio ejecutable si no es adecuado para la materia.

### R3. Evaluación con nota

Debe existir una evaluación final o de unidad que mida los objetivos, tenga puntuación calculable, defina una nota mínima o criterio explícito de superación y documente intentos y retroalimentación. El adaptador puede representar una evaluación final a nivel de curso o evaluaciones por unidad; no es obligatorio duplicar la misma evaluación en cada lección.

La superación debe derivarse de las respuestas y reglas definidas. Si la evaluación se ejecuta en cliente, debe indicarse; no se describirá como verificación del servidor.

### R4. Horas reales justificadas

La duración publicada se calcula a partir de actividades existentes y se desglosa, al menos, en:
- lectura y estudio de lecciones;
- prácticas y laboratorios;
- evaluaciones;
- proyectos o trabajo final, si los hay.

El cálculo debe usar una metodología documentada y coherente con el tipo de actividad. No se permite copiar la duración de otro catálogo, asignar horas para hacer atractivo el curso ni sumar contenido futuro. Si no puede justificarse la duración, no se publica una cifra de horas.

## 3. Estados del curso

| Estado | Significado | Acceso del alumno |
|---|---|---|
| Próximamente | Existe una ficha o planificación, pero el curso no está listo | No permite iniciar el curso |
| En desarrollo | Hay contenido parcial o se está elaborando | Solo vista previa, si se habilita expresamente |
| En revisión | El contenido parece completo y espera validación editorial, pedagógica o técnica | No se presenta como disponible |
| Disponible | R1, R2, R3 y R4 están cumplidos y hay evidencias registradas | Se puede iniciar |
| Retirado | Ya no se ofrece; se conserva el historial necesario | No admite nuevos inicios |

El estado **Disponible** no se asigna manualmente sin evidencias. La interfaz debe derivarlo de una validación o de un estado editorial respaldado por ella. Si un cambio invalida un requisito, el curso vuelve a revisión o se bloquea su publicación.

## 4. Evidencias mínimas

Antes de marcar un curso como Disponible, la ficha de revisión registra:

1. objetivos y resultados de aprendizaje;
2. inventario de lecciones y comprobación de completitud;
3. inventario de prácticas y criterios de corrección;
4. evaluación, distribución de puntuación y nota mínima;
5. cálculo de horas y desglose por actividad;
6. revisión de exactitud técnica y pedagógica;
7. revisión de enlaces, accesibilidad básica y funcionamiento;
8. versión del contenido y fecha de revisión.

La aprobación del contenido requiere revisión humana. Los tests automáticos detectan campos ausentes, enlaces rotos, IDs duplicados o errores de ejecución, pero no sustituyen la revisión pedagógica.

## 5. Criterios de aceptación para la implementación

F2.2 no se considera terminada hasta que existan pruebas de que:

- un curso incompleto no aparece como Disponible;
- la falta de una práctica impide publicar;
- la falta de una evaluación con nota impide publicar;
- la ausencia del desglose de horas bloquea la disponibilidad;
- un curso que cumple todos los requisitos puede pasar a En revisión y, tras aprobación, a Disponible;
- una modificación que invalida un requisito retira el estado Disponible;
- los cursos existentes se migran sin borrar progreso, identificadores ni historial;
- los cursos parciales existentes reciben el estado correspondiente;
- catálogo, rutas y fichas muestran el mismo estado;
- las validaciones funcionan en CI.

## 6. Compatibilidad y límites

- Mantener la arquitectura existente de PLD: HTML, CSS, JavaScript ES Modules, Pyodide y Web Worker, con FastAPI y PostgreSQL.
- No migrar a React ni duplicar los generadores de cursos.
- Reutilizar el generador y las validaciones de la Academia de programación cuando sean compatibles.
- No cambiar IDs estables de cursos, lecciones, ejercicios o preguntas sin una migración que preserve el progreso.
- No copiar lecciones, preguntas, soluciones ni ejercicios de plataformas externas. La investigación puede apoyarse en fuentes públicas, pero el material de PLD debe ser original.
- No anunciar funciones como verificadas hasta que haya pruebas.
- La aprobación editorial no implica que evaluación, certificados o progreso estén verificados por el servidor. Describir cada capacidad según su implementación real.

## 7. Estado de integración actual

La primera integración añade el evaluador común `frontend/js/course-release.js`, pruebas unitarias y etiquetas visibles de «En desarrollo» en los catálogos principales. Estas etiquetas son conservadoras: no declaran cursos disponibles ni sustituyen la auditoría de cada formato. El acceso a las unidades parciales existentes se conserva durante esta fase para no romper el progreso del alumnado; el cierre o apertura de matrículas completas queda pendiente de una migración explícita y pruebas de regresión.

El evaluador común recibe un objeto normalizado. Los adaptadores de cada formato y la auditoría automática de los cursos existentes siguen siendo trabajo pendiente de F2.2.

## 8. Secuencia de trabajo

1. Auditar formatos y generador actuales.
2. Definir un contrato común de metadatos y evidencias sin romper formatos existentes.
3. Añadir validadores automáticos para R1-R4.
4. Incorporar el estado de publicación en catálogo, rutas y fichas.
5. Auditar los cursos existentes y etiquetarlos según evidencias reales.
6. Añadir pruebas de regresión y CI.
7. Aplicar el estándar a AI Fundamentals antes de desarrollar los cursos 02-05.
8. Someter el contenido a revisión humana antes de publicar.

**Fuera de alcance:** completar todo el contenido de los cursos, cambiar la arquitectura, fusionar ramas, desplegar a producción o activar cobros.
