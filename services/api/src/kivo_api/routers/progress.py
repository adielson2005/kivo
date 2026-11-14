"""Progresso: eventos de aprendizagem (idempotentes) e resumo oficial de XP."""

from datetime import date

from fastapi import APIRouter, HTTPException, Query, Request, status

from ..db import utcnow
from ..deps import CurrentUser, SessionDep, SettingsDep, too_many_attempts
from ..progress import build_summary, clamp_to_now, event_error, list_events, local_day, record_events
from ..ratelimit import LoginLimiter
from ..schemas import EventsIn, EventsOut, EventsPage, SummaryOut

router = APIRouter(prefix="/progress", tags=["progresso"])


@router.post("/events", response_model=EventsOut)
async def post_events(
    body: EventsIn,
    request: Request,
    user: CurrentUser,
    session: SessionDep,
    settings: SettingsDep,
    today: date | None = None,
) -> EventsOut:
    """
    Registra eventos em lote (idempotentes); o XP de cada um é calculado aqui, nunca vem do app.
    `today` (AAAA-MM-DD) é o dia local do app, usado no resumo; sem ele, vale o dia do último evento.
    """
    # Uma conta não enche o banco: o app junta as ações em lotes, bem abaixo deste limite.
    sends: LoginLimiter = request.app.state.events_limiter
    if (wait := sends.retry_after(str(user.id))) is not None:
        raise too_many_attempts(wait)
    sends.fail(str(user.id))
    limit = settings.max_events_per_request
    if len(body.events) > limit:
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail={"message": f"Envie no máximo {limit} eventos por vez."},
        )
    errors = {str(i): msg for i, event in enumerate(body.events) if (msg := event_error(event))}
    if errors:
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail={"message": "Alguns eventos estão incompletos.", "errors": errors},
        )
    now = utcnow()
    results, awarded = await record_events(session, user.id, body.events, now)
    day = today or local_day(clamp_to_now(body.events[-1].occurred_at, now))
    return EventsOut(results=results, xp_awarded=awarded, summary=await build_summary(session, user.id, day))


@router.get("/events", response_model=EventsPage)
async def get_events(
    user: CurrentUser,
    session: SessionDep,
    cursor: str | None = Query(default=None, max_length=80),
    limit: int = Query(default=500, ge=1, le=1000),
) -> EventsPage:
    """Histórico de eventos em ordem cronológica, para o app restaurar o progresso ao entrar."""
    try:
        return await list_events(session, user.id, cursor, limit)
    except ValueError:
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_CONTENT, detail={"message": "Cursor inválido."}
        ) from None


@router.get("/summary", response_model=SummaryOut)
async def get_summary(user: CurrentUser, session: SessionDep, today: date | None = None) -> SummaryOut:
    """`today` (AAAA-MM-DD) é o dia local do app; sem ele, usa o dia em UTC."""
    return await build_summary(session, user.id, today or utcnow().date())
