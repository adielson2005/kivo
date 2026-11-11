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
- **Admin** (Next.js): consome a mesma API; nada de acesso direto ao banco. O navegador fala só com o servidor do painel, que guarda a sessão em cookies `HttpOnly` e chama a API.
- **Runner**: execução de código em ambiente isolado (microVM/container com limites), fora do servidor da API.

## O que existe hoje

`apps/mobile`, `services/api` (contas, sessões, progresso e catálogo de conteúdo — ver abaixo) e o começo de `apps/admin` (painel: conteúdo com revisão, perfis e auditoria). Com `EXPO_PUBLIC_API_URL`, o app usa contas da API e sincroniza o progresso; sem ela (APK de prévia), tudo fica no aparelho (ADR 0011). No app, as regras que o servidor repete estão em módulos puros e testados:

| Camada | Pasta | Papel |
|---|---|---|
| Rotas | `src/app` | Telas (Expo Router). Sem regra de negócio. |
| Componentes | `src/components` | `ui/` (design system), `brand/`, `art/` (ilustrações), `learning/` (aula, jogos), `onboarding/` |
| Tema | `src/theme` | Tokens, tema claro/escuro, fontes |
| Domínio | `src/domain` | Funções puras: níveis, sequência, missões, conquistas, busca, motores dos jogos, recomendação |
| Conteúdo | `src/content` | Aulas, fases, dicionário, profissões e roadmaps **como dados** (o formato que o painel vai editar) |
| Serviços | `src/services` | `rewards.ts`: única porta de entrada para registrar aprendizagem. `auth.ts` (contas), `api.ts` (HTTP e renovação de token), `tokens.ts` (SecureStore), `sync.ts` (fila e restauração), `catalog.ts` (conteúdo publicado no painel) |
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
| `routers/` | Rotas em `/api/v1`: `auth`, `me`, `progress`, `content` (publicado, aberto), `admin` (catálogo, usuários, auditoria); `/health` fora do prefixo |
| `deps.py`, `permissions.py` | Usuário autenticado (JWT) e permissões por perfil (`require(Perm.…)`), com o perfil lido do banco a cada pedido; limite de tentativas |
| `catalog.py`, `seed.py` | Catálogo de conteúdo: validação por tipo, rascunho → revisão → publicado, versões, auditoria; importação do conteúdo do app (`catalog.json`) |
| `security.py`, `sessions.py` | Argon2id; token de acesso JWT (15 min); token de renovação opaco com rotação e detecção de reuso |
| `progress.py`, `rules.py` | Eventos → XP (porte 1:1 de `domain/levels.ts` e `services/rewards.ts`), só para conteúdo publicado no catálogo; resumo e sequência de dias |
| `models.py`, `migrations/` | `users`, `refresh_tokens`, `progress_events`, `content_items`, `audit_log` (PostgreSQL; SQLite no desenvolvimento) |

```
App → POST /api/v1/progress/events   { id, type, ref_id, occurred_at, ... }   (sem XP)
      ├─ evento já recebido? → "duplicate" (não conta de novo)
      ├─ o ref_id está publicado no catálogo? senão: guardado, com 0 XP
      ├─ rules.py: XP pelas regras do app (aula refeita, melhora na fase, 1ª vez, Relâmpago)
      └─ resposta: XP de cada evento + resumo (XP, nível, sequência no dia local)

App → GET /api/v1/progress/events?cursor=…   histórico em ordem, paginado (restaurar ao entrar)
```

Ver [ADR 0010](adr/0010-api-contas-e-progresso.md).

### Painel (`apps/admin`) e catálogo

```
Navegador ──▶ apps/admin (Next.js: Server Components + Server Actions)
                ├─ proxy.ts: sem sessão → /entrar; token vencido → renova (cookies HttpOnly)
                └─ lib/api-core.ts ──▶ API /api/v1/admin/*   (Bearer; a API confere a permissão)

Conteúdo:  rascunho ──enviar──▶ em revisão ──aprovar (outra pessoa, versão lida)──▶ publicado
              ▲                      │                                               │
              └──── devolver (com comentário) ◀──┘            arquivar ◀────────────┘
                                                            (restaurar volta ao rascunho)
```

| Pasta do painel | Papel |
|---|---|
| `src/proxy.ts` | Checagem rápida de sessão e renovação do token antes de cada página |
| `src/app/entrar`, `src/app/(painel)` | Telas: entrada, início, conteúdo, revisão, usuários e perfis, auditoria. Cada página lê da API no servidor |
| `src/app/**/actions.ts` | Server Actions: repassam à API e mostram o erro que ela devolver |
| `src/lib` | `api-core.ts` (HTTP), `session.ts` (cookies e permissões), `schemas.ts` (Zod), `labels.ts` |

O catálogo nasce do conteúdo do app: `apps/mobile/src/content/catalog.ts` gera `services/api/src/kivo_api/catalog.json` (um teste do app falha se ficarem diferentes) e `python -m kivo_api.seed` importa como publicado. Ver [ADR 0012](adr/0012-painel-e-catalogo-com-revisao.md).

### Conteúdo no app: instalado + publicado

```
content/*.ts (instalado) ─┐
                          ├─ content/live.ts ── useContent() ──▶ telas
GET /api/v1/content/      │    (item editado substitui, novo entra,
  catalog?have=<versão> ──┘     retirado some; fora do formato é ignorado)
  └─ services/catalog.ts: ao abrir e ao voltar ao app; store/catalog guarda a diferença (offline)
```

As regras de formato (`content/schema.ts` no app, `content_schema.py` na API) são as mesmas e passam pelos mesmos casos de teste. Ver [ADR 0013](adr/0013-app-le-o-catalogo-do-servidor.md).

## Navegação

- `Stack` raiz com **rotas protegidas** (`Stack.Protected`): sem onboarding concluído, só `/onboarding/*` existe.
- Abas próprias com `expo-router/ui` (Início, Aprender, Explorar, Biblioteca, Perfil). A aba ativa é marcada pelo ponto laranja da marca.
- Fluxos focados (aula, jogos) abrem por cima das abas, com "fechar" no lugar de "voltar".

## Decisões registradas

Ver [`adr/`](adr/).
