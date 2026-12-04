"""Perfil dono (owner): acesso exclusivo pelo KIVO_OWNER_EMAIL e proteção no painel."""

from fastapi import FastAPI
from httpx import AsyncClient
from sqlalchemy import select

from kivo_api.main import ensure_owner
from kivo_api.models import User
from support import API, bearer, signup, with_role


async def _role(app: FastAPI, email: str) -> str:
    async with app.state.sessionmaker() as session:
        user = await session.scalar(select(User).where(User.email == email))
        assert user is not None
        return user.role


async def test_owner_email_promove_a_conta_e_rebaixa_outros_donos(
    app: FastAPI, client: AsyncClient
) -> None:
    # Um dono "esquecido" de antes e a conta que deve virar dona agora.
    await with_role(app, client, "antigo@exemplo.com", "owner")
    await signup(client, email="eu@exemplo.com", name="Eu")

    await ensure_owner(app.state.sessionmaker, "eu@exemplo.com")

    assert await _role(app, "eu@exemplo.com") == "owner"
    # Só um e-mail é o dono: o anterior cai para admin.
    assert await _role(app, "antigo@exemplo.com") == "admin"

    # Repetir não muda nada (idempotente).
    await ensure_owner(app.state.sessionmaker, "eu@exemplo.com")
    assert await _role(app, "eu@exemplo.com") == "owner"


async def test_owner_email_sem_conta_nao_quebra(app: FastAPI, client: AsyncClient) -> None:
    # A conta ainda não existe: não promove ninguém e não levanta erro.
    await ensure_owner(app.state.sessionmaker, "aindanao@exemplo.com")
    await signup(client, email="aindanao@exemplo.com", name="Depois")
    assert await _role(app, "aindanao@exemplo.com") == "student"
    # Depois que a conta existe, o próximo start a torna dona.
    await ensure_owner(app.state.sessionmaker, "aindanao@exemplo.com")
    assert await _role(app, "aindanao@exemplo.com") == "owner"


async def test_painel_nao_altera_nem_suspende_o_dono(app: FastAPI, client: AsyncClient) -> None:
    owner = await with_role(app, client, "dono@exemplo.com", "owner")
    admin = await with_role(app, client, "admin@exemplo.com", "admin")
    owner_id = owner["user"]["id"]

    mudar = await client.patch(
        f"{API}/admin/users/{owner_id}", json={"role": "support"}, headers=bearer(admin)
    )
    assert mudar.status_code == 409
    suspender = await client.post(
        f"{API}/admin/users/{owner_id}/suspend", json={"reason": "teste"}, headers=bearer(admin)
    )
    assert suspender.status_code == 409
    liberar = await client.delete(f"{API}/admin/users/{owner_id}/document", headers=bearer(admin))
    assert liberar.status_code == 409
    # O dono continua dono.
    assert await _role(app, "dono@exemplo.com") == "owner"


async def test_painel_nao_cria_outro_dono(app: FastAPI, client: AsyncClient) -> None:
    admin = await with_role(app, client, "admin@exemplo.com", "admin")
    alvo = await signup(client, email="alvo@exemplo.com", name="Alvo")
    alvo_id = alvo["user"]["id"]
    # "owner" não é um perfil que a tela aceita atribuir.
    resposta = await client.patch(
        f"{API}/admin/users/{alvo_id}", json={"role": "owner"}, headers=bearer(admin)
    )
    assert resposta.status_code == 422
    assert await _role(app, "alvo@exemplo.com") == "student"


async def test_dono_e_equipe_nao_precisam_de_cpf(app: FastAPI, client: AsyncClient) -> None:
    owner = await with_role(app, client, "dono@exemplo.com", "owner")
    editor = await with_role(app, client, "editor@exemplo.com", "editor")
    aluno = await signup(client, email="aluno@exemplo.com", name="Aluno")

    for auth in (owner, editor):
        me = await client.get(f"{API}/me", headers=bearer(auth))
        assert me.json()["document_required"] is False
    # Um aluno comum (adolescente/adulto) continua precisando confirmar o CPF.
    me_aluno = await client.get(f"{API}/me", headers=bearer(aluno))
    assert me_aluno.json()["document_required"] is True


async def test_dono_tem_acesso_total(app: FastAPI, client: AsyncClient) -> None:
    owner = await with_role(app, client, "dono@exemplo.com", "owner")
    alvo = await signup(client, email="alvo@exemplo.com", name="Alvo")
    alvo_id = alvo["user"]["id"]
    # O dono pode tudo que o admin pode (aqui: mudar o perfil de outra conta).
    resposta = await client.patch(
        f"{API}/admin/users/{alvo_id}", json={"role": "editor"}, headers=bearer(owner)
    )
    assert resposta.status_code == 200, resposta.text
    assert await _role(app, "alvo@exemplo.com") == "editor"
