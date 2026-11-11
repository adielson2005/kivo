"""Conteúdo publicado (aulas, fases, termos, profissões, desafios) — aberto: é o que o app consome."""

from typing import Annotated

from fastapi import APIRouter, Query

from .. import catalog
from ..deps import SessionDep
from ..models import ContentItem
from ..schemas import AppCatalogOut, ContentKind, ContentRefOut, PublicContentOut

router = APIRouter(prefix="/content", tags=["conteúdo"])


def _public(item: ContentItem) -> PublicContentOut:
    return PublicContentOut.model_validate(
        {
            "kind": item.kind,
            "ref": item.ref,
            "title": item.published_title or item.title,
            "data": item.published_data or {},
            "published_at": item.published_at,
        }
    )


@router.get("", response_model=list[PublicContentOut])
async def published_content(session: SessionDep, kind: ContentKind | None = None) -> list[PublicContentOut]:
    """Só o que passou pela revisão. Rascunhos e itens arquivados nunca aparecem aqui."""
    return [_public(item) for item in await catalog.public_items(session, kind)]


@router.get("/catalog", response_model=AppCatalogOut)
async def app_catalog(
    session: SessionDep,
    have: Annotated[str | None, Query(max_length=64, description="Versão que o app já tem.")] = None,
) -> AppCatalogOut:
    """
    O catálogo inteiro para o app: o que está no ar e o que saiu do ar.

    O app manda em `have` a versão que já tem. Se nada mudou, a resposta vem com
    `changed: false` e as listas vazias — abrir o app não baixa o catálogo de novo à toa.
    """
    version = await catalog.catalog_version(session)
    if have == version:
        return AppCatalogOut(version=version, changed=False, items=[], withdrawn=[])
    return AppCatalogOut(
        version=version,
        changed=True,
        items=[_public(item) for item in await catalog.public_items(session, None)],
        withdrawn=[ContentRefOut(kind=kind, ref=ref) for kind, ref in await catalog.withdrawn_refs(session)],
    )
