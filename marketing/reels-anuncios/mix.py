"""
Trilha de cada vídeo: narração (voz.py) tratada, música original e efeitos.

    python mix.py <video>

Grava em <video>/:
- linha.json: início de cada frase e de cada palavra no vídeo (60 quadros por segundo);
- envelope.json: volume da voz a cada quadro (boca do mascote e pulso das legendas);
- trilha.wav: mistura final (48 kHz, estéreo).

No roteiro.json, por frase: `gap` (pausa depois dela), `drop: true` (a música entra inteira
ali; antes disso fica abafada, só com o pulso) e `sons` (efeitos: [tipo, quando], com "quando"
em segundos a partir do começo da frase ou "fim+x" a partir do fim dela).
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
from scipy.signal import butter, sosfilt

HERE = Path(__file__).resolve().parent
SR = 48_000
FPS = 60
LEAD = 0.25
BPM = 122
BEAT = 60 / BPM
rng = np.random.default_rng(7)

VOICE_FILTER = ",".join([
    "highpass=f=80",
    "equalizer=f=250:t=q:w=1.2:g=-1.5",
    "equalizer=f=3000:t=q:w=1.0:g=2.5",
    "equalizer=f=10000:t=q:w=0.9:g=1.5",
    "acompressor=threshold=-20dB:ratio=3:attack=6:release=110:makeup=2.5",
])


def load_voice(folder: Path, name: str) -> np.ndarray:
    raw = subprocess.run(
        [imageio_ffmpeg.get_ffmpeg_exe(), "-v", "error", "-i", str(folder / "audio" / f"{name}.wav"),
         "-af", VOICE_FILTER, "-ar", str(SR), "-ac", "1", "-f", "f32le", "-"],
        capture_output=True, check=True,
    ).stdout
    return np.frombuffer(raw, dtype=np.float32).astype(np.float64)


def plain(word: str) -> str:
    t = unicodedata.normalize("NFKD", word.lower())
    return "".join(c for c in t if c.isalnum() and not unicodedata.combining(c))


def align(text: str, heard: list[dict]) -> list[dict]:
    """Palavras da legenda (o `text`) com os tempos que o Whisper ouviu na fala."""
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
    for k, item in enumerate(out):
        if item is None:
            prev = out[k - 1]["e"] if k and out[k - 1] else 0.0
            nxt = next((x["s"] for x in out[k + 1:] if x), prev + 0.2)
            out[k] = {"w": words[k], "s": prev, "e": max(prev + 0.05, nxt)}
    return [x for x in out if x]


def timeline(folder: Path) -> tuple[list[dict], float]:
    roteiro = json.loads((folder / "roteiro.json").read_text(encoding="utf-8"))
    palavras = json.loads((folder / "palavras.json").read_text(encoding="utf-8"))
    t, out = LEAD, []
    for line in roteiro:
        p = palavras[line["id"]]
        words = align(line["text"], p["words"])
        out.append({
            **{k: line[k] for k in ("id", "text") if k in line},
            "destaque": line.get("destaque", []), "drop": line.get("drop", False), "sons": line.get("sons", []),
            "start": round(t, 3), "dur": p["dur"],
            "words": [{**w, "s": round(t + w["s"], 3), "e": round(t + w["e"], 3)} for w in words],
        })
        t += p["dur"] + line.get("gap", 0.3)
    return out, round(t, 3)


# ------------------------------------------------------------------ instrumentos
def env_ad(n: int, attack: float, decay: float) -> np.ndarray:
    t = np.arange(n) / SR
    return np.minimum(1, t / max(attack, 1e-4)) * np.exp(-t / max(decay, 1e-4))


def hz(midi: float) -> float:
    return 440 * 2 ** ((midi - 69) / 12)


def saw(freq: float, n: int, detune: float = 0.0) -> np.ndarray:
    t = np.arange(n) / SR
    out = np.zeros(n)
    for d in ([1.0] if not detune else [1 - detune, 1.0, 1 + detune]):
        ph = (freq * d * t) % 1.0
        out += 2 * ph - 1
    return out / (1 if not detune else 3)


def lp(x: np.ndarray, cutoff: float, order: int = 2) -> np.ndarray:
    return sosfilt(butter(order, cutoff, "low", fs=SR, output="sos"), x)


def hp(x: np.ndarray, cutoff: float, order: int = 2) -> np.ndarray:
    return sosfilt(butter(order, cutoff, "high", fs=SR, output="sos"), x)


def bp(x: np.ndarray, lo: float, hi: float) -> np.ndarray:
    return sosfilt(butter(2, [lo, hi], "band", fs=SR, output="sos"), x)


def kick() -> np.ndarray:
    n = int(0.42 * SR)
    t = np.arange(n) / SR
    body = np.sin(2 * np.pi * np.cumsum(48 + 140 * np.exp(-t * 32)) / SR) * np.exp(-t * 7.5)
    click = rng.standard_normal(n) * np.exp(-t * 300) * 0.3
    return np.tanh((body + click) * 1.6) * 0.5


def clap() -> np.ndarray:
    n = int(0.25 * SR)
    t = np.arange(n) / SR
    noise = bp(rng.standard_normal(n), 900, 5200)
    env = sum(np.exp(-np.maximum(0, t - d) * 60) * (t >= d) for d in (0, 0.011, 0.022)) * 0.4 + np.exp(-t * 18) * (t >= 0.022)
    return noise * env * 0.22


def hat(open_: bool = False) -> np.ndarray:
    n = int((0.16 if open_ else 0.05) * SR)
    t = np.arange(n) / SR
    return hp(rng.standard_normal(n), 7000) * np.exp(-t * (22 if open_ else 80)) * 0.08


def pluck(freq: float, length: float = 0.3) -> np.ndarray:
    n = int(length * SR)
    x = saw(freq, n, 0.006) * env_ad(n, 0.003, 0.11)
    return lp(x, 3800) * 0.11


def bass_note(freq: float, length: float) -> np.ndarray:
    n = int(length * SR)
    x = saw(freq, n) * 0.6 + np.sin(2 * np.pi * freq * np.arange(n) / SR)
    e = env_ad(n, 0.004, length * 0.7)
    return lp(x * e, 420) * 0.28


def pad_chord(notes: list[int], length: float) -> np.ndarray:
    n = int(length * SR)
    x = sum(saw(hz(m), n, 0.004) for m in notes) / len(notes)
    t = np.arange(n) / SR
    e = np.minimum(1, t / 0.25) * np.minimum(1, (length - t) / 0.3)
    return lp(x * e, 1500) * 0.12


def music(total: float, drop: float, end: float) -> np.ndarray:
    """122 BPM, Lá menor: Am – F – C – G. Antes do drop, só pad e pulso abafados."""
    n = int(total * SR)
    out = np.zeros(n)
    bar = BEAT * 4
    chords = [[57, 60, 64, 69], [53, 57, 60, 65], [55, 60, 64, 67], [55, 59, 62, 67]]
    roots = [45, 41, 48, 43]
    arp = [0, 1, 2, 3, 2, 1, 2, 3]

    def put(x: np.ndarray, at: float, gain: float = 1.0) -> None:
        s = int(at * SR)
        if s >= n or s < 0:
            return
        out[s:s + len(x)] += x[: n - s] * gain

    t, i = 0.0, 0
    while t < end:
        ch = chords[i % 4]
        put(pad_chord(ch, bar + 0.05), t)
        for b in range(4):
            bt = t + b * BEAT
            if bt >= end:
                break
            full = bt >= drop - 0.01
            put(kick(), bt, 1.0 if full else 0.55)
            if full:
                if b % 2 == 1:
                    put(clap(), bt)
                put(hat(), bt + BEAT / 2)
                put(hat(), bt + BEAT / 4, 0.5)
                put(hat(), bt + 3 * BEAT / 4, 0.5)
                put(bass_note(hz(roots[i % 4]), BEAT * 0.45), bt + BEAT / 2)
                put(bass_note(hz(roots[i % 4]), BEAT * 0.3), bt, 0.7)
            for k in range(2):
                m = ch[arp[(b * 2 + k) % 8]] + 12
                put(pluck(hz(m)), bt + k * BEAT / 2, 1.0 if full else 0.55)
        t += bar
        i += 1
    # Antes do drop: abafado (só o grave do pad e um pulso), como quem ainda está "chegando".
    d = int(drop * SR)
    if d > 0:
        out[:d] = lp(out[:d], 700, 4) * 1.5
    # Acorde final que se desfaz.
    put(pad_chord([57, 60, 64, 69, 76], 3.2) * 1.4, end)
    put(kick() * 0.9, end)
    fade = int(1.8 * SR)
    out[n - fade:] *= np.linspace(1, 0, fade) ** 1.6
    return out


def whoosh(length: float = 0.5, up: bool = True) -> np.ndarray:
    n = int(length * SR)
    t = np.linspace(0, 1, n)
    noise = rng.standard_normal(n)
    lo = hp(lp(noise, 2500), 300)
    hi = hp(noise, 3000)
    mix = (lo * (1 - t) + hi * t) if up else (hi * (1 - t) + lo * t)
    return mix * np.sin(np.pi * t) ** 2 * 0.22


def riser(length: float = 1.2) -> np.ndarray:
    n = int(length * SR)
    t = np.linspace(0, 1, n)
    x = hp(rng.standard_normal(n), 1500) * t**2 * 0.25
    tone = np.sin(2 * np.pi * np.cumsum(300 + 900 * t**2) / SR) * t**2 * 0.05
    return x + tone


def impact() -> np.ndarray:
    n = int(1.0 * SR)
    t = np.arange(n) / SR
    body = np.sin(2 * np.pi * np.cumsum(40 + 90 * np.exp(-t * 14)) / SR) * np.exp(-t * 3.5)
    noise = lp(rng.standard_normal(n), 3000) * np.exp(-t * 14) * 0.4
    return np.tanh((body + noise) * 1.4) * 0.45


def pop(freq: float = 900) -> np.ndarray:
    n = int(0.12 * SR)
    t = np.arange(n) / SR
    return np.sin(2 * np.pi * freq * (1 + 0.7 * np.exp(-t * 40)) * t) * np.exp(-t * 30) * 0.16


def tick(high: bool = False) -> np.ndarray:
    n = int(0.09 * SR)
    t = np.arange(n) / SR
    f = 1900 if high else 1300
    return (np.sin(2 * np.pi * f * t) + 0.5 * np.sin(2 * np.pi * f * 2.01 * t)) * np.exp(-t * 55) * 0.28


def ding() -> np.ndarray:
    n = int(1.1 * SR)
    t = np.arange(n) / SR
    x = sum(np.sin(2 * np.pi * hz(m) * t) * np.exp(-t * d) for m, d in ((88, 4), (95, 5), (100, 7)))
    return x * 0.12 * np.minimum(1, t / 0.003)


def buzz() -> np.ndarray:
    n = int(0.35 * SR)
    t = np.arange(n) / SR
    return lp(saw(110, n), 1200) * np.exp(-t * 6) * 0.22


SOUNDS = {"whoosh": lambda: whoosh(0.5, True), "down": lambda: whoosh(0.6, False), "riser": riser, "impact": impact,
          "pop": pop, "pop2": lambda: pop(1250), "tick": tick, "tock": lambda: tick(True), "ding": ding, "buzz": buzz}


def main(video: str) -> None:
    folder = HERE / video
    lines, total = timeline(folder)
    total = round(total + 1.4, 3)
    starts = {line["id"]: line["start"] for line in lines}
    ends = {line["id"]: line["start"] + line["dur"] for line in lines}
    n = int(total * SR)

    voice = np.zeros(n)
    for line in lines:
        v = load_voice(folder, line["id"])
        s = int(line["start"] * SR)
        voice[s:s + len(v)] += v[: n - s]
    voice *= 0.95 / max(1e-9, np.abs(voice).max())

    hop = SR // FPS
    frames = int(np.ceil(n / hop))
    rms = np.array([np.sqrt(np.mean(voice[i * hop:(i + 1) * hop] ** 2)) if i * hop < n else 0 for i in range(frames)])
    env = np.clip(rms / max(1e-9, np.percentile(rms[rms > 0], 92)), 0, 1)
    env = np.convolve(env, np.ones(3) / 3, mode="same")

    drop = next((line["start"] for line in lines if line["drop"]), lines[1]["start"])
    sign = starts["assinatura"]
    smooth = np.convolve(np.abs(voice), np.ones(int(0.2 * SR)) / int(0.2 * SR), mode="same")
    duck = 1 - 0.55 * np.clip(smooth / max(1e-9, np.percentile(smooth, 90)), 0, 1)
    bed = music(total, drop, sign) * duck

    sfx = np.zeros(n)

    def put(sound: np.ndarray, at: float, gain: float = 1.0) -> None:
        s = max(0, int(at * SR))
        sfx[s:s + len(sound)] += sound[: max(0, n - s)] * gain

    put(riser(1.1), drop - 1.1, 0.9)
    put(impact(), drop - 0.03)
    for line in lines:
        for kind, when in line["sons"]:
            at = ends[line["id"]] + float(when[4:]) if isinstance(when, str) else line["start"] + float(when)
            put(SOUNDS[kind](), at)

    left = voice * 1.0 + bed * 0.55 + sfx
    right = voice * 1.0 + bed * 0.55 + np.roll(sfx, 200)
    stereo = np.stack([left, right], axis=1)
    stereo *= 0.89 / np.abs(stereo).max()
    soundfile.write(folder / "trilha.wav", stereo.astype(np.float32), SR, subtype="PCM_24")
    (folder / "linha.json").write_text(json.dumps({"total": total, "fps": FPS, "linhas": lines}, ensure_ascii=False, indent=1), encoding="utf-8")
    (folder / "envelope.json").write_text(json.dumps([round(float(x), 3) for x in env]), encoding="utf-8")
    print(f"{video}: {total:.1f} s, drop em {drop:.2f} s")


if __name__ == "__main__":
    main(sys.argv[1])
