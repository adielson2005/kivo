"""
Catálogo de conteúdo com revisão antes de publicar.

Fluxo: rascunho → em revisão → publicado (ou devolvido ao rascunho com um comentário).
- A versão publicada continua no ar enquanto um rascunho novo está em revisão.
- Quem aprova precisa ser outra pessoa, não quem fez a última edição (revisão de verdade).
- Cada edição sobe a `version`: quem salva com uma versão antiga recebe 409 em vez de
  apagar o trabalho de outra pessoa, e quem aprova diz qual versão leu (não publica sem
  querer um texto que mudou enquanto revisava).
- Toda alteração entra no registro de auditoria.
"""

import uuid
from collections.abc import Iterable
from datetime import datetime
from typing import Any

from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from .db import utcnow
from .models import AuditEntry, ContentItem, User
from .permissions import Perm, can
from .rules import LIGHTNING_GAME_ID, MAX_GAME_LEVEL_BASE_XP, MAX_LIGHTNING_QUESTIONS
from .schemas import ContentAction, ContentOut, ContentSummaryOut

#: Jogos do app (apps/mobile/src/content/games.ts) com fases jogáveis.
GAME_IDS = ("algorithm", "bug-hunt", "complete-code", "memory", LIGHTNING_GAME_ID)


class CatalogError(Exception):
    def __init__(self, status: int, message: str, errors: dict[str, str] | None = None) -> None:
        super().__init__(message)
        self.status = status
        self.message = message
        self.errors = errors or {}


# ── Validação dos dados de cada tipo ────────────────────────────────


def _text(data: dict[str, Any], key: str) -> bool:
    value = data.get(key)
    return isinstance(value, str) and bool(value.strip())


def _list(data: dict[str, Any], key: str) -> list[Any]:
    value = data.get(key)
    return value if isinstance(value, list) else []


def validate_data(kind: str, ref: str, data: dict[str, Any]) -> dict[str, str]:
    """O mínimo para o app conseguir mostrar o item. Mensagens prontas para o painel."""
    errors: dict[str, str] = {}
    match kind:
        case "lesson" | "assessment":
            if not _text(data, "title"):
                errors["data.title"] = "A aula precisa de um título."
            if not _list(data, "steps"):
                errors["data.steps"] = "A aula precisa de pelo menos uma etapa."
            ratio = data.get("passRatio")
            if kind == "assessment" and not (isinstance(ratio, int | float) and 0 < ratio <= 1):
                errors["data.passRatio"] = "A prova precisa de nota de corte entre 0 e 1."
        case "game_level":
            game, _, level = ref.partition(":")
            if game not in GAME_IDS or not level:
                errors["ref"] = f"Fase precisa ser 'jogo:fase', com o jogo entre: {', '.join(GAME_IDS)}."
            xp = data.get("xp")
            if not isinstance(xp, int) or isinstance(xp, bool) or not 1 <= xp <= MAX_GAME_LEVEL_BASE_XP:
                errors["data.xp"] = f"O XP da fase precisa ser um número de 1 a {MAX_GAME_LEVEL_BASE_XP}."
            if not _text(data, "title"):
                errors["data.title"] = "A fase precisa de um título."
            if (
                game == LIGHTNING_GAME_ID
                and not 1 <= len(_list(data, "questions")) <= MAX_LIGHTNING_QUESTIONS
            ):
                errors["data.questions"] = f"A rodada precisa de 1 a {MAX_LIGHTNING_QUESTIONS} perguntas."
        case "term":
            if not _text(data, "name"):
                errors["data.name"] = "O termo precisa de um nome."
            if not _text(data, "simple"):
                errors["data.simple"] = "Explique o termo de um jeito simples."
        case "profession":
            if not _text(data, "name"):
                errors["data.name"] = "A profissão precisa de um nome."
            if not _text(data, "area"):
                errors["data.area"] = "Escolha a área da profissão."
        case "quick_challenge":
            if not _text(data, "question"):
                errors["data.question"] = "O desafio precisa de uma pergunta."
            options = _list(data, "options")
            ids = {o.get("id") for o in options if isinstance(o, dict)}
            if len(ids) < 2:
                errors["data.options"] = "O desafio precisa de pelo menos duas alternativas."
            elif data.get("correct") not in ids:
                errors["data.correct"] = "A resposta certa precisa ser uma das alternativas."
            if not _text(data, "conceptId"):
                errors["data.conceptId"] = "Diga qual conceito o desafio revisa (conceptId)."
    return errors


# ── Auditoria ───────────────────────────────────────────────────────


def audit(
    session: AsyncSession,
    actor: User | None,
    action: str,
    target_type: str,
    target_id: str,
    details: dict[str, Any] | None = None,
) -> None:
    session.add(
        AuditEntry(
            actor_id=actor.id if actor else None,
            actor_email=actor.email if actor else None,
            action=action,
            target_type=target_type,
            target_id=target_id,
            details=details or {},
        )
    )


# ── Leitura ─────────────────────────────────────────────────────────


def actions_for(user: User, item: ContentItem) -> list[ContentAction]:
    actions: list[ContentAction] = []
    if item.status != "archived" and can(user.role, Perm.CONTENT_EDIT):
        actions.append("edit")
        if item.status == "draft":
            actions.append("submit")
    if item.status == "review" and can(user.role, Perm.CONTENT_REVIEW):
        if item.updated_by != user.id:
            actions.append("approve")
        actions.append("reject")
    if can(user.role, Perm.CONTENT_ARCHIVE):
        actions.append("restore" if item.status == "archived" else "archive")
    return actions


async def emails_of(session: AsyncSession, ids: Iterable[uuid.UUID | None]) -> dict[uuid.UUID, str]:
    wanted = {i for i in ids if i is not None}
    if not wanted:
        return {}
    rows = await session.execute(select(User.id, User.email).where(User.id.in_(wanted)))
    return {user_id: email for user_id, email in rows}


def summary(item: ContentItem, emails: dict[uuid.UUID, str]) -> ContentSummaryOut:
    return ContentSummaryOut.model_validate(
        {
            "id": item.id,
            "kind": item.kind,
            "ref": item.ref,
            "title": item.title,
            "status": item.status,
            "version": item.version,
            "updated_at": item.updated_at,
            "updated_by_email": emails.get(item.updated_by) if item.updated_by else None,
            "published_at": item.published_at,
            "review_note": item.review_note,
        }
    )


async def detail(session: AsyncSession, item: ContentItem, user: User) -> ContentOut:
    emails = await emails_of(session, [item.updated_by])
    return ContentOut.model_validate(
        summary(item, emails).model_dump()
        | {
            "draft_data": item.draft_data,
            "published_data": item.published_data,
            "published_title": item.published_title,
            "actions": actions_for(user, item),
        }
    )


async def list_items(
    session: AsyncSession,
    *,
    kind: str | None,
    status: str | None,
    q: str | None,
    limit: int,
    offset: int,
) -> tuple[list[ContentItem], int]:
    query = select(ContentItem)
    if kind:
        query = query.where(ContentItem.kind == kind)
    if status:
        query = query.where(ContentItem.status == status)
    if q:
        like = f"%{q.strip().lower()}%"
        query = query.where(or_(func.lower(ContentItem.title).like(like), ContentItem.ref.like(like)))
    total = await session.scalar(select(func.count()).select_from(query.subquery()))
    rows = await session.scalars(
        # (tipo, id) é único: desempata sempre do mesmo jeito, senão a paginação repete itens.
        query.order_by(ContentItem.updated_at.desc(), ContentItem.kind, ContentItem.ref)
        .limit(limit)
        .offset(offset)
    )
    return list(rows), int(total or 0)


async def get_item(session: AsyncSession, item_id: uuid.UUID) -> ContentItem:
    item = await session.get(ContentItem, item_id)
    if item is None:
        raise CatalogError(404, "Conteúdo não encontrado.")
    return item


async def published(session: AsyncSession, kinds: tuple[str, ...], ref: str) -> dict[str, Any] | None:
    """Dados publicados (e não arquivados) de um item — o que vale para dar XP."""
    data: dict[str, Any] | None = await session.scalar(
        select(ContentItem.published_data).where(
            ContentItem.kind.in_(kinds),
            ContentItem.ref == ref,
            ContentItem.status != "archived",
            ContentItem.published_at.is_not(None),
        )
    )
    return data


async def public_items(session: AsyncSession, kind: str | None) -> list[ContentItem]:
    query = select(ContentItem).where(ContentItem.status != "archived", ContentItem.published_at.is_not(None))
    if kind:
        query = query.where(ContentItem.kind == kind)
    return list(await session.scalars(query.order_by(ContentItem.kind, ContentItem.ref)))


async def published_count(session: AsyncSession) -> int:
    """Quantos itens estão no ar (o que a API entrega ao app e o que dá XP)."""
    total = await session.scalar(
        select(func.count())
        .select_from(ContentItem)
        .where(ContentItem.status != "archived", ContentItem.published_at.is_not(None))
    )
    return int(total or 0)


async def counts_by_status(session: AsyncSession) -> dict[str, int]:
    rows = await session.execute(select(ContentItem.status, func.count()).group_by(ContentItem.status))
    counts = {status: 0 for status in ("draft", "review", "published", "archived")}
    for status, count in rows:
        counts[status] = int(count)
    return counts


# ── Escrita (cada uma registra na auditoria e salva) ────────────────


def _check(kind: str, ref: str, data: dict[str, Any]) -> None:
    errors = validate_data(kind, ref, data)
    if errors:
        raise CatalogError(422, "Confira os campos.", errors)


def _touch(item: ContentItem, actor: User, now: datetime) -> None:
    item.version += 1
    item.updated_at = now
    item.updated_by = actor.id


async def create_item(
    session: AsyncSession, actor: User, kind: str, ref: str, title: str, data: dict[str, Any]
) -> ContentItem:
    _check(kind, ref, data)
    exists = await session.scalar(
        select(ContentItem.id).where(ContentItem.kind == kind, ContentItem.ref == ref)
    )
    if exists is not None:
        raise CatalogError(
            409, "Já existe um item com esse id.", {"ref": "Escolha outro id: este já existe."}
        )
    now = utcnow()
    item = ContentItem(
        kind=kind,
        ref=ref,
        title=title.strip(),
        status="draft",
        draft_data=data,
        created_at=now,
        updated_at=now,
        updated_by=actor.id,
    )
    session.add(item)
    await session.flush()
    audit(session, actor, "content.create", "content", f"{kind}:{ref}", {"title": item.title})
    await session.commit()
    return item


async def update_item(
    session: AsyncSession, actor: User, item: ContentItem, title: str, data: dict[str, Any], version: int
) -> ContentItem:
    if item.status == "archived":
        raise CatalogError(409, "Este item está arquivado. Restaure antes de editar.")
    if version != item.version:
        raise CatalogError(
            409, "Alguém salvou este item depois que você abriu. Recarregue para ver a versão nova."
        )
    _check(item.kind, item.ref, data)
    previous = item.status
    item.title = title.strip()
    item.draft_data = data
    item.status = "draft"
    _touch(item, actor, utcnow())
    audit(session, actor, "content.update", "content", f"{item.kind}:{item.ref}", {"from": previous})
    await session.commit()
    return item


async def submit(session: AsyncSession, actor: User, item: ContentItem) -> ContentItem:
    if item.status != "draft":
        raise CatalogError(409, "Só um rascunho pode ir para revisão.")
    item.status = "review"
    item.review_note = None
    audit(session, actor, "content.submit", "content", f"{item.kind}:{item.ref}")
    await session.commit()
    return item


async def approve(session: AsyncSession, actor: User, item: ContentItem, version: int) -> ContentItem:
    if item.status != "review":
        raise CatalogError(409, "Só um item em revisão pode ser aprovado.")
    if item.updated_by == actor.id:
        raise CatalogError(403, "A revisão precisa ser feita por outra pessoa, não por quem editou.")
    if version != item.version:
        # Aprovar vale para o texto que a pessoa leu, não para o que entrou depois.
        raise CatalogError(
            409, "Este item mudou depois que você abriu. Recarregue e revise a versão nova antes de aprovar."
        )
    now = utcnow()
    item.status = "published"
    item.published_data = item.draft_data
    item.published_title = item.title
    item.published_at = now
    item.published_by = actor.id
    item.review_note = None
    audit(session, actor, "content.approve", "content", f"{item.kind}:{item.ref}", {"version": item.version})
    await session.commit()
    return item


async def reject(session: AsyncSession, actor: User, item: ContentItem, note: str) -> ContentItem:
    if item.status != "review":
        raise CatalogError(409, "Só um item em revisão pode ser devolvido.")
    item.status = "draft"
    item.review_note = note.strip()
    audit(session, actor, "content.reject", "content", f"{item.kind}:{item.ref}", {"note": item.review_note})
    await session.commit()
    return item


async def archive(session: AsyncSession, actor: User, item: ContentItem) -> ContentItem:
    if item.status == "archived":
        raise CatalogError(409, "Este item já está arquivado.")
    # Sai do ar. Para voltar, restaura como rascunho e passa pela revisão de novo.
    item.status = "archived"
    item.published_at = None
    audit(session, actor, "content.archive", "content", f"{item.kind}:{item.ref}")
    await session.commit()
    return item


async def restore(session: AsyncSession, actor: User, item: ContentItem) -> ContentItem:
    if item.status != "archived":
        raise CatalogError(409, "Só um item arquivado pode ser restaurado.")
    item.status = "draft"
    _touch(item, actor, utcnow())
    audit(session, actor, "content.restore", "content", f"{item.kind}:{item.ref}")
    await session.commit()
    return item
