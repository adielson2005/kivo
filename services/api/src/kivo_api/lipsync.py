"""
Boca do mascote: a partir do áudio de uma frase, em que forma a boca está a cada instante.

O app desenha a boca do mascote nas videoaulas seguindo estas marcas, junto com o áudio, e
assim a boca acompanha a voz. Sai do próprio som (Praat), sem depender do texto:

- silêncio (bem mais baixo que o mais alto da frase) → boca fechada (`X`);
- som sem vibração das cordas vocais (s, f, x, t…) → dentes quase juntos (`C`);
- vogal → pela abertura (1º formante, F1) e pela posição da língua (2º formante, F2):
  `A` (bem aberta), `E` (aberta e larga), `O` (aberta e redonda), `I` (estreita e larga),
  `U` (pequena e redonda).

As marcas são `[[ms, forma], …]`, só quando a forma muda. Gerado junto com o áudio (ação
"Voz do app") e guardado em `speech_audio.mouth`.
"""

import io
import json
import math
from collections.abc import Sequence
from typing import Any

SHAPES = ("X", "C", "A", "E", "O", "I", "U")

#: Uma forma a cada 40 ms (25 por segundo, como desenho animado).
FRAME = 0.04
#: Mais baixo que isto, em dB abaixo do mais alto da frase, é silêncio.
SILENCE_DB = 30.0
#: Vogal fraca (m, n, l entre vogais): a boca quase fecha.
WEAK_DB = 18.0

Cue = tuple[int, str]


def vowel_shape(f1: float, f2: float) -> str:
    """A forma da boca de uma vogal pelos formantes (Hz), já na voz de menino do app."""
    if math.isnan(f1) or math.isnan(f2):
        return "E"
    if f1 >= 560:
        return "A"
    if f1 >= 400:
        return "E" if f2 >= 1450 else "O"
    if f2 >= 1800:
        return "I"
    return "E" if f2 >= 1300 else "U"


def smooth(shapes: Sequence[str]) -> list[str]:
    """Tira as formas de um quadro só entre duas iguais (a boca não "pisca")."""
    out = list(shapes)
    for i in range(1, len(out) - 1):
        if out[i] != out[i - 1] and out[i - 1] == out[i + 1]:
            out[i] = out[i - 1]
    return out


def to_cues(shapes: Sequence[str], frame: float = FRAME) -> list[Cue]:
    """Uma marca por mudança de forma; termina sempre de boca fechada."""
    cues: list[Cue] = []
    for i, shape in enumerate(shapes):
        if not cues or cues[-1][1] != shape:
            cues.append((round(i * frame * 1000), shape))
    end = round(len(shapes) * frame * 1000)
    if not cues or cues[-1][1] != "X":
        cues.append((end, "X"))
    return cues


def mouth_cues(samples: Any, rate: int) -> list[Cue]:
    """Marcas da boca de um áudio (amostras mono)."""
    import numpy as np
    import parselmouth

    sound = parselmouth.Sound(np.asarray(samples, dtype=np.float64), rate)
    duration = sound.get_total_duration()
    if duration < FRAME:
        return [(0, "X")]
    intensity = sound.to_intensity(minimum_pitch=100.0, time_step=0.01)
    pitch = sound.to_pitch(time_step=0.01, pitch_floor=75.0, pitch_ceiling=500.0)
    formant = sound.to_formant_burg(time_step=0.01, max_number_of_formants=5, maximum_formant=5500.0)
    levels = [v for v in intensity.values[0] if not math.isnan(v)]
    if not levels:
        return [(0, "X")]
    peak = max(levels)

    shapes: list[str] = []
    for i in range(int(duration / FRAME)):
        t = (i + 0.5) * FRAME
        db = intensity.get_value(t)
        if db is None or math.isnan(db) or db < peak - SILENCE_DB:
            shapes.append("X")
            continue
        f0 = pitch.get_value_at_time(t)
        if f0 is None or math.isnan(f0) or db < peak - WEAK_DB:
            shapes.append("C")
        else:
            shapes.append(vowel_shape(formant.get_value_at_time(1, t), formant.get_value_at_time(2, t)))
    return to_cues(smooth(shapes))


def mouth_from_audio(audio: bytes) -> str | None:
    """Marcas de um MP3, em JSON. Sem o Praat ou se o áudio não abrir: nenhuma (o app improvisa)."""
    try:
        import numpy as np
        import soundfile

        samples, rate = soundfile.read(io.BytesIO(audio), dtype="float32")
        if samples.ndim > 1:
            samples = np.mean(samples, axis=1)
        cues = mouth_cues(samples, int(rate))
    except Exception:
        return None
    return json.dumps([[ms, shape] for ms, shape in cues], separators=(",", ":"))
