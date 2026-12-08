"""POST /api/v1/ai/feedback: «¿Te ha ayudado?» sobre una respuesta de Milo (fase 6)."""

import uuid

from sqlalchemy import select
from sqlalchemy.orm import sessionmaker

from app.models import AiFeedback
from tests.conftest import login, register

CHAT = "/api/v1/ai/chat"
FEEDBACK = "/api/v1/ai/feedback"
QUESTION = {"lesson_slug": "variables", "question": "¿Qué es una variable?"}


def ask(client, headers) -> dict:
    response = client.post(CHAT, json=QUESTION, headers=headers)
    assert response.status_code == 200
    return response.json()


def vote(answer: dict, helpful: bool = True, **changes) -> dict:
    body = {
        "request_id": answer["request_id"],
        "mode": answer["mode"],
        "helpful": helpful,
        "token": answer["feedback_token"],
    }
    return {**body, **changes}


def stored(client) -> list[AiFeedback]:
    with sessionmaker(bind=client.engine)() as db:
        return list(db.scalars(select(AiFeedback)))


def test_needs_a_session(client):
    assert client.post(FEEDBACK, json={}).status_code == 401


def test_disabled_ai_is_not_found(client, auth_headers):
    body = {"request_id": str(uuid.uuid4()), "mode": "chat", "helpful": True, "token": "a" * 64}
    assert client.post(FEEDBACK, json=body, headers=auth_headers).status_code == 404


def test_feedback_is_stored_without_the_student(client, auth_headers, fake_nexaro):
    answer = ask(client, auth_headers)
    response = client.post(FEEDBACK, json=vote(answer, helpful=False), headers=auth_headers)
    assert response.status_code == 204
    [row] = stored(client)
    assert (row.request_id, row.mode, row.helpful) == (answer["request_id"], "chat", False)
    assert not hasattr(row, "user_id")  # medida de calidad, no seguimiento del alumno


def test_only_once_per_answer(client, auth_headers, fake_nexaro):
    answer = ask(client, auth_headers)
    assert client.post(FEEDBACK, json=vote(answer), headers=auth_headers).status_code == 204
    again = client.post(FEEDBACK, json=vote(answer, helpful=False), headers=auth_headers)
    assert again.status_code == 409
    assert again.json()["detail"] == "Ya has valorado esta respuesta."
    assert len(stored(client)) == 1


def test_nobody_else_can_vote_an_answer(client, auth_headers, fake_nexaro):
    answer = ask(client, auth_headers)
    register(client, email="luis@example.com", name="Luis")
    other = {"Authorization": f"Bearer {login(client, 'luis@example.com').json()['access_token']}"}
    assert client.post(FEEDBACK, json=vote(answer), headers=other).status_code == 400
    assert stored(client) == []


def test_token_is_bound_to_request_and_mode(client, auth_headers, fake_nexaro):
    answer = ask(client, auth_headers)
    for changes in ({"request_id": str(uuid.uuid4())}, {"mode": "hint"}, {"token": "0" * 64}):
        response = client.post(FEEDBACK, json=vote(answer, **changes), headers=auth_headers)
        assert response.status_code == 400
        assert response.json()["detail"] == "No se ha podido guardar la valoración."
    assert stored(client) == []


def test_invalid_bodies(client, auth_headers, fake_nexaro):
    answer = ask(client, auth_headers)
    for changes in (
        {"request_id": "no-es-un-uuid"},
        {"mode": "otro"},
        {"helpful": "quizá"},
        {"token": "corto"},
        {"user_id": 1},
    ):
        response = client.post(FEEDBACK, json=vote(answer, **changes), headers=auth_headers)
        assert response.status_code == 422
