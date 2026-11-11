# ADR 0012 — Painel administrativo e catálogo com revisão

- **Status:** aceito · 2026-11-10
- **Pedido:** começar o painel administrativo, com o conteúdo no servidor

## Decisão

- **O catálogo de conteúdo passa a existir no servidor** (`content_items`): aulas, provas, fases dos jogos, termos, profissões e desafios rápidos, cada um com o mesmo `id` que o app e os eventos de progresso já usam (fases: `jogo:fase`) e os dados **no mesmo formato do app**. Ele nasce do conteúdo do app: `catalog.json` é gerado de `apps/mobile/src/content` (um teste do app falha se os dois ficarem diferentes) e `python -m kivo_api.seed` importa como publicado, sem mexer no que já existe.
- **Conteúdo passa por revisão antes de publicar.** *Rascunho → em revisão → publicado*, ou devolvido ao rascunho com um comentário obrigatório.
  - **Quem aprova é outra pessoa:** a API recusa a aprovação de quem fez a última edição — inclusive de um administrador.
  - **A aprovação vale para a versão lida:** quem aprova diz qual versão revisou; se o texto mudou depois, a API responde `409` em vez de publicar algo que ninguém leu.
  - **A versão publicada continua no ar** enquanto um rascunho novo é escrito e revisado (`draft_data` é a cópia de trabalho; `published_data`, o que está no ar).
  - **Duas pessoas editando:** cada edição sobe a versão; salvar por cima de uma versão antiga é recusado (`409`), não sobrescreve.
  - **Arquivar** tira do catálogo publicado; para voltar, o item é restaurado como rascunho e passa pela revisão de novo.
- **Perfis da especificação**, com permissões definidas num lugar só (`permissions.py`) e conferidas pela API em toda rota administrativa, com o perfil lido do banco a cada pedido:

  | Perfil | Pode |
  |---|---|
  | aluno, responsável | usar o app (não entram no painel) |
  | professor, editor | criar e editar rascunhos; enviar para revisão |
  | revisor técnico | aprovar e publicar; devolver com comentário |
  | moderador | ler o conteúdo |
  | suporte | ler o conteúdo; consultar usuários |
  | administrador | tudo: também perfis, arquivo e auditoria |

  O primeiro administrador nasce pela linha de comando (`python -m kivo_api.manage set-role`); depois os perfis se mudam pelo painel. Ninguém muda o próprio perfil.
- **Auditoria:** toda alteração administrativa grava quem fez (o e-mail fica guardado mesmo se a conta deixar de existir), o quê, em quê, quando e os detalhes (comentário da devolução, perfil antigo e novo). Só leitura, só para administradores.
- **XP só para conteúdo publicado.** Com o catálogo no servidor, a API passou a conferir se o `ref_id` de cada evento existe e está publicado. Evento de conteúdo desconhecido ou arquivado é guardado, mas vale **0 XP** — fecha o furo do ADR 0010 (app adulterado inventando aulas). O XP-base de cada fase e o número de perguntas do Desafio Relâmpago agora vêm do catálogo, não do app.
- **O painel** (`apps/admin`): Next.js 16 (App Router), TypeScript strict, Tailwind 4 com os tokens da marca, React Hook Form + Zod. **Só consome a API**: sem banco, sem regra de negócio repetida.
  - As páginas são Server Components e as ações são Server Actions; **o navegador nunca vê os tokens** nem fala direto com a API. A sessão fica em cookies `HttpOnly`/`SameSite=Lax` (`Secure` em produção), e o `proxy.ts` renova o token de acesso quando ele vence.
  - O painel mostra só os botões que a API diz que a pessoa pode usar (`actions` de cada item), e mostra as mensagens de erro da API como vieram.
  - As Server Actions são endereços públicos do servidor do painel: os argumentos (id do item, versão, passo do fluxo) chegam do navegador e são conferidos antes de virar uma chamada à API.
  - Os dados de cada item são editados em **JSON**, com a API conferindo o mínimo de cada tipo e respondendo por campo. Um editor visual vem depois.
  - **TanStack Query não entrou:** as telas leem no servidor e recarregam depois de cada ação; não há estado de servidor no navegador para ele cuidar.
- **Renovação de token com tolerância** (muda o ADR 0010). Reusar um token de renovação já trocado derrubava a sessão na hora. No painel, pedidos em paralelo (abas, pré-carregamento de páginas) chegam a renovar com o mesmo token quase juntos, e isso não é roubo. Agora, dentro de **30 s** do primeiro uso (`KIVO_REFRESH_REUSE_SECONDS`), o reuso recebe outro par da mesma sessão; depois disso, continua derrubando a sessão inteira. A janela conta a partir do primeiro uso e não se estende.
- **Datas sempre em UTC e com fuso.** O SQLite guarda a hora sem fuso e a API respondia `2026-11-10T22:52:00` num banco e `...Z` no outro; o painel mostrava 3 horas a mais. Um tipo de coluna próprio (`UtcDateTime`) garante a mesma resposta nos dois bancos.

## Consequências

- *(Atualização — [ADR 0013](0013-app-le-o-catalogo-do-servidor.md): o app passou a ler o catálogo; o que vem abaixo valia até lá.)* **O app ainda não lê o catálogo do servidor.** Ele continua usando o conteúdo instalado nele. Hoje, publicar no painel muda o que a API entrega (`GET /api/v1/content`) e o que vale XP, **não** o que aparece na tela do app. Levar o catálogo para o app é o próximo passo, e pede decidir onde um item novo entra (trilhas e ordem das aulas ainda são dados do app).
  - Até lá, **arquivar um item no painel faz o app continuar mostrando o item, mas sem dar XP por ele.** Arquive só o que também sair do app.
  - Conteúdo novo do app precisa ser exportado e importado (`UPDATE_CATALOG=1` + `python -m kivo_api.seed`); o teste do app avisa quando o arquivo exportado ficou para trás.
- **Sem catálogo publicado, nenhuma ação dá XP.** Depois de `alembic upgrade head`, é preciso rodar `python -m kivo_api.seed`. A API avisa no registro, ao subir, quando o catálogo está vazio.
- A janela de 30 s enfraquece um pouco a detecção de cópia do token de renovação: uma cópia usada nesse intervalo recebe um par válido. Fora dela, vale a regra antiga. `KIVO_REFRESH_REUSE_SECONDS=0` volta ao comportamento estrito (o app aguenta; o painel pode pedir para entrar de novo com mais frequência).
- A validação do conteúdo no servidor é o **mínimo** para o app conseguir mostrar o item (título e etapas numa aula, XP de 1 a 50 numa fase…). Não confere cada campo de cada etapa — o editor visual e uma validação completa por tipo ficam para depois.
- Moderador e suporte só leem: moderação de comunidade e atendimento ainda não existem.
- O limite de tentativas de senha usa e-mail + IP de quem chama a API. Pelo painel, quem chama é o servidor do painel: o limite continua valendo por e-mail, mas não distingue quem está tentando.
- O painel precisa de **HTTPS** em produção (cookies `Secure`).
