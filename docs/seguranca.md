# Segurança: captcha, proteção contra DoS/DDoS, uma conta por pessoa e o pentest

Três camadas, da borda para dentro:

1. **Borda (Vercel / Cloudflare)**: segura o volume de um ataque distribuído (DDoS) antes de ele chegar à API.
2. **Escudo da API** (`services/api/src/kivo_api/shield.py`): limites por IP, corte de sobrecarga, corpo grande demais e prazo por pedido.
3. **Contas** (`routers/auth.py`, `captcha.py`): captcha para quem parece suspeito, travas de senha errada e fila do Argon2.

## Captcha só para quem parece suspeito (Cloudflare Turnstile)

Quem usa o app normalmente **nunca vê captcha**. A API pede o captcha (403, `code: "captcha_required"`, com a chave pública do widget) quando:

| Sinal | Padrão | Variável |
|---|---|---|
| Senhas erradas seguidas para o mesmo e-mail (de qualquer IP) | 3 em 15 min | `KIVO_CAPTCHA_AFTER_EMAIL_FAILURES` |
| Senhas erradas vindas do mesmo IP (para qualquer e-mail) | 8 em 5 min | `KIVO_CAPTCHA_AFTER_IP_FAILURES` |
| Cadastros do mesmo IP na última hora | 2 | `KIVO_CAPTCHA_AFTER_SIGNUPS_PER_IP` |
| Chamada feita por script (sem `User-Agent`, ou `curl`, `python-requests`, navegador automatizado…) | sempre | — |

- O captcha é conferido **antes** da senha: um robô não descobre se acertou e não gasta o Argon2 do servidor.
- As travas antigas continuam valendo por cima (ex.: 5 senhas erradas por e-mail e IP → 429 por alguns minutos).
- **No site**, o widget aparece na tela de entrar e quase sempre se resolve sozinho, sem quebra-cabeça. **No app Android**, ainda não há widget: a pessoa vê "espere alguns minutos ou entre pelo site" (a desconfiança passa sozinha). O widget nativo exige um novo APK.
- **No painel**, o captcha aparece **sempre** no login (é restrito à equipe).
- `KIVO_CAPTCHA_MODE`: `adaptive` (padrão), `always` (todo login e cadastro) ou `off`.
- Entrar com Google não pede captcha: a conta Google já foi conferida pelo Google.

### Como ligar (5 minutos, grátis)

1. Em [dash.cloudflare.com](https://dash.cloudflare.com) → **Turnstile** → **Add widget**.
   - Nome: `Kivo Lab`.
   - **Hostnames**: todos os endereços onde o site e o painel abrem, por exemplo `kivo-delta-lilac.vercel.app`, `kivolab.app.br`, `kivo-web.onrender.com` e `kivo-admin.onrender.com`.
   - Modo: **Managed**.
2. Copie a **Site Key** (pública) e a **Secret Key** (secreta).
3. Na **Vercel** (Settings → Environment Variables, ambiente Production):
   - `KIVO_TURNSTILE_SITE_KEY` = Site Key (a API e o painel leem a mesma)
   - `KIVO_TURNSTILE_SECRET_KEY` = Secret Key
4. No **Render**: as mesmas duas no `kivo-api`, e `KIVO_TURNSTILE_SITE_KEY` no `kivo-admin`.
5. Faça um novo deploy. No log da API some o aviso "Captcha desligado".

Sem as duas chaves, nada muda: não há captcha e a API avisa no log.

> Configure a chave também no painel. Todas as chamadas do painel saem do mesmo servidor, então para a API elas vêm de um mesmo IP. Se esse IP acumular senhas erradas, a API passa a pedir captcha para todo login do painel, e sem a chave lá não daria para entrar.

## Escudo da API contra DoS

Fica na frente de todas as rotas (menos `/health`) e custa quase nada por pedido:

| Proteção | Padrão | Variável |
|---|---|---|
| Pedidos por minuto de um mesmo IP, na API toda | 900 | `KIVO_REQUESTS_PER_MINUTE_PER_IP` (0 desliga) |
| Pedidos por minuto de um mesmo IP em `/auth` (entrar, cadastrar, renovar) | 40 | `KIVO_AUTH_REQUESTS_PER_MINUTE_PER_IP` |
| Pedidos atendidos ao mesmo tempo (acima: 503 na hora, sem fila) | 80 | `KIVO_MAX_CONCURRENT_REQUESTS` |
| Senhas (Argon2, 64 MiB cada) conferidas ao mesmo tempo | 2 (fila de até 10 s, depois 503) | `KIVO_MAX_CONCURRENT_PASSWORD_HASHES`, `KIVO_PASSWORD_QUEUE_SECONDS` |
| Corpo grande demais, **mesmo enviado em pedaços** (sem `Content-Length`) | 1 MB → 413 | `KIVO_MAX_BODY_BYTES` |
| Prazo de um pedido inteiro, inclusive o envio lento do corpo (slowloris) | 60 s → 504 | `KIVO_REQUEST_TIMEOUT_SECONDS` |

No Docker (Render), o uvicorn também limita as conexões abertas (`KIVO_MAX_CONNECTIONS`, padrão 200), fecha conexão parada em 5 s, recusa cabeçalhos enormes e não anuncia a versão do servidor.

Os limites folgados por IP são de propósito: numa escola ou numa casa, muita gente divide o mesmo IP.

**Atenção:** os limites ficam na memória de cada instância. Na Vercel, cada instância da função tem os seus, então eles ficam mais frouxos. Por isso a borda é a primeira defesa.

## Borda: o que segura um DDoS de verdade

Um ataque distribuído vem de milhares de IPs ao mesmo tempo, e nenhum código dentro da API dá conta disso sozinho. O volume precisa ser barrado antes:

**Vercel** (Firewall do projeto):

- A mitigação de DDoS da Vercel já vem ligada em todos os planos.
- Em **Firewall → Rules**, crie uma regra com a ação **Rate Limit** para o caminho `/api/v1/auth` (ex.: 60 pedidos por minuto por IP) e outra mais folgada para `/api`.
- Sob ataque, ligue o **Attack Challenge Mode** (Firewall → *Bot Management* / *Attack Challenge Mode*). Ele desafia todo visitante até o ataque passar.

**Cloudflare na frente do domínio** (`kivolab.app.br`, quando ele estiver registrado):

- Coloque o DNS do domínio na Cloudflare com o **proxy ligado** (nuvem laranja). Assim o IP do servidor não aparece e o tráfego passa pela rede deles, que absorve DDoS de graça.
- Em **Security → WAF → Rate limiting rules**, crie um limite para `/api/v1/auth/*`.
- Sob ataque: **Security → Settings → "I'm Under Attack Mode"**.
- Com a Cloudflare na frente, ajuste `KIVO_TRUSTED_PROXY_HOPS` para contar o proxy dela (ver `docs/deploy.md`).

## Uma pessoa, uma conta (CPF)

O cadastro **não pede CPF**. Depois de criada, a conta de adolescente ou adulto só segue no app
quando informa o CPF (tela "Confirme seu CPF"); contas de crianças não pedem (LGPD: só o
necessário). Como funciona (`services/api/src/kivo_api/documents.py`, `PUT /api/v1/me/document`):

- **O CPF não é guardado.** O servidor guarda uma impressão dele, `HMAC-SHA256(KIVO_DOCUMENT_PEPPER, "cpf:" + números)`,
  e os 2 últimos dígitos (para a pessoa reconhecer o dela: `•••.•••.•••-25`). A impressão é
  **única no banco**: o mesmo CPF não entra em duas contas, nem com duas pedindo ao mesmo tempo.
  Sem o segredo, quem copiasse o banco não conseguiria testar os ~10 bilhões de CPFs possíveis.
- **O RG novo (Carteira de Identidade Nacional) usa o próprio CPF como número**: conferir o CPF já
  cobre o documento de identidade.
- **Dígitos verificadores** conferidos no app e na API; CPFs como `111.111.111-11` são recusados.
- **CPF que já está em outra conta**: recusado e **registrado** (`document_attempts`: data, a conta
  que tentou, a conta dona do CPF, o IP e a impressão). Três tentativas assim em 24 h **travam** a
  conta que tenta por 24 h (as próximas ficam registradas como "travada"). Erros de digitação têm
  um limite próprio (5 a cada 15 min), sem registro.
- **Painel → Segurança** lista as tentativas, com quantas contas diferentes tentaram o mesmo CPF.
  Na ficha da conta, um administrador pode **suspender** (a conta sai de todos os aparelhos, não
  entra mais e some para os amigos) ou **liberar o CPF** (quando a dona do CPF pede ajuda porque
  alguém usou o número dela). Tudo entra na auditoria.
- **Excluir a conta libera o CPF** (a impressão sai junto com a conta).
- Uma vez confirmado, o CPF não se troca pelo app: só pelo suporte (liberar e informar de novo).

### `KIVO_DOCUMENT_PEPPER`: defina antes do primeiro CPF

Gere com `python -c "import secrets; print(secrets.token_urlsafe(48))"` e coloque no Render e na
Vercel (**o mesmo valor** nos dois, se usam o mesmo banco). **Nunca troque depois**: com outro
segredo, as impressões guardadas deixam de bater e a mesma pessoa conseguiria criar outra conta.
Sem ele, a API usa um segredo derivado do `KIVO_JWT_SECRET` — funciona, mas aí trocar o
`KIVO_JWT_SECRET` também quebraria a regra de uma conta por pessoa.

## Amigos

Achar alguém pelo **@usuário** ou pelo **ID público** (9 números aleatórios, mostrado no Perfil),
mandar pedido, aceitar, recusar, cancelar, desfazer e bloquear (`routers/friends.py`).

- Só contas **com CPF confirmado** usam amigos e aparecem na busca: quem foi bloqueado não volta
  com outra conta para incomodar. **Crianças ficam de fora** (não buscam e não aparecem).
- Ninguém vê e-mail, idade ou CPF de outra conta: só nome, @, foto e "Sobre você".
- **Bloquear** desfaz a amizade e os pedidos, e as duas contas somem uma para a outra.
- Limites: 40 pedidos novos por dia, 100 esperando resposta e 1.000 amigos
  (`KIVO_FRIEND_REQUESTS_PER_DAY`, `KIVO_FRIEND_PENDING_MAX`, `KIVO_FRIENDS_MAX`).
- A foto dos amigos sai por um endereço com a versão da foto (128 bits aleatórios), que só
  quem recebeu numa resposta autorizada conhece.

## O que já existia (e continua)

- Senhas em Argon2id, com o mesmo tempo de resposta para e-mail que existe e que não existe.
- Três travas de senha errada (e-mail + IP, só e-mail, só IP), limite de cadastros por IP, de voz, de compras e de códigos.
- Tokens de acesso curtos (15 min) e renovação com rotação: reusar um token já usado derruba a sessão.
- Cabeçalhos de segurança (HSTS, CSP no site, `X-Frame-Options`, `nosniff`), `TrustedHost` opcional e `/docs` fechado em produção.
- O IP de quem chama é lido da direita do `X-Forwarded-For`: o começo do cabeçalho quem chama inventa à vontade.

## Pentest de 02/12/2026 (caixa-preta, sem login): o que mudou

| Achado | O que foi feito |
|---|---|
| **A2** sessão no localStorage | O token de renovação do site foi para um cookie `HttpOnly; Secure; SameSite=Strict`, só em `/api/v1/auth` (`__Secure-kivo_refresh`). A API só lê o cookie com o cabeçalho `X-Kivo-Client: web` (outro site não consegue mandá-lo, por causa do CORS) e o apaga quando a sessão acaba. O token de acesso (15 min) continua só na memória. Rotação com detecção de reuso já existia. O que sobra no localStorage (`kivo.session`, `kivo.profile`, `kivo.progress`) é nome, preferências e progresso, sem token. |
| **A1** deep links sem verificação | O build do site gera `/.well-known/assetlinks.json` e `/.well-known/apple-app-site-association` (`apps/mobile/scripts/site-files.mjs`), e o app declara `autoVerify` (Android) e `associatedDomains` (iOS) para `www.kivolab.app.br`. **Falta você:** pôr `KIVO_ANDROID_SHA256` na Vercel (ver [deploy](deploy.md)) e gerar um app novo. O esquema `kivolab://` não leva token nem retorno de login: o Google entra pelo SDK nativo (no celular) e pelo GSI (no site), sem redirecionamento. |
| **M1** CSP aberta | `connect-src` só para o próprio site, o Google (GSI) e o Turnstile; `media-src` sem `https:`. Novos: `Cross-Origin-Opener-Policy: same-origin-allow-popups` (o popup do Google continua funcionando) e `Cross-Origin-Resource-Policy: same-origin`, no site e na API. Trusted Types ficou de fora: o React Native Web e o GSI não são compatíveis hoje. |
| **M2** `Access-Control-Allow-Origin: *` | O `*` vinha da Vercel nos arquivos do site; agora é `https://www.kivolab.app.br`. A API sempre respondeu só às origens de `KIVO_CORS_ORIGINS` (nunca `*` em servidor). |
| **M3** voz sem limite | Já havia: teto de 300 caracteres conferido antes de gerar, cache permanente (`immutable`), e gerar áudio novo limitado por IP e no total. Na Vercel a voz nem gera (`KIVO_TTS_GENERATE=false`). Novo: teto de 240 pedidos/min por IP em `/speech` (`KIVO_SPEECH_REQUESTS_PER_MINUTE_PER_IP`). |
| **M4** robots/sitemap | `/robots.txt` (fecha `/api/` e `/painel`) e `/sitemap.xml` com as páginas abertas, gerados no build. |
| **M5** erros verbosos | Validação (422) responde só o campo e "Valor inválido." — sem o valor enviado (podia ecoar uma senha), o tipo interno ou o contexto. 404/405 do framework viram `{"detail": {"code", "message"}}` em português. |
| **M6** security.txt e health | `/.well-known/security.txt` (vence 1 ano depois de cada deploy) e `GET /api/v1/health` (só `{"status":"ok"}`; `/health` também deixou de mostrar a versão). |
| **B1** cabeçalhos | `X-Permitted-Cross-Domain-Policies: none`, `X-DNS-Prefetch-Control: off`, HSTS de 2 anos e `Permissions-Policy` mais fechada. |
| **B6** ID numérico | O ID público já era aleatório (não sequencial) e só contas com CPF buscam. Novo: 300 buscas/perfis por hora por conta (`KIVO_FRIEND_LOOKUPS_PER_HOUR`). |

**Fica com você (fora do código):**

- **B3**: o e-mail de contato da tela de consentimento do Google é configurado no Google Cloud (APIs e serviços → Tela de consentimento OAuth). Troque `appkivolab@gmail.com` por um do domínio, e use o mesmo em `KIVO_SECURITY_EMAIL`.
- **B4**: no registro.br, ligue o **DNSSEC** (Domínio → DNS → DNSSEC; com o DNS do registro.br é automático) e crie um registro **CAA** só para quem emite o certificado da Vercel, `0 issue "letsencrypt.org"`, mais `0 iodef "mailto:seu-email"` (confira na documentação da Vercel, em "Domains → CAA", se a lista mudou antes de salvar: um CAA errado impede renovar o certificado).
- **B5**: na Vercel (Settings → Domains), deixe `kivolab.app.br` com **Redirect to www.kivolab.app.br (308)**. O HSTS preload (hstspreload.org) só depois de ter certeza de que todo subdomínio usa HTTPS: sair da lista demora meses.
- **B2** (versão e rotas no bundle): é como todo app de página única funciona; não há segredo no bundle e os mapas de código não são publicados.

### Contas de teste para o pentest autenticado

Criadas direto no banco, com senhas aleatórias, por quem tem acesso ao servidor:

**Sem terminal no servidor** (Render gratuito, Vercel): pelo GitHub.

1. Em **Settings → Secrets and variables → Actions → New repository secret**, crie
   `KIVO_PENTEST_PASSWORD` com uma senha forte (12+ caracteres). Todas as contas de teste usam
   essa senha. Ela nunca aparece nos registros (o repositório é público). `KIVO_DATABASE_URL`
   precisa ser o banco que o site usa.
2. **Actions → Contas de teste (pentest) → Run workflow → criar**. O registro da ação mostra os
   e-mails, perfis e IDs públicos.
3. Ao terminar: a mesma ação com **apagar**.

**Com terminal** (Render pago, ou no computador com `KIVO_DATABASE_URL`):

```bash
python -m kivo_api.manage pentest-accounts            # cria e mostra e-mails e senhas
python -m kivo_api.manage pentest-accounts --remove   # apaga todas ao terminar
```

São 2 adultos com "CPF de teste" (amigos e testes de uma conta contra a outra), 1 adolescente
sem CPF, 1 criança e 1 conta do painel com perfil `moderator` (só lê conteúdo — o teste é
tentar subir de nível). O "CPF de teste" é a impressão de um texto aleatório: não bloqueia o
CPF de ninguém. Para testar a tela de CPF, use CPFs gerados e apague as contas no fim (o
CPF volta a ficar livre). Não dê `admin` a uma ferramenta de fora em produção: ela veria
dados de pessoas reais (`--painel-role admin` existe, mas só para um banco de testes).

### Verificação dinâmica dos itens autenticados (03/12/2026)

Antes de passar as contas para o agente, rodamos a bateria autenticada contra uma instância
**local** da API (SQLite, as 5 contas de teste; nada tocou a produção). Cada classe foi
conferida com chamadas reais, não só por leitura do código:

| Classe | Como foi testado | Resultado |
|---|---|---|
| **IDOR** `GET /users/{id}` | conta A lê o perfil de B; enumeração de `/users/1,2,3,1000` | só campos públicos (nome, @, foto, relação, contagens); sem e-mail/idade/CPF. IDs aleatórios de 9 dígitos → enumeração dá `404` |
| **Mass assignment** `PUT /me/profile` | corpo com `role:admin`, `is_admin`, `plan`, `xp`, `level`, `email`, `public_id` | `200`, mas o `GET /me` depois mostra tudo intacto (`role: student`). Campos de escalada são ignorados (não existem no schema) — o `200` não é elevação |
| **CORS** | `Origin: https://evil.example` vs. origem permitida, no preflight e num GET real | origem forjada não recebe `Access-Control-Allow-Origin`; só a origem da lista é ecoada |
| **Upload de avatar** | SVG com `<script>`, polyglot PNG+PHP, PNG legítimo | SVG recusado (`422`); polyglot re-codificado para JPEG limpo (magic `FF D8 FF`, sem o `<?php`); PNG legítimo aceito |
| **Refresh (rotação/reuso)** | troca normal; reuso do token antigo dentro e fora da tolerância | rotaciona; reuso dentro de `refresh_reuse_seconds` (30 s) é aceito de propósito (abas/retries); fora da janela → `401` e a sessão inteira é revogada |
| **Throttling de login** | senhas erradas em sequência | a partir do limite → `429` com `Retry-After`; enquanto dura, até a senha certa é barrada (antes disso ainda há o captcha) |

Conclusão: as classes que um pentest autenticado por fora tenta confirmar (IDOR, mass
assignment, CORS, upload, refresh, throttling) estão fechadas. O único risco alto ainda aberto
é o **A1** (deep link), que depende de `KIVO_ANDROID_SHA256` na Vercel e de um APK assinado com
chave própria.
