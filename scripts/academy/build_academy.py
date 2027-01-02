"""Genera el catálogo de la Academia de programación: frontend/data/academia/programming.json.

El catálogo es estático (lo sirve GitHub Pages y funciona sin conexión). El progreso de cada alumno
va aparte, en su documento `academy` (frontend/js/academy/academy-data.js).

Validaciones (cualquiera falla → no se genera y --check falla):
- ids con formato de id, únicos y registrados en ids.lock.json, que solo crece;
- prerrequisitos de módulos y de competencias que existen y sin ciclos;
- rutas que solo citan módulos que existen, con id no reservado y al menos una activa;
- un módulo activo tiene objetivos, lecciones, evaluación y proyectos; uno planificado, nada;
- cada lección tiene título, minutos, objetivos, resumen, recursos, competencias y un quiz;
- cada recurso tiene título, proveedor, tipo, idioma, licencia y URL https sin credenciales;
- cada pregunta tiene enunciado, de 2 a 6 opciones distintas, respuesta válida y explicación;
- cada proyecto tiene enunciado, competencias, de 3 a 30 requisitos y criterios de rúbrica con
  id único, si pide demo publicada y una lección previa del módulo;
- cada competencia usada existe y se evalúa en algún quiz (abrir una lección no puede subirla).

Uso:  python scripts/academy/build_academy.py           (genera)
      python scripts/academy/build_academy.py --check   (CI: falla si no está al día o no es válido)
      … --check --base-lock <archivo>   (CI: además, contra ids.lock.json de la rama base;
                                         un archivo vacío = la rama base aún no tiene registro)
"""

from __future__ import annotations

import hashlib
import json
import re
import sys
from pathlib import Path
from urllib.parse import urlsplit

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
OUT = ROOT / "frontend" / "data" / "academia" / "programming.json"
LOCK = HERE / "ids.lock.json"

sys.path.insert(0, str(HERE))
import fullstack  # noqa: E402

ID = re.compile(r"^[a-z0-9][a-z0-9-]{0,60}$")
STATUSES = ("active", "planned")
# Nombres que ya usa #/academia/<algo> y no pueden ser una ruta (Excel profesional tiene su zona)
RESERVED = ("excel", "rutas", "progreso", "competencias")
KINDS = ("leccion", "documentacion", "tutorial", "curso", "libro", "video", "herramienta")
NOTICE = (
    "Ruta propia de Python Learning Dashboard inspirada en la metodología de aprendizaje de "
    "The Odin Project (aprender haciendo proyectos). No está afiliada ni respaldada por "
    "The Odin Project. Los textos, preguntas y proyectos son de PLD; las lecciones de "
    "The Odin Project solo se enlazan y se rigen por su licencia CC BY-NC-SA 4.0."
)


class Problems(list):
    def add(self, where: str, what: str) -> None:
        self.append(f"{where}: {what}")


def filled(value) -> bool:
    return isinstance(value, str) and bool(value.strip())


def texts(values, where: str, what: str, problems: Problems) -> None:
    if not isinstance(values, list) or not values or not all(filled(v) for v in values):
        problems.add(where, f"sin {what}")


def unique(ids: list, kind: str, problems: Problems) -> None:
    seen = set()
    for i in ids:
        if not isinstance(i, str) or not ID.fullmatch(i):
            problems.add(kind, f"id con formato inválido: {i!r}")
        elif i in seen:
            problems.add(kind, f"id repetido: {i}")
        seen.add(i)


def cycles(graph: dict[str, list[str]]) -> list[str]:
    state: dict[str, int] = {}
    found = []

    def visit(node: str, path: list[str]) -> None:
        state[node] = 1
        for nxt in graph.get(node, []):
            if state.get(nxt) == 1:
                found.append(" → ".join([*path, node, nxt]))
            elif nxt in graph and state.get(nxt) is None:
                visit(nxt, [*path, node])
        state[node] = 2

    for node in graph:
        if state.get(node) is None:
            visit(node, [])
    return found


def https_url(value) -> bool:
    if not filled(value):
        return False
    parts = urlsplit(value)
    try:
        parts.port  # noqa: B018  (lanza ValueError si el puerto no es válido)
    except ValueError:
        return False
    return (
        parts.scheme == "https"
        and "." in (parts.hostname or "")
        and not parts.username
        and not parts.password
    )


def check_resource(res: dict, where: str, problems: Problems) -> None:
    for key in ("title", "provider", "license", "lang"):
        if not filled(res.get(key)):
            problems.add(where, f"recurso sin {key}")
    if res.get("kind") not in KINDS:
        problems.add(where, f"tipo de recurso desconocido {res.get('kind')!r}")
    if not https_url(res.get("url")):
        problems.add(where, f"URL no válida (https, sin credenciales): {res.get('url')!r}")


def check_question(item: dict, where: str, problems: Problems) -> None:
    options = item.get("options")
    if not filled(item.get("question")) or not filled(item.get("explanation")):
        problems.add(where, "pregunta sin enunciado o sin explicación")
    if (
        not isinstance(options, list)
        or not 2 <= len(options) <= 6
        or not all(filled(o) for o in options)
    ):
        problems.add(where, "entre 2 y 6 opciones con texto")
        return
    if len(set(options)) != len(options):
        problems.add(where, "opciones repetidas")
    answer = item.get("answer")
    if not isinstance(answer, int) or isinstance(answer, bool) or not 0 <= answer < len(options):
        problems.add(where, f"respuesta fuera de rango: {answer!r}")


def shuffled(item: dict, key: str, n: int) -> dict:
    """Rota las opciones de forma estable (misma salida en cada ejecución) para que la respuesta
    correcta de la pregunta n caiga en la posición (desfase del quiz + n): así se reparte por
    igual en cada quiz, en vez de caer casi siempre en la misma, como pasa al escribirlas a mano."""
    options = item["options"]
    size = len(options)
    target = (int(hashlib.sha256(key.encode()).hexdigest(), 16) + n) % size
    shift = (item["answer"] - target) % size
    order = options[shift:] + options[:shift]
    return {**item, "options": order, "answer": target}


def shuffle_quizzes(modules: list[dict]) -> list[dict]:
    out = []
    for m in modules:
        m = dict(m)
        if m.get("lessons"):
            m["lessons"] = [
                {
                    **lesson,
                    "quiz": [shuffled(x, lesson["id"], n) for n, x in enumerate(lesson["quiz"])],
                }
                for lesson in m["lessons"]
            ]
        if m.get("test"):
            t = m["test"]
            m["test"] = {
                **t,
                "questions": [shuffled(x, t["id"], n) for n, x in enumerate(t["questions"])],
            }
        out.append(m)
    return out


def check_quiz(questions, where: str, problems: Problems) -> None:
    if not isinstance(questions, list) or len(questions) < 3:
        problems.add(where, "el quiz necesita al menos 3 preguntas")
        return
    for n, item in enumerate(questions, 1):
        check_question(item, f"{where} pregunta {n}", problems)


def check_items(items, where: str, what: str, keys: tuple[str, ...], problems: Problems) -> None:
    """Lista de requisitos o criterios: al menos 3, como mucho 30, ids únicos y textos llenos."""
    if not isinstance(items, list) or not 3 <= len(items) <= 30:
        problems.add(where, f"entre 3 y 30 {what}")
        return
    unique([i.get("id") for i in items], f"{where} {what}", problems)
    for i in items:
        if not all(filled(i.get(k)) for k in keys):
            problems.add(where, f"{what}: {i.get('id')!r} sin {' o '.join(keys)}")


def check_project(p: dict, lesson_ids: set[str], skills: dict, problems: Problems) -> None:
    pw = f"proyecto {p['id']}"
    if not filled(p.get("title")) or not filled(p.get("summary")):
        problems.add(pw, "sin título o sin enunciado")
    if p.get("after") not in lesson_ids:
        problems.add(pw, f"lección previa inexistente {p.get('after')!r}")
    if not isinstance(p.get("demo"), bool):
        problems.add(pw, "demo debe ser true o false (si se pide enlace a una demo publicada)")
    if not isinstance(p.get("skills"), list) or not p["skills"]:
        problems.add(pw, "sin competencias")
    for s in p.get("skills") or []:
        if s not in skills:
            problems.add(pw, f"competencia inexistente {s}")
    check_items(p.get("requirements"), pw, "requisitos", ("text",), problems)
    check_items(p.get("rubric"), pw, "criterios", ("title", "good"), problems)
    for res in p.get("resources", []):
        check_resource(res, pw, problems)


def build(source, problems: Problems) -> dict:
    modules = {m["id"]: m for m in source.MODULES}
    skills = {s["id"]: s for s in source.SKILLS}
    lessons = [lesson for m in source.MODULES for lesson in m.get("lessons", [])]

    unique([m["id"] for m in source.MODULES], "módulos", problems)
    unique([s["id"] for s in source.SKILLS], "competencias", problems)
    unique([r["id"] for r in source.ROADMAPS], "rutas", problems)
    unique(
        [lesson["id"] for lesson in lessons]
        + [m["test"]["id"] for m in source.MODULES if "test" in m]
        + [p["id"] for m in source.MODULES for p in m.get("projects", [])],
        "lecciones, evaluaciones y proyectos",
        problems,
    )

    for s in source.SKILLS:
        if not filled(s.get("title")):
            problems.add(f"competencia {s['id']}", "sin título")
        for r in s["requires"]:
            if r not in skills or r == s["id"]:
                problems.add(f"competencia {s['id']}", f"prerrequisito inválido {r}")
    for found in cycles({s["id"]: s["requires"] for s in source.SKILLS}):
        problems.add("competencias", f"ciclo de prerrequisitos {found}")
    for m in source.MODULES:
        for r in m["requires"]:
            if r not in modules or r == m["id"]:
                problems.add(f"módulo {m['id']}", f"prerrequisito inválido {r}")
    for found in cycles({m["id"]: m["requires"] for m in source.MODULES}):
        problems.add("módulos", f"ciclo de prerrequisitos {found}")

    evaluated: set[str] = set()
    for m in source.MODULES:
        where = f"módulo {m['id']}"
        if m.get("status") not in STATUSES:
            problems.add(where, f"estado desconocido {m.get('status')!r}")
        if not filled(m.get("title")) or not filled(m.get("summary")):
            problems.add(where, "sin título o sin resumen")
        if m.get("status") == "planned":
            if any(m.get(k) for k in ("lessons", "test", "projects")):
                problems.add(where, "un módulo planificado no publica contenido")
            continue
        texts(m.get("objectives"), where, "objetivos", problems)
        if not m.get("lessons"):
            problems.add(where, "sin lecciones")
        if not m.get("projects"):
            problems.add(where, "sin proyectos")
        lesson_ids = {lesson["id"] for lesson in m.get("lessons", [])}
        for lesson in m.get("lessons", []):
            lw = f"lección {lesson['id']}"
            if not filled(lesson.get("title")):
                problems.add(lw, "sin título")
            minutes = lesson.get("minutes")
            if not isinstance(minutes, int) or not 5 <= minutes <= 600:
                problems.add(lw, "minutos entre 5 y 600")
            texts(lesson.get("objectives"), lw, "objetivos", problems)
            texts(lesson.get("summary"), lw, "resumen", problems)
            if not lesson.get("resources"):
                problems.add(lw, "sin recursos")
            for res in lesson.get("resources", []):
                check_resource(res, lw, problems)
            if not lesson.get("skills"):
                problems.add(lw, "sin competencias")
            for s in lesson.get("skills", []):
                if s not in skills:
                    problems.add(lw, f"competencia inexistente {s}")
            check_quiz(lesson.get("quiz"), lw, problems)
            if lesson.get("quiz"):
                evaluated.update(lesson.get("skills", []))
        test = m.get("test")
        if not test:
            problems.add(where, "sin evaluación del módulo")
        else:
            tw = f"evaluación {test['id']}"
            if not filled(test.get("title")):
                problems.add(tw, "sin título")
            if not isinstance(test.get("pass"), (int, float)) or not 0 < test["pass"] <= 1:
                problems.add(tw, "umbral de aprobado entre 0 y 1")
            check_quiz(test.get("questions"), tw, problems)
            if not isinstance(test.get("skills"), list) or not test["skills"]:
                problems.add(tw, "sin competencias")
            for s in test.get("skills") or []:
                if s not in skills:
                    problems.add(tw, f"competencia inexistente {s}")
            evaluated.update(test.get("skills") or [])
        for p in m.get("projects", []):
            check_project(p, lesson_ids, skills, problems)

    for s in skills:
        if s not in evaluated:
            problems.add(f"competencia {s}", "no se evalúa en ningún quiz: leer no puede subirla")

    if not any(r["status"] == "active" for r in source.ROADMAPS):
        problems.add("rutas", "ninguna ruta activa")
    for r in source.ROADMAPS:
        rw = f"ruta {r['id']}"
        if r["id"] in RESERVED:
            problems.add(rw, "id reservado por otra página de #/academia")
        if (
            r.get("status") not in STATUSES
            or not filled(r.get("title"))
            or not filled(r.get("summary"))
        ):
            problems.add(rw, "sin estado, título o resumen")
        for mid in r["modules"]:
            if mid not in modules:
                problems.add(rw, f"módulo inexistente {mid}")
                continue
            for req in modules[mid]["requires"]:
                if req not in r["modules"]:
                    problems.add(rw, f"{mid} requiere {req}, que no está en la ruta")
        if r.get("status") == "active" and not any(
            modules.get(mid, {}).get("status") == "active" for mid in r["modules"]
        ):
            problems.add(rw, "una ruta activa necesita algún módulo activo")

    return {
        "version": 1,
        "notice": NOTICE,
        "roadmaps": source.ROADMAPS,
        "modules": shuffle_quizzes(source.MODULES) if not problems else source.MODULES,
        "skills": source.SKILLS,
    }


def ids_of(catalog: dict) -> dict[str, list[str]]:
    mods = catalog["modules"]
    return {
        "roadmaps": [r["id"] for r in catalog["roadmaps"]],
        "modules": [m["id"] for m in mods],
        "skills": [s["id"] for s in catalog["skills"]],
        "lessons": [lesson["id"] for m in mods for lesson in m.get("lessons", [])],
        "tests": [m["test"]["id"] for m in mods if "test" in m],
        "projects": [p["id"] for m in mods for p in m.get("projects", [])],
    }


def check_lock(
    current: dict[str, list[str]], lock: dict[str, list[str]], problems: Problems
) -> None:
    """Un id publicado no desaparece: el progreso guardado de los alumnos lo usa."""
    for kind, ids in lock.items():
        for i in ids:
            if i not in current.get(kind, []):
                problems.add(
                    "ids.lock.json", f"{kind}: el id {i} ya se publicó y no puede desaparecer"
                )


def merged_lock(current: dict[str, list[str]], lock: dict[str, list[str]]) -> dict[str, list[str]]:
    out = {kind: list(ids) for kind, ids in lock.items()}
    for kind, ids in current.items():
        out.setdefault(kind, [])
        out[kind] += [i for i in ids if i not in out[kind]]
    return out


def rel(path: Path) -> str:
    return str(path.relative_to(ROOT)) if path.is_relative_to(ROOT) else str(path)


def render(catalog: dict) -> str:
    return json.dumps(catalog, ensure_ascii=False, indent=1) + "\n"


def main(argv: list[str]) -> int:
    check = "--check" in argv
    problems = Problems()
    catalog = build(fullstack, problems)
    lock = json.loads(LOCK.read_text("utf-8")) if LOCK.exists() else {}
    current = ids_of(catalog)
    check_lock(current, lock, problems)
    # En CI, también contra el registro de la rama base: un PR no puede quitar un id del registro
    # y del catálogo a la vez (el progreso guardado de los alumnos lo sigue usando)
    if "--base-lock" in argv:
        text = Path(argv[argv.index("--base-lock") + 1]).read_text("utf-8").strip()
        check_lock(current, json.loads(text) if text else {}, problems)
    if problems:
        print("Catálogo de la academia NO válido:", *problems, sep="\n- ")
        return 1
    text = render(catalog)
    new_lock = render(merged_lock(current, lock))
    if check:
        stale = []
        if not OUT.exists() or OUT.read_text("utf-8") != text:
            stale.append(rel(OUT))
        if not LOCK.exists() or LOCK.read_text("utf-8") != new_lock:
            stale.append(rel(LOCK))
        if stale:
            print("Sin regenerar:", ", ".join(stale), "→ python scripts/academy/build_academy.py")
            return 1
        print("Catálogo de la academia al día y válido.")
        return 0
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(text, "utf-8")
    LOCK.write_text(new_lock, "utf-8")
    print(f"Generado {rel(OUT)} ({len(text) // 1024} KB) y {rel(LOCK)}")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
