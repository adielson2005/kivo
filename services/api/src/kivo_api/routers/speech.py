"""Voz do app: áudio da leitura em voz alta, na mesma voz em todos os idiomas (ver speech.py)."""

import asyncio
import json
from typing import Literal

from fastapi import APIRouter, HTTPException, Query, Request, Response, status
from pydantic import BaseModel
from sqlalchemy.exc import IntegrityError

from ..deps import SessionDep, SettingsDep, client_ip
from ..lipsync import mouth_from_audio
from ..models import SpeechAudio
from ..ratelimit import LoginLimiter
from ..speech import LANGUAGES, SpeechService, cache_key, normalize, previous_keys, voice_version

router = APIRouter(prefix="/speech", tags=["voz"])

#: O mesmo texto sempre dá o mesmo áudio: navegador e celular podem guardar para sempre.
FOREVER = "public, max-age=31536000, immutable"

SpeechLang = Literal["pt-BR", "en-US", "es-ES", "fr-FR", "zh-CN"]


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

    cached = await session.get(SpeechAudio, key)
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
        # Sem cabeçalho de cache: o áudio pode ser gerado depois (speech_warm).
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
    stored = await session.get(SpeechAudio, cache_key(voice, normalize(text), lang))
    if stored is None or not stored.mouth:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail={"message": "Trecho ainda sem boca."})
    response.headers["Cache-Control"] = FOREVER
    return SpeechMouth(cues=[(int(ms), str(shape)) for ms, shape in json.loads(stored.mouth)])
