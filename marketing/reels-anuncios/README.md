# Reels de anúncio · Kivo Lab

Dois vídeos verticais (1080×1920, 60 fps) para anunciar o app no Instagram:

| Vídeo | Duração | Ideia |
|---|---|---|
| `a-4-minutos` | ~27 s | O feed rolando e o tempo de tela subindo → "E se 4 minutos virassem programação?" → o app de verdade (episódio, jogo, idades), grátis e convite. |
| `b-desafio` | ~35 s | Quiz: `print("3" + "3")`, 5 segundos de contagem, resposta no drop da música, nível 2 e "toda aula tem pausas assim". |

O MP4 final de cada um fica em `<video>/saida/kivo-lab-<video>.mp4`.

- **Voz:** a do app (o menino `kivo`): mesmo modelo Kokoro e mesma receita de timbre e de
  entonação de `services/api/src/kivo_api/speech.py`, um pouco mais rápida (1,16).
- **Legendas:** grandes, palavra por palavra no tempo da fala (tempos do Whisper), com as
  palavras-chave coloridas como nas legendas dos episódios.
- **Música:** original, gerada aqui (122 BPM, abafada no gancho e inteira a partir do "drop").
- **Telas:** capturadas do app publicado, em modo visitante (`capturar-telas.mjs`).

## Gerar de novo

Precisa de um Python com `kokoro-onnx`, `praat-parselmouth`, `soundfile`, `faster-whisper`,
`scipy` e `imageio-ffmpeg`; do modelo Kokoro numa pasta (`KIVO_TTS_MODEL_DIR`, os mesmos arquivos
da ação "Voz do app"); e do Chrome instalado.

```bash
node --experimental-strip-types mascote.mjs   # mascote em camadas (do app)
node capturar-telas.mjs                       # telas/*.png
python voz.py a-4-minutos                     # <video>/audio/*.wav e palavras.json
python mix.py a-4-minutos                     # linha.json, envelope.json e trilha.wav
node render.mjs a-4-minutos --quadros 3,12    # quadros de revisão em <video>/saida/
FFMPEG=<ffmpeg> SS=2 node render.mjs a-4-minutos   # o MP4
```

## Onde mexer

- **Texto falado:** `<video>/roteiro.json` (`text` é a legenda; `fala`, quando existe, é como a voz
  lê; `gap` é a pausa depois; `drop` marca onde a música entra inteira; `sons` são os efeitos).
  Depois: `voz.py <video> <id>` só para a frase mudada e `mix.py <video>`.
- **Cenas:** `<video>/cena.js`. Peças comuns (mascote falante, legendas, câmera, transições): `motor.js`.
