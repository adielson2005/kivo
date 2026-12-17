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
| + | Mentor Kivo | ✅ plano da semana a partir do progresso real (meta de dias, XP em 7 dias, sequência e próximos passos); card no Início | `app/mentor.tsx`, `domain/mentor.ts` |
| + | Flashcards | ✅ revisão espaçada (Leitner) sobre o dicionário, priorizando o que o aluno erra; entrada em Aprender | `app/flashcards.tsx`, `domain/flashcards.ts`, `store/flashcards.ts` |
| + | Portfólio Kivo | ✅ credencial compartilhável (nível, XP, aulas, provas, jogos, termos, conquistas) montada só com o que foi concluído; entrada no Perfil | `app/portfolio.tsx`, `domain/portfolio.ts` |
| + | Primeiro emprego em tech | ✅ guia prático em 7 etapas com checklist persistido (base, prática, portfólio, currículo, vagas, entrevista, primeiros dias); foco em comunidades; entrada em Explorar | `app/first-job.tsx`, `content/firstJob.ts`, `store/firstJob.ts` |
| + | Modo baixo consumo | ✅ voz sai no aparelho (sem baixar áudio) e o app não acorda a voz do servidor; toggle em Perfil › Dados e conexão | `store/preferences.ts`, `lib/speech.ts`, `app/_layout.tsx` |
| + | Mutirão da comunidade | ✅ meta de XP coletiva da semana para comunidade/turma/amigos; acompanha a contribuição local e convida a galera (totais do grupo chegam com o servidor de turmas); entrada no Perfil | `app/community.tsx`, `store/community.ts` |
| + | Duelo relâmpago | ✅ disputa de 5 perguntas 1×1: você × amigo (mesmo aparelho, passa e joga) ou × Kivo (robô justo); placar, revanche e compartilhar; entrada no Início | `app/duel.tsx`, `domain/duel.ts` |
| + | Certificados | ✅ credenciais ganhas em marcos reais (provas aprovadas, Fundamentos) com código de verificação determinístico; selo Pro para assinantes; compartilhar; entrada no Perfil | `app/certificates.tsx`, `domain/certificate.ts` |
| + | Projetos práticos | ✅ 6 mini-projetos reais guiados passo a passo (página web, forca, lista de tarefas, medidor de senha, quiz, assistente), com desafio extra e conclusão; gratuitos para todos; entrada em Explorar | `app/projects.tsx`, `content/projects.ts`, `store/projects.ts` |
| + | Relatório para responsáveis | ✅ resumo acolhedor da semana (dias na meta, XP, sequência, conquistas, próximo passo) com incentivo e compartilhar; na Área dos responsáveis | `app/parents-report.tsx`, `domain/familyReport.ts` |
| + | Mais jogos | ✅ 5 jogáveis: + Complete o Código (5 fases), Memória Tecnológica (5), Desafio Relâmpago (4 rodadas, tempo opcional) | `app/game/*` |
| + | Tela de entrada | ✅ entrar, criar conta (força da senha) ou explorar sem conta; mascote reage ao formulário e tampa os olhos na senha; conta só local, sem guardar senha (ADR 0009) | `app/login.tsx`, `components/auth/*` |
| + | Mascote animado | ✅ corpo inteiro em camadas: respira, pisca, balança a cabeça e faz o gesto da pose (acena, joinha, comemora pulando, aponta, digita, pensa); toque faz pular; parado com "reduzir movimento" | `components/mascot/useMascotMotion.ts` |
| + | APK Android | ✅ gerado no GitHub Actions (release `v0.2.0-preview.2`, 35 MB, arm64, assinado com chave de teste) | `.github/workflows/android-apk.yml` |
| + | Mais provas | ✅ 6 provas (39 questões), seção Provas em Aprender, prova sugerida ao fim de cada aula | `content/assessments.ts` |
| + | Planos e assinatura | ✅ mensal/anual, 4 planos, comparação, o que nunca é pago, gerenciar/histórico/cancelar/restaurar — sem cobrança simulada (ADR 0007) | `app/plans.tsx`, `content/plans.ts` |
| + | Navegador: desktop e celular | ✅ menu lateral, duas colunas e diálogos no desktop; layout de celular em telas estreitas | `app/(tabs)/_layout.tsx`, `components/ui/Columns.tsx` |

## Verificado

- `tsc --noEmit` (strict) sem erros; `eslint` sem problemas.
- **171 testes passando** no app: catálogo exportado para o servidor igual ao conteúdo do app, sincronização com a API e contas (contra uma API falsa com as mesmas respostas da real), regras de domínio, integridade de todo o conteúdo (inclui: toda explicação tem fala do mascote e outro jeito de explicar; toda questão de aula tem dica; provas numeradas e com nota de corte coerente), motores dos 5 jogos, leitura em voz alta, ajustes de leitura, serviço de recompensas, planos, tela de entrada (inclui: a senha nunca é guardada), mascote e fluxos de tela da aula, das provas e dos 5 jogos.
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
- **Correção no CI do app:** o passo de testes rodava `jest -- --ci`, e o Jest entendia `--ci` como filtro de arquivo — **nenhum teste do app rodava no CI** ("No tests found", e o job ficava verde). Rodando de verdade no Linux, a suíte quebrava ao carregar o Reanimated: o resolver oficial do Jest procura `react-native-worklets` em qualquer parte do caminho, e no Linux o pnpm põe esse nome na pasta do próprio Reanimated (no Windows o nome é encurtado). `apps/mobile/jest.resolver.js` faz o mesmo olhando só a pasta do pacote. O limite por teste subiu para 30 s: no CI o cache do Jest está sempre frio, e o primeiro teste de cada tela compila muita coisa. Agora o CI roda a suíte inteira do app.

### App ligado à API

Com `EXPO_PUBLIC_API_URL` definido, o app usa contas da API (ADR 0011): entrar, criar conta, sair e excluir a conta falam com o servidor; o token de renovação fica no SecureStore; cada ação de aprendizagem vira um evento com UUID numa fila offline, enviada em lotes; ao entrar, o histórico da conta é restaurado com os mesmos ids. Sem a variável (como no APK de prévia), tudo continua no aparelho. A API ganhou a regra própria do Desafio Relâmpago e o histórico paginado (`GET /api/v1/progress/events`).

- **Testes:** 16 novos no app (fila, envio sem conexão, evento recusado, progresso de visitante levado para a conta, restauração sem avisos, contas que não se misturam, renovação única do token, sessão encerrada com aviso, sair com ações pendentes, excluir conta, tela de entrada com a API, regra do Relâmpago) e 3 na API (79 no total).
- **Verificado no navegador, de ponta a ponta, com a API rodando:** criar conta pela tela; faixa etária do onboarding enviada para a conta; desafio rápido virando evento no servidor (5 XP, calculado lá); Perfil com "Tudo salvo na sua conta"; sair (progresso e token apagados do navegador, sessão encerrada no servidor); entrar de novo (progresso de volta, com o mesmo id do evento no servidor); excluir a conta (senha errada recusada no campo; a certa apaga tudo e a tela de entrada avisa).

### Painel administrativo e catálogo com revisão

`apps/admin` (Next.js 16) e o catálogo de conteúdo na API (ADR 0012). O conteúdo do app foi importado para o servidor (130 itens: aulas, provas, fases, termos, profissões e desafios) e passa a seguir *rascunho → em revisão → publicado*: quem aprova é outra pessoa, a aprovação vale para a versão lida, a versão publicada continua no ar enquanto um rascunho novo é revisado, e arquivar tira do catálogo publicado. Perfis da especificação (aluno, responsável, professor, editor, revisor técnico, moderador, suporte, administrador) com permissões conferidas pela API; toda alteração administrativa entra na auditoria. **A API só dá XP para conteúdo publicado** (fecha o furo do ADR 0010), e o XP-base de cada fase vem do catálogo.

- **Testes:** 99 na API, no **SQLite** e no **PostgreSQL 16** (20 novos: perfis, revisão, ninguém aprova a própria edição, aprovação da versão lida, edição simultânea, devolução com comentário, arquivo, auditoria, importação do catálogo, aviso de catálogo vazio, datas com fuso, tolerância na renovação do token); 171 no app (2 novos: o catálogo exportado está igual ao conteúdo do app); 11 unitários no painel. `ruff`, `mypy --strict`, `tsc` e `eslint` sem problemas; `next build` passa.
- **Ponta a ponta (Playwright), com o painel de produção (`next start`) e a API de verdade — 5 cenários passando:** editor escreve e envia, revisor aprova e só então o item aparece em `GET /api/v1/content`; revisor devolve com comentário (obrigatório) e o editor vê o que mudar; dados fora do formato não viram rascunho; endereço mexido à mão (parâmetros repetidos, item que não existe) não derruba a página; conta sem perfil do painel não entra.
- **Conferido à mão no navegador (desktop 1280×800 e celular 375×812):** entrar e sair como editor, revisora e administradora (suporte, moderador e professor só nos testes da API); criar rascunho (o modelo de dados muda com o tipo; erros da API aparecem por campo); enviar para revisão; aprovação recusada quando o texto mudou enquanto a revisora lia; aprovar; arquivar (sai do catálogo publicado) e restaurar; trocar perfil de uma conta; auditoria com tudo isso; API fora do ar (aviso em português e "Tentar de novo" funcionando).
- **Achados do teste no navegador, já corrigidos:** com SQLite a API devolvia datas sem fuso e o painel mostrava 3 horas a mais; a aprovação não conferia a versão lida; com a API fora do ar aparecia a página de erro genérica do Next, em inglês; depois de trocar um perfil, o campo voltava a mostrar o perfil antigo.
- **CI:** novo job do painel (tipos, lint, testes, build e o Playwright contra a API).

### O app lê o catálogo do servidor

Com a API configurada, o que é publicado no painel aparece no app (ADR 0013): o conteúdo instalado é a base e o publicado vem por cima — item editado substitui, item novo entra (aulas novas numa lista própria em Aprender), item arquivado some. O app baixa só quando a versão do catálogo muda, guarda só a diferença para o conteúdo instalado e funciona sem internet com o que já recebeu. Aula aberta e partida em andamento não mudam no meio.

- **Uma regra de formato, igual no app e na API**, com os mesmos casos de teste nos dois lados (`services/api/tests/content_cases.json`): a API recusa, campo por campo, o que o app não conseguiria mostrar, e o app ignora o que chegar fora do formato. Antes, a API conferia só o mínimo de cada tipo.
- O nome do item no painel vem de dentro dos dados (o mesmo que o app mostra): o campo "Título" à parte saiu.
- A importação (`python -m kivo_api.seed`) passou a atualizar o que veio do app e ninguém editou no painel.
- **Testes:** 210 na API (rota do catálogo com versão, validação completa, importação que acompanha o app, nome vindo dos dados); 317 no app (mesclagem, sincronização, offline, telas com conteúdo publicado, aula em andamento que não muda); 12 unitários e 5 cenários de ponta a ponta no painel.
- **Conferido no navegador (Expo Web, celular 375×812) com a API e os dados reais:** aula publicada no painel aparece em Aprender e abre; termo editado e aprovado aparece no Dicionário com o texto novo; termo arquivado some; com a API desligada, o app reaberto continua mostrando o que tinha recebido.

## Não verificado

- **Android e iOS nativos**: esta máquina não tem Android SDK, Java ou Xcode. Nada foi executado em emulador ou aparelho. Próximo passo: `pnpm mobile` com Expo Go ou um development build.
- Leitores de tela reais (TalkBack/VoiceOver). Os rótulos e papéis acessíveis estão no código, mas não foram ouvidos.
- LGPD (2026-11-13): caixinha obrigatória dos Termos e da Política no cadastro, autorização do responsável para crianças, área Privacidade e dados com download dos dados, aceite de versão nova. Conferido no site exportado (com CSP) contra a API local: cadastro, onboarding, ajuste e favorito salvos no banco, download sem senha, entrar num navegador limpo traz tudo de volta. Textos jurídicos ainda sem revisão profissional; contato do encarregado a preencher.
- Voz do servidor (português): conferida no Chrome com a API local — o "Ouvir" toca o MP3 da API em trechos e o botão volta ao fim; num trecho novo, a fala começou em ~6,6 s neste computador; do cache, em ~1,8 s. Não ouvida em Android/iOS (precisa de um APK novo, com `expo-audio`). A imagem Docker com o modelo é construída e testada no CI.
- A voz do botão "Ouvir" em aparelhos reais (Android/iOS): a escolha da voz foi testada com as listas de vozes típicas de cada sistema, mas não num aparelho. No Chrome (Windows) foi conferida a voz escolhida para cada idioma (as do Google, uma por idioma); o áudio em si não foi ouvido.
- Teste com pessoas com dislexia, TDAH ou outras dificuldades de aprendizagem (ADR 0008).
- **O APK não foi instalado em aparelho nem emulador.** Conferido: o build no GitHub Actions, a assinatura (apksigner) e o conteúdo do pacote (manifesto, bundle JS, bibliotecas arm64). As animações foram conferidas no navegador, não no Android.
- Desempenho em aparelho de entrada.
- **A API não tem deploy**: rodou nesta máquina e no CI. O app com a API foi conferido só no navegador (Expo Web), não em Android/iOS. Não há recuperação de senha por e-mail.
- **O painel não tem deploy**: rodou nesta máquina (Chrome) e no CI, com SQLite. Não foi conferido em Firefox nem Safari, nem com leitor de tela. Em produção ele precisa de HTTPS (cookies `Secure`), o que só dá para conferir com um servidor de verdade.

## Conhecido / limitações honestas

- Idiomas da interface: só português. Inglês, espanhol, francês e mandarim aparecem como "em breve" (o dicionário já traduz os termos).
- Conteúdo além dos Fundamentos aparece como "em produção" no roadmap (nunca como bloqueado por plano).
- 5 dos 10 mini-jogos estão "em desenvolvimento" (aparecem no catálogo com a mecânica descrita).
- Sem `EXPO_PUBLIC_API_URL` (como no APK de prévia), conta e progresso ficam só no aparelho (ADR 0009). Com a API, o progresso de outro aparelho chega ao entrar; com os dois abertos ao mesmo tempo, um ainda não vê o outro (ADR 0011).
- Aula nova publicada no painel não entra na trilha: o roadmap (ordem das etapas) ainda é dado do app. O mesmo vale para os dados dos jogos, cursos, conceitos e planos (ADR 0013).
- O conteúdo publicado chega quando o app é aberto ou volta a ficar ativo; não há aviso em tempo real.
- No painel, os dados de cada item são editados em JSON (sem editor visual). Moderador e suporte só leem.
- Contas de crianças ainda não pedem o consentimento dos responsáveis (LGPD) — necessário antes de abrir contas para menores.

## Próximas fases

1. **Backend:** ✅ `services/api` com contas, sessões, perfis, progresso com XP no servidor (ADR 0010) e catálogo de conteúdo com revisão e auditoria (ADR 0012). Falta: missões e conquistas, recuperação de senha, deploy.
2. **Mobile ligado à API:** ✅ contas, tokens no SecureStore e progresso sincronizado com fila offline (ADR 0011). Falta: recuperação de senha, consentimento dos responsáveis, deploy da API.
3. **Painel administrativo:** ✅ começou — conteúdo com revisão, perfis e auditoria (ADR 0012). O app lê o que é publicado (ADR 0013). Falta: trilhas no catálogo (para aulas novas entrarem no roadmap), editor visual de aulas e fases, comparação entre rascunho e versão publicada, deploy.
4. Execução em emulador Android/iOS e ajustes nativos.
5. Mais mini-jogos (Complete o Código e Memória Tecnológica são os próximos naturais), i18n da interface.
