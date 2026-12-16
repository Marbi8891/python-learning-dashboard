"""Comprueba que Cloudflare Pages publique las cabeceras HTTP de seguridad esperadas."""

from pathlib import Path

HEADERS_FILE = Path(__file__).resolve().parents[2] / "frontend" / "_headers"
REQUIRED = {
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
    "Cross-Origin-Resource-Policy": "same-site",
}
REQUIRED_CSP = {
    "default-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    "upgrade-insecure-requests",
}
REQUIRED_CONNECT_ORIGIN = "https://pld-api.onrender.com"
FORBIDDEN = ("http://", "'unsafe-eval'", "*")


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


def main() -> None:
    headers = parse_headers(HEADERS_FILE.read_text(encoding="utf-8"))
    for name, value in REQUIRED.items():
        if headers.get(name) != value:
            raise SystemExit(f"{name}: valor ausente o incorrecto")

    csp = headers.get("Content-Security-Policy", "")
    directives = set(csp.split("; "))
    missing = REQUIRED_CSP - directives
    connect = next((item for item in directives if item.startswith("connect-src ")), "")
    if missing or REQUIRED_CONNECT_ORIGIN not in connect:
        details = sorted(missing)
        if REQUIRED_CONNECT_ORIGIN not in connect:
            details.append(REQUIRED_CONNECT_ORIGIN)
        raise SystemExit(f"CSP incompleta: {', '.join(details)}")
    if any(item in csp for item in FORBIDDEN):
        raise SystemExit("La CSP contiene un origen HTTP, comodín o unsafe-eval")

    print("Cloudflare Pages: cabeceras de seguridad y CSP correctas.")


if __name__ == "__main__":
    main()
