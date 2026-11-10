"""Conteúdo publicado (aulas, fases, termos, profissões, desafios) — aberto, como o app vai consumir."""

from fastapi import APIRouter

from .. import catalog
from ..deps import SessionDep
from ..schemas import ContentKind, PublicContentOut

router = APIRouter(prefix="/content", tags=["conteúdo"])


@router.get("", response_model=list[PublicContentOut])
async def published_content(session: SessionDep, kind: ContentKind | None = None) -> list[PublicContentOut]:
    """Só o que passou pela revisão. Rascunhos e itens arquivados nunca aparecem aqui."""
    items = await catalog.public_items(session, kind)
    return [
        PublicContentOut.model_validate(
            {
                "kind": i.kind,
                "ref": i.ref,
                "title": i.published_title or i.title,
                "data": i.published_data or {},
                "published_at": i.published_at,
            }
        )
        for i in items
    ]
