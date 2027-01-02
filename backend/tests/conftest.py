"""Fixtures compartidas. Cada test usa una base de datos SQLite en memoria nueva."""

import os
import time
from types import SimpleNamespace

# Debe definirse antes de importar la app (la configuración se lee una sola vez)
os.environ.setdefault("JWT_SECRET", "secreto-solo-para-tests-" + "x" * 32)
import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402
from sqlalchemy import create_engine  # noqa: E402
from sqlalchemy.orm import sessionmaker  # noqa: E402
from sqlalchemy.pool import StaticPool  # noqa: E402

from app.database import Base, get_db  # noqa: E402
from app.main import app  # noqa: E402
from app.rate_limit import (  # noqa: E402
    ai_limiter,
    auth_limiter,
    login_failures,
    reset_requests,
    set_engine,
    write_limiter,
)
from app.seed import seed  # noqa: E402

PASSWORD = "contraseña-segura-123"


@pytest.fixture
def limits_clock(monkeypatch):
    """Reloj parado, solo para los límites de intentos. Cuentan por ventanas fijas (1 y 15 min): si
    el minuto real cambiaba a mitad de un test, cabía un intento más y fallaba sin motivo. El paso
    del tiempo se prueba en test_shared_rate_limit.py con su propio reloj."""
    window = 15 * 60  # la ventana más larga; es múltiplo de la de 1 minuto
    fixed = time.time() // window * window + 10
    clock = SimpleNamespace(time=lambda: fixed, monotonic=time.monotonic)
    monkeypatch.setattr("app.rate_limit.time", clock)
    return clock


@pytest.fixture
def client(limits_clock):
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,  # la misma conexión en memoria para todo el test
    )
    Base.metadata.create_all(engine)
    testing_session = sessionmaker(bind=engine, expire_on_commit=False)
    with testing_session() as db:
        seed(db)

    def override_get_db():
        with testing_session() as db:
            yield db

    app.dependency_overrides[get_db] = override_get_db
    set_engine(engine)  # los límites compartidos, en la base de datos del test
    for limiter in (auth_limiter, login_failures, reset_requests, write_limiter, ai_limiter):
        limiter.reset()
    with TestClient(app) as test_client:
        test_client.engine = engine
        yield test_client
    app.dependency_overrides.clear()
    for limiter in (auth_limiter, login_failures, reset_requests, write_limiter, ai_limiter):
        limiter.reset()
    set_engine(None)
    engine.dispose()


def register(client, email="ana@example.com", password=PASSWORD, name="Ana"):
    return client.post(
        "/api/v1/auth/register",
        json={"email": email, "password": password, "display_name": name, "accept_privacy": True},
    )


def login(client, email="ana@example.com", password=PASSWORD):
    return client.post("/api/v1/auth/login", data={"username": email, "password": password})


@pytest.fixture
def auth_headers(client):
    register(client)
    token = login(client).json()["access_token"]
    for limiter in (auth_limiter, login_failures, reset_requests, write_limiter, ai_limiter):
        limiter.reset()  # que el registro y el login de la fixture no consuman el límite
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture
def fake_nexaro(client):
    """NEXARO simulado en el cliente que usa la app (el lifespan lo cierra al terminar)."""
    import httpx

    from app.nexaro_client import NexaroClient
    from tests.test_nexaro_client import TOKEN, FakeNexaro, settings

    fake = FakeNexaro()
    app.state.nexaro = NexaroClient(
        settings(nexaro_service_token=TOKEN), transport=httpx.MockTransport(fake)
    )
    return fake
