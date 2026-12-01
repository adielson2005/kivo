"""
Foto do perfil: o app manda a imagem (base64) e o servidor refaz a foto do zero.

- Aceita só PNG e JPEG, de até 2 MB e 6000 x 6000 px (nada de "bombas" de descompressão).
  O app confere o arquivo escolhido e já reduz a foto antes de enviar; esta rota aceita um
  corpo maior que o resto da API (`AVATAR_BODY_BYTES`) para caber a foto de 2 MB em base64.
- Endireita pela orientação da câmera, corta no centro em quadrado e reduz para 320 x 320 px.
- Grava um JPEG novo: os metadados da foto original (localização, aparelho, data) não vêm junto.
"""

import base64
import binascii
import io

from PIL import Image, ImageOps, UnidentifiedImageError

#: Tamanho final (px) e limites da imagem recebida.
SIZE = 320
MAX_BYTES = 2 * 1024 * 1024
MAX_PIXELS = 6000 * 6000
FORMATS = ("JPEG", "PNG")
#: Corpo máximo de PUT /me/avatar: a foto de 2 MB em base64 ocupa ~2,8 MB. Com folga, para
#: que uma foto um pouco maior receba a mensagem certa ("passa de 2 MB") e não um 413 genérico.
AVATAR_BODY_BYTES = 4_000_000
TOO_BIG = "A foto passa de 2 MB. Escolha uma menor."
CONTENT_TYPE = "image/jpeg"


class AvatarError(ValueError):
    """A imagem não serve (formato, tamanho ou arquivo corrompido). A mensagem vai para a tela."""


def decode(data: str) -> bytes:
    """Base64 puro ou `data:image/...;base64,...`."""
    if data.startswith("data:"):
        _, _, data = data.partition(",")
    try:
        raw = base64.b64decode(data, validate=True)
    except (binascii.Error, ValueError) as error:
        raise AvatarError("Não deu para ler a imagem. Escolha outra foto.") from error
    if not raw:
        raise AvatarError("Não deu para ler a imagem. Escolha outra foto.")
    if len(raw) > MAX_BYTES:
        raise AvatarError(TOO_BIG)
    return raw


def process(raw: bytes) -> bytes:
    """Confere, endireita, corta, reduz e regrava como JPEG sem metadados."""
    try:
        with Image.open(io.BytesIO(raw)) as probe:
            if probe.format not in FORMATS:
                raise AvatarError("Use uma foto em PNG ou JPEG.")
            width, height = probe.size
            if width * height > MAX_PIXELS:
                raise AvatarError("A foto tem pixels demais (máximo 6000 x 6000). Escolha uma menor.")
            if min(width, height) < 64:
                raise AvatarError("A foto é pequena demais. Escolha uma com pelo menos 64 px.")
            probe.load()
            image = ImageOps.exif_transpose(probe)
            if image.mode in ("RGBA", "LA", "P"):
                # Transparência vira fundo branco (JPEG não tem transparência).
                rgba = image.convert("RGBA")
                background = Image.new("RGB", rgba.size, (255, 255, 255))
                background.paste(rgba, mask=rgba.getchannel("A"))
                image = background
            else:
                image = image.convert("RGB")
            image = ImageOps.fit(image, (SIZE, SIZE), Image.Resampling.LANCZOS)
            out = io.BytesIO()
            image.save(out, format="JPEG", quality=85, optimize=True, progressive=True)
            return out.getvalue()
    except AvatarError:
        raise
    except (UnidentifiedImageError, OSError, Image.DecompressionBombError) as error:
        raise AvatarError("Não deu para ler a imagem. Escolha outra foto.") from error
