"""
Entrar com Google: confere o token de identidade (ID token, um JWT) que o app recebe do Google.

O app (botão do Google na web; Credential Manager no Android) manda só o ID token. Aqui ele é
conferido por inteiro antes de valer qualquer coisa:

- assinatura RS256 com as chaves públicas do Google (baixadas e guardadas em cache);
- emissor `accounts.google.com`;
- audiência: o ID do cliente OAuth "Web" do Kivo Lab (KIVO_GOOGLE_CLIENT_IDS) — no Android o
  token também sai para esse cliente, então um só ID cobre os dois;
- validade (`exp`) e e-mail verificado pelo Google.

Nada além do identificador da conta (`sub`), do e-mail e do nome sai do token.
"""

from collections.abc import Callable, Sequence
from dataclasses import dataclass
from typing import Any

import jwt

GOOGLE_CERTS_URL = "https://www.googleapis.com/oauth2/v3/certs"
GOOGLE_ISSUERS = ("accounts.google.com", "https://accounts.google.com")


class GoogleTokenError(Exception):
    """O token não é um ID token válido do Google para este app."""


@dataclass(frozen=True)
class GoogleIdentity:
    sub: str
    email: str
    name: str | None


#: Assinatura do verificador (trocável nos testes): token -> identidade conferida.
GoogleVerifier = Callable[[str], GoogleIdentity]


def make_google_verifier(client_ids: Sequence[str]) -> GoogleVerifier | None:
    """Sem ID de cliente configurado, entrar com Google fica desligado (None)."""
    audience = [c for c in client_ids if c]
    if not audience:
        return None
    keys = jwt.PyJWKClient(GOOGLE_CERTS_URL, cache_keys=True, lifespan=6 * 3600, timeout=10)

    def verify(token: str) -> GoogleIdentity:
        try:
            signing_key = keys.get_signing_key_from_jwt(token)
            claims: dict[str, Any] = jwt.decode(
                token,
                signing_key.key,
                algorithms=["RS256"],
                audience=audience,
                options={"require": ["exp", "iat", "iss", "sub", "aud"]},
                leeway=30,
            )
        except (jwt.PyJWTError, ValueError) as error:
            raise GoogleTokenError(str(error)) from error
        return identity_from_claims(claims)

    return verify


def identity_from_claims(claims: dict[str, Any]) -> GoogleIdentity:
    """Confere o que a assinatura não cobre: emissor e e-mail verificado."""
    if claims.get("iss") not in GOOGLE_ISSUERS:
        raise GoogleTokenError("emissor inesperado")
    email = claims.get("email")
    if not isinstance(email, str) or not email:
        raise GoogleTokenError("token sem e-mail")
    if claims.get("email_verified") not in (True, "true"):
        raise GoogleTokenError("e-mail não verificado pelo Google")
    sub = claims.get("sub")
    if not isinstance(sub, str) or not sub or len(sub) > 64:
        raise GoogleTokenError("identificador inválido")
    name = claims.get("given_name") or claims.get("name")
    return GoogleIdentity(sub=sub, email=email, name=name if isinstance(name, str) else None)
