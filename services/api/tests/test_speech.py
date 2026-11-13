"""Voz do app: áudio gerado na API, guardado e servido com cache."""

import os
from pathlib import Path

import pytest
from fastapi import FastAPI
from httpx import AsyncClient
from sqlalchemy import func, select

from kivo_api.models import SpeechAudio
from kivo_api.speech import KokoroEngine, make_speech_engine
from support import API, make_settings


class FakeEngine:
    """Motor de mentira: devolve um "MP3" com o texto e conta as gerações."""

    voice = "pm_alex"
    speed = 1.0

    def __init__(self) -> None:
        self.calls: list[str] = []

    def load(self) -> None:
        pass

    def synthesize(self, text: str) -> bytes:
        self.calls.append(text)
        return b"ID3" + text.encode()


@pytest.fixture
def engine(app: FastAPI) -> FakeEngine:
    fake = FakeEngine()
    app.state.speech.engine = fake
    return fake


async def test_without_the_model_the_app_falls_back(client: AsyncClient) -> None:
    response = await client.get(f"{API}/speech", params={"text": "Olá"})
    assert response.status_code == 503
    assert response.json()["detail"]["message"] == "Voz do servidor desligada."
    status = await client.get(f"{API}/speech/status")
    assert status.json() == {"available": False, "voice": None, "max_chars": 300}


async def test_status_tells_the_app_the_voice_is_on(client: AsyncClient, engine: FakeEngine) -> None:
    status = await client.get(f"{API}/speech/status")
    assert status.json() == {"available": True, "voice": "pm_alex", "max_chars": 300}


async def test_generates_once_and_then_serves_from_cache(
    app: FastAPI, client: AsyncClient, engine: FakeEngine
) -> None:
    first = await client.get(f"{API}/speech", params={"text": "  Algoritmo é   uma receita. "})
    assert first.status_code == 200
    assert first.headers["content-type"] == "audio/mpeg"
    assert first.content == "ID3Algoritmo é uma receita.".encode()
    # O mesmo texto é sempre o mesmo áudio: pode ficar no aparelho para sempre.
    assert first.headers["cache-control"] == "public, max-age=31536000, immutable"

    again = await client.get(f"{API}/speech", params={"text": "Algoritmo é uma receita."})
    assert again.content == first.content
    assert engine.calls == ["Algoritmo é uma receita."]  # espaços a mais não geram outro áudio

    async with app.state.sessionmaker() as session:
        assert await session.scalar(select(func.count()).select_from(SpeechAudio)) == 1

    unchanged = await client.get(
        f"{API}/speech",
        params={"text": "Algoritmo é uma receita."},
        headers={"If-None-Match": first.headers["etag"]},
    )
    assert unchanged.status_code == 304


async def test_rejects_empty_or_too_long_text(client: AsyncClient, engine: FakeEngine) -> None:
    assert (await client.get(f"{API}/speech", params={"text": "   "})).status_code == 422
    assert (await client.get(f"{API}/speech", params={"text": "a" * 301})).status_code == 422
    assert (await client.get(f"{API}/speech")).status_code == 422
    assert engine.calls == []


async def test_new_text_is_rate_limited_but_cached_text_is_not(
    app: FastAPI, client: AsyncClient, engine: FakeEngine
) -> None:
    app.state.speech_limiter.max_attempts = 2
    for text in ("um", "dois"):
        assert (await client.get(f"{API}/speech", params={"text": text})).status_code == 200
    blocked = await client.get(f"{API}/speech", params={"text": "três"})
    assert blocked.status_code == 429
    assert "Retry-After" in blocked.headers
    # O que já foi gerado continua saindo.
    assert (await client.get(f"{API}/speech", params={"text": "um"})).status_code == 200


def test_engine_needs_the_model_files(tmp_path: Path) -> None:
    assert make_speech_engine(make_settings()) is None
    assert make_speech_engine(make_settings(tts_model_dir=tmp_path)) is None  # pasta sem o modelo
    with pytest.raises(FileNotFoundError, match=r"kokoro-v1.0.int8.onnx"):
        KokoroEngine(tmp_path, "pm_alex", 1.0)


MODEL_DIR = os.environ.get("KIVO_TEST_TTS_MODEL_DIR")


@pytest.mark.skipif(not MODEL_DIR, reason="defina KIVO_TEST_TTS_MODEL_DIR com o modelo Kokoro")
def test_real_voice_speaks_portuguese_as_mp3() -> None:
    engine = KokoroEngine(Path(str(MODEL_DIR)), "pm_alex", 1.0)
    audio = engine.synthesize("Olá! Um algoritmo é uma receita de passos.")
    # MP3: começa com a etiqueta ID3 ou com o sincronismo de quadro (0xFFE).
    assert audio[:3] == b"ID3" or (audio[0] == 0xFF and audio[1] & 0xE0 == 0xE0)
    assert len(audio) > 5_000
