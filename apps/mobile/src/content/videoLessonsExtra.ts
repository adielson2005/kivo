/**
 * Mais videoaulas: a quarta e a quinta aula de cada matéria. Usam os quadros que mostram o
 * caminho (`flow`), a comparação (`compare`) e a linha do código que está sendo explicada
 * (`focus`), para dar para entender só assistindo.
 * Mesmas regras de content/videoLessons.ts (fala curta, sem símbolos de código na fala).
 */
import type { VideoLesson } from './videoLessons';

export const extraVideoLessons: VideoLesson[] = [
  // ── Python ──────────────────────────────────────────────────────────────
  {
    id: 'python-dicionarios',
    subject: 'python',
    kind: 'aula',
    title: 'Dicionários',
    summary: 'Guardar informações com nome: a agenda de contatos do código.',
    scenes: [
      {
        say: 'Pensa na agenda do seu celular. Você procura pelo nome e acha o número. No Python, isso se chama dicionário.',
        board: { kind: 'title', title: 'Dicionários', subtitle: 'Cada valor tem um nome' },
        pose: 'wave',
      },
      {
        say: 'Ele vem entre chaves. Cada item tem uma chave, dois pontos e o valor.',
        board: { kind: 'code', lang: 'python', lines: ['aluno = {', '    "nome": "Ana",', '    "idade": 15,', '}'], caption: 'Chave: valor', focus: [1, 2] },
        pose: 'point',
      },
      {
        say: 'Para pegar um valor, você usa a chave entre colchetes. Nada de lembrar posição.',
        board: { kind: 'code', lang: 'python', lines: ['print(aluno["nome"])  # Ana', 'aluno["turma"] = "9A"'], caption: 'Ler e acrescentar pela chave', focus: [0] },
        pose: 'laptop',
      },
      {
        say: 'Lista ou dicionário? A lista guarda em ordem, pela posição. O dicionário guarda pelo nome.',
        board: {
          kind: 'compare',
          left: { title: 'Lista', items: ['Pela posição: 0, 1, 2', 'Boa para sequências', 'notas[0]'] },
          right: { title: 'Dicionário', items: ['Pelo nome da chave', 'Bom para fichas', 'aluno["nome"]'] },
        },
        pose: 'think',
      },
      {
        say: 'Resumo: dicionário é uma ficha com nomes. Perfeito para guardar os dados de um aluno, de um produto ou de um jogador.',
        board: { kind: 'points', title: 'Lembre', items: ['Chaves entre aspas', 'Valor depois dos dois pontos', 'Busca pelo nome'] },
        pose: 'thumbsUp',
      },
    ],
  },
  {
    id: 'python-erros',
    subject: 'python',
    kind: 'aula',
    title: 'Quando dá erro',
    summary: 'Ler a mensagem de erro sem medo e tratar o que pode dar errado.',
    scenes: [
      {
        say: 'Todo programador vê erro o dia inteiro. A diferença é que ele lê a mensagem, em vez de entrar em pânico.',
        board: { kind: 'title', title: 'Erros', subtitle: 'A mensagem é uma pista' },
        pose: 'wave',
      },
      {
        say: 'A mensagem diz o tipo do erro e a linha onde ele aconteceu. Comece lendo a última linha.',
        board: { kind: 'code', lang: 'python', lines: ['idade = int("quinze")', '# ValueError: invalid literal', '# for int() with base 10'], caption: 'O texto não virou número', focus: [1] },
        pose: 'point',
        face: 'curious',
      },
      {
        say: 'Quando você sabe que algo pode falhar, usa o try. Se der erro, o programa vai para o except, em vez de parar.',
        board: { kind: 'code', lang: 'python', lines: ['try:', '    idade = int(texto)', 'except ValueError:', '    print("Digite só números")'], caption: 'Tenta; se falhar, avisa', focus: [0, 2] },
        pose: 'laptop',
      },
      {
        say: 'O caminho é sempre o mesmo: tentar, ver o erro, entender o motivo e corrigir.',
        board: { kind: 'flow', steps: ['Rodar o código', 'Ler a última linha do erro', 'Achar a linha indicada', 'Corrigir e rodar de novo'] },
        pose: 'think',
      },
      {
        say: 'Erro não é fracasso. É o computador contando exatamente o que não entendeu.',
        board: { kind: 'fact', value: 'try / except', label: 'Trata o erro sem derrubar o programa' },
        pose: 'thumbsUp',
      },
    ],
  },

  // ── JavaScript ──────────────────────────────────────────────────────────
  {
    id: 'javascript-objetos',
    subject: 'javascript',
    kind: 'aula',
    title: 'Objetos',
    summary: 'Juntar as informações de uma coisa num lugar só.',
    scenes: [
      {
        say: 'Um jogador tem nome, pontos e nível. Em vez de três variáveis soltas, o JavaScript junta tudo num objeto.',
        board: { kind: 'title', title: 'Objetos', subtitle: 'Uma coisa, várias informações' },
        pose: 'wave',
      },
      {
        say: 'O objeto vem entre chaves. Cada informação tem um nome, dois pontos e o valor.',
        board: { kind: 'code', lang: 'javascript', lines: ['const jogador = {', '  nome: "Rui",', '  pontos: 120,', '};'], caption: 'Propriedades do jogador', focus: [1, 2] },
        pose: 'point',
      },
      {
        say: 'Para ler ou mudar, use o ponto. Jogador ponto pontos, e pronto.',
        board: { kind: 'code', lang: 'javascript', lines: ['console.log(jogador.nome);', 'jogador.pontos += 10;'], caption: 'O ponto entra no objeto', focus: [1] },
        pose: 'laptop',
      },
      {
        say: 'E uma lista de objetos vira um placar inteiro. É assim que os apps guardam quase tudo.',
        board: { kind: 'flow', title: 'Do dado ao placar', steps: ['Um objeto por jogador', 'Uma lista com todos', 'Ordenar pelos pontos', 'Mostrar na tela'] },
        pose: 'think',
      },
      {
        say: 'Objeto é a ficha de uma coisa. Quando os dados chegam de um servidor, eles quase sempre vêm nesse formato.',
        board: { kind: 'points', items: ['Chaves envolvem o objeto', 'Nome, dois pontos e valor', 'O ponto lê e muda'] },
        pose: 'thumbsUp',
      },
    ],
  },
  {
    id: 'javascript-esperar',
    subject: 'javascript',
    kind: 'aula',
    title: 'Esperar sem travar',
    summary: 'Buscar dados na internet sem congelar a página.',
    scenes: [
      {
        say: 'Quando um app busca dados na internet, a resposta demora um pouquinho. A página não pode congelar enquanto espera.',
        board: { kind: 'title', title: 'Esperar sem travar', subtitle: 'async e await' },
        pose: 'wave',
      },
      {
        say: 'É como pedir uma pizza. Você faz o pedido e continua a vida. Quando ela chega, você come.',
        board: { kind: 'flow', steps: ['Fazer o pedido', 'Continuar a vida', 'A resposta chega', 'Usar a resposta'] },
        pose: 'think',
      },
      {
        say: 'O fetch faz o pedido. O await espera a resposta, só dentro de uma função marcada com async.',
        board: { kind: 'code', lang: 'javascript', lines: ['async function carregar() {', '  const resposta = await fetch("/api/placar");', '  const dados = await resposta.json();', '  mostrar(dados);', '}'], caption: 'Pede, espera e usa', focus: [1, 2] },
        pose: 'laptop',
      },
      {
        say: 'Sem esperar, você tentaria usar a pizza antes de ela chegar. Com await, o código fica em ordem e fácil de ler.',
        board: {
          kind: 'compare',
          left: { title: 'Sem await', items: ['Usa antes de chegar', 'Dados vazios', 'Erros estranhos'] },
          right: { title: 'Com await', items: ['Espera a resposta', 'Dados prontos', 'Código em ordem'] },
        },
        pose: 'point',
      },
      {
        say: 'Async marca a função, await espera. É assim que todo app conversa com servidores.',
        board: { kind: 'fact', value: 'await', label: 'Espera a resposta sem travar a página' },
        pose: 'thumbsUp',
      },
    ],
  },

  // ── TypeScript ──────────────────────────────────────────────────────────
  {
    id: 'typescript-funcoes',
    subject: 'typescript',
    kind: 'aula',
    title: 'Funções com tipos',
    summary: 'Dizer o que a função recebe e o que ela devolve.',
    scenes: [
      {
        say: 'Uma função é uma promessa: me dê isso, que eu devolvo aquilo. O TypeScript escreve essa promessa no código.',
        board: { kind: 'title', title: 'Funções com tipos', subtitle: 'Entra isso, sai aquilo' },
        pose: 'wave',
      },
      {
        say: 'Depois de cada parâmetro vem o tipo dele. E depois dos parênteses, o tipo do que a função devolve.',
        board: { kind: 'code', lang: 'typescript', lines: ['function media(a: number, b: number): number {', '  return (a + b) / 2;', '}'], caption: 'Recebe dois números, devolve um número', focus: [0] },
        pose: 'point',
      },
      {
        say: 'Se alguém chamar a função com um texto, o editor reclama na hora. O erro nem chega a rodar.',
        board: { kind: 'code', lang: 'typescript', lines: ['media(7, 9);       // certo', 'media("7", 9);     // erro no editor'], caption: 'O tipo protege a promessa', focus: [1] },
        pose: 'laptop',
        face: 'curious',
      },
      {
        say: 'O caminho é este: você escreve, o editor confere os tipos e só então o código vira JavaScript.',
        board: { kind: 'flow', steps: ['Escrever com tipos', 'Editor confere', 'Erros aparecem cedo', 'Vira JavaScript'] },
        pose: 'think',
      },
      {
        say: 'Com tipos nas funções, quem usa o seu código sabe exatamente o que mandar. E você também, daqui a um mês.',
        board: { kind: 'points', items: ['Tipo em cada parâmetro', 'Tipo do retorno', 'Erro aparece no editor'] },
        pose: 'thumbsUp',
      },
    ],
  },
  {
    id: 'typescript-null',
    subject: 'typescript',
    kind: 'aula',
    title: 'Quando pode faltar',
    summary: 'Valores que podem não existir, e como não tropeçar neles.',
    scenes: [
      {
        say: 'Às vezes um valor pode não existir. O usuário ainda não pôs foto, a busca não achou nada. Isso é o null.',
        board: { kind: 'title', title: 'Pode faltar', subtitle: 'null e undefined' },
        pose: 'wave',
      },
      {
        say: 'O TypeScript obriga você a dizer quando algo pode faltar, com a barra em pé e a palavra null.',
        board: { kind: 'code', lang: 'typescript', lines: ['let foto: string | null = null;'], caption: 'Texto ou nada', focus: [0] },
        pose: 'point',
      },
      {
        say: 'Aí ele não deixa você usar o valor sem conferir antes. É o erro mais comum do mundo, pego antes de acontecer.',
        board: {
          kind: 'compare',
          left: { title: 'Sem conferir', items: ['foto.length', 'Quebra se for null'] },
          right: { title: 'Conferindo', items: ['if (foto) { … }', 'Só usa se existir'] },
        },
        pose: 'think',
        face: 'curious',
      },
      {
        say: 'Tem um atalho: o ponto de interrogação antes do ponto. Se o valor faltar, a conta para ali sem quebrar.',
        board: { kind: 'code', lang: 'typescript', lines: ['const tamanho = foto?.length;'], caption: 'Se foto faltar, tamanho fica vazio', focus: [0] },
        pose: 'laptop',
      },
      {
        say: 'Dizer o que pode faltar, e conferir antes de usar. Esse hábito evita muito app travado por aí.',
        board: { kind: 'fact', value: '?.', label: 'Lê só se o valor existir' },
        pose: 'thumbsUp',
      },
    ],
  },

  // ── HTML ────────────────────────────────────────────────────────────────
  {
    id: 'html-tabelas',
    subject: 'html',
    kind: 'aula',
    title: 'Tabelas de dados',
    summary: 'Horários, notas e placares organizados em linhas e colunas.',
    scenes: [
      {
        say: 'Horário de aulas, tabela do campeonato, notas do bimestre. Quando o dado tem linhas e colunas, o HTML tem a tabela.',
        board: { kind: 'title', title: 'Tabelas', subtitle: 'Para dados, não para enfeite' },
        pose: 'wave',
      },
      {
        say: 'A tabela é feita de linhas. Cada linha é um tr, e cada célula é um td.',
        board: { kind: 'code', lang: 'html', lines: ['<table>', '  <tr><td>Ana</td><td>9</td></tr>', '  <tr><td>Rui</td><td>7</td></tr>', '</table>'], caption: 'tr é linha, td é célula', focus: [1, 2] },
        pose: 'point',
      },
      {
        say: 'A primeira linha costuma dizer o que é cada coluna. Ali, as células são th, de título.',
        board: { kind: 'code', lang: 'html', lines: ['<tr><th>Nome</th><th>Nota</th></tr>'], caption: 'th: o título da coluna', focus: [0] },
        pose: 'laptop',
      },
      {
        say: 'O leitor de tela usa esses títulos para contar a quem não enxerga de qual coluna é cada número.',
        board: { kind: 'flow', steps: ['table: a tabela', 'tr: cada linha', 'th: título da coluna', 'td: cada dado'] },
        pose: 'think',
      },
      {
        say: 'Tabela é para dados. Para arrumar a página, quem manda é o CSS.',
        board: { kind: 'points', items: ['tr para linhas', 'td para dados', 'th para títulos'] },
        pose: 'thumbsUp',
      },
    ],
  },
  {
    id: 'html-midia',
    subject: 'html',
    kind: 'aula',
    title: 'Vídeo e áudio',
    summary: 'Colocar vídeo e som na página com controles prontos.',
    scenes: [
      {
        say: 'Antes, para ter vídeo num site, era preciso instalar programas extras. Hoje o HTML faz isso sozinho.',
        board: { kind: 'title', title: 'Vídeo e áudio', subtitle: 'Mídia direto no HTML' },
        pose: 'wave',
      },
      {
        say: 'A etiqueta video mostra um vídeo. Com controls, aparecem os botões de tocar, pausar e o volume.',
        board: { kind: 'code', lang: 'html', lines: ['<video src="aula.mp4" controls>', '</video>'], caption: 'controls: botões prontos', focus: [0] },
        pose: 'point',
      },
      {
        say: 'Para som, é igual, com a etiqueta audio. Ótimo para um podcast ou uma música de fundo.',
        board: { kind: 'code', lang: 'html', lines: ['<audio src="podcast.mp3" controls>', '</audio>'], caption: 'audio: só o som', focus: [0] },
        pose: 'laptop',
      },
      {
        say: 'E não esqueça das legendas. Quem não escuta, ou está num lugar barulhento, depende delas.',
        board: {
          kind: 'compare',
          left: { title: 'Sem legenda', items: ['Quem não escuta fica de fora', 'Ruim em lugar barulhento'] },
          right: { title: 'Com legenda', items: ['Todo mundo entende', 'Ajuda até a aprender idiomas'] },
        },
        pose: 'think',
      },
      {
        say: 'Video, audio e controls. E sempre pense em quem vai assistir de um jeito diferente do seu.',
        board: { kind: 'points', items: ['video para vídeo', 'audio para som', 'controls para os botões'] },
        pose: 'thumbsUp',
      },
    ],
  },

  // ── CSS ─────────────────────────────────────────────────────────────────
  {
    id: 'css-grid',
    subject: 'css',
    kind: 'aula',
    title: 'Grade com grid',
    summary: 'Montar a página em linhas e colunas, como uma galeria.',
    scenes: [
      {
        say: 'O flex arruma itens numa linha. Quando você quer linhas e colunas ao mesmo tempo, como uma galeria de fotos, use o grid.',
        board: { kind: 'title', title: 'Grid', subtitle: 'Linhas e colunas' },
        pose: 'wave',
      },
      {
        say: 'Com display grid e três colunas iguais, cada item cai sozinho no seu lugar.',
        board: { kind: 'code', lang: 'css', lines: ['.galeria {', '  display: grid;', '  grid-template-columns: 1fr 1fr 1fr;', '  gap: 16px;', '}'], caption: 'Três colunas iguais', focus: [1, 2] },
        pose: 'point',
      },
      {
        say: 'O fr quer dizer uma fração do espaço livre. Três frações iguais: três colunas do mesmo tamanho.',
        board: { kind: 'fact', value: '1fr', label: 'Uma parte do espaço que sobra' },
        pose: 'think',
      },
      {
        say: 'E o gap é o espaço entre os itens. Nada de margem em cada foto.',
        board: {
          kind: 'compare',
          left: { title: 'flex', items: ['Uma direção', 'Ótimo para barras e menus'] },
          right: { title: 'grid', items: ['Linhas e colunas', 'Ótimo para galerias e painéis'] },
        },
        pose: 'laptop',
      },
      {
        say: 'Flex para uma linha, grid para a página inteira. Os dois juntos montam qualquer layout.',
        board: { kind: 'points', items: ['display: grid', 'colunas com fr', 'gap entre os itens'] },
        pose: 'thumbsUp',
      },
    ],
  },
  {
    id: 'css-movimento',
    subject: 'css',
    kind: 'aula',
    title: 'Movimento suave',
    summary: 'Botões que mudam de cor devagar, sem pular.',
    scenes: [
      {
        say: 'Já reparou que, nos bons apps, o botão muda de cor devagar quando você passa o mouse? Isso é o transition.',
        board: { kind: 'title', title: 'Movimento suave', subtitle: 'transition' },
        pose: 'wave',
      },
      {
        say: 'Você diz o que vai mudar e quanto tempo leva. Aqui, a cor de fundo, em dois décimos de segundo.',
        board: { kind: 'code', lang: 'css', lines: ['.botao {', '  background: #1f6feb;', '  transition: background 0.2s;', '}', '.botao:hover { background: #0b4fc4; }'], caption: 'Muda a cor em 0,2 s', focus: [2, 4] },
        pose: 'point',
      },
      {
        say: 'O hover é quando o mouse está em cima. A regra nova entra, e o transition faz a troca ficar suave.',
        board: { kind: 'flow', steps: ['Cor normal', 'Mouse em cima (hover)', 'A cor muda devagar', 'Mouse sai: volta devagar'] },
        pose: 'laptop',
      },
      {
        say: 'Pouco é mais. Movimento rápido e discreto ajuda; movimento demais cansa e atrapalha.',
        board: {
          kind: 'compare',
          left: { title: 'Bom', items: ['Rápido: até meio segundo', 'Mostra o que mudou'] },
          right: { title: 'Ruim', items: ['Lento e exagerado', 'Tudo se mexendo'] },
        },
        pose: 'think',
      },
      {
        say: 'E respeite quem pediu menos movimento no aparelho. Tem gente que passa mal com animação.',
        board: { kind: 'fact', value: '0.2s', label: 'Tempo bom para trocas de cor' },
        pose: 'thumbsUp',
      },
    ],
  },

  // ── SQL ─────────────────────────────────────────────────────────────────
  {
    id: 'sql-juntar',
    subject: 'sql',
    kind: 'aula',
    title: 'Juntar tabelas',
    summary: 'Ligar alunos às suas turmas com o JOIN.',
    scenes: [
      {
        say: 'Os dados costumam ficar em tabelas separadas. Uma de alunos, outra de turmas. Para juntar, existe o JOIN.',
        board: { kind: 'title', title: 'JOIN', subtitle: 'Ligar duas tabelas' },
        pose: 'wave',
      },
      {
        say: 'Cada aluno guarda o número da sua turma. Esse número é a ponte entre as duas tabelas.',
        board: { kind: 'flow', steps: ['alunos: Ana, turma 1', 'turma 1 é a ponte', 'turmas: 1 é o 9A', 'Resultado: Ana, 9A'] },
        pose: 'point',
      },
      {
        say: 'O JOIN diz qual tabela juntar, e o ON diz qual coluna liga uma na outra.',
        board: { kind: 'code', lang: 'sql', lines: ['SELECT alunos.nome, turmas.nome', 'FROM alunos', 'JOIN turmas ON alunos.turma_id = turmas.id;'], caption: 'O ON é a ponte', focus: [2] },
        pose: 'laptop',
      },
      {
        say: 'Por que não guardar tudo junto? Porque, se a turma mudar de nome, você muda num lugar só.',
        board: {
          kind: 'compare',
          left: { title: 'Tudo junto', items: ['Nome da turma repetido', 'Mudar dá um trabalhão'] },
          right: { title: 'Separado + JOIN', items: ['Cada coisa num lugar', 'Muda uma vez só'] },
        },
        pose: 'think',
      },
      {
        say: 'Tabelas separadas, ligadas por um número. É assim que lojas e redes sociais organizam tudo.',
        board: { kind: 'points', items: ['JOIN junta as tabelas', 'ON diz a ponte', 'Cada dado num lugar só'] },
        pose: 'thumbsUp',
      },
    ],
  },
  {
    id: 'sql-mudar',
    subject: 'sql',
    kind: 'aula',
    title: 'Inserir, mudar e apagar',
    summary: 'Mexer nos dados com cuidado, sem apagar a tabela inteira.',
    scenes: [
      {
        say: 'Até aqui, a gente só leu os dados. Agora vamos mexer neles: pôr, mudar e tirar.',
        board: { kind: 'title', title: 'Mexer nos dados', subtitle: 'INSERT, UPDATE, DELETE' },
        pose: 'wave',
      },
      {
        say: 'O INSERT põe uma linha nova. Você diz as colunas e depois os valores, na mesma ordem.',
        board: { kind: 'code', lang: 'sql', lines: ["INSERT INTO alunos (nome, nota)", "VALUES ('Bia', 8);"], caption: 'Uma linha nova', focus: [0, 1] },
        pose: 'point',
      },
      {
        say: 'O UPDATE muda um valor. E aqui mora o perigo: sem o WHERE, ele muda todas as linhas.',
        board: { kind: 'code', lang: 'sql', lines: ["UPDATE alunos SET nota = 9", "WHERE nome = 'Bia';"], caption: 'O WHERE escolhe quem muda', focus: [1] },
        pose: 'laptop',
        face: 'curious',
      },
      {
        say: 'O DELETE apaga. Mesma regra: sempre com WHERE. Antes de apagar, rode um SELECT com o mesmo filtro e confira.',
        board: { kind: 'flow', title: 'Antes de apagar', steps: ['Escrever o WHERE', 'Rodar um SELECT com ele', 'Conferir as linhas', 'Só então o DELETE'] },
        pose: 'think',
      },
      {
        say: 'Pôr, mudar e tirar. E nunca esqueça do WHERE. Esse esquecimento já derrubou muito sistema por aí.',
        board: { kind: 'fact', value: 'WHERE', label: 'Sem ele, muda ou apaga tudo' },
        pose: 'thumbsUp',
      },
    ],
  },
];
