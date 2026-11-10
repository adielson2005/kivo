"""
Progresso: registra eventos de aprendizagem e calcula o XP no servidor.

- Idempotente: o app gera o id de cada evento; reenviar o mesmo id não conta duas vezes
  (ex.: o celular perdeu a resposta e mandou de novo).
- Sem "farm" de XP: aula refeita vale menos; fase de jogo só soma o que melhorou sobre o
  melhor resultado; desafio rápido, termo e profissão só valem na primeira vez.
- A sequência de dias usa o dia LOCAL de quem estudou (o fuso vem no horário do evento).
  Relógio adiantado não antecipa a sequência: evento "no futuro" vale como agora.
"""

import uuid
from datetime import UTC, date, datetime
from typing import Any

from sqlalchemy import distinct, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from .db import as_utc
from .models import ProgressEvent, User
from .rules import (
    XP_FIRST_PROFESSION_VIEW,
    XP_FIRST_TERM_VIEW,
    XP_LESSON_COMPLETED,
    XP_LESSON_REPLAY,
    XP_QUICK_CHALLENGE_CORRECT,
    game_level_xp,
    level_info,
    visible_streak,
)
from .schemas import EventIn, EventResult, LevelOut, SummaryOut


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


async def _score(
    session: AsyncSession, user_id: uuid.UUID, event: EventIn, day: date
) -> tuple[int, dict[str, Any]]:
    data: dict[str, Any] = {"day": day.isoformat()}
    previous = await _previous(session, user_id, event.type, event.ref_id)

    match event.type:
        case "lesson_completed":
            return (XP_LESSON_REPLAY if previous else XP_LESSON_COMPLETED), data
        case "game_level_completed":
            if event.base_xp is None or event.mistakes is None:  # já barrado por event_error
                return 0, data
            level_xp = game_level_xp(event.base_xp, event.mistakes)
            best = max((int(p.get("level_xp", 0)) for p in previous), default=0)
            data |= {"base_xp": event.base_xp, "mistakes": event.mistakes, "level_xp": level_xp}
            return max(0, level_xp - best), data
        case "quick_challenge":
            data["correct"] = bool(event.correct)
            already = any(p.get("correct") for p in previous)
            return (XP_QUICK_CHALLENGE_CORRECT if event.correct and not already else 0), data
        case "term_viewed":
            return (0 if previous else XP_FIRST_TERM_VIEW), data
        case "profession_viewed":
            return (0 if previous else XP_FIRST_PROFESSION_VIEW), data
        case "answer":
            data["correct"] = bool(event.correct)
            return 0, data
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
