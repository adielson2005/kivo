"""Voz do app: áudio gerado na API, guardado e servido com cache."""

import os
from pathlib import Path

import pytest
from fastapi import FastAPI
from httpx import AsyncClient
from sqlalchemy import func, select

from kivo_api.models import SpeechAudio
from kivo_api.routers.speech import SpeechLang
from kivo_api.speech import (
    LANGUAGES,
    MODEL_FILE,
    KokoroEngine,
    SpeechService,
    VoiceSettings,
    breathe,
    cache_key,
    make_speech_engine,
)
from kivo_api.speech_warm import load_texts, part_of, prune, warm
from support import API, make_settings


class FakeEngine:
    """Motor de mentira: devolve um "MP3" com o texto e conta as gerações."""

    voice = "pf_dora"
    speed = 1.0
    model_name = MODEL_FILE

    def __init__(self) -> None:
        self.calls: list[str] = []
        self.langs: list[str] = []

    def load(self) -> None:
        pass

    def synthesize(self, text: str, lang: str = "pt-BR") -> bytes:
        self.calls.append(text)
        self.langs.append(lang)
        return b"ID3" + lang.encode() + text.encode()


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
    assert status.json() == {
        "available": False,
        "voice": None,
        "max_chars": 300,
        "languages": [],
        "generates": True,
    }


async def test_status_tells_the_app_the_voice_is_on(client: AsyncClient, engine: FakeEngine) -> None:
    status = await client.get(f"{API}/speech/status")
    assert status.json() == {
        "available": True,
        "voice": "pf_dora",
        "max_chars": 300,
        "languages": ["pt-BR", "en-US", "es-ES", "fr-FR", "zh-CN"],
        "generates": True,
    }


async def test_generates_once_and_then_serves_from_cache(
    app: FastAPI, client: AsyncClient, engine: FakeEngine
) -> None:
    first = await client.get(f"{API}/speech", params={"text": "  Algoritmo é   uma receita. "})
    assert first.status_code == 200
    assert first.headers["content-type"] == "audio/mpeg"
    assert first.content == "ID3pt-BRAlgoritmo é uma receita.".encode()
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


async def test_same_voice_in_every_language(app: FastAPI, client: AsyncClient, engine: FakeEngine) -> None:
    """A Dora lê tudo: o idioma muda só a pronúncia, e cada idioma tem o seu áudio guardado."""
    pt = await client.get(f"{API}/speech", params={"text": "Algoritmo"})
    en = await client.get(f"{API}/speech", params={"text": "Algoritmo", "lang": "en-US"})
    assert pt.status_code == en.status_code == 200
    assert pt.content != en.content
    assert pt.headers["etag"] != en.headers["etag"]
    assert engine.langs == ["pt-BR", "en-US"]
    again = await client.get(f"{API}/speech", params={"text": "Algoritmo", "lang": "en-US"})
    assert again.content == en.content
    assert len(engine.calls) == 2
    async with app.state.sessionmaker() as session:
        assert await session.scalar(select(func.count()).select_from(SpeechAudio)) == 2

    assert (await client.get(f"{API}/speech", params={"text": "Hi", "lang": "de-DE"})).status_code == 422
    assert len(engine.calls) == 2


def test_cache_key_follows_voice_speed_model_and_language() -> None:
    """Trocou a voz, a velocidade ou o modelo: é outro áudio (gerado de novo)."""
    fake = FakeEngine()
    key = cache_key(fake, "Olá")
    assert key == cache_key(fake, "Olá", "pt-BR") == cache_key(VoiceSettings("pf_dora", 1.0), "Olá")
    assert cache_key(fake, "Olá", "en-US") != key
    assert cache_key(VoiceSettings("pf_dora", 1.1), "Olá") != key
    assert cache_key(VoiceSettings("pf_dora", 1.0, "kokoro-v1.0.int8.onnx"), "Olá") != key
    assert cache_key(VoiceSettings("pm_alex", 1.0), "Olá") != key


def test_each_sentence_ends_with_a_breath() -> None:
    """Silêncio das pontas cortado: começo curto e uma pausa de fim de frase."""
    import numpy as np

    rate = 1000
    voice = np.full(500, 0.5, dtype=np.float32)
    raw = np.concatenate([np.zeros(200, dtype=np.float32), voice, np.zeros(40, dtype=np.float32)])
    out = breathe(raw, rate)
    assert len(out) == 30 + 500 + 200
    assert not out[:30].any() and out[30:530].all() and not out[530:].any()
    silent = np.zeros(100, dtype=np.float32)
    assert breathe(silent, rate) is silent


def test_route_accepts_exactly_the_languages_the_engine_reads() -> None:
    assert set(SpeechLang.__args__) == set(LANGUAGES)


async def test_ready_audio_only_serves_what_is_stored(app: FastAPI, client: AsyncClient) -> None:
    """Plano gratuito: o servidor não gera voz; entrega o que speech_warm guardou antes."""
    app.state.speech = SpeechService(None, VoiceSettings("pf_dora", 1.0), generates=False)
    status = await client.get(f"{API}/speech/status")
    assert status.json()["available"] is True
    assert status.json()["generates"] is False
    assert status.json()["voice"] == "pf_dora"

    missing = await client.get(f"{API}/speech", params={"text": "Ainda sem áudio."})
    assert missing.status_code == 404
    assert "immutable" not in missing.headers.get("cache-control", "")

    fake = FakeEngine()
    texts = [("pt-BR", "Ainda  sem áudio."), ("en-US", "Hello")]
    result = await warm(app.state.sessionmaker, fake, texts, 300)
    assert (result.generated, result.already, result.invalid) == (2, 0, 0)
    served = await client.get(f"{API}/speech", params={"text": "Ainda sem áudio."})
    assert served.status_code == 200
    assert served.content == "ID3pt-BRAinda sem áudio.".encode()
    english = await client.get(f"{API}/speech", params={"text": "Hello", "lang": "en-US"})
    assert english.content == b"ID3en-USHello"


async def test_warm_only_generates_what_is_missing(app: FastAPI, tmp_path: Path) -> None:
    fake = FakeEngine()
    texts = [("pt-BR", "Um."), ("pt-BR", "Um."), ("pt-BR", "Dois."), ("de-DE", "Hallo"), ("pt-BR", "a" * 301)]
    first = await warm(app.state.sessionmaker, fake, texts, 300)
    assert (first.generated, first.already, first.invalid) == (2, 0, 2)
    again = await warm(app.state.sessionmaker, fake, [*texts, ("pt-BR", "Três.")], 300)
    assert (again.generated, again.already) == (1, 2)
    assert fake.calls == ["Um.", "Dois.", "Três."]

    path = tmp_path / "falas.json"
    path.write_text('[{"lang": "en-US", "text": "Hi"}, {"text": "Oi"}]', encoding="utf-8")
    assert load_texts(path) == [("en-US", "Hi"), ("pt-BR", "Oi")]


async def test_clean_removes_only_audio_off_the_list(app: FastAPI) -> None:
    """Depois de trocar a voz, o áudio antigo sai do banco; o da lista fica."""
    old = FakeEngine()
    old.speed = 1.0
    await warm(app.state.sessionmaker, old, [("pt-BR", "Um."), ("pt-BR", "Dois.")], 300)
    new = VoiceSettings("pf_dora", 1.1)
    fresh = FakeEngine()
    fresh.speed = 1.1
    await warm(app.state.sessionmaker, fresh, [("pt-BR", "Um.")], 300)

    assert await prune(app.state.sessionmaker, new, [], 300) == 0  # lista vazia: não apaga nada
    assert await prune(app.state.sessionmaker, new, [("pt-BR", "Um.")], 300) == 2
    async with app.state.sessionmaker() as session:
        keys = set(await session.scalars(select(SpeechAudio.key)))
    assert keys == {cache_key(new, "Um.")}


def test_parts_split_the_list_without_gaps() -> None:
    texts = [("pt-BR", str(i)) for i in range(10)]
    parts = [part_of(texts, k, 4) for k in range(1, 5)]
    assert sorted(x for p in parts for x in p) == sorted(texts)
    assert parts[0] == [("pt-BR", "0"), ("pt-BR", "4"), ("pt-BR", "8")]
    with pytest.raises(ValueError):
        part_of(texts, 5, 4)


async def test_warm_skips_what_another_machine_stored_meanwhile(app: FastAPI) -> None:
    """Duas partes podem guardar o mesmo áudio ao mesmo tempo: a segunda pula, sem erro."""
    from kivo_api.models import SpeechAudio as Row
    from kivo_api.speech_warm import _store

    row = Row(key="k1", voice="pf_dora", text="Um.", audio=b"ID3")
    await _store(app.state.sessionmaker, [row])
    again = [
        Row(key="k1", voice="pf_dora", text="Um.", audio=b"ID3"),
        Row(key="k2", voice="pf_dora", text="Dois.", audio=b"ID3"),
    ]
    await _store(app.state.sessionmaker, again)
    async with app.state.sessionmaker() as session:
        assert await session.scalar(select(func.count()).select_from(SpeechAudio)) == 2


def test_ready_audio_only_does_not_load_the_model(tmp_path: Path) -> None:
    service = SpeechService.from_settings(make_settings(tts_model_dir=tmp_path, tts_generate=False))
    assert service.engine is None
    assert service.available
    assert SpeechService.from_settings(make_settings()).available is False


def test_engine_needs_the_model_files(tmp_path: Path) -> None:
    assert make_speech_engine(make_settings()) is None
    assert make_speech_engine(make_settings(tts_model_dir=tmp_path)) is None  # pasta sem o modelo
    with pytest.raises(FileNotFoundError, match=r"kokoro-v1.0.fp16.onnx"):
        KokoroEngine(tmp_path, "pm_alex", 1.0)


MODEL_DIR = os.environ.get("KIVO_TEST_TTS_MODEL_DIR")


@pytest.mark.skipif(not MODEL_DIR, reason="defina KIVO_TEST_TTS_MODEL_DIR com o modelo Kokoro")
def test_real_voice_speaks_portuguese_as_mp3() -> None:
    engine = KokoroEngine(Path(str(MODEL_DIR)), "pf_dora", 1.0)
    audio = engine.synthesize("Olá! Um algoritmo é uma receita de passos.")
    # MP3: começa com a etiqueta ID3 ou com o sincronismo de quadro (0xFFE).
    assert audio[:3] == b"ID3" or (audio[0] == 0xFF and audio[1] & 0xE0 == 0xE0)
    assert len(audio) > 5_000


@pytest.mark.skipif(not MODEL_DIR, reason="defina KIVO_TEST_TTS_MODEL_DIR com o modelo Kokoro")
@pytest.mark.parametrize("lang", ["en-US", "es-ES", "fr-FR", "zh-CN"])
def test_real_voice_reads_every_app_language(lang: str) -> None:
    engine = KokoroEngine(Path(str(MODEL_DIR)), "pf_dora", 1.0)
    text = {"en-US": "Algorithm", "es-ES": "Algoritmo", "fr-FR": "Algorithme", "zh-CN": "算法"}[lang]
    assert len(engine.synthesize(text, lang)) > 1_000
