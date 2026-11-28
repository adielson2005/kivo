/**
 * Videoaulas: o mascote explica, falando com a voz do app e mexendo a boca junto com ela,
 * enquanto o quadro ao lado mostra o código, a lista ou o número da cena.
 *
 * Cada tecnologia é uma matéria (as mesmas de `courses`), com as aulas em sequência (a
 * primeira é a introdução; as seguintes estão em videoLessonsMore.ts) e as curiosidades. A fala (`say`) é o que a voz lê; o quadro (`board`) é o que aparece.
 * As falas entram na lista de áudios gerados de antemão (content/speechTexts.ts).
 *
 * Escreva a fala como se conversasse com alguém da sua idade: frases curtas, uma ideia por
 * frase, sem símbolos de código no meio (a voz lê "print", não "print(…)").
 */
import type { MascotFace, MascotPose } from '@/components/mascot/mascotSvg';
import type { CodeLang } from '@/domain/highlight';

import { type Course, courses } from './courses';
import { lessonOrder } from './themes';
import { extraVideoLessons } from './videoLessonsExtra';
import { moreVideoLessons } from './videoLessonsMore';

export type Board =
  | { kind: 'title'; title: string; subtitle?: string }
  /** `focus`: as linhas que a fala está explicando ficam marcadas. */
  | { kind: 'code'; lang: CodeLang; lines: string[]; caption?: string; focus?: number[] }
  | { kind: 'points'; title?: string; items: string[] }
  | { kind: 'fact'; value: string; label: string }
  /** Etapas em sequência, com setas: o caminho de um dado, de um pedido, de um processo. */
  | { kind: 'flow'; title?: string; steps: string[] }
  /** Dois lados para comparar (antes e depois, certo e errado, isto e aquilo). */
  | { kind: 'compare'; left: { title: string; items: string[] }; right: { title: string; items: string[] } };

export type VideoScene = { say: string; board: Board; pose?: MascotPose; face?: MascotFace };

export type VideoKind = 'aula' | 'curiosidade';

export type VideoLesson = {
  id: string;
  subject: Course['id'];
  kind: VideoKind;
  title: string;
  summary: string;
  scenes: VideoScene[];
};

export type Subject = Course;

/** As matérias: uma por tecnologia, na ordem dos cursos. */
export const subjects: Subject[] = courses;

const firstVideoLessons: VideoLesson[] = [
  // ── Python ──────────────────────────────────────────────────────────────
  {
    id: 'python-aula',
    subject: 'python',
    kind: 'aula',
    title: 'O que é Python',
    summary: 'A linguagem mais fácil de ler: para que serve e o seu primeiro programa.',
    scenes: [
      {
        say: 'E aí, tudo certo? Hoje a gente vai conhecer o Python, uma das linguagens mais usadas do mundo.',
        board: { kind: 'title', title: 'Python', subtitle: 'Linguagem de programação' },
        pose: 'wave',
      },
      {
        say: 'Ele foi criado por Guido van Rossum e lançado em 1991. A ideia era ter um código que desse para ler quase como um texto.',
        board: { kind: 'fact', value: '1991', label: 'Ano em que o Python foi lançado' },
        pose: 'point',
      },
      {
        say: 'Com Python dá para analisar dados, criar inteligência artificial, automatizar tarefas chatas e fazer o servidor de um site.',
        board: { kind: 'points', title: 'Onde ele aparece', items: ['Dados e gráficos', 'Inteligência artificial', 'Automação de tarefas', 'Servidores de sites'] },
        pose: 'laptop',
      },
      {
        say: 'Olha o primeiro programa. A função print mostra uma mensagem na tela. Só uma linha, e já funciona.',
        board: { kind: 'code', lang: 'python', lines: ['print("Olá, mundo!")'], caption: 'Mostra a mensagem na tela' },
        pose: 'point',
      },
      {
        say: 'Agora uma variável. Ela é como uma caixinha com nome, onde você guarda um valor para usar depois.',
        board: { kind: 'code', lang: 'python', lines: ['nome = "Ana"', 'idade = 15', 'print(nome, "tem", idade, "anos")'], caption: 'Duas caixinhas: nome e idade' },
        pose: 'think',
      },
      {
        say: 'Um detalhe importante: no Python, o espaço no começo da linha conta. É ele que mostra o que fica dentro de um se.',
        board: { kind: 'code', lang: 'python', lines: ['if idade >= 15:', '    print("Pode entrar")', 'else:', '    print("Ainda não")'], caption: 'O recuo mostra o que está dentro' },
        pose: 'point',
        face: 'curious',
      },
      {
        say: 'Resumindo: Python é fácil de ler, serve para muita coisa e é um ótimo primeiro passo. Bora praticar!',
        board: { kind: 'points', title: 'Para lembrar', items: ['print mostra na tela', 'Variável guarda um valor', 'O recuo da linha conta'] },
        pose: 'celebrate',
      },
    ],
  },
  {
    id: 'python-nome',
    subject: 'python',
    kind: 'curiosidade',
    title: 'O nome não vem da cobra',
    summary: 'De onde veio o nome Python, e um segredo escondido na linguagem.',
    scenes: [
      {
        say: 'Você acha que o nome Python vem da cobra? Quase todo mundo acha.',
        board: { kind: 'title', title: 'Por que Python?', subtitle: 'Curiosidade' },
        pose: 'think',
        face: 'curious',
      },
      {
        say: 'Na verdade, o criador era fã de um grupo de comédia inglês chamado Monty Python. O nome é uma homenagem a eles.',
        board: { kind: 'fact', value: 'Monty Python', label: 'Grupo de comédia que inspirou o nome' },
        pose: 'point',
        face: 'joy',
      },
      {
        say: 'E tem mais: o Python esconde um poema. Escreva import this e ele mostra as regras de como escrever um bom código.',
        board: { kind: 'code', lang: 'python', lines: ['import this', '# Bonito é melhor que feio.', '# Simples é melhor que complexo.'], caption: 'O Zen do Python (trecho traduzido)' },
        pose: 'laptop',
      },
      {
        say: 'Simples é melhor que complexo. Guarda essa, porque vale para qualquer linguagem.',
        board: { kind: 'title', title: 'Simples é melhor que complexo' },
        pose: 'thumbsUp',
      },
    ],
  },
  {
    id: 'python-idade',
    subject: 'python',
    kind: 'curiosidade',
    title: 'Mais velho que o Java',
    summary: 'O Python parece novo, mas nasceu antes de muita linguagem famosa.',
    scenes: [
      {
        say: 'Muita gente acha que o Python é uma linguagem nova, porque ele está em todo lugar hoje.',
        board: { kind: 'title', title: 'Python é novo?', subtitle: 'Curiosidade' },
        pose: 'think',
      },
      {
        say: 'Mas ele saiu em 1991. O Java veio só em 1995, e o JavaScript também.',
        board: { kind: 'points', title: 'Quem nasceu primeiro', items: ['1991: Python', '1995: Java', '1995: JavaScript'] },
        pose: 'point',
        face: 'curious',
      },
      {
        say: 'Ele ficou famoso mesmo bem depois, quando os dados e a inteligência artificial explodiram. Às vezes, a hora certa chega mais tarde.',
        board: { kind: 'fact', value: '30+', label: 'Anos de Python e contando' },
        pose: 'thumbsUp',
      },
    ],
  },

  // ── JavaScript ──────────────────────────────────────────────────────────
  {
    id: 'javascript-aula',
    subject: 'javascript',
    kind: 'aula',
    title: 'O que é JavaScript',
    summary: 'A linguagem que faz os sites reagirem quando você toca, clica e digita.',
    scenes: [
      {
        say: 'Fala, pessoal! Agora é a vez do JavaScript, a linguagem que dá vida às páginas da internet.',
        board: { kind: 'title', title: 'JavaScript', subtitle: 'Linguagem de programação' },
        pose: 'wave',
      },
      {
        say: 'Todo navegador entende JavaScript. Quando você clica num botão e algo muda na hora, quase sempre é ele trabalhando.',
        board: { kind: 'points', title: 'O que ele faz numa página', items: ['Responde a cliques e toques', 'Mostra e esconde partes', 'Confere formulários', 'Busca dados sem recarregar'] },
        pose: 'point',
      },
      {
        say: 'Ele não fica só no navegador. Com ele também dá para fazer servidores, aplicativos e até jogos.',
        board: { kind: 'points', title: 'Além do navegador', items: ['Servidores', 'Aplicativos de celular', 'Jogos'] },
        pose: 'laptop',
      },
      {
        say: 'Para guardar valores, usamos const ou let. Const é para o que não muda. Let é para o que vai mudar.',
        board: { kind: 'code', lang: 'javascript', lines: ['const nome = "Ana";', 'let pontos = 0;', 'pontos = pontos + 10;'], caption: 'const não muda, let muda' },
        pose: 'think',
      },
      {
        say: 'E para mostrar uma mensagem, usamos console ponto log. A mensagem aparece no console, que é a área de mensagens do navegador.',
        board: { kind: 'code', lang: 'javascript', lines: ['console.log("Olá, " + nome);', '// Olá, Ana'], caption: 'Junta o texto com a variável' },
        pose: 'point',
      },
      {
        say: 'Fechou: JavaScript deixa a página viva, roda em todo navegador e vai muito além dele.',
        board: { kind: 'points', title: 'Para lembrar', items: ['Roda em todo navegador', 'const não muda, let muda', 'console.log mostra mensagens'] },
        pose: 'celebrate',
      },
    ],
  },
  {
    id: 'javascript-dez-dias',
    subject: 'javascript',
    kind: 'curiosidade',
    title: 'Criado em dez dias',
    summary: 'A primeira versão foi feita às pressas, e o nome foi jogada de marketing.',
    scenes: [
      {
        say: 'Sabia que a primeira versão do JavaScript foi feita em mais ou menos dez dias?',
        board: { kind: 'fact', value: '10 dias', label: 'Tempo da primeira versão, em 1995' },
        pose: 'point',
        face: 'joy',
      },
      {
        say: 'Foi Brendan Eich, na empresa Netscape, em 1995. Eles precisavam de uma linguagem simples para o navegador, e rápido.',
        board: { kind: 'title', title: 'Netscape, 1995', subtitle: 'Brendan Eich' },
        pose: 'laptop',
      },
      {
        say: 'E o nome? Primeiro foi Mocha, depois LiveScript. Virou JavaScript porque o Java estava na moda. Uma linguagem não tem nada a ver com a outra.',
        board: { kind: 'points', title: 'Os nomes', items: ['Mocha', 'LiveScript', 'JavaScript'] },
        pose: 'think',
        face: 'curious',
      },
    ],
  },
  {
    id: 'javascript-conta',
    subject: 'javascript',
    kind: 'curiosidade',
    title: 'A conta que não fecha',
    summary: 'Por que 0,1 mais 0,2 não dá exatamente 0,3 no computador.',
    scenes: [
      {
        say: 'Quanto é zero vírgula um mais zero vírgula dois? Fácil, zero vírgula três. Pois o JavaScript discorda.',
        board: { kind: 'code', lang: 'javascript', lines: ['0.1 + 0.2', '// 0.30000000000000004'], caption: 'Teste no console do navegador' },
        pose: 'think',
        face: 'curious',
      },
      {
        say: 'Não é defeito do JavaScript. O computador guarda números em binário, e alguns números quebrados não cabem certinho em binário.',
        board: { kind: 'points', title: 'Por que acontece', items: ['O computador conta em binário', '0,1 vira uma dízima em binário', 'Sobra um restinho no fim'] },
        pose: 'point',
      },
      {
        say: 'Por isso, quem programa dinheiro costuma contar em centavos, com números inteiros. Assim a conta sempre fecha.',
        board: { kind: 'code', lang: 'javascript', lines: ['const preco = 1050; // R$ 10,50 em centavos', 'const total = preco * 2; // 2100'], caption: 'Dinheiro em centavos' },
        pose: 'thumbsUp',
      },
    ],
  },

  // ── TypeScript ──────────────────────────────────────────────────────────
  {
    id: 'typescript-aula',
    subject: 'typescript',
    kind: 'aula',
    title: 'O que é TypeScript',
    summary: 'JavaScript com tipos: o editor avisa do erro antes de o programa rodar.',
    scenes: [
      {
        say: 'Bora falar de TypeScript! Ele é o JavaScript com um superpoder: os tipos.',
        board: { kind: 'title', title: 'TypeScript', subtitle: 'JavaScript com tipos' },
        pose: 'wave',
      },
      {
        say: 'Foi criado pela Microsoft em 2012. A ideia era ajudar times grandes a errar menos em projetos enormes.',
        board: { kind: 'fact', value: '2012', label: 'Lançado pela Microsoft' },
        pose: 'point',
      },
      {
        say: 'Tipo é o jeito de dizer o que cada valor pode ser. Número, texto, verdadeiro ou falso.',
        board: { kind: 'code', lang: 'typescript', lines: ['let idade: number = 15;', 'let nome: string = "Leo";', 'let aprovado: boolean = true;'], caption: 'number, string e boolean' },
        pose: 'think',
      },
      {
        say: 'Olha que legal. Se você passar um texto onde a função espera um número, o editor marca o erro na hora, antes de rodar.',
        board: { kind: 'code', lang: 'typescript', lines: ['function dobro(n: number): number {', '  return n * 2;', '}', 'dobro("5"); // erro: "5" é texto'], caption: 'O erro aparece antes de rodar' },
        pose: 'point',
        face: 'curious',
      },
      {
        say: 'Resumo: TypeScript é JavaScript com tipos, e os tipos pegam erros cedo. Menos susto quando o app já está no ar.',
        board: { kind: 'points', title: 'Para lembrar', items: ['É JavaScript com tipos', 'O tipo diz o que o valor pode ser', 'O erro aparece antes de rodar'] },
        pose: 'celebrate',
      },
    ],
  },
  {
    id: 'typescript-some',
    subject: 'typescript',
    kind: 'curiosidade',
    title: 'O navegador nem vê',
    summary: 'O TypeScript vira JavaScript antes de chegar ao navegador.',
    scenes: [
      {
        say: 'Aqui vai uma curiosidade: nenhum navegador entende TypeScript.',
        board: { kind: 'title', title: 'E o navegador?', subtitle: 'Curiosidade' },
        pose: 'think',
        face: 'curious',
      },
      {
        say: 'Antes de publicar, um programa transforma o TypeScript em JavaScript e apaga os tipos. Os tipos só existem para ajudar você enquanto escreve.',
        board: { kind: 'code', lang: 'typescript', lines: ['// Você escreve:', 'let nota: number = 9;', '// O navegador recebe:', 'let nota = 9;'], caption: 'Os tipos somem no fim' },
        pose: 'point',
      },
      {
        say: 'E sabe o editor VS Code, que muita gente usa para programar? Ele mesmo é feito em TypeScript.',
        board: { kind: 'fact', value: 'VS Code', label: 'Editor escrito em TypeScript' },
        pose: 'laptop',
        face: 'joy',
      },
    ],
  },
  {
    id: 'typescript-criador',
    subject: 'typescript',
    kind: 'curiosidade',
    title: 'Um criador repetente',
    summary: 'O mesmo engenheiro criou várias linguagens famosas.',
    scenes: [
      {
        say: 'O principal criador do TypeScript é Anders Hejlsberg. E não foi a primeira linguagem dele.',
        board: { kind: 'title', title: 'Anders Hejlsberg', subtitle: 'Curiosidade' },
        pose: 'point',
      },
      {
        say: 'Antes, ele já tinha criado o Turbo Pascal e depois o C sharp, duas linguagens muito usadas.',
        board: { kind: 'points', title: 'Linguagens dele', items: ['Turbo Pascal', 'C#', 'TypeScript'] },
        pose: 'think',
        face: 'curious',
      },
      {
        say: 'Ou seja: até quem cria linguagens aprende com cada uma e melhora na próxima. Com você é igual.',
        board: { kind: 'title', title: 'Cada projeto ensina o próximo' },
        pose: 'thumbsUp',
      },
    ],
  },

  // ── HTML ────────────────────────────────────────────────────────────────
  {
    id: 'html-aula',
    subject: 'html',
    kind: 'aula',
    title: 'O que é HTML',
    summary: 'A estrutura de toda página: títulos, textos, links e imagens.',
    scenes: [
      {
        say: 'E aí! Toda página da internet começa com HTML. Bora entender como ele funciona.',
        board: { kind: 'title', title: 'HTML', subtitle: 'Linguagem de marcação' },
        pose: 'wave',
      },
      {
        say: 'HTML não dá ordens ao computador. Ele marca o que cada parte da página é: isto é um título, isto é um parágrafo, isto é um link.',
        board: { kind: 'points', title: 'HTML marca o que é cada coisa', items: ['Título', 'Parágrafo', 'Link', 'Imagem'] },
        pose: 'point',
      },
      {
        say: 'Essas marcas se chamam tags. Elas abrem e fecham, e o conteúdo fica no meio.',
        board: { kind: 'code', lang: 'html', lines: ['<h1>Meu site</h1>', '<p>Olá, mundo!</p>'], caption: 'h1 é título, p é parágrafo' },
        pose: 'think',
      },
      {
        say: 'O link usa a tag a, e o endereço vai no href. A imagem usa a tag img, com o endereço da imagem e um texto que a descreve.',
        board: { kind: 'code', lang: 'html', lines: ['<a href="https://exemplo.com">Clique aqui</a>', '<img src="foto.png" alt="Meu gato dormindo">'], caption: 'Link e imagem' },
        pose: 'point',
      },
      {
        say: 'Esse texto da imagem é importante. Quem não enxerga usa um leitor de tela, e é ele que conta o que tem na foto.',
        board: { kind: 'fact', value: 'alt', label: 'Descreve a imagem para quem não enxerga' },
        pose: 'thumbsUp',
        face: 'happy',
      },
      {
        say: 'Resumo: HTML é o esqueleto da página. Depois o CSS deixa bonito e o JavaScript faz reagir.',
        board: { kind: 'points', title: 'Para lembrar', items: ['HTML é a estrutura', 'Tags abrem e fecham', 'Imagem sempre com alt'] },
        pose: 'celebrate',
      },
    ],
  },
  {
    id: 'html-primeiro-site',
    subject: 'html',
    kind: 'curiosidade',
    title: 'O primeiro site ainda existe',
    summary: 'A primeira página da web foi ao ar em 1991, e dá para visitar até hoje.',
    scenes: [
      {
        say: 'O HTML foi criado por Tim Berners-Lee, que trabalhava num laboratório de física na Suíça.',
        board: { kind: 'title', title: 'Tim Berners-Lee', subtitle: 'Curiosidade' },
        pose: 'point',
      },
      {
        say: 'Ele queria que os cientistas compartilhassem documentos ligados uns aos outros. Assim nasceu a web, em 1991.',
        board: { kind: 'fact', value: '1991', label: 'O primeiro site vai ao ar' },
        pose: 'laptop',
      },
      {
        say: 'E o mais legal: o primeiro site do mundo ainda pode ser visitado. Só texto e links, sem cor nenhuma.',
        board: { kind: 'code', lang: 'html', lines: ['info.cern.ch'], caption: 'O endereço do primeiro site' },
        pose: 'celebrate',
        face: 'joy',
      },
    ],
  },
  {
    id: 'html-nao-programa',
    subject: 'html',
    kind: 'curiosidade',
    title: 'HTML é programação?',
    summary: 'A diferença entre marcar uma página e programar.',
    scenes: [
      {
        say: 'Tem uma discussão famosa na internet: HTML é linguagem de programação?',
        board: { kind: 'title', title: 'HTML programa?', subtitle: 'Curiosidade' },
        pose: 'think',
        face: 'curious',
      },
      {
        say: 'A resposta é não. Programar é decidir e repetir: se isso, faça aquilo. O HTML não decide nada, ele só descreve.',
        board: { kind: 'points', title: 'Programação tem', items: ['Decisões: se, senão', 'Repetições: enquanto', 'Contas e variáveis'] },
        pose: 'point',
      },
      {
        say: 'Mas isso não diminui o HTML. Sem ele, nenhuma página existe. É a base de tudo na web.',
        board: { kind: 'fact', value: '100%', label: 'Das páginas da web usam HTML' },
        pose: 'thumbsUp',
      },
    ],
  },

  // ── CSS ─────────────────────────────────────────────────────────────────
  {
    id: 'css-aula',
    subject: 'css',
    kind: 'aula',
    title: 'O que é CSS',
    summary: 'Cores, tamanhos e posições: como o CSS deixa a página com cara de app.',
    scenes: [
      {
        say: 'Chegou a hora de deixar a página bonita. Esse é o trabalho do CSS.',
        board: { kind: 'title', title: 'CSS', subtitle: 'Linguagem de estilo' },
        pose: 'wave',
      },
      {
        say: 'O HTML diz o que cada parte é. O CSS diz como ela aparece: cor, tamanho, espaço e posição.',
        board: { kind: 'points', title: 'O CSS cuida de', items: ['Cores', 'Tamanho das letras', 'Espaços', 'Posição na tela'] },
        pose: 'point',
      },
      {
        say: 'Uma regra tem duas partes. Primeiro, quem vai mudar. Depois, entre chaves, o que muda.',
        board: { kind: 'code', lang: 'css', lines: ['h1 {', '  color: blue;', '  font-size: 32px;', '}'], caption: 'Todo título h1 fica azul e grande' },
        pose: 'think',
      },
      {
        say: 'Para arrumar itens lado a lado, usamos o flex. Uma linha e os itens já se organizam sozinhos.',
        board: { kind: 'code', lang: 'css', lines: ['.menu {', '  display: flex;', '  gap: 16px;', '}'], caption: 'Itens do menu lado a lado' },
        pose: 'laptop',
      },
      {
        say: 'E o CSS ajusta a página para cada tela. A mesma página fica boa no celular e no computador.',
        board: { kind: 'fact', value: '1 página', label: 'Boa no celular e no computador' },
        pose: 'point',
      },
      {
        say: 'Fechou: o HTML monta, o CSS veste. Bora testar umas cores!',
        board: { kind: 'points', title: 'Para lembrar', items: ['CSS é a aparência', 'Quem muda, e o que muda', 'flex põe lado a lado'] },
        pose: 'celebrate',
      },
    ],
  },
  {
    id: 'css-tabelas',
    subject: 'css',
    kind: 'curiosidade',
    title: 'Sites feitos com tabelas',
    summary: 'Antes do CSS, montar uma página era bem mais difícil.',
    scenes: [
      {
        say: 'Antes do CSS ficar popular, como os sites eram montados? Com tabelas!',
        board: { kind: 'title', title: 'Antes do CSS', subtitle: 'Curiosidade' },
        pose: 'think',
        face: 'curious',
      },
      {
        say: 'As pessoas usavam tabelas invisíveis, cheias de linhas e colunas, só para colocar uma coisa ao lado da outra. Dava um trabalhão.',
        board: { kind: 'code', lang: 'html', lines: ['<table>', '  <tr><td>Menu</td><td>Texto</td></tr>', '</table>'], caption: 'Layout do jeito antigo' },
        pose: 'point',
      },
      {
        say: 'O CSS foi proposto em 1994 por Håkon Lie, justamente para separar o conteúdo da aparência. Hoje, tabela é só para dados.',
        board: { kind: 'fact', value: '1994', label: 'O CSS é proposto' },
        pose: 'thumbsUp',
      },
    ],
  },
  {
    id: 'css-cores',
    subject: 'css',
    kind: 'curiosidade',
    title: 'Cores em código',
    summary: 'O que significam aqueles códigos de cor com cerquilha.',
    scenes: [
      {
        say: 'Já viu uma cor escrita assim, com uma cerquilha e seis letras e números? Isso é uma cor em código.',
        board: { kind: 'code', lang: 'css', lines: ['color: #FF7A2F;'], caption: 'O laranja da Kivo Lab' },
        pose: 'point',
      },
      {
        say: 'Os seis símbolos são três pares: vermelho, verde e azul. Cada par vai de zero zero até F F, que é o máximo.',
        board: { kind: 'points', title: 'Três pares', items: ['FF: vermelho no máximo', '7A: verde pela metade', '2F: pouco azul'] },
        pose: 'think',
      },
      {
        say: 'Misturando as três luzes, a tela forma milhões de cores. Tem até um jogo de cores aqui no app para treinar isso.',
        board: { kind: 'fact', value: '16 milhões', label: 'De cores possíveis' },
        pose: 'celebrate',
        face: 'joy',
      },
    ],
  },

  // ── SQL ─────────────────────────────────────────────────────────────────
  {
    id: 'sql-aula',
    subject: 'sql',
    kind: 'aula',
    title: 'O que é SQL',
    summary: 'Como fazer perguntas a um banco de dados e receber a resposta certinha.',
    scenes: [
      {
        say: 'E aí! Todo app guarda dados em algum lugar. Para conversar com esses dados, existe o SQL.',
        board: { kind: 'title', title: 'SQL', subtitle: 'Linguagem de consulta' },
        pose: 'wave',
      },
      {
        say: 'Um banco de dados guarda tabelas, parecidas com planilhas. Cada linha é um registro, e cada coluna é uma informação.',
        board: { kind: 'points', title: 'Tabela alunos', items: ['nome: Ana, nota: 9', 'nome: Leo, nota: 6', 'nome: Bia, nota: 8'] },
        pose: 'point',
      },
      {
        say: 'Com o SELECT, você escolhe as colunas. Com o FROM, a tabela. E com o WHERE, você filtra as linhas.',
        board: { kind: 'code', lang: 'sql', lines: ['SELECT nome, nota', 'FROM alunos', 'WHERE nota >= 7;'], caption: 'Quem tirou 7 ou mais' },
        pose: 'think',
      },
      {
        say: 'A resposta seria Ana e Bia. Repara que você diz o que quer, e não como procurar. O banco se vira para achar.',
        board: { kind: 'points', title: 'Resposta', items: ['Ana, 9', 'Bia, 8'] },
        pose: 'point',
        face: 'happy',
      },
      {
        say: 'Resumo: SQL faz perguntas a bancos de dados. SELECT escolhe, FROM diz de onde, WHERE filtra.',
        board: { kind: 'points', title: 'Para lembrar', items: ['SELECT escolhe as colunas', 'FROM diz a tabela', 'WHERE filtra as linhas'] },
        pose: 'celebrate',
      },
    ],
  },
  {
    id: 'sql-sequel',
    subject: 'sql',
    kind: 'curiosidade',
    title: 'O nome que teve de mudar',
    summary: 'O SQL nasceu com outro nome, e por isso tem duas pronúncias.',
    scenes: [
      {
        say: 'O SQL nasceu na IBM, nos anos setenta, com outro nome: SEQUEL.',
        board: { kind: 'fact', value: 'SEQUEL', label: 'O primeiro nome do SQL' },
        pose: 'point',
      },
      {
        say: 'Só que esse nome já era marca de outra empresa. Então tiraram as vogais e ficou SQL.',
        board: { kind: 'points', title: 'De SEQUEL para SQL', items: ['Nome já tinha dono', 'Saíram as vogais', 'Ficou SQL'] },
        pose: 'think',
        face: 'curious',
      },
      {
        say: 'É por isso que até hoje tem gente que fala as três letras, e tem gente que fala síquel. Os dois jeitos estão certos.',
        board: { kind: 'title', title: 'S, Q, L ou síquel?', subtitle: 'Os dois valem' },
        pose: 'thumbsUp',
        face: 'joy',
      },
    ],
  },
  {
    id: 'sql-todo-app',
    subject: 'sql',
    kind: 'curiosidade',
    title: 'Está em todo lugar',
    summary: 'Do seu progresso aqui no app ao saldo do banco: SQL por trás.',
    scenes: [
      {
        say: 'Sabe o seu XP aqui no app? Ele fica guardado num banco de dados que entende SQL.',
        board: { kind: 'title', title: 'SQL no dia a dia', subtitle: 'Curiosidade' },
        pose: 'laptop',
      },
      {
        say: 'Lojas, bancos, redes sociais e jogos online usam bancos de dados assim para guardar contas, compras e pontuações.',
        board: { kind: 'points', title: 'Onde tem SQL', items: ['Lojas online', 'Bancos', 'Redes sociais', 'Jogos online'] },
        pose: 'point',
      },
      {
        say: 'O SQL tem mais de cinquenta anos e continua sendo uma das coisas mais pedidas em vagas de tecnologia. Vale muito aprender.',
        board: { kind: 'fact', value: '50+', label: 'Anos de SQL' },
        pose: 'celebrate',
      },
    ],
  },
];

/** Todas as videoaulas, matéria por matéria: a introdução vem antes das aulas seguintes. */
export const videoLessons: VideoLesson[] = [...firstVideoLessons, ...moreVideoLessons, ...extraVideoLessons];

export const videoById = (id: string) => videoLessons.find((v) => v.id === id);
export const subjectById = (id: string) => subjects.find((s) => s.id === id);
/** Posição de uma videoaula na matéria: as aulas na ordem dos temas, depois as curiosidades. */
const rank = (v: VideoLesson) => {
  const i = lessonOrder(v.subject).indexOf(v.id);
  return v.kind === 'aula' ? (i < 0 ? 500 : i) : 1000;
};

export const videosOf = (subject: string, kind?: VideoKind) =>
  videoLessons.filter((v) => v.subject === subject && (!kind || v.kind === kind)).sort((a, b) => rank(a) - rank(b));

/** Tudo o que uma videoaula fala, cena por cena (para gerar os áudios de antemão). */
export const videoTexts = () => videoLessons.flatMap((v) => v.scenes.map((s) => s.say));

/** Duração aproximada, em minutos (a voz do app fala perto de 14 caracteres por segundo). */
export const videoMinutes = (v: VideoLesson) =>
  Math.max(1, Math.round(v.scenes.reduce((sum, s) => sum + s.say.length / 14 + 0.6, 0) / 60));
