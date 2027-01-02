"""Estado de los cursos de DAW: /api/course-state/{curso}."""

from app.schemas import MAX_PCAP_STATE_BYTES
from tests.conftest import login, register


def test_requires_login(client):
    assert client.get("/api/v1/course-state/sql").status_code == 401
    assert client.put("/api/v1/course-state/sql", json={"data": {}}).status_code == 401


def test_unknown_course_is_404(client, auth_headers):
    assert client.get("/api/v1/course-state/cobol", headers=auth_headers).status_code == 404
    assert (
        client.put(
            "/api/v1/course-state/cobol", json={"data": {}}, headers=auth_headers
        ).status_code
        == 404
    )


def test_each_course_is_a_separate_document(client, auth_headers):
    assert client.get("/api/v1/course-state/java", headers=auth_headers).json() == {
        "data": {},
        "updated_at": None,
        "version": 0,
    }
    java = {"answers": {"java-01": [False, True]}}
    saved = client.put("/api/v1/course-state/java", json={"data": java}, headers=auth_headers)
    assert saved.status_code == 200 and saved.json()["updated_at"]
    client.put("/api/v1/course-state/sql", json={"data": {"answers": {}}}, headers=auth_headers)

    java["answers"]["java-02"] = [True]
    body = {"data": java, "version": saved.json()["version"]}
    again = client.put("/api/v1/course-state/java", json=body, headers=auth_headers)
    assert again.status_code == 200
    got = client.get("/api/v1/course-state/java", headers=auth_headers).json()["data"]
    assert got["answers"] == {"java-01": [False, True], "java-02": [True]}
    assert client.get("/api/v1/course-state/sql", headers=auth_headers).json()["data"] == {
        "answers": {}
    }


def test_rejects_oversized_state(client, auth_headers):
    huge = {"answers": {"x": ["a" * MAX_PCAP_STATE_BYTES]}}
    response = client.put("/api/v1/course-state/js", json={"data": huge}, headers=auth_headers)
    assert response.status_code == 422


def test_export_and_delete_include_course_states(client, auth_headers):
    assert client.get("/api/v1/users/me/export", headers=auth_headers).json()["courses"] == {}
    client.put("/api/v1/course-state/js", json={"data": {"bestCombo": 3}}, headers=auth_headers)
    exported = client.get("/api/v1/users/me/export", headers=auth_headers).json()
    assert exported["courses"] == {"js": {"bestCombo": 3}}


def test_learning_progress_is_saved_and_exported(client, auth_headers):
    """El progreso por conceptos usa el mismo mecanismo, con el id «learn»."""
    learn = {
        "v": 1,
        "ex": {"buc-01": {"h": [False, True], "last": "2026-10-04T10:00:00.000Z", "n": 2}},
        "errors": {"bucles.range-fin": {"n": 1, "last": "2026-10-04T09:00:00.000Z", "streak": 1}},
    }
    saved = client.put("/api/v1/course-state/learn", json={"data": learn}, headers=auth_headers)
    assert saved.status_code == 200
    assert client.get("/api/v1/course-state/learn", headers=auth_headers).json()["data"] == learn
    exported = client.get("/api/v1/users/me/export", headers=auth_headers).json()
    assert exported["courses"]["learn"] == learn


def test_game_state_is_saved_per_user(client, auth_headers):
    """XP, racha y logros de la web: mismo mecanismo, con el id «game»."""
    game = {"days": ["2026-10-18", "2026-10-19"], "badges": ["hola-mundo"], "quiz": {"tipos": 3}}
    saved = client.put("/api/v1/course-state/game", json={"data": game}, headers=auth_headers)
    assert saved.status_code == 200
    assert client.get("/api/v1/course-state/game", headers=auth_headers).json()["data"] == game
    assert client.get("/api/v1/course-state/game").status_code == 401


def test_planner_is_saved_per_user_with_versions(client, auth_headers):
    """Planificador diario (F1.8): documento propio, con el mismo control de versiones."""
    planner = {
        "v": 1,
        "minutes": 30,
        "exams": [{"id": "e1", "module": "0485", "title": "Programación", "date": "2026-12-15"}],
        "days": {"2026-11-04": {"variables": {"status": "hecha", "at": "2026-11-04T10:00:00Z"}}},
    }
    first = client.put("/api/v1/course-state/planner", json={"data": planner}, headers=auth_headers)
    assert first.status_code == 200
    version = first.json()["version"]
    stale = client.put(
        "/api/v1/course-state/planner",
        json={"data": {}, "version": version - 1},
        headers=auth_headers,
    )
    assert stale.status_code == 409
    saved = client.get("/api/v1/course-state/planner", headers=auth_headers).json()
    assert saved["data"] == planner
    exported = client.get("/api/v1/users/me/export", headers=auth_headers).json()
    assert exported["courses"]["planner"] == planner


def test_career_document_is_saved_per_user_with_versions(client, auth_headers):
    """Itinerario profesional (DEC-012): documento propio, con versiones y límite de tamaño."""
    career = {
        "v": 1,
        "active": "applied-ai-engineer",
        "roadmaps": {
            "applied-ai-engineer": {
                "units": {"m1.poo": {"status": "hecha", "at": "2026-11-18T10:00:00.000Z"}},
                "evidence": [
                    {
                        "id": "ev-1",
                        "project": "python-learning-dashboard",
                        "criterion": "pld-fullstack",
                        "kind": "pr",
                        "url": "https://github.com/Marbi8891/python-learning-dashboard/pull/1",
                        "note": "",
                        "at": "2026-11-18T10:00:00.000Z",
                    }
                ],
            }
        },
    }
    first = client.put("/api/v1/course-state/career", json={"data": career}, headers=auth_headers)
    assert first.status_code == 200
    stale = client.put(
        "/api/v1/course-state/career",
        json={"data": {}, "version": first.json()["version"] - 1},
        headers=auth_headers,
    )
    assert stale.status_code == 409
    assert client.get("/api/v1/course-state/career", headers=auth_headers).json()["data"] == career
    exported = client.get("/api/v1/users/me/export", headers=auth_headers).json()
    assert exported["courses"]["career"] == career

    huge = {"roadmaps": {"x": {"note": "a" * MAX_PCAP_STATE_BYTES}}}
    too_big = client.put("/api/v1/course-state/career", json={"data": huge}, headers=auth_headers)
    assert too_big.status_code == 422


def test_cybersecurity_document_is_saved_per_user_with_versions(client, auth_headers):
    """Curso de ciberseguridad: antes solo vivía en el navegador y cerrar sesión lo borraba."""
    cyber = {
        "v": 2,
        "weeks": {"semana-01": {"done": True, "at": "2026-11-20T10:00:00.000Z"}},
        "quiz": {"semana-01": {"score": 3, "at": "2026-11-20T09:55:00.000Z"}},
    }
    path = "/api/v1/course-state/cybersecurity"
    first = client.put(path, json={"data": cyber}, headers=auth_headers)
    assert first.status_code == 200
    stale = client.put(
        path, json={"data": {}, "version": first.json()["version"] - 1}, headers=auth_headers
    )
    assert stale.status_code == 409
    assert client.get(path, headers=auth_headers).json()["data"] == cyber
    exported = client.get("/api/v1/users/me/export", headers=auth_headers).json()
    assert exported["courses"]["cybersecurity"] == cyber


def test_academy_document_is_saved_per_user_with_versions(client, auth_headers):
    """Academia de programación (DEC-022): un documento para todas sus rutas, sin tablas nuevas."""
    academy = {
        "v": 1,
        "roadmaps": {"active": ["full-stack"], "at": "2026-12-06T10:00:00.000Z"},
        "lessons": {
            "fs1-web": {"done": "2026-12-06T10:05:00.000Z", "at": "2026-12-06T10:05:00.000Z"}
        },
        "notes": {"fs1-web": {"text": "Frontend = navegador", "at": "2026-12-06T10:06:00.000Z"}},
        "quizzes": {"fs1-web": [{"score": 0.75, "at": "2026-12-06T10:07:00.000Z"}]},
    }
    path = "/api/v1/course-state/academy"
    first = client.put(path, json={"data": academy, "version": 0}, headers=auth_headers)
    assert first.status_code == 200 and first.json()["version"] == 1
    assert (
        client.put(path, json={"data": {}, "version": 0}, headers=auth_headers).status_code == 409
    )
    assert client.get(path, headers=auth_headers).json()["data"] == academy
    # Cada alumno ve solo su documento
    register(client, email="luis@example.com", name="Luis")
    other = {
        "Authorization": f"Bearer {login(client, email='luis@example.com').json()['access_token']}"
    }
    assert client.get(path, headers=other).json() == {"data": {}, "updated_at": None, "version": 0}
    assert client.get(path).status_code == 401
    exported = client.get("/api/v1/users/me/export", headers=auth_headers).json()
    assert exported["courses"]["academy"] == academy


def test_learning_paths_document_is_saved_with_versions_and_exported(client, auth_headers):
    """Rutas de aprendizaje (DEC-023): qué rutas sigue el alumno, sin tablas nuevas."""
    paths = {
        "v": 1,
        "paths": {"web-developer": {"active": True, "at": "2026-12-30T10:00:00.000Z"}},
    }
    path = "/api/v1/course-state/paths"
    first = client.put(path, json={"data": paths, "version": 0}, headers=auth_headers)
    assert first.status_code == 200 and first.json()["version"] == 1
    stale = client.put(path, json={"data": {}, "version": 0}, headers=auth_headers)
    assert stale.status_code == 409
    exported = client.get("/api/v1/users/me/export", headers=auth_headers).json()
    assert exported["courses"]["paths"] == paths
