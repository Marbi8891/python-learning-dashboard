"""Comprueba las cabeceras HTTP de seguridad que publicará Cloudflare Pages."""

from pathlib import Path

HEADERS_FILE = Path(__file__).resolve().parents[2] / "frontend" / "_headers"
REQUIRED_HEADERS = {
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
    "Cross-Origin-Resource-Policy": "same-site",
}
REQUIRED_CSP = {
    "default-src": {"'self'"},
    "script-src": {
        "'self'",
        "https://accounts.google.com/gsi/client",
        "'wasm-unsafe-eval'",
    },
    "style-src": {
        "'self'",
        "'unsafe-inline'",
        "https://accounts.google.com/gsi/style",
    },
    "img-src": {"'self'", "data:"},
    "font-src": {"'self'"},
    "connect-src": {
        "'self'",
        "https://pld-api.onrender.com",
        "https://accounts.google.com/gsi/",
    },
    "frame-src": {"https://accounts.google.com"},
    "worker-src": {"'self'"},
    "manifest-src": {"'self'"},
    "object-src": {"'none'"},
    "base-uri": {"'self'"},
    "form-action": {"'self'"},
    "frame-ancestors": {"'none'"},
    "upgrade-insecure-requests": set(),
}


def parse_headers(content: str) -> dict[str, str]:
    parsed: dict[str, str] = {}
    in_rule = False
    for raw in content.splitlines():
        line = raw.strip()
        if not line or line.startswith("#"):
            continue
        if line.startswith("/"):
            if line != "/*" or in_rule:
                raise ValueError("Se esperaba una única regla global /*")
            in_rule = True
            continue
        if not in_rule or ":" not in line:
            raise ValueError(f"Línea de cabecera no válida: {line}")
        name, value = line.split(":", 1)
        if name in parsed:
            raise ValueError(f"Cabecera duplicada: {name}")
        parsed[name] = value.strip()
    if not in_rule:
        raise ValueError("Falta la regla /*")
    return parsed


def parse_csp(policy: str) -> dict[str, set[str]]:
    directives: dict[str, set[str]] = {}
    for raw in policy.split(";"):
        parts = raw.split()
        if not parts:
            continue
        name, *values = parts
        if name in directives:
            raise ValueError(f"Directiva CSP duplicada: {name}")
        directives[name] = set(values)
    return directives


def main() -> None:
    headers = parse_headers(HEADERS_FILE.read_text(encoding="utf-8"))
    for name, value in REQUIRED_HEADERS.items():
        if headers.get(name) != value:
            raise SystemExit(f"{name}: valor ausente o incorrecto")

    policy = headers.get("Content-Security-Policy")
    if not policy:
        raise SystemExit("Falta Content-Security-Policy")
    try:
        directives = parse_csp(policy)
    except ValueError as error:
        raise SystemExit(str(error)) from error

    errors = []
    for directive, required_sources in REQUIRED_CSP.items():
        if directive not in directives:
            errors.append(f"falta {directive}")
            continue
        missing = required_sources - directives[directive]
        if missing:
            errors.append(f"{directive}: faltan {', '.join(sorted(missing))}")
    if any(
        source == "*" or source.startswith("http:")
        for values in directives.values()
        for source in values
    ):
        errors.append("la CSP contiene un comodín o un origen HTTP")
    if "'unsafe-eval'" in directives.get("script-src", set()):
        errors.append("script-src no debe permitir unsafe-eval")
    if errors:
        raise SystemExit("CSP incompleta o insegura: " + "; ".join(errors))

    print("Cloudflare Pages: cabeceras HTTP y directivas CSP correctas.")


if __name__ == "__main__":
    main()
