"""Editar o perfil: nome, nome de usuário (@), "sobre você" e foto."""

import base64
import io

from httpx import AsyncClient
from PIL import Image

from kivo_api.legal import TERMS_VERSION
from kivo_api.validation import username_error
from support import API, PASSWORD, bearer, signup


def photo(fmt: str = "JPEG", size: tuple[int, int] = (800, 600), exif: bool = False) -> str:
    image = Image.new("RGB", size, (255, 122, 47))
    out = io.BytesIO()
    if exif:
        meta = Image.Exif()
        meta[0x010F] = "Celular da Ana"  # Make
        meta[0x0132] = "2026:11:18 10:00:00"  # DateTime
        image.save(out, format=fmt, exif=meta)
    else:
        image.save(out, format=fmt)
    return base64.b64encode(out.getvalue()).decode("ascii")


def test_username_rules() -> None:
    assert username_error("ana.souza") is None
    assert username_error("@Ana_2026") is None  # @ e maiúsculas são normalizados
    assert username_error("an") == "Use pelo menos 3 caracteres."
    assert username_error("a" * 21) == "Use até 20 caracteres."
    assert username_error("ana souza") is not None
    assert username_error("joão") is not None
    assert username_error(".ana") is not None
    assert username_error("ana..souza") == "Não repita ponto ou _ seguidos."
    assert username_error("admin") == "Esse nome de usuário é reservado. Escolha outro."


async def test_edit_name_username_and_bio(client: AsyncClient) -> None:
    auth = await signup(client)
    headers = bearer(auth)
    assert auth["user"]["username"] is None
    assert auth["user"]["avatar_version"] is None

    response = await client.patch(
        f"{API}/me",
        json={"name": " Ana Souza ", "username": "@Ana.Souza", "bio": "  Aprendendo Python.  "},
        headers=headers,
    )
    assert response.status_code == 200, response.text
    user = response.json()
    assert (user["name"], user["username"], user["bio"]) == ("Ana Souza", "ana.souza", "Aprendendo Python.")

    # Só muda o que veio no pedido; null (ou vazio) apaga.
    response = await client.patch(f"{API}/me", json={"bio": ""}, headers=headers)
    assert response.json()["bio"] is None
    assert response.json()["username"] == "ana.souza"
    response = await client.patch(f"{API}/me", json={"username": None}, headers=headers)
    assert response.json()["username"] is None


async def test_username_is_unique_ignoring_case(client: AsyncClient) -> None:
    ana = bearer(await signup(client))
    bia = bearer(await signup(client, email="bia@exemplo.com", name="Bia"))
    assert (await client.patch(f"{API}/me", json={"username": "kivo.fa"}, headers=ana)).status_code == 200

    taken = await client.patch(f"{API}/me", json={"username": "Kivo.Fa"}, headers=bia)
    assert taken.status_code == 422
    assert "já está em uso" in taken.json()["detail"]["errors"]["username"]

    # O dono pode mandar o mesmo nome de novo.
    assert (await client.patch(f"{API}/me", json={"username": "kivo.fa"}, headers=ana)).status_code == 200


async def test_invalid_fields_come_back_per_field(client: AsyncClient) -> None:
    headers = bearer(await signup(client))
    response = await client.patch(
        f"{API}/me", json={"name": "", "username": "a b", "bio": "x" * 161}, headers=headers
    )
    assert response.status_code == 422
    errors = response.json()["detail"]["errors"]
    assert set(errors) == {"name", "username", "bio"}
    # Nada mudou.
    me = (await client.get(f"{API}/me", headers=headers)).json()
    assert (me["name"], me["username"], me["bio"]) == ("Ana", None, None)


async def test_photo_is_redone_square_small_and_without_metadata(client: AsyncClient) -> None:
    headers = bearer(await signup(client))
    response = await client.put(f"{API}/me/avatar", json={"image": photo(exif=True)}, headers=headers)
    assert response.status_code == 200, response.text
    body = response.json()
    assert body["image"].startswith("data:image/jpeg;base64,")
    version = body["avatar_version"]

    me = (await client.get(f"{API}/me", headers=headers)).json()
    assert me["avatar_version"] == version

    stored = await client.get(f"{API}/me/avatar", headers=headers)
    assert stored.status_code == 200
    assert stored.headers["content-type"] == "image/jpeg"
    with Image.open(io.BytesIO(stored.content)) as image:
        assert image.format == "JPEG"
        assert image.size == (320, 320)
        assert len(image.getexif()) == 0

    # PNG também serve; a versão muda a cada foto nova.
    again = await client.put(
        f"{API}/me/avatar", json={"image": "data:image/png;base64," + photo("PNG")}, headers=headers
    )
    assert again.status_code == 200
    assert again.json()["avatar_version"] != version

    assert (await client.delete(f"{API}/me/avatar", headers=headers)).status_code == 204
    assert (await client.get(f"{API}/me", headers=headers)).json()["avatar_version"] is None
    assert (await client.get(f"{API}/me/avatar", headers=headers)).status_code == 404


async def test_photo_that_is_not_an_image_is_refused(client: AsyncClient) -> None:
    headers = bearer(await signup(client))
    for image in (
        base64.b64encode(b"<svg xmlns='http://www.w3.org/2000/svg'></svg>" * 4).decode(),
        "isto não é base64!!!!!!!",
        photo(size=(40, 40)),
    ):
        response = await client.put(f"{API}/me/avatar", json={"image": image}, headers=headers)
        assert response.status_code == 422, image[:20]
        assert response.json()["detail"]["errors"]["image"]


async def test_children_have_no_photo_and_no_bio(client: AsyncClient) -> None:
    payload = {
        "name": "Leo",
        "email": "leo@exemplo.com",
        "password": PASSWORD,
        "accept_terms": True,
        "terms_version": TERMS_VERSION,
        "age_group": "kids",
        "guardian_consent": True,
    }
    response = await client.post(f"{API}/auth/signup", json=payload)
    assert response.status_code == 201, response.text
    headers = bearer(response.json())

    refused = await client.put(f"{API}/me/avatar", json={"image": photo()}, headers=headers)
    assert refused.status_code == 403
    bio = await client.patch(f"{API}/me", json={"bio": "Tenho 9 anos"}, headers=headers)
    assert bio.status_code == 422
    # O nome de usuário pode.
    ok = await client.patch(f"{API}/me", json={"username": "leo.coder"}, headers=headers)
    assert ok.status_code == 200


async def test_switching_to_kids_drops_photo_and_bio(client: AsyncClient) -> None:
    headers = bearer(await signup(client))
    await client.patch(f"{API}/me", json={"bio": "Oi"}, headers=headers)
    await client.put(f"{API}/me/avatar", json={"image": photo()}, headers=headers)
    response = await client.put(
        f"{API}/me/profile", json={"age_group": "kids", "guardian_consent": True}, headers=headers
    )
    assert response.status_code == 200, response.text
    assert response.json()["bio"] is None
    assert response.json()["avatar_version"] is None
    assert (await client.get(f"{API}/me/avatar", headers=headers)).status_code == 404


async def test_export_and_delete_include_the_photo(client: AsyncClient) -> None:
    headers = bearer(await signup(client))
    await client.patch(f"{API}/me", json={"username": "ana.dev", "bio": "Oi"}, headers=headers)
    await client.put(f"{API}/me/avatar", json={"image": photo()}, headers=headers)

    data = (await client.get(f"{API}/me/export", headers=headers)).json()
    assert data["conta"]["username"] == "ana.dev"
    assert data["conta"]["bio"] == "Oi"
    assert data["foto"].startswith("data:image/jpeg;base64,")

    deleted = await client.request("DELETE", f"{API}/me", json={"password": PASSWORD}, headers=headers)
    assert deleted.status_code == 204
    # O nome de usuário fica livre de novo.
    other = bearer(await signup(client, email="nova@exemplo.com"))
    assert (await client.patch(f"{API}/me", json={"username": "ana.dev"}, headers=other)).status_code == 200
