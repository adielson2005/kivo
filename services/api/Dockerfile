# API do Kivo Lab — imagem de produção.
# Construir (dentro de services/api):  docker build -t kivo-api .
# Rodar:  docker run -p 8000:8000 -e KIVO_ENV=prod -e KIVO_JWT_SECRET=... -e KIVO_DATABASE_URL=... kivo-api

FROM python:3.12-slim AS base
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1
WORKDIR /app

# Voz do app em português (Kokoro, licença Apache 2.0): o modelo vem na imagem, conferido
# pelo SHA-256. Para uma imagem sem voz (menor), construa com --build-arg KIVO_TTS=0; o app
# então usa a voz do aparelho.
ARG KIVO_TTS=1
ARG TTS_BASE=https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0
ARG TTS_MODEL_SHA256=c1610a859f3bdea01107e73e50100685af38fff88f5cd8e5c56df109ec880204
ARG TTS_VOICES_SHA256=bca610b8308e8d99f32e6fe4197e7ec01679264efed0cac9140fe9c29f1fbf7d
RUN mkdir -p /opt/voice \
    && if [ "$KIVO_TTS" = "1" ]; then \
      python -c "import sys, urllib.request as u; [u.urlretrieve(f'{sys.argv[1]}/{n}', f'/opt/voice/{n}') for n in ('kokoro-v1.0.fp16.onnx', 'voices-v1.0.bin')]" "$TTS_BASE" \
      && echo "$TTS_MODEL_SHA256  /opt/voice/kokoro-v1.0.fp16.onnx" | sha256sum -c - \
      && echo "$TTS_VOICES_SHA256  /opt/voice/voices-v1.0.bin" | sha256sum -c - ; \
    fi

# Dependências primeiro (camada reaproveitada enquanto o pyproject não muda).
COPY pyproject.toml README.md ./
COPY src ./src
RUN if [ "$KIVO_TTS" = "1" ]; then pip install ".[tts]"; else pip install .; fi

COPY alembic.ini ./
COPY migrations ./migrations
COPY docker-entrypoint.sh ./
RUN chmod +x docker-entrypoint.sh \
    && useradd --create-home --uid 10001 kivo
USER kivo

# Sem o modelo (KIVO_TTS=0) a pasta fica vazia: a API sobe com a voz desligada.
# A imagem roda atrás do proxy do provedor (Render, Railway, Fly…): 1 proxy de confiança.
ENV KIVO_ENV=prod \
    PORT=8000 \
    KIVO_TTS_MODEL_DIR=/opt/voice \
    KIVO_TRUSTED_PROXY_HOPS=1
EXPOSE 8000

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
    CMD python -c "import os, urllib.request; urllib.request.urlopen(f'http://127.0.0.1:{os.environ.get(\"PORT\", \"8000\")}/health', timeout=4)"

ENTRYPOINT ["./docker-entrypoint.sh"]
