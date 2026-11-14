#!/bin/sh
# Antes de abrir a porta: banco atualizado (migrações) e catálogo importado.
# As duas etapas podem rodar a cada deploy: não repetem nem apagam nada.
set -e

alembic upgrade head
python -m kivo_api.seed

# O IP real de quem chama (limites de tentativas) é lido pela própria API, contando os
# proxies de confiança da direita para a esquerda (KIVO_TRUSTED_PROXY_HOPS). O uvicorn NÃO
# confia no X-Forwarded-For: com "*", ele usaria o primeiro IP, que quem chama inventa.
exec uvicorn kivo_api.main:create_app --factory \
  --host 0.0.0.0 \
  --port "${PORT:-8000}" \
  --no-proxy-headers \
  --workers "${WEB_CONCURRENCY:-1}"
