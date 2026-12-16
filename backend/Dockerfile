# Imagen del backend. Se construye desde la RAÍZ del repositorio,
# porque necesita el contenido compartido de frontend/data:
#   docker build -f backend/Dockerfile -t pld-api .
#   docker run -p 8000:8000 --env-file backend/.env pld-api
FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1

WORKDIR /app/backend

COPY backend/requirements.txt .
RUN pip install -r requirements.txt

COPY backend/ .
COPY frontend/data/lessons.json /app/frontend/data/lessons.json
COPY frontend/data/learning.json /app/frontend/data/learning.json
COPY frontend/data/pcap.json /app/frontend/data/pcap.json

# Usuario sin privilegios y sin permiso de escritura sobre el código (la base de datos es externa)
RUN useradd --create-home --uid 1000 app
USER app

EXPOSE 8000

# No confiar en X-Forwarded-For por defecto. En Render, render.yaml activa
# TRUST_CF_CONNECTING_IP y la API valida CF-Connecting-IP; otros proxies deben configurarse.
ENV TRUSTED_PROXY_HOPS=0

# Migra, sincroniza lecciones (idempotente) y arranca.
CMD ["sh", "-c", "alembic upgrade head && python -m app.seed && uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000}"]
