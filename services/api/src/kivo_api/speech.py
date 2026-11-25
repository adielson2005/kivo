"""
Voz do app: a leitura em voz alta é gerada aqui, com o modelo Kokoro (neural, aberto,
licença Apache 2.0), para soar igual no computador, no Android e no iPhone.

- Uma voz só no app inteiro (a Dora, `pf_dora`), em todos os idiomas que ele lê: a
  pronúncia segue o idioma do trecho, a voz é sempre a mesma.
- Roda na própria API, sem mandar texto para serviços de fora.
- Cada trecho é gerado uma vez e guardado no banco (`speech_audio`); depois sai na hora.
- Sem o modelo instalado (`KIVO_TTS_MODEL_DIR` vazio), a rota responde 503 e o app usa a
  voz do aparelho — nada quebra.

O modelo (`kokoro-v1.0.fp16.onnx` e `voices-v1.0.bin`) é baixado na imagem Docker; ver
services/api/README.md. As dependências ficam no extra `tts` (`pip install .[tts]`).
"""

import asyncio
import hashlib
import io
import logging
import threading
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Protocol

from .config import Settings

logger = logging.getLogger("kivo_api.speech")

#: O modelo em meia precisão (fp16): mais nítido que o comprimido (int8), que deixava a fala
#: um pouco "chiada". Outro arquivo: `KIVO_TTS_MODEL_FILE`.
MODEL_FILE = "kokoro-v1.0.fp16.onnx"
VOICES_FILE = "voices-v1.0.bin"

#: Cada trecho é uma frase; o app toca um atrás do outro. Uma respiração no fim de cada um
#: (como entre duas frases ditas por alguém) e quase nada no começo: sem isso, as frases
#: ficavam coladas, e o ritmo soava de máquina.
LEAD_SECONDS = 0.03
TAIL_SECONDS = 0.2
SILENCE = 0.01

#: Idiomas que o app lê em voz alta (os mesmos de `SpeechLang` no app) → código da
#: pronúncia no Kokoro.
LANGUAGES: dict[str, str] = {
    "pt-BR": "pt-br",
    "en-US": "en-us",
    "es-ES": "es",
    "fr-FR": "fr-fr",
    "zh-CN": "cmn",
}
DEFAULT_LANG = "pt-BR"


class VoiceId(Protocol):
    """Voz, velocidade e modelo: o que identifica um áudio (junto com o texto e o idioma)."""

    @property
    def voice(self) -> str: ...

    @property
    def speed(self) -> float: ...

    @property
    def model_name(self) -> str: ...


@dataclass(frozen=True)
class VoiceSettings:
    voice: str
    speed: float
    model_name: str = MODEL_FILE


class SpeechEngine(Protocol):
    voice: str
    speed: float
    model_name: str

    def load(self) -> None: ...

    def synthesize(self, text: str, lang: str = DEFAULT_LANG) -> bytes:
        """Texto no idioma (uma chave de `LANGUAGES`) → áudio MP3, sempre na mesma voz."""
        ...


class KokoroEngine:
    """Kokoro via ONNX Runtime (CPU). Carrega o modelo na primeira vez (ou em `load`)."""

    def __init__(self, model_dir: Path, voice: str, speed: float, model_file: str = MODEL_FILE) -> None:
        self.model = model_dir / model_file
        self.voices = model_dir / VOICES_FILE
        missing = [p.name for p in (self.model, self.voices) if not p.is_file()]
        if missing:
            raise FileNotFoundError(f"Modelo de voz incompleto em {model_dir}: falta {', '.join(missing)}")
        self.voice = voice
        self.speed = speed
        self.model_name = model_file
        self._kokoro: Any = None
        self._lock = threading.Lock()

    def load(self) -> None:
        with self._lock:
            if self._kokoro is None:
                from kokoro_onnx import Kokoro  # pesado: só quando a voz está ligada

                self._kokoro = Kokoro(str(self.model), str(self.voices))
                if self.voice not in self._kokoro.get_voices():
                    raise ValueError(f"Voz {self.voice!r} não existe neste modelo.")

    def synthesize(self, text: str, lang: str = DEFAULT_LANG) -> bytes:
        import soundfile

        self.load()
        with self._lock:  # uma geração por vez: o modelo já usa todos os núcleos
            samples, rate = self._kokoro.create(
                text, voice=self.voice, speed=self.speed, lang=LANGUAGES[lang]
            )
        buffer = io.BytesIO()
        soundfile.write(buffer, breathe(samples, rate), rate, format="MP3")
        return buffer.getvalue()


def breathe(samples: Any, rate: int) -> Any:
    """Corta o silêncio das pontas e deixa um começo curto e uma pausa de fim de frase."""
    import numpy as np

    loud = np.flatnonzero(np.abs(samples) > SILENCE)
    if not len(loud):
        return samples
    lead = np.zeros(int(LEAD_SECONDS * rate), dtype=samples.dtype)
    tail = np.zeros(int(TAIL_SECONDS * rate), dtype=samples.dtype)
    return np.concatenate([lead, samples[loud[0] : loud[-1] + 1], tail])


def make_speech_engine(settings: Settings) -> SpeechEngine | None:
    if settings.tts_model_dir is None or not settings.tts_generate:
        return None
    try:
        return KokoroEngine(
            settings.tts_model_dir, settings.tts_voice, settings.tts_speed, settings.tts_model_file
        )
    except FileNotFoundError as error:
        logger.warning("Voz do servidor desligada: %s", error)
        return None


def normalize(text: str) -> str:
    """Espaços repetidos não mudam a fala: viram um só (e a mesma entrada no cache)."""
    return " ".join(text.split())


def cache_key(voice: VoiceId, text: str, lang: str = DEFAULT_LANG) -> str:
    # Trocou a voz, a velocidade ou o modelo: a chave muda e o áudio é gerado de novo.
    tag = "" if lang == DEFAULT_LANG else f"{lang}|"
    raw = f"{voice.voice}|{voice.speed:.2f}|{voice.model_name}|{tag}{text}"
    return hashlib.sha256(raw.encode()).hexdigest()


class SpeechService:
    """
    O motor (ou nenhum) e o controle de gerações simultâneas.

    `generates=False`: só entrega áudio já guardado (ver `Settings.tts_generate`); a voz conta
    como ligada mesmo sem o motor.
    """

    def __init__(
        self, engine: SpeechEngine | None, voice: VoiceId | None = None, *, generates: bool = True
    ) -> None:
        self.engine = engine
        self.generates = generates
        self._voice = voice
        self._inflight: dict[str, asyncio.Future[bytes]] = {}
        self._semaphore = asyncio.Semaphore(1)

    @classmethod
    def from_settings(cls, settings: Settings) -> "SpeechService":
        return cls(
            make_speech_engine(settings),
            VoiceSettings(settings.tts_voice, settings.tts_speed, settings.tts_model_file),
            generates=settings.tts_generate,
        )

    @property
    def voice(self) -> VoiceId | None:
        """A voz dos áudios: a do motor, ou a configurada (no modo só áudio pronto)."""
        return self.engine or self._voice

    @property
    def available(self) -> bool:
        return self.engine is not None or (not self.generates and self._voice is not None)

    async def generate(self, key: str, text: str, lang: str = DEFAULT_LANG) -> bytes:
        """
        Gera o áudio. Pedidos iguais ao mesmo tempo (ex.: o app adiantando o próximo trecho)
        esperam a mesma geração.
        """
        if key in self._inflight:
            return await asyncio.shield(self._inflight[key])
        engine = self.engine
        assert engine is not None  # noqa: S101 — quem chama confere antes
        future: asyncio.Future[bytes] = asyncio.get_running_loop().create_future()
        self._inflight[key] = future
        try:
            async with self._semaphore:
                audio = await asyncio.to_thread(engine.synthesize, text, lang)
            future.set_result(audio)
            return audio
        except BaseException as error:
            future.set_exception(error)
            future.exception()  # marcado como lido: ninguém mais esperando não vira aviso
            raise
        finally:
            del self._inflight[key]
