"""Painel: todas as contas cadastradas, a ficha de cada uma, os números e a exportação."""

import csv
import io
from typing import Any

from fastapi import FastAPI
from httpx import AsyncClient

from kivo_api.models import OrgRequest
from support import API, LESSON, bearer, event, seed_content, send, signup, with_role

NO_ONE = "00000000-0000-0000-0000-000000000000"


def school_request() -> OrgRequest:
    return OrgRequest(
        institution="Escola", contact_name="Rita", contact_email="r@e.com", city="Belém", students=30
    )


async def users(client: AsyncClient, auth: dict[str, Any], **params: Any) -> dict[str, Any]:
    response = await client.get(f"{API}/admin/users", params=params, headers=bearer(auth))
    assert response.status_code == 200, response.text
    body: dict[str, Any] = response.json()
    return body


async def test_lista_todas_as_contas_com_paginas_filtros_e_uso(app: FastAPI, client: AsyncClient) -> None:
    await seed_content(app, [("lesson", "algoritmos", LESSON)])
    admin = await with_role(app, client, "admin@exemplo.com", "admin")
    ana = await signup(client, email="ana@exemplo.com", name="Ana")
    for i in range(5):
        await signup(client, email=f"aluno{i}@exemplo.com", name=f"Aluno {i}")
    await send(client, ana, event("lesson_completed", "algoritmos"))

    everyone = await users(client, admin, limit=200)
    assert everyone["total"] == 7  # todas as contas, inclusive a do administrador
    first = await users(client, admin, limit=3)
    second = await users(client, admin, limit=3, offset=3)
    third = await users(client, admin, limit=3, offset=6)
    paged = [u["email"] for page in (first, second, third) for u in page["items"]]
    assert sorted(paged) == sorted(u["email"] for u in everyone["items"])

    by_xp = await users(client, admin, sort="xp")
    top = by_xp["items"][0]
    assert top["email"] == "ana@exemplo.com"
    assert top["xp"] > 0 and top["events"] == 1 and top["last_active_at"]
    assert top["plan"] is None and top["has_password"] and not top["google_linked"]

    active = await users(client, admin, active="true")
    assert [u["email"] for u in active["items"]] == ["ana@exemplo.com"]
    never = await users(client, admin, active="false")
    assert never["total"] == 6
    assert (await users(client, admin, age_group="unknown"))["total"] == 7
    assert (await users(client, admin, q="aluno 3"))["items"][0]["email"] == "aluno3@exemplo.com"
    names = [u["name"] for u in (await users(client, admin, sort="name", limit=200))["items"]]
    assert names == sorted(names, key=str.lower)


async def test_ficha_de_uma_conta(app: FastAPI, client: AsyncClient) -> None:
    await seed_content(app, [("lesson", "algoritmos", LESSON)])
    support = await with_role(app, client, "suporte@exemplo.com", "support")
    admin = await with_role(app, client, "admin@exemplo.com", "admin")
    ana = await signup(client, profile={"nickname": "Aninha", "knowledge": "basic", "daily_minutes": 15})
    await send(client, ana, event("lesson_completed", "algoritmos"))
    ana_id = ana["user"]["id"]
    await client.patch(f"{API}/admin/users/{ana_id}", json={"role": "editor"}, headers=bearer(admin))

    response = await client.get(f"{API}/admin/users/{ana_id}", headers=bearer(support))
    assert response.status_code == 200, response.text
    ficha = response.json()
    assert ficha["email"] == "ana@exemplo.com" and ficha["role"] == "editor"
    assert ficha["profile"]["nickname"] == "Aninha" and ficha["onboarded"]
    assert ficha["summary"]["lessons_completed"] == 1
    assert ficha["events_by_type"] == {"lesson_completed": 1}
    assert ficha["recent_events"][0]["ref_id"] == "algoritmos"
    assert ficha["plan_detail"]["plan"] == "free"
    assert [h["action"] for h in ficha["history"]] == ["user.role"]
    assert ficha["terms_version"]
    # Sem a senha nem hashes.
    assert "password_hash" not in ficha and "google_sub" not in ficha

    student = await signup(client, email="bia@exemplo.com", name="Bia")
    denied = await client.get(f"{API}/admin/users/{ana_id}", headers=bearer(student))
    assert denied.status_code == 403
    missing = await client.get(f"{API}/admin/users/{NO_ONE}", headers=bearer(admin))
    assert missing.status_code == 404


async def test_numeros_do_painel(app: FastAPI, client: AsyncClient) -> None:
    await seed_content(app, [("lesson", "algoritmos", LESSON)])
    editor = await with_role(app, client, "editor@exemplo.com", "editor")
    ana = await signup(client, profile={"nickname": "Ana"})
    await signup(client, email="bia@exemplo.com", name="Bia")
    await send(client, ana, event("lesson_completed", "algoritmos"))
    async with app.state.sessionmaker() as session:
        session.add(school_request())
        await session.commit()

    stats = (await client.get(f"{API}/admin/stats", headers=bearer(editor))).json()
    assert stats["users"] == 3
    assert stats["signups"] == {"today": 3, "week": 3, "month": 3}
    assert stats["active_week"] == 1 and stats["ever_active"] == 1
    assert stats["onboarded"] == 1
    assert stats["roles"] == {"editor": 1, "student": 2}
    assert stats["age_groups"] == {"unknown": 3}
    assert stats["open_org_requests"] == 1
    assert stats["plans"] == {}
    assert len(stats["daily"]) == 30
    assert stats["daily"][-1]["signups"] == 3 and stats["daily"][-1]["active"] == 1
    # Voz do app: sem áudios gerados ainda, e a voz padrão (Kokoro, kivo).
    assert stats["speech"]["audios"] == 0 and stats["speech"]["pending"] == 0
    assert stats["speech"]["provider"] == "kokoro" and stats["speech"]["voice"] == "kivo"


async def test_exportar_planilha_so_admin_e_fica_na_auditoria(app: FastAPI, client: AsyncClient) -> None:
    admin = await with_role(app, client, "admin@exemplo.com", "admin")
    support = await with_role(app, client, "suporte@exemplo.com", "support")
    await signup(client, email="ana@exemplo.com", name="=Ana")

    denied = await client.get(f"{API}/admin/users/export.csv", headers=bearer(support))
    assert denied.status_code == 403

    response = await client.get(f"{API}/admin/users/export.csv", headers=bearer(admin))
    assert response.status_code == 200
    assert response.headers["content-type"].startswith("text/csv")
    assert "attachment" in response.headers["content-disposition"]
    rows = list(csv.reader(io.StringIO(response.content.decode("utf-8-sig")), delimiter=";"))
    assert rows[0][:2] == ["nome", "email"]
    assert len(rows) == 4  # cabeçalho + 3 contas
    ana = next(r for r in rows if r[1] == "ana@exemplo.com")
    assert ana[0] == "'=Ana"  # não vira fórmula no Excel

    params = {"action": "user.export"}
    log = (await client.get(f"{API}/admin/audit", params=params, headers=bearer(admin))).json()
    assert log["items"][0]["details"] == {"rows": 3}


async def test_pedidos_de_escolas_e_assinaturas_no_painel(app: FastAPI, client: AsyncClient) -> None:
    admin = await with_role(app, client, "admin@exemplo.com", "admin")
    support = await with_role(app, client, "suporte@exemplo.com", "support")
    async with app.state.sessionmaker() as session:
        row = school_request()
        session.add(row)
        await session.commit()
        request_id = str(row.id)

    url = f"{API}/admin/org-requests/{request_id}"
    assert (await client.patch(url, json={"status": "contacted"}, headers=bearer(support))).status_code == 403
    assert (await client.patch(url, json={"status": "talvez"}, headers=bearer(admin))).status_code == 422
    done = await client.patch(url, json={"status": "contacted"}, headers=bearer(admin))
    assert done.json()["status"] == "contacted"
    listed = (await client.get(f"{API}/admin/org-requests", headers=bearer(support))).json()
    assert listed[0]["status"] == "contacted"
    log = (await client.get(f"{API}/admin/audit", params={"actor": "admin@"}, headers=bearer(admin))).json()
    assert log["items"][0]["action"] == "org.request"

    subs = await client.get(f"{API}/admin/billing/subscriptions", headers=bearer(support))
    assert subs.status_code == 200 and subs.json() == []
