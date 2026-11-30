# Segurança: captcha e proteção contra DoS/DDoS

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

## O que já existia (e continua)

- Senhas em Argon2id, com o mesmo tempo de resposta para e-mail que existe e que não existe.
- Três travas de senha errada (e-mail + IP, só e-mail, só IP), limite de cadastros por IP, de voz, de compras e de códigos.
- Tokens de acesso curtos (15 min) e renovação com rotação: reusar um token já usado derruba a sessão.
- Cabeçalhos de segurança (HSTS, CSP no site, `X-Frame-Options`, `nosniff`), `TrustedHost` opcional e `/docs` fechado em produção.
- O IP de quem chama é lido da direita do `X-Forwarded-For`: o começo do cabeçalho quem chama inventa à vontade.
