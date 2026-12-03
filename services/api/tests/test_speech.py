"""Voz do app: áudio gerado na API, guardado e servido com cache."""

import os
from pathlib import Path

import pytest
from fastapi import FastAPI
from httpx import AsyncClient
from sqlalchemy import func, select

from kivo_api.lipsync import mouth_cues, mouth_from_audio, smooth, to_cues, vowel_shape
from kivo_api.models import SpeechAudio
from kivo_api.routers.speech import SpeechLang
from kivo_api.speech import (
    LANGUAGES,
    MODEL_FILE,
    ElevenLabsEngine,
    KokoroEngine,
    SpeechService,
    Timbre,
    VoiceSettings,
    _stress_from_end,
    ask,
    breathe,
    build_engine,
    cache_key,
    el_model_name,
    el_payload,
    make_speech_engine,
    reshape,
    voice_identity,
    voice_tag,
    voice_version,
    yes_no_question,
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
        "version": None,
    }


async def test_status_tells_the_app_the_voice_is_on(client: AsyncClient, engine: FakeEngine) -> None:
    status = await client.get(f"{API}/speech/status")
    assert status.json() == {
        "available": True,
        "voice": "pf_dora",
        "max_chars": 300,
        "languages": ["pt-BR", "en-US", "es-ES", "fr-FR", "zh-CN"],
        "generates": True,
        "version": voice_version(engine),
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
    # O jeito de ler (pausas, entonação) também está na chave: mudou, gera de novo.
    with pytest.MonkeyPatch.context() as mp:
        mp.setattr("kivo_api.speech.STYLE", "outro")
        assert cache_key(fake, "Olá") != key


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


def test_only_yes_no_questions_go_up() -> None:
    """Sobe só a pergunta de sim ou não; a pergunta aberta e a de escolha descem, como na fala."""
    assert yes_no_question("Vai chover?")
    assert yes_no_question("Você já usou um algoritmo hoje?")
    assert yes_no_question("Leia o código. O valor muda depois da segunda linha?")
    assert not yes_no_question("O que este código mostra na tela?")
    assert not yes_no_question("Depois destas duas linhas, quanto vale pontos?")
    assert not yes_no_question("Verdadeiro ou falso?")
    assert not yes_no_question("Por que isso acontece?")
    assert not yes_no_question("Vai chover.")
    # Uma pergunta aberta antes não conta: vale a frase que termina em "?".
    assert yes_no_question("Qual é a regra? Ela vale aqui?")


def test_stressed_syllable_follows_portuguese_rules() -> None:
    """(sílabas, tônica contada do fim): oxítonas, paroxítonas e acentuadas."""
    assert _stress_from_end("chover") == (2, 1)
    assert _stress_from_end("hoje") == (2, 2)
    assert _stress_from_end("algoritmo") == (4, 2)
    assert _stress_from_end("lâmpada") == (3, 3)
    assert _stress_from_end("você") == (2, 1)
    assert _stress_from_end("aqui") == (2, 1)
    assert _stress_from_end("x") == (1, 1)


def test_question_rises_at_the_end() -> None:
    """Uma frase que desce no fim (como o modelo lê tudo) passa a subir na pergunta."""
    import numpy as np
    import parselmouth

    rate = 16000
    t = np.arange(int(1.2 * rate)) / rate
    f0 = 230 - 60 * t / t[-1]  # desce de 230 Hz para 170 Hz, como uma afirmação
    wave = (0.3 * np.sign(np.sin(2 * np.pi * np.cumsum(f0) / rate))).astype(np.float32)

    def end_pitch(samples: np.ndarray) -> float:
        pitch = parselmouth.Sound(samples.astype(np.float64), rate).to_pitch(pitch_floor=120)
        hz = pitch.selected_array["frequency"]
        return float(np.median(hz[hz > 0][-8:]))

    out = ask(wave, rate, "Vai chover?")
    assert out.dtype == wave.dtype
    assert abs(len(out) - len(wave)) < rate * 0.05  # mesmo ritmo
    assert end_pitch(out) > 1.5 * end_pitch(wave)
    # Silêncio (nada para entoar): volta como veio.
    silent = np.zeros(rate, dtype=np.float32)
    assert ask(silent, rate, "Vai chover?") is silent


def test_route_accepts_exactly_the_languages_the_engine_reads() -> None:
    assert set(SpeechLang.__args__) == set(LANGUAGES)


async def test_ready_audio_only_serves_what_is_stored(app: FastAPI, client: AsyncClient) -> None:
    """Plano gratuito: o servidor não gera voz; entrega o que speech_warm guardou antes."""
    app.state.speech = SpeechService(None, VoiceSettings("pf_dora", 1.0), generates=False)
    status = await client.get(f"{API}/speech/status")
    assert status.json()["available"] is True
    assert status.json()["generates"] is False
    assert status.json()["voice"] == "pf_dora"
    # A versão da voz vai no endereço de cada áudio: mudou o som, muda o endereço.
    version = status.json()["version"]
    assert version == voice_version(VoiceSettings("pf_dora", 1.0))
    assert version != voice_version(VoiceSettings("pf_dora", 1.1))
    with pytest.MonkeyPatch.context() as mp:
        mp.setattr("kivo_api.speech.STYLE", "outro")
        assert voice_version(VoiceSettings("pf_dora", 1.0)) != version

    missing = await client.get(f"{API}/speech", params={"text": "Ainda sem áudio.", "v": version})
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


async def test_while_the_new_style_is_generated_the_old_audio_still_plays(
    app: FastAPI, client: AsyncClient
) -> None:
    """Voz nova: até a ação gerar o áudio novo, a frase sai na voz anterior (sem cache)."""
    voice = VoiceSettings("kivo", 1.0)
    app.state.speech = SpeechService(None, voice, generates=False)
    old_key = cache_key(VoiceSettings("pf_dora", 1.0), "Vai chover?", style="s2")
    async with app.state.sessionmaker() as session:
        session.add(SpeechAudio(key=old_key, voice="pf_dora", text="Vai chover?", audio=b"ID3antigo"))
        await session.commit()

    old = await client.get(f"{API}/speech", params={"text": "Vai chover?"})
    assert old.status_code == 200
    assert old.content == b"ID3antigo"
    assert old.headers["cache-control"] == "no-cache"
    assert "etag" not in old.headers

    fake = FakeEngine()
    fake.voice = "kivo"
    await warm(app.state.sessionmaker, fake, [("pt-BR", "Vai chover?")], 300)
    new = await client.get(f"{API}/speech", params={"text": "Vai chover?"})
    assert new.content == b"ID3pt-BRVai chover?"
    assert "immutable" in new.headers["cache-control"]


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


# ── Voz pelo ElevenLabs (provedor opcional) ──────────────────────────────────


def test_elevenlabs_engine_sends_text_and_returns_mp3() -> None:
    """Mesma interface do Kokoro: recebe texto e idioma, devolve MP3; só os idiomas do app."""
    seen: list[tuple[str, str]] = []

    def fake(text: str, lang: str) -> bytes:
        seen.append((text, lang))
        return b"ID3" + lang.encode() + text.encode()

    engine = ElevenLabsEngine("key", "voice-7", "eleven_multilingual_v2", 1.1, synth=fake)
    assert (engine.voice, engine.speed, engine.model_name) == (
        "voice-7",
        1.1,
        "elevenlabs:eleven_multilingual_v2",
    )
    engine.load()
    assert engine.synthesize("Olá", "pt-BR") == "ID3pt-BROlá".encode()
    assert seen == [("Olá", "pt-BR")]
    with pytest.raises(ValueError, match="de-DE"):
        engine.synthesize("Hallo", "de-DE")


def test_elevenlabs_payload_forces_language_only_where_supported() -> None:
    """O multilingual_v2 descobre o idioma pelo texto; os modelos turbo/flash aceitam forçá-lo."""
    multi = el_payload("eleven_multilingual_v2", 1.1, "Oi", "pt-BR")
    assert multi == {"text": "Oi", "model_id": "eleven_multilingual_v2", "voice_settings": {"speed": 1.1}}
    assert el_payload("eleven_turbo_v2_5", 1.0, "Oi", "pt-BR")["language_code"] == "pt"
    assert el_payload("eleven_flash_v2_5", 1.0, "Hi", "en-US")["language_code"] == "en"
    # A velocidade fica dentro da faixa que o ElevenLabs aceita (0,7 a 1,2).
    assert el_payload("eleven_turbo_v2_5", 2.0, "Oi", "en-US")["voice_settings"]["speed"] == 1.2
    assert el_payload("eleven_turbo_v2_5", 0.1, "Oi", "en-US")["voice_settings"]["speed"] == 0.7
    assert el_model_name("qualquer") == "elevenlabs:qualquer"


def test_voice_identity_and_engine_match_per_provider() -> None:
    """A identidade (voz/velocidade/modelo) é a mesma em quem gera e em quem entrega, por provedor."""
    el_settings = make_settings(
        tts_provider="elevenlabs",
        elevenlabs_api_key="k",
        elevenlabs_voice_id="voice123",
        elevenlabs_model="eleven_turbo_v2_5",
    )
    engine = build_engine(el_settings)
    assert isinstance(engine, ElevenLabsEngine)
    identity = voice_identity(el_settings)
    assert (engine.voice, engine.speed, engine.model_name) == (
        identity.voice,
        identity.speed,
        identity.model_name,
    )
    assert identity.model_name == "elevenlabs:eleven_turbo_v2_5"
    # O áudio do ElevenLabs nunca colide com o do Kokoro: chave diferente, gera tudo de novo.
    assert cache_key(identity, "Olá") != cache_key(voice_identity(make_settings()), "Olá")
    # tts_generate=false: a API não gera, só entrega o que está no banco (plano gratuito).
    assert make_speech_engine(el_settings) is not None
    assert (
        make_speech_engine(
            make_settings(
                tts_provider="elevenlabs",
                elevenlabs_api_key="k",
                elevenlabs_voice_id="voice123",
                tts_generate=False,
            )
        )
        is None
    )


def test_elevenlabs_needs_both_the_key_and_the_voice() -> None:
    assert build_engine(make_settings(tts_provider="elevenlabs")) is None
    assert build_engine(make_settings(tts_provider="elevenlabs", elevenlabs_api_key="k")) is None
    assert build_engine(make_settings(tts_provider="elevenlabs", elevenlabs_voice_id="v")) is None


def test_service_uses_the_configured_provider_identity() -> None:
    el = SpeechService.from_settings(
        make_settings(
            tts_provider="elevenlabs",
            elevenlabs_voice_id="v9",
            elevenlabs_model="eleven_turbo_v2_5",
            tts_generate=False,
        )
    )
    assert el.engine is None and el.available and el.voice is not None
    assert el.voice.voice == "v9" and el.voice.model_name == "elevenlabs:eleven_turbo_v2_5"
    kokoro = SpeechService.from_settings(make_settings(tts_generate=False))
    assert kokoro.voice is not None and kokoro.voice.model_name == "kokoro-v1.0.fp16.onnx"


MODEL_DIR = os.environ.get("KIVO_TEST_TTS_MODEL_DIR")


@pytest.mark.skipif(not MODEL_DIR, reason="defina KIVO_TEST_TTS_MODEL_DIR com o modelo Kokoro")
def test_real_voice_speaks_portuguese_as_mp3() -> None:
    engine = KokoroEngine(Path(str(MODEL_DIR)), "kivo", 1.0)
    audio = engine.synthesize("Olá! Um algoritmo é uma receita de passos.")
    # MP3: começa com a etiqueta ID3 ou com o sincronismo de quadro (0xFFE).
    assert audio[:3] == b"ID3" or (audio[0] == 0xFF and audio[1] & 0xE0 == 0xE0)
    assert len(audio) > 5_000
    # A boca do mascote sai do próprio MP3 e abre nas vogais.
    mouth = mouth_from_audio(audio)
    assert mouth is not None and '"A"' in mouth and '"X"' in mouth


@pytest.mark.skipif(not MODEL_DIR, reason="defina KIVO_TEST_TTS_MODEL_DIR com o modelo Kokoro")
@pytest.mark.parametrize("lang", ["en-US", "es-ES", "fr-FR", "zh-CN"])
def test_real_voice_reads_every_app_language(lang: str) -> None:
    engine = KokoroEngine(Path(str(MODEL_DIR)), "pf_dora", 1.0)
    text = {"en-US": "Algorithm", "es-ES": "Algoritmo", "fr-FR": "Algorithme", "zh-CN": "算法"}[lang]
    assert len(engine.synthesize(text, lang)) > 1_000


def test_the_app_voice_is_a_teenage_boy_made_from_a_kokoro_voice() -> None:
    """`kivo` sai da voz masculina do Kokoro; a receita entra na chave (mudou, gera de novo)."""
    assert voice_tag("pf_dora") == "pf_dora"
    assert voice_tag("kivo").startswith("kivo=pm_alex/")
    assert cache_key(VoiceSettings("kivo", 1.1), "Olá") != cache_key(VoiceSettings("pm_alex", 1.1), "Olá")
    assert make_settings().tts_voice == "kivo"


def test_the_timbre_makes_the_voice_younger() -> None:
    """A altura média vai para a da receita e a duração não muda."""
    import numpy as np
    import parselmouth

    rate = 24_000
    t = np.arange(rate) / rate
    adult = (np.sign(np.sin(2 * np.pi * 120 * t)) * 0.3).astype(np.float32)
    young = reshape(adult, rate, Timbre("pm_alex", formant=1.09, pitch=165.0, spread=1.2))
    assert len(young) == len(adult)
    pitch = parselmouth.Sound(young.astype(np.float64), rate).to_pitch().selected_array["frequency"]
    assert 150 < float(np.median(pitch[pitch > 0])) < 180
    assert reshape(adult, rate, Timbre("pf_dora")) is adult


def test_mouth_shapes_follow_the_vowels() -> None:
    assert vowel_shape(750, 1300) == "A"
    assert vowel_shape(480, 2000) == "E"
    assert vowel_shape(480, 950) == "O"
    assert vowel_shape(320, 2300) == "I"
    assert vowel_shape(330, 850) == "U"
    # Uma forma de um quadro só entre duas iguais some; a boca termina fechada.
    assert smooth(["A", "C", "A", "A", "X"]) == ["A", "A", "A", "A", "X"]
    assert to_cues(["X", "A", "A", "O"], frame=0.04) == [(0, "X"), (40, "A"), (120, "O"), (160, "X")]


def test_silence_keeps_the_mouth_closed_and_a_voice_opens_it() -> None:
    import numpy as np

    rate = 24_000
    t = np.arange(rate) / rate
    voice = np.sign(np.sin(2 * np.pi * 160 * t)) * 0.3
    samples = np.concatenate([np.zeros(rate // 2), voice, np.zeros(rate // 2)])
    cues = mouth_cues(samples, rate)
    assert cues[0] == (0, "X") and cues[-1][1] == "X"
    assert any(shape != "X" for _, shape in cues)
    assert all(400 <= ms <= 1600 for ms, shape in cues if shape != "X")
    assert mouth_from_audio(b"isto nao e mp3") is None


async def test_the_mouth_of_a_stored_audio_comes_with_long_cache(app: FastAPI, client: AsyncClient) -> None:
    voice = VoiceSettings("kivo", 1.0)
    app.state.speech = SpeechService(None, voice, generates=False)
    async with app.state.sessionmaker() as session:
        session.add(
            SpeechAudio(
                key=cache_key(voice, "Oi."),
                voice="kivo",
                text="Oi.",
                audio=b"ID3",
                mouth='[[0,"X"],[40,"A"],[200,"X"]]',
            )
        )
        session.add(
            SpeechAudio(key=cache_key(voice, "Sem boca."), voice="kivo", text="Sem boca.", audio=b"ID3")
        )
        await session.commit()

    got = await client.get(f"{API}/speech/mouth", params={"text": "Oi.", "v": "abc"})
    assert got.status_code == 200
    assert got.json() == {"cues": [[0, "X"], [40, "A"], [200, "X"]]}
    assert "immutable" in got.headers["cache-control"]
    assert (await client.get(f"{API}/speech/mouth", params={"text": "Sem boca."})).status_code == 404
    assert (await client.get(f"{API}/speech/mouth", params={"text": "Nunca lido."})).status_code == 404


# ── Falas montadas com as frases já guardadas, e trechos que faltaram ─────────


def fake_mp3(frames: int, fill: int, header: bool = True) -> bytes:
    """MP3 de mentira, mas com quadros de verdade: MPEG-2 camada III, 24 kHz, 32 kbit/s, mono."""
    head = bytes([0xFF, 0xF3, 0x44, 0xC0])
    size = 96  # 576 / 8 * 32000 / 24000
    xing = head + bytes(9) + b"Xing" + bytes(size - 17)
    body = b"".join(head + bytes([fill]) * (size - 4) for _ in range(frames))
    return (xing if header else b"") + body


def test_mp3_frames_skip_the_header_frame_and_count_the_time() -> None:
    from kivo_api import mp3join

    one = mp3join.frames(fake_mp3(10, 1))
    assert one is not None
    assert len(one.data) == 10 * 96  # o quadro Xing saiu
    assert (one.rate, one.ms) == (24000, 240)
    assert mp3join.frames(b"ID3" + bytes([4, 0, 0, 0, 0, 0, 0]) + fake_mp3(2, 1)) is not None
    assert mp3join.frames(b"isto nao e mp3") is None
    assert mp3join.frames(b"ID3pt-BRUm.") is None


def test_mp3_parts_are_glued_in_order_with_their_start_times() -> None:
    from kivo_api import mp3join

    joined = mp3join.join([fake_mp3(10, 1), fake_mp3(5, 2)])
    assert joined is not None
    audio, starts = joined
    assert starts == [0, 240]
    assert audio == fake_mp3(10, 1, header=False) + fake_mp3(5, 2, header=False)
    assert mp3join.join([fake_mp3(3, 1), b"ID3nada"]) is None
    cues = mp3join.join_cues([[(0, "X"), (40, "A"), (200, "X")], [(0, "X"), (30, "O")]], starts)
    assert cues == [(0, "X"), (40, "A"), (200, "X"), (270, "O")]
    assert mp3join.join_cues([[(0, "X")], None], starts) is None


async def test_a_text_of_stored_sentences_is_glued_instead_of_missing(
    app: FastAPI, client: AsyncClient
) -> None:
    """App antigo pedia várias frases num trecho só: a API monta com o áudio de cada frase."""
    voice = VoiceSettings("kivo", 1.0)
    app.state.speech = SpeechService(None, voice, generates=False)
    async with app.state.sessionmaker() as session:
        for text, fill, mouth in (("Um.", 1, '[[0,"X"],[40,"A"]]'), ("Dois?", 2, '[[0,"X"],[20,"O"]]')):
            session.add(
                SpeechAudio(
                    key=cache_key(voice, text), voice="kivo", text=text, audio=fake_mp3(10, fill), mouth=mouth
                )
            )
        await session.commit()

    got = await client.get(f"{API}/speech", params={"text": "Um.  Dois?"})
    assert got.status_code == 200
    assert got.content == fake_mp3(10, 1, header=False) + fake_mp3(10, 2, header=False)
    assert "immutable" in got.headers["cache-control"]
    mouth = await client.get(f"{API}/speech/mouth", params={"text": "Um. Dois?"})
    assert mouth.json() == {"cues": [[0, "X"], [40, "A"], [240, "X"], [260, "O"]]}
    async with app.state.sessionmaker() as session:
        assert await session.get(SpeechAudio, cache_key(voice, "Um. Dois?")) is not None

    # Uma das frases sem áudio: não dá para montar.
    assert (await client.get(f"{API}/speech", params={"text": "Um. Três."})).status_code == 404


async def test_a_missing_text_is_remembered_and_generated_later(app: FastAPI, client: AsyncClient) -> None:
    from kivo_api.models import SpeechMiss
    from kivo_api.speech_warm import missed_texts

    voice = VoiceSettings("pf_dora", 1.0)
    app.state.speech = SpeechService(None, voice, generates=False)
    for _ in range(2):
        assert (await client.get(f"{API}/speech", params={"text": "Frase  nova."})).status_code == 404
    assert (await client.get(f"{API}/speech", params={"text": "Hi.", "lang": "en-US"})).status_code == 404
    async with app.state.sessionmaker() as session:
        rows = {(m.lang, m.text): m.hits for m in await session.scalars(select(SpeechMiss))}
    assert rows == {("pt-BR", "Frase nova."): 2, ("en-US", "Hi."): 1}

    from kivo_api.speech_warm import count_missing

    assert await count_missing(app.state.sessionmaker, voice, 300) == 2
    texts = await missed_texts(app.state.sessionmaker)
    assert texts[0] == ("pt-BR", "Frase nova.")  # o mais pedido primeiro
    fake = FakeEngine()
    result = await warm(app.state.sessionmaker, fake, texts, 300, limit=1)
    assert (result.generated, fake.calls) == (1, ["Frase nova."])
    assert (await client.get(f"{API}/speech", params={"text": "Frase nova."})).status_code == 200
    assert await count_missing(app.state.sessionmaker, voice, 300) == 1

    # A limpeza depois de um push não apaga o áudio dos trechos anotados.
    await warm(app.state.sessionmaker, fake, [("pt-BR", "Da lista.")], 300)
    assert await prune(app.state.sessionmaker, voice, [("pt-BR", "Da lista.")], 300) == 0


async def test_misses_are_capped_per_ip(app: FastAPI, client: AsyncClient) -> None:
    from kivo_api.models import SpeechMiss

    app.state.speech = SpeechService(None, VoiceSettings("pf_dora", 1.0), generates=False)
    limit = app.state.settings.tts_new_per_minute
    for i in range(limit + 5):
        await client.get(f"{API}/speech", params={"text": f"Texto {i}."})
    async with app.state.sessionmaker() as session:
        assert await session.scalar(select(func.count()).select_from(SpeechMiss)) == limit
