"""
Build da API na Vercel (roda depois de instalar as dependências, antes de publicar):
aplica as migrações e importa o catálogo do app no banco — o mesmo que o
docker-entrypoint.sh faz a cada deploy. As duas etapas podem rodar sempre: não repetem
nem apagam nada.

Antes, confere a configuração: na Vercel, sem banco PostgreSQL ou sem segredo forte o
build para, com a lista do que falta — melhor do que publicar um site em que entrar e criar
conta dão erro 500. Com KIVO_MIGRATE_ON_BUILD=0, não mexe no banco.

Prévias (VERCEL_ENV=preview: cada push num branch ou PR) não conferem nem mexem no banco:
as variáveis costumam existir só em Produção, e uma prévia nunca deve aplicar no banco de
verdade as migrações de um branch ainda não aprovado. Para migrar numa prévia (com um banco
só de testes), defina KIVO_MIGRATE_ON_BUILD=1 no ambiente Preview.
"""

import os
import subprocess
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent


#: O que a API precisa num servidor (ver docs/deploy.md, "Vercel").
REQUIRED = {
    "KIVO_DATABASE_URL": "endereço do PostgreSQL (o externo, com ?sslmode=require no fim)",
    "KIVO_JWT_SECRET": "segredo dos tokens, 32+ caracteres",
}


def check_config() -> list[str]:
    """O que falta ou está errado na configuração da API (vazio: tudo certo)."""
    missing = [f"{name}: {why}" for name, why in REQUIRED.items() if not os.environ.get(name, "").strip()]
    if missing:
        return missing
    sys.path.insert(0, str(HERE / "src"))
    from pydantic import ValidationError

    from kivo_api.config import Settings

    try:
        Settings()
    except ValidationError as error:
        # Só o motivo: nunca o valor recebido (segredo, senha do banco).
        return [
            e["msg"].removeprefix("Value error, ")
            for e in error.errors(include_url=False, include_input=False)
        ]
    return []


def main() -> int:
    if os.environ.get("VERCEL_ENV") == "preview" and os.environ.get("KIVO_MIGRATE_ON_BUILD") != "1":
        print("Prévia: configuração e banco não conferidos (só a Produção migra o banco).")
        return 0
    if os.environ.get("VERCEL"):
        problems = check_config()
        if problems:
            print("A API não pode ser publicada: falta configurar o projeto na Vercel", file=sys.stderr)
            print("(Settings -> Environment Variables; ver docs/deploy.md):", file=sys.stderr)
            for problem in problems:
                print(f"  - {problem}", file=sys.stderr)
            return 1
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
