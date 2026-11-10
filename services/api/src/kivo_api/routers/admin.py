"""Administração (só papel `admin`). Base do futuro painel administrativo."""

from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy import func, select

from ..deps import SessionDep, require_roles
from ..models import ProgressEvent, User
from ..schemas import AdminStatsOut

router = APIRouter(prefix="/admin", tags=["administração"])

AdminUser = Annotated[User, Depends(require_roles("admin"))]


@router.get("/stats", response_model=AdminStatsOut)
async def stats(session: SessionDep, _admin: AdminUser) -> AdminStatsOut:
    users = await session.scalar(select(func.count()).select_from(User))
    events = await session.scalar(select(func.count()).select_from(ProgressEvent))
    return AdminStatsOut(users=int(users or 0), events=int(events or 0))
