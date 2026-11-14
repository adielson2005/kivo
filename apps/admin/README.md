# Painel administrativo do Kivo Lab

Next.js 16 (App Router), TypeScript strict, Tailwind 4 com os tokens da marca, React Hook Form + Zod, Vitest e Playwright.

O painel **só conversa com a API** (`services/api`): não tem banco próprio e não repete regra de negócio. Quem decide o que cada pessoa pode fazer, se um texto pode ser publicado e o que entra na auditoria é sempre a API — o painel só esconde o botão que não serviria para nada.

> Decisões e limites: [ADR 0012](../../docs/adr/0012-painel-e-catalogo-com-revisao.md).

## O que dá para fazer

- **Conteúdo com revisão:** aulas, provas, fases dos jogos, termos do dicionário, profissões e desafios rápidos. O caminho é sempre *rascunho → em revisão → publicado*. Quem aprova é **outra pessoa** (nem um administrador aprova o que ele mesmo editou) e a aprovação vale para a versão que ela leu: se o texto mudar no meio, a API recusa.
- **A versão publicada continua no ar** enquanto um rascunho novo é escrito e revisado.
- **Devolver para ajustes** pede um comentário. **Arquivar** tira do catálogo publicado; para voltar, passa pela revisão de novo.
- **Perfis:** um administrador muda o perfil das contas (menos o próprio).
- **Auditoria:** toda alteração administrativa fica registrada — quem, o quê, em quê e quando.

| Perfil | No painel |
|---|---|
| Aluno, Responsável | Não entram |
| Professor, Editor | Criam e editam rascunhos; enviam para revisão |
| Revisor técnico | Aprova e publica, ou devolve com um comentário |
| Moderador | Lê o conteúdo |
| Suporte | Lê o conteúdo e consulta usuários |
| Administrador | Tudo, inclusive perfis, arquivo e auditoria |

> **Publicado aqui, aparece no app** (com a API configurada) na próxima vez que ele for aberto: item editado substitui o que veio com o app, item novo entra, item arquivado some. Aulas novas aparecem numa lista própria em Aprender — a trilha ainda é dado do app ([ADR 0013](../../docs/adr/0013-app-le-o-catalogo-do-servidor.md)).
>
> O nome de cada item vem dos dados (`title`; `name` em termos e profissões; `question` nos desafios). A API confere se o app consegue mostrar o item, com as mesmas regras do app, e aponta o campo que faltar.

## Rodando

1. **A API no ar**, com o catálogo importado (em `services/api`, com o ambiente Python ativado — passo a passo no [README da API](../../services/api/README.md)):

```bash
alembic upgrade head && python -m kivo_api.seed
```

```bash
uvicorn kivo_api.main:create_app --factory --reload
```

2. **O primeiro administrador.** Crie a conta pelo app (ou em http://127.0.0.1:8000/docs, em `POST /api/v1/auth/signup`, com `accept_terms: true` e a `terms_version` de `GET /api/v1/meta`) e dê o perfil pela linha de comando. Daí em diante os perfis se mudam pelo painel.

```bash
python -m kivo_api.manage set-role voce@exemplo.com admin
```

3. **O painel** (na raiz do repositório):

```bash
pnpm install
```

```bash
pnpm admin
```

Abre em http://localhost:3000. O endereço da API vem de `KIVO_API_URL` (padrão `http://127.0.0.1:8000`); para mudar, copie `.env.example` para `.env.local`.

## Qualidade

```bash
pnpm --filter @kivo/admin typecheck
```

```bash
pnpm --filter @kivo/admin lint
```

```bash
pnpm --filter @kivo/admin test
```

```bash
pnpm --filter @kivo/admin build
```

### Ponta a ponta (Playwright)

Roda o painel de verdade (`next start`, depois do build) contra a API de verdade. Use um banco **descartável**: os testes criam conteúdo e contas.

Com a API no ar, crie as duas contas de teste (na raiz do repositório) e dê os perfis (em `services/api`):

```bash
node apps/admin/e2e/contas.mjs
```

```bash
python -m kivo_api.manage set-role editor@kivo.test editor
```

```bash
python -m kivo_api.manage set-role revisor@kivo.test reviewer
```

Depois:

```bash
pnpm --filter @kivo/admin build
```

```bash
pnpm --filter @kivo/admin e2e
```

Na primeira vez o Playwright pede o navegador dele (`pnpm --filter @kivo/admin exec playwright install chromium`). Para usar o Chrome ou o Edge já instalado, defina `E2E_BROWSER_CHANNEL=chrome` (ou `msedge`). O job **Painel** do CI (`.github/workflows/ci.yml`) faz tudo isso do zero.

## Quando o conteúdo do app muda

O catálogo do servidor nasce do conteúdo do app: `services/api/src/kivo_api/catalog.json` é gerado de `apps/mobile/src/content` e importado por `python -m kivo_api.seed`. Um teste do app falha se os dois ficarem diferentes. Depois de mudar o conteúdo do app, gere o arquivo de novo:

```bash
UPDATE_CATALOG=1 pnpm --filter @kivo/mobile exec jest catalog
```

No PowerShell: `$env:UPDATE_CATALOG=1; pnpm --filter @kivo/mobile exec jest catalog; Remove-Item Env:UPDATE_CATALOG`.

A importação só **acrescenta** o que ainda não existe no servidor. O que já foi editado no painel fica como está.

## Estrutura

```
src/proxy.ts            antes de cada página: sem sessão → entrada; token vencido → renova
src/app/entrar          tela de entrada (só perfis do painel entram)
src/app/(painel)        início, conteúdo, revisão, usuários e perfis, auditoria
src/components          peças de interface (ui.tsx) e formulários de conteúdo
src/lib/api-core.ts     chamadas à API (só no servidor do painel)
src/lib/session.ts      sessão em cookies HttpOnly e permissões
src/lib/schemas.ts      validação dos formulários (Zod)
e2e/                    Playwright
```

## Sessão e segurança

- O navegador **nunca vê os tokens** nem fala direto com a API: eles ficam em cookies `HttpOnly`, `SameSite=Lax`, e as chamadas saem do servidor do painel.
- O token de acesso dura 15 min; o `proxy.ts` renova sozinho com o de renovação. Se a API recusar, a pessoa volta para a tela de entrada.
- Esconder um botão não é segurança: cada rota da API confere a permissão do perfil no banco, a cada pedido.
- O que chega do navegador nas ações (id do item, versão, passo do fluxo) é conferido no servidor do painel antes de virar uma chamada à API.

## Produção (quando houver deploy)

- Sirva o painel **por HTTPS**: em produção os cookies de sessão são `Secure`, e sem HTTPS o navegador não os guarda (ninguém consegue entrar).
- `KIVO_API_URL` apontando para a API pela rede interna. A API não precisa liberar o painel no CORS (as chamadas não saem do navegador).
- Na API: `alembic upgrade head && python -m kivo_api.seed` a cada versão. **Sem catálogo publicado, nenhuma ação dá XP** — a API avisa isso ao subir.

## Ainda não tem

- Trilhas no catálogo: aula nova não entra no roadmap do app (aparece em "Mais para aprender").
- Editor visual: os dados de cada item são editados em JSON, no mesmo formato do app.
- Comparação lado a lado entre o rascunho e a versão publicada (hoje as duas aparecem na página do item).
- Moderação de comunidade e atendimento: os perfis Moderador e Suporte já existem, mas só leem.
