"""Gestão de acessos ao painel: listar a equipe e conceder/mudar/remover acesso por e-mail."""

from fastapi import FastAPI
from httpx import AsyncClient

from support import API, bearer, signup, with_role


async def staff(client: AsyncClient, auth: dict) -> list[dict]:
    response = await client.get(f"{API}/admin/staff", headers=bearer(auth))
    assert response.status_code == 200, response.text
    return response.json()


async def test_lista_a_equipe_e_concede_acesso_por_email(app: FastAPI, client: AsyncClient) -> None:
    owner = await with_role(app, client, "dono@exemplo.com", "owner")
    admin = await with_role(app, client, "admin@exemplo.com", "admin")
    await signup(client, email="bia@exemplo.com", name="Bia")  # aluna comum

    equipe = await staff(client, owner)
    emails = [m["email"] for m in equipe]
    assert "dono@exemplo.com" in emails and "admin@exemplo.com" in emails
    assert "bia@exemplo.com" not in emails  # aluno não tem acesso ao painel
    # O dono vem primeiro e marcado como protegido.
    assert equipe[0]["email"] == "dono@exemplo.com" and equipe[0]["protected"] is True

    # Conceder acesso a uma conta que já existe.
    conceder = await client.post(
        f"{API}/admin/access", json={"email": "bia@exemplo.com", "role": "editor"}, headers=bearer(admin)
    )
    assert conceder.status_code == 200, conceder.text
    assert conceder.json()["role"] == "editor"
    assert "bia@exemplo.com" in [m["email"] for m in await staff(client, admin)]

    # Remover o acesso = voltar para aluno.
    remover = await client.post(
        f"{API}/admin/access", json={"email": "bia@exemplo.com", "role": "student"}, headers=bearer(admin)
    )
    assert remover.status_code == 200
    assert "bia@exemplo.com" not in [m["email"] for m in await staff(client, admin)]


async def test_acesso_protege_dono_conta_propria_e_inexistente(app: FastAPI, client: AsyncClient) -> None:
    await with_role(app, client, "dono@exemplo.com", "owner")
    admin = await with_role(app, client, "admin@exemplo.com", "admin")

    dono = await client.post(
        f"{API}/admin/access", json={"email": "dono@exemplo.com", "role": "support"}, headers=bearer(admin)
    )
    assert dono.status_code == 409

    proprio = await client.post(
        f"{API}/admin/access", json={"email": "admin@exemplo.com", "role": "support"}, headers=bearer(admin)
    )
    assert proprio.status_code == 409

    ninguem = await client.post(
        f"{API}/admin/access", json={"email": "nao@existe.com", "role": "editor"}, headers=bearer(admin)
    )
    assert ninguem.status_code == 404

    # "owner" não é um perfil que a tela aceita conceder.
    virar_dono = await client.post(
        f"{API}/admin/access", json={"email": "admin@exemplo.com", "role": "owner"}, headers=bearer(admin)
    )
    assert virar_dono.status_code == 422


async def test_acessos_so_para_quem_gerencia_perfis(app: FastAPI, client: AsyncClient) -> None:
    support = await with_role(app, client, "suporte@exemplo.com", "support")
    await signup(client, email="bia@exemplo.com", name="Bia")

    listar = await client.get(f"{API}/admin/staff", headers=bearer(support))
    assert listar.status_code == 403
    conceder = await client.post(
        f"{API}/admin/access", json={"email": "bia@exemplo.com", "role": "editor"}, headers=bearer(support)
    )
    assert conceder.status_code == 403
