# API

Python Learning Dashboard exposes a versioned REST API built with FastAPI.

## Base URL

The current public API version is:

    /api/v1

Interactive OpenAPI documentation is available at /docs when ENABLE_DOCS=true.

## Main resources

| Resource | Endpoints |
| --- | --- |
| Authentication | /api/v1/auth/register, /api/v1/auth/login, /api/v1/auth/google, /api/v1/auth/logout, /api/v1/auth/logout-all |
| Password recovery ([auth.md](auth.md)) | /api/v1/auth/password-reset/request, /api/v1/auth/password-reset/confirm |
| Account | /api/v1/users/me, /api/v1/users/me/activity, /api/v1/users/me/export, POST /api/v1/users/me/delete (exactly one of `password` or `google_credential`, see [auth.md](auth.md)) |
| Health | GET /api/v1/health → `status`, `ai` (AI with NEXARO is enabled; no call to NEXARO), `email` (reset emails can be sent), `google` (`GOOGLE_CLIENT_ID` is set). Does not touch the database |
| AI ([NEXARO_INTEGRATION_CONTRACT.md](architecture/NEXARO_INTEGRATION_CONTRACT.md)) | GET /api/v1/ai/status → `{enabled, available, modes}` (session required, 401 without it). `available`: NEXARO's public health check answers `ok` (cached 30 s). The tutor is Milo (NEXARO agent `milo`; code review uses `developer`). Never reveals NEXARO's URL, version, model or agents. POST /api/v1/ai/chat `{lesson_slug, question, code?, history?(≤6), locale?}` and POST /api/v1/ai/hint `{lesson_slug, question, code?, hint_level 1-3, locale?}` → `{answer, mode, ai_generated: true, official_evaluation: false, request_id}`. POST /api/v1/ai/explain-error `{lesson_slug, error (≤4000), code?, question?}` explains a Python error from the console; POST /api/v1/ai/review-code `{lesson_slug, code (required, ≤8000), question?}` is a static review in Markdown (possible errors, why, suggested tests): the code is text and nobody runs it. The server builds the context from the lesson; extra fields (user, model, agent, system prompt) → 422. 404 if AI is disabled or the lesson does not exist, 400 if NEXARO SENTINEL blocks the message, 429 when busy or over `AI_RATE_LIMIT_PER_MINUTE` (10/min per user), 503 if NEXARO fails (no internal details). NEXARO does not store the conversation (`store=false`). They never change progress |
| Ready | GET /api/v1/ready → 200 `{status, database, migrations, database_ms}` when the database answers and the schema is at the latest Alembic migration; 503 otherwise, without internal details (docs/OPERACION.md) |
| Course content | /api/v1/modules, /api/v1/lessons/{slug} |
| Progress | /api/v1/progress, /api/v1/progress/{slug} |
| Exercise attempts | /api/v1/lessons/{slug}/attempts |
| PCAP state | /api/v1/pcap-state |
| DAW course state | /api/v1/course-state/{course} (`sql`, `js`, `java`, `entornos`, `marcas`, `programacion`, `excel`, `learn`, `game`, `planner`, `career`, `cybersecurity`, `academy`) |
| Verified milestones ([HITOS_VERIFICADOS.md](HITOS_VERIFICADOS.md)) | POST /api/v1/verified/pcap-exams (server picks 40 questions, 201), POST /api/v1/verified/pcap-exams/{id}/answers (server grades; same answers again → same result, other answers or late → 409, impossible answers → 422, another user's exam → 404), GET /api/v1/verified |
| Student dashboard | GET /api/v1/dashboard?utc_offset_minutes=, GET /api/v1/dashboard/activity?limit=&offset= |

### Progress documents and versions

`GET /api/v1/pcap-state` and `GET /api/v1/course-state/{course}` return `{data, updated_at, version}`
(`version` is 0 when nothing is saved). `PUT` takes `{data, version}`, where `version` is the one the
client last read. If another tab or device saved in between, the server answers **409** and keeps
what it has. The client then reads the document again, merges it with its local copy and retries
with the new version. The check and the write happen in one `UPDATE ... WHERE version = :read`, so
two concurrent requests cannot both win.

`version` is optional in `/api/v1` only to **create** the document: a `PUT` without it (or with
`null`) when nothing is saved yet creates version 1. If the document already exists, a `PUT` without
`version` gets **428 Precondition Required** and nothing is overwritten (PLD-003); the client must read,
merge and save with the version it read. Old tabs keep their data in the browser and merge it after a
reload. Details and the plan to make `version` mandatory in a future API version:
[SYNC_VERSIONING.md](SYNC_VERSIONING.md).

## Authentication

Authenticated endpoints accept a Bearer access token:

    Authorization: Bearer <access_token>

The web client uses an HttpOnly session cookie instead. It sends this header on every request:

    X-PLD-Session: cookie

With that header, `POST /auth/login` and `POST /users/me/password` put the token in the `__Host-pld_session` cookie (`HttpOnly; Secure; SameSite=None; Partitioned`) and return `{"access_token": null, "token_type": "cookie"}`. The cookie is only accepted when the header is present (CSRF protection). `POST /auth/logout` and `POST /auth/logout-all` clear it.

Clients that don't send the header (scripts, tests) keep getting the token in the response body. If both a Bearer header and the cookie arrive, the Bearer header wins.

## Versioning and compatibility

Every route lives under /api/v1. The only exception is GET /api/health, kept because Render uses it as `healthCheckPath` (`render.yaml`).

The web client can still write paths as `/api/...`: `frontend/js/api.js` adds the `/v1` prefix before sending the request.

## Student dashboard

`GET /api/v1/dashboard` returns, for the authenticated user only, what the dashboard needs and only the server has: the user (`display_name`, `email`, `created_at`, `sign_in_method`: `google`, `password` or `null`), PCAP lessons (total, completed, last completion, next lesson, per module), exercise attempts (count, passed, lessons tried/passed, last attempt), daily activity for the last 30 days in the student's local day (`utc_offset_minutes`, -720..840) and which progress documents are synced (`pcap` and each `course-state`). No passwords, tokens or internal fields.

`GET /api/v1/dashboard/activity` is the learning history (lesson completions and attempts, newest first), paginated with `limit` (1-50, default 20) and `offset`; the submitted code is not included. Both return 401 without a session and 422 for invalid parameters.

## Design rules

- User-owned resources are resolved from the authenticated user, never from a user ID supplied by the client.
- Request and response bodies use Pydantic schemas.
- Arbitrary Python code is not executed by the server API. Code execution remains in the browser through Pyodide/Web Worker.
- API responses include security headers and sensitive responses use Cache-Control: no-store.
