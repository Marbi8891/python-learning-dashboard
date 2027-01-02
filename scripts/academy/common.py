"""Ayudas para escribir el contenido de la Academia de programación.

- `odin(slug, title)`: enlace a una lección de The Odin Project. Solo se enlaza: su currículo está
  bajo CC BY-NC-SA 4.0 y PLD no copia ni adapta su texto (docs/academy/ACADEMIA_PROGRAMACION.md §2).
- `mdn(path, title)`: enlace a MDN Web Docs (textos CC BY-SA 2.5).
- `q(...)`: pregunta de opción única escrita para PLD.
"""

ODIN_LICENSE = "CC BY-NC-SA 4.0"
MDN_LICENSE = "CC BY-SA 2.5 (textos); CC0 1.0 o MIT (ejemplos de código)"


def odin(slug: str, title: str) -> dict:
    return {
        "title": title,
        "provider": "The Odin Project",
        "url": f"https://www.theodinproject.com/lessons/{slug}",
        "kind": "leccion",
        "lang": "en",
        "license": ODIN_LICENSE,
    }


def mdn(path: str, title: str, lang: str = "es") -> dict:
    locale = "es" if lang == "es" else "en-US"
    return {
        "title": f"MDN: {title}",
        "provider": "MDN Web Docs (colaboradores de Mozilla)",
        "url": f"https://developer.mozilla.org/{locale}/docs/{path}",
        "kind": "documentacion",
        "lang": lang,
        "license": MDN_LICENSE,
    }


def q(question: str, options: list[str], answer: int, explanation: str) -> dict:
    return {"question": question, "options": options, "answer": answer, "explanation": explanation}
