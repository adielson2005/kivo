"""
Narração com a voz do app (o menino `kivo`): o mesmo modelo Kokoro e a mesma receita de timbre
e de entonação de services/api/src/kivo_api/speech.py, importados direto de lá.

    python voz.py <video> [id ...]     ex.: python voz.py a-4-minutos

Precisa de KIVO_TTS_MODEL_DIR (pasta com kokoro-v1.0.fp16.onnx e voices-v1.0.bin) e de um Python
com kokoro-onnx, praat-parselmouth, soundfile e faster-whisper.

Grava <video>/audio/<id>.wav e <video>/palavras.json (início e fim de cada palavra, pelo Whisper,
para as legendas acenderem no tempo da fala).
"""

import json
import os
import sys
import types
from pathlib import Path

import numpy as np
import soundfile as sf

HERE = Path(__file__).resolve().parent
SRC = HERE.parent.parent / "services" / "api" / "src"

# speech.py só usa `Settings` como tipo: um módulo de mentira evita carregar a API inteira.
pkg = types.ModuleType("kivo_api")
pkg.__path__ = [str(SRC / "kivo_api")]
sys.modules["kivo_api"] = pkg
cfg = types.ModuleType("kivo_api.config")
cfg.Settings = object
sys.modules["kivo_api.config"] = cfg
from kivo_api import speech  # noqa: E402

#: Um pouco mais rápido que no app (1,1): anúncio pede ritmo.
SPEED = float(os.environ.get("SPEED", 1.16))
VOICE = "kivo"


def main(video: str, only: set[str]) -> None:
    from faster_whisper import WhisperModel
    from kokoro_onnx import Kokoro

    folder = HERE / video
    out = folder / "audio"
    out.mkdir(exist_ok=True)
    model_dir = Path(os.environ["KIVO_TTS_MODEL_DIR"])
    kokoro = Kokoro(str(model_dir / speech.MODEL_FILE), str(model_dir / speech.VOICES_FILE))
    timbre = speech.timbre_of(VOICE)
    asr = WhisperModel("small", device="cpu", compute_type="int8")

    roteiro = json.loads((folder / "roteiro.json").read_text(encoding="utf-8"))
    words_path = folder / "palavras.json"
    palavras = json.loads(words_path.read_text(encoding="utf-8")) if words_path.exists() else {}
    for line in roteiro:
        if only and line["id"] not in only:
            continue
        spoken = line.get("fala", line["text"])
        samples, rate = kokoro.create(spoken, voice=timbre.base, speed=SPEED, lang="pt-br", clause_pause=speech.CLAUSE_PAUSE)
        samples = speech.reshape(samples, rate, timbre)
        if speech.yes_no_question(spoken):
            samples = speech.ask(samples, rate, spoken)
        loud = np.flatnonzero(np.abs(samples) > 0.01)
        samples = samples[max(0, loud[0] - int(0.02 * rate)): loud[-1] + int(0.08 * rate)]
        sf.write(out / f"{line['id']}.wav", samples, rate)
        # Whisper em 16 kHz (reamostragem simples: só para achar os tempos).
        n16 = int(len(samples) * 16000 / rate)
        audio16 = np.interp(np.linspace(0, len(samples) - 1, n16), np.arange(len(samples)), samples).astype(np.float32)
        segs, _ = asr.transcribe(audio16, language="pt", word_timestamps=True, beam_size=5, initial_prompt=spoken)
        heard = [w for s in segs for w in s.words]
        palavras[line["id"]] = {
            "dur": round(len(samples) / rate, 3),
            "ouviu": " ".join(w.word.strip() for w in heard),
            "words": [{"w": w.word.strip(), "s": round(w.start, 3), "e": round(w.end, 3)} for w in heard],
        }
        print(f"{line['id']}: {len(samples) / rate:.2f} s | {palavras[line['id']]['ouviu']}", flush=True)
        words_path.write_text(json.dumps(palavras, ensure_ascii=False, indent=1), encoding="utf-8")


if __name__ == "__main__":
    main(sys.argv[1], set(sys.argv[2:]))
