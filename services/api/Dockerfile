# API do Kivo Lab — imagem de produção.
# Construir (dentro de services/api):  docker build -t kivo-api .
# Rodar:  docker run -p 8000:8000 -e KIVO_ENV=prod -e KIVO_JWT_SECRET=... -e KIVO_DATABASE_URL=... kivo-api

FROM python:3.12-slim AS base
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1
WORKDIR /app

# Dependências primeiro (camada reaproveitada enquanto o pyproject não muda).
COPY pyproject.toml README.md ./
COPY src ./src
RUN pip install .

COPY alembic.ini ./
COPY migrations ./migrations
COPY docker-entrypoint.sh ./
RUN chmod +x docker-entrypoint.sh \
    && useradd --create-home --uid 10001 kivo
USER kivo

ENV KIVO_ENV=prod \
    PORT=8000
EXPOSE 8000

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
    CMD python -c "import os, urllib.request; urllib.request.urlopen(f'http://127.0.0.1:{os.environ.get(\"PORT\", \"8000\")}/health', timeout=4)"

ENTRYPOINT ["./docker-entrypoint.sh"]
