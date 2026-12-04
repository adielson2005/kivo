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

4. **Segredo do banco no GitHub:** no Render, abra **kivo-db → Connect** e copie a **External Database URL**. No GitHub, em **Settings → Secrets and variables → Actions → New repository secret**, crie `KIVO_DATABASE_URL` com ela (acrescente `?sslmode=require` no fim). As ações "Voz do app" e "Perfil de uma conta" usam esse segredo; ele nunca aparece nos registros.
5. **Primeiro administrador:** crie uma conta pelo app web e, no GitHub, rode **Actions → Perfil de uma conta → Run workflow** com o seu e-mail e o perfil `admin`. (Num plano pago do Render, dá também pelo **kivo-api → Shell**: `python -m kivo_api.manage set-role voce@exemplo.com admin`.) Depois disso, os perfis se mudam pelo painel.
6. **Voz do app:** rode **Actions → Voz do app → Run workflow** (ver abaixo).
7. Confira: `https://kivo-api.onrender.com/health` responde `{"status":"ok"}`, `/health/db` confirma o banco e `/api/v1/speech/status` mostra `"available": true`.

> O plano gratuito do Render "dorme" sem uso (a primeira visita demora ~1 min; nesse meio-tempo o app usa a voz do aparelho) e o banco gratuito expira depois de um tempo (veja o prazo no painel do Render). Para uso real, troque `plan: free` por um plano pago no `render.yaml`.

### Voz do app no plano gratuito

Gerar voz pede CPU e ~310 MB de memória só para o modelo — o plano gratuito (0,1 CPU, 512 MB) não dá conta. Por isso, no `render.yaml`, a API roda com `KIVO_TTS_GENERATE=false`: **não gera voz, só entrega o áudio já guardado no banco**, o que é leve.

Quem gera é a ação **Voz do app** do GitHub (`.github/workflows/voz-dora.yml`):

1. monta, a partir do próprio app, a lista de tudo o que o botão "Ouvir" lê (aulas, provas, dicionário com as traduções, jogos, diagnóstico, Termos e Política), nos mesmos trechos que o app pede ao servidor: uma frase por trecho, incluindo as variações dos retornos dos jogos (contagens, combinações, caminhos) — `apps/mobile/src/content/speechTexts.ts`;
2. gera com o modelo Kokoro só o que ainda não está no banco e guarda (`python -m kivo_api.speech_warm`), em 4 máquinas ao mesmo tempo;
3. no fim, se tudo deu certo, apaga do banco os áudios que saíram da lista (`speech_warm <lista> --limpar`): de uma voz antiga ou de um texto que mudou.

Uma voz nova (outra velocidade, outro modelo ou outro jeito de ler — `STYLE` em `speech.py`: fazem parte da chave de cada áudio) gera tudo de novo: perto de 1 hora (~3.200 trechos, ~100 MB de áudio). Na troca do jeito de ler, enquanto a ação gera, a API entrega o áudio anterior da mesma frase (sem cache no navegador), e a limpeza do fim apaga os antigos. Depois, a ação roda sozinha a cada mudança de conteúdo do app na `main` e gera só os textos novos. Se parar no meio, a próxima continua dali.

O jeito de ler: uma frase por áudio; pausa de quem lê em voz alta nas vírgulas (`CLAUSE_PAUSE`); pergunta de sim ou não sobe na sílaba tônica da última palavra (`speech.ask`, com o Praat), as perguntas abertas ("o que", "quanto"…) descem, como na fala; símbolos de código são lidos por extenso pelo app (`x * 2` → "x vezes 2", `>=` → "maior ou igual"; `speakable` em `apps/mobile/src/lib/voices.ts`).

Um trecho sem áudio (por exemplo, um texto editado no painel depois da última geração) sai na voz do aparelho só naquela frase, sem cortar a que está tocando, e a voz do app continua nas próximas. Rode a ação de novo para cobrir o que mudou. O app pergunta pela voz assim que abre (acorda o servidor que dorme no plano gratuito) e espera até 1 minuto pela primeira frase antes de usar a voz do aparelho.

Num plano com CPU de verdade (Standard: 1 CPU, 2 GB), apague `KIVO_TTS_GENERATE` do `render.yaml`: a API gera na hora o que faltar.

**Voz mais natural com o ElevenLabs (opcional):** para trocar o Kokoro por uma voz neural em nuvem, defina `KIVO_TTS_PROVIDER=elevenlabs` na API (e no mesmo banco, na Vercel) e, no GitHub, em **Settings → Secrets and variables → Actions**, crie a variável `KIVO_TTS_PROVIDER=elevenlabs`, a variável `KIVO_ELEVENLABS_VOICE_ID` (o "Voice ID" do painel do ElevenLabs) e o **segredo** `KIVO_ELEVENLABS_API_KEY`. A ação "Voz do app" passa a gerar com o ElevenLabs (sem baixar o modelo Kokoro) e guarda no banco igual; a API entrega do cache como antes. Mantenha a mesma voz e modelo na ação e na API — é o que identifica cada áudio. O texto do conteúdo do app é enviado ao ElevenLabs (nunca dado de usuário); ver [services/api/README.md](../services/api/README.md) e [LGPD](lgpd.md).

### APK ligado ao servidor

O APK de prévia grava o endereço da API na hora do build. No GitHub, em **Settings → Secrets and variables → Actions → Variables**, crie:

| Variável | Valor |
|---|---|
| `KIVO_API_URL` | `https://kivo-api.onrender.com` (o endereço da sua API, com https) |
| `KIVO_PRIVACY_EMAIL` | o e-mail do encarregado de dados (o mesmo de `EXPO_PUBLIC_PRIVACY_EMAIL` no site) |

Depois rode **Actions → Android APK → Run workflow**. Antes de compilar, a ação confere se a API responde. Sem `KIVO_API_URL`, o APK continua funcionando sem servidor (tudo no aparelho, voz do celular).

### Entrar com Google

O app tem "Continuar com o Google" na tela de entrada: na web, o botão oficial do Google; no Android, o seletor de contas do sistema (Credential Manager). O app manda o token de identidade do Google para `POST /api/v1/auth/google`, e a API confere com as chaves do Google (assinatura, emissor, validade, e-mail verificado e se o token é para o nosso app). Conta nova pelo Google também precisa do aceite dos Termos (e, para crianças, do responsável) — o app pede antes de criar. Conta só do Google não tem senha: para excluí-la, a pessoa entra com o Google de novo.

**No [Google Cloud Console](https://console.cloud.google.com/)** (um projeto, ex.: "Kivo Lab"):

1. **Tela de consentimento OAuth** (Google Auth Platform → Branding): nome do app, e-mail de suporte, logo e os links da Política e dos Termos (as páginas `/legal/privacy` e `/legal/terms` do site). Escopos: só `openid`, `email` e `profile` (não exigem verificação do Google).
2. **Cliente "Aplicativo da Web"** (Clients → Create client):
   - Origens JavaScript autorizadas: os endereços do site — `https://kivo-delta-lilac.vercel.app`, `https://kivo-web-p47p.onrender.com` e, para testar no computador, `http://localhost:8081`.
   - Copie o **ID do cliente** (`….apps.googleusercontent.com`). Ele é público.
3. **Cliente "Android"**: pacote `app.kivolab.mobile` e a impressão SHA-1 de quem assina o APK. O APK de prévia usa a chave de teste padrão (`5E:8F:16:06:2E:A3:CD:2C:4A:0D:54:78:76:BA:A6:F3:8C:AB:F6:25`). Para a Google Play, cadastre também a SHA-1 da chave de assinatura da loja (a chave de teste é pública: não serve para produção).

**Onde vai o ID do cliente "Web"** (o mesmo nos três lugares):

| Onde | Variável |
|---|---|
| API (Render `kivo-api`; Vercel, no projeto) | `KIVO_GOOGLE_CLIENT_IDS` = `["<id>.apps.googleusercontent.com"]` |
| Site (Render `kivo-web`; Vercel, no projeto) | `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` = `<id>.apps.googleusercontent.com` (gravado no build: faça um novo deploy) |
| APK (GitHub → Settings → Variables) | `KIVO_GOOGLE_WEB_CLIENT_ID` = `<id>.apps.googleusercontent.com` |

Sem essas variáveis, o botão do Google não aparece e a rota responde 503 — o resto funciona igual. A CSP do site já libera `accounts.google.com/gsi` (script, estilo e o quadro do login).

### Dono do painel (acesso exclusivo)

Para ter um acesso de dono só seu:

1. **Crie a conta** pelo app (ou pelo site) com o e-mail que será o dono.
2. Na API (Render `kivo-api`; e no mesmo banco, na Vercel), defina `KIVO_OWNER_EMAIL` com esse e-mail.
3. Reinicie a API. Ao subir, ela dá o perfil **dono** (`owner`) a essa conta e rebaixa qualquer outro dono a admin — assim só o seu e-mail é o dono.

O dono pode tudo que o administrador pode, mas é **protegido**: ninguém no painel rebaixa, suspende nem mexe no CPF do dono, e o perfil "dono" não aparece como opção para atribuir a outras contas (ele só nasce do `KIVO_OWNER_EMAIL`). Para trocar o dono, mude o e-mail na variável e reinicie. Também dá para promover pela linha de comando do servidor: `python -m kivo_api.manage set-role seu@email owner`.

## Vercel: tudo num projeto só (Services)

O [`vercel.json`](../vercel.json) da raiz descreve três serviços num domínio só:

| Serviço | Pasta | Caminho público | Como roda |
|---|---|---|---|
| `web` | `apps/mobile` | `/` (tudo que não for os de baixo) | Site estático (`expo export`), com volta para o `index.html` |
| `admin` | `apps/admin` | `/painel` | Next.js com `basePath` `/painel` (`KIVO_ADMIN_BASE_PATH`) |
| `api` | `services/api` | `/api` | FastAPI como função (`main.py`); rotas já em `/api/v1` |

- **O painel chama a API pelo binding** `KIVO_API_URL` (endereço interno, injetado pela Vercel). O navegador nunca fala com a API pelo painel. A renovação da sessão do painel roda em `/painel/sessao` (função), porque o binding não existe no proxy/middleware.
- **O app web chama a API no mesmo domínio** (`EXPO_PUBLIC_API_URL=same-origin`, já no build do serviço): chamadas para `/api/v1/…`, sem CORS e sem endereço fixo no build.
- **A cada deploy, o build da API** (`vercel_build.py`, em `[tool.vercel.scripts]` do `pyproject.toml`) confere a configuração, roda as migrações e importa o catálogo. Sem `KIVO_DATABASE_URL` ou sem um `KIVO_JWT_SECRET` forte, **o build para** e lista o que falta (sem mostrar valores) — antes, o site subia e entrar ou criar conta dava erro 500. Para não mexer no banco num deploy: `KIVO_MIGRATE_ON_BUILD=0`. **Prévias** (push num branch ou PR) não conferem nem migram o banco — as variáveis podem ficar só em Produção, e migração de branch não aprovado nunca vai para o banco de verdade; para migrar numa prévia com um banco de testes, `KIVO_MIGRATE_ON_BUILD=1` no ambiente Preview.
- **Na Vercel, a API usa as travas de servidor por padrão** (`KIVO_ENV=staging` quando não definido): nunca roda com o segredo de desenvolvimento nem com banco em arquivo.

**Variáveis do projeto na Vercel** (Settings → Environment Variables):

| Variável | Valor |
|---|---|
| `KIVO_ENV` | `staging` (servidor de teste, o padrão na Vercel) ou `prod` |
| `KIVO_DATABASE_URL` | PostgreSQL. Pode ser o **mesmo banco do Render** (a *External Database URL* do `kivo-db`, com `?sslmode=require` no fim): o site da Vercel passa a ter as mesmas contas e os áudios da voz do app. Ou um Neon pela integração da Vercel (URL com *pooling*). Use um banco separado para as prévias, senão os deploys de prévia migram o banco de produção. |
| `KIVO_JWT_SECRET` | 32+ caracteres (`python -c "import secrets; print(secrets.token_urlsafe(48))"`) |
| `KIVO_DOCUMENT_PEPPER` | 32+ caracteres, **o mesmo do Render** se o banco for o mesmo. Nunca troque depois (ver [segurança](seguranca.md)). |
| `KIVO_TRUSTED_PROXY_HOPS` | `1` (a Vercel anota o IP de quem chama no `X-Forwarded-For`) |
| `KIVO_TTS_GENERATE` | `false`: a função não gera voz; entrega os áudios da voz do app já guardados no banco (ver "Voz do app no plano gratuito"). |
| `KIVO_GOOGLE_CLIENT_IDS` e `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` | entrar com Google (ver "Entrar com Google") |
| `EXPO_PUBLIC_PRIVACY_EMAIL` | contato do encarregado de dados (LGPD) |
| `KIVO_SECURITY_EMAIL` | opcional: contato para avisos de falha de segurança em `/.well-known/security.txt` (sem ele, usa o `EXPO_PUBLIC_PRIVACY_EMAIL`). Prefira um e-mail do domínio (ex.: `seguranca@kivolab.app.br`). |
| `KIVO_ANDROID_SHA256` | impressão SHA-256 da chave que assina o app (Play Console → Integridade do app → Assinatura de apps; a do Play **e** a de upload, separadas por vírgula). Vai para `/.well-known/assetlinks.json`: links do site abrem o app verificado. |
| `KIVO_APPLE_TEAM_ID` | quando houver app iOS: o Team ID da Apple, para `/.well-known/apple-app-site-association`. |
| `KIVO_TURNSTILE_SITE_KEY` e `KIVO_TURNSTILE_SECRET_KEY` | captcha para quem parece suspeito (ver [segurança](seguranca.md)). A API e o painel leem a mesma site key. |

Não defina `KIVO_API_URL` (é o binding) nem `KIVO_ALLOWED_HOSTS` (o painel chama a API por um endereço interno, que seria recusado). `KIVO_CORS_ORIGINS` não é necessário: o app web está no mesmo domínio.

**Limites de rodar a API como função:**

- Os limites de tentativas (senha, cadastro, voz) ficam na memória de cada instância. Com várias instâncias, valem por instância, então ficam mais frouxos que num servidor único (Render, Docker). Para limites exatos, o próximo passo é um armazenamento compartilhado (ex.: Redis).
- A voz neural (Kokoro) não roda na Vercel: o extra `tts` e o modelo não são instalados. Com `KIVO_TTS_GENERATE=false` e um banco que já tem os áudios (a ação "Voz do app"), o site lê na voz do app; trecho sem áudio sai na voz do aparelho.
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
| `KIVO_DOCUMENT_PEPPER` | **recomendado** | Segredo da impressão do CPF (uma pessoa, uma conta), 32+ caracteres; gere como o de cima. **Defina uma vez e nunca troque**: com outro valor, os CPFs já guardados deixam de bater e a mesma pessoa conseguiria outra conta. Render e Vercel no mesmo banco: **o mesmo valor nos dois**. Sem ele, a API usa um segredo derivado do `KIVO_JWT_SECRET` (aí não troque aquele). Ver [segurança](seguranca.md). |
| `KIVO_CORS_ORIGINS` | para o app web | Lista JSON dos endereços que chamam a API pelo navegador: o app web. O painel não precisa (chama pelo servidor). |
| `PORT` | não | Porta (os provedores definem sozinhos; padrão 8000). |
| `WEB_CONCURRENCY` | não | Processos do uvicorn (padrão 1). Com mais de 1, o limite de tentativas de senha passa a valer por processo — ver `services/api/README.md`. |
| `KIVO_ALLOWED_HOSTS` | recomendado | Lista JSON dos endereços da API (ex.: `["kivo-api.onrender.com"]`). Chamadas com outro `Host` são recusadas. |
| `KIVO_MAX_BODY_BYTES` | não | Tamanho máximo de uma requisição (padrão 1 MB). |
| `KIVO_GOOGLE_CLIENT_IDS` | para entrar com Google | Lista JSON com o ID do cliente OAuth "Web" do Google Cloud (ver "Entrar com Google"). Vazio: o botão some e a rota responde 503. |
| `KIVO_OWNER_EMAIL` | recomendado | Seu e-mail: a conta dele vira **dono** do painel ao subir (acesso exclusivo; ver "Dono do painel"). Vazio: ninguém é promovido sozinho. |
| `KIVO_TTS_GENERATE` | não | `false`: a API não gera voz, só entrega os áudios já guardados (plano gratuito; ver "Voz do app no plano gratuito"). Padrão: `true`. |
| `KIVO_TTS_PROVIDER` | não | Quem gera a voz: `kokoro` (padrão, roda na API, nada sai para fora) ou `elevenlabs` (nuvem, voz mais natural; ver "Voz mais natural com o ElevenLabs"). |
| `KIVO_TTS_VOICE` | não | Voz do app (em todos os idiomas): `kivo` (padrão: menino adolescente, a voz `pm_alex` rejuvenescida pelo Praat, ver `speech.TIMBRES`), `pf_dora` (feminina, a voz até 2026-11-25), `pm_alex` ou `pm_santa` (masculinas). O modelo já vem na imagem (`KIVO_TTS_MODEL_DIR=/opt/voice`). Só no provedor Kokoro. |
| `KIVO_ELEVENLABS_API_KEY`, `KIVO_ELEVENLABS_VOICE_ID`, `KIVO_ELEVENLABS_MODEL` | para `elevenlabs` | Chave (segredo), ID da voz e modelo (`eleven_multilingual_v2`, padrão; ou `eleven_turbo_v2_5`/`eleven_flash_v2_5`). Sem a chave ou a voz, o provedor fica desligado e o app usa a voz do aparelho. |
| `KIVO_TURNSTILE_SITE_KEY`, `KIVO_TURNSTILE_SECRET_KEY` | recomendado | Captcha (Cloudflare Turnstile) só para quem parece suspeito. Sem as duas, não há captcha. Passo a passo e os limites contra DoS (`KIVO_REQUESTS_PER_MINUTE_PER_IP`, `KIVO_MAX_CONCURRENT_REQUESTS`…): [segurança](seguranca.md). |
| `KIVO_TRUSTED_PROXY_HOPS` | não | Quantos proxies de confiança há na frente da API (a imagem usa `1`, o do provedor). O IP de quem chama é lido da direita do `X-Forwarded-For`: o começo do cabeçalho quem chama inventa, então nunca vale para os limites de tentativas. Use `0` se a API ficar exposta direto. |

### Painel

| Variável | O que é |
|---|---|
| `KIVO_API_URL` | Endereço da API, como o servidor do painel a enxerga. |
| `KIVO_TURNSTILE_SITE_KEY` | Captcha no login do painel (a mesma site key da API). |

O painel precisa de **HTTPS** (os cookies de sessão são `Secure` em produção) — todos os provedores acima já servem com HTTPS.

### App (web e celular)

| Variável | O que é |
|---|---|
| `EXPO_PUBLIC_API_URL` | Endereço da API. Gravado no app **na hora do build**: mudou o endereço, gere de novo. Sem ela, o app funciona só no aparelho (conta local). |
| `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` | ID do cliente OAuth "Web" do Google (o mesmo da API). Sem ele, o botão "Continuar com o Google" não aparece. |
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
