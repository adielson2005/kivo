"""
Formato do conteúdo: as mesmas regras do app, com os mesmos casos.

`content_cases.json` também roda no app (apps/mobile/src/content/__tests__/schema.test.ts):
cada caso pega um item do conteúdo de verdade, muda um campo e diz qual campo as regras
devem apontar. Se a API e o app discordarem num caso, um dos dois testes quebra.
"""

import copy
import json
from pathlib import Path
from typing import Any

import pytest

from kivo_api.content_schema import content_problems
from kivo_api.seed import load_catalog

CASES: list[dict[str, Any]] = json.loads(
    Path(__file__).with_name("content_cases.json").read_text(encoding="utf-8")
)
CATALOG = {(item["kind"], item["ref"]): item["data"] for item in load_catalog()}


def changed(data: dict[str, Any], change: dict[str, Any]) -> dict[str, Any]:
    """Cópia do item com um campo trocado ou removido."""
    result = copy.deepcopy(data)
    *keys, last = change["path"]
    target: Any = result
    for key in keys:
        target = target[key]
    if not change.get("remove"):
        target[last] = change["value"]
    elif isinstance(target, list):
        target.pop(last)
    else:
        del target[last]
    return result


def cases() -> list[Any]:
    return [
        pytest.param(group["kind"], group["ref"], case, id=f"{group['ref']}: {case['name']}")
        for group in CASES
        for case in group["cases"]
    ]


@pytest.mark.parametrize(("kind", "ref", "case"), cases())
def test_same_verdict_as_the_app(kind: str, ref: str, case: dict[str, Any]) -> None:
    problems = content_problems(kind, ref, changed(CATALOG[(kind, ref)], case))
    if "error" in case:
        assert case["error"] in problems
        assert problems[case["error"]].strip()  # vem com uma mensagem para o painel
    else:
        assert problems == {}


def test_unknown_kind_bad_data_and_unknown_game() -> None:
    assert list(content_problems("video", "x", {})) == ["kind"]
    assert list(content_problems("term", "x", [])) == ["data"]
    assert list(content_problems("term", "x", None)) == ["data"]
    assert list(content_problems("game_level", "xadrez:1", {"title": "Fase", "xp": 10})) == ["ref"]
    assert list(content_problems("game_level", "memory", {"title": "Fase", "xp": 10})) == ["ref"]


def test_whole_numbers_written_with_decimals_are_still_whole() -> None:
    """No JSON, 20.0 e 20 são o mesmo número (é assim que o app lê)."""
    level = CATALOG[("game_level", "algorithm:cafe")]
    assert content_problems("game_level", "algorithm:cafe", level | {"xp": 20.0}) == {}
