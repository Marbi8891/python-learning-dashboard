# PLD Academy: revisión de seguridad y privacidad

**Fecha:** 30/12/2026 · **Commit:** `41d2a3e` · Lectura del código y pruebas en local; no se ha atacado producción. Complementa
[SECURITY.md](../../SECURITY.md), [AUDITORIA_TECNICA.md](../AUDITORIA_TECNICA.md) y [RIESGOS_LEGALES.md](../RIESGOS_LEGALES.md), sin repetirlos.

## 1. Controles comprobados

| Área | Qué hay |
|---|---|
| Contraseñas | Argon2id, política contra contraseñas comunes, tiempo igualado si el email no existe |
| Sesión | JWT en cookie `__Host-`, HttpOnly, Secure, Partitioned; 30 min renovables con tope de 12 h; revocación por versión |
| CSRF | La cookie solo vale con una cabecera propia, que obliga a pasar por CORS con orígenes cerrados |
| Autorización | El usuario sale siempre de la sesión; ninguna ruta acepta un id de usuario; lo ajeno responde 404 |
| Inyección SQL | Todo por SQLAlchemy con parámetros |
| XSS | Escape en las plantillas y Markdown propio que nunca inserta HTML; CSP sin scripts en línea |
| Abuso | Límites por IP y cuenta en PostgreSQL, por usuario al escribir, y tamaño máximo del cuerpo |
| Secretos | Sin valor por defecto para `JWT_SECRET`; la API no arranca sin él. Ninguno en el repositorio ni en los logs revisados |
| Código del alumno | Solo en su navegador, en un Worker con la red cerrada por lista de bloqueo (RT-005) y límite de tiempo |
| Dependencias | `pip-audit` y `npm audit` sin avisos |

## 2. Riesgos

| Id | Nivel | Riesgo | Medida | Estado |
|---|---|---|---|---|
| SR-01 | Alto | Progreso de una cuenta subido a otra si el navegador no podía apartarlo (PA-01). Afecta a equipos compartidos | Cambio de dueño atómico y sesión rechazada si falla | Corregido en `fix/progreso-otra-cuenta-sin-apartar` |
| SR-02 | Alto, sin comprobar | Si la última IP de `X-Forwarded-For` en Render es la de un proxy, **todos los visitantes comparten 5 intentos por minuto**: cualquiera bloquearía el acceso a los demás | Seguir la comprobación de [DEPLOY.md](../DEPLOY.md) y activar `TRUST_CF_CONNECTING_IP` si procede | Pendiente: necesita acceso a Render |
| SR-03 | Medio | Las respuestas del simulacro «verificado» están en `pcap.json`, que es público: demuestra quién puso la nota, no que no se consultaran | Aceptable hoy, porque se dice. **No** vale para un certificado verificable: hace falta un banco privado | Abierto (F4.1) |
| SR-04 | Medio | El registro no verifica el email y responde 409 si ya existe: permite saber si alguien tiene cuenta | Verificación por email con respuesta uniforme. Depende de que el correo funcione en producción | Abierto |
| SR-05 | Medio | La web se publica en GitHub Pages, sin cabeceras propias: `frame-ancestors` y HSTS no se pueden fijar desde un `<meta>` | #264 prepara Cloudflare Pages | Abierto |
| SR-06 | Bajo | `style-src 'unsafe-inline'` por el botón de Google | Aceptado (RT-004); ningún código propio lo usa | Aceptado |
| SR-07 | Bajo | Cerrar sesión borra la cookie, pero un token copiado antes vale hasta 30 min | «Cerrar en todos los dispositivos» sí lo revoca | Aceptado |
| SR-08 | Bajo | La exportación RGPD no incluía los derechos de acceso | Añadidos | Corregido en `fix/exportacion-derechos-acceso` |
| SR-09 | Medio | `main` publica web y API al fusionar, y no hay *rulesets* | Exigir PR y CI en verde. Si hay protección clásica, no se ha podido leer | Pendiente del autor |

## 3. Requisitos antes del entorno institucional

Ninguno existe hoy. El prototipo #223 no se debe usar con datos reales.

1. Roles y permisos comprobados en el servidor, con denegación por defecto.
2. Aislamiento por centro en un único punto y pruebas que intenten cruzar centros en **cada** ruta.
3. Registro de auditoría de accesos a datos de alumnos.
4. Contrato de encargo del tratamiento, base legal y edad de los alumnos resueltos (decisión D7).
5. Plazos de conservación y borrado por centro.
6. Datos de prueba siempre sintéticos.
