"""LGPD: consentimento no cadastro, responsável para crianças, dados guardados na conta e exportação."""

import re
from pathlib import Path

from httpx import AsyncClient

from kivo_api.legal import TERMS_VERSION
from support import API, PASSWORD, bearer, event, login, send, signup

APP_LEGAL = Path(__file__).resolve().parents[3] / "apps" / "mobile" / "src" / "content" / "legal.ts"

BASE = {"name": "Ana", "email": "ana@exemplo.com", "password": PASSWORD}
PREFERENCES = {
    "theme": "dark",
    "reduce_motion": True,
    "haptics": False,
    "sounds": False,
    "notifications": False,
    "competition": False,
    "term_language": "fr",
    "reading_scale": 1.3,
    "easy_reading": True,
    "voice_speed": 0.85,
}
LIBRARY = {
    "saved_professions": ["dev-backend"],
    "favorite_lessons": ["algoritmos", "algoritmos"],
    "favorite_terms": ["api"],
    "term_history": ["api", "bug"],
}


def test_app_and_server_use_the_same_terms_version() -> None:
    """Se só um lado mudar a versão, o app pediria um aceite que o servidor recusa."""
    text = APP_LEGAL.read_text(encoding="utf-8")
    found = re.search(r"TERMS_VERSION = '([^']+)'", text)
    assert found, "apps/mobile/src/content/legal.ts precisa exportar TERMS_VERSION"
    assert found.group(1) == TERMS_VERSION


async def test_signup_needs_the_box_checked_with_the_current_version(client: AsyncClient) -> None:
    unchecked = await client.post(f"{API}/auth/signup", json=BASE)
    assert unchecked.status_code == 422
    assert "Termos de Uso" in unchecked.json()["detail"]["errors"]["terms"]

    old = await client.post(
        f"{API}/auth/signup", json={**BASE, "accept_terms": True, "terms_version": "2020-01-01"}
    )
    assert old.status_code == 422

    body = await signup(client)
    assert body["user"]["terms_version"] == TERMS_VERSION
    assert body["user"]["terms_accepted_at"] is not None
    assert body["user"]["guardian_consent_at"] is None


async def test_children_need_a_guardian(client: AsyncClient) -> None:
    payload = {**BASE, "accept_terms": True, "terms_version": TERMS_VERSION, "age_group": "kids"}
    refused = await client.post(f"{API}/auth/signup", json=payload)
    assert refused.status_code == 422
    assert "responsável" in refused.json()["detail"]["errors"]["guardian_consent"]

    ok = await client.post(f"{API}/auth/signup", json={**payload, "guardian_consent": True})
    assert ok.status_code == 201
    assert ok.json()["user"]["guardian_consent_at"] is not None


async def test_choosing_kids_in_onboarding_needs_a_guardian_once(client: AsyncClient) -> None:
    headers = bearer(await signup(client))
    refused = await client.put(f"{API}/me/profile", json={"age_group": "kids"}, headers=headers)
    assert refused.status_code == 422
    assert "guardian_consent" in refused.json()["detail"]["errors"]

    ok = await client.put(
        f"{API}/me/profile", json={"age_group": "kids", "guardian_consent": True}, headers=headers
    )
    assert ok.json()["guardian_consent_at"] is not None
    # Já autorizado: mudar o perfil depois não pede de novo.
    again = await client.put(
        f"{API}/me/profile", json={"age_group": "kids", "daily_minutes": 5}, headers=headers
    )
    assert again.status_code == 200


async def test_preferences_and_library_are_saved_and_come_back_on_login(client: AsyncClient) -> None:
    headers = bearer(await signup(client))
    assert (await client.put(f"{API}/me/preferences", json=PREFERENCES, headers=headers)).status_code == 204
    assert (await client.put(f"{API}/me/library", json=LIBRARY, headers=headers)).status_code == 204

    user = (await login(client)).json()["user"]
    assert user["preferences"] == PREFERENCES
    assert user["library"]["favorite_lessons"] == ["algoritmos"]  # repetido sai
    assert user["library"]["term_history"] == ["api", "bug"]


async def test_signup_can_bring_what_the_guest_already_had(client: AsyncClient) -> None:
    body = await client.post(
        f"{API}/auth/signup",
        json={
            **BASE,
            "accept_terms": True,
            "terms_version": TERMS_VERSION,
            "preferences": PREFERENCES,
            "library": LIBRARY,
        },
    )
    assert body.json()["user"]["preferences"]["theme"] == "dark"
    assert body.json()["user"]["library"]["favorite_terms"] == ["api"]


async def test_preferences_and_library_only_take_known_values(client: AsyncClient) -> None:
    headers = bearer(await signup(client))
    for bad in ({"theme": "neon"}, {"reading_scale": 2}, {"voice_speed": 3}, {"term_language": "de"}):
        response = await client.put(f"{API}/me/preferences", json=bad, headers=headers)
        assert response.status_code == 422, bad
    for bad in ({"favorite_terms": ["<script>"]}, {"term_history": ["a"] * 31}):
        response = await client.put(f"{API}/me/library", json=bad, headers=headers)
        assert response.status_code == 422, bad
    assert (await client.put(f"{API}/me/library", json=LIBRARY)).status_code == 401


async def test_accepting_a_new_version(client: AsyncClient) -> None:
    headers = bearer(await signup(client))
    stale = await client.post(f"{API}/me/consent", json={"terms_version": "2020-01-01"}, headers=headers)
    assert stale.status_code == 409
    ok = await client.post(f"{API}/me/consent", json={"terms_version": TERMS_VERSION}, headers=headers)
    assert ok.json()["terms_version"] == TERMS_VERSION


async def test_export_has_everything_but_the_password(client: AsyncClient) -> None:
    auth = await signup(client)
    headers = bearer(auth)
    await client.put(f"{API}/me/preferences", json=PREFERENCES, headers=headers)
    await client.put(f"{API}/me/library", json=LIBRARY, headers=headers)
    await send(client, auth, event("term_viewed", "api"))

    response = await client.get(f"{API}/me/export", headers=headers)
    assert response.status_code == 200
    assert "kivo-lab-meus-dados.json" in response.headers["content-disposition"]
    data = response.json()
    assert data["conta"]["email"] == "ana@exemplo.com"
    assert data["consentimentos"]["termos_versao"] == TERMS_VERSION
    assert data["preferencias"]["theme"] == "dark"
    assert data["biblioteca"]["favorite_terms"] == ["api"]
    assert [e["tipo"] for e in data["progresso"]] == ["term_viewed"]
    assert len(data["sessoes_abertas"]) == 1
    assert PASSWORD not in response.text
    assert "argon2" not in response.text
    assert (await client.get(f"{API}/me/export")).status_code == 401


async def test_meta_tells_the_app_the_versions(client: AsyncClient) -> None:
    meta = (await client.get(f"{API}/meta")).json()
    assert meta["terms_version"] == TERMS_VERSION
    assert meta["speech_available"] is False
