"""
Voz do app: a leitura em voz alta em português é gerada aqui, com o modelo Kokoro
(neural, aberto, licença Apache 2.0), para soar igual no computador, no Android e no iPhone.

- Roda na própria API, sem mandar texto para serviços de fora.
- Cada trecho é gerado uma vez e guardado no banco (`speech_audio`); depois sai na hora.
- Sem o modelo instalado (`KIVO_TTS_MODEL_DIR` vazio), a rota responde 503 e o app usa a
  voz do aparelho — nada quebra.

O modelo (`kokoro-v1.0.int8.onnx` e `voices-v1.0.bin`) é baixado na imagem Docker; ver
services/api/README.md. As dependências ficam no extra `tts` (`pip install .[tts]`).
"""

import asyncio
import hashlib
import io
import logging
import threading
from pathlib import Path
from typing import Any, Protocol

from .config import Settings

logger = logging.getLogger("kivo_api.speech")

MODEL_FILE = "kokoro-v1.0.int8.onnx"
VOICES_FILE = "voices-v1.0.bin"


class SpeechEngine(Protocol):
    voice: str
    speed: float

    def load(self) -> None: ...

    def synthesize(self, text: str) -> bytes:
        """Texto em português → áudio MP3."""
        ...


class KokoroEngine:
    """Kokoro via ONNX Runtime (CPU). Carrega o modelo na primeira vez (ou em `load`)."""

    def __init__(self, model_dir: Path, voice: str, speed: float) -> None:
        self.model = model_dir / MODEL_FILE
        self.voices = model_dir / VOICES_FILE
        missing = [p.name for p in (self.model, self.voices) if not p.is_file()]
        if missing:
            raise FileNotFoundError(f"Modelo de voz incompleto em {model_dir}: falta {', '.join(missing)}")
        self.voice = voice
        self.speed = speed
        self._kokoro: Any = None
        self._lock = threading.Lock()

    def load(self) -> None:
        with self._lock:
            if self._kokoro is None:
                from kokoro_onnx import Kokoro  # pesado: só quando a voz está ligada

                self._kokoro = Kokoro(str(self.model), str(self.voices))
                if self.voice not in self._kokoro.get_voices():
                    raise ValueError(f"Voz {self.voice!r} não existe neste modelo.")

    def synthesize(self, text: str) -> bytes:
        import soundfile

        self.load()
        with self._lock:  # uma geração por vez: o modelo já usa todos os núcleos
            samples, rate = self._kokoro.create(text, voice=self.voice, speed=self.speed, lang="pt-br")
        buffer = io.BytesIO()
        soundfile.write(buffer, samples, rate, format="MP3")
        return buffer.getvalue()


def make_speech_engine(settings: Settings) -> SpeechEngine | None:
    if settings.tts_model_dir is None:
        return None
    try:
        return KokoroEngine(settings.tts_model_dir, settings.tts_voice, settings.tts_speed)
    except FileNotFoundError as error:
        logger.warning("Voz do servidor desligada: %s", error)
        return None


def normalize(text: str) -> str:
    """Espaços repetidos não mudam a fala: viram um só (e a mesma entrada no cache)."""
    return " ".join(text.split())


def cache_key(engine: SpeechEngine, text: str) -> str:
    raw = f"{engine.voice}|{engine.speed:.2f}|{text}"
    return hashlib.sha256(raw.encode()).hexdigest()


class SpeechService:
    """O motor (ou nenhum) e o controle de gerações simultâneas."""

    def __init__(self, engine: SpeechEngine | None) -> None:
        self.engine = engine
        self._inflight: dict[str, asyncio.Future[bytes]] = {}
        self._semaphore = asyncio.Semaphore(1)

    async def generate(self, key: str, text: str) -> bytes:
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
                audio = await asyncio.to_thread(engine.synthesize, text)
            future.set_result(audio)
            return audio
        except BaseException as error:
            future.set_exception(error)
            future.exception()  # marcado como lido: ninguém mais esperando não vira aviso
            raise
        finally:
            del self._inflight[key]
