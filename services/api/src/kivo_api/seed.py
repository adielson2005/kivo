"""
Importa o conteúdo atual do app (catalog.json, exportado de apps/mobile/src/content) como
conteúdo publicado no catálogo do servidor:

    python -m kivo_api.seed

Usa KIVO_DATABASE_URL (rode `alembic upgrade head` antes). Não mexe em itens que já existem
(mesmo tipo e id): o que foi editado no painel continua como está. Pode rodar quantas vezes
quiser.
"""

import asyncio
import json
from pathlib import Path
from typing import Any

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from .catalog import audit, validate_data
from .config import get_settings
from .db import make_engine, make_sessionmaker, utcnow
from .models import ContentItem

CATALOG_FILE = Path(__file__).with_name("catalog.json")


def load_catalog(path: Path = CATALOG_FILE) -> list[dict[str, Any]]:
    items: list[dict[str, Any]] = json.loads(path.read_text(encoding="utf-8"))
    return items


async def import_catalog(session: AsyncSession, items: list[dict[str, Any]]) -> int:
    """Adiciona como publicado o que ainda não existe. Devolve quantos itens entraram."""
    rows = await session.execute(select(ContentItem.kind, ContentItem.ref))
    existing: set[tuple[str, str]] = {(kind, ref) for kind, ref in rows}
    now = utcnow()
    added = 0
    for entry in items:
        kind, ref, data = entry["kind"], entry["ref"], entry["data"]
        if (kind, ref) in existing:
            continue
        errors = validate_data(kind, ref, data)
        if errors:
            raise ValueError(f"{kind}:{ref} inválido: {errors}")
        title = str(entry["title"])[:200]
        session.add(
            ContentItem(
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
        )
        existing.add((kind, ref))
        added += 1
    if added:
        audit(session, None, "content.import", "catalog", "catalog.json", {"added": added})
    await session.commit()
    return added


async def main() -> None:
    engine = make_engine(get_settings().database_url)
    try:
        async with make_sessionmaker(engine)() as session:
            added = await import_catalog(session, load_catalog())
    finally:
        await engine.dispose()
    print(f"Catálogo: {added} itens novos publicados.")


if __name__ == "__main__":
    asyncio.run(main())
