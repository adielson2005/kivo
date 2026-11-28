"""
Trilha do vídeo: narração (voz.py), música original gerada aqui e efeitos de transição.

    python audio.py

Lê tempos.json e roteiro.json; grava:
- linha.json: quando cada frase começa (a animação segue esses tempos);
- envelope.json: volume da voz a cada quadro (30 fps), para as barras que reagem à fala;
- trilha.wav: a mistura final (48 kHz, estéreo).

A música é sintetizada (acordes, arpejo e batida leve): sem direitos de terceiros.
"""

import json
import subprocess
from pathlib import Path

import imageio_ffmpeg
import numpy as np
import soundfile

HERE = Path(__file__).resolve().parent
SR = 48_000
FPS = 30
BPM = 100
BEAT = 60 / BPM

#: Pausa depois de cada frase (antes da próxima). Maior entre os blocos do vídeo.
GAPS = {
    "gancho": 0.35, "marca": 0.75, "aulas": 0.45, "jogos": 0.45, "dicionario": 0.45,
    "voz": 0.45, "gratis": 0.8, "sonho": 0.15, "escolas": 0.5, "apoio": 0.45,
    "convite": 0.6, "assinatura": 2.2,
}
LEAD = 0.6
rng = np.random.default_rng(7)


def load_voice(name: str) -> np.ndarray:
    """Lê a frase e converte para 48 kHz (ffmpeg, reamostragem de qualidade)."""
    raw = subprocess.run(
        [imageio_ffmpeg.get_ffmpeg_exe(), "-v", "error", "-i", str(HERE / "audio" / f"{name}.wav"),
         "-ar", str(SR), "-ac", "1", "-f", "f32le", "-"],
        capture_output=True, check=True,
    ).stdout
    return np.frombuffer(raw, dtype=np.float32).astype(np.float64)


def timeline() -> tuple[list[dict], float]:
    roteiro = json.loads((HERE / "roteiro.json").read_text(encoding="utf-8"))
    tempos = json.loads((HERE / "tempos.json").read_text(encoding="utf-8"))
    t, out = LEAD, []
    for line in roteiro:
        dur = tempos[line["id"]]
        out.append({"id": line["id"], "text": line["text"], "start": round(t, 3), "dur": dur})
        t += dur + GAPS[line["id"]]
    return out, round(t, 3)


def note(freq: float, length: float, kind: str = "pad") -> np.ndarray:
    n = int(length * SR)
    t = np.arange(n) / SR
    if kind == "pad":
        # Três osciladores levemente desafinados, poucas harmônicas: som macio e largo.
        wave = sum(
            sum(np.sin(2 * np.pi * freq * d * h * t) / h**1.6 for h in range(1, 6))
            for d in (0.997, 1.0, 1.004)
        ) / 3
        attack, release = min(0.9, length / 3), min(1.2, length / 2)
    elif kind == "pluck":
        wave = np.sin(2 * np.pi * freq * t) + 0.35 * np.sin(2 * np.pi * freq * 2 * t)
        env = np.exp(-t * 7)
        return wave * env * np.minimum(1, t / 0.004)
    else:  # baixo
        wave = np.sin(2 * np.pi * freq * t) + 0.2 * np.sin(2 * np.pi * freq * 2 * t)
        attack, release = 0.02, 0.25
    env = np.ones(n)
    a, r = int(attack * SR), int(release * SR)
    env[:a] = np.linspace(0, 1, a)
    env[n - r:] *= np.linspace(1, 0, r)
    return wave * env


def lowpass(x: np.ndarray, cutoff: float) -> np.ndarray:
    alpha = 1 - np.exp(-2 * np.pi * cutoff / SR)
    y = np.empty_like(x)
    acc = 0.0
    for i, v in enumerate(x):  # um polo: só para o pad (rápido o bastante para 46 s)
        acc += alpha * (v - acc)
        y[i] = acc
    return y


def hz(midi: int) -> float:
    return 440 * 2 ** ((midi - 69) / 12)


def music(total: float, sections: dict[str, float]) -> np.ndarray:
    n = int(total * SR)
    out = np.zeros(n)
    bar = BEAT * 4
    # Cmaj7 – Am7 – Fmaj7 – G6 (um acorde por compasso), voz aberta e calma.
    chords = [[48, 55, 59, 64, 67], [45, 52, 55, 60, 64], [41, 48, 52, 57, 64], [43, 50, 55, 59, 64]]
    bass = [36, 33, 29, 31]
    pad = np.zeros(n)
    t = 0.0
    i = 0
    while t < total:
        length = min(bar + 0.6, total - t)
        start = int(t * SR)
        for m in chords[i % 4]:
            seg = note(hz(m), length, "pad") * 0.05
            pad[start:start + len(seg)] += seg[: n - start]
        if t >= sections["aulas"] - 0.1:
            seg = note(hz(bass[i % 4]), bar * 0.95, "bass") * 0.16
            out[start:start + len(seg)] += seg[: n - start]
        t += bar
        i += 1
    out += lowpass(pad, 1800)

    # Arpejo em colcheias a partir das funcionalidades; some no fim, para a assinatura respirar.
    step = BEAT / 2
    t = sections["aulas"] - BEAT
    k = 0
    while t < sections["assinatura"] - 0.2:
        chord = chords[int(t // bar) % 4]
        m = chord[[1, 2, 3, 4, 3, 2][k % 6]] + 12
        seg = note(hz(m), 0.5, "pluck") * 0.045
        s = int(t * SR)
        out[s:s + len(seg)] += seg[: n - s]
        t += step
        k += 1

    # Batida leve (bumbo nos tempos 1 e 3, chimbal nos contratempos) no miolo do vídeo.
    t = sections["aulas"]
    beat = 0
    while t < sections["assinatura"] - 0.3:
        s = int(t * SR)
        if beat % 2 == 0:
            length = int(0.35 * SR)
            tt = np.arange(length) / SR
            kick = np.sin(2 * np.pi * (52 + 90 * np.exp(-tt * 30)) * tt) * np.exp(-tt * 9) * 0.22
            out[s:s + length] += kick[: n - s]
        hat_t = t + BEAT / 2
        hs = int(hat_t * SR)
        length = int(0.05 * SR)
        hat = rng.standard_normal(length) * np.exp(-np.arange(length) / SR * 90) * 0.018
        hat = np.diff(hat, prepend=0)  # tira o grave: só o brilho
        out[hs:hs + length] += hat[: max(0, n - hs)]
        t += BEAT
        beat += 1

    # Entrada suave e acorde final que se desfaz.
    fade_in = int(0.8 * SR)
    out[:fade_in] *= np.linspace(0, 1, fade_in)
    fade_out = int(2.4 * SR)
    out[n - fade_out:] *= np.linspace(1, 0, fade_out) ** 1.5
    return out


def whoosh(length: float = 0.7, up: bool = True) -> np.ndarray:
    n = int(length * SR)
    noise = rng.standard_normal(n)
    t = np.linspace(0, 1, n)
    cut = (300 + 5000 * t) if up else (5300 - 5000 * t)
    y = np.empty(n)
    acc = 0.0
    for i in range(n):
        acc += (1 - np.exp(-2 * np.pi * cut[i] / SR)) * (noise[i] - acc)
        y[i] = acc
    env = np.sin(np.pi * t) ** 2
    return y * env * 0.16


def pop(freq: float = 880) -> np.ndarray:
    n = int(0.12 * SR)
    t = np.arange(n) / SR
    return np.sin(2 * np.pi * freq * (1 + 0.6 * np.exp(-t * 40)) * t) * np.exp(-t * 32) * 0.08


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

    # Volume da voz por quadro (barras da animação) e por amostra (abaixa a música).
    hop = SR // FPS
    frames = int(np.ceil(n / hop))
    rms = np.array([np.sqrt(np.mean(voice[i * hop:(i + 1) * hop] ** 2)) if i * hop < n else 0 for i in range(frames)])
    env_frames = np.clip(rms / max(1e-9, np.percentile(rms[rms > 0], 95)), 0, 1)

    smooth = np.convolve(np.abs(voice), np.ones(int(0.25 * SR)) / int(0.25 * SR), mode="same")
    duck = 1 - 0.55 * np.clip(smooth / max(1e-9, np.percentile(smooth, 90)), 0, 1)

    bed = music(total, starts) * duck
    sfx = np.zeros(n)
    for key, up in [("marca", True), ("aulas", True), ("jogos", True), ("dicionario", True),
                    ("voz", True), ("gratis", True), ("sonho", False), ("apoio", True), ("assinatura", True)]:
        w = whoosh(0.7, up)
        s = max(0, int((starts[key] - 0.45) * SR))
        sfx[s:s + len(w)] += w[: n - s]
    for key, offsets in {"jogos": [0.9, 1.4, 1.9], "dicionario": [1.0, 1.35, 1.7, 2.05], "marca": [0.05]}.items():
        for j, off in enumerate(offsets):
            p = pop(700 + 140 * j)
            s = int((starts[key] + off) * SR)
            sfx[s:s + len(p)] += p[: n - s]

    left = voice * 0.92 + bed * 0.85 + sfx
    right = voice * 0.92 + bed * 0.85 + np.roll(sfx, 240)  # efeitos levemente abertos
    stereo = np.stack([left, right], axis=1)
    stereo *= 0.89 / np.abs(stereo).max()  # pico em -1 dBFS
    soundfile.write(HERE / "trilha.wav", stereo.astype(np.float32), SR, subtype="PCM_24")

    (HERE / "linha.json").write_text(json.dumps({"total": total, "fps": FPS, "linhas": lines}, ensure_ascii=False, indent=1), encoding="utf-8")
    (HERE / "envelope.json").write_text(json.dumps([round(float(x), 3) for x in env_frames]), encoding="utf-8")
    print(f"duração: {total:.1f} s; quadros: {frames}")


if __name__ == "__main__":
    main()
