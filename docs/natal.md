# Especial de Natal — como liga e desliga sozinho

A decoração de Natal e os jogos especiais ficam no ar por **tempo limitado** e somem sozinhos, sem precisar republicar o site nem mexer no servidor.

## A janela (fonte única)

Tudo pergunta a `isHolidaySeason()` em [`apps/mobile/src/lib/season.ts`](../apps/mobile/src/lib/season.ts).

- **Ligado:** de **01/12/2026** até o **fim de 01/01/2027** (o dia 1º de janeiro inteiro ainda é festivo).
- **Desligado:** a partir de **02/01/2027**, automaticamente, no fuso do próprio aparelho.

Para mudar as datas, edite `HOLIDAY_START` / `HOLIDAY_END` nesse arquivo (um só lugar).

## O que a temporada controla (some tudo junto depois de 01/01)

- **Jogos de Natal** (14 jogos + aventuras): aparecem no Início, na tela **Jogos** (seção “Especial de Natal”, aventuras e o filtro **Natal**) e na aba **Aprender**. Fora da janela, somem da lista e da contagem, e um link antigo para um jogo de Natal **não abre** (trava por `Stack.Protected` em `app/_layout.tsx`).
- **Neve** na abertura (splash) e no card “Continuar” do Início.
- **Pisca-pisca no topo** de todas as abas, com um **pingente diferente por aba** pendurado no fio (`components/natal/HolidayGarland.tsx`, prop `charm`): Início = sino, Aprender = azevinho, Explorar = bola, Biblioteca = bastão, Perfil = estrela. Puramente decorativo; some junto com a temporada.
- **Gorro do mascote** em todo o app (o `Mascot` usa gorro por padrão na temporada) e no avatar do Início.
- **Gorro no logo** dentro do app: bloco do app e logo horizontal (login, onboarding, barra de abas) — ver `SantaHatPaths` em `components/brand/Logo.tsx`.
- **Ícone do site** (favicon da aba do navegador): trocado em runtime por uma versão com gorro (`lib/holidayFavicon.web.ts`). Como é em runtime, **volta ao normal sozinho** em 02/01, sem republicar.

## Ícone nativo do celular (atenção: não volta sozinho)

O ícone instalado na tela do celular é “assado” no build do app. Ele foi gerado **com gorro** por:

```bash
BRAND_HOLIDAY=1 pnpm brand:build
```

Isso atualiza `apps/mobile/assets/images/icon.png` e `android-icon-foreground.png` (e o `brand/logo/kivo-lab-app-icon.svg`). O gorro só entra num app publicado depois de um novo build/submissão (EAS).

**Para voltar ao normal em janeiro**, rode sem a variável e faça um novo build:

```bash
pnpm brand:build        # regenera os ícones SEM gorro
```

Depois, `git commit` dos PNGs e um novo build do app. (O ícone nativo não tem como se desligar sozinho por data.)

## Testes

- A lógica da janela está em `src/lib/__tests__/season.test.ts`.
- Nos testes, a temporada fica **ligada por padrão** (`globalThis.__KIVO_HOLIDAY__ = true` em `jest.setup.js`), para não depender da data em que o CI roda. Um teste pode desligar com `__setHolidaySeason(false)` (e restaurar com `true`).
