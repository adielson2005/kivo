# ADR 0006 — Mascote oficial

- **Status:** aceito · 2026-11-08
- **Decisão de:** dono do produto (conceito enviado como imagem de referência)

## Contexto

O conceito de referência — um personagem de moletom com capuz de orelhas, rosto escuro com olhos luminosos e tênis — foi gerado por IA: render 3D com brilho excessivo, cores fora da paleta e um "K" diferente do símbolo da marca.

## Decisão

O personagem foi **redesenhado em vetor** no sistema visual da marca:

- Formas geométricas cheias e arredondadas, sem contorno pesado nem efeitos de brilho; sombra feita com um segundo tom, não com filtros.
- Só a paleta oficial: capuz azul `#2F6BFF` com sombra `#1D4BD1`, orelhas internas e detalhes em laranja `#FF7A2F`, moletom marinho `#1E3063`, rosto `#060C22`, olhos `#D6E3FF`, solas brancas.
- O moletom leva o **símbolo K-caminho** com o ponto laranja.
- Cinco poses e seis expressões, com uma versão só da cabeça para tamanhos pequenos.
- Substitui o personagem infantil "Pontinho" e aparece para todas as idades.

## Implementação

- `apps/mobile/src/components/mascot/mascotSvg.ts` gera o SVG (fonte única). O app renderiza com `SvgXml`; o gerador da marca (`pnpm brand:build`) lê o mesmo arquivo com o Node e exporta `brand/mascot/*.svg` e a folha `brand/kivo-lab-mascote.png`.
- Uso estratégico descrito em `docs/design-system.md`: o mascote orienta, reage e comemora; não é decoração.

## Pendências

- Nome do mascote (não definido).
- Animações próprias (piscar, aceno) quando houver tempo de design de movimento; hoje só entra com fade.
