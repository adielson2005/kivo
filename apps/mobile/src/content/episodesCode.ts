/** Episódios de Python, JavaScript e TypeScript (ver content/episodes.ts). */
import { code, type EpisodePlan } from './episodeKit';

export const codeEpisodes: Record<string, EpisodePlan> = {
  // ── Python ──────────────────────────────────────────────────────────────
  'python-aula': {
    hook: 'O mesmo idioma que você vai ver hoje roda no Instagram, na Netflix e em pesquisas da NASA. E ele é dos mais fáceis de ler.',
    idea: 'O que é Python',
    practice: {
      title: 'Um programa que conversa',
      scenes: [
        {
          say: 'Vamos montar um programa que conversa com quem usa. Primeiro, a função input faz uma pergunta e espera a pessoa digitar.',
          board: code('python', ['nome = input("Qual é o seu nome? ")'], 'input pergunta e espera a resposta'),
          pose: 'laptop',
        },
        {
          say: 'O que a pessoa digitou vai para a variável nome. Agora é só juntar com uma mensagem de boas-vindas.',
          board: code('python', ['nome = input("Qual é o seu nome? ")', 'print("Bem-vindo,", nome)'], 'A resposta entra na mensagem', [1]),
          pose: 'point',
        },
        {
          say: 'Dá para decidir também. O int transforma a resposta em número. Se a idade for pelo menos quinze, uma mensagem. Se não, outra.',
          board: code('python', ['idade = int(input("Idade: "))', 'if idade >= 15:', '    print("Pode entrar no clube")', 'else:', '    print("Falta pouco!")'], 'Repare no recuo', [1, 3]),
          pose: 'think',
        },
        {
          say: 'Roda o programa e pronto: ele pergunta, guarda, decide e responde. Isso já é programar de verdade.',
          board: { kind: 'flow', title: 'O que o programa faz', steps: ['Pergunta', 'Guarda na variável', 'Decide com if', 'Mostra a resposta'] },
          pose: 'celebrate',
          face: 'joy',
        },
      ],
    },
    mistake: {
      say: 'O erro que quase todo mundo comete: esquecer os dois pontos no fim do if, ou não recuar a linha de dentro. O Python para e avisa com um erro de sintaxe.',
      board: { kind: 'compare', left: { title: 'Dá erro', items: ['if idade >= 15', 'print("Pode")'] }, right: { title: 'Funciona', items: ['if idade >= 15:', '    print("Pode")'] } },
      pose: 'think',
      face: 'curious',
    },
    real: {
      say: 'Na vida real, o Python organiza recomendações de vídeos, ajuda a analisar exames médicos e automatiza planilhas em escritórios do mundo inteiro.',
      board: { kind: 'points', title: 'Python no mundo', items: ['Recomendações de vídeos', 'Pesquisa em saúde', 'Planilhas automáticas', 'Robôs e ciência'] },
      pose: 'laptop',
    },
    tip: {
      say: 'Dica de quem trabalha com isso: dê nomes claros às variáveis. Daqui a um mês, você vai agradecer por ter escrito nome do aluno em vez de x.',
      board: { kind: 'compare', left: { title: 'Difícil de ler', items: ['x = "Ana"', 'y = 15'] }, right: { title: 'Fácil de ler', items: ['nome_aluno = "Ana"', 'idade = 15'] } },
      pose: 'thumbsUp',
    },
  },
  'python-listas': {
    hook: 'Como um app guarda as notas de uma turma inteira, ou todas as músicas de uma playlist, sem criar mil variáveis?',
    idea: 'Listas e o for',
    practice: {
      title: 'A média da turma',
      scenes: [
        {
          say: 'Vamos calcular a média da turma. Primeiro, todas as notas numa lista só.',
          board: code('python', ['notas = [7, 9, 6, 10]'], 'Quatro notas, uma variável'),
          pose: 'laptop',
        },
        {
          say: 'Começamos um total em zero. O for passa por cada nota e vai somando no total.',
          board: code('python', ['notas = [7, 9, 6, 10]', 'total = 0', 'for nota in notas:', '    total = total + nota'], 'Uma nota de cada vez', [2, 3]),
          pose: 'point',
        },
        {
          say: 'No fim, dividimos o total pela quantidade de notas. A função len conta quantos itens a lista tem.',
          board: code('python', ['media = total / len(notas)', 'print(media)'], 'len(notas) é 4', [0]),
          pose: 'think',
        },
        {
          say: 'Resultado: oito. Se entrar mais um aluno, é só pôr a nota na lista. O resto do código continua igualzinho.',
          board: { kind: 'fact', value: '8.0', label: 'Média da turma' },
          pose: 'celebrate',
          face: 'joy',
        },
      ],
    },
    mistake: {
      say: 'Erro clássico: pedir uma posição que não existe. Uma lista com quatro itens vai da posição zero até a três. Pedir a posição quatro dá erro.',
      board: code('python', ['notas = [7, 9, 6, 10]', 'notas[3]   # 10', 'notas[4]   # IndexError!'], 'A contagem começa do zero', [2]),
      pose: 'think',
      face: 'curious',
    },
    real: {
      say: 'Sua playlist, o carrinho de compras, as mensagens de um chat. Por trás, quase sempre tem uma lista sendo percorrida por um for.',
      board: { kind: 'points', title: 'Listas por todo lado', items: ['Playlists', 'Carrinho de compras', 'Mensagens do chat', 'Ranking de um jogo'] },
      pose: 'point',
    },
    tip: {
      say: 'Dica profissional: para transformar uma lista inteira, o Python tem um atalho chamado compreensão de lista. Uma linha faz o trabalho de um for de três.',
      board: code('python', ['dobros = [n * 2 for n in notas]', '# [14, 18, 12, 20]'], 'Compreensão de lista'),
      pose: 'thumbsUp',
    },
  },
  'python-dicionarios': {
    hook: 'Como o jogo lembra o seu nome, o seu nível e as suas moedas, tudo junto, sem misturar com os dos outros jogadores?',
    idea: 'Dicionários',
    practice: {
      title: 'A ficha de um jogador',
      scenes: [
        {
          say: 'Vamos criar a ficha de um jogador. Cada informação ganha uma chave com nome.',
          board: code('python', ['jogador = {', '    "nome": "Lia",', '    "nivel": 3,', '    "moedas": 120,', '}'], 'Chave: valor'),
          pose: 'laptop',
        },
        {
          say: 'Passou de fase? Mudamos o valor pela chave. E uma chave nova é criada do mesmo jeito.',
          board: code('python', ['jogador["nivel"] = 4', 'jogador["vidas"] = 3'], 'Mudar e criar é igual'),
          pose: 'point',
        },
        {
          say: 'Para mostrar a ficha inteira, o for passa por cada par de chave e valor, usando o items.',
          board: code('python', ['for chave, valor in jogador.items():', '    print(chave, valor)'], 'nome Lia, nivel 4…', [0]),
          pose: 'think',
        },
        {
          say: 'E o get pega um valor com segurança. Se a chave não existir, ele devolve um valor padrão, em vez de dar erro.',
          board: code('python', ['jogador.get("escudo", 0)   # 0'], 'Sem chave, sem susto'),
          pose: 'thumbsUp',
        },
      ],
    },
    mistake: {
      say: 'Erro comum: pedir uma chave escrita diferente. Nome com maiúscula e nome com minúscula são chaves diferentes, e isso dá um KeyError.',
      board: code('python', ['jogador["nome"]   # "Lia"', 'jogador["Nome"]   # KeyError!'], 'Maiúscula conta', [1]),
      pose: 'think',
      face: 'curious',
    },
    real: {
      say: 'Quando um app recebe dados da internet, eles chegam num formato chamado JSON, que é praticamente um dicionário. Perfil, mensagens, pedidos: tudo vira dicionário.',
      board: { kind: 'flow', title: 'Do servidor para o app', steps: ['Servidor manda JSON', 'Python lê', 'Vira um dicionário', 'A tela mostra'] },
      pose: 'laptop',
    },
    tip: {
      say: 'Dica de quem trabalha com isso: uma lista de dicionários é a estrutura mais usada no dia a dia. Uma lista de alunos, e cada aluno é uma ficha.',
      board: code('python', ['alunos = [', '    {"nome": "Ana", "nota": 9},', '    {"nome": "Bia", "nota": 8},', ']']),
      pose: 'thumbsUp',
    },
  },
  'python-funcoes': {
    hook: 'Se você escrevesse a mesma conta cem vezes no código, e ela estivesse errada, teria que corrigir cem lugares. Existe um jeito muito melhor.',
    idea: 'Criar, chamar e devolver',
    practice: {
      title: 'A calculadora de desconto',
      scenes: [
        {
          say: 'Vamos criar uma função que calcula o preço com desconto. Ela recebe o preço e a porcentagem.',
          board: code('python', ['def com_desconto(preco, porcento):', '    return preco - preco * porcento / 100'], 'Recebe dois valores, devolve um'),
          pose: 'laptop',
        },
        {
          say: 'Agora chamamos com valores diferentes. Cem reais com dez por cento de desconto dá noventa.',
          board: code('python', ['print(com_desconto(100, 10))   # 90.0', 'print(com_desconto(50, 20))    # 40.0'], 'A mesma função, valores diferentes'),
          pose: 'point',
        },
        {
          say: 'Dá para dar um valor padrão a um parâmetro. Se ninguém disser a porcentagem, vale dez.',
          board: code('python', ['def com_desconto(preco, porcento=10):', '    return preco - preco * porcento / 100', '', 'com_desconto(200)   # 180.0'], 'Valor padrão', [0]),
          pose: 'think',
        },
        {
          say: 'A loja inteira usa essa função. Mudou a regra do desconto? Você muda num lugar só, e tudo acompanha.',
          board: { kind: 'flow', steps: ['Escreve uma vez', 'Chama em vários lugares', 'Corrige num lugar só'] },
          pose: 'celebrate',
        },
      ],
    },
    mistake: {
      say: 'Erro comum: usar print no lugar de return. O print só mostra na tela. Quem devolve o valor, para você guardar e usar depois, é o return.',
      board: { kind: 'compare', left: { title: 'Só mostra', items: ['def dobro(n):', '    print(n * 2)'] }, right: { title: 'Devolve', items: ['def dobro(n):', '    return n * 2'] } },
      pose: 'think',
      face: 'curious',
    },
    real: {
      say: 'Todo app é feito de funções. Uma faz o login, outra calcula o frete, outra envia a mensagem. Times inteiros trabalham juntos assim, cada pessoa nas suas funções.',
      board: { kind: 'points', title: 'Funções de um app', items: ['fazer_login', 'calcular_frete', 'enviar_mensagem', 'salvar_progresso'] },
      pose: 'laptop',
    },
    tip: {
      say: 'Dica profissional: uma função, uma tarefa. Se o nome dela precisa de um e no meio, como salvar e enviar, provavelmente são duas funções.',
      board: { kind: 'compare', left: { title: 'Faz demais', items: ['salvar_e_enviar()'] }, right: { title: 'Uma tarefa cada', items: ['salvar()', 'enviar()'] } },
      pose: 'thumbsUp',
    },
  },
  'python-erros': {
    hook: 'E se eu te contar que os melhores programadores do mundo veem mensagens de erro todos os dias, e acham isso ótimo?',
    idea: 'Ler o erro e tratar com try',
    practice: {
      title: 'Pedir a idade sem travar',
      scenes: [
        {
          say: 'Vamos pedir a idade. Só que, se a pessoa digitar letras, o int não consegue converter, e o programa para.',
          board: code('python', ['idade = int(input("Idade: "))', '# digitou "quinze": ValueError'], 'Texto não vira número', [1]),
          pose: 'think',
        },
        {
          say: 'Com o try, a gente tenta. Se vier o erro de valor, o except mostra uma mensagem amigável no lugar de fechar.',
          board: code('python', ['try:', '    idade = int(input("Idade: "))', 'except ValueError:', '    print("Digite só números")'], 'Tenta, e se der erro…', [2, 3]),
          pose: 'point',
        },
        {
          say: 'E com um while, o programa pergunta de novo até a resposta fazer sentido. O break sai do laço quando deu certo.',
          board: code('python', ['while True:', '    try:', '        idade = int(input("Idade: "))', '        break', '    except ValueError:', '        print("Digite só números")'], 'Pergunta até acertar', [0, 3]),
          pose: 'laptop',
        },
        {
          say: 'Agora o programa não quebra mais. Ele lida com o erro com calma e ajuda quem está usando.',
          board: { kind: 'flow', steps: ['Tenta converter', 'Deu erro?', 'Avisa e pergunta de novo', 'Deu certo: segue'] },
          pose: 'celebrate',
          face: 'joy',
        },
      ],
    },
    mistake: {
      say: 'Erro comum: um except sem dizer qual erro. Ele esconde todos os problemas, até os que você precisava ver. Diga sempre qual erro espera.',
      board: { kind: 'compare', left: { title: 'Esconde tudo', items: ['except:', '    pass'] }, right: { title: 'Trata o esperado', items: ['except ValueError:', '    print("Só números")'] } },
      pose: 'think',
      face: 'curious',
    },
    real: {
      say: 'Apps de banco, de entrega e de mensagens tratam erros o tempo todo: internet caiu, cartão recusado, campo vazio. É por isso que eles mostram um aviso, em vez de fechar sozinhos.',
      board: { kind: 'points', title: 'Erros que todo app trata', items: ['Sem internet', 'Cartão recusado', 'Campo vazio', 'Servidor fora do ar'] },
      pose: 'laptop',
    },
    tip: {
      say: 'Dica profissional: leia o erro de baixo para cima. A última linha diz o que aconteceu, e as de cima mostram o caminho até lá. Na hora de pesquisar, copie a mensagem exata.',
      board: code('python', ['Traceback (most recent call last):', '  File "app.py", line 3', 'ValueError: invalid literal for int()'], 'Comece pela última linha', [2]),
      pose: 'thumbsUp',
    },
  },

  // ── JavaScript ──────────────────────────────────────────────────────────
  'javascript-aula': {
    hook: 'Toda vez que você curte uma foto e o coração fica vermelho na hora, sem recarregar a página, tem JavaScript trabalhando.',
    idea: 'O que é JavaScript',
    practice: {
      title: 'Um contador de curtidas',
      scenes: [
        {
          say: 'Vamos fazer um contador de curtidas. Ele começa com let, porque o valor vai mudar.',
          board: code('javascript', ['let curtidas = 0'], 'let: valor que muda'),
          pose: 'laptop',
        },
        {
          say: 'A cada curtida, somamos um. O sinal de mais, duas vezes, é um atalho para somar um.',
          board: code('javascript', ['curtidas = curtidas + 1', 'curtidas++ // o mesmo, mais curto'], 'Duas formas de somar um', [1]),
          pose: 'point',
        },
        {
          say: 'Para montar a mensagem, usamos a crase, e o valor entra no meio do texto com o cifrão e as chaves.',
          board: code('javascript', ['console.log(`${curtidas} curtidas`)', '// 2 curtidas'], 'Texto com valor dentro'),
          pose: 'think',
        },
        {
          say: 'Pronto: um valor que muda e uma mensagem que acompanha. É a base de todo placar, carrinho e contador da internet.',
          board: { kind: 'points', title: 'Mesma ideia em', items: ['Curtidas', 'Itens do carrinho', 'Placar do jogo', 'Mensagens não lidas'] },
          pose: 'celebrate',
          face: 'joy',
        },
      ],
    },
    mistake: {
      say: 'Erro comum: usar const para um valor que vai mudar. O const não deixa trocar o valor, e o JavaScript dá erro na hora de somar.',
      board: { kind: 'compare', left: { title: 'Dá erro', items: ['const curtidas = 0', 'curtidas++'] }, right: { title: 'Funciona', items: ['let curtidas = 0', 'curtidas++'] } },
      pose: 'think',
      face: 'curious',
    },
    real: {
      say: 'Mapas que se mexem com o dedo, chats que chegam na hora, jogos no navegador. Quase toda a internet interativa roda JavaScript.',
      board: { kind: 'points', title: 'JavaScript no dia a dia', items: ['Mapas interativos', 'Chats ao vivo', 'Jogos no navegador', 'Apps de celular'] },
      pose: 'laptop',
    },
    tip: {
      say: 'Dica profissional: comece sempre com const. Só troque para let quando o valor realmente precisar mudar. Quem lê o código entende na hora o que é fixo.',
      board: code('javascript', ['const nome = "Kivo"   // fixo', 'let pontos = 0        // muda']),
      pose: 'thumbsUp',
    },
  },
  'javascript-decisoes': {
    hook: 'Como o jogo sabe que você bateu o recorde e solta fogos na tela? É uma decisão, escrita em poucas linhas.',
    idea: 'if e arrays',
    practice: {
      title: 'O recorde do jogo',
      scenes: [
        {
          say: 'Temos os pontos da partida e o recorde. Se os pontos passarem do recorde, temos um recorde novo.',
          board: code('javascript', ['let recorde = 120', 'const pontos = 150', 'if (pontos > recorde) {', '  recorde = pontos', '}'], 'Bateu? Troca o recorde', [2, 3]),
          pose: 'laptop',
        },
        {
          say: 'O else cuida do outro caminho: não bateu, então mostramos quanto faltou.',
          board: code('javascript', ['} else {', '  console.log(`Faltaram ${recorde - pontos}`)', '}'], 'O outro caminho'),
          pose: 'point',
        },
        {
          say: 'Para guardar todas as partidas, um array. O push põe cada resultado no fim da lista.',
          board: code('javascript', ['const partidas = []', 'partidas.push(150)', 'partidas.push(90)'], '[150, 90]'),
          pose: 'think',
        },
        {
          say: 'E o Math ponto max encontra o maior valor. Os três pontinhos espalham os itens do array para ele.',
          board: code('javascript', ['Math.max(...partidas)   // 150'], 'O maior de todos'),
          pose: 'celebrate',
        },
      ],
    },
    mistake: {
      say: 'Erro comum: usar um sinal de igual só, dentro do if. Um igual guarda um valor. Para comparar, são três iguais.',
      board: { kind: 'compare', left: { title: 'Guarda, não compara', items: ['if (nivel = 10)'] }, right: { title: 'Compara', items: ['if (nivel === 10)'] } },
      pose: 'think',
      face: 'curious',
    },
    real: {
      say: 'Senha certa ou errada, frete grátis acima de um valor, idade mínima para criar uma conta. Os sites tomam milhares dessas decisões por segundo.',
      board: { kind: 'points', title: 'Decisões de todo dia', items: ['Senha certa?', 'Frete grátis?', 'Idade mínima?', 'Tem no estoque?'] },
      pose: 'laptop',
    },
    tip: {
      say: 'Dica profissional: quando o if fica grande, saia cedo. Teste primeiro o caso que interrompe, e o resto do código fica mais reto e fácil de ler.',
      board: code('javascript', ['if (!logado) return', '// daqui para baixo, a pessoa está logada']),
      pose: 'thumbsUp',
    },
  },
  'javascript-objetos': {
    hook: 'Abra o perfil de qualquer rede social: foto, nome, seguidores, bio. Para o código, tudo isso é uma coisa só, chamada objeto.',
    idea: 'Objetos',
    practice: {
      title: 'O perfil de um jogador',
      scenes: [
        {
          say: 'Vamos criar um perfil com nome, pontos e uma lista de conquistas.',
          board: code('javascript', ['const jogador = {', '  nome: "Leo",', '  pontos: 80,', '  conquistas: ["Primeira fase"],', '}']),
          pose: 'laptop',
        },
        {
          say: 'Ganhou pontos? Muda pelo ponto. Ganhou uma conquista? Um push na lista que está dentro do objeto.',
          board: code('javascript', ['jogador.pontos += 20', 'jogador.conquistas.push("Sem errar")'], 'Mudar e acrescentar'),
          pose: 'point',
        },
        {
          say: 'Um objeto também pode ter funções dentro, chamadas métodos. A palavra this aponta para o próprio objeto.',
          board: code('javascript', ['apresentar() {', '  return `Sou ${this.nome}`', '}'], 'Um método do jogador', [1]),
          pose: 'think',
        },
        {
          say: 'Para mandar ao servidor, o JSON ponto stringify transforma o objeto em texto. Do outro lado, o parse transforma de volta.',
          board: { kind: 'flow', steps: ['Objeto', 'JSON.stringify', 'Texto pela internet', 'JSON.parse', 'Objeto de novo'] },
          pose: 'celebrate',
        },
      ],
    },
    mistake: {
      say: 'Erro comum: ler uma propriedade com o nome errado. O JavaScript não reclama. Ele só devolve undefined, e o problema aparece lá na frente.',
      board: code('javascript', ['jogador.ponto    // undefined', 'jogador.pontos   // 100'], 'Uma letra faz diferença', [0]),
      pose: 'think',
      face: 'curious',
    },
    real: {
      say: 'Quando você abre um app de entregas, cada restaurante, prato e pedido chega do servidor como objeto. A tela só lê os campos e desenha.',
      board: { kind: 'flow', steps: ['Servidor', 'Lista de objetos', 'Tela lê os campos', 'Cardápio aparece'] },
      pose: 'laptop',
    },
    tip: {
      say: 'Dica profissional: para ver um objeto inteiro enquanto testa, use console ponto table. Ele mostra tudo numa tabela organizada.',
      board: code('javascript', ['console.table(jogadores)']),
      pose: 'thumbsUp',
    },
  },
  'javascript-cliques': {
    hook: 'Qual foi o último botão que você apertou num site? Por trás dele, tinha uma função esperando exatamente esse clique.',
    idea: 'Funções e eventos',
    practice: {
      title: 'O botão de modo escuro',
      scenes: [
        {
          say: 'Vamos fazer um botão que liga o modo escuro. Primeiro, pegamos o botão da página pela identificação dele.',
          board: code('javascript', ['const botao = document.querySelector("#tema")'], 'Achar o botão'),
          pose: 'laptop',
        },
        {
          say: 'Depois, a função que troca o tema. O toggle põe a classe se ela não está, e tira se já está.',
          board: code('javascript', ['function trocarTema() {', '  document.body.classList.toggle("escuro")', '}'], 'Liga e desliga', [1]),
          pose: 'point',
        },
        {
          say: 'Por último, ligamos os dois: a cada clique no botão, a função roda.',
          board: code('javascript', ['botao.addEventListener("click", trocarTema)'], 'Clique chama a função'),
          pose: 'think',
        },
        {
          say: 'Clicou, escureceu. Clicou de novo, clareou. O CSS cuida das cores, e o JavaScript só troca a classe.',
          board: { kind: 'flow', steps: ['Clique', 'Evento', 'Função roda', 'Classe muda', 'CSS pinta'] },
          pose: 'celebrate',
          face: 'joy',
        },
      ],
    },
    mistake: {
      say: 'Erro comum: pôr parênteses na função dentro do addEventListener. Com parênteses, ela roda na mesma hora, antes de qualquer clique.',
      board: { kind: 'compare', left: { title: 'Roda na hora', items: ['("click", trocarTema())'] }, right: { title: 'Espera o clique', items: ['("click", trocarTema)'] } },
      pose: 'think',
      face: 'curious',
    },
    real: {
      say: 'Curtir, enviar, arrastar, rolar a página. Cada gesto seu num site dispara um evento, e alguma função responde.',
      board: { kind: 'points', title: 'Eventos de todo dia', items: ['click', 'input', 'scroll', 'keydown'] },
      pose: 'laptop',
    },
    tip: {
      say: 'Dica profissional: em vez de pôr um evento em cada um de cem botões, ponha um só no elemento que guarda todos eles. Isso se chama delegação de eventos.',
      board: code('javascript', ['lista.addEventListener("click", (e) => {', '  if (e.target.matches("button")) curtir(e.target)', '})'], 'Um evento para todos'),
      pose: 'thumbsUp',
    },
  },
  'javascript-esperar': {
    hook: 'Por que o app de mensagens não congela enquanto espera a resposta do servidor? O segredo cabe em duas palavras: async e await.',
    idea: 'Esperar sem travar',
    practice: {
      title: 'Buscar a previsão do tempo',
      scenes: [
        {
          say: 'Vamos buscar a previsão do tempo. A função é marcada com async, porque ela vai esperar a internet.',
          board: code('javascript', ['async function previsao() {', '  const resposta = await fetch(url)', '}'], 'async marca, await espera', [1]),
          pose: 'laptop',
        },
        {
          say: 'A resposta chega como texto. O json, também com await, transforma esse texto num objeto.',
          board: code('javascript', ['const dados = await resposta.json()', 'console.log(dados.temperatura)   // 27'], 'Texto vira objeto'),
          pose: 'point',
        },
        {
          say: 'E se a internet cair? O try e o catch seguram o erro e mostram um aviso, em vez de travar.',
          board: code('javascript', ['try {', '  const resposta = await fetch(url)', '} catch {', '  mostrarAviso("Sem internet")', '}'], 'Plano B', [2, 3]),
          pose: 'think',
        },
        {
          say: 'Enquanto isso, a tela continua respondendo. Dá até para mostrar um carregando enquanto a resposta não chega.',
          board: { kind: 'flow', steps: ['Mostra carregando', 'Pede os dados', 'Espera sem travar', 'Mostra a previsão'] },
          pose: 'celebrate',
        },
      ],
    },
    mistake: {
      say: 'Erro comum: esquecer o await. Sem ele, você recebe uma promessa, e não os dados. É como abrir a caixa antes de a pizza chegar.',
      board: { kind: 'compare', left: { title: 'Sem await', items: ['fetch(url)', '// Promise pendente'] }, right: { title: 'Com await', items: ['await fetch(url)', '// a resposta'] } },
      pose: 'think',
      face: 'curious',
    },
    real: {
      say: 'O feed carregando, o mapa buscando o endereço, o pagamento sendo aprovado. Tudo isso é código esperando, sem travar a tela.',
      board: { kind: 'points', title: 'Esperas de todo dia', items: ['Feed carregando', 'Mapa buscando', 'Pagamento aprovando', 'Mensagem enviando'] },
      pose: 'laptop',
    },
    tip: {
      say: 'Dica profissional: quando precisar de várias respostas que não dependem uma da outra, peça todas juntas com Promise ponto all. Fica bem mais rápido.',
      board: code('javascript', ['const [tempo, noticias] = await Promise.all([', '  fetch(urlTempo),', '  fetch(urlNoticias),', '])'], 'Dois pedidos ao mesmo tempo'),
      pose: 'thumbsUp',
    },
  },

  // ── TypeScript ──────────────────────────────────────────────────────────
  'typescript-aula': {
    hook: 'Imagine descobrir um erro no seu código antes mesmo de rodar o programa. É exatamente isso que o TypeScript faz.',
    idea: 'O que é TypeScript',
    practice: {
      title: 'O erro que o tipo pega',
      scenes: [
        {
          say: 'Vamos escrever uma função que soma o preço e o frete. No JavaScript puro, nada impede alguém de mandar um texto.',
          board: code('javascript', ['function total(preco, frete) {', '  return preco + frete', '}', 'total(50, "10")'], 'O frete veio como texto', [3]),
          pose: 'laptop',
        },
        {
          say: 'O resultado vira cinco mil e dez, porque o mais juntou os textos. Ninguém percebe até o cliente reclamar.',
          board: { kind: 'fact', value: '"5010"', label: 'Em vez de 60' },
          pose: 'think',
          face: 'curious',
        },
        {
          say: 'Com TypeScript, dizemos que os dois são números. Agora, mandar um texto ali é erro no editor, antes de rodar.',
          board: code('typescript', ['function total(preco: number, frete: number) {', '  return preco + frete', '}', 'total(50, "10")   // erro no editor'], 'O tipo protege', [0, 3]),
          pose: 'point',
        },
        {
          say: 'O erro aparece sublinhado em vermelho, com a explicação. Você corrige em segundos, e o cliente nunca vê.',
          board: { kind: 'flow', steps: ['Escreve', 'Editor confere', 'Sublinha o erro', 'Corrige antes de publicar'] },
          pose: 'celebrate',
          face: 'joy',
        },
      ],
    },
    mistake: {
      say: 'Erro comum: usar o tipo any para o aviso sumir. O any desliga a conferência, e você volta a ter os problemas do JavaScript puro.',
      board: { kind: 'compare', left: { title: 'Desliga a proteção', items: ['let preco: any'] }, right: { title: 'Protege', items: ['let preco: number'] } },
      pose: 'think',
      face: 'curious',
    },
    real: {
      say: 'Grandes empresas usam TypeScript em projetos com milhares de arquivos. Quando muita gente mexe no mesmo código, os tipos evitam surpresas.',
      board: { kind: 'points', title: 'Onde o TypeScript brilha', items: ['Projetos grandes', 'Times com muita gente', 'Código que vive anos', 'Bibliotecas usadas por milhões'] },
      pose: 'laptop',
    },
    tip: {
      say: 'Dica profissional: deixe o TypeScript adivinhar quando for óbvio. Escrever que a idade é igual a quinze já basta: ele sabe que é número.',
      board: code('typescript', ['const idade = 15   // ele já sabe: number'], 'Inferência de tipo'),
      pose: 'thumbsUp',
    },
  },
  'typescript-objetos': {
    hook: 'E se o editor te avisasse que faltou um campo no cadastro, antes de o app ir para as lojas?',
    idea: 'O formato dos objetos',
    practice: {
      title: 'O tipo Produto',
      scenes: [
        {
          say: 'Vamos descrever um produto de loja: nome, preço e se está em estoque.',
          board: code('typescript', ['type Produto = {', '  nome: string', '  preco: number', '  emEstoque: boolean', '}']),
          pose: 'laptop',
        },
        {
          say: 'Agora todo produto precisa seguir esse formato. Faltou o preço? O editor sublinha na hora.',
          board: code('typescript', ['const fone: Produto = {', '  nome: "Fone",', '  emEstoque: true,', '}   // falta preco'], 'O editor percebe', [3]),
          pose: 'point',
        },
        {
          say: 'E uma função que recebe um Produto já sabe quais campos existem. O editor sugere cada um enquanto você digita.',
          board: code('typescript', ['function etiqueta(p: Produto) {', '  return `${p.nome}: R$ ${p.preco}`', '}'], 'Sugestões automáticas', [1]),
          pose: 'think',
        },
        {
          say: 'Mudou o formato? Mude o tipo, e o editor mostra cada lugar do código que precisa de ajuste.',
          board: { kind: 'flow', steps: ['Muda o tipo', 'Editor procura', 'Lista cada ajuste', 'Nada esquecido'] },
          pose: 'celebrate',
        },
      ],
    },
    mistake: {
      say: 'Erro comum: marcar tudo como opcional para o editor parar de reclamar. Aí o tipo deixa de proteger, e qualquer campo pode faltar em qualquer lugar.',
      board: { kind: 'compare', left: { title: 'Tudo opcional', items: ['nome?: string', 'preco?: number'] }, right: { title: 'Só o que pode faltar', items: ['nome: string', 'desconto?: number'] } },
      pose: 'think',
      face: 'curious',
    },
    real: {
      say: 'Quando o app recebe dados do servidor, um tipo descreve o que vai chegar. Se o servidor mudar algo, o editor aponta onde a tela vai quebrar.',
      board: { kind: 'flow', steps: ['Servidor muda', 'Tipo atualizado', 'Editor aponta', 'Tela corrigida'] },
      pose: 'laptop',
    },
    tip: {
      say: 'Dica profissional: dê aos tipos nomes de coisas do mundo real, como Produto, Pedido e Cliente. O código vira quase um documento do negócio.',
      board: { kind: 'points', title: 'Tipos com nomes reais', items: ['Produto', 'Pedido', 'Cliente', 'Pagamento'] },
      pose: 'thumbsUp',
    },
  },
  'typescript-uniao': {
    hook: 'Um pedido só pode estar em quatro situações: pago, enviado, entregue ou cancelado. E se o código recusasse uma quinta, inventada por engano?',
    idea: 'Listas e escolhas',
    practice: {
      title: 'O status do pedido',
      scenes: [
        {
          say: 'Vamos criar o tipo Status, com as quatro opções separadas pela barra em pé.',
          board: code('typescript', ['type Status =', '  | "pago"', '  | "enviado"', '  | "entregue"', '  | "cancelado"']),
          pose: 'laptop',
        },
        {
          say: 'Escreveu entrege, faltando uma letra? O editor sublinha na hora. Esse erro nunca chega ao cliente.',
          board: code('typescript', ['const s: Status = "entrege"   // erro no editor'], 'Erro de digitação pego'),
          pose: 'point',
        },
        {
          say: 'Com um switch, tratamos cada opção. Cada status vira uma mensagem diferente na tela.',
          board: code('typescript', ['switch (status) {', '  case "pago": return "Pagamento aprovado"', '  case "enviado": return "A caminho"', '  case "entregue": return "Chegou!"', '  case "cancelado": return "Cancelado"', '}']),
          pose: 'think',
        },
        {
          say: 'E uma lista de pedidos é o tipo Pedido com colchetes. Só entra o que tem o formato certo.',
          board: code('typescript', ['const pedidos: Pedido[] = []'], 'Lista tipada'),
          pose: 'celebrate',
        },
      ],
    },
    mistake: {
      say: 'Erro comum: usar string, que aceita qualquer texto, em vez da união. Aí um erro de digitação passa sem ninguém ver.',
      board: { kind: 'compare', left: { title: 'Aceita tudo', items: ['status: string'] }, right: { title: 'Só as opções', items: ['status: Status'] } },
      pose: 'think',
      face: 'curious',
    },
    real: {
      say: 'Botão pequeno, médio ou grande. Tema claro ou escuro. Pagamento por pix, cartão ou boleto. Sistemas inteiros de design são feitos com uniões assim.',
      board: { kind: 'points', title: 'Uniões de todo dia', items: ['"pequeno" | "medio" | "grande"', '"claro" | "escuro"', '"pix" | "cartao" | "boleto"'] },
      pose: 'laptop',
    },
    tip: {
      say: 'Dica profissional: deixe o editor trabalhar. Com a união, ao abrir as aspas ele mostra a lista de opções, e você não precisa decorar nada.',
      board: { kind: 'title', title: 'O editor lembra por você', subtitle: 'Autocompletar com uniões' },
      pose: 'thumbsUp',
    },
  },
  'typescript-funcoes': {
    hook: 'Só de ler a primeira linha de uma função com tipos, dá para saber como usar, sem abrir o resto. Quer ver?',
    idea: 'Funções com tipos',
    practice: {
      title: 'A média das notas',
      scenes: [
        {
          say: 'Vamos tipar uma função que recebe uma lista de notas e devolve a média.',
          board: code('typescript', ['function media(notas: number[]): number {', '  // …', '}'], 'Recebe números, devolve número', [0]),
          pose: 'laptop',
        },
        {
          say: 'Dentro, o reduce soma todas as notas, e dividimos pela quantidade.',
          board: code('typescript', ['function media(notas: number[]): number {', '  const soma = notas.reduce((a, n) => a + n, 0)', '  return soma / notas.length', '}'], 'Soma e divide', [1, 2]),
          pose: 'point',
        },
        {
          say: 'Mandar textos? O editor bloqueia. Guardar o resultado numa variável de texto? Também bloqueia.',
          board: code('typescript', ['media(["7", "9"])        // erro', 'const r: string = media([7, 9])   // erro'], 'Dois erros pegos antes de rodar'),
          pose: 'think',
        },
        {
          say: 'A primeira linha vira a documentação: recebe uma lista de números, devolve um número. Sem surpresas.',
          board: { kind: 'compare', left: { title: 'Recebe', items: ['notas: number[]'] }, right: { title: 'Devolve', items: ['number'] } },
          pose: 'celebrate',
        },
      ],
    },
    mistake: {
      say: 'Erro comum: esquecer de devolver o valor em algum caminho. Com o tipo de retorno escrito, o TypeScript avisa que um caminho sai sem resposta.',
      board: code('typescript', ['function nivel(xp: number): string {', '  if (xp > 100) return "Avançado"', '  // e se for menos? erro no editor', '}'], 'Faltou um caminho', [2]),
      pose: 'think',
      face: 'curious',
    },
    real: {
      say: 'Bibliotecas usadas por milhões de pessoas trazem os tipos das funções. O editor lê esses tipos e já sugere como usar, sem você abrir a documentação.',
      board: { kind: 'flow', steps: ['Biblioteca com tipos', 'Editor lê', 'Sugere os parâmetros', 'Você usa certo'] },
      pose: 'laptop',
    },
    tip: {
      say: 'Dica profissional: escreva o tipo de retorno nas funções importantes. Se alguém mudar o que ela devolve sem querer, o editor avisa.',
      board: code('typescript', ['function salvar(p: Pedido): Promise<void>'], 'O contrato fica escrito'),
      pose: 'thumbsUp',
    },
  },
  'typescript-null': {
    hook: 'O erro mais famoso da programação tem até apelido: o erro de um bilhão de dólares. Hoje você aprende a se livrar dele.',
    idea: 'Quando pode faltar',
    practice: {
      title: 'A foto de perfil',
      scenes: [
        {
          say: 'Vamos mostrar a foto do usuário. Só que nem todo mundo pôs foto. Então o tipo é texto, ou null.',
          board: code('typescript', ['type Usuario = {', '  nome: string', '  foto: string | null', '}'], 'Pode faltar', [2]),
          pose: 'laptop',
        },
        {
          say: 'Antes de usar, conferimos com um if. Dentro do if, o TypeScript já sabe que a foto existe.',
          board: code('typescript', ['if (usuario.foto) {', '  mostrar(usuario.foto)   // aqui é string', '}'], 'Conferiu, pode usar'),
          pose: 'point',
        },
        {
          say: 'Ou usamos os dois pontos de interrogação: se a foto faltar, entra uma imagem padrão.',
          board: code('typescript', ['const src = usuario.foto ?? "padrao.png"'], 'Valor reserva'),
          pose: 'think',
        },
        {
          say: 'Assim, a tela nunca tenta mostrar uma foto que não existe. Nada de app travado.',
          board: { kind: 'flow', steps: ['Tem foto?', 'Sim: mostra a foto', 'Não: mostra a padrão'] },
          pose: 'celebrate',
          face: 'joy',
        },
      ],
    },
    mistake: {
      say: 'Erro comum: usar o ponto de exclamação para dizer ao TypeScript que o valor com certeza existe. Se você estiver errado, o erro volta, e agora sem aviso.',
      board: { kind: 'compare', left: { title: 'Só confia', items: ['usuario.foto!'] }, right: { title: 'Confere', items: ['usuario.foto ?? "padrao.png"'] } },
      pose: 'think',
      face: 'curious',
    },
    real: {
      say: 'Campo vazio, busca sem resultado, usuário sem login. Todo app lida com valores que faltam, e os que tratam isso bem quase nunca fecham sozinhos.',
      board: { kind: 'points', title: 'Valores que faltam', items: ['Foto não enviada', 'Busca vazia', 'Sem login', 'Campo opcional'] },
      pose: 'laptop',
    },
    tip: {
      say: 'Dica profissional: ligue o modo estrito no projeto. Com ele, o TypeScript sempre lembra quando um valor pode faltar.',
      board: code('typescript', ['// tsconfig.json', '"strict": true'], 'Modo estrito'),
      pose: 'thumbsUp',
    },
  },
};
