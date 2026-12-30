# Guía de despliegue

La app tiene dos partes que se despliegan por separado:

| Parte | Dónde | Coste |
|---|---|---|
| Frontend (`frontend/`) | GitHub Pages | Gratis |
| Backend (`backend/`) + PostgreSQL | Render (o cualquier servidor con Docker) | Gratis con límites, o de pago |

**El frontend funciona solo.** Sin backend, todo va igual (lecciones, consola, ejercicios y asistente), pero el progreso se guarda únicamente en el navegador y no aparece el botón «Iniciar sesión».

---

## 1. Frontend en GitHub Pages

```powershell
powershell -ExecutionPolicy Bypass -File .\deploy.ps1 -Message "feat: versión 0.3.0"
```

El script crea el repositorio, activa Pages (vía GitHub Actions) y sube el código. Solo hace falta la primera vez: después, cada merge a `main` que cambie `frontend/` publica la web sola con `.github/workflows/pages.yml`.

URL final: `https://pythonlearningdashboard.com/`. Dominio, DNS, Render, Google y vuelta atrás: [deployment/CUSTOM_DOMAIN_DEPLOYMENT.md](deployment/CUSTOM_DOMAIN_DEPLOYMENT.md).

## 2. Base de datos en Neon

La base de datos gratuita de Render caduca a los 30 días, así que se usa Neon: PostgreSQL con plan gratuito permanente (0,5 GB) y servidores en la UE.

1. Crea una cuenta en [neon.com](https://neon.com) (puedes entrar con GitHub).
2. **New project** → nombre `pld`, **región AWS Europe Central 1 (Frankfurt)**, PostgreSQL 16 o superior.
3. En **Connect**, copia la cadena de conexión (`postgresql://...neon.tech/...?sslmode=require`). Es una contraseña: no la subas al repositorio.

## 3. Backend en Render (Blueprint)

1. Crea una cuenta en [render.com](https://render.com) e inicia sesión con GitHub.
2. **New → Blueprint** → elige el repositorio. Render lee `render.yaml` y te pide los valores secretos:
   - `DATABASE_URL`: pega la cadena de conexión de Neon.
   - `SMTP_*`: déjalos vacíos por ahora (ver el paso 5).
   - `JWT_SECRET` lo genera Render.
3. Espera al primer despliegue (unos minutos). Al arrancar, el contenedor crea las tablas en Neon y carga las lecciones.
4. Comprueba `https://<tu-servicio>.onrender.com/api/health` → `"status": "ok"` (también indica si el email y Google están activos).

Plan gratuito de Render: el servicio se duerme tras 15 min sin tráfico y la primera petición tarda cerca de un minuto en despertarlo.

## 4. Conectar el frontend con el backend

Ya está hecho para `https://pld-api.onrender.com`. Si tu servicio tiene otra URL, edita `frontend/config.js`:

```js
window.PLD_CONFIG = Object.assign({ apiUrl: "https://<tu-servicio>.onrender.com" }, window.PLD_CONFIG);
```

Publica de nuevo con `deploy.ps1`. Aparecerá el botón «Iniciar sesión».

Si cambias el dominio del frontend, actualiza en el backend `CORS_ORIGINS` y `FRONTEND_URL`.

### Inicio de sesión con Google

El botón «Continuar con Google» necesita el **mismo Client ID** en los dos lados. Es un identificador
público (no es el *client secret*, que este proyecto no usa ni debe estar en ningún sitio del repositorio):

1. Frontend: `googleClientId` en `frontend/config.js`.
2. Backend: variable `GOOGLE_CLIENT_ID` en Render (Environment) con ese mismo valor. Sin ella,
   `/api/health` devuelve `"google": false` y la web oculta el botón; con un valor distinto, Google
   firma tokens para otra audiencia y el login responde 401.
3. Google Cloud Console → APIs y servicios → Credenciales → ese cliente OAuth (tipo «Aplicación web»):
   en **Orígenes de JavaScript autorizados** debe estar `https://pythonlearningdashboard.com` (y
   `http://localhost:5500` para probar en local). No hacen falta URI de redirección.
4. Pantalla de consentimiento de OAuth: si está en modo «Prueba», solo entran las cuentas añadidas
   como usuarios de prueba.

Comprobación: `https://<tu-servicio>.onrender.com/api/health` debe decir `"google": true`; después
entra con una cuenta de prueba, cierra sesión, vuelve a entrar y prueba «Eliminar mi cuenta» con
Google. La web solo descarga el script de Google al abrir el inicio de sesión o el borrado.

La migración `b4f1c2d3e5a6` (columna `users.email_verified_at`) se aplica sola al arrancar el
contenedor (`alembic upgrade head`). Es aditiva: no modifica datos existentes.

## 5. Emails de recuperación de contraseña

Sin SMTP no se envía el enlace de recuperación (tampoco se escribe en los logs: cualquiera con acceso a ellos podría usarlo) y la web muestra el email de contacto (`contactEmail` en `frontend/config.js`) en lugar del formulario. Cuando configuras el SMTP, `/api/health` devuelve `"email": true` y la web muestra el formulario sola: no hay que tocar el código.

> **Plan gratuito de Render:** desde 2025 bloquea la salida a los puertos SMTP (25, 465 y 587), así que con Gmail por SMTP `/api/health` dice `"email": true` pero el email **nunca sale** (en los logs: «No se pudo enviar el email», con *Network is unreachable* o un *timeout*). En el plan gratuito usa la opción A, que envía por HTTPS.

### Opción A: Brevo por HTTPS (gratis, funciona en el plan gratuito de Render)

1. Crea una cuenta gratuita en [brevo.com](https://www.brevo.com) (el plan gratuito permite 300 emails al día).
2. **Senders, domains & dedicated IPs → Senders → Add a sender**: tu dirección (por ejemplo, tu Gmail). Brevo te envía un email para verificarla.
3. **SMTP & API → API keys → Generate a new API key**. Cópiala: es un secreto, no la guardes en el repositorio.
4. En Render → `pld-api` → **Environment**:

| Variable | Valor |
|---|---|
| `BREVO_API_KEY` | la clave del paso 3 |
| `SMTP_FROM` | `Python Learning <la dirección verificada en el paso 2>` |

Las variables `SMTP_HOST`, `SMTP_USER` y `SMTP_PASSWORD` sobran: si `BREVO_API_KEY` existe, tiene prioridad.

5. **Save, rebuild and deploy**. Comprueba `https://pld-api.onrender.com/api/health` → `"email": true` y pide un enlace de recuperación desde la web. Si no llega, mira la carpeta de spam y los logs de Render (`No se pudo enviar el email`). Para ver el motivo exacto, ejecuta `python -m app.mailer tu-direccion@gmail.com` en la **Shell** de Render (si tu plan la incluye) o en local con las mismas variables en `backend/.env`.

### Opción B: Gmail por SMTP (servidor propio o plan de pago de Render)

1. En tu cuenta de Google activa la **verificación en dos pasos** (Seguridad → Verificación en dos pasos).
2. Crea una **contraseña de aplicación**: Seguridad → Contraseñas de aplicaciones → nombre «Python Learning». Google muestra 16 letras: cópialas (sin espacios). Es una contraseña: no la guardes en el repositorio.
3. En **Environment**:

| Variable | Valor |
|---|---|
| `SMTP_HOST` | `smtp.gmail.com` |
| `SMTP_PORT` | `587` |
| `SMTP_USER` | tu dirección de Gmail |
| `SMTP_PASSWORD` | la contraseña de aplicación |
| `SMTP_FROM` | `Python Learning <tu dirección de Gmail>` |

4. Para comprobar que el email llega de verdad: `python -m app.mailer tu-direccion@gmail.com` (en local con las variables en `backend/.env`, o en la **Shell** del servidor). Si falla, muestra el error del servidor SMTP.

Gmail corta los envíos de una cuenta personal a partir de unos 500 emails al día. Para un proyecto de clase sobra.

### Después de activarlo (RGPD)

Actualiza en `frontend/privacidad.html` la línea «Emails de recuperación de contraseña» con el proveedor elegido (Brevo, Google o el servicio que uses) y publica.

### Lista de comprobación de Brevo (lo hace el propietario de la cuenta)

El código ya está listo (`backend/app/mailer.py`, probado en `tests/test_internals.py` con una API de Brevo
simulada). Lo que falta es configuración, y solo la puede hacer quien tiene acceso a Brevo y a Render:

1. Crear la cuenta de Brevo, verificar el remitente y generar la clave (pasos 1 a 3 de la opción A).
2. Probar en tu ordenador **antes** de tocar Render: en `backend/.env` pon `BREVO_API_KEY` y `SMTP_FROM` y
   ejecuta `python -m app.mailer tu-direccion@gmail.com`. Si Brevo rechaza el envío, el comando muestra
   su motivo (clave incorrecta, remitente sin verificar, cuenta pendiente de activar). La Shell de Render
   no está en el plan gratuito, así que esta es la forma de ver el error exacto.
3. En Render, añadir `BREVO_API_KEY` y `SMTP_FROM` (paso 4) y desplegar.
4. Comprobar `/api/health` → `"email": true`, pedir un enlace desde la web con una cuenta tuya y
   completar el cambio de contraseña con él.
5. Cuando funcione, **borrar de Render `SMTP_HOST`, `SMTP_USER` y `SMTP_PASSWORD`**: ya no se usan
   (Brevo tiene prioridad) y la contraseña de aplicación de Gmail es un secreto que no hace falta guardar
   allí. Revoca también esa contraseña de aplicación en tu cuenta de Google si no la usas en otro sitio.
6. Actualizar `frontend/privacidad.html` con el proveedor (ver arriba).

Qué tener en cuenta:

| Tema | Cómo funciona hoy |
|---|---|
| Plantilla | Texto plano en español, generado en `request_password_reset` (`backend/app/routers/auth.py`): saludo con el nombre, enlace `FRONTEND_URL/#/restablecer?token=…`, minutos de validez y aviso de ignorarlo si no lo pidió. No hay versión HTML ni en inglés |
| Errores | El envío va en segundo plano: un fallo de Brevo (4xx/5xx o red) se registra en el log como «No se pudo enviar el email a a***@dominio» y la persona ve el mismo mensaje de siempre. `/api/health` dice `"email": true` en cuanto hay clave, aunque sea incorrecta: por eso hay que hacer la prueba del paso 4 |
| Abuso | Límite por IP en todo `/auth/*` (5 por minuto), como mucho 3 emails por cuenta cada 15 minutos, misma respuesta exista o no la cuenta. Detalle en [auth.md](auth.md). Los límites se guardan en PostgreSQL y valen para todas las instancias; si la base de datos falla, cada instancia limita en memoria ([auth.md](auth.md#límites-de-intentos-compartidos)) |
| Cuota | 300 emails al día en el plan gratuito de Brevo. Un piloto de clase no se acerca |
| Remitente | Con una dirección `@gmail.com` como remitente, Gmail puede mandar los emails a spam porque no salen de los servidores de Google. Si pasa a menudo, la solución es un dominio propio autenticado en Brevo (SPF y DKIM) |

## 6. Antes de abrirlo a usuarios reales

- [ ] Monitor externo y primera copia de la base de datos, con un ensayo de restauración: [OPERACION.md](OPERACION.md).

- [x] Responsable, contacto y proveedores (Render y Neon, Frankfurt) en `frontend/privacidad.html`.
- [ ] Revisa y acepta los acuerdos de tratamiento de datos (DPA) de Render y Neon desde sus paneles o webs.
- [ ] Al activar el SMTP, añade el proveedor de email a la política (sección 5).
- [ ] Con Google activo, la política debe nombrar a Google como proveedor de identidad (sección 4).
- [ ] Recomendado: que alguien con conocimientos de RGPD revise la política.

## IP real detrás del proxy

El límite de 5 intentos por minuto en `/auth/*` va por IP. La imagen toma la **última** IP de `X-Forwarded-For` (`TRUSTED_PROXY_HOPS=1`). Si esa última IP es la de un proxy de Render y no la del visitante, todos los visitantes comparten el mismo límite.

**Comprobarlo.** Entra en la web desde dos redes distintas (por ejemplo, el Wi-Fi y los datos del móvil) y compara el campo `ip` de los dos eventos `auth.login_ok` en los logs de Render. Es un seudónimo:

- distinto en cada red: el límite funciona por visitante y no hay que tocar nada;
- igual en las dos: está contando la IP del proxy.

**Corregirlo.** En Render › Environment, añade `TRUST_CF_CONNECTING_IP=true`. La API usa entonces `CF-Connecting-IP`, que Cloudflare escribe con la IP del visitante. Repite la comprobación. Para volver atrás, borra la variable.

No la actives en un servidor que no esté detrás de Cloudflare: cualquiera podría escribir esa cabecera y saltarse el límite.

## Alternativa: servidor propio (por ejemplo, Oracle Cloud)

En cualquier máquina con Docker:

```bash
git clone https://github.com/Marbi8891/python-learning-dashboard.git
cd python-learning-dashboard
docker build -f backend/Dockerfile -t pld-api .
docker run -d --restart unless-stopped -p 8000:8000 \
  -e DATABASE_URL=postgresql://usuario:clave@host:5432/pld \
  -e JWT_SECRET=$(python3 -c "import secrets; print(secrets.token_urlsafe(48))") \
  -e CORS_ORIGINS='["https://pythonlearningdashboard.com"]' \
  -e FRONTEND_URL=https://pythonlearningdashboard.com \
  pld-api
```

Ponle delante un proxy con HTTPS (Caddy o Nginx con Let's Encrypt). La imagen usa `TRUSTED_PROXY_HOPS=1`: con un solo proxy que añada la IP del cliente al final de `X-Forwarded-For`, el límite de intentos de login funciona por IP real.

## Todo en local con Docker Compose

```bash
JWT_SECRET=$(python3 -c "import secrets; print(secrets.token_urlsafe(48))") docker compose up --build
```

Frontend en http://localhost:5500 y API en http://localhost:8000/docs.
