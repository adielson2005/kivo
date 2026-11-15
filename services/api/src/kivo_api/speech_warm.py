"""
Gera de antemão os áudios da voz do app e guarda no banco, para um servidor que não gera
voz (KIVO_TTS_GENERATE=false, como no plano gratuito do Render):

    python -m kivo_api.speech_warm falas.json [parte/partes]

`falas.json` é a lista de trechos que o app pode ler, gerada pelo app:
`SPEECH_TEXTS_OUT=falas.json jest speechTexts` (em apps/mobile). Roda onde houver o modelo
(KIVO_TTS_MODEL_DIR) e aponta para o banco do servidor (KIVO_DATABASE_URL). A ação do
GitHub "Voz da Dora" faz tudo isso sozinha (ver docs/deploy.md).

Pode rodar quantas vezes quiser: só gera o que ainda não está no banco, e guarda aos
poucos — se parar no meio, a próxima vez continua dali. Com `2/4`, fica só com a 2ª de 4
partes da lista: várias máquinas dividem o trabalho.
"""

import asyncio
import json
import sys
import time
from collections.abc import Iterable
from dataclasses import dataclass
from pathlib import Path
from typing import Any

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from .config import get_settings
from .db import make_engine, make_sessionmaker
from .models import SpeechAudio
from .speech import LANGUAGES, KokoroEngine, SpeechEngine, cache_key, normalize

#: Guarda no banco a cada tantos áudios novos.
BATCH = 20


@dataclass
class WarmResult:
    generated: int = 0
    already: int = 0
    invalid: int = 0


def load_texts(path: Path) -> list[tuple[str, str]]:
    """Lê a lista do app: `[{"lang": "pt-BR", "text": "..."}]` → pares (idioma, texto)."""
    data: Any = json.loads(path.read_text(encoding="utf-8"))
    if not isinstance(data, list):
        raise ValueError("A lista de falas precisa ser uma lista JSON.")
    items = [item for item in data if isinstance(item, dict)]
    return [(str(item.get("lang", "pt-BR")), str(item.get("text", ""))) for item in items]


def part_of(texts: list[tuple[str, str]], part: int, parts: int) -> list[tuple[str, str]]:
    """A parte `part` (de 1 a `parts`) da lista, intercalada: cada parte pega textos de todo tipo."""
    if not 1 <= part <= parts:
        raise ValueError(f"Parte {part} fora de 1..{parts}.")
    return [item for i, item in enumerate(texts) if i % parts == part - 1]


async def _store(sessionmaker: async_sessionmaker[AsyncSession], rows: list[SpeechAudio]) -> None:
    """Guarda um lote numa conexão nova. Se outro processo guardou algum antes, pula esse."""
    async with sessionmaker() as session:
        session.add_all(rows)
        try:
            await session.commit()
            return
        except IntegrityError:
            await session.rollback()
    async with sessionmaker() as session:
        for row in rows:
            if await session.get(SpeechAudio, row.key) is None:
                session.add(SpeechAudio(key=row.key, voice=row.voice, text=row.text, audio=row.audio))
        await session.commit()


async def warm(
    sessionmaker: async_sessionmaker[AsyncSession],
    engine: SpeechEngine,
    texts: Iterable[tuple[str, str]],
    max_chars: int,
    progress: bool = False,
) -> WarmResult:
    """
    Gera o que falta e guarda em lotes. Nenhuma conexão fica aberta enquanto o áudio é
    gerado (minutos por lote): a rede pode derrubar em silêncio uma conexão parada.
    """
    result = WarmResult()
    wanted: dict[str, tuple[str, str]] = {}
    for lang, raw in texts:
        text = normalize(raw)
        if lang not in LANGUAGES or not text or len(text) > max_chars:
            result.invalid += 1
            continue
        wanted.setdefault(cache_key(engine, text, lang), (lang, text))

    have: set[str] = set()
    keys = list(wanted)
    async with sessionmaker() as session:
        for i in range(0, len(keys), 500):
            page = keys[i : i + 500]
            rows = await session.scalars(select(SpeechAudio.key).where(SpeechAudio.key.in_(page)))
            have.update(rows)
    result.already = len(have)
    missing = [(key, *wanted[key]) for key in keys if key not in have]
    if progress:
        print(f"{len(wanted)} trechos: {len(have)} já no banco, {len(missing)} para gerar.", flush=True)

    started = time.monotonic()
    batch: list[SpeechAudio] = []
    for n, (key, lang, text) in enumerate(missing, start=1):
        audio = await asyncio.to_thread(engine.synthesize, text, lang)
        batch.append(SpeechAudio(key=key, voice=engine.voice, text=text, audio=audio))
        result.generated += 1
        if len(batch) == BATCH or n == len(missing):
            await _store(sessionmaker, batch)
            batch = []
            if progress:
                elapsed = time.monotonic() - started
                left = elapsed / n * (len(missing) - n)
                print(f"  {n}/{len(missing)} gerados e guardados (faltam ~{left / 60:.0f} min)", flush=True)
    return result


async def main(path: Path, part: tuple[int, int] | None = None) -> int:
    settings = get_settings()
    if settings.tts_model_dir is None:
        print("Defina KIVO_TTS_MODEL_DIR com a pasta do modelo Kokoro.", file=sys.stderr)
        return 2
    engine = KokoroEngine(settings.tts_model_dir, settings.tts_voice, settings.tts_speed)
    texts = load_texts(path)
    if part:
        texts = part_of(texts, *part)
        print(f"Parte {part[0]} de {part[1]}.", flush=True)
    db = make_engine(settings.database_url, pooled=False)
    try:
        result = await warm(make_sessionmaker(db), engine, texts, settings.tts_max_chars, progress=True)
    finally:
        await db.dispose()
    print(
        f"Pronto: {result.generated} áudios novos, {result.already} já estavam no banco"
        + (f", {result.invalid} trechos ignorados (idioma ou tamanho inválido)." if result.invalid else ".")
    )
    return 0


if __name__ == "__main__":
    if len(sys.argv) not in (2, 3):
        print("Uso: python -m kivo_api.speech_warm <falas.json> [parte/partes]", file=sys.stderr)
        raise SystemExit(2)
    chosen = tuple(int(n) for n in sys.argv[2].split("/")) if len(sys.argv) == 3 else None
    raise SystemExit(asyncio.run(main(Path(sys.argv[1]), chosen if chosen and len(chosen) == 2 else None)))
