# PLD Academy: registro de desarrollo

Una entrada por sesión, de la más reciente a la más antigua.

## Sesión 1 · 30/12/2026 · Fases 0, 1 y 2

**Objetivo:** auditar el estado real, dejar el plan escrito y hacer solo el trabajo seguro y delimitado.

| Iteración | Tarea | Resultado |
|---|---|---|
| 1 | Auditoría de `main`, ramas y PR | [PLD_ACADEMY_AUDIT.md](PLD_ACADEMY_AUDIT.md) |
| 2 | Progreso de otra cuenta que no se podía apartar | #272 |
| 3 | Direcciones mal codificadas | #273 |
| 4 | Exportación RGPD | #275 |
| 5 | Causa del fallo de #229 y versión nueva de las rutas | #278 |
| 6 | Título de las semanas de ciberseguridad | #276 |
| 7 | Texto del certificado | #277 |
| 8 | Lecciones completadas durante la sincronización | #274 |

**Decisiones técnicas**

- Las rutas se han rehecho sobre `main` en vez de arreglar #229: su base ya no se va a publicar, chocaba en 17 archivos y leía
  `localStorage` por su cuenta. DEC-023, como propuesta.
- No se han escrito más cursos de IA. El único disponible anuncia 8 horas y tiene unas 1.000 palabras: antes hace falta fijar qué es un curso
  terminado (D5).
- No se han hecho los refactores de deuda: tocan los mismos archivos que los PR abiertos.

**Problemas encontrados**

- La entrada «Rutas» del menú sacaba de la pantalla el índice de lecciones. Lo detectó la suite completa sobre la integración, no la de la
  rama. Corregido en #278 compactando el menú en esa zona.
- La primera ejecución de las E2E no valía: faltaba el navegador de Playwright 1.65.2 en el entorno. Se usó Chromium 1243 con una
  configuración externa, sin tocar el repositorio.

**No se ha tocado:** `main`, producción, secretos, ramas ajenas ni PR existentes.
