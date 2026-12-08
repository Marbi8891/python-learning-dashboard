"""IA de apoyo al alumno con NEXARO AI (docs/architecture/NEXARO_INTEGRATION_CONTRACT.md).

- El alumno sale siempre de la sesión (CurrentUser); el cuerpo no acepta usuario, modelo ni agente.
- El contexto lo pone el servidor a partir de la lección (app/ai_context.py).
- La respuesta es texto generado por IA: ninguna ruta de este router escribe progreso, intentos,
  XP ni resultados oficiales, diga lo que diga el modelo.
- Si NEXARO falla, el alumno ve un mensaje genérico; el detalle de NEXARO no llega al navegador.
"""

import hashlib
import hmac
import logging
from collections.abc import Callable
from uuid import uuid4

from fastapi import APIRouter, HTTPException, Request, Response, status
from pydantic import BaseModel
from sqlalchemy.exc import IntegrityError
from starlette.concurrency import run_in_threadpool

from app.ai_context import (
    chat_message,
    clip_answer,
    error_message,
    hint_message,
    review_message,
)
from app.config import get_settings
from app.deps import CurrentUser, DbSession, get_lesson_or_404
from app.models import AiFeedback, User
from app.nexaro_client import NexaroBusy, NexaroClient, NexaroRejected, NexaroUnavailable
from app.rate_limit import ai_limiter
from app.schemas import (
    AiAnswer,
    AiChatRequest,
    AiErrorRequest,
    AiFeedbackRequest,
    AiHintRequest,
    AiLessonRequest,
    AiReviewRequest,
)
from app.security import get_jwt_secret
from app.security_events import Event, record

logger = logging.getLogger("pld.ai")
router = APIRouter(prefix="/ai", tags=["ia"])

MODES = ["chat", "hint", "explain-error", "review-code"]
UNAVAILABLE = "La IA no está disponible"
NOT_RESPONDING = "El tutor no responde ahora mismo. Vuelve a probar en un momento."
BUSY = "El tutor está ocupado. Espera un poco y vuelve a preguntar."
REJECTED = "Milo no puede responder a ese mensaje. Reformula tu pregunta sobre la lección."


FEEDBACK_INVALID = "No se ha podido guardar la valoración."
FEEDBACK_REPEATED = "Ya has valorado esta respuesta."


def feedback_token(user_id: int, request_id: str, mode: str) -> str:
    """Firma que liga una respuesta a quien la recibió: así nadie valora respuestas ajenas ni
    inventadas, y PLD no tiene que guardar las respuestas ni quién preguntó."""
    message = f"ai-feedback:{user_id}:{request_id}:{mode}".encode()
    return hmac.new(get_jwt_secret().encode(), message, hashlib.sha256).hexdigest()


class AiStatus(BaseModel):
    enabled: bool
    available: bool
    # Modos que ofrece este servidor
    modes: list[str]


def nexaro_client(request: Request) -> NexaroClient | None:
    """El cliente que crea el lifespan, o None si la IA está desactivada."""
    return getattr(request.app.state, "nexaro", None)


@router.get("/status", response_model=AiStatus)
async def ai_status(user: CurrentUser, request: Request) -> AiStatus:
    """¿Puede el alumno usar la IA ahora? Pide sesión para no servir de sonda anónima hacia
    NEXARO, y no revela su URL, su versión, el modelo ni los agentes."""
    client = nexaro_client(request)
    if client is None:
        return AiStatus(enabled=False, available=False, modes=[])
    return AiStatus(enabled=True, available=await client.available(), modes=MODES)


async def _answer(
    mode: str,
    data: AiLessonRequest,
    build: Callable,
    agent: str,
    user: User,
    db: DbSession,
    request: Request,
) -> AiAnswer:
    client = nexaro_client(request)
    if client is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=UNAVAILABLE)
    if not ai_limiter.hit(str(user.id)):
        record(Event.AI_LIMITED, request, user=user.id)
        raise HTTPException(status_code=status.HTTP_429_TOO_MANY_REQUESTS, detail=BUSY)
    # La consulta a la base de datos es síncrona: fuera del bucle de eventos
    lesson = await run_in_threadpool(get_lesson_or_404, db, data.lesson_slug)
    request_id = str(uuid4())
    try:
        reply = await client.chat(agent, build(lesson, data), request_id)
    except NexaroBusy:
        raise HTTPException(status_code=status.HTTP_429_TOO_MANY_REQUESTS, detail=BUSY) from None
    except NexaroRejected:
        # SENTINEL de NEXARO lo ha bloqueado: posible inyección de instrucciones (MITRE ATLAS
        # AML.T0051, que no tiene técnica ATT&CK para security_events). Sin contenido.
        logger.warning("ai %s request_id=%s: bloqueada por NEXARO SENTINEL", mode, request_id)
        raise HTTPException(status.HTTP_400_BAD_REQUEST, detail=REJECTED) from None
    except NexaroUnavailable:
        logger.warning("ai %s request_id=%s: NEXARO no responde", mode, request_id)
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, detail=NOT_RESPONDING) from None
    # Solo metadatos: ni la pregunta, ni el código, ni la respuesta
    logger.info("ai %s request_id=%s: respondida", mode, request_id)
    return AiAnswer(
        answer=clip_answer(reply.answer),
        mode=mode,
        request_id=request_id,
        feedback_token=feedback_token(user.id, request_id, mode),
    )


@router.post("/chat", response_model=AiAnswer)
async def ai_chat(
    data: AiChatRequest, user: CurrentUser, db: DbSession, request: Request
) -> AiAnswer:
    """Tutor sobre la lección: explica conceptos y no da la solución completa del ejercicio."""
    agent = get_settings().nexaro_agent_tutor
    return await _answer("chat", data, chat_message, agent, user, db, request)


@router.post("/hint", response_model=AiAnswer)
async def ai_hint(
    data: AiHintRequest, user: CurrentUser, db: DbSession, request: Request
) -> AiAnswer:
    """Pista graduada (hint_level 1-3) del ejercicio de la lección, sin la solución."""
    agent = get_settings().nexaro_agent_tutor
    return await _answer("hint", data, hint_message, agent, user, db, request)


@router.post("/explain-error", response_model=AiAnswer)
async def ai_explain_error(
    data: AiErrorRequest, user: CurrentUser, db: DbSession, request: Request
) -> AiAnswer:
    """Explica un error de Python de la consola del alumno, sin darle la solución."""
    agent = get_settings().nexaro_agent_tutor
    return await _answer("explain-error", data, error_message, agent, user, db, request)


@router.post("/review-code", response_model=AiAnswer)
async def ai_review_code(
    data: AiReviewRequest, user: CurrentUser, db: DbSession, request: Request
) -> AiAnswer:
    """Revisión estática: el código es texto no confiable y nadie lo ejecuta (ni PLD ni NEXARO).
    Ni aprueba el ejercicio ni cambia XP, progreso o resultados oficiales."""
    agent = get_settings().nexaro_agent_review
    return await _answer("review-code", data, review_message, agent, user, db, request)


@router.post("/feedback", status_code=status.HTTP_204_NO_CONTENT, response_class=Response)
def ai_feedback(
    data: AiFeedbackRequest, user: CurrentUser, db: DbSession, request: Request
) -> None:
    """«¿Te ha ayudado?» de una respuesta de Milo. Una vez por respuesta y solo quien la recibió.
    Se guarda sin el alumno (modelo AiFeedback): es una medida de calidad del tutor."""
    if nexaro_client(request) is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=UNAVAILABLE)
    request_id = str(data.request_id)
    expected = feedback_token(user.id, request_id, data.mode)
    if not hmac.compare_digest(expected, data.token):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=FEEDBACK_INVALID)
    db.add(AiFeedback(request_id=request_id, mode=data.mode, helpful=data.helpful))
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status.HTTP_409_CONFLICT, detail=FEEDBACK_REPEATED) from None
    logger.info("ai feedback request_id=%s mode=%s helpful=%s", request_id, data.mode, data.helpful)
