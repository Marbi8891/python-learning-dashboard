# Documentación

Índice de todo lo que hay en `docs/`. Si buscas cómo arrancar el proyecto, empieza por el
[README](../README.md). Si vas a cambiar algo, lee antes [CONTRIBUTING.md](../CONTRIBUTING.md).

## Empezar

| Documento | Para qué sirve |
|---|---|
| [EJECUTAR-EN-WINDOWS.md](EJECUTAR-EN-WINDOWS.md) | Usar la web y la API en tu PC con `Iniciar-Dashboard.bat` |
| [TESTING.md](TESTING.md) | Todas las pruebas y cuáles ejecutar según lo que cambies |
| [CI_CD_MONITORING.md](CI_CD_MONITORING.md) | Cómo se vigila cada subida a GitHub Actions, cómo se avisa y cómo se corrigen los fallos |
| [DEPLOY.md](DEPLOY.md) | Desplegar la web en GitHub Pages y la API en Render con Neon |
| [deployment/CUSTOM_DOMAIN_DEPLOYMENT.md](deployment/CUSTOM_DOMAIN_DEPLOYMENT.md) | Dominio pythonlearningdashboard.com: DNS, Pages, Render, Google, orden de activación y vuelta atrás |
| [OPERACION.md](OPERACION.md) | Vigilar (`/api/v1/ready` y monitor externo), copiar, restaurar y volver atrás |

## Arquitectura y funcionamiento

| Documento | Para qué sirve |
|---|---|
| [API.md](API.md) | Endpoints de la API REST (`/api/v1`) |
| [auth.md](auth.md) | Recuperación de contraseña e inicio de sesión con Google |
| [AISLAMIENTO_PYTHON.md](AISLAMIENTO_PYTHON.md) | Cómo se evita que un ejercicio de Python contamine los siguientes, qué se midió y qué no cubre |
| [HITOS_VERIFICADOS.md](HITOS_VERIFICADOS.md) | Qué progreso es local (orientativo) y qué comprueba el servidor: simulacros del PCAP verificados |
| [SYNC_VERSIONING.md](SYNC_VERSIONING.md) | Versiones de los documentos sincronizados: 409, 428 sin versión, compatibilidad y pruebas (PLD-003) |
| [ADAPTIVE_ENGINE.md](ADAPTIVE_ENGINE.md) | Motor adaptativo: dominio, olvido, repaso espaciado y planificador |
| [MODULO_POO.md](MODULO_POO.md) | Módulo de POO: unidades, formato, validadores, progreso y currículo |
| [DECISIONS.md](DECISIONS.md) | Registro de decisiones de arquitectura (DEC-NNN) |
| [AI_CAREER_PATH.md](AI_CAREER_PATH.md) | Itinerario AI Engineer & AI Product Developer: arquitectura, modelo de datos y estado por fases |
| [AI_CAREER_PATH_AUDIT.md](AI_CAREER_PATH_AUDIT.md) | Itinerario de IA: auditoría y propuesta técnica (Fase A, aprobada) |
| [CAREER_ROADMAP_ARCHITECTURE.md](CAREER_ROADMAP_ARCHITECTURE.md) | Career Roadmap: auditoría y arquitectura propuesta (Sprint 0; sustituido por AI_CAREER_PATH donde choquen) |
| [CAREER_ROADMAP_AGENT_LOG.md](CAREER_ROADMAP_AGENT_LOG.md) | Career Roadmap: registro de sprints y decisiones |
| [DISENO.md](DISENO.md) | Sistema visual: tokens, colores, tipografía y componentes |
| [REDISENO-FRONTEND.md](REDISENO-FRONTEND.md) | Alcance, áreas y criterios del rediseño integral del frontend |
| [IDIOMAS.md](IDIOMAS.md) | Interfaz en inglés y cómo añadir textos traducidos |
| [CATALOGO-FREE-PRO-ACADEMY.md](CATALOGO-FREE-PRO-ACADEMY.md) | Propuesta de catálogo gratuito, Pro y Academy; pendiente de confirmación |

## PLD Academy

| Documento | Para qué sirve |
|---|---|
| [product/PLD_ACADEMY_MASTER_ROADMAP.md](product/PLD_ACADEMY_MASTER_ROADMAP.md) | Decisiones pendientes, matriz de módulos, fases y orden de PR |
| [product/PLD_ACADEMY_LOOP_STATE.md](product/PLD_ACADEMY_LOOP_STATE.md) | Punto exacto en el que está el trabajo y cómo seguir |
| [product/PLD_ACADEMY_DEVELOPMENT_LOG.md](product/PLD_ACADEMY_DEVELOPMENT_LOG.md) | Registro de cada sesión |
| [architecture/PLD_ACADEMY_ARCHITECTURE.md](architecture/PLD_ACADEMY_ARCHITECTURE.md) | Mapa del sistema y dónde encaja cada módulo nuevo |
| [security/PLD_ACADEMY_SECURITY_REVIEW.md](security/PLD_ACADEMY_SECURITY_REVIEW.md) | Controles, riesgos abiertos y requisitos para centros |
| [testing/PLD_ACADEMY_TEST_STRATEGY.md](testing/PLD_ACADEMY_TEST_STRATEGY.md) | Cuándo algo está verificado y qué pruebas faltan |

## Itinerarios formativos

| Documento | Para qué sirve |
|---|---|
| [PLAN-ITINERARIO-DEVOPS.md](PLAN-ITINERARIO-DEVOPS.md) | Formación de 9 meses en Linux, Docker, GitHub y Python, con 20 horas semanales, laboratorios y evaluaciones |
| [PLAN-CIBERSEGURIDAD.md](PLAN-CIBERSEGURIDAD.md) | Curso de ciberseguridad de 16 semanas y 320 horas: Red Team, Blue Team, OSINT, pentesting web y Python |

## Temario

| Documento | Para qué sirve |
|---|---|
| [PLAN-CURRICULO-DAW.md](PLAN-CURRICULO-DAW.md) | Currículo oficial de DAW y cómo se genera el catálogo |
| [AMPLIAR-TEMARIO-DAW.md](AMPLIAR-TEMARIO-DAW.md) | Cómo añadir asignaturas, unidades y recursos |
| [excel-academy/MASTER_SPECIFICATION.md](excel-academy/MASTER_SPECIFICATION.md) | Excel profesional: especificación maestra, decisiones y anexos (arquitectura, motor de fórmulas, currículo M1-M2, pruebas, riesgos y hoja de ruta) |
| [AUDITORIA-Y-LICENCIAS.md](AUDITORIA-Y-LICENCIAS.md) | Origen y licencias de las fuentes de contenido |

## Privacidad y cumplimiento legal

Son borradores técnicos que no ha revisado un abogado.

| Documento | Para qué sirve |
|---|---|
| [REGISTRO_TRATAMIENTOS.md](REGISTRO_TRATAMIENTOS.md) | Registro de actividades de tratamiento y derechos RGPD |
| [INCIDENTES.md](INCIDENTES.md) | Qué hacer ante un incidente o una brecha de datos |
| [RIESGOS_LEGALES.md](RIESGOS_LEGALES.md) | Riesgos legales abiertos y su estado |
| [PLAN_ADECUACION_LEGAL.md](PLAN_ADECUACION_LEGAL.md) | Plan de adecuación legal por fases |
| [AUDITORIA_LEGAL.md](AUDITORIA_LEGAL.md) | Auditoría legal del 02/11/2026 |
| [MARCA-Y-USO-DE-PYTHON.md](MARCA-Y-USO-DE-PYTHON.md) | Uso de la marca Python y transición a una marca comercial independiente |

La política de seguridad está en [SECURITY.md](../SECURITY.md).

## Proyecto académico

| Documento | Para qué sirve |
|---|---|
| [memoria/memoria.md](memoria/memoria.md) | Memoria del proyecto de 2º de DAW |
| [DEMO-Y-DEFENSA.md](DEMO-Y-DEFENSA.md) | Guion de la demo y de la defensa |
| [DEMO-EDITION.md](DEMO-EDITION.md) | Demo Edition: modo demostración sin registro, laboratorio y centro de cursos |
| [DEMO-ARCHITECTURE.md](DEMO-ARCHITECTURE.md) | Cómo está hecha la Demo Edition (aislamiento, datos, laboratorio) |
| [DEMO-DEPLOYMENT.md](DEMO-DEPLOYMENT.md) | Ejecutar y publicar la Demo Edition |
| [DEMO-TESTING.md](DEMO-TESTING.md) | Pruebas y seguridad de la Demo Edition |

## Auditorías e informes

Son fotos de un momento concreto: llevan fecha y commit, y no se actualizan después. Lo que sigue
vigente de ellas está en el código, en [DECISIONS.md](DECISIONS.md) o en el [CHANGELOG](../CHANGELOG.md).

| Documento | Fecha | Tema |
|---|---|---|
| [product/PLD_ACADEMY_AUDIT.md](product/PLD_ACADEMY_AUDIT.md) | 30/12/2026 | PLD Academy (Fase 0): estado, PR, defectos e inventario |
| [AUDITORIA_TECNICA.md](AUDITORIA_TECNICA.md) | 02/11/2026 | Técnica y seguridad (hallazgos `AUD-*`) |
| [INFORME_CONSOLIDACION_PR71_PR69.md](INFORME_CONSOLIDACION_PR71_PR69.md) | 02/11/2026 | Consolidación de los PR #71 y #69 |
| [AUDITORIA_TEMARIO_DAW.md](AUDITORIA_TEMARIO_DAW.md) | 03/11/2026 | Temario de DAW (Fase D) |
| [AUDITORIA_EVOLUCION_PLD.md](AUDITORIA_EVOLUCION_PLD.md) | 04/11/2026 | Evolución al aprendizaje adaptativo (Fase 0) |

## Convenciones para documentos nuevos

- En español, con frases cortas y sin datos inventados: lo que no esté comprobado se marca.
- Nombre en mayúsculas con guiones (`NOMBRE-DEL-TEMA.md`) y un enlace en este índice.
- Una auditoría o un informe lleva fecha y commit al principio, y va en la última sección.
- Antes de crear un documento, mira si el tema cabe en uno que ya existe.
