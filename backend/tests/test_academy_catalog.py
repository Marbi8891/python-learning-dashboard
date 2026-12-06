"""Catálogo de la Academia de programación (frontend/data/academia/programming.json, DEC-022).

Lo genera y valida scripts/academy/build_academy.py. Estas pruebas comprueban que el JSON publicado
está al día, que cumple las reglas de licencias (nada de The Odin Project copiado, solo enlaces)
y que el validador detecta los errores típicos al ampliar la ruta.
"""

import copy
import importlib.util
import json
import sys
from types import SimpleNamespace

from app.config import FRONTEND_DIR

SCRIPTS = FRONTEND_DIR.parent / "scripts" / "academy"
sys.path.insert(0, str(SCRIPTS))
spec = importlib.util.spec_from_file_location("build_academy", SCRIPTS / "build_academy.py")
builder = importlib.util.module_from_spec(spec)
spec.loader.exec_module(builder)

CATALOG = json.loads((FRONTEND_DIR / "data" / "academia" / "programming.json").read_text("utf-8"))


def source():
    """Copia editable de la fuente real."""
    real = builder.fullstack
    return SimpleNamespace(
        MODULES=copy.deepcopy(real.MODULES),
        SKILLS=copy.deepcopy(real.SKILLS),
        ROADMAPS=copy.deepcopy(real.ROADMAPS),
    )


def problems_of(data) -> list[str]:
    problems = builder.Problems()
    builder.build(data, problems)
    return problems


def first_lesson(data):
    return data.MODULES[0]["lessons"][0]


def test_published_catalog_is_up_to_date_and_valid():
    problems = builder.Problems()
    assert builder.render(builder.build(builder.fullstack, problems)) == builder.render(CATALOG)
    assert problems == []
    assert builder.main(["--check"]) == 0


def test_catalog_has_one_active_route_with_the_foundations_module():
    active_routes = [r["id"] for r in CATALOG["roadmaps"] if r["status"] == "active"]
    assert active_routes == ["full-stack"]
    route = next(r for r in CATALOG["roadmaps"] if r["id"] == "full-stack")
    assert len(route["modules"]) == 8
    active = [m for m in CATALOG["modules"] if m["status"] == "active"]
    assert [m["id"] for m in active] == ["fs-fundamentos"]
    assert len(active[0]["lessons"]) == 11 and len(active[0]["projects"]) == 5


def test_every_odin_link_is_only_a_link_with_its_license():
    """Licencias: TOP solo aparece como enlace a sus lecciones, con su licencia y en inglés."""
    odin = [
        res
        for m in CATALOG["modules"]
        for lesson in m.get("lessons", [])
        for res in lesson["resources"]
        if "theodinproject.com" in res["url"]
    ]
    assert odin, "la ruta enlaza las lecciones originales"
    for res in odin:
        assert res["url"].startswith("https://www.theodinproject.com/lessons/")
        assert res["license"] == "CC BY-NC-SA 4.0" and res["provider"] == "The Odin Project"
    assert "No está afiliada" in CATALOG["notice"]
    # Ningún id de PLD usa la marca
    ids = json.dumps(builder.ids_of(CATALOG))
    assert "odin" not in ids.lower()


def test_answers_are_spread_over_positions_in_every_quiz():
    """Ningún quiz ni evaluación se aprueba marcando siempre la misma posición."""
    quizzes = []
    for m in CATALOG["modules"]:
        quizzes += [(lesson["id"], lesson["quiz"]) for lesson in m.get("lessons", [])]
        if "test" in m:
            quizzes.append((m["test"]["id"], m["test"]["questions"]))
    assert len(quizzes) == 12
    for quiz_id, questions in quizzes:
        answers = [q["answer"] for q in questions]
        most = max(answers.count(n) for n in set(answers))
        assert most / len(answers) < 0.7, quiz_id


def test_shuffle_keeps_the_right_answer_and_spreads_positions():
    item = {"question": "?", "options": ["a", "b", "c", "d"], "answer": 2, "explanation": "."}
    moved = [builder.shuffled(item, "quiz", n) for n in range(4)]
    for m in moved:
        assert m["options"][m["answer"]] == "c"
        assert sorted(m["options"]) == ["a", "b", "c", "d"]
    assert sorted(m["answer"] for m in moved) == [0, 1, 2, 3]


def test_validator_detects_broken_references_and_cycles():
    data = source()
    data.MODULES[1]["requires"] = ["fs-profesional"]
    data.MODULES[7]["requires"] = ["fs-html-css"]
    data.SKILLS[0]["requires"] = ["no-existe"]
    data.ROADMAPS[1]["modules"].append("fs-fantasma")
    problems = " | ".join(problems_of(data))
    assert "ciclo de prerrequisitos" in problems
    assert "prerrequisito inválido no-existe" in problems
    assert "módulo inexistente fs-fantasma" in problems


def test_validator_rejects_unsafe_resources_and_bad_questions():
    data = source()
    lesson = first_lesson(data)
    lesson["resources"][0]["url"] = "javascript:alert(1)"
    lesson["resources"][1]["url"] = "https://user:pass@example.com/x"
    lesson["resources"][2]["license"] = ""
    lesson["resources"][3]["kind"] = "otro"
    data.MODULES[0]["lessons"][1]["resources"][0]["url"] = "https://example.com:99999/x"
    lesson["quiz"][0]["answer"] = 9
    lesson["quiz"][1]["options"] = ["igual", "igual"]
    lesson["quiz"][2]["answer"] = True
    problems = " | ".join(problems_of(data))
    assert problems.count("URL no válida") == 3
    assert "recurso sin license" in problems
    assert "tipo de recurso desconocido" in problems
    assert "respuesta fuera de rango: 9" in problems
    assert "opciones repetidas" in problems
    assert "respuesta fuera de rango: True" in problems


def test_validator_requires_complete_lessons_and_modules():
    data = source()
    lesson = first_lesson(data)
    lesson["objectives"] = []
    lesson["summary"] = [" "]
    lesson["minutes"] = 0
    lesson["quiz"] = lesson["quiz"][:2]
    lesson["skills"] = ["inventada"]
    data.MODULES[0]["projects"][0]["after"] = "no-existe"
    data.MODULES[1]["lessons"] = [lesson]
    del data.MODULES[0]["test"]["skills"]
    problems = " | ".join(problems_of(data))
    assert "sin objetivos" in problems and "sin resumen" in problems
    assert "minutos entre 5 y 600" in problems
    assert "al menos 3 preguntas" in problems
    assert "competencia inexistente inventada" in problems
    assert "lección previa inexistente" in problems
    assert "un módulo planificado no publica contenido" in problems
    assert "evaluación fs1-test: sin competencias" in problems


def test_skills_must_be_evaluated_somewhere():
    """Abrir una lección o marcarla no sube una competencia: cada una necesita un quiz."""
    data = source()
    data.SKILLS.append({"id": "sin-quiz", "title": "Sin quiz", "requires": []})
    assert any("no se evalúa en ningún quiz" in p for p in problems_of(data))


def test_route_rules():
    data = source()
    for route in data.ROADMAPS:
        route["status"] = "planned"
    assert "rutas: ninguna ruta activa" in problems_of(data)
    data = source()
    data.ROADMAPS[1]["status"] = "active"
    data.ROADMAPS[1]["modules"] = ["fs-react"]
    data.ROADMAPS[2]["id"] = "excel"
    data.ROADMAPS[3]["modules"] = ["fs-react"]  # React requiere JavaScript, que no está en esa ruta
    problems = problems_of(data)
    missing = "ruta python-developer: fs-react requiere fs-javascript, que no está en la ruta"
    assert missing in problems
    assert any("necesita algún módulo activo" in p for p in problems)
    assert "ruta excel: id reservado por otra página de #/academia" in problems


def test_lock_keeps_published_ids(tmp_path, monkeypatch):
    lock = {"lessons": ["fs1-web", "leccion-retirada"]}
    problems = builder.Problems()
    builder.check_lock(builder.ids_of(CATALOG), lock, problems)
    assert problems == [
        "ids.lock.json: lessons: el id leccion-retirada ya se publicó y no puede desaparecer"
    ]
    merged = builder.merged_lock({"lessons": ["fs1-web", "nueva"]}, {"lessons": ["fs1-web"]})
    assert merged == {"lessons": ["fs1-web", "nueva"]}

    # --check falla si el JSON no está al día y genera sin él
    monkeypatch.setattr(builder, "OUT", tmp_path / "programming.json")
    monkeypatch.setattr(builder, "LOCK", tmp_path / "ids.lock.json")
    assert builder.main(["--check"]) == 1
    assert builder.main([]) == 0 and builder.main(["--check"]) == 0
    # Contra el registro de la rama base: quitar un id del registro del PR no basta para quitarlo
    base = tmp_path / "base.json"
    base.write_text(json.dumps({"lessons": ["fs1-web", "fs1-retirada"]}))
    assert builder.main(["--check", "--base-lock", str(base)]) == 1
    base.write_text("")  # la rama base aún no tiene registro (primera publicación)
    assert builder.main(["--check", "--base-lock", str(base)]) == 0
    # Un catálogo no válido no se genera
    monkeypatch.setattr(builder.fullstack, "ROADMAPS", [])
    assert builder.main([]) == 1


def test_projects_have_statement_requirements_rubric_and_reference():
    for project in CATALOG["modules"][0]["projects"]:
        assert project["summary"] and project["skills"]
        assert 3 <= len(project["requirements"]) <= 30
        assert 3 <= len(project["rubric"]) <= 30
        assert all(c["good"] for c in project["rubric"])
        # Del proyecto equivalente de The Odin Project solo hay un enlace con su licencia
        assert [r["provider"] for r in project["resources"]] == ["The Odin Project"]
        assert project["resources"][0]["license"] == "CC BY-NC-SA 4.0"


def test_validator_requires_complete_projects():
    data = source()
    project = data.MODULES[0]["projects"][0]
    project["summary"] = " "
    project["demo"] = "sí"
    project["skills"] = ["no-existe"]
    project["requirements"] = project["requirements"][:2]
    project["rubric"].append(dict(project["rubric"][0]))
    project["rubric"][1] = {**project["rubric"][1], "good": ""}
    project["resources"] = [{**project["resources"][0], "url": "http://x.example"}]
    found = "\n".join(problems_of(data))
    assert "sin título o sin enunciado" in found
    assert "demo debe ser true o false" in found
    assert "competencia inexistente no-existe" in found
    assert "entre 3 y 30 requisitos" in found
    assert "id repetido" in found
    assert "sin title o good" in found
    assert "URL no válida" in found
    del project["skills"]
    assert "sin competencias" in "\n".join(problems_of(data))
