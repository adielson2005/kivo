"""
Junta áudios MP3 da voz do app sem decodificar: frase + frase = a fala inteira.

Serve quando o app pede um trecho com várias frases que já têm áudio uma a uma (um app antigo,
que juntava frases num trecho só, ou um texto que mistura frases conhecidas): em vez de deixar
o trecho para a voz do aparelho, a API cola os quadros MP3 das frases, na ordem.

Puro Python, sem decodificar nem gerar nada: roda no plano gratuito (Render, Vercel), onde o
modelo de voz não está carregado. O quadro de cabeçalho (Xing/Info/VBRI) de cada parte sai —
ele diz a duração de uma frase só e confundiria o tocador.
"""

from dataclasses import dataclass

# Kbit/s por índice: MPEG-1 camada III e MPEG-2/2.5 camada III.
_BITRATES_V1 = (0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320, 0)
_BITRATES_V2 = (0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160, 0)
# Versão (bits do cabeçalho) → taxas de amostragem: 3 = MPEG-1, 2 = MPEG-2, 0 = MPEG-2.5.
_RATES = {3: (44100, 48000, 32000), 2: (22050, 24000, 16000), 0: (11025, 12000, 8000)}


@dataclass(frozen=True)
class Frames:
    """Os quadros de áudio de um MP3 (sem etiquetas nem cabeçalho), e quanto ele dura."""

    data: bytes
    samples: int
    rate: int

    @property
    def ms(self) -> int:
        return round(self.samples * 1000 / self.rate)


def _id3_end(mp3: bytes) -> int:
    """Onde começa o áudio: pula a etiqueta ID3v2 do começo, se houver."""
    if len(mp3) < 10 or mp3[:3] != b"ID3":
        return 0
    size = (mp3[6] << 21) | (mp3[7] << 14) | (mp3[8] << 7) | mp3[9]
    footer = 10 if mp3[5] & 0x10 else 0
    return 10 + size + footer


def _is_header_frame(frame: bytes, version: int) -> bool:
    """Quadro Xing/Info (LAME) ou VBRI (Fraunhofer): metadados, não som."""
    mono = (frame[3] >> 6) == 3
    side = (17 if mono else 32) if version == 3 else (9 if mono else 17)
    crc = 0 if frame[1] & 1 else 2
    at = 4 + crc + side
    return frame[at : at + 4] in (b"Xing", b"Info") or frame[36:40] == b"VBRI"


def frames(mp3: bytes) -> Frames | None:
    """Os quadros de camada III do arquivo. Nada que não seja MP3 assim: `None`."""
    pos = _id3_end(mp3)
    end = len(mp3) - 128 if len(mp3) >= 128 and mp3[-128:-125] == b"TAG" else len(mp3)
    out = bytearray()
    samples = 0
    rate: int | None = None
    first = True
    while pos + 4 <= end:
        h = mp3[pos : pos + 4]
        if h[0] != 0xFF or (h[1] & 0xE0) != 0xE0:
            return None
        version = (h[1] >> 3) & 3
        layer = (h[1] >> 1) & 3
        bitrate_index = h[2] >> 4
        rate_index = (h[2] >> 2) & 3
        if version == 1 or layer != 1 or bitrate_index in (0, 15) or rate_index == 3:
            return None
        bitrate = (_BITRATES_V1 if version == 3 else _BITRATES_V2)[bitrate_index] * 1000
        frame_rate = _RATES[version][rate_index]
        per_frame = 1152 if version == 3 else 576
        size = per_frame // 8 * bitrate // frame_rate + ((h[2] >> 1) & 1)
        if rate is not None and frame_rate != rate:
            return None
        rate = frame_rate
        if pos + size > end:
            break  # último quadro cortado: fica de fora
        frame = mp3[pos : pos + size]
        if not (first and _is_header_frame(frame, version)):
            out += frame
            samples += per_frame
        first = False
        pos += size
    if rate is None or not out:
        return None
    return Frames(bytes(out), samples, rate)


def join(parts: list[bytes]) -> tuple[bytes, list[int]] | None:
    """
    Os MP3 colados, e onde cada parte começa (ms). `None` se alguma parte não for MP3 de
    camada III ou se as taxas de amostragem forem diferentes (não dá para colar).
    """
    pieces = [frames(p) for p in parts]
    if not pieces or any(p is None for p in pieces):
        return None
    ok = [p for p in pieces if p is not None]
    if len({p.rate for p in ok}) != 1:
        return None
    starts: list[int] = []
    at = 0
    for p in ok:
        starts.append(at)
        at += p.ms
    return b"".join(p.data for p in ok), starts


def join_cues(cues: list[list[tuple[int, str]] | None], starts: list[int]) -> list[tuple[int, str]] | None:
    """A boca do mascote das partes, na linha do tempo da fala inteira. Falta uma: `None`."""
    if any(c is None for c in cues):
        return None
    out: list[tuple[int, str]] = []
    for part, start in zip(cues, starts, strict=True):
        for ms, shape in part or []:
            if out and out[-1][1] == shape:
                continue
            out.append((start + ms, shape))
    return out
