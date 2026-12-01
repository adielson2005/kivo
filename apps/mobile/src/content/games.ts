import type { Href } from 'expo-router';

import type { CategoryKey } from '@/theme/tokens';

export type GameId =
  | 'algorithm'
  | 'bug-hunt'
  | 'complete-code'
  | 'memory'
  | 'lightning'
  | 'network'
  | 'detective'
  | 'ui-builder'
  | 'database'
  | 'ai-review'
  | 'binary'
  | 'trace'
  | 'gates'
  | 'guess'
  | 'sort'
  | 'pattern'
  | 'robot'
  | 'hanoi'
  | 'graph'
  | 'cipher'
  | 'rgb'
  | 'password'
  | 'phishing'
  | 'stack'
  | 'flow'
  | 'pixels'
  | 'terminal'
  | 'types'
  | 'bst'
  | 'states'
  | 'natal-treno'
  | 'natal-fabrica'
  | 'natal-pisca'
  | 'natal-lista'
  | 'natal-rota'
  | 'natal-meias'
  | 'natal-esteira'
  | 'natal-prateleira'
  | 'natal-biscoitos'
  | 'natal-golpe'
  | 'natal-sueter'
  | 'natal-saco'
  | 'natal-batalha'
  | 'natal-defesa';

/** Rotas dos jogos jogáveis. */
export const gamePaths = {
  algorithm: '/game/algorithm',
  'bug-hunt': '/game/bug-hunt',
  'complete-code': '/game/complete-code',
  memory: '/game/memory',
  lightning: '/game/lightning',
  database: '/game/database',
  binary: '/game/binary',
  trace: '/game/trace',
  gates: '/game/gates',
  guess: '/game/guess',
  sort: '/game/sort',
  pattern: '/game/pattern',
  robot: '/game/robot',
  hanoi: '/game/hanoi',
  graph: '/game/graph',
  cipher: '/game/cipher',
  rgb: '/game/rgb',
  detective: '/game/detective',
  network: '/game/network',
  'ui-builder': '/game/ui-builder',
  'ai-review': '/game/ai-review',
  password: '/game/password',
  phishing: '/game/phishing',
  stack: '/game/stack',
  flow: '/game/flow',
  pixels: '/game/pixels',
  terminal: '/game/terminal',
  types: '/game/types',
  bst: '/game/bst',
  states: '/game/states',
  'natal-treno': '/game/natal-treno',
  'natal-fabrica': '/game/natal-fabrica',
  'natal-pisca': '/game/natal-pisca',
  'natal-lista': '/game/natal-lista',
  'natal-rota': '/game/natal-rota',
  'natal-meias': '/game/natal-meias',
  'natal-esteira': '/game/natal-esteira',
  'natal-prateleira': '/game/natal-prateleira',
  'natal-biscoitos': '/game/natal-biscoitos',
  'natal-golpe': '/game/natal-golpe',
  'natal-sueter': '/game/natal-sueter',
  'natal-saco': '/game/natal-saco',
  'natal-batalha': '/game/natal-batalha',
  'natal-defesa': '/game/natal-defesa',
} as const satisfies Partial<Record<GameId, string>>;

export type GamePath = (typeof gamePaths)[keyof typeof gamePaths];

export type GameInfo = {
  id: GameId;
  title: string;
  pitch: string;
  teaches: string[];
  category: CategoryKey;
  /** available = jogável neste protótipo. */
  status: 'available' | 'in-development';
  href?: Href;
  /** Jogos de temporada ficam numa categoria à parte no hub (ex.: Especial de Natal). */
  season?: 'natal';
  /** Aventura maior (história com cenas, batalha e chefe): aparece em destaque. */
  adventure?: boolean;
};

/**
 * Catálogo de mini-jogos. Cada jogo é um "motor" no app + fases como dados;
 * novas fases e jogos do mesmo tipo virão do painel administrativo.
 */
export const games: GameInfo[] = [
  {
    id: 'algorithm',
    title: 'Organize o Algoritmo',
    pitch: 'Coloque os passos na ordem certa, do café ao código.',
    teaches: ['Sequência lógica', 'Condições', 'Repetições'],
    category: 'logic',
    status: 'available',
    href: gamePaths.algorithm,
  },
  {
    id: 'bug-hunt',
    title: 'Encontre o Erro',
    pitch: 'Ache a linha com problema e escolha a correção.',
    teaches: ['Sintaxe', 'Depuração', 'Leitura de código'],
    category: 'security',
    status: 'available',
    href: gamePaths['bug-hunt'],
  },
  {
    id: 'complete-code',
    title: 'Complete o Código',
    pitch: 'Preencha as lacunas para o programa funcionar.',
    teaches: ['Variáveis', 'Condições', 'Laços', 'Funções'],
    category: 'dev',
    status: 'available',
    href: gamePaths['complete-code'],
  },
  {
    id: 'memory',
    title: 'Memória Tecnológica',
    pitch: 'Ligue cada palavra da tecnologia ao seu significado.',
    teaches: ['Vocabulário técnico', 'Conceitos'],
    category: 'ai',
    status: 'available',
    href: gamePaths.memory,
  },
  {
    id: 'lightning',
    title: 'Desafio Relâmpago',
    pitch: 'Perguntas rápidas, com tempo opcional e explicação de cada erro.',
    teaches: ['Revisão', 'Recuperação de memória'],
    category: 'career',
    status: 'available',
    href: gamePaths.lightning,
  },
  {
    id: 'trace',
    title: 'Siga a Variável',
    pitch: 'Leia o código linha por linha e descubra o que aparece na tela.',
    teaches: ['Variáveis', 'Condições', 'Laços', 'Funções'],
    category: 'dev',
    status: 'available',
    href: gamePaths.trace,
  },
  {
    id: 'binary',
    title: 'Código Binário',
    pitch: 'Acenda as lâmpadas certas para formar cada número em zeros e uns.',
    teaches: ['Bits e bytes', 'Sistema binário'],
    category: 'infra',
    status: 'available',
    href: gamePaths.binary,
  },
  {
    id: 'database',
    title: 'Banco de Dados',
    pitch: 'Leia a consulta e toque nas linhas da tabela que ela devolve.',
    teaches: ['Tabelas', 'SQL', 'Filtros'],
    category: 'data',
    status: 'available',
    href: gamePaths.database,
  },
  {
    id: 'robot',
    title: 'Robô Programável',
    pitch: 'Monte o programa com andar e virar e leve o robô até a bandeira.',
    teaches: ['Sequência de comandos', 'Direção', 'Planejamento'],
    category: 'logic',
    status: 'available',
    href: gamePaths.robot,
  },
  {
    id: 'gates',
    title: 'Portas Lógicas',
    pitch: 'Ligue os interruptores certos para a lâmpada obedecer ao E, OU e NÃO.',
    teaches: ['Lógica booleana', 'E, OU, NÃO, XOR'],
    category: 'logic',
    status: 'available',
    href: gamePaths.gates,
  },
  {
    id: 'guess',
    title: 'Adivinhe o Número',
    pitch: 'Ache o número escondido com poucos chutes: maior ou menor?',
    teaches: ['Busca binária', 'Dividir o problema'],
    category: 'logic',
    status: 'available',
    href: gamePaths.guess,
  },
  {
    id: 'sort',
    title: 'Ordene a Fila',
    pitch: 'Troque vizinhos até a fila ficar em ordem, com o mínimo de trocas.',
    teaches: ['Ordenação', 'Bubble sort'],
    category: 'logic',
    status: 'available',
    href: gamePaths.sort,
  },
  {
    id: 'pattern',
    title: 'Qual Vem Depois?',
    pitch: 'Descubra a regra da sequência e escolha o próximo item.',
    teaches: ['Padrões', 'Raciocínio lógico'],
    category: 'logic',
    status: 'available',
    href: gamePaths.pattern,
  },
  {
    id: 'hanoi',
    title: 'Torre de Hanói',
    pitch: 'Mude a torre de haste, um disco por vez, sem pôr grande sobre pequeno.',
    teaches: ['Recursão', 'Planejamento'],
    category: 'logic',
    status: 'available',
    href: gamePaths.hanoi,
  },
  {
    id: 'graph',
    title: 'Caminho Mais Curto',
    pitch: 'Ligue os pontos da largada à chegada pela rota mais barata.',
    teaches: ['Grafos', 'Rotas', 'Redes'],
    category: 'data',
    status: 'available',
    href: gamePaths.graph,
  },
  {
    id: 'cipher',
    title: 'Código Secreto',
    pitch: 'Gire a chave e decifre mensagens escritas com a cifra de César.',
    teaches: ['Criptografia', 'Chaves'],
    category: 'security',
    status: 'available',
    href: gamePaths.cipher,
  },
  {
    id: 'detective',
    title: 'Detetive Digital',
    pitch: 'Leia o registro do sistema e toque na linha que entrega a pista.',
    teaches: ['Análise de logs', 'Segurança'],
    category: 'security',
    status: 'available',
    href: gamePaths.detective,
  },
  {
    id: 'rgb',
    title: 'Mistura de Cores',
    pitch: 'Misture vermelho, verde e azul até chegar à cor pedida.',
    teaches: ['Cores RGB', 'Hexadecimal'],
    category: 'design',
    status: 'available',
    href: gamePaths.rgb,
  },
  {
    id: 'network',
    title: 'Monte sua Rede',
    pitch: 'Conecte dispositivos, roteador e servidor até a rede funcionar.',
    teaches: ['IP', 'DNS', 'Roteadores'],
    category: 'infra',
    status: 'available',
    href: gamePaths.network,
  },
  {
    id: 'ui-builder',
    title: 'Construtor de Interfaces',
    pitch: 'Monte telas de app e de site, peça por peça, do jeito que o cliente pediu.',
    teaches: ['HTML', 'Componentes', 'Hierarquia visual'],
    category: 'design',
    status: 'available',
    href: gamePaths['ui-builder'],
  },
  {
    id: 'ai-review',
    title: 'Desafio de IA',
    pitch: 'Confira a resposta de uma IA: fatos, contas, código e dados pessoais.',
    teaches: ['Prompts', 'Pensamento crítico', 'Privacidade'],
    category: 'ai',
    status: 'available',
    href: gamePaths['ai-review'],
  },
  {
    id: 'password',
    title: 'Cofre de Senhas',
    pitch: 'Escolha a senha mais forte e veja o medidor de força.',
    teaches: ['Senhas fortes', 'Duas etapas'],
    category: 'security',
    status: 'available',
    href: gamePaths.password,
  },
  {
    id: 'phishing',
    title: 'Golpe ou Não?',
    pitch: 'Leia a mensagem e descubra se é golpe, com as pistas no final.',
    teaches: ['Reconhecer golpes', 'Segurança digital'],
    category: 'security',
    status: 'available',
    href: gamePaths.phishing,
  },
  {
    id: 'stack',
    title: 'Pilha e Fila',
    pitch: 'Siga as operações e toque nos itens na ordem em que saem.',
    teaches: ['Pilhas', 'Filas'],
    category: 'logic',
    status: 'available',
    href: gamePaths.stack,
  },
  {
    id: 'flow',
    title: 'Siga o Fluxograma',
    pitch: 'Responda Sim ou Não em cada losango até chegar ao fim certo.',
    teaches: ['Fluxogramas', 'Decisões e laços'],
    category: 'logic',
    status: 'available',
    href: gamePaths.flow,
  },
  {
    id: 'pixels',
    title: 'Pixel a Pixel',
    pitch: 'Pinte a grade seguindo o código de zeros e uns.',
    teaches: ['Pixels', 'Binário em imagens'],
    category: 'design',
    status: 'available',
    href: gamePaths.pixels,
  },
  {
    id: 'terminal',
    title: 'Caça ao Arquivo',
    pitch: 'Use ls, cd e cat para achar o arquivo pelo terminal.',
    teaches: ['Terminal', 'Pastas e arquivos'],
    category: 'infra',
    status: 'available',
    href: gamePaths.terminal,
  },
  {
    id: 'types',
    title: 'Que Tipo É?',
    pitch: 'Texto, número, lógico ou lista? Diga o tipo de cada valor.',
    teaches: ['Tipos de dados', 'Python'],
    category: 'dev',
    status: 'available',
    href: gamePaths.types,
  },
  {
    id: 'bst',
    title: 'Árvore de Busca',
    pitch: 'Leve cada número até a vaga certa: menor à esquerda, maior à direita.',
    teaches: ['Árvores de busca', 'Estruturas de dados'],
    category: 'data',
    status: 'available',
    href: gamePaths.bst,
  },
  {
    id: 'states',
    title: 'Máquina de Estados',
    pitch: 'Dispare os eventos certos até a porta, o player ou o app chegar ao estado pedido.',
    teaches: ['Estados e eventos', 'Planejar passos'],
    category: 'logic',
    status: 'available',
    href: gamePaths.states,
  },
  {
    id: 'natal-treno',
    title: 'Trenó Programado',
    pitch: 'Monte o programa do trenó com poucos blocos: repita para entregar em todas as chaminés.',
    teaches: ['Repetições (laços)', 'Padrões'],
    category: 'logic',
    status: 'available',
    href: gamePaths['natal-treno'],
    season: 'natal',
  },
  {
    id: 'natal-fabrica',
    title: 'Fábrica do Duende',
    pitch: 'Descubra as peças da máquina pelos exemplos de entrada e saída.',
    teaches: ['Funções', 'Ordem das operações'],
    category: 'dev',
    status: 'available',
    href: gamePaths['natal-fabrica'],
    season: 'natal',
  },
  {
    id: 'natal-pisca',
    title: 'Pisca-pisca',
    pitch: 'Escolha a regra de cada lâmpada da árvore: passo % 2, % 3, % 4…',
    teaches: ['Resto da divisão', 'Padrões'],
    category: 'logic',
    status: 'available',
    href: gamePaths['natal-pisca'],
    season: 'natal',
  },
  {
    id: 'natal-lista',
    title: 'Lista do Bom Velhinho',
    pitch: 'Monte o WHERE que devolve só as crianças marcadas na lista.',
    teaches: ['SQL', 'Filtros com AND e OR'],
    category: 'data',
    status: 'available',
    href: gamePaths['natal-lista'],
    season: 'natal',
  },
  {
    id: 'natal-rota',
    title: 'Rota da Noite de Natal',
    pitch: 'Passe por todas as casas e volte ao Polo Norte pelo caminho mais curto.',
    teaches: ['Grafos', 'Planejamento de rotas'],
    category: 'data',
    status: 'available',
    href: gamePaths['natal-rota'],
    season: 'natal',
  },
  {
    id: 'natal-meias',
    title: 'Meias na Lareira',
    pitch: 'Siga o programa e diga quantos doces cada meia-variável guarda no fim.',
    teaches: ['Variáveis', 'Atribuição e troca'],
    category: 'dev',
    status: 'available',
    href: gamePaths['natal-meias'],
    season: 'natal',
  },
  {
    id: 'natal-esteira',
    title: 'Esteira de Presentes',
    pitch: 'Mande cada presente para a saída certa seguindo o se / senão se / senão.',
    teaches: ['Condições', 'E e OU'],
    category: 'logic',
    status: 'available',
    href: gamePaths['natal-esteira'],
    season: 'natal',
  },
  {
    id: 'natal-prateleira',
    title: 'Prateleira de Brinquedos',
    pitch: 'Arrume a prateleira como a lista fica depois de append, insert, pop e remove.',
    teaches: ['Listas', 'Posições a partir do 0'],
    category: 'dev',
    status: 'available',
    href: gamePaths['natal-prateleira'],
    season: 'natal',
  },
  {
    id: 'natal-biscoitos',
    title: 'Quem Comeu os Biscoitos?',
    pitch: 'Teste cada suspeito e conte as mentiras até achar o culpado.',
    teaches: ['Lógica', 'Verdadeiro e falso'],
    category: 'logic',
    status: 'available',
    href: gamePaths['natal-biscoitos'],
    season: 'natal',
  },
  {
    id: 'natal-golpe',
    title: 'Promoção ou Golpe?',
    pitch: 'Ache o dono de cada link de "promoção de Natal" antes de clicar.',
    teaches: ['Golpes de fim de ano', 'Endereços de sites'],
    category: 'security',
    status: 'available',
    href: gamePaths['natal-golpe'],
    season: 'natal',
  },
  {
    id: 'natal-sueter',
    title: 'Suéter Pixelado',
    pitch: 'Tricote o suéter decifrando o código compactado de cada linha.',
    teaches: ['Pixels', 'Compressão de imagens'],
    category: 'design',
    status: 'available',
    href: gamePaths['natal-sueter'],
    season: 'natal',
  },
  {
    id: 'natal-saco',
    title: 'Saco do Noel',
    pitch: 'Escolha os presentes de maior alegria sem passar do peso do saco.',
    teaches: ['Otimização', 'Combinações'],
    category: 'career',
    status: 'available',
    href: gamePaths['natal-saco'],
    season: 'natal',
  },
  {
    id: 'natal-batalha',
    title: 'Kivo e o Vírus da Nevasca',
    pitch: 'Aventura com chefe: vença os vírus do Barão Glitch com as defesas de um computador de verdade.',
    teaches: ['Antivírus e firewall', 'Golpes e 2FA', 'Ransomware e backup'],
    category: 'security',
    status: 'available',
    href: gamePaths['natal-batalha'],
    season: 'natal',
    adventure: true,
  },
  {
    id: 'natal-defesa',
    title: 'Cerco à Vila do Noel',
    pitch: 'Aventura com chefe: programe as torres-elfo com SE/SENÃO e proteja o trenó do exército de neve.',
    teaches: ['Condições SE/SENÃO', 'Critérios de escolha', 'Estratégia'],
    category: 'logic',
    status: 'available',
    href: gamePaths['natal-defesa'],
    season: 'natal',
    adventure: true,
  },
];

export const gameById = (id: GameId) => games.find((g) => g.id === id)!;

/** Os jogos do Especial de Natal. */
export const natalGames = games.filter((g) => g.season === 'natal');
