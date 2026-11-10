"""
Validação dos formulários de conta — porte de apps/mobile/src/domain/auth.ts,
com as mesmas mensagens. O app valida antes de enviar; o servidor valida de novo
(nunca confia só no cliente).
"""

import re

EMAIL = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]{2,}$")
LETTER = re.compile(r"[a-zA-ZÀ-ÿ]")
DIGIT = re.compile(r"\d")

# Senhas que aparecem em todo vazamento: recusadas mesmo tendo 8+ caracteres.
COMMON_PASSWORDS = frozenset(
    {
        "12345678",
        "123456789",
        "1234567890",
        "87654321",
        "password",
        "password1",
        "senha123",
        "senha1234",
        "qwerty123",
        "abc12345",
        "abcd1234",
        "iloveyou",
        "11111111",
        "00000000",
        "kivolab123",
    }
)

FieldErrors = dict[str, str]


def normalize_email(email: str) -> str:
    return email.strip().lower()


def email_error(email: str) -> str | None:
    e = email.strip()
    if not e:
        return "Digite seu e-mail."
    if "@" not in e:
        return "Falta o @ no e-mail."
    if re.search(r"\s", e):
        return "O e-mail não pode ter espaços."
    if not EMAIL.match(e):
        return "Confira o final do e-mail (ex.: nome@gmail.com)."
    return None


def name_error(name: str) -> str | None:
    n = name.strip()
    if not n:
        return "Como podemos te chamar?"
    if len(n) > 24:
        return "Use até 24 caracteres."
    return None


def new_password_error(password: str) -> str | None:
    if not password:
        return "Crie uma senha."
    if len(password) < 8:
        return "Use pelo menos 8 caracteres."
    if password.lower() in COMMON_PASSWORDS:
        return "Essa senha é muito comum. Escolha outra."
    if not LETTER.search(password) or not DIGIT.search(password):
        return "Misture letras e números."
    # Argon2 aceita senhas longas, mas limitamos para evitar abuso de CPU/memória.
    if len(password) > 128:
        return "Use até 128 caracteres."
    return None


def validate_signup(name: str, email: str, password: str) -> FieldErrors:
    errors: FieldErrors = {}
    if msg := name_error(name):
        errors["name"] = msg
    if msg := email_error(email):
        errors["email"] = msg
    if msg := new_password_error(password):
        errors["password"] = msg
    return errors
