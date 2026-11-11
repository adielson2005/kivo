# ADR 0013 — O app lê o catálogo do servidor

- **Status:** aceito · 2026-11-10
- **Pedido:** ligar o catálogo — o que é publicado no painel passa a aparecer no app

## Decisão

- **O conteúdo instalado é a base; o publicado vem por cima.** O app continua trazendo o conteúdo dentro dele (funciona sem internet e sem servidor, como no APK de prévia). Com a API configurada, ele baixa o catálogo publicado e aplica por cima (`content/live.ts`):
  - item publicado com o **mesmo id** de um instalado → substitui, no mesmo lugar;
  - item publicado com **id novo** → entra: termos, profissões, desafios e fases no fim das listas; provas em *Provas*; aulas numa lista própria em Aprender (*Mais para aprender*), porque a trilha ainda é dado do app;
  - item que **saiu do ar** (arquivado, ou restaurado e ainda sem nova aprovação) → some do app, mesmo vindo instalado;
  - item que o servidor **nem conhece** → fica como veio com o app.
- **Uma regra de formato, igual dos dois lados.** O app só mostra o que consegue desenhar: cada item passa por `content/schema.ts`, e o que estiver fora do formato é ignorado (vale o instalado). A API aplica as mesmas regras ao salvar (`content_schema.py`), devolvendo o campo e a mensagem para o painel — não dá para publicar algo que o app ignoraria. Os dois lados rodam **os mesmos casos de teste** (`services/api/tests/content_cases.json`): um item real, um campo mudado, o erro esperado.
- **O nome do item vem de dentro dos dados** (`title`; `name` em termos e profissões; `question` nos desafios) — é o que o app mostra. O painel deixou de ter um campo "Título" à parte, que podia ser editado sem nada mudar no app.
- **Só baixa quando muda.** `GET /api/v1/content/catalog?have=<versão>` devolve o que está no ar, o que saiu do ar e uma versão que muda a cada publicação, arquivamento ou restauração. Se o app já tem aquela versão, a resposta vem vazia (`changed: false`). O app confere ao abrir e ao voltar para ele (no máximo uma vez a cada 10 minutos).
- **Vale offline.** O aparelho guarda só a **diferença** para o conteúdo instalado (itens novos ou editados e o que saiu do ar) e aplica antes da primeira tela. Sem conexão, vale o que estava guardado. Quando o app é atualizado com outro conteúdo, uma marca do conteúdo instalado muda e o catálogo é baixado inteiro de novo.
- **Nada muda no meio de uma atividade.** Listas (Aprender, Explorar, Dicionário, Biblioteca, cartões de jogo) acompanham o catálogo na hora. Uma aula aberta e uma partida em andamento ficam como estavam ao abrir.
- **Nenhuma tela fica sem ter o que mostrar.** Um jogo nunca fica sem fases e o desafio rápido nunca fica sem pergunta (se tudo for retirado, vale o instalado). Etapa da trilha cuja aula ou fase saiu do ar volta a "em produção"; quem abre um item retirado vê o aviso de "não encontrei", não um erro.
- **A importação acompanha o app** (`python -m kivo_api.seed`): item que veio do app e nunca foi editado no painel é atualizado quando o conteúdo do app muda; o que alguém editou, arquivou ou restaurou no painel fica como está.

## Consequências

- **O servidor manda no que ele conhece.** Para quem usa o app ligado a um servidor, mudar um texto só no código do app não muda o que aparece: é preciso publicar pelo painel ou rodar a importação (que só mexe no que ninguém editou no painel).
- **Sem API configurada**, como no APK de prévia, nada disto acontece: o app usa só o conteúdo instalado.
- **Aula nova não entra na trilha.** O roadmap (ordem das etapas, o que cada uma abre) ainda é dado do app; levar as trilhas para o catálogo é o próximo passo natural. O mesmo vale para os dados dos jogos (nome, descrição), cursos, conceitos e planos.
- **A novidade chega quando o app é aberto** (ou ao voltar para ele). Não há aviso em tempo real.
- **O catálogo vem inteiro quando muda** (hoje cerca de 165 KB). Se crescer muito, vale mandar só a diferença.
- **As duas validações precisam andar juntas.** Mudar uma regra só de um lado quebra um dos testes dos casos compartilhados — é de propósito.
- **React Compiler:** ele memoriza o que as telas calculam, e não enxerga leituras de estado global. Por isso, telas que ficam sempre abertas leem o conteúdo pelo valor de `useContent()`; os atalhos `lessonById`, `termById` e `professionById` servem para telas de detalhe (que mostram o item como estava ao abrir) e para código fora de componentes.
- **Não verificado em Android/iOS nativos:** o armazenamento local e a volta ao app (`AppState`) foram conferidos no navegador e nos testes, não num aparelho.
