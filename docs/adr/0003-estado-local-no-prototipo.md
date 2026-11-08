# ADR 0003 — Progresso calculado no app durante o protótipo

- **Status:** aceito (temporário) · 2026-11-08

## Contexto

A especificação exige que o backend seja a fonte de verdade de XP, progresso e certificados, e que o cliente nunca seja confiável. A primeira entrega pedida é um protótipo mobile funcional, antes do backend.

## Decisão

- Toda ação de aprendizagem passa por **um único serviço**: `src/services/rewards.ts`.
- As regras ficam em **funções puras** (`src/domain/*`), cobertas por testes, para serem portadas para Python 1:1.
- O progresso é salvo localmente (AsyncStorage) **apenas** para demonstração. Nada aqui concede vantagem real: não há ranking, certificado ou pagamento nesta entrega.

## Regras já implementadas

- XP de aula: 30 na primeira conclusão, 5 ao refazer.
- XP de fase de jogo = melhora sobre o melhor resultado anterior (impede repetir a fase só para ganhar XP); erros reduzem o XP até um piso de 40%.
- Missões recompensam uma vez por período (dia, semana ou trilha).
- Avaliações (checkpoint) só concluem com a nota mínima; a primeira tentativa é a que conta.

## Saída

Na Fase 5: `POST /api/v1/progress/events` com id de evento (idempotência), validação no servidor e resposta com o estado oficial. O app passa a usar TanStack Query para cache e sincronização offline.
