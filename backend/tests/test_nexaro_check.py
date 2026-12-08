"""`python -m app.nexaro_check`: comprobación de extremo a extremo de Milo (fase 9)."""

import asyncio
import json
import runpy

import httpx
import pytest

from app import nexaro_check
from app.config import Settings
from app.nexaro_client import NexaroClient
from tests.test_nexaro_client import TOKEN, FakeNexaro, reply, settings


def check(fake: FakeNexaro | None, **changes) -> tuple[bool, list[str]]:
    lines: list[str] = []
    config = settings(**changes)
    client = None if fake is None else NexaroClient(config, transport=httpx.MockTransport(fake))
    ok = asyncio.run(nexaro_check.run_check(config, lines.append, client))
    return ok, lines


def test_all_good_shows_agent_model_latency_and_a_preview():
    fake = FakeNexaro()
    fake.chat = reply("Una variable es un nombre que apunta a un valor. " * 10)
    ok, lines = check(fake)
    assert ok is True
    assert lines[0] == "✓ Configuración válida: http://127.0.0.1:8080 · modelo «router»"
    assert lines[1] == "✓ NEXARO responde y su modelo está listo"
    assert "agente «milo»" in lines[2] and "modelo «qwen2.5:3b»" in lines[2]
    assert "1840 ms" in lines[2] and "request_id=pld-check-" in lines[2]
    assert lines[3].startswith("  «Una variable") and len(lines[3]) < 200  # solo el principio
    body = json.loads(fake.requests[-1].content)
    assert body["agent"] == "milo" and body["store"] is False
    assert fake.requests[-1].headers["X-Request-ID"] in lines[2]


def test_never_prints_the_key():
    _, lines = check(FakeNexaro())
    assert all(TOKEN not in line for line in lines)


def test_missing_metadata_is_said_not_invented():
    fake = FakeNexaro()
    fake.chat = reply("Hola", model=None, latency_ms=None)
    ok, lines = check(fake)
    assert ok is True
    assert "modelo «sin dato»" in lines[2] and "sin dato ·" in lines[2]


def test_disabled():
    ok, lines = check(None, nexaro_enabled=False)
    assert ok is False
    assert lines == ["✗ NEXARO_ENABLED no es true: Milo está desactivado en PLD."]


def test_bad_config_says_why():
    ok, lines = check(None, nexaro_service_token=None)
    assert ok is False
    assert lines[0].startswith("✗ Configuración:") and "NEXARO_SERVICE_TOKEN" in lines[0]


def test_nexaro_down():
    fake = FakeNexaro()
    fake.health = httpx.Response(503, json={"detail": "Modelo de IA no disponible"})
    ok, lines = check(fake)
    assert ok is False
    assert lines[-1].startswith("✗ NEXARO no está disponible")
    assert [r.url.path for r in fake.requests] == ["/api/health"]  # no pregunta


@pytest.mark.parametrize(
    ("response", "expected"),
    [
        (httpx.Response(429), "ocupado"),
        (httpx.Response(422, json={"detail": "bloqueada por NEXARO SENTINEL"}), "SENTINEL"),
        (httpx.Response(401, json={"detail": "Clave no válida"}), "401/403"),
        (httpx.Response(503, json={"detail": "La integración está desactivada"}), "Integraciones"),
    ],
)
def test_chat_failures_explain_the_likely_cause(response, expected):
    fake = FakeNexaro()
    fake.chat = response
    ok, lines = check(fake)
    assert ok is False
    assert expected in lines[-1]


def test_creates_its_own_client_when_none_is_given(monkeypatch):
    fake = FakeNexaro()
    real = NexaroClient

    def with_fake(config: Settings) -> NexaroClient:
        return real(config, transport=httpx.MockTransport(fake))

    monkeypatch.setattr(nexaro_check, "NexaroClient", with_fake)
    ok, _ = check(None)
    assert ok is True
    assert fake.requests


@pytest.mark.parametrize(("result", "code"), [(True, 0), (False, 1)])
def test_main_exit_code(monkeypatch, result, code):
    async def fake_run(config, say=print, client=None):
        return result

    monkeypatch.setattr(nexaro_check, "run_check", fake_run)
    monkeypatch.setattr(nexaro_check, "get_settings", lambda: settings())
    assert nexaro_check.main() == code


def test_module_entry_point_exits_with_the_code(monkeypatch, capsys):
    monkeypatch.setenv("NEXARO_ENABLED", "false")
    nexaro_check.get_settings.cache_clear()
    try:
        with pytest.raises(SystemExit) as exit_info:
            runpy.run_path(nexaro_check.__file__, run_name="__main__")
    finally:
        nexaro_check.get_settings.cache_clear()
    assert exit_info.value.code == 1
    assert "NEXARO_ENABLED no es true" in capsys.readouterr().out
