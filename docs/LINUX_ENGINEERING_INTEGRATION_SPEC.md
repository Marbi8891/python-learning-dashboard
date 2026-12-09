# Linux Engineering Roadmap · Integración en PLD

**Estado:** Fase 0 completada; propuesta técnica pendiente de revisión.  
**Destino de trabajo:** release/beta-0.1.0, mediante rama y PR independientes.  
**Ruta propuesta:** linux-engineer.  
**Duración curricular:** 52 semanas, 1 hora diaria (aprox. 364 horas).  
**Perfil:** Linux Engineer, nivel de entrada intermedio principiante.  
**Certificaciones:** no forman parte del objetivo inicial.

## 1. Objetivo

Incorporar a Python Learning Dashboard una ruta formativa de Linux Engineering que lleve al alumno desde la administración de GNU/Linux hasta la ingeniería de sistemas Debian y la construcción de una distribución propia.

El proyecto integrador será NEXARO OS. El alumno utilizará una máquina virtual Debian como laboratorio y aplicará en NEXARO OS las competencias que haya demostrado.

Esta ruta no ejecutará comandos del sistema anfitrión desde el navegador. PLD presentará teoría, guías, ejercicios de interpretación, rúbricas y espacios de evidencia. Los laboratorios con privilegios, cambios de disco, servicios, kernel o red se realizarán en VirtualBox o en equipos controlados por el alumno.

## 2. Auditoría de reutilización

La rama release/beta-0.1.0 ya contiene:

- Career Roadmap y su catálogo estático generado desde scripts/career/.
- Documento de progreso career, sincronizado mediante el patrón existente de sync-gate.js, doc-sync.js y uploader.js.
- Cálculo de competencias en frontend/js/career/career-data.js, que agrega evidencias existentes.
- Programming Path integrado en Beta por PR #224.
- El itinerario de nueve meses Linux/Docker/GitHub/Python en docs/PLAN-ITINERARIO-DEVOPS.md.
- Contenido Linux aplicado a ciberseguridad en docs/PLAN-CIBERSEGURIDAD.md.
- En el itinerario AI Engineer, la competencia containers-linux y unidades de infraestructura, Docker y CI/CD.

### Reutilización obligatoria

| Contenido o capacidad existente | Tratamiento en Linux Engineering |
|---|---|
| Career Roadmap: catálogo, vistas, estado y sincronización | Reutilizar; no crear un segundo sistema de rutas |
| Dominio, confianza y evidencias | Reutilizar; la lectura o el clic no acredita dominio |
| Programming Path: fundamentos de sistemas, DevOps y seguridad | Enlazar o referenciar; no volver a impartir contenidos generales |
| Itinerario DevOps | Reutilizar secciones de Git, Docker, Python y operación que correspondan; Linux Engineering profundiza en administración y arquitectura |
| Curso de ciberseguridad | Referenciar la parte Linux para pentesting como aplicación especializada, no duplicarla |
| AI Engineer: Linux y contenedores | Reutilizar como prerrequisito/referencia de infraestructura cuando cubra el objetivo |
| Documento career y sincronización | Única fuente de progreso de esta ruta |

No se copiarán lecciones, ejercicios, proyectos, bancos de preguntas ni recursos ya presentes. Antes de crear una unidad nueva, la implementación debe registrar qué contenido existente se ha revisado y por qué no cubre el resultado de aprendizaje.

## 3. Currículo propuesto

La duración se expresa en semanas y es orientativa. Cada módulo tendrá resultados de aprendizaje, unidades, práctica de laboratorio, evaluación y fuentes. La distribución diaria recomendada es 10 minutos de repaso, 20 de teoría/documentación, 25 de laboratorio y 5 de registro. Una sesión semanal se puede usar para integrar y evaluar lo aprendido.

| Módulo | Semanas | Contenido | Aplicación en NEXARO OS |
|---|---:|---|---|
| 1. GNU/Linux Fundamentals | 1–4 | Kernel, espacio de usuario, shell, terminal, FHS, comandos, manuales y procesos de arranque a nivel conceptual | Inventario técnico y mapa del sistema |
| 2. Linux System Administration | 5–8 | Usuarios, grupos, sudo, permisos, ACL, procesos, señales, paquetes APT/DPKG | Política de cuentas y paquetes |
| 3. Storage & Boot | 9–12 | GPT, particiones, ext4, Btrfs, LVM, montaje, fstab, UEFI, GRUB e initramfs | Diseño de almacenamiento y arranque |
| 4. systemd & Services | 13–16 | Units, targets, dependencias, servicios, timers, journal y diagnóstico | Especificación y pruebas de servicios |
| 5. Linux Networking | 17–20 | TCP/IP, interfaces, rutas, DNS, DHCP, sockets, SSH y nftables | Configuración de red reproducible |
| 6. Server Engineering | 21–24 | Servidores web, TLS, acceso remoto, copias, monitorización y recuperación | Entorno de pruebas y operación |
| 7. Bash Engineering | 25–28 | Variables, funciones, arrays, pipelines, códigos de salida, señales, robustez y ShellCheck | Scripts de construcción y diagnóstico |
| 8. Python for Linux Automation | 29–32 | pathlib, subprocess seguro, logging, APIs, pruebas, automatización idempotente y Ansible introductorio | Herramientas de administración |
| 9. Linux Security Engineering | 33–36 | Hardening, AppArmor, nftables, SSH, auditoría, actualizaciones, privilegios y respuesta inicial | Baseline de seguridad |
| 10. Kernel Engineering | 37–40 | Arquitectura, procesos, memoria, módulos, syscalls, drivers y configuración/compilación controlada | Investigación y configuración del kernel |
| 11. Debian Package Engineering | 41–44 | DEB, metadatos, dependencias, repositorios, debhelper, chroot y live-build | Primer paquete propio |
| 12. Distribution Engineering | 45–52 | Debian Live, perfiles, configuración, ISO, pruebas de arranque, reproducibilidad, documentación y mantenimiento | NEXARO OS: ISO candidata y pruebas de aceptación |

Los contenidos específicos de Linux se desarrollarán con profundidad de ingeniería. Docker, GitHub y Python general no se duplicarán aquí cuando ya estén cubiertos por otras rutas; solo se incluirá su uso aplicado a tareas Linux cuando sea necesario.

## 4. Proyectos y evidencias

| Código | Proyecto | Evidencias aceptables |
|---|---|---|
| LNX-01 | Inventario de un sistema Debian | Salidas de comandos, explicación y versión del sistema |
| LNX-02 | Administración de usuarios y permisos | Configuración reproducible y pruebas de acceso |
| LNX-03 | Almacenamiento y arranque | Diagrama, configuración y prueba en VM desechable |
| LNX-04 | Servicio systemd | Unit file, logs y pruebas de arranque/parada |
| LNX-05 | Red Linux | Diagrama, rutas, resolución DNS y pruebas de conectividad |
| LNX-06 | Servidor Linux | Configuración, TLS, logs, backup y recuperación |
| LNX-07 | Toolkit Bash/Python | Código, tests, README y ejecución documentada |
| LNX-08 | Baseline de seguridad | Checklist, hallazgos, medidas y verificación |
| LNX-09 | Paquete Debian | Fuentes, metadatos, paquete generado y prueba de instalación |
| LNX-10 | NEXARO OS | Configuración de build, ISO, hashes, pruebas de VM, incidencias y manual técnico |

Las evidencias pueden ser enlaces HTTPS a repositorios, commits, PR, documentación, informes o resultados de pruebas. La autoevaluación de un checklist no debe elevar por sí sola una competencia a «adquirida». La competencia exige una fuente evaluable y evidencia suficiente según las reglas actuales de Career Roadmap.

## 5. Evaluación

Se propone una nota mínima de 70/100 por módulo:

- Conocimientos y diagnóstico: 20 %.
- Ejercicios de terminal e interpretación: 20 %.
- Laboratorios y evidencias: 30 %.
- Proyecto o práctica integradora: 30 %.

La evaluación debe medir resultados observables. No se debe conceder dominio por marcar una unidad como completada. Los módulos que todavía no tengan contenido y evaluación real deben mostrarse como pendientes, no como terminados.

## 6. Arquitectura de integración

La ruta debe incorporarse como un itinerario de datos de Career Roadmap, siguiendo el patrón existente:

    scripts/career/linux_engineer.py
              |
              v
    scripts/career/build_career.py
              |
              +--> validación de IDs, dependencias y referencias
              +--> ids.lock.json (solo añadir IDs)
              |
              v
    frontend/data/career/linux-engineer.json
    frontend/data/career/index.json
              |
              v
    frontend/js/career/career-data.js
    frontend/js/career/career-store.js
              |
              v
    documento de progreso career existente

El esquema exacto de fuente y los nombres de campos se tomarán de los módulos reales del generador en la rama objetivo. No se editará a mano ningún JSON generado.

### Restricciones

- Mantener HTML, CSS y JavaScript ES Modules; no introducir React, TypeScript ni bundler.
- No añadir una base de datos, endpoint, migración, almacén de progreso o motor adaptativo nuevos.
- No crear una aplicación Linux separada dentro de PLD.
- No ampliar COURSES ni los permisos del backend salvo que una prueba de integración demuestre que es imprescindible; la ruta debe usar el documento career existente.
- Preservar la sincronización versionada, fusión y aislamiento por usuario.
- No exponer claves ni solicitar APIs de pago.
- Los laboratorios privilegiados se ejecutan fuera del navegador; no se simulará ejecución real en Pyodide.
- Los recursos deben ser oficiales, gratuitos y con URL comprobada. Se indicará versión/fecha de consulta cuando proceda.
- La interfaz y el contenido deben mantener español e inglés, accesibilidad WCAG 2.2 AA y compatibilidad PWA/offline conforme a las convenciones del proyecto.

## 7. Fuentes técnicas principales

Se priorizarán documentación primaria y manuales mantenidos por los proyectos:

- Debian Reference: https://www.debian.org/doc/manuals/debian-reference/
- Debian Administrator's Handbook: https://debian-handbook.info/
- Debian Installation Guide: https://www.debian.org/releases/stable/installmanual
- Debian Live Manual: https://live-team.pages.debian.net/live-manual/
- Linux Kernel documentation: https://docs.kernel.org/
- GNU Bash Reference Manual: https://www.gnu.org/software/bash/manual/
- systemd documentation: https://www.freedesktop.org/software/systemd/man/
- nftables wiki: https://wiki.nftables.org/
- OpenSSH manual pages: https://www.openssh.com/manual.html
- AppArmor documentation: https://documentation.ubuntu.com/server/how-to/security/apparmor/

Las versiones concretas de Debian y las opciones de herramientas se comprobarán antes de convertir una referencia en instrucciones ejecutables. No se fijan versiones futuras ni se asume que un comando sea idéntico en todas las distribuciones.

## 8. Fases de implementación

| Fase | Alcance | Criterio de salida |
|---|---|---|
| 0. Auditoría y diseño | Este documento, inventario de solapamientos, arquitectura y criterios | Revisión técnica aprobada |
| 1. Fuente curricular | Módulo Python fuente, IDs y validación del generador | build_career.py --check pasa y catálogo consistente |
| 2. Integración de interfaz | Selección, detalle, unidades y estados con componentes Career existentes | Ruta visible sin regresiones |
| 3. Contenido inicial | Módulo 1 completo y laboratorios LNX-01/LNX-02 | Lecciones, fuentes y evaluación revisadas |
| 4. Evidencias y competencias | Vincular evaluaciones y proyectos con competencias existentes | Ninguna competencia sube solo por lectura |
| 5. Contenido progresivo | Módulos restantes, priorizados por dependencias | Cada módulo tiene contenido y fuentes comprobadas |
| 6. QA y publicación Beta | Tests unitarios, generador, backend, E2E, a11y, precache y sincronización | CI verde en el head exacto y revisión humana |

## 9. Estado de dependencias y riesgos

1. **PR #246 — Full Stack Developer:** está abierta en Draft y también modifica el generador Career y su registro. Antes de implementar la fuente Linux habrá que revisar su estado y evitar sobrescribir cambios o IDs. No se asume que esté fusionada.
2. **PR #229 — Learning Paths:** permanece en Draft con un fallo documentado de persistencia tras recargar. Linux Engineering no dependerá de ella.
3. **Programming Path #224:** está fusionada en release/beta-0.1.0; sus referencias se deben consultar en esa rama.
4. **Academia de programación #251:** está fusionada en main, no en la Beta objetivo. No se copiará ni se tomará como dependencia de esta integración.
5. **Contenido Linux existente:** el plan DevOps y la ruta de IA contienen temas solapados. La Fase 1 debe cerrar una matriz de enlaces exactos antes de redactar nuevas lecciones.

## 10. Criterios de aceptación global

- La ruta aparece en Career Roadmap de Beta y funciona sin depender de Learning Paths #229.
- Los JSON generados coinciden con sus fuentes y pasan el modo --check.
- Los IDs son únicos, estables y registrados en ids.lock.json.
- No hay contenido, motores, progreso, XP ni persistencia duplicados.
- El progreso sobrevive recarga, cierre de sesión y sincronización entre dispositivos conforme al contrato actual.
- Una unidad leída o un checklist marcado no acredita dominio.
- Los laboratorios explican claramente qué se ejecuta en VM y qué no se ejecuta en navegador.
- Se mantienen los umbrales de cobertura y todos los tests existentes.
- La navegación, internacionalización, accesibilidad y precache están actualizados.
- No se fusiona ni despliega automáticamente. La revisión y el merge a main corresponden al autor.

## 11. Decisión solicitada

Esta especificación define la integración propuesta, no declara implementada la ruta. Tras revisar y aprobar la Fase 0, se puede iniciar la Fase 1 en una rama actualizada sobre la Beta, coordinando el cambio de build_career.py con el PR #246 para evitar conflictos.
