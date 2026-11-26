# Design system Kivo Lab

Fonte: `apps/mobile/src/theme/tokens.ts`. Telas nunca usam valores soltos.

## Princípios

1. **Cara de produto, não de página de marketing.** Cada seção tem um título só, em texto comum (nada de rótulos numerados, em fonte de código ou em caixa-alta). Dentro do app não há faixas de propaganda: as telas mostram o que a pessoa faz ali. Listas com divisórias finas em vez de um card por item.
2. **O laranja tem função:** ação principal, "você está aqui" (aba ativa — pílula clara atrás do ícone —, nó atual, passo atual) e XP. Não é decoração; sem degradês, brilhos ou fundos animados.
3. **Uma ação principal por tela**, no rodapé, ao alcance do polegar.
4. **Estado nunca só por cor:** acerto e erro sempre têm ícone (✓/✗) e texto.
5. **Cantos firmes.** Cápsula só em indicadores pequenos (sequência de estudo).

## Cores

| Token | Claro | Escuro | Uso |
|---|---|---|---|
| `bg` | `#F7F4EC` marfim | `#000000` preto | fundo das telas |
| `surface` | `#FFFFFF` | `#121212` | listas, opções, cartões |
| `surfaceMuted` / `border` | `#EFEADF` / `#E3DDD0` | `#262626` / `#262626` | campos, abas, divisórias |
| `hero` | `#0B1533` marinho | `#1A1A1A` | bloco "continuar", toasts |
| `text` | `#1A1F2C` grafite | `#F5F5F5` | texto |
| `textMuted` | `#5A6273` | `#A8A8A8` | apoio (≥ 4,5:1) |
| `primary` | `#2457E6` | `#0095F6` | links e seleção |
| `accent` | `#FF7A2F` | `#FF7A2F` | ação principal e ponto laranja da marca |
| `onAccent` | `#0B1533` | `#000000` | texto sobre laranja |
| `success` / `successFill` | `#0B7A6C` / `#19B39E` | `#58C322` / `#58C322` | progresso e acerto |
| `danger` | `#C9353B` | `#ED4956` | erro (sempre com ícone) |

**Modo escuro no estilo do Instagram:** preto puro, cinzas neutros (sem tom azulado), texto `#F5F5F5`/`#A8A8A8`, divisórias `#262626` e o azul `#0095F6` nos links. O laranja da marca fica só no botão principal; destaques suaves (aba ativa, seleção) em cinza. Splash, ícone e o logo continuam no marinho da marca.

**Interface sóbria, sem cara de "interface de IA":** um tom neutro só para toda a interface (`uiTone`, que `tone()` devolve para qualquer categoria): marinho, marfim e grafite, com o laranja só em ações e destaques. Cartões brancos com borda fina, sem fundos pastel; ícones monocromáticos (quadradinho de ícone só quando ajuda a ler a lista, sempre neutro — colorido só com significado: erro/apagar, aprovado); etiquetas neutras. Nada de grade de cartões coloridos ("bento"), degradês, brilhos, padrões de pontos ou o ícone de "brilhinhos" para IA.

As cores de categoria (lógica, desenvolvimento, segurança, IA, dados, infra, design, carreira) continuam em `categoryColors`, só para as ilustrações (`GameArt`, cenas das aulas), que são conteúdo.

## Tipografia

Manrope (cada peso é uma família) + JetBrains Mono.

| Variante | Tamanho/linha | Uso |
|---|---|---|
| `display` | 30/36 ExtraBold | marcos (resultado, nome da profissão) |
| `title` | 24/30 Bold | título de tela |
| `heading` | 19/25 Bold | título de seção |
| `subheading` | 17/23 Bold | item de lista, opção |
| `question` | 21/29 Bold | enunciado de questão |
| `body` | 16/24 Medium | texto |
| `callout` | 15/22 Medium | texto de apoio |
| `caption` / `small` | 13/18, 12/16 SemiBold | metadados |
| `eyebrow` | 13/18 SemiBold | rótulo curto acima de um título ou valor ("Nível", "Microaula · 4 min") |
| `code` | 14/22 Mono | código |
| `stat` | 22/26 ExtraBold | XP, nível |

Títulos crescem até 1,35× com a fonte do sistema; texto corrido até 1,8×.

**Código nunca usa ligaduras** (`fontVariant: no-contextual`): quem aprende precisa ver `>=` e não `≥`. Nos textos de conteúdo, `` `crases` `` viram código inline em mono. Em telas com menos de 360 pt, títulos de destaque e código ficam um pouco menores (`hooks/useLayout.ts`).

## Espaço, raio e toque

- Espaço base 4: `4 · 8 · 12 · 16 · 20 · 24 · 32 · 40 · 56`. Margem lateral 20.
- Raios: 6 · 10 · 12 (botões, campos) · 16 (blocos) · 20 (destaques, diálogos).
- Toque mínimo 48; botões e campos 52 de altura.

## Elevação (`elevation` em `theme/tokens.ts`, `useTheme().e`)

- Sombras curtas e frias, em duas camadas (contato + ambiente) — profundidade sem brilho.
- `card`: cartões e grupos de lista · `control`: campos, botões claros, aba ativa · `raised`: painéis que flutuam (cartão de login, folhas) · `accent`: o botão laranja.
- No escuro não há sombra (só em `raised`): a profundidade vem das superfícies e das bordas.
- Bordas de 1 px (nunca 1,5): a sombra faz o resto.

## Telas e navegador (`hooks/useLayout.ts`)

| Faixa | Largura | Layout |
|---|---|---|
| Compacto | < 360 | uma coluna; títulos e código menores |
| Celular | 360–699 | uma coluna; barra de abas inferior; painéis sobem de baixo |
| Tablet | 700–1023 | coluna central de 560; planos em 2 colunas |
| Desktop | ≥ 1024 | menu lateral (248) com nível e plano; telas principais até 1080 com duas colunas (`Columns`); diálogos centralizados; filtros sem rolagem horizontal |

- `Screen width="wide"` nas telas principais (Início, Aprender, Explorar, Perfil, Planos); aulas, jogos e formulários continuam numa coluna de leitura de 560.
- No celular, `Columns` empilha na mesma ordem (principal primeiro): a prioridade do conteúdo não muda com a tela.
- **Mouse:** botões, linhas de lista, chips, opções, abas e cartões de jogo têm estado de *hover* (`lib/interaction.ts`); links ganham sublinhado. `Esc` fecha diálogos e o foco volta ao botão de origem.

## Componentes (`src/components/ui`)

`Text` · `Button` (primary, secondary, outline, quiet) · `IconButton` · `Screen` (área segura + rodapé fixo; `width` narrow/wide) · `Columns` (duas colunas no desktop) · `TopBar` · `Section`/`Tag`/`Surface` · `ListGroup`/`ListRow`/`SwitchRow`/`IconTile` · `Chip`/`OptionCard`/`Segmented` · `ProgressBar`/`ProgressRing`/`StepDots` · `Sheet` (painel inferior no celular, diálogo no desktop) · `TextField`/`SearchField` · `ToastHost`.

Aprendizagem (`src/components/learning`): `CodeBlock` (realce e linhas tocáveis), `OrderBoard` (montar sequências por toque), `FeedbackPanel` (com Ouvir), `ResultView`, `RichText` (termos tocáveis, `código` e **destaque**), `ListenButton`, `ReadingSheet`, `GameTopBar`/`GameIntro`, `QuickChallengeCard`, `GameTile` (cartão ou linha), `LevelPicker`.

Arte (`src/components/art`): `GameArt` (10 jogos), `Scene` (onboarding e aulas), `Badge` (medalhas geométricas), `DotBuddy` (personagem infantil).

## Mascote oficial

Fonte única: `src/components/mascot/mascotSvg.ts` (SVG em código; o app e `brand/build.mjs` usam o mesmo arquivo).

- **Componentes:** `Mascot` (corpo inteiro e animado: `wave`, `thumbsUp`, `celebrate`, `think`, `point`, `laptop`, `cover` — palmas sobre os olhos, com `peek` para espiar), `MascotHead` (avatar: `happy`, `joy`, `curious`, `think`, `wink`, `focus`), `MascotTip` (cabeça + balão), `MascotSay` (corpo + balão) e `SpeechBubble` (só o balão, quando o mascote já está acima).
- **Animação** (`useMascotMotion.ts`): o desenho é montado em camadas (sombra, braços, corpo, cabeça, olhos, acessórios, efeitos) que reproduzem exatamente o SVG. Sempre: respira, balança a cabeça e pisca a cada ~3 s. Gesto da pose, com pausas: `wave` acena, `thumbsUp` faz joinha, `celebrate` pula com faíscas, `point` aponta, `laptop` digita, `think` bate o dedo no queixo com o "?" flutuando. Toque: pulinho e sorriso. Com "reduzir movimento" fica parado.
- **Onde aparece:** boas-vindas do onboarding, plano recomendado, aviso para crianças, bloco "continuar" da Início, **todas as etapas das aulas** (abertura de corpo inteiro, fala com a ideia principal, "explicar de outro jeito", dica, fechamento comemorando), feedback de aulas, provas e jogos, tela de resultado, instruções dos jogos, desafio rápido, Aprender, Explorar (apontando), página da profissão, roadmap (sentado na etapa atual), dicionário (explica o termo no modo simples), introdução das missões, avisos de missão e nível, planos, estados vazios, página não encontrada, menu lateral, avatar infantil e área dos responsáveis.
- **Componentes de fala:** `MascotTip` (cabeça + balão, para dicas) e `MascotSay` (corpo inteiro + balão, para abrir e fechar aulas e cabeçalhos).
- **Regras:** orienta, reage ou comemora — nunca é só enfeite. Fica nas aulas, jogos, entrada, conquistas e telas vazias; telas informativas (Missões, Planos) usam texto simples, sem balão. Cabeça a partir de 28 pt, corpo a partir de 96 pt. Só as cores da marca. No feedback, a expressão vem sempre com selo de ícone e texto (estado nunca só pela cor ou pela cara).

## Tela de entrada (`app/login.tsx`)

- Topo (`components/auth/LoginStage.tsx`): só o mascote e o balão, sobre o fundo da tela — sem brilhos, grades ou elementos flutuando.
- O mascote reage ao formulário (`domain/loginMascot.ts`) e fala num balão marfim. Na senha, tampa os olhos; com a senha visível, espia e alerta.
- Campos (`AuthField`): rótulo sempre visível, ícone, foco com borda azul, erro com ícone + texto. Medidor de força da senha (`PasswordMeter`) no cadastro.
- Ordem: título, abas Entrar/Criar conta, **Continuar com o Google**, "ou com e-mail", campos, botão principal e, por último, "Explorar sem conta" (botão discreto).
- Botão do Google (`GoogleButtonFace`): mesma altura, raio e borda dos outros botões, "G" oficial e texto padrão; no escuro, o grafite do Google. Na web, o botão oficial do Google fica invisível por cima e recebe o clique.
- Celular: mascote no topo, encolhe ao digitar; formulário rola por baixo. Tablet: cartão central. Computador: tela dividida — painel marinho da marca (logo, mascote reagindo, frase) à esquerda e o formulário à direita.

## Leitura e apoio ao aprendizado

- **Ouvir** (`ListenButton`): em toda etapa de aula, prova, feedback, dicionário, jogos, no diagnóstico e nos Termos e na Política de Privacidade. Lê o texto sem marcação.
- **A voz do app é a de um menino adolescente** (`lib/serverVoice.ts`): com a API, todo "Ouvir" vem do servidor (voz neural Kokoro `kivo`, feita da `pm_alex` com timbre mais jovem), igual no computador, no Android e no iPhone — em português e também nas traduções do dicionário (inglês, espanhol, francês e mandarim): o idioma muda a pronúncia, a voz é a mesma. O primeiro trecho é curto, para começar logo; o próximo é preparado enquanto um toca. Sem API, sem internet ou com o servidor fora, usa a voz do aparelho (abaixo) para o que faltar, para nunca ficar mudo.
- **Vozes do aparelho** (`lib/voices.ts`, `lib/speech.ts`), só quando a voz do servidor não está disponível: uma voz fixa por idioma (português, inglês, espanhol, francês e mandarim), escolhida entre as do aparelho por regras: a voz natural/melhorada da variante certa (pt-BR, não pt-PT; mandarim continental), de preferência da lista de cada idioma, sem vozes de efeito e, no Android, a que funciona sem internet. Ritmo próprio de cada idioma (estrangeiros um pouco mais lentos) vezes a velocidade escolhida em Perfil → Leitura (Devagar, Normal, Rápida). O texto é limpo antes de falar (emojis, símbolos, abreviações) e vai em trechos curtos. Um trecho por vez; a leitura para ao sair da tela ou quando o app vai para o fundo. No iOS, abaixa a música de outro app em vez de cortá-la. No dicionário, cada tradução tem o seu botão, com a pronúncia do idioma.
- **Ajustes de leitura** (`ReadingSheet`, `hooks/useReading.ts`): texto 1×, 1,15× ou 1,3× e leitura facilitada (entrelinha +20%, letras mais espaçadas). Vale para aulas, provas e jogos; fica no Aa e no Perfil.
- **Destaque**: `**palavra-chave**` no conteúdo vira negrito — use só para a ideia principal.
- Regras da aula e das provas: ver ADR 0008.

## Movimento

140/220/360 ms. Animações curtas e com função (feedback, progresso, transição de etapa). Tudo respeita "reduzir movimento" do sistema e o ajuste do app (Perfil → Reduzir movimento).
