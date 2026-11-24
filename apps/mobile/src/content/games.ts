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
  | 'trace';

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
    id: 'network',
    title: 'Monte sua Rede',
    pitch: 'Conecte dispositivos, roteador e servidor até a rede funcionar.',
    teaches: ['IP', 'DNS', 'Roteadores'],
    category: 'infra',
    status: 'in-development',
  },
  {
    id: 'detective',
    title: 'Detetive Digital',
    pitch: 'Leia logs e pistas para descobrir o que aconteceu.',
    teaches: ['Análise de logs', 'Segurança'],
    category: 'security',
    status: 'in-development',
  },
  {
    id: 'ui-builder',
    title: 'Construtor de Interfaces',
    pitch: 'Monte uma tela organizando componentes.',
    teaches: ['HTML', 'CSS', 'Hierarquia visual'],
    category: 'design',
    status: 'in-development',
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
    id: 'ai-review',
    title: 'Desafio de IA',
    pitch: 'Avalie uma resposta de IA e melhore a instrução.',
    teaches: ['Prompts', 'Pensamento crítico'],
    category: 'ai',
    status: 'in-development',
  },
];

export const gameById = (id: GameId) => games.find((g) => g.id === id)!;
