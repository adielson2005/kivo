#!/bin/sh
# Antes de abrir a porta: banco atualizado (migrações) e catálogo importado.
# As duas etapas podem rodar a cada deploy: não repetem nem apagam nada.
set -e

alembic upgrade head
python -m kivo_api.seed

# Atrás do proxy do provedor (HTTPS termina lá): usamos o IP real de quem chama
# (o limite de tentativas de senha depende dele). FORWARDED_ALLOW_IPS limita em quem confiar.
exec uvicorn kivo_api.main:create_app --factory \
  --host 0.0.0.0 \
  --port "${PORT:-8000}" \
  --proxy-headers \
  --forwarded-allow-ips "${FORWARDED_ALLOW_IPS:-*}" \
  --workers "${WEB_CONCURRENCY:-1}"
