"""
Sessão do site (app web) num cookie HttpOnly.

No celular, o token de renovação fica no Keychain/Keystore. No navegador, guardá-lo no
localStorage deixaria qualquer script injetado (XSS) roubar a sessão de vez. Por isso, quando o
app web chama com `X-Kivo-Client: web`, a API:

- entrega o token de renovação só num cookie `HttpOnly; Secure; SameSite=Strict`, restrito a
  /api/v1/auth (nenhum script lê, e ele não viaja nas outras rotas), e devolve o campo vazio
  no JSON;
- lê esse cookie em /auth/refresh e /auth/logout — mas só com o mesmo cabeçalho. Um site de
  fora não consegue mandar cabeçalho próprio sem passar pelo CORS (que só aceita as origens do
  app), e o SameSite=Strict já impede o cookie de ir em pedidos vindos de outro site (CSRF).

O token de acesso (15 min) continua só na memória do app, nunca guardado.
"""

from fastapi import Request, Response

from .config import Settings
from .schemas import TokenPair

CLIENT_HEADER = "x-kivo-client"
PATH = "/api/v1/auth"


def cookie_name(settings: Settings) -> str:
    # `__Secure-`: o navegador só aceita o cookie vindo de HTTPS e com Secure.
    return "__Secure-kivo_refresh" if settings.deployed else "kivo_refresh"


def is_web(request: Request) -> bool:
    return request.headers.get(CLIENT_HEADER, "").strip().lower() == "web"


def hand_over(request: Request, response: Response, pair: TokenPair, settings: Settings) -> TokenPair:
    """Para o app web, o token de renovação vai no cookie e sai do corpo da resposta."""
    if not is_web(request):
        return pair
    response.set_cookie(
        cookie_name(settings),
        pair.refresh_token,
        max_age=settings.refresh_token_days * 86_400,
        path=PATH,
        secure=settings.deployed,
        httponly=True,
        samesite="strict",
    )
    return pair.model_copy(update={"refresh_token": ""})


def refresh_token_of(request: Request, from_body: str | None, settings: Settings) -> str | None:
    """O token mandado no corpo (celular, ou um site antigo migrando) ou, no site, o do cookie."""
    if from_body:
        return from_body
    if is_web(request):
        return request.cookies.get(cookie_name(settings)) or None
    return None


def forget(response: Response, settings: Settings) -> None:
    response.delete_cookie(
        cookie_name(settings), path=PATH, secure=settings.deployed, httponly=True, samesite="strict"
    )


def forget_header(settings: Settings) -> dict[str, str]:
    """O Set-Cookie que apaga o cookie, para mandar junto de um erro (HTTPException)."""
    scratch = Response()
    forget(scratch, settings)
    return {"set-cookie": scratch.headers["set-cookie"]}
