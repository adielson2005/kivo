"""
Voz do app: a leitura em voz alta é gerada aqui, com o modelo Kokoro (neural, aberto,
licença Apache 2.0), para soar igual no computador, no Android e no iPhone.

- Uma voz só no app inteiro, em todos os idiomas que ele lê: a pronúncia segue o idioma do
  trecho, a voz é sempre a mesma. A padrão é a `kivo`, um menino adolescente: a voz masculina
  `pm_alex` do Kokoro com o timbre e a altura de alguém mais jovem (`TIMBRES`, Praat).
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
import re
import threading
from collections.abc import Callable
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
#: Pausa mínima na vírgula, no ponto e vírgula e nos dois-pontos. O padrão do modelo (0,1 s)
#: emendava as partes da frase; quem lê em voz alta para mais ou menos isto.
CLAUSE_PAUSE = 0.2
#: Versão do jeito de ler (pausas, entonação das perguntas). Faz parte da chave de cada áudio:
#: mudou o jeito, a ação "Voz do app" gera tudo de novo.
STYLE = "s2"
#: Vozes e jeitos anteriores (voz, jeito): servem de reserva até os áudios da voz atual ficarem
#: prontos (`previous_keys`). A Dora (`pf_dora`) foi a voz do app até 2026-11-25.
PREVIOUS_VOICES: tuple[tuple[str, str], ...] = (("pf_dora", "s2"),)


@dataclass(frozen=True)
class Timbre:
    """
    Uma voz do app feita a partir de uma voz do Kokoro (`base`): o Praat ("Change gender")
    muda o tamanho do trato vocal (`formant`, 1,09 = 9% menor, de alguém mais novo), a altura
    média da voz (`pitch`, em Hz) e o quanto ela sobe e desce (`spread`). A duração não muda.
    """

    base: str
    formant: float = 1.0
    pitch: float | None = None
    spread: float = 1.0

    @property
    def plain(self) -> bool:
        return self.formant == 1.0 and self.pitch is None and self.spread == 1.0


#: `kivo`: menino adolescente, sem voz fina (a amostra "3" que o dono do app escolheu).
TIMBRES: dict[str, Timbre] = {"kivo": Timbre("pm_alex", formant=1.09, pitch=165.0, spread=1.2)}


def timbre_of(voice: str) -> Timbre:
    """A receita da voz: uma das `TIMBRES` ou a própria voz do Kokoro, sem mudança."""
    return TIMBRES.get(voice, Timbre(voice))


def voice_tag(voice: str) -> str:
    """A voz como entra na chave dos áudios: com a receita, para que mudá-la gere tudo de novo."""
    t = timbre_of(voice)
    return voice if t.plain else f"{voice}={t.base}/{t.formant:g}/{t.pitch:g}/{t.spread:g}"


def reshape(samples: Any, rate: int, timbre: Timbre) -> Any:
    """Aplica o timbre (Praat). Sem o Praat instalado, devolve a voz de base."""
    if timbre.plain:
        return samples
    try:
        import numpy as np
        import parselmouth
        from parselmouth.praat import call
    except ImportError:  # pragma: no cover - o extra tts traz o Praat
        return samples
    sound = parselmouth.Sound(np.asarray(samples, dtype=np.float64), rate)
    out = call(sound, "Change gender", 75, 400, timbre.formant, timbre.pitch or 0.0, timbre.spread, 1.0)
    return np.asarray(out.values[0], dtype=samples.dtype)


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
                if timbre_of(self.voice).base not in self._kokoro.get_voices():
                    raise ValueError(f"Voz {self.voice!r} não existe neste modelo.")

    def synthesize(self, text: str, lang: str = DEFAULT_LANG) -> bytes:
        import soundfile

        self.load()
        with self._lock:  # uma geração por vez: o modelo já usa todos os núcleos
            samples, rate = self._kokoro.create(
                text,
                voice=timbre_of(self.voice).base,
                speed=self.speed,
                lang=LANGUAGES[lang],
                clause_pause=CLAUSE_PAUSE,
            )
        samples = reshape(samples, rate, timbre_of(self.voice))
        if lang == DEFAULT_LANG and yes_no_question(text):
            samples = ask(samples, rate, text)
        buffer = io.BytesIO()
        soundfile.write(buffer, breathe(samples, rate), rate, format="MP3")
        return buffer.getvalue()


# ── Voz pelo ElevenLabs (TTS neural em nuvem) ────────────────────────────────
#: Prefixo do "modelo" na chave de cada áudio, para o áudio do ElevenLabs nunca colidir com o do
#: Kokoro: trocar de provedor gera tudo de novo, como trocar a voz.
EL_MODEL_PREFIX = "elevenlabs:"
#: Idiomas do app → código (ISO 639-1) que o ElevenLabs aceita em `language_code`.
EL_LANGUAGES: dict[str, str] = {"pt-BR": "pt", "en-US": "en", "es-ES": "es", "fr-FR": "fr", "zh-CN": "zh"}
#: Modelos que aceitam forçar o idioma (`language_code`). O multilingual_v2 (mais natural) não
#: aceita: ele descobre o idioma pelo próprio texto.
EL_LANG_MODELS = frozenset({"eleven_turbo_v2_5", "eleven_flash_v2_5"})
#: Faixa de velocidade que o ElevenLabs aceita em voice_settings.speed.
EL_SPEED_MIN, EL_SPEED_MAX = 0.7, 1.2
#: Formato do áudio pedido ao ElevenLabs: MP3, como o resto da voz do app (lipsync e mp3join
#: trabalham em cima de MP3).
EL_OUTPUT_FORMAT = "mp3_44100_128"

#: Transporte da síntese: (texto, idioma) → MP3. Separado para os testes injetarem um de mentira
#: e não baterem na rede.
ElSynth = Callable[[str, str], bytes]


def el_model_name(model: str) -> str:
    """O nome do modelo como entra na chave dos áudios (com o prefixo do provedor)."""
    return f"{EL_MODEL_PREFIX}{model}"


def el_payload(model: str, speed: float, text: str, lang: str) -> dict[str, Any]:
    """Corpo do pedido ao ElevenLabs: velocidade dentro da faixa e idioma forçado onde o modelo
    aceita (nos outros, ele descobre pelo texto)."""
    payload: dict[str, Any] = {
        "text": text,
        "model_id": model,
        "voice_settings": {"speed": max(EL_SPEED_MIN, min(EL_SPEED_MAX, speed))},
    }
    if model in EL_LANG_MODELS and lang in EL_LANGUAGES:
        payload["language_code"] = EL_LANGUAGES[lang]
    return payload


def _el_http(base_url: str, api_key: str, voice_id: str, model: str, speed: float) -> ElSynth:
    """O transporte de verdade: pede o MP3 ao ElevenLabs. httpx já é dependência da API."""

    def synth(text: str, lang: str) -> bytes:
        import httpx

        response = httpx.post(
            f"{base_url.rstrip('/')}/v1/text-to-speech/{voice_id}",
            params={"output_format": EL_OUTPUT_FORMAT},
            headers={"xi-api-key": api_key, "accept": "audio/mpeg"},
            json=el_payload(model, speed, text, lang),
            timeout=httpx.Timeout(60.0),
        )
        response.raise_for_status()
        return response.content

    return synth


class ElevenLabsEngine:
    """
    Voz do app pelo ElevenLabs, com a mesma interface do Kokoro (devolve MP3). Manda só o texto do
    CONTEÚDO do app ao serviço, nunca dado de usuário; cada trecho é gerado uma vez e guardado no
    banco. A identidade (voz, velocidade, modelo) entra na chave do cache: ver `voice_identity`.
    """

    def __init__(
        self,
        api_key: str,
        voice_id: str,
        model: str,
        speed: float,
        *,
        base_url: str = "https://api.elevenlabs.io",
        synth: ElSynth | None = None,
    ) -> None:
        self.voice = voice_id
        self.speed = speed
        self.model_name = el_model_name(model)
        self._synth = synth or _el_http(base_url, api_key, voice_id, model, speed)

    def load(self) -> None:
        pass

    def synthesize(self, text: str, lang: str = DEFAULT_LANG) -> bytes:
        if lang not in LANGUAGES:
            raise ValueError(f"Idioma {lang!r} fora dos que o app lê.")
        return self._synth(text, lang)


def breathe(samples: Any, rate: int) -> Any:
    """Corta o silêncio das pontas e deixa um começo curto e uma pausa de fim de frase."""
    import numpy as np

    loud = np.flatnonzero(np.abs(samples) > SILENCE)
    if not len(loud):
        return samples
    lead = np.zeros(int(LEAD_SECONDS * rate), dtype=samples.dtype)
    tail = np.zeros(int(TAIL_SECONDS * rate), dtype=samples.dtype)
    return np.concatenate([lead, samples[loud[0] : loud[-1] + 1], tail])


#: Palavras que abrem uma pergunta "aberta" (o quê, qual, quanto…). Em português, essas descem
#: no fim; só a pergunta de sim ou não sobe ("Vai chover?").
_WH = re.compile(
    r"\b(o que|que|qual|quais|quanto|quanta|quantos|quantas|quando|onde|aonde|como|por que|"
    r"porque|quem|cadê|pra que|para que)\b",
    re.IGNORECASE,
)
_VOWELS = "aeiouáéíóúâêôãõàü"


def yes_no_question(text: str) -> bool:
    """Pergunta de sim ou não: termina em "?", sem palavra de pergunta aberta nem "ou" de escolha."""
    t = text.strip()
    if not t.endswith("?"):
        return False
    last = re.split(r"[.!?:;]\s+", t)[-1]  # só a frase da pergunta
    return not _WH.search(last) and not re.search(r"\bou\b", last, re.IGNORECASE)


def _stress_from_end(word: str) -> tuple[int, int]:
    """(sílabas, sílaba tônica contada do fim: 1 = última) — regra de acentuação do português."""
    w = word.lower()
    syllables = max(1, len(re.findall(rf"[{_VOWELS}]+", w)))
    for i, group in enumerate(reversed(re.findall(rf"[{_VOWELS}]+", w)), start=1):
        if re.search("[áéíóúâêô]", group):
            return syllables, i
    if re.search(r"(r|l|z|x|i|is|u|us|im|ins|um|uns|ã|ãs|ão|ãos|om|ons)$", w):
        return syllables, 1
    return syllables, min(2, syllables)


def ask(samples: Any, rate: int, text: str, semitones: float = 12.0) -> Any:
    """
    Pergunta de sim ou não sobe na sílaba tônica da última palavra, como no português falado
    ("Vai cho-VER?", "Você usou HO-je?"). O modelo lê toda frase descendo no fim, e a pergunta
    soava como afirmação. Ajuste de entonação com o Praat (PSOLA): a voz e o ritmo não mudam.
    Sem o Praat instalado (extra `tts`), devolve o áudio como veio.
    """
    try:
        import numpy as np
        import parselmouth
        from parselmouth.praat import call
    except ImportError:  # pragma: no cover - o extra tts traz o Praat
        return samples

    words = re.findall(rf"[A-Za-z{_VOWELS}çÇ]+", text)
    if not words:
        return samples
    snd = parselmouth.Sound(np.asarray(samples, dtype=np.float64), rate)
    pitch = snd.to_pitch(time_step=0.01, pitch_floor=120, pitch_ceiling=500)
    freq = pitch.selected_array["frequency"]
    voiced = [pitch.xs()[i] for i in range(pitch.n_frames) if freq[i] > 0]
    if len(voiced) < 10:
        return samples
    start, end = voiced[0], voiced[-1]
    # Onde fica a última palavra e a sílaba tônica dela, pela proporção de letras (o modelo
    # não informa o tempo de cada som).
    letters = sum(len(w) for w in words)
    last = words[-1]
    word_start = end - (end - start) * len(last) / letters
    syllables, stress = _stress_from_end(last)
    peak = end - (end - word_start) * (stress - 1) / syllables
    rise_from = max(start, word_start - 0.15)
    factor = 2 ** (semitones / 12) - 1
    manip = call(snd, "To Manipulation", 0.01, 120, 500)
    tier = call(manip, "Extract pitch tier")
    # Sobe até a tônica e fica lá; o que vem depois dela desce sozinho, como numa pergunta.
    call(
        tier,
        "Formula",
        f"if x <= {rise_from} then self else self * (1 + {factor} * "
        f"(min(x, {peak}) - {rise_from}) / {max(peak - rise_from, 0.01)}) fi",
    )
    call([tier, manip], "Replace pitch tier")
    out = call(manip, "Get resynthesis (overlap-add)")
    return np.asarray(out.values[0], dtype=samples.dtype)


def build_engine(settings: Settings) -> SpeechEngine | None:
    """
    O motor do provedor configurado, ou None quando falta o modelo (Kokoro) ou a chave/voz
    (ElevenLabs). Não olha `tts_generate`: é o que a ação "Voz do app" usa para gerar.
    """
    if settings.tts_provider == "elevenlabs":
        key = settings.elevenlabs_api_key
        if key is None or not settings.elevenlabs_voice_id:
            logger.warning("Voz do servidor (ElevenLabs) desligada: falta a chave ou o ID da voz.")
            return None
        return ElevenLabsEngine(
            key.get_secret_value(),
            settings.elevenlabs_voice_id,
            settings.elevenlabs_model,
            settings.tts_speed,
            base_url=settings.elevenlabs_base_url,
        )
    if settings.tts_model_dir is None:
        return None
    try:
        return KokoroEngine(
            settings.tts_model_dir, settings.tts_voice, settings.tts_speed, settings.tts_model_file
        )
    except FileNotFoundError as error:
        logger.warning("Voz do servidor desligada: %s", error)
        return None


def make_speech_engine(settings: Settings) -> SpeechEngine | None:
    """O motor que a API usa para gerar na hora. None também com `tts_generate=false`: aí o
    servidor só entrega o áudio já guardado (plano gratuito)."""
    return build_engine(settings) if settings.tts_generate else None


def voice_identity(settings: Settings) -> VoiceSettings:
    """
    A voz que identifica cada áudio (voz/velocidade/modelo), conforme o provedor. Precisa ser a
    MESMA em quem gera (speech_warm) e em quem entrega (a API no modo só-cache): é o que entra na
    chave do banco. Trocar de provedor, voz, velocidade ou modelo muda a chave e gera tudo de novo.
    """
    if settings.tts_provider == "elevenlabs":
        return VoiceSettings(
            settings.elevenlabs_voice_id, settings.tts_speed, el_model_name(settings.elevenlabs_model)
        )
    return VoiceSettings(settings.tts_voice, settings.tts_speed, settings.tts_model_file)


def normalize(text: str) -> str:
    """Espaços repetidos não mudam a fala: viram um só (e a mesma entrada no cache)."""
    return " ".join(text.split())


def cache_key(voice: VoiceId, text: str, lang: str = DEFAULT_LANG, style: str | None = None) -> str:
    # Trocou a voz, a velocidade, o modelo ou o jeito de ler: a chave muda e o áudio é gerado
    # de novo. `style=""`: a chave de antes de existir o jeito de ler (áudios antigos).
    style = STYLE if style is None else style
    tag = "" if lang == DEFAULT_LANG else f"{lang}|"
    styled = f"{style}|" if style else ""
    raw = f"{voice_tag(voice.voice)}|{voice.speed:.2f}|{voice.model_name}|{styled}{tag}{text}"
    return hashlib.sha256(raw.encode()).hexdigest()


def voice_version(voice: VoiceId) -> str:
    """Identifica o som de todos os áudios: voz, velocidade, modelo e jeito de ler."""
    raw = f"{voice_tag(voice.voice)}|{voice.speed:.2f}|{voice.model_name}|{STYLE}"
    return hashlib.sha256(raw.encode()).hexdigest()[:12]


def previous_keys(voice: VoiceId, text: str, lang: str = DEFAULT_LANG) -> list[str]:
    """
    Chaves do mesmo trecho na voz (ou no jeito de ler) anterior. Enquanto a ação "Voz do app"
    gera os áudios novos (perto de 1 hora), a API entrega o antigo em vez de deixar a frase
    na voz do aparelho.
    """
    return [
        cache_key(VoiceSettings(old, voice.speed, voice.model_name), text, lang, style)
        for old, style in PREVIOUS_VOICES
        if (old, style) != (voice.voice, STYLE)
    ]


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
        return cls(make_speech_engine(settings), voice_identity(settings), generates=settings.tts_generate)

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
