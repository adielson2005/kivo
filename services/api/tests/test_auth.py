"""Contas e sessões: cadastro, login, tokens, rotação, saída, perfil e permissões."""

import uuid
from datetime import timedelta

from fastapi import FastAPI
from httpx import AsyncClient
from sqlalchemy import func, select, update

from kivo_api.config import Settings
from kivo_api.db import utcnow
from kivo_api.legal import TERMS_VERSION
from kivo_api.models import ProgressEvent, RefreshToken, User
from kivo_api.security import Passwords, create_access_token
from support import API, PASSWORD, bearer, event, login, make_settings, refresh, send, signup

# ── Cadastro ────────────────────────────────────────────────────────


async def test_signup_creates_account_and_session(client: AsyncClient) -> None:
    body = await signup(client, email="  Ana@Exemplo.COM ", name="  Ana ")
    assert body["user"]["email"] == "ana@exemplo.com"
    assert body["user"]["name"] == "Ana"
    assert body["user"]["role"] == "student"
    assert body["tokens"]["token_type"] == "bearer"
    assert body["tokens"]["expires_in"] == 15 * 60

    me = await client.get(f"{API}/me", headers=bearer(body))
    assert me.status_code == 200
    assert me.json()["id"] == body["user"]["id"]


async def test_password_is_stored_only_as_argon2id_hash(app: FastAPI, client: AsyncClient) -> None:
    await signup(client)
    async with app.state.sessionmaker() as session:
        user = await session.scalar(select(User))
    assert user is not None
    assert user.password_hash.startswith("$argon2id$")
    assert PASSWORD not in user.password_hash


async def test_signup_validates_every_field(client: AsyncClient) -> None:
    response = await client.post(
        f"{API}/auth/signup", json={"name": " ", "email": "ana", "password": "12345678"}
    )
    assert response.status_code == 422
    detail = response.json()["detail"]
    assert detail["message"] == "Confira os campos."
    assert detail["errors"] == {
        "name": "Como podemos te chamar?",
        "email": "Falta o @ no e-mail.",
        "password": "Essa senha é muito comum. Escolha outra.",
        "terms": "Para criar a conta, marque que leu e aceita os Termos de Uso e a Política de Privacidade.",
    }


async def test_signup_rejects_taken_email_in_any_case(client: AsyncClient) -> None:
    await signup(client)
    response = await client.post(
        f"{API}/auth/signup",
        json={
            "name": "Outra",
            "email": "ANA@exemplo.com",
            "password": "outra1234",
            "accept_terms": True,
            "terms_version": TERMS_VERSION,
        },
    )
    assert response.status_code == 409
    assert response.json()["detail"]["errors"]["email"] == "Este e-mail já tem conta. Que tal entrar?"


# ── Login ───────────────────────────────────────────────────────────


async def test_login_opens_a_new_session(client: AsyncClient) -> None:
    await signup(client)
    response = await login(client, email=" ANA@exemplo.com")
    assert response.status_code == 200
    body = response.json()
    assert body["user"]["email"] == "ana@exemplo.com"
    assert (await client.get(f"{API}/me", headers=bearer(body))).status_code == 200


async def test_login_does_not_reveal_which_emails_exist(client: AsyncClient) -> None:
    await signup(client)
    wrong_password = await login(client, password="errada123")
    unknown_email = await login(client, email="ninguem@exemplo.com")
    assert wrong_password.status_code == unknown_email.status_code == 401
    assert wrong_password.json() == unknown_email.json()


async def test_login_is_rate_limited(client: AsyncClient, settings: Settings) -> None:
    await signup(client)
    for _ in range(settings.login_max_attempts):
        assert (await login(client, password="errada123")).status_code == 401

    blocked = await login(client)  # bloqueado: nem a senha certa passa até a janela acabar
    assert blocked.status_code == 429
    assert int(blocked.headers["Retry-After"]) > 0
    assert blocked.json()["detail"]["message"].startswith("Muitas tentativas.")

    # Outra conta não é afetada.
    await signup(client, email="bia@exemplo.com", name="Bia")
    assert (await login(client, email="bia@exemplo.com")).status_code == 200


async def test_successful_login_clears_failures(client: AsyncClient, settings: Settings) -> None:
    await signup(client)
    for _ in range(2):
        for _ in range(settings.login_max_attempts - 1):
            assert (await login(client, password="errada123")).status_code == 401
        assert (await login(client)).status_code == 200


async def test_login_upgrades_an_outdated_password_hash(app: FastAPI, client: AsyncClient) -> None:
    await signup(client)
    # Os parâmetros do Argon2 ficaram mais fortes depois que a conta foi criada.
    app.state.passwords = Passwords(make_settings(argon2_time_cost=2))
    assert (await login(client)).status_code == 200
    async with app.state.sessionmaker() as session:
        user = await session.scalar(select(User))
    assert user is not None
    assert ",t=2," in user.password_hash


# ── Token de acesso ─────────────────────────────────────────────────


async def test_protected_routes_need_a_token(client: AsyncClient) -> None:
    missing = await client.get(f"{API}/me")
    assert missing.status_code == 401
    assert missing.headers["WWW-Authenticate"] == "Bearer"

    garbage = await client.get(f"{API}/me", headers={"Authorization": "Bearer nao-e-um-token"})
    assert garbage.status_code == 401


async def test_expired_access_token_is_rejected(client: AsyncClient, settings: Settings) -> None:
    body = await signup(client)
    old = create_access_token(
        uuid.UUID(body["user"]["id"]), "student", settings, now=utcnow() - timedelta(hours=1)
    )
    response = await client.get(f"{API}/me", headers={"Authorization": f"Bearer {old.token}"})
    assert response.status_code == 401


async def test_forged_token_is_rejected(client: AsyncClient) -> None:
    body = await signup(client)
    other_secret = make_settings(jwt_secret="outro-segredo-que-o-servidor-nao-conhece")
    forged = create_access_token(uuid.UUID(body["user"]["id"]), "admin", other_secret)
    response = await client.get(f"{API}/admin/stats", headers={"Authorization": f"Bearer {forged.token}"})
    assert response.status_code == 401


async def test_refresh_token_is_not_an_access_token(client: AsyncClient) -> None:
    body = await signup(client)
    headers = {"Authorization": f"Bearer {body['tokens']['refresh_token']}"}
    assert (await client.get(f"{API}/me", headers=headers)).status_code == 401


# ── Renovação e saída ───────────────────────────────────────────────


async def test_refresh_rotates_the_tokens(client: AsyncClient) -> None:
    body = await signup(client)
    old = body["tokens"]["refresh_token"]
    response = await refresh(client, old)
    assert response.status_code == 200
    pair = response.json()
    assert pair["refresh_token"] != old
    me = await client.get(f"{API}/me", headers={"Authorization": f"Bearer {pair['access_token']}"})
    assert me.status_code == 200


async def age_used_tokens(app: FastAPI, seconds: int) -> None:
    """Faz de conta que os tokens já trocados foram usados `seconds` atrás."""
    async with app.state.sessionmaker() as session:
        await session.execute(
            update(RefreshToken)
            .where(RefreshToken.used_at.is_not(None))
            .values(used_at=utcnow() - timedelta(seconds=seconds))
        )
        await session.commit()


async def test_reused_refresh_token_revokes_the_whole_session(app: FastAPI, client: AsyncClient) -> None:
    body = await signup(client)
    stolen = body["tokens"]["refresh_token"]
    rotated = (await refresh(client, stolen)).json()
    await age_used_tokens(app, 60)

    # O token antigo aparece de novo, bem depois: alguém pode tê-lo copiado.
    assert (await refresh(client, stolen)).status_code == 401
    # Por segurança, o token novo da mesma sessão também deixa de valer.
    assert (await refresh(client, rotated["refresh_token"])).status_code == 401


async def test_near_simultaneous_refreshes_keep_the_session(app: FastAPI, client: AsyncClient) -> None:
    body = await signup(client)
    token = body["tokens"]["refresh_token"]
    # Duas abas renovando quase juntas: as duas ganham um par válido.
    first = await refresh(client, token)
    second = await refresh(client, token)
    assert first.status_code == second.status_code == 200
    assert (await refresh(client, first.json()["refresh_token"])).status_code == 200
    assert (await refresh(client, second.json()["refresh_token"])).status_code == 200

    # A tolerância conta da primeira troca: reusar de novo não estica o prazo.
    await age_used_tokens(app, 31)
    assert (await refresh(client, token)).status_code == 401


async def test_reuse_does_not_end_sessions_on_other_devices(app: FastAPI, client: AsyncClient) -> None:
    await signup(client)
    phone = (await login(client)).json()
    laptop = (await login(client)).json()
    stolen = phone["tokens"]["refresh_token"]
    await refresh(client, stolen)
    await age_used_tokens(app, 60)
    assert (await refresh(client, stolen)).status_code == 401
    assert (await refresh(client, laptop["tokens"]["refresh_token"])).status_code == 200


async def test_expired_refresh_token_is_rejected(app: FastAPI, client: AsyncClient) -> None:
    body = await signup(client)
    async with app.state.sessionmaker() as session:
        await session.execute(update(RefreshToken).values(expires_at=utcnow() - timedelta(seconds=1)))
        await session.commit()
    response = await refresh(client, body["tokens"]["refresh_token"])
    assert response.status_code == 401
    assert response.json()["detail"]["message"] == "Sessão expirada. Entre de novo."


async def test_unknown_refresh_token_is_rejected(client: AsyncClient) -> None:
    assert (await refresh(client, "x" * 64)).status_code == 401


async def test_logout_ends_only_that_session(client: AsyncClient) -> None:
    await signup(client)
    phone = (await login(client)).json()["tokens"]["refresh_token"]
    laptop = (await login(client)).json()["tokens"]["refresh_token"]

    assert (await client.post(f"{API}/auth/logout", json={"refresh_token": phone})).status_code == 204
    assert (await refresh(client, phone)).status_code == 401
    assert (await refresh(client, laptop)).status_code == 200

    # Sair de novo, ou com um token desconhecido, não é erro.
    assert (await client.post(f"{API}/auth/logout", json={"refresh_token": phone})).status_code == 204
    assert (await client.post(f"{API}/auth/logout", json={"refresh_token": "y" * 64})).status_code == 204


# ── Perfil ──────────────────────────────────────────────────────────


async def test_update_profile(client: AsyncClient) -> None:
    body = await signup(client)
    headers = bearer(body)

    response = await client.patch(
        f"{API}/me", json={"name": " Ana Clara ", "age_group": "teens"}, headers=headers
    )
    assert response.status_code == 200
    assert (response.json()["name"], response.json()["age_group"]) == ("Ana Clara", "teens")

    # Campo ausente não muda; null limpa. E-mail não se troca por aqui.
    response = await client.patch(
        f"{API}/me", json={"age_group": None, "email": "outro@exemplo.com"}, headers=headers
    )
    assert response.json()["name"] == "Ana Clara"
    assert response.json()["age_group"] is None
    assert response.json()["email"] == "ana@exemplo.com"

    too_long = await client.patch(f"{API}/me", json={"name": "x" * 25}, headers=headers)
    assert too_long.status_code == 422
    assert too_long.json()["detail"]["errors"] == {"name": "Use até 24 caracteres."}


PROFILE = {
    "nickname": "  Ana   Clara ",
    "knowledge": "basic",
    "goal": "build",
    "interests": ["web", "games", "web"],
    "daily_minutes": 15,
    "diagnosis_score": 3,
}


async def test_new_account_starts_without_onboarding(client: AsyncClient) -> None:
    body = await signup(client)
    assert body["user"]["profile"] is None
    assert body["user"]["onboarded"] is False


async def test_onboarding_is_saved_and_comes_back_on_login(client: AsyncClient) -> None:
    body = await signup(client)
    payload = {**PROFILE, "age_group": "teens"}
    saved = await client.put(f"{API}/me/profile", json=payload, headers=bearer(body))
    assert saved.status_code == 200
    user = saved.json()
    assert user["onboarded"] is True
    assert user["age_group"] == "teens"
    assert user["profile"] == {
        "nickname": "Ana Clara",
        "knowledge": "basic",
        "goal": "build",
        "interests": ["web", "games"],
        "daily_minutes": 15,
        "diagnosis_score": 3,
    }

    # Outro login (outro aparelho, ou depois de sair): as escolhas vêm junto.
    again = (await login(client)).json()["user"]
    assert again["onboarded"] is True
    assert again["profile"] == user["profile"]
    assert again["onboarded_at"] == user["onboarded_at"]


async def test_saving_again_replaces_the_profile_but_keeps_the_first_date(client: AsyncClient) -> None:
    body = await signup(client)
    first = (await client.put(f"{API}/me/profile", json=PROFILE, headers=bearer(body))).json()
    second = await client.put(
        f"{API}/me/profile", json={"knowledge": "pro", "daily_minutes": 30}, headers=bearer(body)
    )
    assert second.json()["profile"]["knowledge"] == "pro"
    assert second.json()["profile"]["interests"] == []
    assert second.json()["onboarded_at"] == first["onboarded_at"]


async def test_signup_can_bring_the_onboarding_done_as_guest(client: AsyncClient) -> None:
    body = await signup(client, profile=PROFILE)
    assert body["user"]["onboarded"] is True
    assert body["user"]["profile"]["nickname"] == "Ana Clara"


async def test_profile_only_accepts_known_choices(client: AsyncClient) -> None:
    body = await signup(client)
    for bad in (
        {"knowledge": "expert"},
        {"interests": ["cooking"]},
        {"daily_minutes": 7},
        {"diagnosis_score": -1},
        {"nickname": "x" * 25},
    ):
        response = await client.put(f"{API}/me/profile", json=bad, headers=bearer(body))
        assert response.status_code == 422, bad
    assert (await client.get(f"{API}/me", headers=bearer(body))).json()["onboarded"] is False
    assert (await client.put(f"{API}/me/profile", json=PROFILE)).status_code == 401


async def test_delete_account_needs_the_password_and_erases_everything(
    app: FastAPI, client: AsyncClient
) -> None:
    body = await signup(client)
    headers = bearer(body)
    await send(client, body, event("lesson_completed", "aula-1"))

    wrong = await client.request("DELETE", f"{API}/me", json={"password": "errada123"}, headers=headers)
    assert wrong.status_code == 403
    assert wrong.json()["detail"]["message"] == "Senha incorreta."

    gone = await client.request("DELETE", f"{API}/me", json={"password": PASSWORD}, headers=headers)
    assert gone.status_code == 204
    assert (await client.get(f"{API}/me", headers=headers)).status_code == 401
    assert (await refresh(client, body["tokens"]["refresh_token"])).status_code == 401
    assert (await login(client)).status_code == 401
    async with app.state.sessionmaker() as session:
        for model in (User, RefreshToken, ProgressEvent):
            assert await session.scalar(select(func.count()).select_from(model)) == 0


async def test_delete_account_is_rate_limited(client: AsyncClient, settings: Settings) -> None:
    body = await signup(client)
    for _ in range(settings.login_max_attempts):
        response = await client.request(
            "DELETE", f"{API}/me", json={"password": "errada123"}, headers=bearer(body)
        )
        assert response.status_code == 403
    response = await client.request("DELETE", f"{API}/me", json={"password": PASSWORD}, headers=bearer(body))
    assert response.status_code == 429


# ── Permissões ──────────────────────────────────────────────────────


async def test_admin_routes_need_a_staff_role(app: FastAPI, client: AsyncClient) -> None:
    body = await signup(client)
    forbidden = await client.get(f"{API}/admin/stats", headers=bearer(body))
    assert forbidden.status_code == 403
    assert (await client.get(f"{API}/me", headers=bearer(body))).json()["permissions"] == []

    # O papel vale a partir do banco, não do que está escrito no token.
    async with app.state.sessionmaker() as session:
        await session.execute(update(User).values(role="admin"))
        await session.commit()
    response = await client.get(f"{API}/admin/stats", headers=bearer(body))
    assert response.status_code == 200
    assert response.json()["users"] == 1
