# PLD Academy: estado del loop

Punto exacto de continuación. Se actualiza al terminar cada iteración. Lo hecho está en
[PLD_ACADEMY_DEVELOPMENT_LOG.md](PLD_ACADEMY_DEVELOPMENT_LOG.md) y el plan en [PLD_ACADEMY_MASTER_ROADMAP.md](PLD_ACADEMY_MASTER_ROADMAP.md).

| Campo | Valor |
|---|---|
| Sesión | 1 |
| Iteraciones hechas | 8 de 20 |
| Fecha | 01/01/2027 |
| Base | `main` en `2764cab` |
| Rama activa | `docs/course-release-standard-d5` |
| Última tarea completada | F2.1 Rutas de aprendizaje (#278); primer bloque de F2.2 integrado en #300 |
| Tarea actual | Auditoría D5 de datos reales y ejecución automática en CI añadidas al PR #300; falta validar el primer resultado y corregir adaptadores |
| Próxima tarea | Revisar el artefacto `course-release-audit` de CI, corregir falsos positivos/negativos y completar evidencias de horas y revisión humana |
| Fase | 2, Academia (F2.2 en curso) |

## Pull requests de la sesión (todos en borrador, base `main`)

| PR | Tarea | Estado |
|---|---|---|
| #272 | F1.1 Progreso entre cuentas (P0) | `VERIFIED` en rama |
| #273 | F1.2 Direcciones mal codificadas | `VERIFIED` en rama |
| #274 | F1.3 Lecciones durante la sincronización | `VERIFIED` en rama |
| #275 | F1.4 Exportación RGPD | `VERIFIED` en rama |
| #276 | F1.5 Título de las semanas de ciberseguridad | `VERIFIED` en rama |
| #277 | F1.6 Texto del certificado | `VERIFIED` en rama |
| #278 | F2.1 Rutas de aprendizaje | `VERIFIED` en rama |
| #300 | F2.2 Estándar de publicación: contrato, evaluador, pruebas y etiquetas de estado | `IN_PROGRESS`, borrador; CI pendiente |

## Últimas pruebas

Integración local y desechable de #270 con los siete PR, sin conflictos: 1009 pruebas de backend con cobertura del 100 %, 637 unitarias de
frontend y 323 E2E con axe 4.14.1. No se ha ejecutado WebKit en local.

Comprobación local de F2.2 (01/01/2027): 8 pruebas del evaluador común ejecutadas con Node 22; 8 pasan. Se añadió `scripts/courses/release-audit.mjs` para revisar DAW, Python/PCAP, Excel, Ciberseguridad, Academia de programación y AI Academy. La auditoría es de solo lectura y no asigna disponibilidad sin horas justificadas y revisión humana. Se añadió su ejecución al workflow `Deployment check` y la publicación del JSON como artefacto `course-release-audit`; resultado pendiente.

## Errores pendientes

Ninguno conocido en las ramas. Los abiertos de `main` están en la auditoría (§4 y §7).

## Bloqueos

| Bloqueo | Qué lo desbloquea |
|---|---|
| Estándar y catálogo (F2.2) | Adaptadores por formato, auditoría automática de datos y validación en CI |
| Completar lecciones con evidencia (F2.4) | Decisión D3 |
| Refactores de `app.js` y de los almacenes (F1.10, F1.11) | Fusionar antes #270, #272, #274 y #278: tocan los mismos archivos |
| Institucional | Decisiones D1 y D7 |
| Producción y accesibilidad manual | Acceso a Render y Neon; una persona con lector de pantalla y móvil |

## Cómo reanudar

1. `git fetch` y comprobar qué PR de la tabla se han fusionado; pasar esas tareas a `VERIFIED` en el roadmap.
2. D5 está aprobada; revisar las decisiones restantes D1-D4 y D6-D8 en el roadmap (§1).
3. Con #270, #272, #274 y #278 en `main`: F1.10. Si no, F2.6 (Coding Lab de JavaScript), que no depende de ninguna.
