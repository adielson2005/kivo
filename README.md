# Kivo Lab

**Tecnologia se aprende fazendo.**

Aplicativo de educação tecnológica, interativo e gamificado, para Android e iOS — do absoluto zero ao nível profissional.

> Status: **protótipo mobile funcional** — identidade visual, design system, onboarding, navegação, roadmap interativo, aulas, mini-jogos, provas, dicionário, biblioteca, missões e conquistas — **API** (contas, sessões, progresso e XP calculado no servidor, catálogo de conteúdo), já ligada ao app quando configurada, e **começo do painel administrativo** (conteúdo com revisão antes de publicar, perfis e auditoria). Veja [`docs/status.md`](docs/status.md).

## Estrutura do repositório

```
apps/mobile        App React Native + Expo (SDK 58, Expo Router, TypeScript strict)
apps/admin         Painel administrativo (Next.js 16): conteúdo com revisão, perfis e auditoria
services/api       API (Python, FastAPI, PostgreSQL, Alembic): contas, sessões, progresso, XP e catálogo
brand/             Gerador da marca (SVG/PNG) e logotipos em todas as versões
docs/              Arquitetura, design system, ADRs e status
.github/workflows  CI (lint, tipos e testes)
```

Pastas previstas e ainda não criadas (só quando houver código real): `services/runner` (execução isolada), `packages/*`, `infra/`. Ver [`docs/architecture.md`](docs/architecture.md).

## Requisitos

- Node.js 22+
- pnpm 10 (`corepack enable` ou `npx pnpm@10.34.9`)
- Python 3.12+ (só para a API)
- Para Android/iOS nativo: Android Studio (emulador) ou Xcode; ou o app **Expo Go**/development build no celular.

## Rodando

```bash
pnpm install
```

```bash
pnpm mobile:web
```

```bash
pnpm mobile
```

`pnpm mobile:web` abre no navegador: em telas largas (≥ 1024 px) o app usa menu lateral, colunas e diálogos centralizados; em janelas estreitas ou no modo de dispositivo móvel, o layout de celular. `pnpm mobile` abre o Expo CLI para escolher Android, iOS ou web.

## API (backend)

Em `services/api`, com SQLite local por padrão (não precisa instalar banco). Passo a passo, rotas e variáveis: [`services/api/README.md`](services/api/README.md).

```bash
cd services/api && python -m venv .venv
```

Com o ambiente ativado:

```bash
pip install -e ".[dev]" && alembic upgrade head && python -m kivo_api.seed
```

```bash
uvicorn kivo_api.main:create_app --factory --reload
```

A documentação interativa fica em http://127.0.0.1:8000/docs. O `python -m kivo_api.seed` importa o conteúdo do app para o catálogo do servidor — sem ele, nenhuma ação dá XP.

### App usando a API

Sem configuração, o app funciona só no aparelho (conta local, como no APK de prévia). Para usar contas reais e sincronizar o progresso, copie [`apps/mobile/.env.example`](apps/mobile/.env.example) para `apps/mobile/.env.local` (o endereço já aponta para a API local) e reinicie o `pnpm mobile:web`. No emulador Android, use `http://10.0.2.2:8000`; num celular, o IP do computador. Como funciona: [ADR 0011](docs/adr/0011-app-ligado-a-api.md).

## Painel administrativo

Com a API no ar, dê o perfil de administrador a uma conta (em `services/api`) e abra o painel:

```bash
python -m kivo_api.manage set-role voce@exemplo.com admin
```

```bash
pnpm admin
```

Abre em http://localhost:3000. Lá a equipe edita o conteúdo, que só é publicado depois de revisado por **outra pessoa**; um administrador cuida dos perfis e vê a auditoria. Com a API configurada, o que é publicado chega ao app na próxima vez que ele for aberto (e continua lá sem internet). Detalhes: [`apps/admin/README.md`](apps/admin/README.md), [ADR 0012](docs/adr/0012-painel-e-catalogo-com-revisao.md) e [ADR 0013](docs/adr/0013-app-le-o-catalogo-do-servidor.md).

## Colocar no ar (deploy)

API em Docker, app na web como site estático e painel em Next.js — dá para subir tudo de uma vez no Render com o [`render.yaml`](render.yaml), ou usar Vercel, Netlify, Railway e outros. Passo a passo, variáveis e o primeiro administrador: [`docs/deploy.md`](docs/deploy.md).

```bash
pnpm build:web
```

gera o app para a web em `apps/mobile/dist` (com `EXPO_PUBLIC_API_URL` apontando para a API).

## APK para Android

O APK de prévia é gerado no GitHub Actions (não precisa de Android Studio):

1. GitHub → **Actions** → **Android APK** → **Run workflow**.
2. Em ~20–30 min o arquivo aparece em **Releases** (`kivo-lab-<versão>.apk`) e como artefato da execução.
3. No celular: baixe, abra e permita "instalar apps desconhecidos".

Também dá para criar uma tag `v*` (ex.: `git tag v0.2.0 && git push --tags`). É uma prévia assinada com chave de teste, para arm64 (celulares atuais). Para a Google Play, use o perfil `production` do `eas.json` (`npx eas-cli@latest build -p android --profile production`), que gera AAB com a chave da conta Expo.

## Qualidade

```bash
pnpm typecheck
```

```bash
pnpm lint
```

```bash
pnpm test
```

API (dentro de `services/api`):

```bash
ruff check . && ruff format --check . && mypy src && pytest
```

## Marca

Os logotipos e ícones do app são gerados a partir de uma única geometria:

```bash
pnpm brand:build
```

Saídas em `brand/logo/`, `brand/mascot/`, `brand/social/` (fotos de perfil 1080×1080 para Instagram e outras redes) e `apps/mobile/assets/images/`. Folhas: `brand/kivo-lab-brand-sheet.png` (marca) e `brand/kivo-lab-mascote.png` (mascote oficial).

> **Nome:** o produto se chama **Kivo Lab** (o símbolo "K" é o mesmo da primeira versão). Uma busca preliminar encontrou outros usos de "Kivo" em software — ver [`docs/adr/0005-nome-kivo-lab.md`](docs/adr/0005-nome-kivo-lab.md). Antes do lançamento é preciso fazer a busca no INPI (classes 9, 41 e 42) com um advogado ou agente de propriedade industrial. Isso **não** foi feito.
