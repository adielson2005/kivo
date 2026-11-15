# Deploy — colocar o Kivo Lab no ar

São três partes, cada uma num serviço:

| Parte | O que é | Como roda |
|---|---|---|
| **API** (`services/api`) | FastAPI + PostgreSQL: contas, progresso, XP, catálogo | Imagem Docker (`services/api/Dockerfile`) |
| **App na web** (`apps/mobile`) | O app (Expo) exportado como site estático | `pnpm build:web` → pasta `apps/mobile/dist` |
| **Painel** (`apps/admin`) | Next.js: conteúdo com revisão, perfis, auditoria | `pnpm --filter @kivo/admin build` + `start` |

O app para Android/iOS não é "hospedado": ele vira APK/AAB (ver README) e só precisa saber o endereço da API (`EXPO_PUBLIC_API_URL`, gravado na hora do build).

## Caminho mais curto: Render (tudo num lugar)

O arquivo [`render.yaml`](../render.yaml) descreve banco, API, painel e app web.

1. Suba o repositório para o GitHub (já está em `main`).
2. No [Render](https://render.com): **New → Blueprint** → escolha o repositório → **Apply**. Ele cria o banco `kivo-db` e os serviços `kivo-api`, `kivo-admin` e `kivo-web`.
3. Quando os três tiverem endereço (ex.: `https://kivo-api.onrender.com`), preencha as variáveis que ficaram em branco e faça **Manual Deploy** de cada um:

   | Serviço | Variável | Valor |
   |---|---|---|
   | `kivo-api` | `KIVO_CORS_ORIGINS` | `["https://kivo-web.onrender.com"]` (endereço do app web, em JSON) |
   | `kivo-admin` | `KIVO_API_URL` | `https://kivo-api.onrender.com` |
   | `kivo-web` | `EXPO_PUBLIC_API_URL` | `https://kivo-api.onrender.com` |

4. **Primeiro administrador:** crie uma conta pelo app web e, no Render, abra **kivo-api → Shell**:

   ```bash
   python -m kivo_api.manage set-role voce@exemplo.com admin
   ```

   Depois disso, os perfis se mudam pelo painel.

5. Confira: `https://kivo-api.onrender.com/health` responde `{"status":"ok"}` e `/health/db` confirma o banco.

> **Voz do app:** a imagem traz o modelo de voz (Kokoro) e a API usa ~310 MB de RAM com ele — cabe nos 512 MB do plano gratuito, mas com pouca folga. Na CPU fraca do plano gratuito, a primeira vez de cada trecho demora vários segundos (depois sai do banco na hora); com o servidor lento ou fora, o app usa a voz do aparelho. Para a voz responder rápido, use um plano com mais CPU. Imagem sem voz: `--build-arg KIVO_TTS=0`.
>
> O plano gratuito do Render "dorme" sem uso (a primeira visita demora ~1 min) e o banco gratuito expira depois de um tempo. Para uso real, troque `plan: free` por um plano pago no `render.yaml`.

## Vercel: tudo num projeto só (Services)

O [`vercel.json`](../vercel.json) da raiz descreve três serviços num domínio só:

| Serviço | Pasta | Caminho público | Como roda |
|---|---|---|---|
| `web` | `apps/mobile` | `/` (tudo que não for os de baixo) | Site estático (`expo export`), com volta para o `index.html` |
| `admin` | `apps/admin` | `/painel` | Next.js com `basePath` `/painel` (`KIVO_ADMIN_BASE_PATH`) |
| `api` | `services/api` | `/api` | FastAPI como função (`main.py`); rotas já em `/api/v1` |

- **O painel chama a API pelo binding** `KIVO_API_URL` (endereço interno, injetado pela Vercel). O navegador nunca fala com a API pelo painel. A renovação da sessão do painel roda em `/painel/sessao` (função), porque o binding não existe no proxy/middleware.
- **O app web chama a API no mesmo domínio** (`EXPO_PUBLIC_API_URL=same-origin`, já no build do serviço): chamadas para `/api/v1/…`, sem CORS e sem endereço fixo no build.
- **A cada deploy, o build da API** (`vercel_build.py`, em `[tool.vercel.scripts]` do `pyproject.toml`) roda as migrações e importa o catálogo, se `KIVO_DATABASE_URL` estiver definido. Para não mexer no banco num deploy: `KIVO_MIGRATE_ON_BUILD=0`.

**Variáveis do projeto na Vercel** (Settings → Environment Variables):

| Variável | Valor |
|---|---|
| `KIVO_ENV` | `staging` (servidor de teste) ou `prod` |
| `KIVO_DATABASE_URL` | PostgreSQL (ex.: Neon pela integração da Vercel; use a URL com *pooling*). Use um banco separado para as prévias, senão os deploys de prévia migram o banco de produção. |
| `KIVO_JWT_SECRET` | 32+ caracteres (`python -c "import secrets; print(secrets.token_urlsafe(48))"`) |
| `KIVO_TRUSTED_PROXY_HOPS` | `1` (a Vercel anota o IP de quem chama no `X-Forwarded-For`) |
| `EXPO_PUBLIC_PRIVACY_EMAIL` | contato do encarregado de dados (LGPD) |

Não defina `KIVO_API_URL` (é o binding) nem `KIVO_ALLOWED_HOSTS` (o painel chama a API por um endereço interno, que seria recusado). `KIVO_CORS_ORIGINS` não é necessário: o app web está no mesmo domínio.

**Limites de rodar a API como função:**

- Os limites de tentativas (senha, cadastro, voz) ficam na memória de cada instância. Com várias instâncias, valem por instância, então ficam mais frouxos que num servidor único (Render, Docker). Para limites exatos, o próximo passo é um armazenamento compartilhado (ex.: Redis).
- A voz neural (Kokoro) não vai para a Vercel: o extra `tts` e o modelo não são instalados. O app usa a voz do aparelho.
- O app para Android/iOS continua apontando para uma API por endereço completo (`EXPO_PUBLIC_API_URL=https://<seu-domínio>`).

Local: `vercel dev` sobe os três serviços juntos e injeta o binding.

## Outras combinações

**App web e painel na Vercel**, API em outro lugar:

- **App web:** New Project → repositório → *Root Directory* `apps/mobile`. O [`vercel.json`](../apps/mobile/vercel.json) já define o build (`pnpm build:web`), a pasta `dist` e o redirecionamento das rotas. Variável: `EXPO_PUBLIC_API_URL`.
- **Painel:** New Project → *Root Directory* `apps/admin` (a Vercel reconhece o Next.js). Variável: `KIVO_API_URL`.

**Netlify / Cloudflare Pages (app web):** build `pnpm install --frozen-lockfile && pnpm build:web`, pasta `apps/mobile/dist`. O arquivo `apps/mobile/public/_redirects` já manda todas as rotas para o `index.html`.

**API em Railway, Fly.io, Google Cloud Run, AWS…:** qualquer lugar que rode Docker. Aponte para `services/api/Dockerfile` (contexto `services/api`). A imagem roda as migrações e importa o catálogo ao subir, e usa a porta da variável `PORT`.

**Banco:** qualquer PostgreSQL 14+ (Render, Neon, Supabase, Railway, RDS). Cole a URL do provedor em `KIVO_DATABASE_URL` como ela vier — `postgres://…` e `?sslmode=require` são convertidos para o driver da API.

## Variáveis de ambiente

### API

| Variável | Obrigatória | O que é |
|---|---|---|
| `KIVO_ENV` | sim | `staging` (servidor de teste; o `render.yaml` usa este) ou `prod` (padrão da imagem). Nos dois, a API se recusa a subir com segredo fraco, SQLite, CORS `*` ou origens sem `https://`, fecha o `/docs` e manda HSTS. |
| `KIVO_DATABASE_URL` | sim | URL do PostgreSQL. |
| `KIVO_JWT_SECRET` | sim | Segredo dos tokens, 32+ caracteres. Gere com `python -c "import secrets; print(secrets.token_urlsafe(48))"`. Trocar derruba todas as sessões. |
| `KIVO_CORS_ORIGINS` | para o app web | Lista JSON dos endereços que chamam a API pelo navegador: o app web. O painel não precisa (chama pelo servidor). |
| `PORT` | não | Porta (os provedores definem sozinhos; padrão 8000). |
| `WEB_CONCURRENCY` | não | Processos do uvicorn (padrão 1). Com mais de 1, o limite de tentativas de senha passa a valer por processo — ver `services/api/README.md`. |
| `KIVO_ALLOWED_HOSTS` | recomendado | Lista JSON dos endereços da API (ex.: `["kivo-api.onrender.com"]`). Chamadas com outro `Host` são recusadas. |
| `KIVO_MAX_BODY_BYTES` | não | Tamanho máximo de uma requisição (padrão 1 MB). |
| `KIVO_TTS_VOICE` | não | Voz do app (em todos os idiomas): `pf_dora` (padrão, feminina), `pm_alex` ou `pm_santa` (masculinas). O modelo já vem na imagem (`KIVO_TTS_MODEL_DIR=/opt/voice`). |
| `KIVO_TRUSTED_PROXY_HOPS` | não | Quantos proxies de confiança há na frente da API (a imagem usa `1`, o do provedor). O IP de quem chama é lido da direita do `X-Forwarded-For`: o começo do cabeçalho quem chama inventa, então nunca vale para os limites de tentativas. Use `0` se a API ficar exposta direto. |

### Painel

| Variável | O que é |
|---|---|
| `KIVO_API_URL` | Endereço da API, como o servidor do painel a enxerga. |

O painel precisa de **HTTPS** (os cookies de sessão são `Secure` em produção) — todos os provedores acima já servem com HTTPS.

### App (web e celular)

| Variável | O que é |
|---|---|
| `EXPO_PUBLIC_API_URL` | Endereço da API. Gravado no app **na hora do build**: mudou o endereço, gere de novo. Sem ela, o app funciona só no aparelho (conta local). |
| `EXPO_PUBLIC_PRIVACY_EMAIL` | E-mail do encarregado de dados (LGPD), mostrado na Política e em Privacidade e dados. **Preencha antes de abrir para o público.** |

## Antes de abrir o servidor de teste (checklist)

- [ ] `KIVO_ENV=staging`, `KIVO_JWT_SECRET` gerado (o Render gera sozinho), banco PostgreSQL.
- [ ] `KIVO_CORS_ORIGINS` com o endereço **https** do app web; `KIVO_ALLOWED_HOSTS` com o endereço da API.
- [ ] `EXPO_PUBLIC_API_URL` (https) e `EXPO_PUBLIC_PRIVACY_EMAIL` no build do app web; gere o build de novo depois de mudar.
- [ ] `https://<api>/health` responde; `https://<api>/docs` dá 404 (fechado); `https://<api>/api/v1/meta` mostra a versão dos Termos.
- [ ] Crie uma conta pelo site: a caixinha dos Termos é obrigatória; Perfil → Privacidade e dados → "Baixar meus dados" baixa o arquivo.
- [ ] Os cabeçalhos do site (CSP, HSTS) vêm do `vercel.json` / `render.yaml`; confira no navegador (DevTools → Network → cabeçalhos da página).

O que a LGPD pede e onde está no sistema: [docs/lgpd.md](lgpd.md).

## A cada versão

- O deploy da API já roda `alembic upgrade head` (migrações) e `python -m kivo_api.seed` (catálogo do app; só acrescenta o que falta e atualiza o que ninguém editou no painel).
- Mudou o conteúdo do app? Gere o `catalog.json` de novo (ver `apps/admin/README.md`) antes do commit.

## O que não foi testado

O deploy em si não foi feito: os arquivos foram escritos e conferidos localmente, e o CI constrói a imagem da API e o app web a cada commit. A primeira subida num provedor real pode pedir ajustes (nomes de plano, região, limites do plano gratuito).
