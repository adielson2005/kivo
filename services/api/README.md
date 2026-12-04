# API do Kivo Lab

FastAPI + SQLAlchemy 2 (assíncrono) + Alembic. Contas, sessões, progresso e XP — **o servidor é a fonte de verdade do XP**: o app conta o que a pessoa fez, e a API decide quanto vale. Também guarda o **catálogo de conteúdo**, que só é publicado depois de revisado por outra pessoa, e serve o painel administrativo.

> Decisões e limites conhecidos: [ADR 0010](../../docs/adr/0010-api-contas-e-progresso.md). Como o app usa esta API (fila offline, restauração ao entrar): [ADR 0011](../../docs/adr/0011-app-ligado-a-api.md). Catálogo com revisão, perfis e auditoria: [ADR 0012](../../docs/adr/0012-painel-e-catalogo-com-revisao.md).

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
python -m kivo_api.seed
```

```bash
uvicorn kivo_api.main:create_app --factory --reload
```

`python -m kivo_api.seed` importa o conteúdo do app (`catalog.json`) como publicado. **Sem ele, nenhuma ação dá XP** — só conteúdo publicado no catálogo vale (a API avisa ao subir se o catálogo estiver vazio). Pode rodar de novo quando quiser: só acrescenta o que falta.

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
| `POST /auth/google` | Entrar ou criar a conta com Google: confere o ID token com o Google; conta nova precisa do aceite dos Termos (responde 409 `signup_required` até vir) |
| `POST /auth/login` | Entra. Senha errada e e-mail inexistente têm a mesma resposta. 5 erros em 5 min → `429` |
| `POST /auth/refresh` | Troca o token de renovação por um par novo (rotação; reuso derruba a sessão) |
| `POST /auth/logout` | Encerra a sessão daquele aparelho |
| `GET` / `PATCH /me` | Perfil: nome, nome de usuário (`username`, único), "sobre você" (`bio`) e faixa etária. Só muda o que veio no pedido. Traz também `profile`, `onboarded` e `avatar_version` |
| `PUT` / `GET` / `DELETE /me/avatar` | Foto do perfil: o app manda a imagem em base64; o servidor refaz em 320 × 320 JPEG sem metadados. Contas de crianças não têm foto |
| `PUT /me/preferences`, `PUT /me/library` | Ajustes do app e biblioteca (favoritos, termos vistos): os mesmos em qualquer aparelho |
| `POST /me/consent` | Aceitar a versão atual dos Termos e da Política (LGPD) |
| `GET /me/export` | Baixar todos os dados da conta num JSON (LGPD, art. 18), sem senha nem hashes |
| `GET /meta` | Versões que o app precisa saber (API, Termos/Política, voz ligada) |
| `GET /speech?text=…&lang=…` | Voz do app: o trecho como MP3 (voz neural Kokoro, sempre a mesma voz), igual em todos os sistemas. `lang`: `pt-BR` (padrão), `en-US`, `es-ES`, `fr-FR` ou `zh-CN` — muda a pronúncia, não a voz. Aberto, como o conteúdo; gerado uma vez e guardado no banco, depois sai na hora. Limite de trechos novos por IP |
| `GET /speech/status` | A voz do servidor está ligada? (sem o modelo, o app usa a voz do aparelho) |
| `PUT /me/profile` | Guarda as escolhas do onboarding (apelido, faixa etária, nível, objetivo, interesses, meta diária, diagnóstico). O login devolve tudo de volta, e o app não pede o onboarding outra vez. O cadastro também aceita `profile`, para quem fez o onboarding como visitante |
| `DELETE /me` | Exclui a conta e todo o progresso; pede a senha de novo (e cancela antes a renovação no Mercado Pago) |
| `GET /billing/offers`, `GET /me/plan` | Ofertas com o preço do servidor; plano da conta (própria, Família ou escola) |
| `POST /billing/checkout`, `POST /billing/cancel` | Compra pelo checkout do Mercado Pago (só adultos); cancelar a renovação |
| `POST /billing/webhook` | Avisos do Mercado Pago (assinatura HMAC conferida; recurso buscado de novo na API) |
| `/family/*`, `/school/*` | Convites do plano Família; código e pedido de proposta do plano escolar |
| `/admin/billing/*`, `/admin/orgs*`, `/admin/org-requests` | Painel: pagamentos, reembolso, escolas (vagas, código, link, ativação) — ver docs/pagamentos.md |
| `POST /progress/events` | Eventos de aprendizagem em lote, idempotentes; devolve o XP de cada um e o resumo |
| `GET /progress/events` | Histórico em ordem cronológica, paginado (`?cursor=`, `?limit=` até 1000): o app restaura o progresso com ele |
| `GET /progress/summary` | XP, nível, aulas, fases e sequência de dias (`?today=AAAA-MM-DD`, o dia local do app) |
| `GET /content` | Conteúdo **publicado** (`?kind=lesson`, `term`…), aberto |
| `GET /content/catalog` | O que o app baixa: o que está no ar, o que saiu do ar e a versão. Com `?have=<versão>` igual à atual, volta `changed: false` e nada mais |
| `GET /admin/stats` | Números do painel (qualquer perfil do painel): contas, cadastros e uso por dia (30 dias, fuso de Brasília), ativos em 7 dias, idade, perfis, planos, pedidos de escola sem resposta |
| `GET` / `POST /admin/content`, `GET` / `PATCH /admin/content/{id}` | Catálogo: listar (`?kind=`, `?status=`, `?q=`), criar rascunho, ler e editar (com a `version` que você abriu) |
| `POST /admin/content/{id}/submit` · `approve` · `reject` · `archive` · `restore` | Fluxo de revisão. `approve` leva a `version` revisada e é recusado para quem fez a última edição; `reject` leva o comentário |
| `GET /admin/users`, `PATCH /admin/users/{id}` | Todas as contas, com XP, ações, último uso e plano (`?q=`, `?role=`, `?age_group=`, `?active=`, `?sort=recent\|oldest\|name\|active\|xp`, `?limit=`, `?offset=`); mudar perfil: só administrador, e nunca o próprio |
| `GET /admin/users/{id}` | Ficha da conta: onboarding, Termos, resumo do progresso, últimas ações, plano e histórico administrativo (sem senha nem hashes) |
| `GET /admin/users/export.csv` | Todas as contas numa planilha CSV (só administrador; entra na auditoria) |
| `GET /admin/billing/subscriptions`, `PATCH /admin/org-requests/{id}` | Assinaturas para o painel; situação de um pedido de escola (`new`, `contacted`, `closed`) |
| `GET /admin/audit` | Registro das alterações administrativas (`?action=` começo da ação, `?actor=` parte do e-mail) |
| `GET /health`, `GET /health/db` | Saúde do serviço e do banco (fora do prefixo) |

Erros vêm como `{"detail": {"message": "...", "errors": {"campo": "..."}}}`, com mensagens prontas para a tela. Datas vêm sempre em UTC, com fuso (`2026-11-10T22:52:00Z`), no SQLite e no PostgreSQL.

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

O `ref_id` precisa existir no catálogo e estar publicado; senão o evento fica guardado, mas vale 0 XP. O XP-base da fase e o número de perguntas da rodada vêm do catálogo — os valores enviados pelo app não decidem nada.

## LGPD e segurança

O cadastro exige `accept_terms: true` e a versão atual dos documentos (`terms_version`, a mesma de `src/kivo_api/legal.py` e do app); crianças precisam de `guardian_consent`. Ver [docs/lgpd.md](../../docs/lgpd.md).

`KIVO_ENV=staging` (servidor de teste) tem as mesmas travas de produção: segredo forte, PostgreSQL, CORS só com `https://`, `/docs` fechado e HSTS. Também: `KIVO_MAX_BODY_BYTES` (corpo máximo, padrão 1 MB) e `KIVO_ALLOWED_HOSTS` (lista JSON de hosts aceitos).

## Voz do app

A leitura em voz alta do app inteiro (português e as traduções do dicionário) usa o modelo [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M) (licença Apache 2.0) rodando na própria API, pelo [kokoro-onnx](https://github.com/thewh1teagle/kokoro-onnx): o mesmo áudio no computador, no Android e no iPhone, sem mandar texto para serviços de fora.

- A imagem Docker já baixa o modelo (`kokoro-v1.0.fp16.onnx` e `voices-v1.0.bin`, ~200 MB, conferidos pelo SHA-256) e instala o extra `tts`. Para uma imagem sem voz: `docker build --build-arg KIVO_TTS=0 .`
- Local: `pip install -e ".[tts]"`, baixe os dois arquivos de `https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0` numa pasta e aponte `KIVO_TTS_MODEL_DIR` para ela.
- Voz: `KIVO_TTS_VOICE` (`kivo`, a padrão: um menino adolescente, feito da `pm_alex` com o timbre e a altura de alguém mais novo pelo Praat; ou `pf_dora`, feminina, `pm_alex` e `pm_santa`, masculinas). Cada áudio guarda também a boca do mascote (`speech_audio.mouth`, `lipsync.py`), que as videoaulas do app leem em `GET /speech/mouth`. É a mesma voz em todos os idiomas; `GET /speech/status` diz quais idiomas ela lê. Trocar a voz, a velocidade (`KIVO_TTS_SPEED`, padrão 1,1) ou o modelo (`KIVO_TTS_MODEL_FILE`) gera áudios novos (o cache é por voz, velocidade, modelo e idioma). Cada trecho é uma frase; o áudio sai sem o silêncio das pontas, com uma pausa curta de fim de frase, pausa de leitura nas vírgulas e, nas perguntas de sim ou não, a voz subindo no fim (Praat, extra `tts`). O jeito de ler (`STYLE`) também faz parte da chave.
- Custo: ~310 MB de RAM com o modelo carregado. Gerar leva mais ou menos o tempo da própria fala num processador comum; num plano com CPU fraca, a primeira vez de cada trecho demora mais. Tudo o que já foi gerado sai do banco na hora.
- Servidor sem força para gerar voz (plano gratuito): `KIVO_TTS_GENERATE=false`. A API não carrega o modelo e só entrega os áudios já guardados (trecho sem áudio: 404, e o app usa a voz do aparelho naquele trecho). Os áudios são gerados antes, em outra máquina, com `python -m kivo_api.speech_warm <lista.json>` apontando para o mesmo banco — a ação "Voz do app" do GitHub faz isso (ver [docs/deploy.md](../../docs/deploy.md)).
- Teste com o modelo de verdade: `KIVO_TEST_TTS_MODEL_DIR=<pasta> pytest tests/test_speech.py`.

### Voz pelo ElevenLabs (opcional)

Para uma voz mais natural, dá para trocar o Kokoro pelo [ElevenLabs](https://elevenlabs.io) (TTS neural em nuvem) com `KIVO_TTS_PROVIDER=elevenlabs`. Tudo o mais continua igual: cada trecho é **gerado uma vez e guardado no banco** (`speech_audio`), e depois sai do cache — paga-se por trecho novo, não por reprodução. A voz do aparelho segue como reserva quando a do servidor está desligada.

- Configure `KIVO_ELEVENLABS_API_KEY` (segredo), `KIVO_ELEVENLABS_VOICE_ID` (o "Voice ID" do painel do ElevenLabs — escolha uma voz de menino/jovem para combinar com o `kivo`) e `KIVO_ELEVENLABS_MODEL` (`eleven_multilingual_v2`, mais natural e que descobre o idioma pelo texto; ou `eleven_turbo_v2_5`/`eleven_flash_v2_5`, mais baratos e que aceitam forçar o idioma). Sem a chave ou a voz, o provedor fica desligado (503) e o app usa a voz do aparelho.
- **Privacidade (LGPD):** ao contrário do Kokoro, o texto do **conteúdo do app** (lições, episódios, dicionário) é enviado ao ElevenLabs para virar áudio. Nunca se envia dado de usuário — só o conteúdo fixo que qualquer visitante ouviria. Ver [docs/lgpd.md](../../docs/lgpd.md).
- A síntese usa só o `httpx` (já na base); as libs de áudio da boca do mascote ficam no extra `voice` (`pip install -e ".[voice]"`), sem precisar do modelo Kokoro.
- A ação "Voz do app" do GitHub gera com o ElevenLabs quando a variável `KIVO_TTS_PROVIDER=elevenlabs` e o segredo `KIVO_ELEVENLABS_API_KEY` estão definidos (ela não baixa o modelo Kokoro nesse caso). Mantenha a mesma voz/modelo na ação e na API: é o que identifica cada áudio no banco.

## Perfis e painel

Perfis: `student`, `guardian`, `teacher`, `editor`, `reviewer`, `moderator`, `support` e `admin`. O que cada um pode fazer está em [`permissions.py`](src/kivo_api/permissions.py), e `GET /me` devolve as permissões de quem pediu. O primeiro administrador nasce pela linha de comando (crie a conta antes, pelo app ou por `POST /auth/signup`); daí em diante, pelo [painel](../../apps/admin/README.md):

```bash
python -m kivo_api.manage set-role voce@exemplo.com admin
```

O conteúdo segue *rascunho → em revisão → publicado*. A versão publicada continua no ar enquanto um rascunho novo é revisado, e toda alteração entra na auditoria.

## Estrutura

```
src/kivo_api/
  main.py          app (create_app), CORS e cabeçalhos de segurança
  config.py        variáveis KIVO_* (em produção, recusa segredo fraco e SQLite)
  db.py, models.py banco: users, refresh_tokens, progress_events, content_items, audit_log
  security.py      Argon2id, JWT de acesso, token de renovação opaco
  sessions.py      emissão, rotação com detecção de reuso (tolerância de 30 s), revogação
  permissions.py   o que cada perfil pode fazer (RBAC)
  catalog.py       catálogo: validação por tipo, revisão, versões e auditoria
  catalog.json     conteúdo do app exportado (gerado em apps/mobile; não edite à mão)
  seed.py          importa o catalog.json como publicado
  manage.py        linha de comando: set-role
  ratelimit.py     tentativas de senha por e-mail + IP
  rules.py         regras de XP e nível (porte 1:1 do app, com os mesmos casos de teste)
  validation.py    validação de cadastro (mesmas mensagens do app)
  progress.py      eventos → XP (só para conteúdo publicado), resumo e sequência de dias
  routers/         rotas HTTP
migrations/        Alembic
tests/             pytest (SQLite e PostgreSQL)
```

## Produção (quando houver deploy)

- `KIVO_ENV=prod`, `KIVO_JWT_SECRET` forte (32+ caracteres), `KIVO_DATABASE_URL` do PostgreSQL e `KIVO_CORS_ORIGINS` com os domínios oficiais. Com valores inseguros a API não sobe.
- `alembic upgrade head && python -m kivo_api.seed` antes de cada versão (sem catálogo publicado, nenhuma ação dá XP).
- Atrás de proxy: `KIVO_TRUSTED_PROXY_HOPS=<quantos proxies>` (a imagem usa 1) e uvicorn com `--no-proxy-headers`. O IP de quem chama vem da direita do `X-Forwarded-For`; o começo do cabeçalho é de quem chama e nunca conta para os limites.
- Limites contra abuso (ver `config.py`): senhas erradas por e-mail+IP, por e-mail (de qualquer IP) e por IP; cadastros por IP por hora; envios de progresso por conta por minuto; voz nova por IP e no total por hora.
- O limite de tentativas fica em memória (vale por processo). Com várias instâncias, ele passa para o Redis.
