/**
 * Mais videoaulas: a segunda e a terceira aula de cada matéria, e mais uma curiosidade.
 * Mesmas regras de content/videoLessons.ts (fala curta, sem símbolos de código na fala).
 */
import type { VideoLesson } from './videoLessons';

export const moreVideoLessons: VideoLesson[] = [
  // ── Python ──────────────────────────────────────────────────────────────
  {
    id: 'python-listas',
    subject: 'python',
    kind: 'aula',
    title: 'Listas e repetições',
    summary: 'Guardar várias coisas numa variável só e repetir sem copiar código.',
    scenes: [
      {
        say: 'E se você quiser guardar as notas da turma inteira? Uma variável para cada aluno não dá. Para isso existe a lista.',
        board: { kind: 'title', title: 'Listas', subtitle: 'Várias coisas numa variável só' },
        pose: 'wave',
      },
      {
        say: 'A lista vem entre colchetes, com os itens separados por vírgula. E a contagem começa do zero, não do um.',
        board: { kind: 'code', lang: 'python', lines: ['notas = [7, 9, 5, 10]', 'print(notas[0])  # 7', 'print(len(notas))  # 4'], caption: 'O primeiro item é o de número zero' },
        pose: 'point',
        face: 'curious',
      },
      {
        say: 'Para pôr mais um item no fim, use o append. A lista cresce sozinha.',
        board: { kind: 'code', lang: 'python', lines: ['notas.append(8)', 'print(notas)  # [7, 9, 5, 10, 8]'], caption: 'append acrescenta no fim' },
        pose: 'laptop',
      },
      {
        say: 'Agora o melhor: o for passa por cada item da lista, um de cada vez. Você escreve uma vez, e ele repete para todos.',
        board: { kind: 'code', lang: 'python', lines: ['for nota in notas:', '    if nota >= 7:', '        print(nota, "passou")'], caption: 'Uma volta para cada nota' },
        pose: 'point',
      },
      {
        say: 'Lista guarda, for repete. Juntos, eles fazem em três linhas o que levaria cem. Bora praticar!',
        board: { kind: 'points', title: 'Para lembrar', items: ['Lista entre colchetes', 'Conta a partir do zero', 'append põe no fim', 'for passa por cada item'] },
        pose: 'celebrate',
      },
    ],
  },
  {
    id: 'python-funcoes',
    subject: 'python',
    kind: 'aula',
    title: 'Funções',
    summary: 'Dar nome a um pedaço de código e usar quantas vezes quiser.',
    scenes: [
      {
        say: 'Já reparou que a gente repete algumas tarefas toda hora? No código, a função resolve isso.',
        board: { kind: 'title', title: 'Funções', subtitle: 'Um nome para um pedaço de código' },
        pose: 'wave',
      },
      {
        say: 'Você cria a função com a palavra def, dá um nome e diz o que ela recebe entre parênteses.',
        board: { kind: 'code', lang: 'python', lines: ['def saudar(nome):', '    print("Oi,", nome)'], caption: 'def cria a função' },
        pose: 'point',
      },
      {
        say: 'Depois é só chamar pelo nome, quantas vezes quiser, com valores diferentes.',
        board: { kind: 'code', lang: 'python', lines: ['saudar("Ana")  # Oi, Ana', 'saudar("Leo")  # Oi, Leo'], caption: 'Escreveu uma vez, usou duas' },
        pose: 'laptop',
      },
      {
        say: 'E a função pode devolver um resultado com o return. Aí você guarda esse valor numa variável.',
        board: { kind: 'code', lang: 'python', lines: ['def media(a, b):', '    return (a + b) / 2', '', 'nota = media(8, 6)  # 7.0'], caption: 'return devolve o resultado' },
        pose: 'think',
        face: 'curious',
      },
      {
        say: 'Resumindo: def cria, o nome chama, e o return devolve. Código organizado é código que dá para reaproveitar.',
        board: { kind: 'points', title: 'Para lembrar', items: ['def cria a função', 'Chame pelo nome', 'return devolve um valor'] },
        pose: 'thumbsUp',
      },
    ],
  },
  {
    id: 'python-voar',
    subject: 'python',
    kind: 'curiosidade',
    title: 'O comando que faz voar',
    summary: 'Uma piada escondida no Python que abre um quadrinho famoso.',
    scenes: [
      {
        say: 'Sabia que o Python tem um comando para voar? É sério. Quer dizer, quase sério.',
        board: { kind: 'title', title: 'Python voa?', subtitle: 'Curiosidade' },
        pose: 'think',
        face: 'curious',
      },
      {
        say: 'Se você escrever import antigravity, o Python abre o navegador num quadrinho sobre como o Python é tão fácil que parece voar.',
        board: { kind: 'code', lang: 'python', lines: ['import antigravity', '# abre um quadrinho no navegador'], caption: 'Uma piada dos criadores' },
        pose: 'laptop',
        face: 'joy',
      },
      {
        say: 'Esses segredinhos se chamam easter eggs, como os ovos de Páscoa escondidos. Programadores adoram esconder surpresas assim.',
        board: { kind: 'fact', value: 'Easter egg', label: 'Surpresa escondida num programa' },
        pose: 'thumbsUp',
      },
    ],
  },

  // ── JavaScript ──────────────────────────────────────────────────────────
  {
    id: 'javascript-decisoes',
    subject: 'javascript',
    kind: 'aula',
    title: 'Decisões e listas',
    summary: 'O if escolhe o caminho; o array guarda vários valores.',
    scenes: [
      {
        say: 'Todo jogo e todo site precisam tomar decisões. Acertou a senha? Entra. Errou? Tenta de novo.',
        board: { kind: 'title', title: 'Decisões', subtitle: 'if e else no JavaScript' },
        pose: 'wave',
      },
      {
        say: 'O if testa uma condição entre parênteses. Se for verdade, roda o que está entre as chaves. Se não, vai para o else.',
        board: {
          kind: 'code',
          lang: 'javascript',
          lines: ['if (pontos >= 100) {', '  console.log("Subiu de nível!");', '} else {', '  console.log("Continue jogando");', '}'],
          caption: 'Um caminho ou outro',
        },
        pose: 'point',
      },
      {
        say: 'Para comparar, use três iguais. Com três, o JavaScript confere o valor e também o tipo, e evita surpresas.',
        board: { kind: 'code', lang: 'javascript', lines: ['5 === 5    // true', '5 === "5"  // false: número e texto'], caption: 'Prefira sempre ===' },
        pose: 'think',
        face: 'curious',
      },
      {
        say: 'E a lista, que no JavaScript se chama array, guarda vários valores em ordem. O push põe mais um no fim.',
        board: { kind: 'code', lang: 'javascript', lines: ['const frutas = ["maçã", "uva"];', 'frutas.push("manga");', 'console.log(frutas.length); // 3'], caption: 'Array: uma lista em ordem' },
        pose: 'laptop',
      },
      {
        say: 'Com if você decide, com array você guarda. Já dá para fazer um placar de verdade!',
        board: { kind: 'points', title: 'Para lembrar', items: ['if e else escolhem o caminho', 'Compare com ===', 'Array guarda uma lista', 'push põe no fim'] },
        pose: 'celebrate',
      },
    ],
  },
  {
    id: 'javascript-cliques',
    subject: 'javascript',
    kind: 'aula',
    title: 'Funções e cliques',
    summary: 'Como o site responde quando você toca num botão.',
    scenes: [
      {
        say: 'Quando você toca num botão e algo acontece na página, quem fez isso foi o JavaScript. Vamos ver como.',
        board: { kind: 'title', title: 'Cliques', subtitle: 'O site respondendo a você' },
        pose: 'wave',
      },
      {
        say: 'Primeiro, uma função: um bloco de código com nome, que só roda quando alguém chama.',
        board: {
          kind: 'code',
          lang: 'javascript',
          lines: ['function curtir() {', '  curtidas = curtidas + 1;', '  contador.textContent = curtidas;', '}'],
          caption: 'A função soma uma curtida',
        },
        pose: 'point',
      },
      {
        say: 'Depois, a gente pega o botão da página e pede para ele chamar a função a cada clique. Isso se chama ouvir um evento.',
        board: {
          kind: 'code',
          lang: 'javascript',
          lines: ['const botao = document.querySelector("#curtir");', 'botao.addEventListener("click", curtir);'],
          caption: 'Clicou, a função roda',
        },
        pose: 'laptop',
      },
      {
        say: 'Clique, toque, tecla apertada, página carregada. Tudo isso é evento, e o JavaScript pode reagir a cada um.',
        board: { kind: 'points', title: 'Eventos comuns', items: ['click: clique ou toque', 'keydown: tecla apertada', 'input: texto digitado', 'load: página carregou'] },
        pose: 'think',
      },
      {
        say: 'Função mais evento é a receita de qualquer site interativo. Agora você sabe o segredo do botão de curtir.',
        board: { kind: 'title', title: 'Função + evento', subtitle: 'O site ganha vida' },
        pose: 'celebrate',
        face: 'joy',
      },
    ],
  },
  {
    id: 'javascript-java',
    subject: 'javascript',
    kind: 'curiosidade',
    title: 'Java não é JavaScript',
    summary: 'Nomes parecidos, linguagens diferentes. A culpa foi do marketing.',
    scenes: [
      {
        say: 'Java e JavaScript são a mesma coisa? Não! São tão diferentes quanto carro e carpete.',
        board: { kind: 'title', title: 'Java ou JavaScript?', subtitle: 'Curiosidade' },
        pose: 'think',
        face: 'curious',
      },
      {
        say: 'O JavaScript nasceu em 1995 com outro nome, Mocha. Depois virou LiveScript.',
        board: { kind: 'points', title: 'Os nomes', items: ['Mocha', 'LiveScript', 'JavaScript'] },
        pose: 'point',
      },
      {
        say: 'Na época, o Java era a linguagem da moda. Então trocaram o nome para JavaScript, para pegar carona na fama. Foi marketing puro.',
        board: { kind: 'fact', value: '1995', label: 'O ano da troca de nome' },
        pose: 'laptop',
        face: 'wink',
      },
      {
        say: 'Hoje o nome oficial do padrão é ECMAScript. Mas todo mundo continua falando JavaScript mesmo.',
        board: { kind: 'title', title: 'ECMAScript', subtitle: 'O nome do padrão' },
        pose: 'thumbsUp',
      },
    ],
  },

  // ── TypeScript ──────────────────────────────────────────────────────────
  {
    id: 'typescript-objetos',
    subject: 'typescript',
    kind: 'aula',
    title: 'O formato dos objetos',
    summary: 'Dizer quais campos um objeto tem, e deixar o editor conferir.',
    scenes: [
      {
        say: 'Um aluno tem nome, idade e turma. Em TypeScript, você descreve esse formato uma vez e usa em todo lugar.',
        board: { kind: 'title', title: 'Tipos de objetos', subtitle: 'O formato dos dados' },
        pose: 'wave',
      },
      {
        say: 'Com a palavra type, você dá um nome ao formato e diz o tipo de cada campo.',
        board: { kind: 'code', lang: 'typescript', lines: ['type Aluno = {', '  nome: string;', '  idade: number;', '  turma: string;', '};'], caption: 'O formato de um aluno' },
        pose: 'point',
      },
      {
        say: 'Se faltar um campo, ou se um campo vier com o tipo errado, o editor avisa na hora. Antes de o programa rodar.',
        board: {
          kind: 'code',
          lang: 'typescript',
          lines: ['const ana: Aluno = {', '  nome: "Ana",', '  idade: "15", // erro: era número', '};  // erro: faltou turma'],
          caption: 'Dois erros pegos antes de rodar',
        },
        pose: 'think',
        face: 'curious',
      },
      {
        say: 'O ponto de interrogação deixa um campo opcional. Ele pode estar ali, ou não.',
        board: { kind: 'code', lang: 'typescript', lines: ['type Aluno = {', '  nome: string;', '  apelido?: string; // opcional', '};'], caption: '? quer dizer opcional' },
        pose: 'laptop',
      },
      {
        say: 'Descrever o formato dos dados é como fazer a planta de uma casa: dá trabalho no começo e evita muita dor de cabeça depois.',
        board: { kind: 'points', title: 'Para lembrar', items: ['type dá nome a um formato', 'O editor confere os campos', '? deixa o campo opcional'] },
        pose: 'thumbsUp',
      },
    ],
  },
  {
    id: 'typescript-uniao',
    subject: 'typescript',
    kind: 'aula',
    title: 'Listas e escolhas',
    summary: 'Tipar listas e limitar um valor a poucas opções certas.',
    scenes: [
      {
        say: 'Hoje são dois truques do TypeScript: tipar listas e criar um tipo que só aceita algumas opções.',
        board: { kind: 'title', title: 'Listas e escolhas', subtitle: 'TypeScript' },
        pose: 'wave',
      },
      {
        say: 'Para dizer que é uma lista, coloque colchetes depois do tipo. Aí só entra item daquele tipo.',
        board: { kind: 'code', lang: 'typescript', lines: ['const notas: number[] = [7, 9, 10];', 'notas.push("dez"); // erro: só números'], caption: 'Uma lista só de números' },
        pose: 'point',
      },
      {
        say: 'E com a barra em pé você cria uma escolha. O pagamento pode ser pix, cartão ou boleto, e mais nada.',
        board: {
          kind: 'code',
          lang: 'typescript',
          lines: ['type Pagamento = "pix" | "cartao" | "boleto";', '', 'let forma: Pagamento = "pix";', 'forma = "cheque"; // erro: fora da lista'],
          caption: 'Só três valores valem',
        },
        pose: 'laptop',
      },
      {
        say: 'Isso se chama união de tipos. O editor até sugere as opções enquanto você digita, e os erros de digitação somem.',
        board: { kind: 'fact', value: 'A | B | C', label: 'União: um entre poucos valores' },
        pose: 'think',
        face: 'curious',
      },
      {
        say: 'Lista tipada e união de tipos. Com esses dois, seus programas ficam bem mais difíceis de quebrar.',
        board: { kind: 'points', title: 'Para lembrar', items: ['tipo[] é uma lista', '| cria uma escolha', 'O editor sugere as opções'] },
        pose: 'celebrate',
      },
    ],
  },
  {
    id: 'typescript-go',
    subject: 'typescript',
    kind: 'curiosidade',
    title: 'Reescrito em outra linguagem',
    summary: 'Para ficar mais rápido, o TypeScript foi buscar ajuda no Go.',
    scenes: [
      {
        say: 'O programa que confere o seu código TypeScript foi escrito em quê? Em TypeScript mesmo.',
        board: { kind: 'title', title: 'Quem confere o conferente?', subtitle: 'Curiosidade' },
        pose: 'think',
        face: 'curious',
      },
      {
        say: 'Mas em projetos gigantes, a conferência ficava lenta. Então, em 2025, a Microsoft anunciou que ia reescrever esse programa na linguagem Go.',
        board: { kind: 'fact', value: 'Go', label: 'A linguagem escolhida para a nova versão' },
        pose: 'laptop',
      },
      {
        say: 'A promessa era ficar perto de dez vezes mais rápido. Escolher a ferramenta certa para cada trabalho também é coisa de programador.',
        board: { kind: 'fact', value: '10x', label: 'Mais rápido, segundo o anúncio' },
        pose: 'thumbsUp',
        face: 'joy',
      },
    ],
  },

  // ── HTML ────────────────────────────────────────────────────────────────
  {
    id: 'html-estrutura',
    subject: 'html',
    kind: 'aula',
    title: 'Listas e estrutura',
    summary: 'Organizar a página em partes: cabeçalho, conteúdo, rodapé e listas.',
    scenes: [
      {
        say: 'Uma página bem feita é organizada como um caderno: tem cabeçalho, o conteúdo e o fim.',
        board: { kind: 'title', title: 'Estrutura', subtitle: 'As partes de uma página' },
        pose: 'wave',
      },
      {
        say: 'Cada parte tem a sua etiqueta: header no topo, main para o conteúdo principal e footer no rodapé.',
        board: {
          kind: 'code',
          lang: 'html',
          lines: ['<header>Meu blog</header>', '<main>', '  <h1>Meu primeiro post</h1>', '</main>', '<footer>Feito por Ana</footer>'],
          caption: 'Topo, meio e fim',
        },
        pose: 'point',
      },
      {
        say: 'Para listas, use ul, e cada item vai dentro de um li. O navegador coloca as bolinhas sozinho.',
        board: { kind: 'code', lang: 'html', lines: ['<ul>', '  <li>Arroz</li>', '  <li>Feijão</li>', '  <li>Ovo</li>', '</ul>'], caption: 'Uma lista com bolinhas' },
        pose: 'laptop',
      },
      {
        say: 'Quer números em vez de bolinhas? Troque ul por ol. Ótimo para um passo a passo.',
        board: { kind: 'code', lang: 'html', lines: ['<ol>', '  <li>Lave as mãos</li>', '  <li>Separe os ingredientes</li>', '</ol>'], caption: 'ol numera os itens' },
        pose: 'think',
      },
      {
        say: 'Usar a etiqueta certa ajuda os buscadores a entender o seu site e ajuda quem usa leitor de tela. Estrutura importa!',
        board: { kind: 'points', title: 'Para lembrar', items: ['header, main e footer', 'ul: lista com bolinhas', 'ol: lista numerada', 'li: cada item'] },
        pose: 'celebrate',
      },
    ],
  },
  {
    id: 'html-formularios',
    subject: 'html',
    kind: 'aula',
    title: 'Formulários',
    summary: 'Campos, rótulos e botões: como a página recebe o que você digita.',
    scenes: [
      {
        say: 'Cadastro, busca, login, comentário. Toda vez que você digita num site, está usando um formulário.',
        board: { kind: 'title', title: 'Formulários', subtitle: 'A página ouvindo você' },
        pose: 'wave',
      },
      {
        say: 'O formulário fica dentro da etiqueta form. Cada campo de digitar é um input.',
        board: { kind: 'code', lang: 'html', lines: ['<form>', '  <input type="text">', '  <button>Enviar</button>', '</form>'], caption: 'Um campo e um botão' },
        pose: 'point',
      },
      {
        say: 'O type muda o campo. Com email, o celular mostra o teclado com arroba. Com password, as letras viram bolinhas.',
        board: { kind: 'code', lang: 'html', lines: ['<input type="email">', '<input type="password">', '<input type="number">'], caption: 'Um tipo para cada dado' },
        pose: 'laptop',
      },
      {
        say: 'E todo campo precisa de um rótulo, o label. Ele diz o que é para digitar, e o leitor de tela lê esse nome em voz alta.',
        board: { kind: 'code', lang: 'html', lines: ['<label for="nome">Seu nome</label>', '<input id="nome" type="text">'], caption: 'label liga o nome ao campo' },
        pose: 'think',
        face: 'curious',
      },
      {
        say: 'Form, input, label e button. Com essas quatro etiquetas você já monta uma tela de cadastro inteira.',
        board: { kind: 'points', title: 'Para lembrar', items: ['form envolve tudo', 'input recebe o texto', 'type muda o teclado', 'label diz o que é o campo'] },
        pose: 'thumbsUp',
      },
    ],
  },
  {
    id: 'html-alt',
    subject: 'html',
    kind: 'curiosidade',
    title: 'Sites que falam',
    summary: 'Como pessoas cegas usam a internet, e o detalhe do HTML que ajuda.',
    scenes: [
      {
        say: 'Como uma pessoa cega navega na internet? Com um leitor de tela, um programa que lê a página em voz alta.',
        board: { kind: 'title', title: 'Leitor de tela', subtitle: 'Curiosidade' },
        pose: 'think',
      },
      {
        say: 'Só que o leitor não enxerga imagens. Ele lê o texto que está no alt da imagem, se alguém escreveu.',
        board: { kind: 'code', lang: 'html', lines: ['<img src="gato.jpg" alt="Gato laranja dormindo no sofá">'], caption: 'O alt descreve a imagem' },
        pose: 'point',
      },
      {
        say: 'Sem o alt, a pessoa fica sem saber o que tem ali. Um texto curto já faz toda a diferença.',
        board: { kind: 'points', title: 'Um bom alt', items: ['Diz o que a imagem mostra', 'É curto e direto', 'Não começa com "imagem de"'] },
        pose: 'laptop',
      },
      {
        say: 'Fazer sites que todo mundo consegue usar tem nome: acessibilidade. E começa nesses detalhes.',
        board: { kind: 'title', title: 'Acessibilidade', subtitle: 'Internet para todo mundo' },
        pose: 'thumbsUp',
        face: 'joy',
      },
    ],
  },

  // ── CSS ─────────────────────────────────────────────────────────────────
  {
    id: 'css-caixas',
    subject: 'css',
    kind: 'aula',
    title: 'Tudo é uma caixa',
    summary: 'Espaço de dentro, borda e espaço de fora: o modelo de caixa.',
    scenes: [
      {
        say: 'Aqui vai um segredo do CSS: tudo na página é uma caixa. Títulos, botões, imagens. Tudo.',
        board: { kind: 'title', title: 'O modelo de caixa', subtitle: 'Tudo é uma caixa' },
        pose: 'wave',
      },
      {
        say: 'Toda caixa tem três camadas em volta do conteúdo: o padding, que é o espaço de dentro, a borda, e a margin, que é o espaço de fora.',
        board: { kind: 'points', title: 'De dentro para fora', items: ['Conteúdo', 'padding: espaço de dentro', 'border: a borda', 'margin: espaço de fora'] },
        pose: 'point',
      },
      {
        say: 'Olha um botão. O padding deixa o texto respirar, a borda desenha o contorno e a margin afasta ele dos vizinhos.',
        board: { kind: 'code', lang: 'css', lines: ['.botao {', '  padding: 12px 24px;', '  border: 2px solid black;', '  margin: 16px;', '}'], caption: 'As três camadas num botão' },
        pose: 'laptop',
      },
      {
        say: 'Uma dica de quem já sofreu: use box-sizing border-box. Assim, a largura que você escolhe já inclui o padding e a borda.',
        board: { kind: 'code', lang: 'css', lines: ['* {', '  box-sizing: border-box;', '}'], caption: 'A largura fica do jeito que você pediu' },
        pose: 'think',
        face: 'wink',
      },
      {
        say: 'Quando algo estiver fora do lugar, pense em caixas. Quase sempre é um padding ou uma margin a mais.',
        board: { kind: 'points', title: 'Para lembrar', items: ['Tudo é uma caixa', 'padding: dentro', 'margin: fora', 'border-box facilita'] },
        pose: 'thumbsUp',
      },
    ],
  },
  {
    id: 'css-responsivo',
    subject: 'css',
    kind: 'aula',
    title: 'Telas de todos os tamanhos',
    summary: 'O mesmo site no celular e no computador: design responsivo.',
    scenes: [
      {
        say: 'O mesmo site abre no celular, no tablet e no computador. Como ele se ajeita em cada tela? Com design responsivo.',
        board: { kind: 'title', title: 'Responsivo', subtitle: 'Um site, várias telas' },
        pose: 'wave',
      },
      {
        say: 'A ideia é começar pelo celular. Os itens ficam um embaixo do outro, ocupando a largura toda.',
        board: { kind: 'code', lang: 'css', lines: ['.cards {', '  display: flex;', '  flex-direction: column;', '  gap: 16px;', '}'], caption: 'No celular: em coluna' },
        pose: 'point',
      },
      {
        say: 'Depois, o media dá uma regra só para telas largas. Se a tela tiver pelo menos 768 pixels, os cards ficam lado a lado.',
        board: { kind: 'code', lang: 'css', lines: ['@media (min-width: 768px) {', '  .cards {', '    flex-direction: row;', '  }', '}'], caption: 'Tela larga: lado a lado' },
        pose: 'laptop',
      },
      {
        say: 'Outra dica: em vez de medidas fixas, use porcentagens e larguras máximas. Assim nada vaza para fora da tela.',
        board: { kind: 'code', lang: 'css', lines: ['img {', '  max-width: 100%;', '}'], caption: 'A imagem nunca passa da tela' },
        pose: 'think',
      },
      {
        say: 'Hoje, muita gente entra na internet só pelo celular. Por isso, pensar no celular primeiro não é luxo, é o básico.',
        board: { kind: 'points', title: 'Para lembrar', items: ['Comece pelo celular', '@media para telas largas', 'max-width: 100% nas imagens'] },
        pose: 'celebrate',
      },
    ],
  },
  {
    id: 'css-centralizar',
    subject: 'css',
    kind: 'curiosidade',
    title: 'O meme de centralizar',
    summary: 'Por que centralizar uma caixa virou piada, e como é fácil hoje.',
    scenes: [
      {
        say: 'Durante anos, uma piada rodou entre programadores: ninguém sabe centralizar uma caixa no CSS.',
        board: { kind: 'title', title: 'Centralizar uma div', subtitle: 'Curiosidade' },
        pose: 'think',
        face: 'curious',
      },
      {
        say: 'Antigamente era difícil mesmo. Cada um tinha um truque diferente, com margens negativas e contas malucas.',
        board: { kind: 'points', title: 'Os truques de antigamente', items: ['Tabelas', 'Margens negativas', 'Contas de metade da largura'] },
        pose: 'point',
      },
      {
        say: 'Hoje é simples. Com flex, você centraliza na horizontal e na vertical com três linhas.',
        board: { kind: 'code', lang: 'css', lines: ['.pai {', '  display: flex;', '  justify-content: center;', '  align-items: center;', '}'], caption: 'Centro na horizontal e na vertical' },
        pose: 'laptop',
        face: 'joy',
      },
      {
        say: 'Moral da história: as linguagens evoluem. O que era difícil ontem pode ser fácil hoje.',
        board: { kind: 'title', title: 'Problema resolvido', subtitle: 'Obrigado, flexbox' },
        pose: 'thumbsUp',
      },
    ],
  },

  // ── SQL ─────────────────────────────────────────────────────────────────
  {
    id: 'sql-ordenar',
    subject: 'sql',
    kind: 'aula',
    title: 'Ordenar e limitar',
    summary: 'Montar um ranking: do maior para o menor, só os primeiros.',
    scenes: [
      {
        say: 'Bora montar o ranking da turma? Para isso, o SQL precisa ordenar os resultados.',
        board: { kind: 'title', title: 'Ranking', subtitle: 'ORDER BY e LIMIT' },
        pose: 'wave',
      },
      {
        say: 'O ORDER BY ordena pela coluna que você escolher. Do menor para o maior, se você não disser nada.',
        board: { kind: 'code', lang: 'sql', lines: ['SELECT nome, pontos', 'FROM alunos', 'ORDER BY pontos;'], caption: 'Do menor para o maior' },
        pose: 'point',
      },
      {
        say: 'Para um ranking, a gente quer o contrário: do maior para o menor. É só colocar DESC no fim.',
        board: { kind: 'code', lang: 'sql', lines: ['SELECT nome, pontos', 'FROM alunos', 'ORDER BY pontos DESC;'], caption: 'DESC: do maior para o menor' },
        pose: 'laptop',
      },
      {
        say: 'E o LIMIT corta a lista. Com LIMIT três, você fica só com o pódio.',
        board: { kind: 'code', lang: 'sql', lines: ['SELECT nome, pontos', 'FROM alunos', 'ORDER BY pontos DESC', 'LIMIT 3;'], caption: 'Só os três primeiros' },
        pose: 'think',
        face: 'curious',
      },
      {
        say: 'Ordenar e limitar: é assim que funcionam os rankings, os mais vendidos e os mais vistos que você vê por aí.',
        board: { kind: 'points', title: 'Para lembrar', items: ['ORDER BY ordena', 'DESC inverte a ordem', 'LIMIT corta a lista'] },
        pose: 'celebrate',
      },
    ],
  },
  {
    id: 'sql-contar',
    subject: 'sql',
    kind: 'aula',
    title: 'Contar e somar',
    summary: 'Perguntas de resumo: quantos são, qual é o total e qual é a média.',
    scenes: [
      {
        say: 'Às vezes você não quer ver cada linha, quer um resumo. Quantos alunos? Qual a média da turma?',
        board: { kind: 'title', title: 'Resumos', subtitle: 'COUNT, SUM e AVG' },
        pose: 'wave',
      },
      {
        say: 'O COUNT conta as linhas. Junto com o WHERE, ele conta só as que passam no filtro.',
        board: { kind: 'code', lang: 'sql', lines: ['SELECT COUNT(*)', 'FROM alunos', 'WHERE nota >= 7;'], caption: 'Quantos passaram' },
        pose: 'point',
      },
      {
        say: 'O SUM soma uma coluna inteira, e o AVG calcula a média. É uma conta que ia levar um tempão na mão.',
        board: { kind: 'code', lang: 'sql', lines: ['SELECT SUM(valor) FROM vendas;', 'SELECT AVG(nota) FROM alunos;'], caption: 'Total e média' },
        pose: 'laptop',
      },
      {
        say: 'E o GROUP BY faz o resumo por grupo. Por exemplo, a média de cada turma, numa pergunta só.',
        board: { kind: 'code', lang: 'sql', lines: ['SELECT turma, AVG(nota)', 'FROM alunos', 'GROUP BY turma;'], caption: 'Uma média para cada turma' },
        pose: 'think',
        face: 'curious',
      },
      {
        say: 'Contar, somar e tirar média. É isso que está por trás de todo gráfico e de todo relatório de empresa.',
        board: { kind: 'points', title: 'Para lembrar', items: ['COUNT conta', 'SUM soma', 'AVG tira a média', 'GROUP BY separa em grupos'] },
        pose: 'thumbsUp',
      },
    ],
  },
  {
    id: 'sql-nome-perigoso',
    subject: 'sql',
    kind: 'curiosidade',
    title: 'O nome que apagou a escola',
    summary: 'Um quadrinho famoso que ensina o maior cuidado com SQL.',
    scenes: [
      {
        say: 'Tem um quadrinho famoso entre programadores. A escola liga para uma mãe: o sistema apagou a lista de alunos!',
        board: { kind: 'title', title: 'O aluno perigoso', subtitle: 'Curiosidade' },
        pose: 'think',
        face: 'curious',
      },
      {
        say: 'O motivo? O nome do filho tinha um comando de SQL escondido, que mandava apagar a tabela. E o sistema obedeceu.',
        board: { kind: 'code', lang: 'sql', lines: ['-- o nome digitado no cadastro:', "Roberto'); DROP TABLE alunos;--"], caption: 'Um nome com um comando dentro' },
        pose: 'point',
      },
      {
        say: 'Isso tem nome: injeção de SQL. Acontece quando o sistema junta o que a pessoa digitou direto no comando.',
        board: { kind: 'fact', value: 'SQL injection', label: 'Um dos ataques mais conhecidos' },
        pose: 'laptop',
      },
      {
        say: 'A proteção é usar consultas com parâmetros: o banco trata o que foi digitado só como texto, nunca como comando.',
        board: { kind: 'code', lang: 'sql', lines: ['SELECT * FROM alunos', 'WHERE nome = ?;  -- o valor vai separado'], caption: 'O ? recebe o valor com segurança' },
        pose: 'thumbsUp',
        face: 'joy',
      },
    ],
  },
];
