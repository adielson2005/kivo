"""
Regras de XP e nível: os mesmos casos dos testes do app
(apps/mobile/src/domain/__tests__/domain.test.ts) e os mesmos valores do código dele.
"""

import re
from datetime import date
from pathlib import Path

import pytest

from kivo_api import rules

APP_SRC = Path(__file__).resolve().parents[3] / "apps" / "mobile" / "src"


def test_level_curve() -> None:
    assert [rules.xp_for_level(n) for n in (1, 2, 3, 4)] == [0, 100, 300, 600]


def test_level_info_at_the_limits() -> None:
    start = rules.level_info(0)
    assert (start.level, start.xp_to_next, start.progress) == (1, 100, 0)
    assert rules.level_info(99).level == 1
    second = rules.level_info(100)
    assert (second.level, second.xp_into_level) == (2, 0)
    third = rules.level_info(450)
    assert (third.level, third.xp_into_level, third.progress) == (3, 150, 0.5)
    assert rules.level_info(-10).level == 1


def test_game_level_xp_never_reaches_zero() -> None:
    assert rules.game_level_xp(25, 0) == 25
    assert rules.game_level_xp(25, 2) == 15
    assert rules.game_level_xp(25, 99) == 10


def test_rounding_matches_javascript() -> None:
    # round() do Python arredonda 2.5 para 2; o Math.round do app, para 3.
    assert [rules.js_round(v) for v in (0.5, 1.5, 2.5, 2.4, -0.5)] == [1, 2, 3, 2, 0]


@pytest.mark.parametrize(
    ("days", "today", "expected"),
    [
        (["2026-11-04", "2026-11-05", "2026-11-06"], "2026-11-06", 3),
        (["2026-11-04", "2026-11-05"], "2026-11-06", 2),  # ontem ainda conta
        (["2026-11-01", "2026-11-02", "2026-11-03"], "2026-11-06", 0),  # sequência antiga some
        (["2026-10-31", "2026-11-01"], "2026-11-01", 2),  # virada de mês
        ([], "2026-11-06", 0),
    ],
)
def test_visible_streak(days: list[str], today: str, expected: int) -> None:
    assert rules.visible_streak({date.fromisoformat(d) for d in days}, date.fromisoformat(today)) == expected


def _number(source: str, pattern: str) -> int:
    match = re.search(pattern, source)
    assert match, pattern
    return int(match.group(1))


def test_xp_values_match_the_app_code() -> None:
    levels = APP_SRC / "domain" / "levels.ts"
    rewards = APP_SRC / "services" / "rewards.ts"
    if not levels.exists() or not rewards.exists():
        pytest.skip("código do app não está neste checkout")
    xp_rules = levels.read_text(encoding="utf-8")
    assert _number(xp_rules, r"lessonCompleted:\s*(\d+)") == rules.XP_LESSON_COMPLETED
    assert _number(xp_rules, r"quickChallengeCorrect:\s*(\d+)") == rules.XP_QUICK_CHALLENGE_CORRECT
    assert _number(xp_rules, r"firstTermView:\s*(\d+)") == rules.XP_FIRST_TERM_VIEW
    assert _number(xp_rules, r"firstProfessionView:\s*(\d+)") == rules.XP_FIRST_PROFESSION_VIEW
    replay = rewards.read_text(encoding="utf-8")
    assert _number(replay, r"REPLAY_LESSON_XP\s*=\s*(\d+)") == rules.XP_LESSON_REPLAY


def test_lightning_round_matches_the_app() -> None:
    # Mesmos casos de apps/mobile/src/domain/__tests__/learning.test.ts (rodada de 5 perguntas, 20 XP).
    assert rules.lightning_round_xp(20, 3, 5) == 12  # 60%: vale, XP proporcional
    assert rules.lightning_round_xp(20, 2, 5) == 0  # abaixo de 60%
    assert rules.lightning_round_xp(20, 5, 5) == 20  # perfeita
    assert rules.level_xp("lightning", 20, mistakes=2, total=5) == 12
    assert rules.level_xp("algorithm", 25, mistakes=2) == 15
