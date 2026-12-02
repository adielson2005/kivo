"""
Saúde do serviço (para o orquestrador e monitoramento). Sem versão nem detalhes: só se está
de pé. /health e /health/db ficam fora do escudo (o provedor confere mesmo sob ataque);
/api/v1/health é o mesmo, pelo domínio do site.
"""

from fastapi import APIRouter, HTTPException, status
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

from ..deps import SessionDep

router = APIRouter(tags=["saúde"])
public = APIRouter(tags=["saúde"])


@router.get("/health")
@public.get("/health")
async def health() -> dict[str, str]:
    return {"status": "ok"}


@router.get("/health/db")
async def health_db(session: SessionDep) -> dict[str, str]:
    try:
        await session.execute(text("SELECT 1"))
    except SQLAlchemyError:
        raise HTTPException(
            status.HTTP_503_SERVICE_UNAVAILABLE, detail={"message": "Banco de dados indisponível."}
        ) from None
    return {"status": "ok"}
