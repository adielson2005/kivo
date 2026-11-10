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

## O que existe hoje

`apps/mobile` e o começo de `services/api` (contas, sessões e progresso — ver abaixo). Com `EXPO_PUBLIC_API_URL`, o app usa contas da API e sincroniza o progresso; sem ela (APK de prévia), tudo fica no aparelho (ADR 0011). No app, as regras que o servidor repete estão em módulos puros e testados:

| Camada | Pasta | Papel |
|---|---|---|
| Rotas | `src/app` | Telas (Expo Router). Sem regra de negócio. |
| Componentes | `src/components` | `ui/` (design system), `brand/`, `art/` (ilustrações), `learning/` (aula, jogos), `onboarding/` |
| Tema | `src/theme` | Tokens, tema claro/escuro, fontes |
| Domínio | `src/domain` | Funções puras: níveis, sequência, missões, conquistas, busca, motores dos jogos, recomendação |
| Conteúdo | `src/content` | Aulas, fases, dicionário, profissões e roadmaps **como dados** (o formato que o painel vai editar) |
| Serviços | `src/services` | `rewards.ts`: única porta de entrada para registrar aprendizagem. `auth.ts` (contas), `api.ts` (HTTP e renovação de token), `tokens.ts` (SecureStore), `sync.ts` (fila e restauração) |
| Estado | `src/store` | Zustand + persistência local (preferências, perfil, progresso, biblioteca, sessão, fila de sincronização) |

### Fluxo de uma ação de aprendizagem

```
Tela (ex.: jogo) → services/rewards.gameLevelCompleted()
                    ├─ domain/levels      (XP com piso, sem "farm")
                    ├─ content/roadmaps   (conclui nós ligados à fase)
                    ├─ domain/missions    (recompensa uma vez por período)
                    ├─ domain/achievements(desbloqueios)
                    ├─ store/toasts       (aviso discreto)
                    └─ store/sync         (com conta da API: evento com UUID na fila)
                                            └─ services/sync → POST /api/v1/progress/events
                                               (em lotes; sem conexão, tenta de novo depois)
```

O app responde na hora e funciona offline; o servidor recebe o resultado bruto (sem XP), recalcula com as mesmas regras e guarda o histórico oficial. Ao entrar, `services/sync` baixa esse histórico (`GET /api/v1/progress/events`) e `rewards.replayEvents` reconstrói o progresso com os mesmos ids. Ver [ADR 0011](adr/0011-app-ligado-a-api.md).

### API (`services/api`)

| Módulo | Papel |
|---|---|
| `routers/` | Rotas em `/api/v1`: `auth`, `me`, `progress`, `admin`; `/health` fora do prefixo |
| `deps.py` | Usuário autenticado (JWT), permissões por papel (`require_roles`), limite de tentativas |
| `security.py`, `sessions.py` | Argon2id; token de acesso JWT (15 min); token de renovação opaco com rotação e detecção de reuso |
| `progress.py`, `rules.py` | Eventos → XP (porte 1:1 de `domain/levels.ts` e `services/rewards.ts`), resumo e sequência de dias |
| `models.py`, `migrations/` | `users`, `refresh_tokens`, `progress_events` (PostgreSQL; SQLite no desenvolvimento) |

```
App → POST /api/v1/progress/events   { id, type, ref_id, occurred_at, ... }   (sem XP)
      ├─ evento já recebido? → "duplicate" (não conta de novo)
      ├─ rules.py: XP pelas regras do app (aula refeita, melhora na fase, 1ª vez, Relâmpago)
      └─ resposta: XP de cada evento + resumo (XP, nível, sequência no dia local)

App → GET /api/v1/progress/events?cursor=…   histórico em ordem, paginado (restaurar ao entrar)
```

Ver [ADR 0010](adr/0010-api-contas-e-progresso.md).

## Navegação

- `Stack` raiz com **rotas protegidas** (`Stack.Protected`): sem onboarding concluído, só `/onboarding/*` existe.
- Abas próprias com `expo-router/ui` (Início, Aprender, Explorar, Biblioteca, Perfil). A aba ativa é marcada pelo ponto laranja da marca.
- Fluxos focados (aula, jogos) abrem por cima das abas, com "fechar" no lugar de "voltar".

## Decisões registradas

Ver [`adr/`](adr/).
