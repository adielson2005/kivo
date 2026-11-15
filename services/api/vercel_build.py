"""
Build da API na Vercel (roda depois de instalar as dependências, antes de publicar):
aplica as migrações e importa o catálogo do app no banco — o mesmo que o
docker-entrypoint.sh faz a cada deploy. As duas etapas podem rodar sempre: não repetem
nem apagam nada.

Sem KIVO_DATABASE_URL (ou com KIVO_MIGRATE_ON_BUILD=0), não mexe no banco.
"""

import os
import subprocess
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent


def main() -> int:
    if not os.environ.get("KIVO_DATABASE_URL"):
        print("KIVO_DATABASE_URL não definido: migrações e catálogo ficam para depois.")
        return 0
    if os.environ.get("KIVO_MIGRATE_ON_BUILD", "1") == "0":
        print("KIVO_MIGRATE_ON_BUILD=0: o banco não foi mexido neste build.")
        return 0
    env = {**os.environ, "PYTHONPATH": str(HERE / "src")}
    for step in (["-m", "alembic", "upgrade", "head"], ["-m", "kivo_api.seed"]):
        print("-> python", " ".join(step), flush=True)
        subprocess.run([sys.executable, *step], cwd=HERE, env=env, check=True)  # noqa: S603
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
