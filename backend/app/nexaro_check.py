"""Comprobación de extremo a extremo de Milo: `python -m app.nexaro_check`.

Usa la misma configuración y el mismo adaptador que la API (`nexaro_client`), sin alumno ni
navegador:

1. Configuración: `NEXARO_*` válidas, con las mismas reglas que al arrancar la API.
2. NEXARO disponible: su `/api/health` pública responde `ok`.
3. Una pregunta real a Milo con `store=false`. Muestra el agente, el modelo que eligió el router
   y la latencia.

Nunca muestra la clave ni la respuesta completa (solo el principio). Código de salida: 0 si todo
va bien, 1 en otro caso. Guía completa: docs/architecture/NEXARO_LOCAL_SETUP.md.
"""

import asyncio
import sys
from collections.abc import Callable
from uuid import uuid4

from app.config import Settings, get_settings
from app.nexaro_client import (
    NexaroBusy,
    NexaroClient,
    NexaroConfigError,
    NexaroRejected,
    NexaroUnavailable,
    check_config,
)

QUESTION = (
    "Eres Milo, el tutor del Python Learning Dashboard. Esto es una comprobación técnica: "
    "explica en dos frases qué es una variable en Python."
)
PREVIEW_CHARS = 160

Say = Callable[[str], None]


async def run_check(
    settings: Settings, say: Say = print, client: NexaroClient | None = None
) -> bool:
    """Ejecuta los tres pasos y cuenta cada resultado con `say`. True si todo va bien."""
    if not settings.nexaro_enabled:
        say("✗ NEXARO_ENABLED no es true: Milo está desactivado en PLD.")
        return False
    try:
        base_url = check_config(settings)
    except NexaroConfigError as exc:
        say(f"✗ Configuración: {exc}")
        return False
    say(f"✓ Configuración válida: {base_url} · modelo «{settings.nexaro_model}»")

    client = client or NexaroClient(settings)
    try:
        if not await client.available():
            say(
                "✗ NEXARO no está disponible: /api/health no responde «ok» "
                "(¿contenedor parado, Ollama sin conexión o modelo sin descargar?)."
            )
            return False
        say("✓ NEXARO responde y su modelo está listo")

        request_id = f"pld-check-{uuid4().hex[:12]}"
        try:
            reply = await client.chat(settings.nexaro_agent_tutor, QUESTION, request_id)
        except NexaroBusy:
            say("✗ NEXARO está ocupado (429). Vuelve a probar en un momento.")
            return False
        except NexaroRejected:
            say("✗ NEXARO SENTINEL ha bloqueado la pregunta de prueba (no debería).")
            return False
        except NexaroUnavailable:
            say(
                "✗ La pregunta a Milo ha fallado. Causas habituales: la clave no es válida, está "
                "revocada o no tiene chat:write (401/403); la integración está desactivada en "
                "Administración › Integraciones (503); el agente no existe porque NEXARO no tiene "
                "la ADR-0054 (422); o el modelo ha tardado más de NEXARO_TIMEOUT_SECONDS. "
                f"Busca request_id={request_id} en los logs de NEXARO."
            )
            return False
    finally:
        await client.aclose()

    preview = " ".join(reply.answer.split())[:PREVIEW_CHARS]
    latency = f"{reply.latency_ms} ms" if reply.latency_ms is not None else "sin dato"
    say(
        f"✓ Milo ha respondido · agente «{reply.agent}» · modelo «{reply.model or 'sin dato'}» "
        f"· {latency} · request_id={request_id}"
    )
    say(f"  «{preview}…»")
    return True


def main() -> int:
    ok = asyncio.run(run_check(get_settings()))
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
