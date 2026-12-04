"""
Tarefas de administração pela linha de comando (para quem tem acesso ao servidor).

    python -m kivo_api.manage set-role ana@exemplo.com admin

O primeiro administrador nasce assim: crie a conta pelo app (ou pela API) e dê o perfil
aqui. Depois, os perfis se mudam pelo painel. Tudo entra no registro de auditoria.

O dono (acesso exclusivo) normalmente nasce do KIVO_OWNER_EMAIL (ver docs/deploy.md), mas
também dá para defini-lo aqui: `set-role seu@email owner`.
"""

import argparse
import asyncio
import sys

from sqlalchemy import select

from .catalog import audit
from .config import get_settings
from .db import make_engine, make_sessionmaker
from .models import ROLES, User
from .validation import normalize_email


async def set_role(email: str, role: str) -> str:
    engine = make_engine(get_settings().database_url)
    try:
        async with make_sessionmaker(engine)() as session:
            user = await session.scalar(select(User).where(User.email == normalize_email(email)))
            if user is None:
                return f"Nenhuma conta com o e-mail {email}."
            previous = user.role
            user.role = role
            audit(
                session, None, "user.role", "user", user.email, {"from": previous, "to": role, "via": "cli"}
            )
            await session.commit()
            return f"{user.email}: {previous} → {role}"
    finally:
        await engine.dispose()


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(prog="python -m kivo_api.manage")
    commands = parser.add_subparsers(dest="command", required=True)
    set_role_cmd = commands.add_parser("set-role", help="muda o perfil de uma conta")
    set_role_cmd.add_argument("email")
    set_role_cmd.add_argument("role", choices=ROLES)
    args = parser.parse_args(argv)
    print(asyncio.run(set_role(args.email, args.role)))
    return 0


if __name__ == "__main__":
    sys.exit(main())
