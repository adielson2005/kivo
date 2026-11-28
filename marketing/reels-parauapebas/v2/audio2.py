"""
Trilha v2: narração (voz2.py) tratada, música original e efeitos.

    python audio2.py

Grava:
- linha.json: início de cada frase e de cada palavra no vídeo (a animação e as legendas
  seguem esses tempos), 60 quadros por segundo;
- envelope.json: volume da voz a cada quadro (a boca do mascote e o pulso das legendas);
- trilha.wav: mistura final (48 kHz, estéreo, 24 bits).

A voz passa por um tratamento leve (sem robótica): corta o grave inútil, um pouco de
presença e de "ar", compressão suave e uma sala bem curta, para soar gravada num estúdio
pequeno e não "saindo do computador".
"""

import json
import subprocess
import sys
import unicodedata
from difflib import SequenceMatcher
from pathlib import Path

import imageio_ffmpeg
import numpy as np
import soundfile

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))
import audio as v1  # noqa: E402  (música e efeitos da v1: acordes, arpejo, batida, whoosh, pop)

SR = v1.SR
FPS = 60
#: Pausa depois de cada frase. Curtas: o vídeo não pode "respirar" demais (retenção).
GAPS = {
    "gancho": 0.25, "marca": 0.55, "aulas": 0.3, "jogos": 0.3, "dicionario": 0.3,
    "voz": 0.35, "gratis": 0.6, "sonho": 0.12, "escolas": 0.4, "apoio": 0.35,
    "convite": 0.45, "assinatura": 2.0,
}
LEAD = 0.35
#: Ajuste fino da voz: um pouco mais aguda (menos "grossa") e mais rápida, sem mudar as frases.
PITCH = 2 ** (1.5 / 12)   # +1,5 semitom
SPEED = 1.12              # 12% mais rápida
VOICE_FILTER = ",".join([
    "highpass=f=75",
    "equalizer=f=220:t=q:w=1.1:g=-1.5",   # menos "caixa"
    "equalizer=f=3200:t=q:w=1.0:g=2.2",   # presença (inteligível no celular)
    "equalizer=f=9500:t=q:w=0.9:g=1.5",   # ar
    "acompressor=threshold=-20dB:ratio=2.5:attack=8:release=120:makeup=2",
    "aecho=0.88:0.5:18|31:0.07|0.04",     # sala curtinha (quase imperceptível)
])


def load_voice(name: str) -> np.ndarray:
    path = HERE / "audio" / f"{name}.wav"
    rate = soundfile.info(str(path)).samplerate
    # asetrate sobe o tom (e a velocidade); atempo completa só a velocidade que falta.
    shift = f"asetrate={rate * PITCH:.0f},aresample={rate},atempo={SPEED / PITCH:.4f}"
    raw = subprocess.run(
        [imageio_ffmpeg.get_ffmpeg_exe(), "-v", "error", "-i", str(path),
         "-af", f"{shift},{VOICE_FILTER}", "-ar", str(SR), "-ac", "1", "-f", "f32le", "-"],
        capture_output=True, check=True,
    ).stdout
    return np.frombuffer(raw, dtype=np.float32).astype(np.float64)


def plain(word: str) -> str:
    t = unicodedata.normalize("NFKD", word.lower())
    return "".join(c for c in t if c.isalnum() and not unicodedata.combining(c))


def align(text: str, heard: list[dict]) -> list[dict]:
    """
    Palavras do roteiro (como devem aparecer na legenda) com os tempos que o Whisper ouviu.
    Onde o Whisper escreveu diferente ("para" no lugar de "pra", nome de cidade), o tempo
    daquele trecho é dividido entre as palavras do roteiro pelo tamanho de cada uma.
    """
    words = text.split()
    out: list[dict | None] = [None] * len(words)
    sm = SequenceMatcher(None, [plain(w) for w in words], [plain(h["w"]) for h in heard], autojunk=False)
    for op, i1, i2, j1, j2 in sm.get_opcodes():
        if op == "equal":
            for k in range(i2 - i1):
                out[i1 + k] = {"w": words[i1 + k], "s": heard[j1 + k]["s"], "e": heard[j1 + k]["e"]}
        elif op == "replace":
            start, end = heard[j1]["s"], heard[j2 - 1]["e"]
            sizes = [max(1, len(plain(w))) for w in words[i1:i2]]
            total, acc = sum(sizes), 0
            for k, size in enumerate(sizes):
                a = start + (end - start) * acc / total
                acc += size
                out[i1 + k] = {"w": words[i1 + k], "s": round(a, 3), "e": round(start + (end - start) * acc / total, 3)}
    for k, item in enumerate(out):  # palavras que o Whisper não ouviu: entre as vizinhas
        if item is None:
            prev = out[k - 1]["e"] if k and out[k - 1] else 0.0
            nxt = next((x["s"] for x in out[k + 1:] if x), prev + 0.2)
            out[k] = {"w": words[k], "s": prev, "e": max(prev + 0.05, nxt)}
    return [x for x in out if x]


def timeline() -> tuple[list[dict], float]:
    roteiro = json.loads((HERE / "roteiro.json").read_text(encoding="utf-8"))
    palavras = json.loads((HERE / "palavras.json").read_text(encoding="utf-8"))
    t, out = LEAD, []
    for line in roteiro:
        p = palavras[line["id"]]
        dur = p["dur"] / SPEED
        words = align(line["text"], p["words"])
        out.append({
            "id": line["id"], "text": line["text"], "destaque": line.get("destaque", []),
            "start": round(t, 3), "dur": round(dur, 3),
            "words": [{**w, "s": round(t + w["s"] / SPEED, 3), "e": round(t + w["e"] / SPEED, 3)} for w in words],
        })
        t += dur + GAPS[line["id"]]
    return out, round(t, 3)


def impact() -> np.ndarray:
    """Batida grave curta (a marca entra)."""
    n = int(0.9 * SR)
    t = np.arange(n) / SR
    body = np.sin(2 * np.pi * (45 + 70 * np.exp(-t * 18)) * t) * np.exp(-t * 4.5)
    click = np.random.default_rng(3).standard_normal(n) * np.exp(-t * 120) * 0.25
    return (body + click) * 0.32


def riser(length: float) -> np.ndarray:
    """Subida de ruído filtrado antes de um momento forte."""
    w = v1.whoosh(length, True)
    return w * np.linspace(0.2, 1.4, len(w))


def main() -> None:
    lines, total = timeline()
    starts = {line["id"]: line["start"] for line in lines}
    n = int(total * SR)

    voice = np.zeros(n)
    for line in lines:
        v = load_voice(line["id"])
        s = int(line["start"] * SR)
        voice[s:s + len(v)] += v[: n - s]
    voice *= 0.95 / max(1e-9, np.abs(voice).max())

    hop = SR // FPS
    frames = int(np.ceil(n / hop))
    rms = np.array([np.sqrt(np.mean(voice[i * hop:(i + 1) * hop] ** 2)) if i * hop < n else 0 for i in range(frames)])
    env = np.clip(rms / max(1e-9, np.percentile(rms[rms > 0], 92)), 0, 1)
    # Suaviza um pouco (a boca não "treme" quadro a quadro).
    env = np.convolve(env, np.ones(3) / 3, mode="same")

    smooth = np.convolve(np.abs(voice), np.ones(int(0.25 * SR)) / int(0.25 * SR), mode="same")
    duck = 1 - 0.6 * np.clip(smooth / max(1e-9, np.percentile(smooth, 90)), 0, 1)
    bed = v1.music(total, starts) * duck

    sfx = np.zeros(n)

    def put(sound: np.ndarray, at: float, gain: float = 1.0) -> None:
        s = max(0, int(at * SR))
        sfx[s:s + len(sound)] += sound[: max(0, n - s)] * gain

    put(riser(1.0), starts["marca"] - 1.0, 0.9)
    put(impact(), starts["marca"] - 0.04)
    for key in ["aulas", "jogos", "dicionario", "voz", "gratis", "apoio", "convite", "assinatura"]:
        put(v1.whoosh(0.6, True), starts[key] - 0.42)
    put(v1.whoosh(0.8, False), starts["sonho"] - 0.55)
    for key, offsets in {"aulas": [0.9, 1.35, 1.8], "jogos": [1.0, 1.5, 2.0], "dicionario": [0.9, 1.25, 1.6, 1.95],
                         "apoio": [1.0, 1.35, 1.7], "escolas": [0.15, 0.55, 0.85]}.items():
        for j, off in enumerate(offsets):
            put(v1.pop(700 + 140 * j), starts[key] + off)
    put(impact() * 0.6, starts["escolas"] + 1.6)  # carimbo "gratuitos"

    left = voice * 0.95 + bed * 0.8 + sfx
    right = voice * 0.95 + bed * 0.8 + np.roll(sfx, 240)
    stereo = np.stack([left, right], axis=1)
    stereo *= 0.89 / np.abs(stereo).max()
    soundfile.write(HERE / "trilha.wav", stereo.astype(np.float32), SR, subtype="PCM_24")

    (HERE / "linha.json").write_text(json.dumps({"total": total, "fps": FPS, "linhas": lines}, ensure_ascii=False, indent=1), encoding="utf-8")
    (HERE / "envelope.json").write_text(json.dumps([round(float(x), 3) for x in env]), encoding="utf-8")
    print(f"total {total:.1f} s, {len(lines)} frases")


if __name__ == "__main__":
    main()
