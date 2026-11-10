# API do Kivo Lab

FastAPI + SQLAlchemy 2 (assíncrono) + Alembic. Contas, sessões, progresso e XP — **o servidor é a fonte de verdade do XP**: o app conta o que a pessoa fez, e a API decide quanto vale.

> Decisões e limites conhecidos: [ADR 0010](../../docs/adr/0010-api-contas-e-progresso.md). Como o app usa esta API (fila offline, restauração ao entrar): [ADR 0011](../../docs/adr/0011-app-ligado-a-api.md).

## Rodando

Requer Python 3.12+. Não precisa instalar banco: o padrão é um arquivo SQLite local (`kivo-dev.db`).

```bash
cd services/api
python -m venv .venv
```

Ative o ambiente (`.venv\Scripts\activate` no Windows; `source .venv/bin/activate` no Linux/macOS) e:

```bash
pip install -e ".[dev]"
```

```bash
alembic upgrade head
```

```bash
uvicorn kivo_api.main:create_app --factory --reload
```

Documentação interativa em http://127.0.0.1:8000/docs. Para usar PostgreSQL, defina `KIVO_DATABASE_URL=postgresql+asyncpg://usuario:senha@localhost:5432/kivo` (veja [`.env.example`](.env.example)).

## Qualidade

```bash
ruff check . && ruff format --check . && mypy src && pytest
```

Os testes usam SQLite em memória. O CI roda a mesma suíte também no PostgreSQL 16; para fazer isso localmente, aponte `KIVO_TEST_DATABASE_URL` para um banco **descartável** (os testes apagam e recriam as tabelas):

```bash
KIVO_TEST_DATABASE_URL=postgresql+asyncpg://kivo:kivo@localhost:5432/kivo_test pytest
```

## Rotas (`/api/v1`)

| Rota | O que faz |
|---|---|
| `POST /auth/signup` | Cria a conta (mesma validação e mensagens do app) e já abre a sessão |
| `POST /auth/login` | Entra. Senha errada e e-mail inexistente têm a mesma resposta. 5 erros em 5 min → `429` |
| `POST /auth/refresh` | Troca o token de renovação por um par novo (rotação; reuso derruba a sessão) |
| `POST /auth/logout` | Encerra a sessão daquele aparelho |
| `GET` / `PATCH /me` | Perfil (nome e faixa etária) |
| `DELETE /me` | Exclui a conta e todo o progresso; pede a senha de novo |
| `POST /progress/events` | Eventos de aprendizagem em lote, idempotentes; devolve o XP de cada um e o resumo |
| `GET /progress/events` | Histórico em ordem cronológica, paginado (`?cursor=`, `?limit=` até 1000): o app restaura o progresso com ele |
| `GET /progress/summary` | XP, nível, aulas, fases e sequência de dias (`?today=AAAA-MM-DD`, o dia local do app) |
| `GET /admin/stats` | Só para o papel `admin` |
| `GET /health`, `GET /health/db` | Saúde do serviço e do banco (fora do prefixo) |

Erros vêm como `{"detail": {"message": "...", "errors": {"campo": "..."}}}`, com mensagens prontas para a tela.

Exemplo de evento (o XP **não** vai no corpo; se for, é ignorado):

```json
{
  "events": [
    {
      "id": "0b6f4f6e-3c4b-4c55-9a43-2f1f5d7e9b10",
      "type": "game_level_completed",
      "ref_id": "bug-hunt:3",
      "occurred_at": "2026-11-09T19:42:00-03:00",
      "base_xp": 25,
      "mistakes": 1
    }
  ]
}
```

No Desafio Relâmpago (`ref_id` `lightning:<rodada>`), o evento também leva `total` (perguntas da rodada): o XP é proporcional aos acertos e zero abaixo de 60%, como no app.

## Estrutura

```
src/kivo_api/
  main.py          app (create_app), CORS e cabeçalhos de segurança
  config.py        variáveis KIVO_* (em produção, recusa segredo fraco e SQLite)
  db.py, models.py banco: users, refresh_tokens, progress_events
  security.py      Argon2id, JWT de acesso, token de renovação opaco
  sessions.py      emissão, rotação com detecção de reuso, revogação
  ratelimit.py     tentativas de senha por e-mail + IP
  rules.py         regras de XP e nível (porte 1:1 do app, com os mesmos casos de teste)
  validation.py    validação de cadastro (mesmas mensagens do app)
  progress.py      eventos → XP, resumo e sequência de dias
  routers/         rotas HTTP
migrations/        Alembic
tests/             pytest (SQLite e PostgreSQL)
```

## Produção (quando houver deploy)

- `KIVO_ENV=prod`, `KIVO_JWT_SECRET` forte (32+ caracteres), `KIVO_DATABASE_URL` do PostgreSQL e `KIVO_CORS_ORIGINS` com os domínios oficiais. Com valores inseguros a API não sobe.
- `alembic upgrade head` antes de cada versão.
- Atrás de proxy: `uvicorn ... --proxy-headers --forwarded-allow-ips=<ip do proxy>` (o limite de tentativas usa o IP de quem chama) e limite de tamanho do corpo no proxy.
- O limite de tentativas fica em memória (vale por processo). Com várias instâncias, ele passa para o Redis.
