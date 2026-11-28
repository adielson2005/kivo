"""
Narração do vídeo na voz da Dora (Kokoro, pf_dora): uma faixa por frase do roteiro.

    python voz.py <pasta-do-modelo-kokoro>

Grava audio/<id>.wav e tempos.json (duração de cada frase), que a animação usa.
"""

import json
import sys
from pathlib import Path

import soundfile
from kokoro_onnx import Kokoro

HERE = Path(__file__).resolve().parent
SPEED = 1.0


def main(model_dir: str) -> None:
    kokoro = Kokoro(f"{model_dir}/kokoro-v1.0.int8.onnx", f"{model_dir}/voices-v1.0.bin")
    out = HERE / "audio"
    out.mkdir(exist_ok=True)
    tempos = {}
    for line in json.loads((HERE / "roteiro.json").read_text(encoding="utf-8")):
        samples, rate = kokoro.create(line["text"], voice="pf_dora", speed=SPEED, lang="pt-br")
        soundfile.write(out / f"{line['id']}.wav", samples, rate)
        tempos[line["id"]] = round(len(samples) / rate, 3)
        print(f"{line['id']}: {tempos[line['id']]:.2f} s", flush=True)
    (HERE / "tempos.json").write_text(json.dumps(tempos, indent=1), encoding="utf-8")
    print(f"total de fala: {sum(tempos.values()):.1f} s")


if __name__ == "__main__":
    main(sys.argv[1])
