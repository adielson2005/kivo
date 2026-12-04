"""
Gera de antemão os áudios da voz do app e guarda no banco, para um servidor que não gera
voz (KIVO_TTS_GENERATE=false, como no plano gratuito do Render):

    python -m kivo_api.speech_warm falas.json [parte/partes]
    python -m kivo_api.speech_warm falas.json --limpar
    python -m kivo_api.speech_warm --faltando
    python -m kivo_api.speech_warm --contar-faltando

`falas.json` é a lista de trechos que o app pode ler, gerada pelo app:
`SPEECH_TEXTS_OUT=falas.json jest speechTexts` (em apps/mobile). Roda onde houver o modelo
(KIVO_TTS_MODEL_DIR) e aponta para o banco do servidor (KIVO_DATABASE_URL). A ação do
GitHub "Voz do app" faz tudo isso sozinha (ver docs/deploy.md).

Pode rodar quantas vezes quiser: só gera o que ainda não está no banco, e guarda aos
poucos — se parar no meio, a próxima vez continua dali. Com `2/4`, fica só com a 2ª de 4
partes da lista: várias máquinas dividem o trabalho.

`--limpar` não gera nada: apaga do banco os áudios que não estão na lista (de uma voz,
velocidade ou modelo antigo, ou de um texto que mudou). Sem isso, cada troca de voz deixaria
uma cópia inteira esquecida no banco. Rode depois de gerar tudo. Os trechos anotados como
"faltou áudio" (abaixo) ficam.

`--faltando` gera os trechos que o app pediu e não tinham áudio (a API anota cada um na tabela
`speech_miss`): textos fora da lista, como os de um app antigo. A ação "Voz do app" roda isso de
tempos em tempos, e a voz do app se completa sozinha.
"""

import asyncio
import json
import sys
import time
from collections.abc import Iterable
from dataclasses import dataclass
from datetime import timedelta
from pathlib import Path
from typing import Any

from sqlalchemy import delete, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from .config import get_settings
from .db import make_engine, make_sessionmaker, utcnow
from .lipsync import mouth_from_audio
from .models import SpeechAudio, SpeechMiss
from .speech import (
    LANGUAGES,
    SpeechEngine,
    VoiceId,
    build_engine,
    cache_key,
    normalize,
    voice_identity,
)

#: Guarda no banco a cada tantos áudios novos.
BATCH = 20
#: Trecho anotado como "faltou áudio" que ninguém pede há tanto tempo sai da lista (e o áudio dele
#: sai do banco na limpeza seguinte).
MISS_DAYS = 60
#: Quantos trechos anotados uma rodada gera, no máximo (os mais pedidos primeiro).
MISS_BATCH = 400


@dataclass
class WarmResult:
    generated: int = 0
    already: int = 0
    invalid: int = 0
    #: Áudios que já existiam e ganharam a boca do mascote agora.
    mouths: int = 0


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
                session.add(
                    SpeechAudio(key=row.key, voice=row.voice, text=row.text, audio=row.audio, mouth=row.mouth)
                )
        await session.commit()


def _wanted(
    voice: VoiceId, texts: Iterable[tuple[str, str]], max_chars: int
) -> tuple[dict[str, tuple[str, str]], int]:
    """Chave de cada trecho válido → (idioma, texto); e quantos trechos ficaram de fora."""
    wanted: dict[str, tuple[str, str]] = {}
    invalid = 0
    for lang, raw in texts:
        text = normalize(raw)
        if lang not in LANGUAGES or not text or len(text) > max_chars:
            invalid += 1
            continue
        wanted.setdefault(cache_key(voice, text, lang), (lang, text))
    return wanted, invalid


async def missed_texts(sessionmaker: async_sessionmaker[AsyncSession]) -> list[tuple[str, str]]:
    """Os trechos anotados como "faltou áudio", os mais pedidos primeiro; esquece os antigos."""
    async with sessionmaker() as session:
        await session.execute(
            delete(SpeechMiss).where(SpeechMiss.last_seen < utcnow() - timedelta(days=MISS_DAYS))
        )
        await session.commit()
        rows = await session.execute(
            select(SpeechMiss.lang, SpeechMiss.text).order_by(
                SpeechMiss.hits.desc(), SpeechMiss.last_seen.desc()
            )
        )
        return [(str(lang), str(text)) for lang, text in rows]


async def count_missing(
    sessionmaker: async_sessionmaker[AsyncSession], voice: VoiceId, max_chars: int
) -> int:
    """Quantos trechos anotados ainda não têm áudio (a ação só carrega o modelo se houver)."""
    wanted, _ = _wanted(voice, await missed_texts(sessionmaker), max_chars)
    keys = list(wanted)
    have = 0
    async with sessionmaker() as session:
        for i in range(0, len(keys), 500):
            page = keys[i : i + 500]
            have += len(list(await session.scalars(select(SpeechAudio.key).where(SpeechAudio.key.in_(page)))))
    return len(keys) - have


async def prune(
    sessionmaker: async_sessionmaker[AsyncSession],
    voice: VoiceId,
    texts: Iterable[tuple[str, str]],
    max_chars: int,
) -> int:
    """
    Apaga os áudios que não estão na lista nem entre os trechos anotados como "faltou áudio".
    Lista vazia: não apaga nada.
    """
    keep = set(_wanted(voice, texts, max_chars)[0])
    if not keep:
        return 0
    keep |= set(_wanted(voice, await missed_texts(sessionmaker), max_chars)[0])
    async with sessionmaker() as session:
        stale = [key for key in await session.scalars(select(SpeechAudio.key)) if key not in keep]
        for i in range(0, len(stale), 500):
            await session.execute(delete(SpeechAudio).where(SpeechAudio.key.in_(stale[i : i + 500])))
        await session.commit()
    return len(stale)


async def warm(
    sessionmaker: async_sessionmaker[AsyncSession],
    engine: SpeechEngine,
    texts: Iterable[tuple[str, str]],
    max_chars: int,
    progress: bool = False,
    limit: int | None = None,
) -> WarmResult:
    """
    Gera o que falta e guarda em lotes. Nenhuma conexão fica aberta enquanto o áudio é
    gerado (minutos por lote): a rede pode derrubar em silêncio uma conexão parada.
    """
    result = WarmResult()
    wanted, result.invalid = _wanted(engine, texts, max_chars)

    have: set[str] = set()
    keys = list(wanted)
    async with sessionmaker() as session:
        for i in range(0, len(keys), 500):
            page = keys[i : i + 500]
            rows = await session.scalars(select(SpeechAudio.key).where(SpeechAudio.key.in_(page)))
            have.update(rows)
    result.already = len(have)
    missing = [(key, *wanted[key]) for key in keys if key not in have][:limit]
    if progress:
        print(f"{len(wanted)} trechos: {len(have)} já no banco, {len(missing)} para gerar.", flush=True)

    started = time.monotonic()
    batch: list[SpeechAudio] = []
    for n, (key, lang, text) in enumerate(missing, start=1):
        audio = await asyncio.to_thread(engine.synthesize, text, lang)
        mouth = await asyncio.to_thread(mouth_from_audio, audio)
        batch.append(SpeechAudio(key=key, voice=engine.voice, text=text, audio=audio, mouth=mouth))
        result.generated += 1
        if len(batch) == BATCH or n == len(missing):
            await _store(sessionmaker, batch)
            batch = []
            if progress:
                elapsed = time.monotonic() - started
                left = elapsed / n * (len(missing) - n)
                print(f"  {n}/{len(missing)} gerados e guardados (faltam ~{left / 60:.0f} min)", flush=True)
    result.mouths = await add_mouths(sessionmaker, [key for key in keys if key in have])
    return result


async def add_mouths(sessionmaker: async_sessionmaker[AsyncSession], keys: list[str]) -> int:
    """Calcula a boca do mascote dos áudios guardados antes de ela existir (coluna vazia)."""
    done = 0
    for i in range(0, len(keys), BATCH):
        page = keys[i : i + BATCH]
        async with sessionmaker() as session:
            rows = list(
                await session.scalars(
                    select(SpeechAudio).where(SpeechAudio.key.in_(page), SpeechAudio.mouth.is_(None))
                )
            )
            for row in rows:
                row.mouth = await asyncio.to_thread(mouth_from_audio, row.audio)
                done += row.mouth is not None
            await session.commit()
    return done


async def main(
    path: Path | None,
    part: tuple[int, int] | None = None,
    clean: bool = False,
    misses: bool = False,
    count: bool = False,
) -> int:
    settings = get_settings()
    if count:
        voice = voice_identity(settings)
        db = make_engine(settings.database_url, pooled=False)
        try:
            print(await count_missing(make_sessionmaker(db), voice, settings.tts_max_chars))
        finally:
            await db.dispose()
        return 0
    if clean:
        voice = voice_identity(settings)
        db = make_engine(settings.database_url, pooled=False)
        try:
            removed = await prune(
                make_sessionmaker(db), voice, load_texts(path) if path else [], settings.tts_max_chars
            )
        finally:
            await db.dispose()
        print(f"Limpeza: {removed} áudios fora da lista apagados.")
        return 0
    engine = build_engine(settings)
    if engine is None:
        if settings.tts_provider == "elevenlabs":
            print(
                "Defina KIVO_ELEVENLABS_API_KEY e KIVO_ELEVENLABS_VOICE_ID para gerar com o ElevenLabs.",
                file=sys.stderr,
            )
        else:
            print("Defina KIVO_TTS_MODEL_DIR com a pasta do modelo Kokoro.", file=sys.stderr)
        return 2
    db = make_engine(settings.database_url, pooled=False)
    if misses:
        try:
            texts = await missed_texts(make_sessionmaker(db))
            print(f"{len(texts)} trechos anotados como sem áudio.", flush=True)
            result = await warm(
                make_sessionmaker(db), engine, texts, settings.tts_max_chars, progress=True, limit=MISS_BATCH
            )
        finally:
            await db.dispose()
        print(f"Pronto: {result.generated} áudios novos dos trechos que faltavam.")
        return 0
    texts = load_texts(path) if path else []
    if part:
        texts = part_of(texts, *part)
        print(f"Parte {part[0]} de {part[1]}.", flush=True)
    try:
        result = await warm(make_sessionmaker(db), engine, texts, settings.tts_max_chars, progress=True)
    finally:
        await db.dispose()
    print(
        f"Pronto: {result.generated} áudios novos, {result.already} já estavam no banco"
        + (f" ({result.mouths} ganharam a boca do mascote)" if result.mouths else "")
        + (f", {result.invalid} trechos ignorados (idioma ou tamanho inválido)." if result.invalid else ".")
    )
    return 0


if __name__ == "__main__":
    args = sys.argv[1:]
    if args == ["--faltando"]:
        raise SystemExit(asyncio.run(main(None, misses=True)))
    if args == ["--contar-faltando"]:
        raise SystemExit(asyncio.run(main(None, count=True)))
    if len(args) not in (1, 2):
        print(
            "Uso: python -m kivo_api.speech_warm <falas.json> [parte/partes | --limpar] | --faltando",
            file=sys.stderr,
        )
        raise SystemExit(2)
    clean = args[1:] == ["--limpar"]
    chosen = tuple(int(n) for n in args[1].split("/")) if len(args) == 2 and not clean else None
    part = (chosen[0], chosen[1]) if chosen and len(chosen) == 2 else None
    raise SystemExit(asyncio.run(main(Path(args[0]), part, clean)))
