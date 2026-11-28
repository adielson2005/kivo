/** Episódios de HTML, CSS e SQL (ver content/episodes.ts). */
import { code, type EpisodePlan } from './episodeKit';

export const webEpisodes: Record<string, EpisodePlan> = {
  // ── HTML ────────────────────────────────────────────────────────────────
  'html-aula': {
    hook: 'Abra qualquer site do mundo e peça para ver o código. A primeira coisa que aparece é HTML. Todo site, sem exceção.',
    idea: 'O que é HTML',
    practice: {
      title: 'A sua primeira página',
      scenes: [
        {
          say: 'Toda página começa com a mesma estrutura. O head guarda informações, como o título da aba. O body guarda o que aparece na tela.',
          board: code('html', ['<!doctype html>', '<html>', '  <head><title>Meu site</title></head>', '  <body>', '  </body>', '</html>'], 'O esqueleto de toda página', [2, 3]),
          pose: 'laptop',
        },
        {
          say: 'Dentro do body, um título com h1 e um parágrafo com p.',
          board: code('html', ['<body>', '  <h1>Oi, eu sou a Ana</h1>', '  <p>Gosto de jogos e de desenhar.</p>', '</body>'], 'Título e parágrafo', [1, 2]),
          pose: 'point',
        },
        {
          say: 'Agora um link para outra página, e uma imagem com o texto alternativo.',
          board: code('html', ['<a href="jogos.html">Meus jogos</a>', '<img src="gato.png" alt="Meu gato dormindo">'], 'Link e imagem'),
          pose: 'think',
        },
        {
          say: 'Salve o arquivo como index ponto html e abra no navegador. Pronto: a sua primeira página aparece na tela.',
          board: { kind: 'flow', steps: ['Escreve o HTML', 'Salva o arquivo', 'Abre no navegador', 'A página aparece'] },
          pose: 'celebrate',
          face: 'joy',
        },
      ],
    },
    mistake: {
      say: 'Erro comum: esquecer de fechar uma tag. O navegador tenta adivinhar onde ela termina, e partes da página vão parar no lugar errado.',
      board: { kind: 'compare', left: { title: 'Sem fechar', items: ['<p>Primeiro', '<p>Segundo'] }, right: { title: 'Fechado', items: ['<p>Primeiro</p>', '<p>Segundo</p>'] } },
      pose: 'think',
      face: 'curious',
    },
    real: {
      say: 'Notícias, lojas, redes sociais e até muitos e-mails que você recebe são montados com HTML. E vários apps de celular também mostram telas feitas com ele.',
      board: { kind: 'points', title: 'HTML está em', items: ['Sites de notícias', 'Lojas online', 'E-mails', 'Telas de apps'] },
      pose: 'laptop',
    },
    tip: {
      say: 'Dica profissional: no navegador do computador, clique com o botão direito e escolha inspecionar. Você vê o HTML de qualquer site e aprende muito com isso.',
      board: { kind: 'title', title: 'Botão direito → Inspecionar', subtitle: 'O raio X de qualquer site' },
      pose: 'thumbsUp',
    },
  },
  'html-estrutura': {
    hook: 'Por que alguns sites aparecem primeiro na busca, e outros ninguém encontra? Um dos segredos está nas etiquetas que você vai ver agora.',
    idea: 'Listas e estrutura',
    practice: {
      title: 'A página de uma receita',
      scenes: [
        {
          say: 'Vamos montar a página de uma receita. No topo, o header, com o nome do site.',
          board: code('html', ['<header>', '  <p>Cozinha do Kivo</p>', '</header>'], 'O topo da página'),
          pose: 'laptop',
        },
        {
          say: 'No main, o título da receita, e os ingredientes numa lista com bolinhas.',
          board: code('html', ['<main>', '  <h1>Bolo de cenoura</h1>', '  <ul>', '    <li>3 cenouras</li>', '    <li>2 xícaras de farinha</li>', '  </ul>'], 'ul: lista sem ordem', [2]),
          pose: 'point',
        },
        {
          say: 'O modo de preparo tem ordem certa, então usamos a lista numerada.',
          board: code('html', ['  <ol>', '    <li>Bata as cenouras</li>', '    <li>Misture a farinha</li>', '    <li>Asse por 40 minutos</li>', '  </ol>', '</main>'], 'ol: a ordem importa', [0]),
          pose: 'think',
        },
        {
          say: 'E no footer, quem escreveu. Cada parte com a sua etiqueta, e qualquer leitor entende a página.',
          board: { kind: 'flow', steps: ['header: topo', 'main: o conteúdo', 'footer: rodapé'] },
          pose: 'celebrate',
        },
      ],
    },
    mistake: {
      say: 'Erro comum: fazer tudo com div. A div não diz nada sobre o conteúdo. Para o buscador e para o leitor de tela, a página vira uma caixa sem nome.',
      board: { kind: 'compare', left: { title: 'Sem significado', items: ['<div class="topo">', '<div class="conteudo">'] }, right: { title: 'Com significado', items: ['<header>', '<main>'] } },
      pose: 'think',
      face: 'curious',
    },
    real: {
      say: 'Os buscadores leem essas etiquetas para entender qual é o assunto principal. Quem estrutura bem a página tem mais chance de ser encontrado.',
      board: { kind: 'flow', steps: ['Buscador lê o HTML', 'Entende o assunto', 'Mostra nos resultados', 'Pessoas encontram'] },
      pose: 'laptop',
    },
    tip: {
      say: 'Dica profissional: um só h1 por página, e os títulos em ordem. O h2 fica dentro do h1, e o h3 dentro do h2. É o índice do seu conteúdo.',
      board: code('html', ['<h1>Receitas</h1>', '  <h2>Bolos</h2>', '    <h3>Bolo de cenoura</h3>'], 'Títulos em ordem'),
      pose: 'thumbsUp',
    },
  },
  'html-tabelas': {
    hook: 'Tabela do campeonato, horário de ônibus, extrato do banco. Quando os dados têm linhas e colunas, o HTML tem a etiqueta certa.',
    idea: 'Tabelas de dados',
    practice: {
      title: 'A tabela do campeonato',
      scenes: [
        {
          say: 'Vamos montar a tabela do campeonato. A primeira linha, no thead, diz o que é cada coluna.',
          board: code('html', ['<table>', '  <thead>', '    <tr><th>Time</th><th>Pontos</th></tr>', '  </thead>'], 'Os títulos das colunas', [2]),
          pose: 'laptop',
        },
        {
          say: 'No tbody ficam os dados. Uma linha por time.',
          board: code('html', ['  <tbody>', '    <tr><td>Azul</td><td>12</td></tr>', '    <tr><td>Verde</td><td>9</td></tr>', '  </tbody>', '</table>'], 'Uma linha por time'),
          pose: 'point',
        },
        {
          say: 'O caption dá um título à tabela. Quem usa leitor de tela ouve esse título antes dos dados.',
          board: code('html', ['<table>', '  <caption>Campeonato da escola</caption>'], 'O nome da tabela', [1]),
          pose: 'think',
        },
        {
          say: 'Com um pouco de CSS, dá para pintar uma linha sim e outra não. Fica muito mais fácil de ler.',
          board: code('css', ['tr:nth-child(even) {', '  background: #f2f2f2;', '}'], 'Linhas zebradas'),
          pose: 'celebrate',
        },
      ],
    },
    mistake: {
      say: 'Erro comum: usar tabela para montar o layout da página, como nos anos noventa. No celular, ela não se ajeita e vira uma bagunça.',
      board: { kind: 'compare', left: { title: 'Tabela para', items: ['Dados com linhas e colunas'] }, right: { title: 'CSS para', items: ['O layout da página'] } },
      pose: 'think',
      face: 'curious',
    },
    real: {
      say: 'Painéis de empresas, planilhas online e sistemas de escola mostram tabelas o tempo todo. Bem feitas, são o jeito mais rápido de comparar dados.',
      board: { kind: 'points', title: 'Tabelas em todo lugar', items: ['Boletim da escola', 'Extrato do banco', 'Tabela do campeonato', 'Painéis de vendas'] },
      pose: 'laptop',
    },
    tip: {
      say: 'Dica profissional: no celular, deixe a tabela grande rolar para o lado dentro de uma caixa, em vez de espremer as colunas.',
      board: code('css', ['.rolar {', '  overflow-x: auto;', '}'], 'A tabela rola, a página não'),
      pose: 'thumbsUp',
    },
  },
  'html-formularios': {
    hook: 'Toda conta que você já criou na internet começou num formulário. Hoje você vai ver como ele funciona por dentro.',
    idea: 'Formulários',
    practice: {
      title: 'O cadastro do clube',
      scenes: [
        {
          say: 'Vamos montar o cadastro do clube. O label e o input ficam ligados: o for do label é igual ao id do campo.',
          board: code('html', ['<label for="nome">Nome</label>', '<input id="nome" type="text">'], 'for e id iguais'),
          pose: 'laptop',
        },
        {
          say: 'O required deixa o campo obrigatório. O navegador nem deixa enviar se ele estiver vazio.',
          board: code('html', ['<input id="email" type="email" required>'], 'Obrigatório'),
          pose: 'point',
        },
        {
          say: 'Para escolher entre opções, o select mostra uma lista. Cada opção é um option.',
          board: code('html', ['<select id="turma">', '  <option>Manhã</option>', '  <option>Tarde</option>', '</select>'], 'Lista de opções'),
          pose: 'think',
        },
        {
          say: 'E o botão do tipo submit envia tudo. Antes, o navegador já confere os campos sozinho.',
          board: { kind: 'flow', steps: ['Pessoa preenche', 'Clica em enviar', 'Navegador confere', 'Dados seguem'] },
          pose: 'celebrate',
        },
      ],
    },
    mistake: {
      say: 'Erro comum: usar aquele texto cinza dentro do campo, o placeholder, no lugar do label. Ele some quando a pessoa começa a digitar, e ela esquece o que era o campo.',
      board: { kind: 'compare', left: { title: 'Só placeholder', items: ['<input placeholder="Nome">'] }, right: { title: 'Com label', items: ['<label for="n">Nome</label>', '<input id="n">'] } },
      pose: 'think',
      face: 'curious',
    },
    real: {
      say: 'Login, busca, compra, matrícula na escola. Um formulário bem feito é a diferença entre alguém terminar a compra ou desistir no meio.',
      board: { kind: 'points', title: 'Formulários decidem', items: ['Se a pessoa entra', 'Se a compra termina', 'Se a busca acha', 'Se o cadastro sai'] },
      pose: 'laptop',
    },
    tip: {
      say: 'Dica profissional: use o tipo certo e o autocomplete. O celular mostra o teclado certo e ainda sugere o e-mail da pessoa. Menos digitação, menos desistência.',
      board: code('html', ['<input type="email" autocomplete="email">'], 'Teclado certo e sugestão'),
      pose: 'thumbsUp',
    },
  },
  'html-midia': {
    hook: 'Antigamente, para ver um vídeo num site, era preciso instalar um programa à parte. Hoje bastam algumas palavras de HTML.',
    idea: 'Vídeo e áudio',
    practice: {
      title: 'A página do podcast',
      scenes: [
        {
          say: 'Vamos montar a página de um episódio de podcast. O audio com controls mostra o player.',
          board: code('html', ['<audio controls src="episodio1.mp3"></audio>'], 'Player pronto'),
          pose: 'laptop',
        },
        {
          say: 'Dá para oferecer o mesmo áudio em formatos diferentes, com o source. O navegador escolhe o que ele entende.',
          board: code('html', ['<audio controls>', '  <source src="ep1.ogg" type="audio/ogg">', '  <source src="ep1.mp3" type="audio/mpeg">', '</audio>'], 'Plano A e plano B', [1, 2]),
          pose: 'point',
        },
        {
          say: 'No vídeo, o poster mostra uma imagem antes de tocar, e o track liga as legendas.',
          board: code('html', ['<video controls poster="capa.jpg">', '  <source src="aula.mp4">', '  <track kind="captions" src="legenda.vtt">', '</video>'], 'Capa e legendas', [0, 2]),
          pose: 'think',
        },
        {
          say: 'Com legenda e transcrição, todo mundo aproveita: quem não escuta, quem está no ônibus sem fone e quem prefere ler.',
          board: { kind: 'points', title: 'Legenda ajuda', items: ['Quem não escuta', 'Quem está sem fone', 'Quem prefere ler', 'Quem aprende outra língua'] },
          pose: 'celebrate',
        },
      ],
    },
    mistake: {
      say: 'Erro comum: pôr o vídeo para tocar sozinho, com som. Os navegadores bloqueiam, e quem visita leva um susto. Se tocar sozinho, que seja sem som.',
      board: { kind: 'compare', left: { title: 'Susto', items: ['<video autoplay>'] }, right: { title: 'Educado', items: ['<video autoplay muted>'] } },
      pose: 'think',
      face: 'curious',
    },
    real: {
      say: 'Plataformas de cursos, sites de notícias e lojas com vídeo do produto usam essas mesmas etiquetas, com um visual próprio por cima.',
      board: { kind: 'points', title: 'Vídeo e áudio em', items: ['Cursos online', 'Notícias', 'Lojas', 'Podcasts'] },
      pose: 'laptop',
    },
    tip: {
      say: 'Dica profissional: comprima os vídeos antes de publicar. Um vídeo leve abre rápido no celular e não gasta o pacote de dados de quem visita.',
      board: { kind: 'fact', value: '-70%', label: 'Tamanho que um vídeo bem comprimido costuma economizar' },
      pose: 'thumbsUp',
    },
  },

  // ── CSS ─────────────────────────────────────────────────────────────────
  'css-aula': {
    hook: 'Pegue um site famoso e tire o CSS dele. Sobra só texto preto num fundo branco. O CSS é a roupa da internet inteira.',
    idea: 'O que é CSS',
    practice: {
      title: 'Um cartão de perfil',
      scenes: [
        {
          say: 'Vamos estilizar um cartão de perfil. Primeiro, a cor de fundo e o espaço de dentro.',
          board: code('css', ['.cartao {', '  background: #ffffff;', '  padding: 16px;', '}'], 'Fundo e respiro'),
          pose: 'laptop',
        },
        {
          say: 'Bordas arredondadas e uma sombra leve dão aquela cara de app moderno.',
          board: code('css', ['.cartao {', '  border-radius: 12px;', '  box-shadow: 0 4px 12px #0002;', '}'], 'Cantos e sombra', [1, 2]),
          pose: 'point',
        },
        {
          say: 'O título ganha cor e tamanho. Repare: a regra aponta só para o h2 que está dentro do cartão.',
          board: code('css', ['.cartao h2 {', '  color: #ff7a2f;', '  font-size: 20px;', '}'], 'Só o h2 do cartão', [0]),
          pose: 'think',
        },
        {
          say: 'Com flex, a foto e o texto ficam lado a lado, com um espaço entre eles.',
          board: code('css', ['.cartao {', '  display: flex;', '  gap: 12px;', '}'], 'Lado a lado'),
          pose: 'celebrate',
        },
      ],
    },
    mistake: {
      say: 'Erro comum: esquecer o ponto e vírgula no fim de uma linha. A propriedade seguinte para de funcionar, e parece que o CSS está ignorando você.',
      board: { kind: 'compare', left: { title: 'A cor some', items: ['padding: 16px', 'color: red;'] }, right: { title: 'Tudo funciona', items: ['padding: 16px;', 'color: red;'] } },
      pose: 'think',
      face: 'curious',
    },
    real: {
      say: 'Os apps que você mais usa têm um guia de estilo, com cores, tamanhos e espaços definidos. Por trás, tudo vira regras de CSS.',
      board: { kind: 'points', title: 'Um guia de estilo tem', items: ['Cores da marca', 'Tamanhos de texto', 'Espaços padrão', 'Formato dos botões'] },
      pose: 'laptop',
    },
    tip: {
      say: 'Dica profissional: guarde as cores em variáveis do CSS. Mudou a cor da marca? Você troca num lugar só, e o site inteiro acompanha.',
      board: code('css', [':root { --marca: #ff7a2f; }', '.botao { background: var(--marca); }'], 'Variáveis do CSS'),
      pose: 'thumbsUp',
    },
  },
  'css-caixas': {
    hook: 'Sabe aquele botão que fica um pouquinho fora do lugar, e você não entende por quê? O culpado quase sempre está escondido nas caixas.',
    idea: 'Tudo é uma caixa',
    practice: {
      title: 'Consertar um botão',
      scenes: [
        {
          say: 'Temos um botão com duzentos pixels de largura, mais padding e borda. Na tela, ele aparece mais largo do que deveria.',
          board: code('css', ['.botao {', '  width: 200px;', '  padding: 20px;', '  border: 2px solid;', '}']),
          pose: 'think',
          face: 'curious',
        },
        {
          say: 'Faz a conta: duzentos, mais vinte de cada lado, mais dois de borda de cada lado. Dá duzentos e quarenta e quatro.',
          board: { kind: 'fact', value: '244px', label: '200 + 20 + 20 + 2 + 2' },
          pose: 'point',
        },
        {
          say: 'Com o box-sizing border-box, o padding e a borda passam a contar dentro dos duzentos. Problema resolvido.',
          board: code('css', ['* {', '  box-sizing: border-box;', '}'], 'Agora são 200px mesmo', [1]),
          pose: 'laptop',
        },
        {
          say: 'E para enxergar as caixas, o inspetor do navegador pinta cada camada de uma cor: conteúdo, padding, borda e margem.',
          board: { kind: 'flow', steps: ['Conteúdo', 'Padding', 'Borda', 'Margem'] },
          pose: 'celebrate',
        },
      ],
    },
    mistake: {
      say: 'Erro comum: usar margem para criar espaço dentro do botão. A margem empurra o que está fora. O espaço de dentro é o padding.',
      board: { kind: 'compare', left: { title: 'Margin', items: ['Espaço de fora', 'Afasta os vizinhos'] }, right: { title: 'Padding', items: ['Espaço de dentro', 'O texto respira'] } },
      pose: 'think',
      face: 'curious',
    },
    real: {
      say: 'Todo designer pensa em caixas. Quando você vê um layout limpo, com tudo alinhado, alguém acertou as margens e os paddings com cuidado.',
      board: { kind: 'title', title: 'Layout limpo = caixas bem medidas' },
      pose: 'laptop',
    },
    tip: {
      say: 'Dica profissional: use sempre os mesmos tamanhos de espaço, como quatro, oito, dezesseis e vinte e quatro pixels. O site fica com cara profissional sem esforço.',
      board: { kind: 'points', title: 'Escala de espaços', items: ['4px', '8px', '16px', '24px'] },
      pose: 'thumbsUp',
    },
  },
  'css-grid': {
    hook: 'Galeria de fotos, vitrine de loja, catálogo de filmes. Como esses sites arrumam tudo em linhas e colunas perfeitas? Com uma palavra: grid.',
    idea: 'Grade com grid',
    practice: {
      title: 'A galeria de fotos',
      scenes: [
        {
          say: 'Vamos montar uma galeria. Display grid, três colunas iguais e um espaço entre as fotos.',
          board: code('css', ['.galeria {', '  display: grid;', '  grid-template-columns: repeat(3, 1fr);', '  gap: 12px;', '}'], 'Três colunas iguais', [2]),
          pose: 'laptop',
        },
        {
          say: 'Uma foto especial pode ocupar duas colunas, com o span.',
          board: code('css', ['.destaque {', '  grid-column: span 2;', '}'], 'Ocupa duas colunas'),
          pose: 'point',
        },
        {
          say: 'E o truque mais famoso: o repeat com auto-fill e minmax. As colunas se ajustam sozinhas ao tamanho da tela, sem nenhum media.',
          board: code('css', ['grid-template-columns:', '  repeat(auto-fill, minmax(160px, 1fr));'], 'Colunas automáticas', [1]),
          pose: 'think',
        },
        {
          say: 'No celular, uma coluna. No tablet, duas. No computador, quatro. Uma regra só.',
          board: { kind: 'flow', steps: ['Celular: 1 coluna', 'Tablet: 2 colunas', 'Computador: 4 colunas'] },
          pose: 'celebrate',
          face: 'joy',
        },
      ],
    },
    mistake: {
      say: 'Erro comum: dar largura fixa a cada item da grade. Aí as colunas não se ajustam, e a galeria vaza da tela no celular.',
      board: { kind: 'compare', left: { title: 'Vaza', items: ['.foto { width: 400px; }'] }, right: { title: 'Se ajeita', items: ['minmax(160px, 1fr)'] } },
      pose: 'think',
      face: 'curious',
    },
    real: {
      say: 'Lojas online, serviços de streaming e painéis de controle usam grid para montar as vitrines que você rola todos os dias.',
      board: { kind: 'points', title: 'Grid por trás de', items: ['Vitrines de lojas', 'Catálogos de filmes', 'Painéis', 'Galerias'] },
      pose: 'laptop',
    },
    tip: {
      say: 'Dica profissional: use o grid para a estrutura da página, e o flex para o que está dentro de cada parte. Os dois trabalham juntos.',
      board: { kind: 'compare', left: { title: 'Grid', items: ['A página inteira', 'Linhas e colunas'] }, right: { title: 'Flex', items: ['Dentro de cada parte', 'Uma linha só'] } },
      pose: 'thumbsUp',
    },
  },
  'css-responsivo': {
    hook: 'Mais da metade das visitas da internet vem do celular. Se o seu site não se ajeita na tela pequena, metade das pessoas vai embora.',
    idea: 'Telas de todos os tamanhos',
    practice: {
      title: 'Um cardápio que se ajeita',
      scenes: [
        {
          say: 'No celular, os pratos ficam um embaixo do outro. É só o flex, com a direção em coluna.',
          board: code('css', ['.cardapio {', '  display: flex;', '  flex-direction: column;', '}'], 'Celular primeiro'),
          pose: 'laptop',
        },
        {
          say: 'A partir de setecentos e sessenta e oito pixels, o media muda a direção para linha. Os pratos ficam lado a lado.',
          board: code('css', ['@media (min-width: 768px) {', '  .cardapio { flex-direction: row; }', '}'], 'Telas largas', [0]),
          pose: 'point',
        },
        {
          say: 'As imagens ganham largura máxima de cem por cento. Assim, nunca ficam maiores que a caixa.',
          board: code('css', ['img {', '  max-width: 100%;', '  height: auto;', '}'], 'Imagem que encolhe'),
          pose: 'think',
        },
        {
          say: 'E a meta tag viewport, no HTML, avisa ao celular para usar a largura real da tela.',
          board: code('html', ['<meta name="viewport"', '  content="width=device-width, initial-scale=1">'], 'Sem ela, nada funciona'),
          pose: 'celebrate',
        },
      ],
    },
    mistake: {
      say: 'Erro comum: esquecer a meta viewport. O celular finge que é um computador, mostra a página encolhida, e todo o seu media para de funcionar.',
      board: { kind: 'compare', left: { title: 'Sem viewport', items: ['Página minúscula', 'Media ignorado'] }, right: { title: 'Com viewport', items: ['Tamanho real', 'Media funcionando'] } },
      pose: 'think',
      face: 'curious',
    },
    real: {
      say: 'Antes de lançar, as equipes testam o site em várias larguras. Os navegadores têm um modo que imita o celular, ótimo para isso.',
      board: { kind: 'flow', steps: ['Celular', 'Tablet', 'Notebook', 'Monitor grande'] },
      pose: 'laptop',
    },
    tip: {
      say: 'Dica profissional: escolha os pontos de quebra pelo conteúdo, e não por modelos de celular. Quando o layout começar a ficar feio, ali é o ponto.',
      board: { kind: 'title', title: 'O conteúdo decide a quebra', subtitle: 'Não o modelo do celular' },
      pose: 'thumbsUp',
    },
  },
  'css-movimento': {
    hook: 'Por que alguns apps parecem caros e outros parecem amadores, mesmo com as mesmas cores? Muitas vezes, a diferença está no movimento.',
    idea: 'Movimento suave',
    practice: {
      title: 'Um botão que responde',
      scenes: [
        {
          say: 'Primeiro, dizemos o que vai mudar suave: a cor de fundo e a posição, em dois décimos de segundo.',
          board: code('css', ['.botao {', '  transition: background 0.2s, transform 0.2s;', '}'], 'O que muda, e em quanto tempo'),
          pose: 'laptop',
        },
        {
          say: 'No hover, ele sobe um pouquinho com o translate. Parece que está pronto para ser clicado.',
          board: code('css', ['.botao:hover {', '  transform: translateY(-2px);', '}'], 'Sobe dois pixels', [1]),
          pose: 'point',
        },
        {
          say: 'Com keyframes, você cria uma animação com etapas. Aqui, um coração que pulsa.',
          board: code('css', ['@keyframes pulsar {', '  50% { transform: scale(1.2); }', '}', '.coracao { animation: pulsar 1s infinite; }'], 'Animação com etapas', [0, 3]),
          pose: 'think',
        },
        {
          say: 'E o prefers-reduced-motion desliga as animações para quem pediu menos movimento no aparelho.',
          board: code('css', ['@media (prefers-reduced-motion: reduce) {', '  * { animation: none; transition: none; }', '}'], 'Respeito a quem pediu'),
          pose: 'celebrate',
        },
      ],
    },
    mistake: {
      say: 'Erro comum: animar a largura ou a altura. O navegador redesenha a página toda a cada quadro, e tudo engasga. Prefira transform e opacity.',
      board: { kind: 'compare', left: { title: 'Engasga', items: ['width', 'height', 'top'] }, right: { title: 'Fica liso', items: ['transform', 'opacity'] } },
      pose: 'think',
      face: 'curious',
    },
    real: {
      say: 'Os grandes apps têm regras de movimento: quanto tempo cada animação dura e de que jeito ela acelera. É o que dá aquela sensação de app bem acabado.',
      board: { kind: 'points', title: 'Regras de movimento', items: ['Duração', 'Aceleração', 'O que se move', 'Quando não mover'] },
      pose: 'laptop',
    },
    tip: {
      say: 'Dica profissional: entre um décimo e três décimos de segundo é o tempo certo para a maioria das animações. Mais que isso, a pessoa sente que está esperando.',
      board: { kind: 'fact', value: '0,1 a 0,3 s', label: 'A duração da maioria das animações' },
      pose: 'thumbsUp',
    },
  },

  // ── SQL ─────────────────────────────────────────────────────────────────
  'sql-aula': {
    hook: 'Toda vez que você abre um app e vê o seu nome, o seu histórico e as suas fotos, alguém fez uma pergunta em SQL para buscar isso.',
    idea: 'O que é SQL',
    practice: {
      title: 'Perguntas à tabela de filmes',
      scenes: [
        {
          say: 'Temos uma tabela de filmes, com título, ano e nota. O asterisco busca todas as colunas.',
          board: code('sql', ['SELECT * FROM filmes;'], 'Tudo da tabela'),
          pose: 'laptop',
        },
        {
          say: 'Só os filmes depois de 2015? O WHERE filtra pelo ano.',
          board: code('sql', ['SELECT titulo FROM filmes', 'WHERE ano > 2015;'], 'Filtro por ano', [1]),
          pose: 'point',
        },
        {
          say: 'Dá para juntar duas condições com o AND: depois de 2015, e com nota pelo menos oito.',
          board: code('sql', ['SELECT titulo FROM filmes', 'WHERE ano > 2015 AND nota >= 8;'], 'As duas precisam valer', [1]),
          pose: 'think',
        },
        {
          say: 'E o LIKE procura um pedaço do texto. O sinal de porcentagem quer dizer qualquer coisa depois.',
          board: code('sql', ['SELECT titulo FROM filmes', "WHERE titulo LIKE 'Toy%';"], 'Começa com Toy', [1]),
          pose: 'celebrate',
        },
      ],
    },
    mistake: {
      say: 'Erro comum: comparar texto sem as aspas simples. Sem elas, o banco acha que a palavra é o nome de uma coluna, e devolve um erro.',
      board: { kind: 'compare', left: { title: 'Dá erro', items: ['WHERE nome = Ana'] }, right: { title: 'Funciona', items: ["WHERE nome = 'Ana'"] } },
      pose: 'think',
      face: 'curious',
    },
    real: {
      say: 'Analistas de dados passam o dia escrevendo SQL para responder perguntas como: quais produtos venderam mais neste mês? É uma das habilidades mais pedidas em vagas.',
      board: { kind: 'points', title: 'Perguntas do dia a dia', items: ['O que mais vendeu?', 'Quem comprou de novo?', 'Qual cidade cresceu?', 'Quanto entrou hoje?'] },
      pose: 'laptop',
    },
    tip: {
      say: 'Dica profissional: escreva as palavras do SQL em maiúsculas e os nomes em minúsculas. O banco aceita de qualquer jeito, mas fica muito mais fácil de ler.',
      board: code('sql', ['SELECT nome, nota', 'FROM alunos', 'WHERE nota >= 7;'], 'Palavras do SQL em maiúsculas'),
      pose: 'thumbsUp',
    },
  },
  'sql-ordenar': {
    hook: 'Como o app monta, em menos de um segundo, a lista das músicas mais tocadas entre milhões? Com duas palavrinhas de SQL.',
    idea: 'Ordenar e limitar',
    practice: {
      title: 'O top 3 dos jogadores',
      scenes: [
        {
          say: 'Temos uma tabela de jogadores, com nome e pontos. Ordenamos do maior para o menor.',
          board: code('sql', ['SELECT nome, pontos FROM jogadores', 'ORDER BY pontos DESC'], 'Do maior para o menor', [1]),
          pose: 'laptop',
        },
        {
          say: 'E cortamos para os três primeiros, com o LIMIT.',
          board: code('sql', ['SELECT nome, pontos FROM jogadores', 'ORDER BY pontos DESC', 'LIMIT 3;'], 'O pódio', [2]),
          pose: 'point',
        },
        {
          say: 'Empate nos pontos? Dá para ordenar por uma segunda coluna. Aqui, quem jogou menos partidas fica na frente.',
          board: code('sql', ['ORDER BY pontos DESC, partidas ASC'], 'Critério de desempate'),
          pose: 'think',
        },
        {
          say: 'E o OFFSET pula linhas. É assim que funciona a página dois de uma busca.',
          board: code('sql', ['ORDER BY pontos DESC', 'LIMIT 10 OFFSET 10;   -- página 2'], 'Pula os 10 primeiros', [1]),
          pose: 'celebrate',
        },
      ],
    },
    mistake: {
      say: 'Erro comum: usar o LIMIT sem o ORDER BY. Sem ordem, o banco devolve as linhas do jeito que achar melhor, e o seu pódio pode sair diferente a cada vez.',
      board: { kind: 'compare', left: { title: 'Pódio aleatório', items: ['LIMIT 3'] }, right: { title: 'Pódio de verdade', items: ['ORDER BY pontos DESC', 'LIMIT 3'] } },
      pose: 'think',
      face: 'curious',
    },
    real: {
      say: 'Mais vendidos da loja, posts em alta, ranking do campeonato, próxima página de resultados. Tudo isso é ORDER BY com LIMIT.',
      board: { kind: 'points', title: 'ORDER BY + LIMIT em', items: ['Mais vendidos', 'Em alta', 'Rankings', 'Paginação'] },
      pose: 'laptop',
    },
    tip: {
      say: 'Dica profissional: em tabelas grandes, a coluna usada para ordenar costuma ganhar um índice. É como o índice de um livro: o banco acha tudo muito mais rápido.',
      board: code('sql', ['CREATE INDEX idx_pontos', 'ON jogadores (pontos);'], 'Um índice para ordenar rápido'),
      pose: 'thumbsUp',
    },
  },
  'sql-contar': {
    hook: 'Quantos alunos tiraram mais de oito? Qual a média de cada turma? Um banco responde isso em milissegundos, mesmo com milhões de linhas.',
    idea: 'Contar e somar',
    practice: {
      title: 'O boletim das turmas',
      scenes: [
        {
          say: 'Quantos alunos tem a escola? O COUNT com asterisco conta todas as linhas.',
          board: code('sql', ['SELECT COUNT(*) FROM alunos;'], 'Conta as linhas'),
          pose: 'laptop',
        },
        {
          say: 'Média por turma: o GROUP BY junta as linhas de cada turma, e o AVG calcula a média de cada grupo.',
          board: code('sql', ['SELECT turma, AVG(nota)', 'FROM alunos', 'GROUP BY turma;'], 'Uma média por turma', [2]),
          pose: 'point',
        },
        {
          say: 'Só as turmas com média acima de sete? Para filtrar grupos, usamos o HAVING, e não o WHERE.',
          board: code('sql', ['SELECT turma, AVG(nota)', 'FROM alunos', 'GROUP BY turma', 'HAVING AVG(nota) > 7;'], 'Filtro depois de agrupar', [3]),
          pose: 'think',
        },
        {
          say: 'O WHERE filtra as linhas antes de agrupar. O HAVING filtra os grupos depois.',
          board: { kind: 'compare', left: { title: 'WHERE', items: ['Antes de agrupar', 'Filtra linhas'] }, right: { title: 'HAVING', items: ['Depois de agrupar', 'Filtra grupos'] } },
          pose: 'celebrate',
        },
      ],
    },
    mistake: {
      say: 'Erro comum: pedir no SELECT uma coluna que não está no GROUP BY nem dentro de uma conta. O banco não sabe qual valor mostrar, e reclama.',
      board: { kind: 'compare', left: { title: 'Dá erro', items: ['SELECT turma, nome, AVG(nota)', 'GROUP BY turma'] }, right: { title: 'Funciona', items: ['SELECT turma, AVG(nota)', 'GROUP BY turma'] } },
      pose: 'think',
      face: 'curious',
    },
    real: {
      say: 'Painéis de vendas, relatórios da escola, o número de visualizações dos vídeos. Por trás de cada gráfico, tem um GROUP BY.',
      board: { kind: 'flow', steps: ['Milhões de linhas', 'GROUP BY', 'Poucos números', 'Um gráfico'] },
      pose: 'laptop',
    },
    tip: {
      say: 'Dica profissional: dê nomes às colunas calculadas, com o AS. Média, total, quantidade. O relatório fica legível até para quem não programa.',
      board: code('sql', ['SELECT turma, AVG(nota) AS media', 'FROM alunos GROUP BY turma;'], 'Coluna com nome'),
      pose: 'thumbsUp',
    },
  },
  'sql-juntar': {
    hook: 'Seu pedido numa loja online fica numa tabela, você fica em outra, e o produto numa terceira. Como o app junta tudo numa tela só?',
    idea: 'Juntar tabelas',
    practice: {
      title: 'Pedidos com o nome do cliente',
      scenes: [
        {
          say: 'Temos clientes e pedidos. Cada pedido guarda o id do cliente que comprou.',
          board: { kind: 'compare', left: { title: 'clientes', items: ['id: 1, nome: Ana', 'id: 2, nome: Leo'] }, right: { title: 'pedidos', items: ['cliente_id: 1, total: 80', 'cliente_id: 1, total: 35'] } },
          pose: 'laptop',
        },
        {
          say: 'O JOIN liga as duas tabelas pelo id. Agora cada pedido aparece com o nome de quem comprou.',
          board: code('sql', ['SELECT clientes.nome, pedidos.total', 'FROM pedidos', 'JOIN clientes ON clientes.id = pedidos.cliente_id;'], 'A ponte é o id', [2]),
          pose: 'point',
        },
        {
          say: 'Apelidos deixam a consulta mais curta: c para clientes, p para pedidos.',
          board: code('sql', ['SELECT c.nome, p.total', 'FROM pedidos p', 'JOIN clientes c ON c.id = p.cliente_id;'], 'Apelidos curtos'),
          pose: 'think',
        },
        {
          say: 'E o LEFT JOIN mostra todos os clientes, até quem ainda não comprou nada. Para esses, o pedido vem vazio.',
          board: code('sql', ['SELECT c.nome, p.total', 'FROM clientes c', 'LEFT JOIN pedidos p ON p.cliente_id = c.id;', '-- Leo, NULL'], 'Ninguém fica de fora', [2]),
          pose: 'celebrate',
        },
      ],
    },
    mistake: {
      say: 'Erro comum: esquecer de dizer como as tabelas se ligam. Sem o ON, o banco junta cada linha com todas as outras, e o resultado explode de tamanho.',
      board: { kind: 'fact', value: '1.000 × 1.000', label: 'Sem o ON, um milhão de linhas sem sentido' },
      pose: 'think',
      face: 'curious',
    },
    real: {
      say: 'Redes sociais ligam pessoas, posts e curtidas. Lojas ligam clientes, pedidos e produtos. Quase toda tela de um app vem de um JOIN.',
      board: { kind: 'flow', steps: ['Clientes', 'Pedidos', 'Produtos', 'Uma tela só'] },
      pose: 'laptop',
    },
    tip: {
      say: 'Dica profissional: as colunas que ligam tabelas, como o id do cliente, devem ter índice. Com milhões de pedidos, isso faz o JOIN voar.',
      board: code('sql', ['CREATE INDEX idx_pedidos_cliente', 'ON pedidos (cliente_id);']),
      pose: 'thumbsUp',
    },
  },
  'sql-mudar': {
    hook: 'Um único comando esquecido já apagou dados de empresas inteiras. Hoje você aprende a mexer nos dados sem medo.',
    idea: 'Inserir, mudar e apagar',
    practice: {
      title: 'Cuidar do estoque',
      scenes: [
        {
          say: 'Chegou um produto novo. O INSERT põe uma linha com nome, preço e quantidade.',
          board: code('sql', ['INSERT INTO produtos (nome, preco, qtd)', "VALUES ('Caneca', 25, 10);"], 'Uma linha nova'),
          pose: 'laptop',
        },
        {
          say: 'Vendeu duas unidades? O UPDATE diminui a quantidade só daquele produto, graças ao WHERE.',
          board: code('sql', ['UPDATE produtos', 'SET qtd = qtd - 2', "WHERE nome = 'Caneca';"], 'Só a caneca', [2]),
          pose: 'point',
        },
        {
          say: 'O produto saiu de linha? Primeiro conferimos com um SELECT. Depois, o DELETE com o mesmo WHERE.',
          board: code('sql', ["SELECT * FROM produtos WHERE nome = 'Caneca';", "DELETE FROM produtos WHERE nome = 'Caneca';"], 'Confere, depois apaga'),
          pose: 'think',
        },
        {
          say: 'Antes de qualquer mudança grande, as empresas fazem uma cópia de segurança. Se der errado, dá para voltar.',
          board: { kind: 'flow', steps: ['SELECT para conferir', 'Cópia de segurança', 'UPDATE ou DELETE', 'Conferir de novo'] },
          pose: 'celebrate',
        },
      ],
    },
    mistake: {
      say: 'Erro comum, e perigoso: rodar UPDATE ou DELETE sem WHERE. Todas as linhas da tabela mudam, ou somem, de uma vez.',
      board: { kind: 'compare', left: { title: 'Apaga tudo', items: ['DELETE FROM produtos;'] }, right: { title: 'Apaga um', items: ['DELETE FROM produtos', 'WHERE id = 7;'] } },
      pose: 'think',
      face: 'curious',
    },
    real: {
      say: 'Cada compra, cadastro e curtida vira um INSERT ou um UPDATE em algum banco. Bancos grandes recebem milhares desses comandos por segundo.',
      board: { kind: 'points', title: 'Vira comando no banco', items: ['Compra: INSERT', 'Curtida: INSERT', 'Troca de senha: UPDATE', 'Conta excluída: DELETE'] },
      pose: 'laptop',
    },
    tip: {
      say: 'Dica profissional: use transações. Com o BEGIN, você faz as mudanças e confere. Deu certo? COMMIT. Deu errado? O ROLLBACK desfaz tudo.',
      board: code('sql', ['BEGIN;', 'UPDATE contas SET saldo = saldo - 50 WHERE id = 1;', 'UPDATE contas SET saldo = saldo + 50 WHERE id = 2;', 'COMMIT;'], 'Tudo ou nada'),
      pose: 'thumbsUp',
    },
  },
};
