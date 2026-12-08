# Contrato de integración NEXARO AI ↔ PLD

Estado: **versión 2 (2026-12-08)**, rama `feat/milo-nexaro-v2`. Sustituye a la versión 1, que
apuntaba a la API de "NEXARO v3" (`POST /api/chat` con NDJSON). Esa API ya no existe en NEXARO
`main` (981488d): `/api/chat` exige sesión de usuario, `/api/models` también, y los agentes
`tutor-programacion` y `programador` no existen. La parte del navegador (§2) no cambia.
Contrapartida en NEXARO: ADR-0054, rama `feat/pld-service-integration`.

El contrato tiene dos capas:

1. **Pública (navegador → PLD):** `/api/v1/ai/*`. La define y la controla PLD.
2. **Interna (PLD → NEXARO):** `POST /api/v1/chat` con una clave de API (§3). Está versionada
   en una fixture que tienen los dos repositorios y que comprueban las pruebas de ambos.

Milo es el nombre del tutor para el alumno: el agente `milo` de NEXARO.

Cómo ponerlo en marcha en tu equipo y lista de comprobación con Ollama real:
[`NEXARO_LOCAL_SETUP.md`](NEXARO_LOCAL_SETUP.md).

## 1. Principios

- El navegador solo habla con PLD. Nunca conoce la URL de NEXARO, el token, el modelo, el agente ni el system prompt.
- El usuario sale siempre de `CurrentUser`. El cuerpo no acepta `user_id`, roles, permisos, `model`, `agent_id`, `system`, `temperature` ni credenciales. Con `extra="forbid"`, enviarlos da **422**.
- PLD construye el contexto con datos propios (lección de la BD). El cliente solo aporta la pregunta y, si quiere, su código o error.
- La salida de la IA es **texto no confiable**, siempre etiquetado como generado por IA. **Ninguna** ruta `/ai/*` escribe progreso, intentos, XP, mastery ni entitlements.
- Si NEXARO falla o está desactivado, PLD sigue igual y la IA se oculta.

## 2. Capa pública: PLD `/api/v1/ai/*`

Todas las rutas exigen sesión (`CurrentUser`: cookie `__Host-pld_session` con `X-PLD-Session: cookie`, o `Authorization: Bearer`). Todas llevan las cabeceras de seguridad de la API y `Cache-Control: no-store`.

### 2.1 `GET /api/v1/ai/status`

Respuesta `200`:

```json
{ "enabled": true, "available": true, "modes": ["chat", "hint", "explain-error", "review-code"] }
```

- `enabled`: `NEXARO_ENABLED` y configuración válida. Si es `false`, `available` es `false` y PLD no llama a NEXARO.
- `available`: NEXARO responde a su `/api/health` pública con `status: ok`. NEXARO da 503 si Ollama no responde o si falta el modelo configurado. Resultado en caché de 30 s; timeout de 5 s.
- **No** incluye URL, versión de NEXARO, nombre del modelo ni agentes.
- `401` sin sesión.

Además, `GET /api/v1/health` añade `"ai": <enabled>` (sin red), para que la web decida si muestra el punto de entrada.

### 2.2 Cuerpo común (`AiRequest`, `extra="forbid"`)

| Campo | Tipo | Límite | Notas |
|---|---|---|---|
| `course` | `Literal["python"]` | — | v1 solo Python (D-05). |
| `lesson_slug` | `str` | 1-50, patrón de slug | Se valida con `get_lesson_or_404` (404). |
| `question` | `str` | 1-2 000 (`AI_MAX_QUESTION_CHARS`) | Obligatorio en `chat` y `hint`. |
| `code` | `str` | 0-8 000 (`AI_MAX_CODE_CHARS`) | Solo si el alumno lo marca. Obligatorio en `review-code`. |
| `error` | `str` | 0-4 000 | Obligatorio en `explain-error`. |
| `history` | `list[{role: "user"\|"assistant", content ≤ 2 000}]` | ≤ 6 elementos | Solo `chat`. PLD no lo guarda. |
| `hint_level` | `int` | 1-3 | Solo `hint`: pistas graduadas. |
| `locale` | `Literal["es", "en"]` | — | Por defecto `es`. |

El campo `exercise_id` del ejemplo del kit **no existe** en PLD: el ejercicio es el de la lección (`Lesson.exercise`), identificado por `lesson_slug`.

### 2.3 Rutas de generación

| Ruta | Modo | Requisitos del cuerpo | Fase |
|---|---|---|---|
| `POST /api/v1/ai/chat` | Tutor conversacional sobre la lección | `question`, `history?`, `code?` | 2 |
| `POST /api/v1/ai/hint` | Pista graduada del ejercicio, sin solución completa | `question`, `hint_level`, `code?` | 2 |
| `POST /api/v1/ai/explain-error` | Explica un error de Python | `error`, `code?` | 3 |
| `POST /api/v1/ai/review-code` | Revisión estática (sin ejecutar) | `code` | 3 |

Respuesta `200` (`AiAnswer`):

```json
{
  "answer": "Markdown (≤ AI_MAX_ANSWER_CHARS = 6000)",
  "mode": "hint",
  "ai_generated": true,
  "official_evaluation": false,
  "request_id": "uuid4",
  "feedback_token": "HMAC-SHA256 en hexadecimal (64)"
}
```

Sin `model`, sin system prompt, sin razonamiento interno (si un modelo devuelve `thinking`, se descarta). `request_id` es un UUID aleatorio que PLD solo registra en sus logs de seguridad.

### 2.3.1 `POST /api/v1/ai/feedback` (fase 6)

«¿Te ha ayudado?» sobre una respuesta de Milo. Cuerpo (`extra="forbid"`):
- `request_id` (UUID);
- `mode`;
- `helpful` (bool);
- `token`, que es el `feedback_token` de la respuesta.

Respuestas:
- `204` si se guarda.
- `400` si el token no corresponde a ese alumno, a ese `request_id` y a ese modo. Así nadie
  valora respuestas ajenas ni inventadas.
- `409` si esa respuesta ya se valoró.
- `404` si la IA está desactivada.

Se guarda en `ai_feedback` (`request_id` único, `mode`, `helpful`, `created_at`) **sin
`user_id`**: mide la calidad del tutor, no sigue al alumno. Para consultar los agregados:

```sql
SELECT mode, COUNT(*) AS total, SUM(CASE WHEN helpful THEN 1 ELSE 0 END) AS ayudaron
FROM ai_feedback GROUP BY mode;
```

### 2.4 Errores (mensajes en español, sin detalles internos)

| Estado | Cuándo |
|---|---|
| 401 | Sin sesión o con la sesión caducada (comportamiento actual de `CurrentUser`) |
| 404 | `lesson_slug` inexistente, o IA desactivada (`NEXARO_ENABLED=false`) |
| 413 | Cuerpo > `MAX_BODY_BYTES` (middleware actual) |
| 422 | Validación: campos de más, tamaños o modo sin su campo obligatorio |
| 400 | NEXARO SENTINEL bloquea el mensaje (posible inyección). Mensaje: «Milo no puede responder a ese mensaje…». El detalle de NEXARO no se reenvía. No es 422 para no confundirlo con la validación |
| 429 | `ai_limiter` por usuario o semáforo global de PLD ocupado. También si NEXARO responde 429. Mensaje: «El tutor está ocupado…» |
| 503 | NEXARO caído, timeout, 401/403 (clave no válida o sin scope), 5xx, otro 422 (agente o modelo mal configurados), JSON mal formado o respuesta vacía. Mensaje: «El tutor no responde ahora mismo». |

## 3. Capa interna: PLD → NEXARO `POST /api/v1/chat`

Fixture de contrato:
- en NEXARO, `contracts/fixtures/pld-service-chat-v1.json`;
- en PLD, la copia `backend/tests/fixtures/nexaro/pld-service-chat-v1.json`.

Si cambia, se cambia en los dos repositorios a la vez y se sube la versión.

### 3.1 `GET /api/health` (pública)

`200 {status: "ok", ollama, model}` o `503`. PLD solo usa `status`. No hace falta clave.

### 3.2 `POST /api/v1/chat`

Cabeceras:
- `Authorization: Bearer <NEXARO_SERVICE_TOKEN>`.
- `X-Request-ID: <request_id de PLD>`, para correlacionar los logs de los dos lados.
- **Nunca** `Origin` ni `Cookie`.

```json
{ "message": "<plantilla §6>", "agent": "milo", "model": "router", "store": false }
```

- **`agent`:**
  - `milo` (`NEXARO_AGENT_TUTOR`) para chat, pistas y errores.
  - `developer` (`NEXARO_AGENT_REVIEW`) para revisar código.
  - Las reglas de cada agente viven en NEXARO; ninguno tiene herramientas que escriban.
- **`model: "router"`:** NEXARO Router elige el modelo por tipo de consulta y usa los respaldos
  (ADR-0049). PLD no tiene router propio.
- **`store: false`:** NEXARO no guarda la conversación, ni si responde ni si falla. Por eso el
  historial reciente del navegador viaja dentro del mensaje, delimitado (§6).
- **Ningún dato del alumno:** ni id, ni email, ni nombre.

Respuesta `200` (uniforme, sea cual sea el modelo):

```json
{ "request_id": "…", "conversation_id": null, "answer": "…", "agent": "milo",
  "model": "…", "routing": {…}, "latency_ms": 1840,
  "usage": {"input_tokens": 412, "output_tokens": 96} }
```

PLD solo usa:
- `answer`, que se recorta a 6 000 caracteres;
- `agent`, `model` y `latency_ms`, que van a su log `pld.ai` junto al `request_id`.

Al navegador solo le llega `answer`.

### 3.3 Errores de NEXARO y cómo los trata PLD

| NEXARO | Significado | PLD → navegador |
|---|---|---|
| 401 / 403 | Clave no válida, revocada o sin `chat:write` | 503 genérico (fallo de configuración) |
| 422 con `SENTINEL` en el detalle | Mensaje bloqueado por posible inyección | 400 «Milo no puede responder…» |
| 422 de otro tipo | Agente o modelo mal configurados en PLD | 503 genérico |
| 429 | Límite por clave o generaciones simultáneas | 429 «El tutor está ocupado» |
| 5xx, timeout, red, JSON roto, `answer` vacío | NEXARO o el modelo han fallado | 503 genérico |

### 3.4 Pendiente

| Elemento | Estado |
|---|---|
| Observabilidad en NEXARO | **Hecho** (NEXARO ADR-0055): Administración › Integraciones muestra el estado, los modelos, la latencia, los errores, los tokens, los fallos de respaldo y los bloqueos de SENTINEL de las claves de PLD. El interruptor de la integración desactiva Milo: PLD recibe 503 y muestra «Milo no está disponible». `/api/health` de NEXARO no refleja el interruptor |
| Exponer NEXARO fuera del equipo (PLD en Render o Hetzner) | **NEEDS_HUMAN**: decisión de seguridad aparte. Hasta entonces, solo topologías locales (T1: PLD nativo → `127.0.0.1`; T3: Docker con red compartida y `nexaro-ai`) |
| Límites por alumno dentro de NEXARO | No: NEXARO no conoce a los alumnos. PLD limita por alumno (`AI_RATE_LIMIT_PER_MINUTE`) y NEXARO por clave |
| Salida JSON estructurada para la revisión de código | No. Sigue siendo Markdown |
| Funciones E-G (recomendación de ruta, lagunas, feedback) | Siguiente fase. La lógica será determinista en PLD y Milo solo redactará |

## 4. Cambios hechos en NEXARO (ADR-0054)

| Antes (versión 1) | Ahora |
|---|---|
| NX-REQ-01 token de servicio | Clave de API de NEXARO con scope `chat:write`: hash en la base de datos, revocable, con caducidad y varias activas a la vez para rotarla |
| NX-REQ-04 agentes PLD bloqueados | Agente predefinido `milo`, definido en código: la API no lo puede modificar ni borrar |
| NX-REQ-05 límites por servicio | Límite por clave (60/min) y generaciones simultáneas por clave |
| — | `/api/v1/chat` pasa por NEXARO SENTINEL (antes no pasaba) |
| — | `store=false` y respuesta uniforme con `request_id`, `model`, `routing`, `latency_ms` y `usage` |

## 5. Configuración de PLD (solo los nombres)

| Variable | Por defecto | Validación al arrancar |
|---|---|---|
| `NEXARO_ENABLED` | `false` | Si es `true`, `NEXARO_BASE_URL` y `NEXARO_SERVICE_TOKEN` son obligatorias |
| `NEXARO_BASE_URL` | — | Esquema `http` o `https`, sin credenciales, sin ruta y sin query. El host tiene que estar en `NEXARO_ALLOWED_HOSTS`. `https` obligatorio si el host no es de loopback ni un nombre de servicio Docker |
| `NEXARO_ALLOWED_HOSTS` | `127.0.0.1,localhost,nexaro-ai` | Lista permitida anti-SSRF |
| `NEXARO_SERVICE_TOKEN` | — (`SecretStr`) | **Siempre obligatoria**. Clave `nxr_…` creada en NEXARO › Developer con «Solo chat» y «Uso: Python Learning Dashboard (Milo)» (NEXARO ADR-0055: entonces su uso aparece en Administración › Integraciones y el interruptor la afecta). Mínimo 32 caracteres |
| `NEXARO_MODEL` | `router` | `router` o un modelo instalado en NEXARO (mismo patrón que NEXARO) |
| `NEXARO_AGENT_TUTOR` | `milo` | `^[a-z0-9-]{1,64}$` |
| `NEXARO_AGENT_REVIEW` | `developer` | `^[a-z0-9-]{1,64}$` |
| `NEXARO_TIMEOUT_SECONDS` | `120` | Tiempo máximo de lectura (1-300) |
| `NEXARO_MAX_RESPONSE_BYTES` | `262144` | Una respuesta más grande es un fallo, porque un JSON cortado no se puede usar |
| `AI_RATE_LIMIT_PER_MINUTE` | `10` | Por alumno |
| `AI_MAX_CONCURRENCY` | `2` | Plazas de PLD hacia NEXARO; sin plaza libre, 429 al momento |

**Rotar la clave:**
1. Crea una clave nueva en NEXARO.
2. Cambia `NEXARO_SERVICE_TOKEN` y reinicia la API de PLD.
3. Revoca la clave anterior.

NEXARO admite varias claves activas a la vez, así que el cambio no corta el servicio.

Los tamaños son constantes en `schemas.py` y `ai_context.py`, no variables de entorno:
- pregunta: 2 000;
- código: 8 000;
- turno: 2 000;
- respuesta: 6 000;
- enunciado: 1 500;
- teoría: 3 000.

Cliente HTTP:
- Un único `httpx.AsyncClient`, creado en `lifespan`.
- `follow_redirects=False` y `trust_env=False`.
- Timeouts acotados.
- Un contador de respuestas en curso.

Solo se registran la ruta, el estado, la duración y los metadatos de la respuesta (agente,
modelo y latencia). Nunca el cuerpo, las cabeceras ni la clave. Un bloqueo de SENTINEL queda
como aviso en `pld.ai` con su `request_id`, sin el texto.

## 6. Plantilla del mensaje (PLD → NEXARO)

```text
Eres Milo, el tutor del Python Learning Dashboard. Responde en <idioma>… (reglas comunes)
<instrucciones fijas del modo: chat, pista 1-3, explicar error o revisar código>
Lección: <Lesson.title>
<teoria>…</teoria>
<ejercicio>…</ejercicio>
<conversacion_previa>        (solo chat, si hay historial; ≤ 6 turnos)
Alumno: …
Milo: …
</conversacion_previa>
<codigo_del_alumno>…</codigo_del_alumno>   (solo si se ha enviado)
<error_de_python>…</error_de_python>       (solo explain-error)
Pregunta del alumno: <question>
```

El «defang» neutraliza las etiquetas dentro del texto del alumno, también en el historial.
**No es un control de seguridad.** Los controles reales son:
- la salida no puede ejecutar nada, porque el agente no tiene herramientas;
- ninguna ruta `/ai/*` escribe progreso;
- NEXARO SENTINEL filtra el mensaje.
