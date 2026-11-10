"""
Progresso: registra eventos de aprendizagem e calcula o XP no servidor.

- Idempotente: o app gera o id de cada evento; reenviar o mesmo id não conta duas vezes
  (ex.: o celular perdeu a resposta e mandou de novo).
- Sem "farm" de XP: aula refeita vale menos; fase de jogo só soma o que melhorou sobre o
  melhor resultado; desafio rápido, termo e profissão só valem na primeira vez.
- A sequência de dias usa o dia LOCAL de quem estudou (o fuso vem no horário do evento).
  Relógio adiantado não antecipa a sequência: evento "no futuro" vale como agora.
- XP só para conteúdo publicado no catálogo (catalog.py): aula, fase, termo, profissão ou
  desafio que não existe é registrado, mas vale 0 XP. O XP-base e o número de perguntas
  de uma fase vêm do catálogo, não do app.
"""

import uuid
from datetime import UTC, date, datetime, timedelta
from typing import Any

from sqlalchemy import and_, distinct, func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from . import catalog
from .db import as_utc
from .models import ProgressEvent, User
from .rules import (
    LIGHTNING_GAME_ID,
    MAX_GAME_LEVEL_BASE_XP,
    XP_FIRST_PROFESSION_VIEW,
    XP_FIRST_TERM_VIEW,
    XP_LESSON_COMPLETED,
    XP_LESSON_REPLAY,
    XP_QUICK_CHALLENGE_CORRECT,
    level_info,
    level_xp,
    visible_streak,
)
from .schemas import EventIn, EventOut, EventResult, EventsPage, LevelOut, SummaryOut


def local_day(moment: datetime) -> date:
    """Dia no fuso informado pelo app; sem fuso, assume UTC."""
    return (moment if moment.tzinfo else moment.replace(tzinfo=UTC)).date()


def clamp_to_now(moment: datetime, now: datetime) -> datetime:
    """Evento com data no futuro (relógio do aparelho adiantado) passa a valer como agora, no mesmo fuso."""
    aware = moment if moment.tzinfo else moment.replace(tzinfo=UTC)
    return aware if aware <= now else now.astimezone(aware.tzinfo)


def event_error(event: EventIn) -> str | None:
    """Campos obrigatórios por tipo de evento."""
    if event.type == "game_level_completed":
        if event.base_xp is None or event.mistakes is None:
            return "Fase de jogo precisa de base_xp e mistakes."
        if ":" not in event.ref_id:
            return "ref_id de fase precisa ser 'jogo:fase'."
        if event.ref_id.split(":", 1)[0] == LIGHTNING_GAME_ID:
            if event.total is None:
                return "Rodada do Relâmpago precisa de total (perguntas da rodada)."
            if event.mistakes > event.total:
                return "mistakes não pode passar de total."
    if event.type in ("quick_challenge", "answer") and event.correct is None:
        return "Informe se a resposta estava correta (correct)."
    return None


async def _previous(
    session: AsyncSession, user_id: uuid.UUID, type_: str, ref_id: str
) -> list[dict[str, Any]]:
    rows = await session.scalars(
        select(ProgressEvent.data).where(
            ProgressEvent.user_id == user_id, ProgressEvent.type == type_, ProgressEvent.ref_id == ref_id
        )
    )
    return [dict(d or {}) for d in rows]


UNKNOWN = {"unknown": True}

#: Tipo de evento → tipos do catálogo que contam como "existe e está publicado".
CATALOG_KINDS: dict[str, tuple[str, ...]] = {
    "lesson_completed": ("lesson", "assessment"),
    "game_level_completed": ("game_level",),
    "quick_challenge": ("quick_challenge",),
    "term_viewed": ("term",),
    "profession_viewed": ("profession",),
}


async def _score(
    session: AsyncSession, user_id: uuid.UUID, event: EventIn, day: date
) -> tuple[int, dict[str, Any]]:
    data: dict[str, Any] = {"day": day.isoformat()}
    if event.type in ("quick_challenge", "answer"):
        data["correct"] = bool(event.correct)
    if event.type == "answer":
        return 0, data  # respostas alimentam a revisão; não dão XP

    content = await catalog.published(session, CATALOG_KINDS[event.type], event.ref_id)
    if content is None:
        # Aula, fase ou termo que não existe (ou não foi publicado): fica registrado, sem XP.
        return 0, data | UNKNOWN
    previous = await _previous(session, user_id, event.type, event.ref_id)

    match event.type:
        case "lesson_completed":
            return (XP_LESSON_REPLAY if previous else XP_LESSON_COMPLETED), data
        case "game_level_completed":
            mistakes = event.mistakes or 0
            game_id = event.ref_id.split(":", 1)[0]
            # XP-base e perguntas da fase vêm do catálogo: o app não decide quanto vale.
            base = min(int(content.get("xp", 0)), MAX_GAME_LEVEL_BASE_XP)
            questions = content.get("questions")
            total = len(questions) if game_id == LIGHTNING_GAME_ID and isinstance(questions, list) else None
            earned = level_xp(game_id, base, mistakes, total)
            best = max((int(p.get("level_xp", 0)) for p in previous), default=0)
            data |= {"base_xp": base, "mistakes": mistakes, "level_xp": earned}
            if total is not None:
                data["total"] = total
            return max(0, earned - best), data
        case "quick_challenge":
            already = any(p.get("correct") for p in previous)
            return (XP_QUICK_CHALLENGE_CORRECT if event.correct and not already else 0), data
        case "term_viewed":
            return (0 if previous else XP_FIRST_TERM_VIEW), data
        case "profession_viewed":
            return (0 if previous else XP_FIRST_PROFESSION_VIEW), data
    return 0, data  # pragma: no cover — os tipos são validados pelo schema


async def record_events(
    session: AsyncSession, user_id: uuid.UUID, events: list[EventIn], now: datetime
) -> tuple[list[EventResult], int]:
    # Um lote por vez para cada pessoa: dois envios simultâneos da mesma aula não pagam o XP
    # cheio duas vezes. No PostgreSQL trava a linha do usuário (o SQLite, só de
    # desenvolvimento, ignora o FOR UPDATE).
    await session.execute(select(User.id).where(User.id == user_id).with_for_update())

    results: list[EventResult] = []
    awarded = 0
    for event in events:
        existing = await session.scalar(
            select(ProgressEvent).where(
                ProgressEvent.user_id == user_id, ProgressEvent.client_event_id == event.id
            )
        )
        if existing is not None:
            results.append(EventResult(id=event.id, status="duplicate", xp=existing.xp))
            continue
        occurred = clamp_to_now(event.occurred_at, now)
        xp, data = await _score(session, user_id, event, local_day(occurred))
        session.add(
            ProgressEvent(
                user_id=user_id,
                client_event_id=event.id,
                type=event.type,
                ref_id=event.ref_id,
                occurred_at=as_utc(occurred),
                xp=xp,
                data=data,
            )
        )
        # Grava já: o próximo evento do mesmo lote enxerga este (ex.: aula repetida no lote).
        await session.flush()
        results.append(EventResult(id=event.id, status="accepted", xp=xp))
        awarded += xp
    await session.commit()
    return results, awarded


# ── Histórico (restaurar o progresso em outro aparelho) ─────────────

EPOCH = datetime(1970, 1, 1, tzinfo=UTC)
MICROSECOND = timedelta(microseconds=1)


def encode_cursor(occurred_at: datetime, event_id: uuid.UUID) -> str:
    return f"{(as_utc(occurred_at) - EPOCH) // MICROSECOND}.{event_id.hex}"


def decode_cursor(cursor: str) -> tuple[datetime, uuid.UUID]:
    """Lança ValueError se o cursor não veio desta API."""
    micros, _, ident = cursor.partition(".")
    return EPOCH + timedelta(microseconds=int(micros)), uuid.UUID(hex=ident)


def _event_out(row: ProgressEvent) -> EventOut:
    data = row.data or {}
    return EventOut.model_validate(
        {
            "id": row.client_event_id,
            "type": row.type,
            "ref_id": row.ref_id,
            "occurred_at": as_utc(row.occurred_at),
            "xp": row.xp,
            "correct": data.get("correct"),
            "mistakes": data.get("mistakes"),
            "base_xp": data.get("base_xp"),
            "total": data.get("total"),
        }
    )


async def list_events(
    session: AsyncSession, user_id: uuid.UUID, cursor: str | None, limit: int
) -> EventsPage:
    """Eventos em ordem cronológica, paginados por cursor (estável mesmo com eventos novos chegando)."""
    query = select(ProgressEvent).where(ProgressEvent.user_id == user_id)
    if cursor:
        moment, last_id = decode_cursor(cursor)
        query = query.where(
            or_(
                ProgressEvent.occurred_at > moment,
                and_(ProgressEvent.occurred_at == moment, ProgressEvent.client_event_id > last_id),
            )
        )
    rows = list(
        await session.scalars(
            query.order_by(ProgressEvent.occurred_at, ProgressEvent.client_event_id).limit(limit + 1)
        )
    )
    page = rows[:limit]
    more = len(rows) > limit
    return EventsPage(
        events=[_event_out(r) for r in page],
        next_cursor=encode_cursor(page[-1].occurred_at, page[-1].client_event_id) if more else None,
    )


async def build_summary(session: AsyncSession, user_id: uuid.UUID, today: date) -> SummaryOut:
    of_user = ProgressEvent.user_id == user_id
    xp = int(await session.scalar(select(func.coalesce(func.sum(ProgressEvent.xp), 0)).where(of_user)) or 0)
    lessons = await session.scalar(
        select(func.count(distinct(ProgressEvent.ref_id))).where(
            of_user, ProgressEvent.type == "lesson_completed"
        )
    )
    game_levels = await session.scalar(
        select(func.count(distinct(ProgressEvent.ref_id))).where(
            of_user, ProgressEvent.type == "game_level_completed"
        )
    )
    rows = await session.execute(
        select(ProgressEvent.data, ProgressEvent.occurred_at)
        .where(of_user)
        .order_by(ProgressEvent.occurred_at.desc())
        .limit(2000)
    )
    days: set[date] = set()
    for data, occurred_at in rows:
        day = (data or {}).get("day")
        days.add(date.fromisoformat(day) if isinstance(day, str) else as_utc(occurred_at).date())

    info = level_info(xp)
    return SummaryOut(
        xp=xp,
        level=LevelOut(
            level=info.level,
            xp_into_level=info.xp_into_level,
            xp_for_next=info.xp_for_next,
            xp_to_next=info.xp_to_next,
            progress=info.progress,
        ),
        lessons_completed=int(lessons or 0),
        game_levels_completed=int(game_levels or 0),
        streak=visible_streak(days, today),
    )
