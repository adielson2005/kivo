# Segurança: captcha, proteção contra DoS/DDoS e uma conta por pessoa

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
