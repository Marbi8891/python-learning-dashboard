"""Servidor estático de la web para los tests end-to-end (puerto 5500)."""

import functools
import sys
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parents[1]
FRONTEND = ROOT / "frontend"
PYODIDE = ROOT / "node_modules" / "pyodide"
PYODIDE_PREFIX = "/pyodide/v314.0.7/"


class Handler(SimpleHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def translate_path(self, path):
        request_path = unquote(urlsplit(path).path)

        if request_path.startswith(PYODIDE_PREFIX):
            relative = request_path[len(PYODIDE_PREFIX):]
            candidate = (PYODIDE / relative).resolve()

            try:
                candidate.relative_to(PYODIDE.resolve())
            except ValueError:
                return str(PYODIDE / "__invalid_path__")

            return str(candidate)

        return super().translate_path(path)


if __name__ == "__main__":
    if not PYODIDE.is_dir():
        raise SystemExit(f"No se encuentra Pyodide: {PYODIDE}")

    port = int(sys.argv[1]) if len(sys.argv) > 1 else 5500
    handler = functools.partial(Handler, directory=str(FRONTEND))

    with ThreadingHTTPServer(("", port), handler) as server:
        print(f"Frontend: http://localhost:{port}")
        print(f"Pyodide: http://localhost:{port}{PYODIDE_PREFIX}")
        server.serve_forever()
