"""
Tarefas de administração pela linha de comando (para quem tem acesso ao servidor).

    python -m kivo_api.manage set-role ana@exemplo.com admin
    python -m kivo_api.manage pentest-accounts [--remove]   # contas de teste (pentest.py)

O primeiro administrador nasce assim: crie a conta pelo app (ou pela API) e dê o perfil
aqui. Depois, os perfis se mudam pelo painel. Tudo entra no registro de auditoria.
"""

import argparse
import asyncio
import os
import sys

from sqlalchemy import select

from . import pentest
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


async def pentest_accounts(domain: str, panel_role: str, remove: bool, password: str | None = None) -> str:
    settings = get_settings()
    engine = make_engine(settings.database_url)
    try:
        async with make_sessionmaker(engine)() as session:
            if remove:
                count = await pentest.remove(session, domain)
                return f"{count} conta(s) de teste apagada(s)."
            created = await pentest.create(session, settings, domain, panel_role, password)
    finally:
        await engine.dispose()
    if password is None:
        lines = ["Contas de teste criadas (guarde as senhas: não aparecem de novo).", ""]
    else:
        lines = ["Contas de teste criadas. Senha de todas: a que você pôs no segredo.", ""]
    for c in created:
        lines.append(f"[{c.key}] {c.email}")
        if password is None:
            lines.append(f"    senha: {c.password}")
        lines.append(f"    perfil: {c.role} · idade: {c.age_group} · ID público: {c.public_id}")
    lines += ["", "Ao terminar o teste: python -m kivo_api.manage pentest-accounts --remove"]
    return "\n".join(lines)


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(prog="python -m kivo_api.manage")
    commands = parser.add_subparsers(dest="command", required=True)
    set_role_cmd = commands.add_parser("set-role", help="muda o perfil de uma conta")
    set_role_cmd.add_argument("email")
    set_role_cmd.add_argument("role", choices=ROLES)
    pentest_cmd = commands.add_parser("pentest-accounts", help="cria (ou apaga) contas para um pentest")
    pentest_cmd.add_argument("--domain", default="kivolab.app.br", help="domínio dos e-mails de teste")
    pentest_cmd.add_argument(
        "--painel-role",
        default="moderator",
        choices=[r for r in ROLES if r not in ("student", "guardian")],
        help="perfil da conta do painel (padrão: moderator, que só lê conteúdo)",
    )
    pentest_cmd.add_argument("--remove", action="store_true", help="apaga todas as contas de teste")
    pentest_cmd.add_argument(
        "--password-env",
        metavar="VAR",
        help="usa a senha desta variável de ambiente em todas as contas (não é impressa)",
    )
    args = parser.parse_args(argv)
    if args.command == "pentest-accounts":
        password = None
        if args.password_env and not args.remove:
            password = os.environ.get(args.password_env, "")
            if len(password) < pentest.MIN_PASSWORD:
                print(f"{args.password_env} vazia ou com menos de {pentest.MIN_PASSWORD} caracteres.")
                return 1
        print(asyncio.run(pentest_accounts(args.domain, args.painel_role, args.remove, password)))
        return 0
    print(asyncio.run(set_role(args.email, args.role)))
    return 0


if __name__ == "__main__":
    sys.exit(main())
