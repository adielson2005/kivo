# Reels v2 · Kivo Lab nas escolas de Parauapebas

Vídeo vertical 1080×1920, **60 fps**, ~52 s, renderizado em 2× e reduzido (bordas suaves).

O que mudou da v1:

- **Voz mais natural:** Chatterbox multilíngue (Resemble AI, licença MIT), com o timbre da Dora
  do app como referência. Cada frase é conferida pelo Whisper (até 3 tentativas). Tratamento leve
  na mixagem: corte de grave, presença, ar, compressão suave e uma sala bem curta.
- **Só legendas grandes:** uma frase por vez, palavra por palavra no tempo exato da fala
  (tempos do Whisper alinhados ao texto do roteiro); a palavra falada acende em laranja e as
  palavras-chave ficam em destaque.
- **Mascote falando:** o mesmo desenho do app, em camadas (`mascote.json`), com a boca seguindo
  o volume da voz, piscadas, cabeça que balança ao falar e braço que acena. Aparece em todas as cenas.
- Movimento mais fluido (60 fps, câmera com zoom suave, tremida na marca, confete no convite) e
  telas do app recapturadas com o visual atual.

## Gerar de novo

Precisa de um Python com `chatterbox-tts`, `faster-whisper` e `imageio-ffmpeg` (PyTorch CPU basta)
e do Chrome instalado.

```bash
node --experimental-strip-types mascote.mjs   # mascote em camadas (do app)
node capturar-telas.mjs                       # telas/*.png (site publicado)
python voz2.py                                # audio/*.wav e palavras.json  (~2 min por frase em CPU)
python audio2.py                              # linha.json, envelope.json e trilha.wav
node render.mjs --quadros 3,12,30             # quadros de revisão em saida/
FFMPEG=<ffmpeg> SS=2 node render.mjs          # saida/kivo-lab-reels-parauapebas-v2.mp4
```

- **Texto falado:** `roteiro.json` (`text` é a legenda; `fala`, quando existe, é como a voz deve
  ler — ex.: a tônica de "Parauapébas"). Depois rode `voz2.py <id>` só para a frase mudada e `audio2.py`.
- **Cenas e animação:** `cena.js`; estilos em `index.html`.
