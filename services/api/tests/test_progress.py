"""Progresso: XP calculado no servidor, idempotência, anti-farm, sequência, isolamento e catálogo."""

from datetime import UTC, datetime, timedelta

import pytest
from fastapi import FastAPI
from httpx import AsyncClient
from sqlalchemy import update

from kivo_api.models import ContentItem
from support import (
    API,
    LESSON,
    PROFESSION,
    QUICK,
    TERM,
    event,
    game_level,
    seed_content,
    send,
    signup,
    summary,
)


@pytest.fixture(autouse=True)
async def catalog(app: FastAPI) -> None:
    """O XP só vale para conteúdo publicado: estes são os itens usados nos testes."""
    await seed_content(
        app,
        [
            *[("lesson", ref, LESSON) for ref in ("a", "aula-0", "aula-1", "aula-2", "aula-3")],
            ("game_level", "bug-hunt:1", game_level(25)),
            ("game_level", "lightning:logica", game_level(20, questions=5)),
            ("quick_challenge", "desafio-7", QUICK),
            *[("term", ref, TERM) for ref in ("api", "a", "b", "c")],
            ("profession", "dev-mobile", PROFESSION),
        ],
    )


async def test_progress_needs_login(client: AsyncClient) -> None:
    response = await client.post(f"{API}/progress/events", json={"events": [event("lesson_completed", "a")]})
    assert response.status_code == 401


async def test_lesson_pays_full_xp_once_then_replay_xp(client: AsyncClient) -> None:
    ana = await signup(client)
    first = (await send(client, ana, event("lesson_completed", "aula-1"))).json()
    assert first["results"][0]["status"] == "accepted"
    assert first["xp_awarded"] == 30

    replay = (await send(client, ana, event("lesson_completed", "aula-1"))).json()
    assert replay["xp_awarded"] == 5
    assert replay["summary"]["xp"] == 35
    assert replay["summary"]["lessons_completed"] == 1


async def test_repeated_lesson_inside_one_batch(client: AsyncClient) -> None:
    ana = await signup(client)
    body = (await send(client, ana, event("lesson_completed", "a"), event("lesson_completed", "a"))).json()
    assert [r["xp"] for r in body["results"]] == [30, 5]


async def test_resending_the_same_event_does_not_count_twice(client: AsyncClient) -> None:
    ana = await signup(client)
    lesson = event("lesson_completed", "aula-1")
    await send(client, ana, lesson)

    again = (await send(client, ana, lesson)).json()
    assert again["results"] == [{"id": lesson["id"], "status": "duplicate", "xp": 30}]
    assert again["xp_awarded"] == 0
    assert again["summary"]["xp"] == 30


async def test_xp_sent_by_the_app_is_ignored(client: AsyncClient) -> None:
    ana = await signup(client)
    body = (await send(client, ana, event("lesson_completed", "aula-1", xp=9999))).json()
    assert body["xp_awarded"] == 30


async def test_game_level_pays_only_the_improvement(client: AsyncClient) -> None:
    ana = await signup(client)

    def level(mistakes: int) -> dict[str, object]:
        return event("game_level_completed", "bug-hunt:1", base_xp=25, mistakes=mistakes)

    assert (await send(client, ana, level(2))).json()["xp_awarded"] == 15
    assert (await send(client, ana, level(0))).json()["xp_awarded"] == 10  # melhorou: 25 - 15
    worse = (await send(client, ana, level(3))).json()
    assert worse["xp_awarded"] == 0
    assert worse["summary"]["xp"] == 25
    assert worse["summary"]["game_levels_completed"] == 1


async def test_invalid_game_level_rejects_the_whole_batch(client: AsyncClient) -> None:
    ana = await signup(client)
    missing = await send(client, ana, event("game_level_completed", "bug-hunt:1", mistakes=0))
    assert missing.status_code == 422
    assert missing.json()["detail"]["errors"] == {"0": "Fase de jogo precisa de base_xp e mistakes."}

    bad_ref = await send(
        client,
        ana,
        event("lesson_completed", "aula-1"),
        event("game_level_completed", "fase-sem-jogo", base_xp=25, mistakes=0),
    )
    assert bad_ref.json()["detail"]["errors"] == {"1": "ref_id de fase precisa ser 'jogo:fase'."}

    # XP-base acima do teto: o app não "inventa" XP.
    greedy = await send(client, ana, event("game_level_completed", "bug-hunt:1", base_xp=51, mistakes=0))
    assert greedy.status_code == 422

    assert (await summary(client, ana))["xp"] == 0  # nada dos lotes inválidos foi gravado


async def test_quick_challenge_pays_the_first_correct_answer_only(client: AsyncClient) -> None:
    ana = await signup(client)

    def answer(correct: bool) -> dict[str, object]:
        return event("quick_challenge", "desafio-7", correct=correct)

    assert (await send(client, ana, answer(False))).json()["xp_awarded"] == 0
    assert (await send(client, ana, answer(True))).json()["xp_awarded"] == 5
    assert (await send(client, ana, answer(True))).json()["xp_awarded"] == 0
    assert (await send(client, ana, event("quick_challenge", "desafio-7"))).status_code == 422


async def test_terms_and_professions_pay_the_first_view_only(client: AsyncClient) -> None:
    ana = await signup(client)
    body = (
        await send(
            client,
            ana,
            event("term_viewed", "api"),
            event("term_viewed", "api"),
            event("profession_viewed", "dev-mobile"),
            event("profession_viewed", "dev-mobile"),
        )
    ).json()
    assert [r["xp"] for r in body["results"]] == [2, 0, 2, 0]


async def test_answers_are_recorded_without_xp(client: AsyncClient) -> None:
    ana = await signup(client)
    body = (await send(client, ana, event("answer", "conceito-variavel", correct=True))).json()
    assert body["results"][0]["status"] == "accepted"
    assert body["xp_awarded"] == 0


async def test_batch_limits(client: AsyncClient) -> None:
    ana = await signup(client)
    empty = await client.post(
        f"{API}/progress/events",
        json={"events": []},
        headers={"Authorization": f"Bearer {ana['tokens']['access_token']}"},
    )
    assert empty.status_code == 422
    assert (await send(client, ana, event("xp_gratis", "x"))).status_code == 422

    too_many = await send(client, ana, *[event("term_viewed", f"t{i}") for i in range(101)])
    assert too_many.status_code == 422
    assert too_many.json()["detail"]["message"] == "Envie no máximo 100 eventos por vez."


async def test_summary_shows_the_level(client: AsyncClient) -> None:
    ana = await signup(client)
    await send(client, ana, *[event("lesson_completed", f"aula-{i}") for i in range(4)])
    body = await summary(client, ana)
    assert body["xp"] == 120
    assert body["level"] == {
        "level": 2,
        "xp_into_level": 20,
        "xp_for_next": 200,
        "xp_to_next": 180,
        "progress": 0.1,
    }


async def test_streak_counts_the_local_day(client: AsyncClient) -> None:
    ana = await signup(client)
    # 23h30 em São Paulo já é o dia seguinte em UTC: vale o dia de quem estudou.
    await send(
        client,
        ana,
        event("term_viewed", "a", occurred_at="2026-11-04T23:30:00-03:00"),
        event("term_viewed", "b", occurred_at="2026-11-05T09:00:00-03:00"),
        event("term_viewed", "c", occurred_at="2026-11-06T21:00:00-03:00"),
    )
    assert (await summary(client, ana, today="2026-11-06"))["streak"] == 3
    assert (await summary(client, ana, today="2026-11-07"))["streak"] == 3  # hoje ainda dá tempo
    assert (await summary(client, ana, today="2026-11-08"))["streak"] == 0  # passou um dia inteiro


async def test_device_clock_ahead_does_not_advance_the_streak(client: AsyncClient) -> None:
    ana = await signup(client)
    future = (datetime.now(UTC) + timedelta(days=3)).isoformat()
    body = (await send(client, ana, event("term_viewed", "a", occurred_at=future))).json()
    assert body["results"][0]["status"] == "accepted"
    # O evento vale como "agora": a sequência é de hoje, não de daqui a 3 dias.
    today = datetime.now(UTC).date().isoformat()
    assert body["summary"]["streak"] == 1
    assert (await summary(client, ana, today=today))["streak"] == 1


async def test_each_person_sees_only_their_progress(client: AsyncClient) -> None:
    ana = await signup(client)
    bia = await signup(client, email="bia@exemplo.com", name="Bia")
    shared = event("lesson_completed", "aula-1")
    await send(client, ana, shared)

    # O mesmo id de evento em outra conta não é "repetido": cada conta tem os seus.
    body = (await send(client, bia, shared)).json()
    assert body["results"][0]["status"] == "accepted"
    assert body["summary"]["xp"] == 30
    assert (await summary(client, ana))["xp"] == 30


async def test_lightning_round_uses_its_own_rule(client: AsyncClient) -> None:
    ana = await signup(client)

    def round_(mistakes: int, **extra: object) -> dict[str, object]:
        return event("game_level_completed", "lightning:logica", base_xp=20, mistakes=mistakes, **extra)

    assert (await send(client, ana, round_(2))).status_code == 422  # falta total
    assert (await send(client, ana, round_(6, total=5))).status_code == 422
    assert (await send(client, ana, round_(2, total=5))).json()["xp_awarded"] == 12
    assert (await send(client, ana, round_(0, total=5))).json()["xp_awarded"] == 8  # melhorou: 20 - 12


async def test_history_is_paginated_in_order(client: AsyncClient) -> None:
    ana = await signup(client)
    bia = await signup(client, email="bia@exemplo.com", name="Bia")
    sent = [
        event("lesson_completed", "aula-1", occurred_at="2026-11-05T10:00:00-03:00"),
        event("answer", "variavel", occurred_at="2026-11-05T10:01:00-03:00", correct=False),
        event(
            "game_level_completed",
            "bug-hunt:1",
            occurred_at="2026-11-05T10:02:00-03:00",
            base_xp=25,
            mistakes=1,
        ),
    ]
    await send(client, ana, *reversed(sent))
    await send(client, bia, event("lesson_completed", "outra"))
    headers = {"Authorization": f"Bearer {ana['tokens']['access_token']}"}

    first = (await client.get(f"{API}/progress/events", params={"limit": 2}, headers=headers)).json()
    assert [e["id"] for e in first["events"]] == [sent[0]["id"], sent[1]["id"]]
    assert first["events"][1]["correct"] is False
    rest = (
        await client.get(
            f"{API}/progress/events", params={"limit": 2, "cursor": first["next_cursor"]}, headers=headers
        )
    ).json()
    assert [e["id"] for e in rest["events"]] == [sent[2]["id"]]
    assert rest["events"][0] | {"occurred_at": None} == {
        "id": sent[2]["id"],
        "type": "game_level_completed",
        "ref_id": "bug-hunt:1",
        "occurred_at": None,
        "xp": 20,
        "correct": None,
        "mistakes": 1,
        "base_xp": 25,
        "total": None,
    }
    assert rest["next_cursor"] is None

    bad = await client.get(f"{API}/progress/events", params={"cursor": "nada"}, headers=headers)
    assert bad.status_code == 422


async def test_content_outside_the_catalog_gives_no_xp(client: AsyncClient) -> None:
    ana = await signup(client)
    body = (
        await send(
            client,
            ana,
            event("lesson_completed", "aula-inventada"),
            event("game_level_completed", "bug-hunt:99", base_xp=50, mistakes=0),
            event("term_viewed", "termo-inventado"),
        )
    ).json()
    # Fica registrado (a sequência de dias conta), mas não vale XP.
    assert [r["status"] for r in body["results"]] == ["accepted"] * 3
    assert body["xp_awarded"] == 0
    assert body["summary"]["streak"] == 1


async def test_game_level_xp_comes_from_the_catalog(client: AsyncClient) -> None:
    ana = await signup(client)
    # O app diz que a fase vale 50; no catálogo ela vale 25.
    greedy = event("game_level_completed", "bug-hunt:1", base_xp=50, mistakes=0)
    assert (await send(client, ana, greedy)).json()["xp_awarded"] == 25


async def test_archived_content_gives_no_xp(app: FastAPI, client: AsyncClient) -> None:
    async with app.state.sessionmaker() as session:
        await session.execute(
            update(ContentItem)
            .where(ContentItem.ref == "aula-2")
            .values(status="archived", published_at=None)
        )
        await session.commit()
    ana = await signup(client)
    assert (await send(client, ana, event("lesson_completed", "aula-2"))).json()["xp_awarded"] == 0
