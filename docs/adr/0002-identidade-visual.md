# ADR 0002 — Identidade visual "o caminho até o próximo ponto"

- **Status:** aceito · 2026-11-08

## Decisão

- **Símbolo "K-caminho":** haste (a base), perna (o caminho já percorrido) e um braço interrompido que aponta para o **ponto laranja** — o próximo passo de quem aprende. Sem cérebros, robôs, lâmpadas ou circuitos.
- **Wordmark "kivo lab"** monolinear, minúsculo, cantos arredondados; o pingo do "i" é o mesmo ponto laranja. (Até 2026-11-08 era só "kivo"; ver ADR 0005.)
- **O ponto laranja é um recurso funcional** na interface: marca a aba ativa, o nó "você está aqui" no roadmap e o passo atual na trilha da Início. O personagem infantil "Pontinho" foi substituído pelo mascote oficial (ADR 0006).
- **Abertura animada:** o ponto percorre o K (perna → haste → braço) e o nome aparece. O splash nativo mostra o K **sem** o ponto, para a transição ser contínua. Com "reduzir movimento", a abertura é estática.
- Paleta: marinho `#0B1533`, azul `#2F6BFF`, laranja `#FF7A2F`, verde-azulado `#19B39E`, marfim `#F7F4EC`, grafite `#1A1F2C`.
- Botão principal laranja com **texto marinho** (contraste 6,9:1). Texto branco sobre laranja teria 2,6:1 e falharia no WCAG AA.

## Fonte única

`brand/build.mjs` gera todas as versões (principal, horizontal, reduzida, monocromática, clara, escura), ícone do app, ícone adaptativo do Android (com versão monocromática), splash, favicon e a folha da marca. A geometria está replicada em `apps/mobile/src/components/brand/Logo.tsx`.

## Pendências

Verificação de marca no INPI, domínios e redes sociais (não realizada).
