# PLD Academy: estrategia de pruebas

Qué se prueba, qué falta y qué se exige para dar algo por `VERIFIED`. Los comandos están en [TESTING.md](../TESTING.md) y no se repiten.

## 1. Cuándo algo está verificado

1. Tiene una prueba que **falla sin el cambio**. En una corrección se comprueba ejecutándola contra el código anterior.
2. Pasan las pruebas que indica TESTING.md para los archivos tocados, y las de integración con las demás ramas pendientes.
3. Si hay interfaz: E2E con axe en claro y oscuro, teclado, 320 px de ancho, y estados vacío, de carga y de error.
4. Si toca la cuenta: subir, conflicto (409), cerrar sesión, volver a entrar y exportar.
5. Nada se salta, se debilita ni se reintenta hasta que pase.

## 2. Cobertura de los flujos del encargo

| Flujo | Pruebas | Estado |
|---|---|---|
| Registro, sesión y recuperación | `account.spec.js`, `test_auth.py`, `test_session_*.py` | Cubierto |
| Catálogo y lecciones | `daw.spec.js`, `excel.spec.js`, `programming-academy.spec.js`, `ai-academy.spec.js` | Cubierto |
| Inscripción | `learning-paths.spec.js` (en rama); los cursos no tienen inscripción | Parcial |
| Ejercicios y ejecución | `console.spec.js`, `learn.spec.js`, `runner-isolation-pyodide.test.mjs` | Cubierto |
| Progreso y concurrencia | `sync.spec.js`, `test_state_versions_postgres.py`, `lessons-sync.spec.js` (en rama) | Cubierto |
| Evaluaciones | `pcap.spec.js`, `test_verified_*.py` | Cubierto en el PCAP |
| Certificados | `study.spec.js` | Solo el del navegador |
| Permisos entre usuarios | `test_security_isolation.py` | Cubierto; faltarán las de centros |
| Migraciones | `test_migrations.py` en PostgreSQL | Cubierto |

## 3. Lo que falta

| Hueco | Por qué importa | Quién |
|---|---|---|
| Lector de pantalla, solo teclado y zoom (#108) | axe detecta solo una parte de WCAG | Persona |
| Móvil real con Pyodide | Memoria y tiempo de carga | Persona |
| Prueba de humo tras desplegar | Hoy un despliegue roto solo se ve al entrar | Fase 1, con #111 |
| Contenido pedagógico | Los generadores comprueban respuestas, no que se aprenda | Revisión docente (#106, #112) |

## 4. Integración de ramas

Con varias ramas abiertas, que cada una pase por separado no basta. Antes de proponerlas se fusionan en local, en una copia desechable,
sobre la rama que irá primero, y se pasa la batería completa. Esa copia no se publica.
