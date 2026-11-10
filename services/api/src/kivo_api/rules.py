"""
Regras de XP e nível — porte 1:1 de apps/mobile/src/domain/levels.ts e
services/rewards.ts. O servidor passa a ser a fonte de verdade; os testes
(tests/test_rules.py) usam os mesmos valores dos testes do app.
"""

import math
from dataclasses import dataclass
from datetime import date, timedelta

XP_LESSON_COMPLETED = 30
XP_LESSON_REPLAY = 5
XP_QUICK_CHALLENGE_CORRECT = 5
XP_FIRST_TERM_VIEW = 2
XP_FIRST_PROFESSION_VIEW = 2

# Até o catálogo de fases vir para o servidor (painel administrativo), o app informa o XP-base
# da fase e o servidor limita o valor — evita que um app adulterado "invente" XP.
MAX_GAME_LEVEL_BASE_XP = 50


def js_round(value: float) -> int:
    """Math.round do JavaScript (meio para cima). O round() do Python arredonda para o par."""
    return math.floor(value + 0.5)


def xp_for_level(level: int) -> int:
    """XP acumulado necessário para atingir `level` (nível 1 = 0 XP)."""
    if level <= 1:
        return 0
    return 50 * level * (level - 1)


@dataclass(frozen=True)
class LevelInfo:
    level: int
    xp_into_level: int
    xp_for_next: int
    xp_to_next: int
    progress: float


def level_info(total_xp: int) -> LevelInfo:
    xp = max(0, math.floor(total_xp))
    level = 1
    while xp_for_level(level + 1) <= xp:
        level += 1
    floor = xp_for_level(level)
    ceil = xp_for_level(level + 1)
    span = ceil - floor
    return LevelInfo(
        level=level,
        xp_into_level=xp - floor,
        xp_for_next=span,
        xp_to_next=ceil - xp,
        progress=0.0 if span == 0 else (xp - floor) / span,
    )


def game_level_xp(base: int, mistakes: int) -> int:
    """XP de uma fase: recompensa o acerto, reduz com erros, mas nunca zera (piso de 40%)."""
    floor = js_round(base * 0.4)
    return max(floor, base - max(0, mistakes) * 5)


def visible_streak(days: set[date], today: date) -> int:
    """
    Dias seguidos com estudo. Conta até hoje — ou até ontem, se ainda não estudou hoje
    (a sequência só "quebra" depois que um dia inteiro passa sem estudo).
    """
    day = today if today in days else today - timedelta(days=1)
    count = 0
    while day in days:
        count += 1
        day -= timedelta(days=1)
    return count
