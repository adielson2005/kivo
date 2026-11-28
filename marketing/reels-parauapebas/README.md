# Reels · Kivo Lab nas escolas de Parauapebas

Vídeo vertical (1080×1920, 30 fps, ~46 s) com os pontos principais do app e o convite a
patrocinadores e apoiadores. Narração na voz da Dora (a mesma do app), trilha original
gerada aqui e telas reais do app.

## Gerar de novo

Precisa do ambiente da API com o extra `tts` (Kokoro), do modelo Kokoro numa pasta, de
`imageio-ffmpeg` (`pip install imageio-ffmpeg`) e do Chrome instalado.

```bash
python voz.py <pasta-do-modelo-kokoro>   # roteiro.json -> audio/*.wav e tempos.json
python audio.py                         # linha.json, envelope.json e trilha.wav
node capturar-telas.mjs                 # telas/*.png (site publicado, modo visitante)
node render.mjs --quadros 3,12,30       # quadros de revisão em saida/
FFMPEG=<caminho do ffmpeg> node render.mjs   # saida/kivo-lab-reels-parauapebas.mp4
```

## Onde mexer

- **Texto falado:** `roteiro.json` (depois rode `voz.py` e `audio.py`; a animação acompanha os tempos).
- **Títulos, cores e animação:** `cena.js` (uma seção por cena) e `index.html` (estilos).
- **Música e efeitos:** `audio.py` (acordes, batida, volume da trilha sob a voz).
