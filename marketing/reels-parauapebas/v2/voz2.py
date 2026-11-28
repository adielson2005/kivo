"""
Narração v2: voz mais natural (Chatterbox multilíngue, licença MIT) com o timbre da Dora do app.

    python voz2.py              # roteiro.json -> audio/<id>.wav, palavras.json

- A referência de timbre é a própria Dora (Kokoro, pf_dora) das falas da v1 (../audio).
- Cada frase é gerada até 3 vezes; fica a primeira que o Whisper entende igual ao roteiro
  (o modelo às vezes troca ou engole palavras).
- palavras.json: início e fim de cada palavra (Whisper, word_timestamps), para as legendas
  acenderem palavra por palavra no tempo certo.
"""

import json
import re
import sys
import time
import unicodedata
from difflib import SequenceMatcher
from pathlib import Path

import librosa
import numpy as np
import soundfile as sf
import torch

HERE = Path(__file__).resolve().parent
V1 = HERE.parent
OUT = HERE / "audio"
OUT.mkdir(exist_ok=True)
torch.set_num_threads(4)


def plain(text: str) -> list[str]:
    t = unicodedata.normalize("NFKD", text.lower())
    t = "".join(c for c in t if not unicodedata.combining(c))
    return re.findall(r"[a-z0-9]+", t)


def reference() -> Path:
    path = OUT / "_referencia.wav"
    parts = []
    for name in ["aulas", "voz", "gratis"]:
        w, sr = sf.read(V1 / "audio" / f"{name}.wav")
        parts += [w, np.zeros(int(0.25 * sr))]
    sf.write(path, np.concatenate(parts), sr)
    return path


def main(only: set[str]) -> None:
    from chatterbox.mtl_tts import ChatterboxMultilingualTTS
    from faster_whisper import WhisperModel

    tts = ChatterboxMultilingualTTS.from_pretrained(device="cpu")
    tts.prepare_conditionals(str(reference()), exaggeration=0.6)
    asr = WhisperModel("small", device="cpu", compute_type="int8")

    roteiro = json.loads((HERE / "roteiro.json").read_text(encoding="utf-8"))
    words_path = HERE / "palavras.json"
    palavras = json.loads(words_path.read_text(encoding="utf-8")) if words_path.exists() else {}
    for line in roteiro:
        if only and line["id"] not in only:
            continue
        best = None
        for take in range(int(__import__("os").environ.get("TAKES", 3))):
            t0 = time.time()
            torch.manual_seed(11 + take)
            spoken = line.get("fala", line["text"])
            wav = tts.generate(spoken, language_id="pt", exaggeration=0.6, cfg_weight=0.4, temperature=0.75)
            audio = wav.squeeze(0).numpy()
            # Corta o silêncio do começo e do fim (o vídeo controla as pausas).
            loud = np.where(np.abs(audio) > 0.02)[0]
            audio = audio[max(0, loud[0] - int(0.05 * tts.sr)): loud[-1] + int(0.12 * tts.sr)]
            path = OUT / f"{line['id']}.wav"
            sf.write(path, audio, tts.sr)
            # O Whisper recebe o áudio já em 16 kHz (sem abrir arquivo: evita o PyAV).
            audio16 = librosa.resample(audio.astype(np.float32), orig_sr=tts.sr, target_sr=16000)
            segs, _ = asr.transcribe(audio16, language="pt", word_timestamps=True, beam_size=5)
            heard = [w for s in segs for w in s.words]
            score = SequenceMatcher(None, plain(spoken), plain(" ".join(w.word for w in heard))).ratio()
            print(f"{line['id']} take {take}: {len(audio) / tts.sr:.2f} s, {score:.2f}, {time.time() - t0:.0f} s", flush=True)
            if best is None or score > best[0]:
                best = (score, audio, heard)
            if score >= 0.93:
                break
        score, audio, heard = best
        sf.write(OUT / f"{line['id']}.wav", audio, tts.sr)
        palavras[line["id"]] = {
            "dur": round(len(audio) / tts.sr, 3),
            "score": round(score, 3),
            "words": [{"w": w.word.strip(), "s": round(w.start, 3), "e": round(w.end, 3)} for w in heard],
        }
        words_path.write_text(json.dumps(palavras, ensure_ascii=False, indent=1), encoding="utf-8")


if __name__ == "__main__":
    main(set(sys.argv[1:]))
