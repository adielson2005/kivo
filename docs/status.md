# Status — primeira entrega (2026-11-08)

## Entrega obrigatória (seção 31 da especificação)

| # | Item | Situação | Onde |
|---|---|---|---|
| 1 | Splash Kivo Lab | ✅ animado; splash nativo contínuo | `components/brand/BrandSplash.tsx` |
| 2 | Onboarding | ✅ apresentação, idioma, faixa etária, 5 perguntas curtas, diagnóstico opcional, plano | `app/onboarding/*` |
| 3 | Faixa etária | ✅ ajusta linguagem e segurança (crianças: sem ranking, Pontinho, área dos responsáveis) | `app/onboarding/age.tsx` |
| 4 | Tela inicial | ✅ saudação, sequência, nível, continuar, missão do dia, desafio rápido, jogos, próxima conquista | `app/(tabs)/index.tsx` |
| 5 | Explorar profissões | ✅ 54 profissões em 5 áreas, busca e filtro; 8 com perfil completo | `app/(tabs)/explore.tsx`, `app/career/[id].tsx` |
| 6 | Roadmap interativo | ✅ caminho com estados, painel de etapa, todas as carreiras | `app/roadmap/[id].tsx` |
| 7 | Tela de aula | ✅ 3 aulas guiadas pelo mascote, com apoios para quem tem dificuldade (ouvir, explicar de outro jeito, dica, voltar, texto maior) — ADR 0008 | `app/lesson/[id].tsx` |
| 8 | Mini-jogo de lógica | ✅ Organize o Algoritmo, 4 fases | `app/game/algorithm.tsx` |
| 9 | Mini-jogo de erros | ✅ Encontre o Erro, 6 fases (inclui código gerado por IA) | `app/game/bug-hunt.tsx` |
| 10 | Dicionário | ✅ 34 termos, busca em 5 idiomas (com pinyin), favoritos, histórico | `app/dictionary/*` |
| 11 | Minha biblioteca | ✅ salvos, favoritos, histórico, downloads (explicação do plano Pro) | `app/(tabs)/library.tsx` |
| 12 | Perfil | ✅ nível, estatísticas, tema, acessibilidade, notificações, competição, idioma dos termos | `app/(tabs)/profile.tsx` |
| 13 | Missões e conquistas | ✅ 8 missões (diárias, semanais, da trilha), 10 conquistas | `app/missions.tsx` |
| + | Mais jogos | ✅ 5 jogáveis: + Complete o Código (5 fases), Memória Tecnológica (5), Desafio Relâmpago (4 rodadas, tempo opcional) | `app/game/*` |
| + | Tela de entrada | ✅ entrar, criar conta (força da senha) ou explorar sem conta; mascote reage ao formulário e tampa os olhos na senha; conta só local, sem guardar senha (ADR 0009) | `app/login.tsx`, `components/auth/*` |
| + | Mascote animado | ✅ corpo inteiro em camadas: respira, pisca, balança a cabeça e faz o gesto da pose (acena, joinha, comemora pulando, aponta, digita, pensa); toque faz pular; parado com "reduzir movimento" | `components/mascot/useMascotMotion.ts` |
| + | APK Android | ✅ gerado no GitHub Actions (release `v0.2.0-preview.2`, 35 MB, arm64, assinado com chave de teste) | `.github/workflows/android-apk.yml` |
| + | Mais provas | ✅ 6 provas (39 questões), seção Provas em Aprender, prova sugerida ao fim de cada aula | `content/assessments.ts` |
| + | Planos e assinatura | ✅ mensal/anual, 4 planos, comparação, o que nunca é pago, gerenciar/histórico/cancelar/restaurar — sem cobrança simulada (ADR 0007) | `app/plans.tsx`, `content/plans.ts` |
| + | Navegador: desktop e celular | ✅ menu lateral, duas colunas e diálogos no desktop; layout de celular em telas estreitas | `app/(tabs)/_layout.tsx`, `components/ui/Columns.tsx` |

## Verificado

- `tsc --noEmit` (strict) sem erros; `eslint` sem problemas.
- **153 testes passando** no app: regras de domínio, integridade de todo o conteúdo (inclui: toda explicação tem fala do mascote e outro jeito de explicar; toda questão de aula tem dica; provas numeradas e com nota de corte coerente), motores dos 5 jogos, leitura em voz alta, ajustes de leitura, serviço de recompensas, planos, tela de entrada (inclui: a senha nunca é guardada), mascote e fluxos de tela da aula, das provas e dos 5 jogos.
- Revisão visual no **Expo Web** em viewport de celular (390×844), temas claro e escuro: onboarding completo, Início, aula com glossário, os dois jogos (acerto, erro e dica), roadmap, Explorar, profissão, dicionário e Perfil. Ajustes feitos durante a revisão: anel de progresso na web, ícone das medalhas na web, título espremido em Explorar, pergunta do diagnóstico.

### Rodada de ajuste visual (seção 29)

Revisado também em **celular compacto (320×568)** e **tablet (768×1024)**. Ajustes:

- Código sem ligaduras: `>=`, `==` e `=>` aparecem como se digitam (antes viravam símbolos).
- Código inline nos textos e no feedback (`` `assim` ``), em fonte mono.
- Questões verificadas marcam a resposta certa (✓) e a escolha errada (✗); explicação sem repetição.
- Missões em listas por período, com anel de progresso, em vez de um card por missão.
- Medalhas bloqueadas mantêm a cor da área; dicionário com tradução em linha própria; etiquetas "Em breve" neutras.
- Ilustrações novas nas explicações das aulas (computador seguindo instruções, placar, bifurcação).
- Telas compactas: títulos menores, código menor e seletor de fases numa linha só. Tablets: barra superior alinhada à coluna de conteúdo.
- Abertura com tempo-limite de segurança: nunca prende o app se a animação não rodar.

### Planos e responsividade no navegador

Revisado no Expo Web em **desktop (1280×800)**, **tablet (768×1024)** e **celular (390×844)**: Início, Aprender, Explorar e Perfil em duas colunas no desktop; tela de planos (4 colunas no desktop, 2 no tablet, 1 no celular), tabela comparativa, alternância mensal/anual, diálogo de assinatura centralizado no desktop (fecha com `Esc`) e painel inferior no celular. Perfil, Biblioteca (downloads) e o menu lateral levam à tela de planos.

### Aulas acessíveis, mais jogos e provas

Revisado no Expo Web em celular (390×844) e desktop (1280×800): abertura da aula com o mascote, "explicar de outro jeito", dica, alternativa já tentada, texto maior + leitura facilitada, os 3 jogos novos, seção Provas em Aprender, mascote na etapa atual do roadmap, no dicionário e em Explorar.

### API (backend) — começo

`services/api` com FastAPI, SQLAlchemy 2 assíncrono e Alembic (ADR 0010): cadastro e login (Argon2id, mesma validação e mensagens do app), sessão com token de acesso de 15 min e token de renovação com rotação e detecção de reuso, sair, perfil, excluir conta (pedindo a senha), limite de tentativas de senha, permissões por papel e eventos de progresso idempotentes com o **XP calculado no servidor**.

- **76 testes** passando no **SQLite** e no **PostgreSQL 16** (rodado localmente), inclusive a migração comparada com os modelos. `ruff` e `mypy --strict` sem problemas.
- Teste de fumaça com `alembic upgrade head` + `uvicorn` e o Argon2 em força de produção: cadastro, login, evento de aula (30 XP) e resumo.
- CI: novo job da API, com um serviço PostgreSQL 16.
- **Correção no CI do app:** o passo de testes rodava `jest -- --ci`, e o Jest entendia `--ci` como filtro de arquivo — **nenhum teste do app rodava no CI** ("No tests found", e o job ficava verde). Rodando de verdade no Linux, a suíte quebrava ao carregar o Reanimated: o resolver oficial do Jest procura `react-native-worklets` em qualquer parte do caminho, e no Linux o pnpm põe esse nome na pasta do próprio Reanimated (no Windows o nome é encurtado). `apps/mobile/jest.resolver.js` faz o mesmo olhando só a pasta do pacote. O limite por teste subiu para 30 s: no CI o cache do Jest está sempre frio, e o primeiro teste de cada tela compila muita coisa. Agora o CI roda os 153 testes.

## Não verificado

- **Android e iOS nativos**: esta máquina não tem Android SDK, Java ou Xcode. Nada foi executado em emulador ou aparelho. Próximo passo: `pnpm mobile` com Expo Go ou um development build.
- Leitores de tela reais (TalkBack/VoiceOver). Os rótulos e papéis acessíveis estão no código, mas não foram ouvidos.
- A voz do botão "Ouvir" em aparelhos reais (depende da voz pt-BR instalada). No navegador a chamada foi feita; o áudio não foi ouvido nesta revisão.
- Teste com pessoas com dislexia, TDAH ou outras dificuldades de aprendizagem (ADR 0008).
- **O APK não foi instalado em aparelho nem emulador.** Conferido: o build no GitHub Actions, a assinatura (apksigner) e o conteúdo do pacote (manifesto, bundle JS, bibliotecas arm64). As animações foram conferidas no navegador, não no Android.
- Desempenho em aparelho de entrada.
- **A API não tem deploy**: rodou nesta máquina e no CI. O app ainda não está ligado a ela, e não há recuperação de senha por e-mail.

## Conhecido / limitações honestas

- Idiomas da interface: só português. Inglês, espanhol, francês e mandarim aparecem como "em breve" (o dicionário já traduz os termos).
- Conteúdo além dos Fundamentos aparece como "em produção" no roadmap (nunca como bloqueado por plano).
- 5 dos 10 mini-jogos estão "em desenvolvimento" (aparecem no catálogo com a mecânica descrita).
- Progresso salvo só no aparelho (ver ADR 0003). A API de contas e progresso existe, mas o app ainda não a usa: a conta da tela de entrada continua só local (ADR 0009).

## Próximas fases

1. **Backend:** ✅ começou — `services/api` com contas, sessões, RBAC e progresso com XP no servidor (ADR 0010). Falta: catálogo de conteúdo no servidor, missões e conquistas, recuperação de senha, deploy.
2. **Mobile ligado à API:** TanStack Query, SecureStore, cadastro/login/recuperação de senha.
3. **Painel administrativo** (Next.js) com editor de aulas e fases no formato de `src/content`.
4. Execução em emulador Android/iOS e ajustes nativos.
5. Mais mini-jogos (Complete o Código e Memória Tecnológica são os próximos naturais), i18n da interface.
