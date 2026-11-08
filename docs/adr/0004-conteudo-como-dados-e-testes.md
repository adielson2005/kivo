# ADR 0004 — Conteúdo como dados, jogos como motores, testes no Jest

- **Status:** aceito · 2026-11-08

## Decisão

- **Aulas, fases, dicionário, profissões e roadmaps são dados** (`src/content`), separados da apresentação. É o mesmo formato que o painel administrativo vai editar; o teste `content.test.ts` faz a validação que o painel fará antes de publicar (referências, respostas, campos obrigatórios).
- **Mini-jogos são motores reutilizáveis** (`src/domain/games`) e as fases são dados. Novas fases (e novos jogos do mesmo tipo) não exigem código de tela.
- **Roadmaps compartilham as etapas de Fundamentos** (mesmos ids): concluir uma aula conta em qualquer carreira, sem duplicar conteúdo.
- **Nenhum bloqueio por plano.** Etapas sem conteúdo aparecem como "em produção", nunca como "pago".
- Termos do dicionário são marcados no texto das aulas com `[[id]]` e viram links tocáveis.

## Testes

- Jest 30 + `jest-expo` 58 + React Native Testing Library 14 (com `render`/`fireEvent` assíncronos).
- Reanimated 4 usa o **resolver oficial** `react-native-reanimated/jest/resolver` e `setUpTests()`.
- `lucide-react-native` é mapeado para o build CommonJS no Jest.
- TypeScript 6 não inclui `@types` automaticamente: `tsconfig.json` declara `"types": ["jest"]`.
