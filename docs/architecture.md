# Arquitetura do Kivo Lab

## Visão geral

```
┌──────────────────────┐     HTTPS /api/v1      ┌─────────────────────────┐
│ apps/mobile (Expo)   │ ─────────────────────▶ │ services/api (FastAPI)  │──▶ PostgreSQL
│ apps/admin (Next.js) │                        │  fonte de verdade        │──▶ Redis (cache/filas)
└──────────────────────┘                        │  XP, progresso, planos   │──▶ S3 (mídia)
                                                └──────────┬──────────────┘
                                                           │ fila
                                                 services/runner (isolado, descartável)
```

- **Mobile** (TypeScript): experiência, conteúdo em cache, estado local de UI. Nunca decide XP, plano ou permissão no produto final.
- **API** (Python/FastAPI): regras de negócio, autorização em toda rota, progresso, missões, conquistas, pagamentos e IA.
- **Admin** (Next.js): consome a mesma API; nada de acesso direto ao banco.
- **Runner**: execução de código em ambiente isolado (microVM/container com limites), fora do servidor da API.

## O que existe hoje (primeira entrega)

Somente `apps/mobile`. As regras que serão do backend estão isoladas em módulos puros e testados, para serem portadas sem mudar a interface:

| Camada | Pasta | Papel |
|---|---|---|
| Rotas | `src/app` | Telas (Expo Router). Sem regra de negócio. |
| Componentes | `src/components` | `ui/` (design system), `brand/`, `art/` (ilustrações), `learning/` (aula, jogos), `onboarding/` |
| Tema | `src/theme` | Tokens, tema claro/escuro, fontes |
| Domínio | `src/domain` | Funções puras: níveis, sequência, missões, conquistas, busca, motores dos jogos, recomendação |
| Conteúdo | `src/content` | Aulas, fases, dicionário, profissões e roadmaps **como dados** (o formato que o painel vai editar) |
| Serviços | `src/services` | `rewards.ts`: única porta de entrada para registrar aprendizagem. Hoje local, depois API. |
| Estado | `src/store` | Zustand + persistência local (preferências, perfil, progresso, biblioteca) |

### Fluxo de uma ação de aprendizagem

```
Tela (ex.: jogo) → services/rewards.gameLevelCompleted()
                    ├─ domain/levels      (XP com piso, sem "farm")
                    ├─ content/roadmaps   (conclui nós ligados à fase)
                    ├─ domain/missions    (recompensa uma vez por período)
                    ├─ domain/achievements(desbloqueios)
                    └─ store/toasts       (aviso discreto)
```

Na Fase 5 o corpo de `rewards.ts` passa a chamar `POST /api/v1/progress/events` (idempotente, com id do evento) e o backend devolve o estado oficial.

## Navegação

- `Stack` raiz com **rotas protegidas** (`Stack.Protected`): sem onboarding concluído, só `/onboarding/*` existe.
- Abas próprias com `expo-router/ui` (Início, Aprender, Explorar, Biblioteca, Perfil). A aba ativa é marcada pelo ponto laranja da marca.
- Fluxos focados (aula, jogos) abrem por cima das abas, com "fechar" no lugar de "voltar".

## Decisões registradas

Ver [`adr/`](adr/).
