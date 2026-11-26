"""Voz do app: áudio da leitura em voz alta, na mesma voz em todos os idiomas (ver speech.py)."""

import asyncio
import hashlib
import json
import re
from typing import Literal

from fastapi import APIRouter, HTTPException, Query, Request, Response, status
from pydantic import BaseModel
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from .. import mp3join
from ..db import utcnow
from ..deps import SessionDep, SettingsDep, client_ip
from ..lipsync import mouth_from_audio
from ..models import SpeechAudio, SpeechMiss
from ..ratelimit import LoginLimiter
from ..speech import LANGUAGES, SpeechService, VoiceId, cache_key, normalize, previous_keys, voice_version

router = APIRouter(prefix="/speech", tags=["voz"])

#: O mesmo texto sempre dá o mesmo áudio: navegador e celular podem guardar para sempre.
FOREVER = "public, max-age=31536000, immutable"

SpeechLang = Literal["pt-BR", "en-US", "es-ES", "fr-FR", "zh-CN"]

#: Fim de frase como o app divide (lib/voices.ts, `sentences`): `.`, `!` ou `?` antes de espaço.
_SENTENCE_END = re.compile(r"[.!?]+(?=\s|$)")
#: Teto de trechos anotados como "faltou áudio" (protege o banco de quem pede texto à toa).
MAX_MISSES = 5000


def sentences(text: str) -> list[str]:
    """As frases do trecho, como o app as pede uma a uma."""
    out: list[str] = []
    start = 0
    for end in _SENTENCE_END.finditer(text):
        out.append(text[start : end.end()].strip())
        start = end.end()
    out.append(text[start:].strip())
    return [s for s in out if s]


async def compose(session: AsyncSession, voice: VoiceId, text: str, lang: str) -> SpeechAudio | None:
    """
    Um trecho de várias frases que só existem separadas (um app antigo juntava frases num
    trecho só): cola o áudio de cada frase, na ordem, e guarda a fala inteira. Falta uma: `None`.
    """
    parts = sentences(text)
    if len(parts) < 2:
        return None
    rows: list[SpeechAudio] = []
    for part in parts:
        row = await session.get(SpeechAudio, cache_key(voice, part, lang))
        if row is None:
            return None
        rows.append(row)
    joined = mp3join.join([row.audio for row in rows])
    if joined is None:
        return None
    audio, starts = joined
    cues = mp3join.join_cues(
        [[(int(ms), str(shape)) for ms, shape in json.loads(r.mouth)] if r.mouth else None for r in rows],
        starts,
    )
    key = cache_key(voice, text, lang)
    whole = SpeechAudio(
        key=key, voice=voice.voice, text=text, audio=audio, mouth=json.dumps(cues) if cues else None
    )
    session.add(whole)
    try:
        await session.commit()
    except IntegrityError:
        await session.rollback()  # outro pedido montou o mesmo trecho antes
        return await session.get(SpeechAudio, key)
    return whole


async def stored_audio(session: AsyncSession, voice: VoiceId, text: str, lang: str) -> SpeechAudio | None:
    """O áudio guardado do trecho, ou montado com o das frases dele."""
    stored = await session.get(SpeechAudio, cache_key(voice, text, lang))
    return stored if stored is not None else await compose(session, voice, text, lang)


def miss_id(text: str, lang: str) -> str:
    return hashlib.sha256(f"{lang}|{text}".encode()).hexdigest()


async def remember_miss(request: Request, session: AsyncSession, text: str, lang: str) -> None:
    """
    Anota o trecho sem áudio: a ação "Voz do app" gera os anotados de tempos em tempos
    (`speech_warm --faltando`). Um mesmo IP anota poucos trechos novos por minuto, e a lista tem
    teto: pedir texto à toa não enche o banco.
    """
    key = miss_id(text, lang)
    known = await session.get(SpeechMiss, key)
    if known is not None:
        known.hits += 1
        known.last_seen = utcnow()
        await session.commit()
        return
    limiter: LoginLimiter = request.app.state.speech_limiter
    ip = client_ip(request)
    if limiter.retry_after(ip) is not None:
        return
    if (await session.scalar(select(func.count()).select_from(SpeechMiss)) or 0) >= MAX_MISSES:
        return
    limiter.fail(ip)
    session.add(SpeechMiss(id=key, lang=lang, text=text, hits=1, last_seen=utcnow()))
    try:
        await session.commit()
    except IntegrityError:
        await session.rollback()


class SpeechStatus(BaseModel):
    available: bool
    voice: str | None
    max_chars: int
    #: Idiomas que a voz do servidor lê (vazio com ela desligada).
    languages: list[str]
    #: False: só entrega áudio já guardado; trecho sem áudio responde 404.
    generates: bool
    #: Muda quando muda a voz, a velocidade, o modelo ou o jeito de ler. O app põe no endereço
    #: de cada áudio (`&v=`): o navegador guarda cada áudio para sempre, e sem isso continuaria
    #: tocando a voz antiga das frases que já ouviu.
    version: str | None = None


@router.get("/status", response_model=SpeechStatus)
async def speech_status(request: Request, settings: SettingsDep) -> SpeechStatus:
    """O app pergunta uma vez: com a voz do servidor desligada, usa direto a do aparelho."""
    service: SpeechService = request.app.state.speech
    voice = service.voice if service.available else None
    return SpeechStatus(
        available=voice is not None,
        voice=voice.voice if voice else None,
        max_chars=settings.tts_max_chars,
        languages=list(LANGUAGES) if voice else [],
        generates=service.generates,
        version=voice_version(voice) if voice else None,
    )


@router.get(
    "",
    response_class=Response,
    responses={200: {"content": {"audio/mpeg": {}}, "description": "Áudio MP3 do trecho."}},
)
async def speak(
    request: Request,
    session: SessionDep,
    settings: SettingsDep,
    text: str = Query(min_length=1, max_length=2000, description="Trecho a ler."),
    v: str | None = Query(None, max_length=32, description="Versão da voz (`/speech/status`)."),
    lang: SpeechLang = Query("pt-BR", description="Idioma do trecho: muda a pronúncia, não a voz."),
) -> Response:
    """
    Aberto (sem login), como o resto do conteúdo: visitantes também ouvem. Trechos já
    gerados saem do cache; gerar um novo é limitado por IP.
    """
    del v  # só muda o endereço (cache do navegador); o áudio é o da voz atual
    service: SpeechService = request.app.state.speech
    voice = service.voice
    if not service.available or voice is None:
        raise HTTPException(
            status.HTTP_503_SERVICE_UNAVAILABLE, detail={"message": "Voz do servidor desligada."}
        )

    clean = normalize(text)
    if not clean or len(clean) > settings.tts_max_chars:
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail={"message": f"Mande trechos de até {settings.tts_max_chars} caracteres."},
        )

    key = cache_key(voice, clean, lang)
    etag = f'"{key[:32]}"'
    headers = {"Cache-Control": FOREVER, "ETag": etag}
    if request.headers.get("if-none-match") == etag:
        return Response(status_code=status.HTTP_304_NOT_MODIFIED, headers=headers)

    cached = await (
        stored_audio(session, voice, clean, lang) if not service.generates else session.get(SpeechAudio, key)
    )
    if cached is not None:
        return Response(cached.audio, media_type="audio/mpeg", headers=headers)
    if not service.generates:
        # Voz em troca (jeito de ler novo, áudios sendo gerados): o áudio anterior da mesma frase
        # vale por enquanto, sem guardar no navegador (o novo chega logo).
        for old in previous_keys(voice, clean, lang):
            if (previous := await session.get(SpeechAudio, old)) is not None:
                return Response(
                    previous.audio, media_type="audio/mpeg", headers={"Cache-Control": "no-cache"}
                )
        # Sem cabeçalho de cache: o áudio é gerado depois (speech_warm --faltando).
        await remember_miss(request, session, clean, lang)
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail={"message": "Trecho ainda sem áudio."})

    limiter: LoginLimiter = request.app.state.speech_limiter
    total: LoginLimiter = request.app.state.speech_total_limiter
    ip = client_ip(request)
    if (wait := limiter.retry_after(ip) or total.retry_after("todos")) is not None:
        raise HTTPException(
            status.HTTP_429_TOO_MANY_REQUESTS,
            detail={"message": "Muitos trechos novos de uma vez. Tente de novo em instantes."},
            headers={"Retry-After": str(wait)},
        )
    limiter.fail(ip)
    total.fail("todos")

    audio = await service.generate(key, clean, lang)
    mouth = await asyncio.to_thread(mouth_from_audio, audio)
    session.add(SpeechAudio(key=key, voice=voice.voice, text=clean, audio=audio, mouth=mouth))
    try:
        await session.commit()
    except IntegrityError:
        await session.rollback()  # outro pedido guardou o mesmo trecho antes
    return Response(audio, media_type="audio/mpeg", headers=headers)


def service_max_chars(request: Request) -> int:
    return int(request.app.state.settings.tts_max_chars)


class SpeechMouth(BaseModel):
    #: `[[ms, forma], …]`: a forma da boca do mascote a partir de cada instante (lipsync.py).
    cues: list[tuple[int, str]]


@router.get("/mouth", response_model=SpeechMouth)
async def mouth(
    request: Request,
    response: Response,
    session: SessionDep,
    text: str = Query(min_length=1, max_length=2000, description="Trecho já lido em voz alta."),
    v: str | None = Query(None, max_length=32, description="Versão da voz (`/speech/status`)."),
    lang: SpeechLang = Query("pt-BR"),
) -> SpeechMouth:
    """
    A boca do mascote para o áudio do trecho (videoaulas): o app desenha cada forma no
    instante certo do áudio. Só existe para áudio já guardado; sem ela, o app improvisa.
    """
    del v
    service: SpeechService = request.app.state.speech
    voice = service.voice
    if not service.available or voice is None:
        raise HTTPException(
            status.HTTP_503_SERVICE_UNAVAILABLE, detail={"message": "Voz do servidor desligada."}
        )
    clean = normalize(text)
    stored = (
        await stored_audio(session, voice, clean, lang)
        if clean and len(clean) <= service_max_chars(request)
        else None
    )
    if stored is None or not stored.mouth:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail={"message": "Trecho ainda sem boca."})
    response.headers["Cache-Control"] = FOREVER
    return SpeechMouth(cues=[(int(ms), str(shape)) for ms, shape in json.loads(stored.mouth)])
