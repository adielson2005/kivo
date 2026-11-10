"""Validação dos formulários: mesmas regras e mensagens do app (apps/mobile/src/domain/auth.ts)."""

import re
from pathlib import Path

import pytest

from kivo_api import validation as v

AUTH_TS = Path(__file__).resolve().parents[3] / "apps" / "mobile" / "src" / "domain" / "auth.ts"


def test_normalize_email() -> None:
    assert v.normalize_email("  Ana@Exemplo.COM ") == "ana@exemplo.com"


@pytest.mark.parametrize(
    ("email", "message"),
    [
        ("", "Digite seu e-mail."),
        ("ana", "Falta o @ no e-mail."),
        ("ana @exemplo.com", "O e-mail não pode ter espaços."),
        ("ana@exemplo.c", "Confira o final do e-mail (ex.: nome@gmail.com)."),
        (" ana@exemplo.com ", None),
    ],
)
def test_email_error(email: str, message: str | None) -> None:
    assert v.email_error(email) == message


@pytest.mark.parametrize(
    ("name", "message"),
    [("  ", "Como podemos te chamar?"), ("x" * 25, "Use até 24 caracteres."), ("Ana", None)],
)
def test_name_error(name: str, message: str | None) -> None:
    assert v.name_error(name) == message


@pytest.mark.parametrize(
    ("password", "message"),
    [
        ("", "Crie uma senha."),
        ("abc1", "Use pelo menos 8 caracteres."),
        ("Senha123", "Essa senha é muito comum. Escolha outra."),
        ("abcdefgh", "Misture letras e números."),
        ("12345679", "Misture letras e números."),
        ("a1" * 65, "Use até 128 caracteres."),
        ("segredo123", None),
        ("pão de queijo 7", None),
    ],
)
def test_new_password_error(password: str, message: str | None) -> None:
    assert v.new_password_error(password) == message


def test_rules_match_the_app_code() -> None:
    if not AUTH_TS.exists():
        pytest.skip("código do app não está neste checkout")
    source = AUTH_TS.read_text(encoding="utf-8")

    common = re.search(r"const COMMON = new Set\(\[(.*?)\]\)", source, re.DOTALL)
    assert common
    assert set(re.findall(r"'([^']+)'", common.group(1))) == v.COMMON_PASSWORDS

    shared = [
        v.email_error(""),
        v.email_error("ana"),
        v.email_error("ana @x.com"),
        v.email_error("ana@x.c"),
        v.name_error(""),
        v.name_error("x" * 25),
        v.new_password_error(""),
        v.new_password_error("abc1"),
        v.new_password_error("senha123"),
        v.new_password_error("abcdefgh"),
    ]
    for message in shared:
        assert message
        assert f"'{message}'" in source, message
