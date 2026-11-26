/**
 * "Entendeu?": as perguntas do fim de cada videoaula. Cada uma confere uma ideia que a aula
 * mostrou no quadro e falou em voz alta; a resposta certa sempre está na aula.
 *
 * A cada vez, o app sorteia quais perguntas aparecem (quantas, depende da idade: domain/teaching)
 * e embaralha as alternativas (lib/random). A prática de uma matéria sorteia perguntas de todas
 * as aulas dela.
 */
export type VideoCheck = {
  id: string;
  question: string;
  options: { id: string; text: string }[];
  correct: string;
  explanation: string;
};

const q = (id: string, question: string, options: [string, string, string], correct: 'a' | 'b' | 'c', explanation: string): VideoCheck => ({
  id,
  question,
  options: options.map((text, i) => ({ id: 'abc'[i], text })),
  correct,
  explanation,
});

export const videoChecks: Record<string, VideoCheck[]> = {
  // ── Python ──────────────────────────────────────────────────────────────
  'python-aula': [
    q('print', 'O que a função print faz?', ['Mostra uma mensagem na tela', 'Apaga uma variável', 'Desliga o programa'], 'a', 'O print mostra na tela o que estiver entre os parênteses.'),
    q('variavel', 'O que é uma variável?', ['Um erro do programa', 'Uma caixinha com nome que guarda um valor', 'Um tipo de computador'], 'b', 'A variável guarda um valor com um nome, para usar depois.'),
    q('recuo', 'No Python, o que mostra o que fica dentro de um if?', ['As chaves', 'O ponto e vírgula', 'O espaço no começo da linha'], 'c', 'No Python, o recuo (o espaço no começo da linha) faz parte do código.'),
  ],
  'python-nome': [
    q('origem', 'De onde vem o nome Python?', ['De uma cobra', 'De um grupo de comédia inglês', 'De uma cidade'], 'b', 'O criador era fã do grupo Monty Python.'),
    q('poema', 'O que aparece ao escrever import this?', ['Um poema com regras de bom código', 'Um jogo escondido', 'A versão do Python'], 'a', 'O import this mostra o Zen do Python, como "simples é melhor que complexo".'),
  ],
  'python-idade': [
    q('ano', 'Em que ano o Python saiu?', ['2010', '1995', '1991'], 'c', 'O Python saiu em 1991, antes do Java e do JavaScript.'),
    q('fama', 'O que deixou o Python famoso bem depois?', ['Os videogames', 'Os dados e a inteligência artificial', 'As impressoras'], 'b', 'Com a explosão dos dados e da IA, o Python ficou em todo lugar.'),
  ],
  'python-listas': [
    q('comeco', 'A contagem de uma lista começa em qual número?', ['Zero', 'Um', 'Dez'], 'a', 'O primeiro item da lista está na posição zero.'),
    q('append', 'Para pôr mais um item no fim da lista, você usa…', ['print', 'append', 'def'], 'b', 'O append acrescenta um item no fim da lista.'),
    q('for', 'O que o for faz com uma lista?', ['Apaga a lista', 'Ordena a lista', 'Passa por cada item, um de cada vez'], 'c', 'O for repete o mesmo código para cada item da lista.'),
  ],
  'python-funcoes': [
    q('def', 'Qual palavra cria uma função no Python?', ['def', 'func', 'new'], 'a', 'Com def você dá um nome à função e diz o que ela recebe.'),
    q('return', 'Para que serve o return?', ['Para repetir a função', 'Para devolver um resultado', 'Para apagar a função'], 'b', 'O return devolve um valor, que você pode guardar numa variável.'),
    q('vantagem', 'Qual a grande vantagem de uma função?', ['Deixa o computador mais rápido', 'Muda a cor da tela', 'Reaproveitar o código quantas vezes quiser'], 'c', 'Você escreve uma vez e chama pelo nome sempre que precisar.'),
  ],
  'python-voar': [
    q('comando', 'Qual comando abre o quadrinho sobre voar?', ['import antigravity', 'print("voar")', 'fly()'], 'a', 'O import antigravity é um dos segredinhos do Python.'),
    q('easter', 'Como se chamam esses segredinhos escondidos?', ['Bugs', 'Easter eggs', 'Cookies'], 'b', 'Easter eggs são surpresas escondidas, como os ovos de Páscoa.'),
  ],

  // ── JavaScript ──────────────────────────────────────────────────────────
  'javascript-aula': [
    q('onde', 'Onde o JavaScript roda?', ['Só em servidores', 'Em todo navegador, e também em servidores e apps', 'Só no celular'], 'b', 'Todo navegador entende JavaScript, e ele vai além: servidores, apps e jogos.'),
    q('const', 'Quando usar const?', ['Para o que não muda', 'Para o que vai mudar', 'Para mostrar mensagens'], 'a', 'Const é para valores que não mudam; let, para os que mudam.'),
    q('log', 'Onde aparece a mensagem do console.log?', ['Na impressora', 'Na barra de endereço', 'No console, a área de mensagens do navegador'], 'c', 'O console.log escreve no console do navegador.'),
  ],
  'javascript-dez-dias': [
    q('tempo', 'Em quanto tempo saiu a primeira versão do JavaScript?', ['Dez anos', 'Mais ou menos dez dias', 'Um dia'], 'b', 'Brendan Eich fez a primeira versão em cerca de dez dias, em 1995.'),
    q('nome', 'Qual foi o primeiro nome do JavaScript?', ['Mocha', 'Java', 'Python'], 'a', 'Foi Mocha, depois LiveScript e só então JavaScript.'),
  ],
  'javascript-conta': [
    q('porque', 'Por que 0,1 mais 0,2 não dá exatamente 0,3?', ['O JavaScript tem um defeito', 'O computador estava lento', 'Alguns números quebrados não cabem certinho em binário'], 'c', 'O computador guarda números em binário, e alguns decimais ficam aproximados.'),
    q('dinheiro', 'Como quem programa dinheiro evita esse problema?', ['Conta em centavos, com números inteiros', 'Arredonda tudo para cima', 'Usa outra calculadora'], 'a', 'Com inteiros (centavos), a conta sempre fecha.'),
  ],
  'javascript-decisoes': [
    q('if', 'O que o if faz?', ['Repete o código', 'Testa uma condição e decide o que rodar', 'Cria uma lista'], 'b', 'Se a condição for verdade, roda o que está nas chaves; se não, vai para o else.'),
    q('tres', 'Por que comparar com três iguais?', ['Confere o valor e também o tipo', 'É mais rápido de digitar', 'Para somar números'], 'a', 'Com três iguais, o JavaScript não converte tipos escondido.'),
    q('push', 'O que o push faz num array?', ['Apaga o primeiro item', 'Ordena o array', 'Põe mais um item no fim'], 'c', 'O push acrescenta um valor no fim do array.'),
  ],
  'javascript-cliques': [
    q('funcao', 'Quando uma função roda?', ['Sozinha, o tempo todo', 'Quando alguém chama', 'Nunca'], 'b', 'A função é um bloco com nome que só roda quando é chamado.'),
    q('evento', 'Clique, toque e tecla apertada são exemplos de…', ['Eventos', 'Variáveis', 'Tags'], 'a', 'São eventos, e o JavaScript pode reagir a cada um.'),
    q('receita', 'Qual a receita de um site interativo?', ['HTML e imagens', 'Só CSS', 'Função mais evento'], 'c', 'Uma função que roda quando acontece um evento, como o clique.'),
  ],
  'javascript-java': [
    q('igual', 'Java e JavaScript são a mesma coisa?', ['Sim', 'Não, são bem diferentes', 'Só no celular'], 'b', 'São tão diferentes quanto carro e carpete.'),
    q('nome', 'Por que o nome virou JavaScript?', ['Para pegar carona na fama do Java', 'Porque foi feito pela mesma empresa', 'Por causa do café'], 'a', 'Foi marketing: o Java estava na moda.'),
  ],

  // ── TypeScript ──────────────────────────────────────────────────────────
  'typescript-aula': [
    q('super', 'Qual é o superpoder do TypeScript?', ['Cores', 'Sons', 'Os tipos'], 'c', 'TypeScript é JavaScript com tipos.'),
    q('quem', 'Quem criou o TypeScript?', ['A Microsoft', 'O Google', 'A Apple'], 'a', 'A Microsoft lançou o TypeScript em 2012.'),
    q('erro', 'Quando o TypeScript avisa de um texto no lugar de um número?', ['Só depois que o app quebra', 'Na hora, no editor, antes de rodar', 'Nunca avisa'], 'b', 'Os tipos pegam o erro cedo, ainda no editor.'),
  ],
  'typescript-some': [
    q('navegador', 'O navegador entende TypeScript?', ['Sim, todos', 'Só o Chrome', 'Não: ele vira JavaScript antes'], 'c', 'Um programa transforma o TypeScript em JavaScript e apaga os tipos.'),
    q('vscode', 'Em que linguagem é feito o editor VS Code?', ['TypeScript', 'Python', 'SQL'], 'a', 'O VS Code é feito em TypeScript.'),
  ],
  'typescript-criador': [
    q('antes', 'O que o criador do TypeScript tinha feito antes?', ['Nada', 'O Turbo Pascal e o C sharp', 'O Python'], 'b', 'Anders Hejlsberg criou o Turbo Pascal e o C sharp antes.'),
    q('licao', 'Qual a lição dessa história?', ['A gente aprende com cada projeto e melhora no próximo', 'Só gênios programam', 'Linguagens nunca mudam'], 'a', 'Até quem cria linguagens melhora a cada uma.'),
  ],
  'typescript-objetos': [
    q('type', 'Para que serve a palavra type?', ['Para apagar um objeto', 'Para dar nome a um formato e dizer o tipo de cada campo', 'Para mostrar na tela'], 'b', 'Você descreve o formato uma vez e usa em todo lugar.'),
    q('opcional', 'O que o ponto de interrogação faz num campo?', ['Deixa o campo opcional', 'Apaga o campo', 'Transforma em número'], 'a', 'Com ?, o campo pode estar ali ou não.'),
    q('falta', 'E se faltar um campo obrigatório?', ['Nada acontece', 'O computador desliga', 'O editor avisa antes de rodar'], 'c', 'O TypeScript confere o formato antes do programa rodar.'),
  ],
  'typescript-uniao': [
    q('lista', 'Como dizer que é uma lista de números?', ['number com colchetes depois', 'list number', 'number?'], 'a', 'Colchetes depois do tipo dizem que é uma lista dele.'),
    q('barra', 'O que a barra em pé cria?', ['Um comentário', 'Uma divisão', 'Uma união: só aceita algumas opções'], 'c', 'Com a barra, o tipo aceita só as opções listadas, como pix, cartão ou boleto.'),
    q('ganho', 'O que a união de tipos evita?', ['Erros de digitação nas opções', 'Que o site carregue', 'Cores erradas'], 'a', 'O editor sugere as opções e marca o que estiver fora delas.'),
  ],
  'typescript-go': [
    q('go', 'Em que linguagem a Microsoft anunciou que ia reescrever o verificador do TypeScript?', ['Python', 'Go', 'HTML'], 'b', 'Em 2025, a Microsoft anunciou a versão em Go.'),
    q('porque', 'Por quê?', ['Para ficar perto de dez vezes mais rápido', 'Para mudar o nome', 'Para funcionar só no celular'], 'a', 'Em projetos gigantes, a conferência estava lenta.'),
  ],

  // ── HTML ────────────────────────────────────────────────────────────────
  'html-aula': [
    q('faz', 'O que o HTML faz?', ['Dá ordens ao computador', 'Marca o que cada parte da página é', 'Guarda dados num banco'], 'b', 'O HTML diz: isto é um título, isto é um parágrafo, isto é um link.'),
    q('tags', 'Como se chamam as marcas do HTML?', ['Tags', 'Funções', 'Tabelas'], 'a', 'As tags abrem e fecham, com o conteúdo no meio.'),
    q('alt', 'Para que serve o texto alternativo da imagem?', ['Deixar a imagem maior', 'Mudar a cor', 'Contar o que tem na foto para quem usa leitor de tela'], 'c', 'O leitor de tela lê esse texto para quem não enxerga.'),
  ],
  'html-primeiro-site': [
    q('quem', 'Quem criou o HTML?', ['Tim Berners-Lee', 'Bill Gates', 'Guido van Rossum'], 'a', 'Tim Berners-Lee, num laboratório de física na Suíça.'),
    q('existe', 'O primeiro site do mundo ainda existe?', ['Não, foi apagado', 'Sim, ainda pode ser visitado', 'Só em museu'], 'b', 'Ainda dá para visitar: só texto e links.'),
  ],
  'html-nao-programa': [
    q('resposta', 'HTML é linguagem de programação?', ['Sim', 'Só às vezes', 'Não, ele descreve, não decide'], 'c', 'Programar é decidir e repetir; o HTML só descreve a página.'),
    q('importancia', 'Isso diminui o HTML?', ['Não, sem ele nenhuma página existe', 'Sim, ele é inútil', 'Sim, ninguém usa mais'], 'a', 'O HTML é a base de tudo na web.'),
  ],
  'html-estrutura': [
    q('header', 'Qual etiqueta fica no topo da página?', ['footer', 'header', 'main'], 'b', 'header é o cabeçalho; main, o conteúdo; footer, o rodapé.'),
    q('ol', 'Para uma lista com números, você usa…', ['ol', 'ul', 'img'], 'a', 'ol numera os itens; ul usa bolinhas.'),
    q('porque', 'Por que usar a etiqueta certa?', ['Para o site pesar menos', 'Para mudar a fonte', 'Ajuda buscadores e quem usa leitor de tela'], 'c', 'A estrutura certa explica a página para máquinas e pessoas.'),
  ],
  'html-formularios': [
    q('password', 'O que acontece num campo com type password?', ['As letras viram bolinhas', 'Aparece o teclado com arroba', 'O campo some'], 'a', 'Com password, o que você digita fica escondido.'),
    q('label', 'Para que serve o label?', ['Para enviar o formulário', 'Dizer o que é para digitar, e o leitor de tela lê', 'Para colorir o campo'], 'b', 'Todo campo precisa de um rótulo.'),
    q('input', 'Cada campo de digitar é um…', ['form', 'button', 'input'], 'c', 'O form envolve tudo; cada campo é um input.'),
  ],
  'html-alt': [
    q('leitor', 'Como uma pessoa cega navega na internet?', ['Com um leitor de tela', 'Não navega', 'Só por telefone'], 'a', 'O leitor de tela lê a página em voz alta.'),
    q('nome', 'Como se chama fazer sites que todo mundo consegue usar?', ['Velocidade', 'Acessibilidade', 'Segurança'], 'b', 'Acessibilidade começa em detalhes como o alt.'),
  ],

  // ── CSS ─────────────────────────────────────────────────────────────────
  'css-aula': [
    q('faz', 'O que o CSS faz?', ['Guarda dados', 'Diz como cada parte aparece: cor, tamanho e posição', 'Cria o servidor'], 'b', 'O HTML monta, o CSS veste.'),
    q('regra', 'Uma regra de CSS tem quais partes?', ['Quem vai mudar e, entre chaves, o que muda', 'Só um número', 'Um título e um link'], 'a', 'Primeiro o seletor, depois as propriedades entre chaves.'),
    q('flex', 'Para arrumar itens lado a lado, usamos…', ['print', 'SELECT', 'flex'], 'c', 'Com flex, os itens se organizam sozinhos numa linha.'),
  ],
  'css-tabelas': [
    q('antes', 'Como os sites eram montados antes do CSS ficar popular?', ['Com tabelas invisíveis', 'Com vídeos', 'Com planilhas'], 'a', 'Tabelas eram usadas só para posicionar as coisas.'),
    q('objetivo', 'Para que o CSS foi proposto?', ['Para fazer jogos', 'Para separar o conteúdo da aparência', 'Para guardar senhas'], 'b', 'Håkon Lie propôs o CSS em 1994 com essa ideia.'),
  ],
  'css-cores': [
    q('pares', 'Os seis símbolos de uma cor são três pares de quê?', ['Vermelho, verde e azul', 'Preto, branco e cinza', 'Amarelo, rosa e roxo'], 'a', 'Cada par é a força de uma luz: vermelho, verde e azul.'),
    q('max', 'Qual é o máximo de cada par?', ['99', '00', 'FF'], 'c', 'Vai de 00 até FF.'),
  ],
  'css-caixas': [
    q('caixa', 'No CSS, o que é uma caixa?', ['Só as imagens', 'Tudo na página', 'Só os botões'], 'b', 'Títulos, botões, imagens: tudo é uma caixa.'),
    q('padding', 'O padding é…', ['O espaço de dentro, entre o conteúdo e a borda', 'O espaço de fora', 'A cor da borda'], 'a', 'Padding é dentro; margin é fora.'),
    q('border', 'O que o box-sizing border-box faz?', ['Apaga a borda', 'Centraliza a caixa', 'A largura escolhida já inclui padding e borda'], 'c', 'Assim, as contas de largura ficam previsíveis.'),
  ],
  'css-responsivo': [
    q('comeca', 'O design responsivo começa por qual tela?', ['Pelo celular', 'Pela TV', 'Pelo computador'], 'a', 'Primeiro o celular, depois as telas largas.'),
    q('media', 'O que o media faz?', ['Toca um vídeo', 'Dá uma regra só para certas telas, como as largas', 'Muda o idioma'], 'b', 'Com media, os cards ficam lado a lado só em telas largas.'),
    q('medidas', 'Para nada vazar da tela, prefira…', ['Medidas fixas enormes', 'Imagens maiores', 'Porcentagens e larguras máximas'], 'c', 'Medidas flexíveis se ajustam a cada tela.'),
  ],
  'css-centralizar': [
    q('hoje', 'Como se centraliza uma caixa hoje?', ['Com flex, em poucas linhas', 'Com tabelas', 'Não dá'], 'a', 'Com flex, na horizontal e na vertical.'),
    q('moral', 'Qual a moral da história?', ['CSS é impossível', 'As linguagens evoluem', 'Ninguém usa CSS'], 'b', 'O que era difícil ontem pode ser fácil hoje.'),
  ],

  // ── SQL ─────────────────────────────────────────────────────────────────
  'sql-aula': [
    q('where', 'Qual comando filtra as linhas?', ['FROM', 'WHERE', 'SELECT'], 'b', 'SELECT escolhe, FROM diz de onde, WHERE filtra.'),
    q('tabela', 'Numa tabela, cada linha é…', ['Um registro', 'Uma coluna', 'Um banco'], 'a', 'Cada linha é um registro; cada coluna, uma informação.'),
    q('como', 'No SQL, você diz…', ['Como procurar, passo a passo', 'A cor da tabela', 'O que quer, e o banco se vira para achar'], 'c', 'Você descreve o resultado, não o caminho.'),
  ],
  'sql-sequel': [
    q('nome', 'Qual era o nome original do SQL?', ['SEQUEL', 'QUERY', 'DATA'], 'a', 'Nasceu na IBM como SEQUEL.'),
    q('fala', 'Qual o jeito certo de falar SQL?', ['Só letra por letra', 'Os dois jeitos estão certos', 'Só síquel'], 'b', 'Letra por letra ou "síquel": ambos valem.'),
  ],
  'sql-todo-app': [
    q('xp', 'Onde fica guardado o seu XP no app?', ['Num papel', 'No navegador apenas', 'Num banco de dados que entende SQL'], 'c', 'Como em lojas, bancos e jogos online.'),
    q('idade', 'Há quanto tempo o SQL existe?', ['Mais de cinquenta anos', 'Dois anos', 'Dez anos'], 'a', 'E ainda é dos mais pedidos em vagas.'),
  ],
  'sql-ordenar': [
    q('order', 'O que o ORDER BY faz?', ['Apaga linhas', 'Ordena pela coluna escolhida', 'Soma valores'], 'b', 'Sem dizer nada, ordena do menor para o maior.'),
    q('desc', 'Para ordenar do maior para o menor, use…', ['DESC', 'LIMIT', 'WHERE'], 'a', 'DESC inverte a ordem, como num ranking.'),
    q('limit', 'O que o LIMIT 3 faz?', ['Ordena por 3 colunas', 'Soma 3', 'Fica só com as 3 primeiras linhas'], 'c', 'O LIMIT corta a lista: o pódio.'),
  ],
  'sql-contar': [
    q('count', 'Qual comando conta as linhas?', ['AVG', 'COUNT', 'SUM'], 'b', 'COUNT conta; SUM soma; AVG tira a média.'),
    q('avg', 'Para a média de uma coluna, use…', ['AVG', 'ORDER BY', 'LIMIT'], 'a', 'AVG calcula a média.'),
    q('group', 'O GROUP BY faz…', ['Ordenar', 'Apagar grupos', 'O resumo por grupo, como a média de cada turma'], 'c', 'Um resumo por grupo, numa pergunta só.'),
  ],
  'sql-nome-perigoso': [
    q('nome', 'Como se chama o ataque da história?', ['Injeção de SQL', 'Vírus de e-mail', 'Senha fraca'], 'a', 'O sistema juntou o texto digitado direto no comando.'),
    q('protecao', 'Qual é a proteção?', ['Proibir nomes longos', 'Consultas com parâmetros', 'Desligar o banco à noite'], 'b', 'Com parâmetros, o que foi digitado é tratado só como texto.'),
  ],

  // ── Aulas com quadro de caminho e comparação (videoLessonsExtra.ts) ─────
  'python-dicionarios': [
    q('busca', 'Num dicionário, você acha um valor pelo…', ['Nome da chave', 'Número da posição', 'Tamanho do texto'], 'a', 'O dicionário guarda pelo nome; a lista, pela posição.'),
    q('formato', 'Como é cada item de um dicionário?', ['Só um valor', 'Chave, dois pontos e valor', 'Um número e uma vírgula'], 'b', 'Por exemplo: "nome": "Ana".'),
    q('uso', 'Para que um dicionário é ótimo?', ['Para repetir código', 'Para desenhar na tela', 'Para guardar a ficha de um aluno ou produto'], 'c', 'É uma ficha com nomes.'),
  ],
  'python-erros': [
    q('ler', 'Por onde começar a ler uma mensagem de erro?', ['Pela última linha', 'Pela primeira palavra', 'Não precisa ler'], 'a', 'A última linha diz o tipo do erro e o motivo.'),
    q('try', 'O que o try e o except fazem?', ['Apagam o erro do código', 'Tratam o erro sem derrubar o programa', 'Deixam o código mais rápido'], 'b', 'Se der erro no try, o programa vai para o except.'),
    q('erro', 'O que um erro significa?', ['Que você não sabe programar', 'Que o computador quebrou', 'O computador contando o que não entendeu'], 'c', 'A mensagem de erro é uma pista.'),
  ],
  'javascript-objetos': [
    q('objeto', 'Para que serve um objeto?', ['Juntar as informações de uma coisa num lugar só', 'Repetir código', 'Desenhar formas'], 'a', 'Nome, pontos e nível do jogador, tudo junto.'),
    q('ponto', 'Como ler os pontos do jogador?', ['jogador[pontos]', 'jogador.pontos', 'pontos.jogador'], 'b', 'O ponto entra no objeto e pega a propriedade.'),
    q('placar', 'Uma lista de objetos vira…', ['Um erro', 'Uma cor', 'Um placar inteiro'], 'c', 'Um objeto por jogador, todos numa lista.'),
  ],
  'javascript-esperar': [
    q('await', 'O que o await faz?', ['Espera a resposta sem travar a página', 'Trava a página até acabar', 'Apaga a resposta'], 'a', 'A página continua funcionando enquanto espera.'),
    q('async', 'Onde dá para usar o await?', ['Em qualquer linha', 'Dentro de uma função marcada com async', 'Só no HTML'], 'b', 'O await só vale dentro de uma função async.'),
    q('fetch', 'Quem faz o pedido para o servidor?', ['console.log', 'push', 'fetch'], 'c', 'O fetch pede; o await espera a resposta.'),
  ],
  'typescript-funcoes': [
    q('retorno', 'Onde fica o tipo do que a função devolve?', ['Depois dos parênteses', 'Antes do nome', 'Dentro do return'], 'a', 'Por exemplo: (a: number, b: number): number.'),
    q('erro', 'E se chamarem a função com um texto no lugar do número?', ['Funciona igual', 'O editor reclama na hora', 'O app apaga a função'], 'b', 'O erro aparece antes de rodar.'),
    q('vira', 'No fim, o código TypeScript vira…', ['Python', 'Uma imagem', 'JavaScript'], 'c', 'Os tipos são conferidos e depois apagados.'),
  ],
  'typescript-null': [
    q('null', 'O que o null representa?', ['Um valor que não existe', 'O número zero', 'Um erro do editor'], 'a', 'Como a foto que o usuário ainda não pôs.'),
    q('conferir', 'O que o TypeScript exige antes de usar um valor que pode faltar?', ['Nada', 'Que você confira se ele existe', 'Que você apague o valor'], 'b', 'Assim o app não quebra com um valor vazio.'),
    q('atalho', 'O que faz o ponto de interrogação antes do ponto?', ['Mostra uma pergunta', 'Repete a conta', 'Lê só se o valor existir, sem quebrar'], 'c', 'Se faltar, o resultado fica vazio em vez de dar erro.'),
  ],
  'html-tabelas': [
    q('tr', 'Na tabela, o que é o tr?', ['Uma linha', 'Uma imagem', 'O título da página'], 'a', 'tr é a linha; td, cada célula.'),
    q('th', 'Para que serve o th?', ['Para apagar a coluna', 'Para o título de cada coluna', 'Para cores'], 'b', 'O leitor de tela usa esses títulos.'),
    q('uso', 'Tabela serve para…', ['Arrumar a página inteira', 'Fazer animações', 'Mostrar dados em linhas e colunas'], 'c', 'Para arrumar a página, use CSS.'),
  ],
  'html-midia': [
    q('controls', 'O que o controls faz no vídeo?', ['Mostra os botões de tocar, pausar e volume', 'Deixa o vídeo maior', 'Esconde o vídeo'], 'a', 'São botões prontos, sem programar nada.'),
    q('audio', 'Para colocar um podcast na página, você usa…', ['video', 'audio', 'img'], 'b', 'A etiqueta audio toca só o som.'),
    q('legenda', 'Por que pôr legendas?', ['Para o vídeo carregar mais rápido', 'Porque é obrigatório no HTML', 'Para quem não escuta, ou está num lugar barulhento'], 'c', 'Legenda faz todo mundo entender.'),
  ],
  'css-grid': [
    q('grid', 'Quando usar o grid?', ['Para linhas e colunas ao mesmo tempo', 'Só para textos', 'Para tocar som'], 'a', 'Como numa galeria de fotos.'),
    q('fr', 'O que quer dizer 1fr?', ['Um pixel', 'Uma fração do espaço que sobra', 'Uma fonte'], 'b', 'Três frações iguais dão três colunas iguais.'),
    q('gap', 'O gap é…', ['A cor da grade', 'O tamanho da letra', 'O espaço entre os itens'], 'c', 'Nada de margem em cada item.'),
  ],
  'css-movimento': [
    q('transition', 'O que o transition faz?', ['Deixa a troca de estilo suave', 'Apaga o botão', 'Muda o idioma'], 'a', 'A cor muda devagar, em vez de pular.'),
    q('hover', 'O que é o hover?', ['Um clique duplo', 'Quando o mouse está em cima', 'Quando a página carrega'], 'b', 'A regra do hover vale enquanto o mouse está sobre o item.'),
    q('quanto', 'Qual é um bom jeito de usar movimento?', ['Tudo se mexendo', 'Bem lento e exagerado', 'Rápido e discreto'], 'c', 'Pouco é mais: até meio segundo.'),
  ],
  'sql-juntar': [
    q('join', 'Para que serve o JOIN?', ['Para juntar duas tabelas', 'Para apagar linhas', 'Para ordenar'], 'a', 'Por exemplo, alunos com as suas turmas.'),
    q('on', 'O que o ON diz?', ['A cor da tabela', 'Qual coluna liga uma tabela na outra', 'Quantas linhas mostrar'], 'b', 'É a ponte entre as duas tabelas.'),
    q('porque', 'Por que separar em tabelas?', ['Porque o SQL obriga', 'Para ocupar mais espaço', 'Para mudar cada dado num lugar só'], 'c', 'Se a turma muda de nome, muda uma vez só.'),
  ],
  'sql-mudar': [
    q('insert', 'Qual comando põe uma linha nova?', ['INSERT', 'UPDATE', 'DELETE'], 'a', 'INSERT põe; UPDATE muda; DELETE apaga.'),
    q('where', 'O que acontece com um UPDATE sem WHERE?', ['Nada', 'Muda todas as linhas', 'Muda só a primeira'], 'b', 'Sem WHERE, a mudança vale para a tabela inteira.'),
    q('antes', 'O que fazer antes de um DELETE?', ['Desligar o banco', 'Apagar tudo e recomeçar', 'Rodar um SELECT com o mesmo WHERE e conferir'], 'c', 'Assim você vê exatamente o que vai sumir.'),
  ],
};

/** As perguntas de uma videoaula (vazio se ela não tiver). */
export const checksOf = (videoId: string): VideoCheck[] => videoChecks[videoId] ?? [];
