"""
Importa o conteúdo do app (catalog.json, exportado de apps/mobile/src/content) para o
catálogo do servidor, como publicado:

    python -m kivo_api.seed

Usa KIVO_DATABASE_URL (rode `alembic upgrade head` antes). Pode rodar quantas vezes quiser:

- item que ainda não existe entra como publicado;
- item que veio do app e **nunca foi editado no painel** acompanha o app (se o texto mudou
  no app, muda aqui também);
- item que alguém editou, arquivou ou restaurou no painel fica como está — o painel manda.
"""

import asyncio
import json
from pathlib import Path
from typing import Any

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from .catalog import audit, display_title, validate_data
from .config import get_settings
from .db import make_engine, make_sessionmaker, utcnow
from .models import ContentItem

CATALOG_FILE = Path(__file__).with_name("catalog.json")


def load_catalog(path: Path = CATALOG_FILE) -> list[dict[str, Any]]:
    items: list[dict[str, Any]] = json.loads(path.read_text(encoding="utf-8"))
    return items


def _untouched(item: ContentItem) -> bool:
    """Publicado pela importação e nunca mexido por ninguém no painel."""
    return item.status == "published" and item.updated_by is None and item.version == 1


async def import_catalog(session: AsyncSession, items: list[dict[str, Any]]) -> tuple[int, int]:
    """Devolve (itens novos, itens atualizados)."""
    existing = {(item.kind, item.ref): item for item in await session.scalars(select(ContentItem))}
    now = utcnow()
    added = updated = 0
    for entry in items:
        kind, ref, data = entry["kind"], entry["ref"], entry["data"]
        errors = validate_data(kind, ref, data)
        if errors:
            raise ValueError(f"{kind}:{ref} inválido: {errors}")
        title = display_title(kind, data)
        current = existing.get((kind, ref))
        if current is None:
            current = ContentItem(
                kind=kind,
                ref=ref,
                title=title,
                status="published",
                draft_data=data,
                published_data=data,
                published_title=title,
                created_at=now,
                updated_at=now,
                published_at=now,
            )
            session.add(current)
            existing[(kind, ref)] = current
            added += 1
        elif _untouched(current) and (current.published_data != data or current.published_title != title):
            current.title = current.published_title = title
            current.draft_data = current.published_data = data
            current.updated_at = current.published_at = now
            updated += 1
    if added or updated:
        audit(
            session, None, "content.import", "catalog", "catalog.json", {"added": added, "updated": updated}
        )
    await session.commit()
    return added, updated


async def main() -> None:
    engine = make_engine(get_settings().database_url)
    try:
        async with make_sessionmaker(engine)() as session:
            added, updated = await import_catalog(session, load_catalog())
    finally:
        await engine.dispose()
    print(f"Catálogo: {added} itens novos publicados, {updated} atualizados.")


if __name__ == "__main__":
    asyncio.run(main())
