/**
 * Conceitos avaliados nas atividades. Cada resposta registra acerto/erro por
 * conceito; a revisão inteligente recomenda a aula ligada ao conceito.
 */
import type { GamePath } from './games';

export type Concept = { id: string; name: string; lessonId?: string; gameHref?: GamePath };

export const concepts: Record<string, Concept> = {
  algoritmo: { id: 'algoritmo', name: 'O que é um algoritmo', lessonId: 'algoritmos' },
  sequencia: { id: 'sequencia', name: 'Sequência e ordem dos passos', lessonId: 'algoritmos', gameHref: '/game/algorithm' },
  variavel: { id: 'variavel', name: 'Variáveis', lessonId: 'variaveis' },
  nomes: { id: 'nomes', name: 'Nomes de variáveis', lessonId: 'variaveis', gameHref: '/game/lightning' },
  condicional: { id: 'condicional', name: 'Condições (se / senão)', lessonId: 'condicoes', gameHref: '/game/algorithm' },
  comparacao: { id: 'comparacao', name: 'Comparar valores (= e ==)', lessonId: 'condicoes', gameHref: '/game/bug-hunt' },
  sintaxe: { id: 'sintaxe', name: 'Sintaxe', gameHref: '/game/bug-hunt' },
  repeticao: { id: 'repeticao', name: 'Repetições (laços)', lessonId: 'repeticoes', gameHref: '/game/complete-code' },
  funcao: { id: 'funcao', name: 'Funções', lessonId: 'funcoes', gameHref: '/game/complete-code' },
  inicializacao: { id: 'inicializacao', name: 'Valor inicial de variáveis', lessonId: 'variaveis' },
  'ia-revisao': { id: 'ia-revisao', name: 'Revisar código gerado por IA', gameHref: '/game/bug-hunt' },
  tecnologia: { id: 'tecnologia', name: 'Vocabulário tecnológico', gameHref: '/game/memory' },
  consulta: { id: 'consulta', name: 'Consultas em tabelas (SQL)', gameHref: '/game/database' },
  binario: { id: 'binario', name: 'Números binários (bits e bytes)', gameHref: '/game/binary' },
  'logica-booleana': { id: 'logica-booleana', name: 'Lógica booleana (E, OU, NÃO)', gameHref: '/game/gates' },
  'busca-binaria': { id: 'busca-binaria', name: 'Busca binária', gameHref: '/game/guess' },
  ordenacao: { id: 'ordenacao', name: 'Ordenação', gameHref: '/game/sort' },
  padroes: { id: 'padroes', name: 'Padrões e sequências', gameHref: '/game/pattern' },
  comandos: { id: 'comandos', name: 'Programar com comandos', gameHref: '/game/robot' },
  recursao: { id: 'recursao', name: 'Recursão (dividir o problema)', gameHref: '/game/hanoi' },
  grafos: { id: 'grafos', name: 'Grafos e caminhos', gameHref: '/game/graph' },
  criptografia: { id: 'criptografia', name: 'Criptografia', gameHref: '/game/cipher' },
  logs: { id: 'logs', name: 'Ler logs de sistemas', gameHref: '/game/detective' },
  cores: { id: 'cores', name: 'Cores no computador (RGB)', gameHref: '/game/rgb' },
  redes: { id: 'redes', name: 'Redes: IP, DNS e roteador', gameHref: '/game/network' },
  interfaces: { id: 'interfaces', name: 'Montar telas (HTML e componentes)', gameHref: '/game/ui-builder' },
  'ia-critica': { id: 'ia-critica', name: 'Usar IA com olho crítico', gameHref: '/game/ai-review' },
  senhas: { id: 'senhas', name: 'Senhas fortes', gameHref: '/game/password' },
  golpes: { id: 'golpes', name: 'Reconhecer golpes', gameHref: '/game/phishing' },
  estruturas: { id: 'estruturas', name: 'Pilhas e filas', gameHref: '/game/stack' },
  fluxogramas: { id: 'fluxogramas', name: 'Fluxogramas e decisões', gameHref: '/game/flow' },
  pixels: { id: 'pixels', name: 'Imagens em pixels', gameHref: '/game/pixels' },
  terminal: { id: 'terminal', name: 'Terminal e pastas', gameHref: '/game/terminal' },
  tipos: { id: 'tipos', name: 'Tipos de dados', gameHref: '/game/types' },
  arvores: { id: 'arvores', name: 'Árvores de busca', gameHref: '/game/bst' },
  estados: { id: 'estados', name: 'Máquinas de estados', gameHref: '/game/states' },
  malware: { id: 'malware', name: 'Vírus e defesas do computador', gameHref: '/game/natal-batalha' },
  otimizacao: { id: 'otimizacao', name: 'Escolhas e otimização', lessonId: 'algoritmos', gameHref: '/game/natal-saco' },
  lista: { id: 'lista', name: 'Listas', lessonId: 'listas', gameHref: '/game/complete-code' },
};
