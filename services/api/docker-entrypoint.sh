#!/bin/sh
# Antes de abrir a porta: banco atualizado (migrações) e catálogo importado.
# As duas etapas podem rodar a cada deploy: não repetem nem apagam nada.
set -e

alembic upgrade head
python -m kivo_api.seed

# O IP real de quem chama (limites de tentativas) é lido pela própria API, contando os
# proxies de confiança da direita para a esquerda (KIVO_TRUSTED_PROXY_HOPS). O uvicorn NÃO
# confia no X-Forwarded-For: com "*", ele usaria o primeiro IP, que quem chama inventa.
#
# Contra DoS no próprio servidor: conexões abertas demais recebem 503 na hora
# (--limit-concurrency), conexão parada fecha logo (--timeout-keep-alive) e cabeçalhos
# enormes são recusados (--h11-max-incomplete-event-size). O resto fica na API (shield.py).
exec uvicorn kivo_api.main:create_app --factory \
  --host 0.0.0.0 \
  --port "${PORT:-8000}" \
  --no-proxy-headers \
  --no-server-header \
  --workers "${WEB_CONCURRENCY:-1}" \
  --limit-concurrency "${KIVO_MAX_CONNECTIONS:-200}" \
  --timeout-keep-alive 5 \
  --h11-max-incomplete-event-size 16384
