"""
Erros da API sem detalhes internos.

- Validação (422): cada problema diz só o campo (`loc`) e uma mensagem curta. Some o que o
  Pydantic manda por padrão — o valor enviado (`input`, que poderia ecoar uma senha), o tipo
  interno do erro, o contexto e o link da documentação dele.
- 404/405 e outros erros do próprio framework: `{"detail": {"code", "message"}}`, no mesmo
  formato dos erros da API (em português), em vez de "Not Found"/"Method Not Allowed".

O app e o painel continuam lendo como antes: `detail` em lista (validação, só `loc`) ou
`detail.message`.
"""

from typing import Any

from fastapi import FastAPI, Request
from fastapi.exception_handlers import http_exception_handler
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

INVALID = "Valor inválido."

FRAMEWORK: dict[int, tuple[str, str]] = {
    400: ("bad_request", "Pedido inválido."),
    401: ("unauthorized", "Faça login para continuar."),
    403: ("forbidden", "Sem permissão."),
    404: ("not_found", "Não encontrado."),
    405: ("method_not_allowed", "Método não permitido nesta rota."),
    406: ("not_acceptable", "Formato não aceito."),
    413: ("too_large", "Requisição grande demais."),
    415: ("unsupported_media_type", "Formato do corpo não aceito."),
}


def validation_items(errors: Any) -> list[dict[str, Any]]:
    return [{"loc": list(e.get("loc", ())), "msg": INVALID} for e in errors]


def install(app: FastAPI) -> None:
    @app.exception_handler(RequestValidationError)
    async def validation(_request: Request, error: RequestValidationError) -> JSONResponse:
        return JSONResponse(
            {
                "detail": validation_items(error.errors()),
                "code": "validation_error",
                "message": "Confira os campos.",
            },
            status_code=422,
        )

    @app.exception_handler(StarletteHTTPException)
    async def http_error(request: Request, error: StarletteHTTPException) -> JSONResponse | Any:
        # Os erros da própria API já vêm como objeto (`{"message": ...}`): seguem como estão.
        if isinstance(error.detail, str):
            code, message = FRAMEWORK.get(error.status_code, ("error", "Algo deu errado."))
            return JSONResponse(
                {"detail": {"code": code, "message": message}},
                status_code=error.status_code,
                headers=getattr(error, "headers", None),
            )
        return await http_exception_handler(request, error)
