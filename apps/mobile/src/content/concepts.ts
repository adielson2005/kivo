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
  lista: { id: 'lista', name: 'Listas', lessonId: 'listas', gameHref: '/game/complete-code' },
};
