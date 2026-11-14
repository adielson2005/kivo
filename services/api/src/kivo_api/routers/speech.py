"""Voz do app: áudio da leitura em voz alta em português (ver speech.py)."""

from fastapi import APIRouter, HTTPException, Query, Request, Response, status
from pydantic import BaseModel
from sqlalchemy.exc import IntegrityError

from ..deps import SessionDep, SettingsDep, client_ip
from ..models import SpeechAudio
from ..ratelimit import LoginLimiter
from ..speech import SpeechService, cache_key, normalize

router = APIRouter(prefix="/speech", tags=["voz"])

#: O mesmo texto sempre dá o mesmo áudio: navegador e celular podem guardar para sempre.
FOREVER = "public, max-age=31536000, immutable"


class SpeechStatus(BaseModel):
    available: bool
    voice: str | None
    max_chars: int


@router.get("/status", response_model=SpeechStatus)
async def speech_status(request: Request, settings: SettingsDep) -> SpeechStatus:
    """O app pergunta uma vez: com a voz do servidor desligada, usa direto a do aparelho."""
    engine = request.app.state.speech.engine
    return SpeechStatus(
        available=engine is not None,
        voice=engine.voice if engine else None,
        max_chars=settings.tts_max_chars,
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
    text: str = Query(min_length=1, max_length=2000, description="Trecho em português."),
) -> Response:
    """
    Aberto (sem login), como o resto do conteúdo: visitantes também ouvem. Trechos já
    gerados saem do cache; gerar um novo é limitado por IP.
    """
    service: SpeechService = request.app.state.speech
    engine = service.engine
    if engine is None:
        raise HTTPException(
            status.HTTP_503_SERVICE_UNAVAILABLE, detail={"message": "Voz do servidor desligada."}
        )

    clean = normalize(text)
    if not clean or len(clean) > settings.tts_max_chars:
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail={"message": f"Mande trechos de até {settings.tts_max_chars} caracteres."},
        )

    key = cache_key(engine, clean)
    etag = f'"{key[:32]}"'
    headers = {"Cache-Control": FOREVER, "ETag": etag}
    if request.headers.get("if-none-match") == etag:
        return Response(status_code=status.HTTP_304_NOT_MODIFIED, headers=headers)

    cached = await session.get(SpeechAudio, key)
    if cached is not None:
        return Response(cached.audio, media_type="audio/mpeg", headers=headers)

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

    audio = await service.generate(key, clean)
    session.add(SpeechAudio(key=key, voice=engine.voice, text=clean, audio=audio))
    try:
        await session.commit()
    except IntegrityError:
        await session.rollback()  # outro pedido guardou o mesmo trecho antes
    return Response(audio, media_type="audio/mpeg", headers=headers)
