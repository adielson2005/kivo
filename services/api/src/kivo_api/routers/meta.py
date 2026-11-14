"""O que o app precisa saber do servidor para os dois concordarem (versões)."""

from fastapi import APIRouter, Request
from pydantic import BaseModel

from .. import __version__
from ..legal import TERMS_VERSION

router = APIRouter(prefix="/meta", tags=["saúde"])


class MetaOut(BaseModel):
    api_version: str
    #: Versão dos Termos de Uso e da Política de Privacidade em vigor.
    terms_version: str
    speech_available: bool


@router.get("", response_model=MetaOut)
async def meta(request: Request) -> MetaOut:
    return MetaOut(
        api_version=__version__,
        terms_version=TERMS_VERSION,
        speech_available=request.app.state.speech.engine is not None,
    )
