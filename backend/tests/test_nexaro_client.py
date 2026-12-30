"""Cliente de NEXARO AI (contrato v2): configuración, errores y respuesta (sin salir a la red)."""

import asyncio
import json
import logging
from pathlib import Path

import httpx
import pytest

from app.config import Settings
from app.nexaro_client import (
    CHAT_PATH,
    NexaroBusy,
    NexaroClient,
    NexaroConfigError,
    NexaroRejected,
    NexaroUnavailable,
    check_config,
    create_client,
)

TOKEN = "nxr_" + "t" * 40
MODEL = "router"
# Copia de contracts/fixtures/pld-service-chat-v1.json del repositorio de NEXARO (ADR-0054)
CONTRACT = json.loads(
    (Path(__file__).parent / "fixtures" / "nexaro" / "pld-service-chat-v1.json").read_text(
        encoding="utf-8"
    )
)


def settings(**changes) -> Settings:
    values = {
        "nexaro_enabled": True,
        "nexaro_base_url": "http://127.0.0.1:8080",
        "nexaro_service_token": TOKEN,
        **changes,
    }
    return Settings(_env_file=None, **values)


# --------------------------------------------------------------------------- configuración


def test_disabled_by_default_creates_no_client():
    assert Settings(_env_file=None).nexaro_enabled is False
    assert create_client(Settings(_env_file=None)) is None


def test_defaults_use_milo_developer_and_the_router():
    defaults = Settings(_env_file=None)
    assert defaults.nexaro_agent_tutor == "milo"
    assert defaults.nexaro_agent_review == "developer"
    assert defaults.nexaro_model == "router"


def test_valid_local_config_returns_normalized_base_url():
    assert check_config(settings()) == "http://127.0.0.1:8080"
    assert check_config(settings(nexaro_base_url="http://localhost:8080/")) == (
        "http://localhost:8080"
    )


def test_docker_service_and_remote_https_need_a_token():
    docker = settings(nexaro_base_url="http://nexaro-ai:8080", nexaro_service_token=TOKEN)
    assert check_config(docker) == "http://nexaro-ai:8080"
    remote = settings(
        nexaro_base_url="https://ai.example.com",
        nexaro_allowed_hosts=["ai.example.com"],
        nexaro_service_token=TOKEN,
    )
    assert check_config(remote) == "https://ai.example.com"


@pytest.mark.parametrize(
    ("changes", "message"),
    [
        ({"nexaro_base_url": None}, "NEXARO_BASE_URL"),
        ({"nexaro_model": ""}, "NEXARO_MODEL"),
        ({"nexaro_model": "a/b/c"}, "NEXARO_MODEL"),  # dos barras: otro registro (SSRF en Ollama)
        ({"nexaro_model": "x..y"}, "NEXARO_MODEL"),
        ({"nexaro_base_url": "http://127.0.0.1:puerto"}, "no es una URL"),
        ({"nexaro_base_url": "ftp://127.0.0.1"}, "http:// o https://"),
        ({"nexaro_base_url": "http://"}, "http:// o https://"),
        ({"nexaro_base_url": "http://u:p@127.0.0.1:8080"}, "credenciales"),
        ({"nexaro_base_url": "http://127.0.0.1:8080?a=1"}, "credenciales"),
        ({"nexaro_base_url": "http://127.0.0.1:8080/#x"}, "credenciales"),
        ({"nexaro_base_url": "http://127.0.0.1:8080/api"}, "ruta"),
        ({"nexaro_base_url": "http://169.254.169.254"}, "NEXARO_ALLOWED_HOSTS"),
        (
            {
                "nexaro_base_url": "http://ai.example.com",
                "nexaro_allowed_hosts": ["ai.example.com"],
                "nexaro_service_token": TOKEN,
            },
            "https://",
        ),
        ({"nexaro_service_token": "corto"}, "al menos"),
        # /api/v1/chat exige la clave también en local
        ({"nexaro_service_token": None}, "NEXARO_SERVICE_TOKEN"),
        ({"nexaro_service_token": ""}, "NEXARO_SERVICE_TOKEN"),
        ({"nexaro_base_url": "http://nexaro-ai:8080", "nexaro_service_token": ""}, "TOKEN"),
    ],
)
def test_invalid_config_is_rejected(changes, message):
    with pytest.raises(NexaroConfigError, match=message):
        check_config(settings(**changes))
    with pytest.raises(NexaroConfigError):
        create_client(settings(**changes))


def test_config_error_never_contains_the_token():
    with pytest.raises(NexaroConfigError) as error:
        check_config(settings(nexaro_base_url="http://169.254.169.254", nexaro_service_token=TOKEN))
    assert TOKEN not in str(error.value)


# --------------------------------------------------------------------------- NEXARO simulado


def reply(answer: str = "Hola", **changes) -> httpx.Response:
    """Respuesta de /api/v1/chat con la forma exacta de la fixture de contrato."""
    return httpx.Response(200, json={**CONTRACT["sample_response"], "answer": answer, **changes})


class FakeNexaro:
    """NEXARO simulado con las rutas del contrato v2: /api/health (pública) y /api/v1/chat."""

    def __init__(self):
        self.requests: list[httpx.Request] = []
        self.health = httpx.Response(200, json={"status": "ok", "ollama": "connected"})
        self.chat = reply()
        self.error: Exception | None = None

    def __call__(self, request: httpx.Request) -> httpx.Response:
        self.requests.append(request)
        if self.error:
            raise self.error
        response = self.health if request.url.path == "/api/health" else self.chat
        # Una copia nueva cada vez: el cuerpo de una respuesta solo se puede leer una vez
        return httpx.Response(
            response.status_code, headers=response.headers, content=response.content
        )


def run(coroutine):
    return asyncio.run(coroutine)


def make(fake: FakeNexaro, **changes) -> NexaroClient:
    return NexaroClient(settings(**changes), transport=httpx.MockTransport(fake))


async def call(client: NexaroClient, method: str, *args):
    try:
        return await getattr(client, method)(*args)
    finally:
        await client.aclose()


def available(fake: FakeNexaro, **changes) -> bool:
    return run(call(make(fake, **changes), "available"))


def chat(fake: FakeNexaro, **changes):
    return run(call(make(fake, **changes), "chat", "milo", "¿Qué es una lista?", "rid-0123456789"))


def test_available_only_needs_the_public_health():
    fake = FakeNexaro()
    assert available(fake) is True
    assert [r.url.path for r in fake.requests] == ["/api/health"]


def test_status_is_cached_so_it_is_not_a_probe():
    fake = FakeNexaro()
    client = make(fake)

    async def twice():
        try:
            return [await client.available(), await client.available()]
        finally:
            await client.aclose()

    assert run(twice()) == [True, True]
    assert len(fake.requests) == 1  # una sola comprobación


def test_requests_carry_the_service_key_but_no_browser_data():
    fake = FakeNexaro()
    available(fake)
    chat(fake)
    for request in fake.requests:
        assert request.headers["Authorization"] == f"Bearer {TOKEN}"
        assert "origin" not in request.headers
        assert "cookie" not in request.headers


@pytest.mark.parametrize(
    "health",
    [
        # NEXARO da 503 si Ollama no responde o el modelo no está listo
        httpx.Response(503, json={"detail": "Modelo de IA no disponible"}),
        httpx.Response(200, json={"status": "degraded"}),
        httpx.Response(200, json=["ok"]),
        httpx.Response(200, text="no es json"),
        httpx.Response(500, json={"status": "ok"}),
        httpx.Response(429),
        # Una redirección no se sigue (podría llevar a otro host)
        httpx.Response(301, headers={"Location": "http://169.254.169.254/"}),
        httpx.Response(200, text='{"status": "ok", "x": "' + "a" * 300_000 + '"}'),
    ],
)
def test_unavailable_answers(health):
    fake = FakeNexaro()
    fake.health = health
    assert available(fake) is False
    assert all(r.url.host == "127.0.0.1" for r in fake.requests)


def test_network_errors_mean_unavailable():
    fake = FakeNexaro()
    fake.error = httpx.ConnectError("rechazada")
    assert available(fake) is False
    fake.error = httpx.ReadTimeout("lento")
    with pytest.raises(NexaroUnavailable):
        chat(fake)


def test_chat_follows_the_contract_and_reads_the_uniform_reply():
    fake = FakeNexaro()
    result = chat(fake)
    request = fake.requests[0]
    assert request.method == CONTRACT["endpoint"]["method"]
    assert request.url.path == CONTRACT["endpoint"]["path"] == CHAT_PATH
    assert request.headers[CONTRACT["endpoint"]["correlation_header"]] == "rid-0123456789"
    body = json.loads(request.content)
    # Mismas claves y valores fijos que la petición del contrato (el mensaje lo pone PLD)
    assert set(body) == set(CONTRACT["request"])
    assert body == {**CONTRACT["request"], "message": "¿Qué es una lista?"}
    assert body["store"] is False  # NEXARO no guarda nada del alumno
    sample = CONTRACT["sample_response"]
    assert set(sample) == set(CONTRACT["response_fields"])
    assert result.answer == "Hola"
    assert result.agent == sample["agent"]
    assert result.model == sample["model"]
    assert result.latency_ms == sample["latency_ms"]


def test_contract_agents_are_the_configured_ones():
    defaults = Settings(_env_file=None)
    assert sorted(CONTRACT["agents_for_pld"]) == sorted(
        [defaults.nexaro_agent_tutor, defaults.nexaro_agent_review]
    )


@pytest.mark.parametrize(
    "response",
    [
        reply(""),
        reply("   "),
        reply(None),
        httpx.Response(200, json=["Hola"]),
        httpx.Response(200, text="no es json"),
        httpx.Response(200, json={**CONTRACT["sample_response"], "answer": "x" * 300_000}),
        httpx.Response(500, json={"detail": "Error interno"}),
        httpx.Response(502, json={"detail": "El proveedor de IA ha fallado"}),
        httpx.Response(401, json={"detail": "Clave no válida"}),
        httpx.Response(403, json={"detail": "La clave no tiene el permiso chat:write"}),
        # 422 que no es de SENTINEL: configuración de PLD (agente o modelo), no culpa del alumno
        httpx.Response(422, json={"detail": "Agente no disponible"}),
        httpx.Response(422, text="no es json"),
    ],
)
def test_chat_failures_raise_unavailable(response):
    fake = FakeNexaro()
    fake.chat = response
    with pytest.raises(NexaroUnavailable):
        chat(fake)


def test_sentinel_block_is_reported_apart():
    fake = FakeNexaro()
    fake.chat = httpx.Response(
        422, json={"detail": "Solicitud bloqueada por NEXARO SENTINEL: instrucción maliciosa."}
    )
    with pytest.raises(NexaroRejected):
        chat(fake)


def test_chat_busy_is_reported_apart():
    fake = FakeNexaro()
    fake.chat = httpx.Response(429, json={"detail": "Hay demasiadas respuestas"})
    with pytest.raises(NexaroBusy):
        chat(fake)


def test_unexpected_metadata_types_are_ignored():
    fake = FakeNexaro()
    fake.chat = reply("Hola", model=["x"], latency_ms="rápido", agent=None)
    result = chat(fake)
    assert (result.answer, result.agent, result.model, result.latency_ms) == (
        "Hola",
        "milo",
        None,
        None,
    )


def test_logs_have_no_token_nor_content(caplog):
    caplog.set_level(logging.INFO, logger="pld.ai")
    fake = FakeNexaro()
    fake.chat = reply("respuesta")
    assert chat(fake).answer == "respuesta"
    assert f"POST {CHAT_PATH} -> 200" in caplog.text
    assert "request_id=rid-0123456789" in caplog.text
    for secret in (TOKEN, "respuesta", "lista"):
        assert secret not in caplog.text


def test_chat_does_not_queue_when_all_slots_are_busy():
    fake = FakeNexaro()
    client = make(fake, ai_max_concurrency=1)

    async def scenario():
        try:
            client._in_flight = 1  # otra respuesta en curso
            with pytest.raises(NexaroBusy):
                await client.chat("milo", "hola", "rid-1")
            client._in_flight = 0
            result = await client.chat("milo", "x", "rid-2")
            return result.answer, client._in_flight
        finally:
            await client.aclose()

    assert run(scenario()) == ("Hola", 0)
    assert len(fake.requests) == 1  # la primera ni siquiera llegó a NEXARO
