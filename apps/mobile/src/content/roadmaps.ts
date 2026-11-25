import { type GameId, gamePaths } from './games';
import { content, lessonById, levelsOf, professionById } from './live';
import { areaModules, type Level, type ModuleKind } from './professions';

export type NodeTarget =
  | { type: 'lesson'; id: string }
  | { type: 'game'; id: GameId; levels: string[] };

export type RoadmapNode = {
  id: string;
  title: string;
  kind: ModuleKind;
  minutes: number;
  objective: string;
  activities: string[];
  /** Sem alvo = conteúdo ainda em produção. */
  target?: NodeTarget;
};

export type RoadmapStage = { id: string; level: Level; title: string; description: string; nodes: RoadmapNode[] };
export type Roadmap = { id: string; title: string; summary: string; professionId?: string; stages: RoadmapStage[] };

/**
 * Etapas de Fundamentos são compartilhadas por todas as carreiras (mesmos ids):
 * concluir uma aula aqui conta em qualquer roadmap — sem duplicar conteúdo.
 */
const fundamentals1: RoadmapStage = {
  id: 'fund-1',
  level: 'Básico',
  title: 'Pensar como quem programa',
  description: 'Algoritmos, variáveis e decisões — a base de qualquer carreira em tecnologia.',
  nodes: [
    {
      id: 'f-algoritmos',
      title: 'Algoritmos no dia a dia',
      kind: 'lesson',
      minutes: 4,
      objective: 'Entender o que é um algoritmo e criar o seu primeiro.',
      activities: ['Microaula com exemplo do café', '3 atividades com explicação'],
      target: { type: 'lesson', id: 'algoritmos' },
    },
    {
      id: 'f-sequencia',
      title: 'Organize o Algoritmo',
      kind: 'game',
      minutes: 5,
      objective: 'Praticar sequência e decisões montando algoritmos.',
      activities: ['Fase 1: café da manhã', 'Fase 2: regador automático'],
      target: { type: 'game', id: 'algorithm', levels: ['cafe', 'planta'] },
    },
    {
      id: 'f-robo',
      title: 'Robô Programável',
      kind: 'game',
      minutes: 6,
      objective: 'Escrever um programa inteiro antes de executar e ver cada comando acontecer.',
      activities: ['Fase 1: em frente', 'Fase 2: virando a esquina', 'Fase 3: desvie das paredes'],
      target: { type: 'game', id: 'robot', levels: ['reto', 'curvas', 'paredes'] },
    },
    {
      id: 'f-variaveis',
      title: 'Variáveis',
      kind: 'lesson',
      minutes: 5,
      objective: 'Guardar e alterar informações com variáveis.',
      activities: ['Microaula', 'Primeiro código em Python', '3 atividades'],
      target: { type: 'lesson', id: 'variaveis' },
    },
    {
      id: 'f-memoria',
      title: 'Memória Tecnológica',
      kind: 'game',
      minutes: 4,
      objective: 'Aprender as primeiras palavras da tecnologia ligando termo e significado.',
      activities: ['Fase 1: partes do computador', 'Fase 2: palavras da programação'],
      target: { type: 'game', id: 'memory', levels: ['computador', 'programacao'] },
    },
    {
      id: 'f-condicoes',
      title: 'Condições',
      kind: 'lesson',
      minutes: 5,
      objective: 'Fazer o programa escolher entre caminhos.',
      activities: ['Microaula', 'Código com if/else', '3 atividades'],
      target: { type: 'lesson', id: 'condicoes' },
    },
    {
      id: 'f-portas',
      title: 'Portas Lógicas',
      kind: 'game',
      minutes: 6,
      objective: 'Entender E, OU e NÃO, as peças de toda condição.',
      activities: ['Fase 1: E e OU', 'Fase 2: o NÃO inverte', 'Fase 3: um ou outro', 'Fase 4: o alarme da casa'],
      target: { type: 'game', id: 'gates', levels: ['e-ou', 'nao', 'xor', 'alarme'] },
    },
    {
      id: 'f-completar',
      title: 'Complete o Código',
      kind: 'game',
      minutes: 5,
      objective: 'Completar programas curtos com variáveis e condições.',
      activities: ['Fase 1: primeira mensagem', 'Fase 2: somar pontos', 'Fase 3: aprovado ou não?'],
      target: { type: 'game', id: 'complete-code', levels: ['mensagem', 'pontos', 'aprovado'] },
    },
    {
      id: 'f-bugs',
      title: 'Encontre o Erro',
      kind: 'game',
      minutes: 6,
      objective: 'Ler código com atenção e corrigir erros de sintaxe e de nome.',
      activities: ['Fase 1: dois-pontos', 'Fase 2: nome errado'],
      target: { type: 'game', id: 'bug-hunt', levels: ['dois-pontos', 'nome-errado'] },
    },
    {
      id: 'f-relampago',
      title: 'Desafio Relâmpago: revisão',
      kind: 'game',
      minutes: 4,
      objective: 'Revisar a etapa com perguntas rápidas — com ou sem tempo.',
      activities: ['Rodada de lógica', 'Rodada de Python'],
      target: { type: 'game', id: 'lightning', levels: ['logica', 'python'] },
    },
    {
      id: 'f-checkpoint',
      title: 'Checkpoint de lógica',
      kind: 'assessment',
      minutes: 4,
      objective: 'Mostrar domínio da etapa e liberar a próxima recomendação.',
      activities: ['5 questões variadas', 'Aprovação com 4 acertos'],
      target: { type: 'lesson', id: 'checkpoint-logica' },
    },
  ],
};

const fundamentals2: RoadmapStage = {
  id: 'fund-2',
  level: 'Básico',
  title: 'Repetir e reaproveitar',
  description: 'Laços, funções e listas: escrever menos e fazer mais.',
  nodes: [
    {
      id: 'f-repeticoes',
      title: 'Repetições',
      kind: 'lesson',
      minutes: 5,
      objective: 'Repetir passos sem repetir código.',
      activities: ['Microaula', 'Laço for e while', '3 atividades'],
      target: { type: 'lesson', id: 'repeticoes' },
    },
    {
      id: 'f-sequencia-2',
      title: 'Organize o Algoritmo: repetição e código',
      kind: 'game',
      minutes: 6,
      objective: 'Usar ENQUANTO e transformar um algoritmo em Python.',
      activities: ['Fase 3: pia cheia', 'Fase 4: do algoritmo ao código'],
      target: { type: 'game', id: 'algorithm', levels: ['louca', 'codigo'] },
    },
    {
      id: 'f-funcoes',
      title: 'Funções',
      kind: 'lesson',
      minutes: 6,
      objective: 'Dar nome a um conjunto de passos e reutilizá-lo.',
      activities: ['Microaula', 'Parâmetros e retorno', '3 atividades'],
      target: { type: 'lesson', id: 'funcoes' },
    },
    {
      id: 'f-bugs-2',
      title: 'Encontre o Erro: lógica e IA',
      kind: 'game',
      minutes: 8,
      objective: 'Encontrar erros de lógica — inclusive em código gerado por IA.',
      activities: ['Fases 3 a 6'],
      target: { type: 'game', id: 'bug-hunt', levels: ['senha-js', 'contagem', 'carrinho-js', 'media-ia'] },
    },
    {
      id: 'f-completar-2',
      title: 'Complete o Código: laços e funções',
      kind: 'game',
      minutes: 5,
      objective: 'Completar um laço e uma função de verdade.',
      activities: ['Fase 4: contar até 3', 'Fase 5: função dobro'],
      target: { type: 'game', id: 'complete-code', levels: ['contar', 'dobro'] },
    },
    {
      id: 'f-relampago-2',
      title: 'Desafio Relâmpago: laços e funções',
      kind: 'game',
      minutes: 4,
      objective: 'Revisar repetições e funções com perguntas rápidas.',
      activities: ['Rodada 5: laços e funções'],
      target: { type: 'game', id: 'lightning', levels: ['lacos-funcoes'] },
    },
    {
      id: 'f-memoria-2',
      title: 'Memória Tecnológica: internet e segurança',
      kind: 'game',
      minutes: 5,
      objective: 'Entender as palavras de redes e segurança.',
      activities: ['Fase 3: como a internet funciona', 'Fase 4: segurança digital'],
      target: { type: 'game', id: 'memory', levels: ['internet', 'seguranca'] },
    },
    {
      id: 'f-listas',
      title: 'Listas',
      kind: 'lesson',
      minutes: 5,
      objective: 'Guardar vários valores em uma só variável.',
      activities: ['Microaula', 'Percorrer listas', '3 atividades'],
      target: { type: 'lesson', id: 'listas' },
    },
    {
      id: 'f-siga',
      title: 'Siga a Variável: ler código',
      kind: 'game',
      minutes: 8,
      objective: 'Acompanhar o valor das variáveis linha por linha e prever o que o programa mostra.',
      activities: ['Fase 1: o valor muda', 'Fase 2: qual caminho?', 'Fase 3: contando voltas', 'Fase 4: funções e listas'],
      target: { type: 'game', id: 'trace', levels: ['valores', 'decisoes', 'voltas', 'funcoes'] },
    },
    {
      id: 'f-completar-3',
      title: 'Complete o Código: listas e contagem',
      kind: 'game',
      minutes: 5,
      objective: 'Completar código com listas e com um laço while.',
      activities: ['Fase 6: lista de tarefas', 'Fase 7: contagem regressiva'],
      target: { type: 'game', id: 'complete-code', levels: ['tarefas', 'regressiva'] },
    },
    {
      id: 'f-sequencia-3',
      title: 'Organize o Algoritmo: listas e funções',
      kind: 'game',
      minutes: 6,
      objective: 'Montar um algoritmo que percorre uma lista e uma função em Python.',
      activities: ['Fase 5: lista de compras', 'Fase 6: preço com desconto'],
      target: { type: 'game', id: 'algorithm', levels: ['compras', 'preco'] },
    },
    {
      id: 'f-bugs-3',
      title: 'Encontre o Erro: listas e funções',
      kind: 'game',
      minutes: 6,
      objective: 'Corrigir uma posição de lista e uma função sem return.',
      activities: ['Fase 7: o último da fila', 'Fase 8: a função que não devolve'],
      target: { type: 'game', id: 'bug-hunt', levels: ['ultimo-da-fila', 'sem-return'] },
    },
    {
      id: 'f-dados',
      title: 'Banco de Dados: primeiras consultas',
      kind: 'game',
      minutes: 8,
      objective: 'Ler consultas SQL e achar as linhas que elas devolvem.',
      activities: ['Fase 1: a lista da turma', 'Fase 2: o estoque da loja', 'Fase 3: noite de filme', 'Fase 4: pedidos do app'],
      target: { type: 'game', id: 'database', levels: ['filtro', 'loja', 'filmes', 'pedidos'] },
    },
    {
      id: 'f-binario',
      title: 'Código Binário: bits e bytes',
      kind: 'game',
      minutes: 6,
      objective: 'Entender como o computador guarda números com zeros e uns.',
      activities: ['Fase 1: três lâmpadas', 'Fase 2: quatro lâmpadas', 'Fase 3: idades em binário', 'Fase 4: um byte inteiro'],
      target: { type: 'game', id: 'binary', levels: ['lampadas', 'quatro', 'idades', 'byte'] },
    },
    {
      id: 'f-memoria-3',
      title: 'Memória Tecnológica: dados e web',
      kind: 'game',
      minutes: 5,
      objective: 'Entender as palavras de bancos de dados e de como um site funciona.',
      activities: ['Fase 6: dados e tabelas', 'Fase 7: como um site é feito'],
      target: { type: 'game', id: 'memory', levels: ['dados', 'web'] },
    },
    {
      id: 'f-relampago-3',
      title: 'Desafio Relâmpago: listas e dados',
      kind: 'game',
      minutes: 4,
      objective: 'Revisar listas e consultas com perguntas rápidas.',
      activities: ['Rodada 6: listas e dados'],
      target: { type: 'game', id: 'lightning', levels: ['listas-dados'] },
    },
    {
      id: 'f-padroes',
      title: 'Qual Vem Depois?',
      kind: 'game',
      minutes: 5,
      objective: 'Descobrir a regra de uma sequência, o raciocínio por trás de todo laço.',
      activities: ['Fase 1: números que crescem', 'Fase 2: letras e formas', 'Fase 3: regras escondidas'],
      target: { type: 'game', id: 'pattern', levels: ['numeros', 'formas', 'escondidas'] },
    },
    {
      id: 'f-busca-ordem',
      title: 'Adivinhe o Número',
      kind: 'game',
      minutes: 6,
      objective: 'Achar um número com poucos chutes, como faz a busca binária.',
      activities: ['Fase 1: de 1 a 10', 'Fase 2: de 1 a 100', 'Fase 3: de 1 a 1000'],
      target: { type: 'game', id: 'guess', levels: ['dez', 'cem', 'mil'] },
    },
    {
      id: 'f-ordenar',
      title: 'Ordene a Fila',
      kind: 'game',
      minutes: 6,
      objective: 'Ordenar trocando vizinhos e entender quanto isso custa.',
      activities: ['Fase 1: três na fila', 'Fase 2: cinco na fila', 'Fase 3: a fila grande'],
      target: { type: 'game', id: 'sort', levels: ['tres', 'cinco', 'sete'] },
    },
    {
      id: 'f-hanoi',
      title: 'Torre de Hanói',
      kind: 'game',
      minutes: 8,
      objective: 'Resolver um problema grande com o mesmo problema, menor: a recursão.',
      activities: ['Fase 1: dois discos', 'Fase 2: três discos', 'Fase 3: quatro discos'],
      target: { type: 'game', id: 'hanoi', levels: ['dois', 'tres', 'quatro'] },
    },
    { id: 'f-projeto', title: 'Projeto: calculadora de gorjeta', kind: 'project', minutes: 20, objective: 'Juntar variáveis, condições e funções em um programa útil.', activities: ['3 etapas guiadas', 'Critérios de avaliação'] },
  ],
};

const fundamentals3: RoadmapStage = {
  id: 'fund-3',
  level: 'Intermediário',
  title: 'Primeiro código de verdade',
  description: 'Escrever, executar e corrigir programas no editor.',
  nodes: [
    { id: 'f-python', title: 'Python: primeiros programas', kind: 'lesson', minutes: 6, objective: 'Executar seus primeiros programas.', activities: ['Editor de código', 'Entrada e saída'] },
    { id: 'f-git', title: 'Git: salvando versões', kind: 'lesson', minutes: 6, objective: 'Guardar o histórico do seu código.', activities: ['Commits', 'Desfazer erros'] },
    { id: 'f-projeto-quiz', title: 'Projeto: quiz no terminal', kind: 'project', minutes: 30, objective: 'Construir um quiz completo.', activities: ['Requisitos', 'Etapas', 'Entrega com link do GitHub'] },
  ],
};

export const fundamentalsRoadmap: Roadmap = {
  id: 'fundamentos',
  title: 'Fundamentos de Programação',
  summary: 'O ponto de partida de todas as carreiras: lógica, código e prática.',
  stages: [fundamentals1, fundamentals2, fundamentals3],
};

const levelTitles: Record<Level, string> = {
  Básico: 'Base da profissão',
  Intermediário: 'Ganhando autonomia',
  Avançado: 'Nível profissional',
};

/** Roadmap de uma profissão = Fundamentos (compartilhado) + módulos da profissão por nível. */
export function roadmapFor(id: string): Roadmap | undefined {
  if (id === 'fundamentos') return fundamentalsRoadmap;
  const profession = professionById(id);
  if (!profession) return undefined;
  const modules = profession.detail?.modules ?? areaModules[profession.area];
  const levels: Level[] = ['Básico', 'Intermediário', 'Avançado'];
  const stages: RoadmapStage[] = [fundamentals1];
  for (const level of levels) {
    const items = modules.filter((m) => m.level === level);
    if (items.length === 0) continue;
    stages.push({
      id: `${id}-${level}`,
      level,
      title: levelTitles[level],
      description: `${profession.name} · ${level.toLowerCase()}`,
      nodes: items.map((m, i) => ({
        id: `${id}-${level}-${i}`,
        title: m.title,
        kind: m.kind,
        minutes: m.kind === 'project' ? 25 : m.kind === 'assessment' ? 10 : 6,
        objective: m.title,
        activities:
          m.kind === 'project'
            ? ['Requisitos e etapas', 'Entregáveis', 'Critérios de avaliação']
            : m.kind === 'game'
              ? ['Fases progressivas', 'Explicação a cada erro']
              : ['Microaula', 'Exercícios com feedback'],
      })),
    });
  }
  return { id, title: profession.name, summary: profession.oneLiner, professionId: id, stages };
}

export function allNodes(roadmap: Roadmap): RoadmapNode[] {
  return roadmap.stages.flatMap((s) => s.nodes);
}

type GameTarget = Extract<NodeTarget, { type: 'game' }>;

/** Fases do alvo que existem no conteúdo de agora. */
function availableLevels(target: GameTarget): string[] {
  const levels = levelsOf(content(), target.id) ?? [];
  return target.levels.filter((id) => levels.some((level) => level.id === id));
}

/** O alvo do nó existe no conteúdo de agora? (Aula ou fase retirada no painel volta a "em produção".) */
export function targetAvailable(node: RoadmapNode): boolean {
  if (!node.target) return false;
  if (node.target.type === 'lesson') return lessonById(node.target.id) !== undefined;
  return availableLevels(node.target).length > 0;
}

/** Nós (de Fundamentos) cujo alvo é esta aula. */
export function nodesForLesson(lessonId: string): RoadmapNode[] {
  return allNodes(fundamentalsRoadmap).filter((n) => n.target?.type === 'lesson' && n.target.id === lessonId);
}

/** Nós de jogo concluídos quando TODAS as fases listadas (e ainda existentes) foram vencidas. */
export function nodesCompletedByGame(gameId: GameId, completedLevels: string[]): RoadmapNode[] {
  return allNodes(fundamentalsRoadmap).filter((n) => {
    if (n.target?.type !== 'game' || n.target.id !== gameId) return false;
    const levels = availableLevels(n.target);
    return levels.length > 0 && levels.every((l) => completedLevels.includes(l));
  });
}

export type NodeStatus = 'done' | 'current' | 'available' | 'soon';

/** Estado de cada nó: concluído, atual (próximo jogável), disponível ou em produção. */
export function nodeStatuses(
  roadmap: Roadmap,
  completed: Record<string, string>,
  /** Ponto de entrada recomendado pelo diagnóstico (nós anteriores continuam abertos). */
  startAtId?: string,
): Record<string, NodeStatus> {
  const out: Record<string, NodeStatus> = {};
  const nodes = allNodes(roadmap);
  const startIndex = Math.max(0, startAtId ? nodes.findIndex((n) => n.id === startAtId) : 0);
  let currentAssigned = false;
  nodes.forEach((node, i) => {
    if (completed[node.id]) out[node.id] = 'done';
    else if (!targetAvailable(node)) out[node.id] = 'soon';
    else if (!currentAssigned && i >= startIndex) {
      out[node.id] = 'current';
      currentAssigned = true;
    } else out[node.id] = 'available';
  });
  return out;
}

export function nextNode(
  roadmap: Roadmap,
  completed: Record<string, string>,
  startAtId?: string,
): RoadmapNode | undefined {
  const statuses = nodeStatuses(roadmap, completed, startAtId);
  return allNodes(roadmap).find((n) => statuses[n.id] === 'current');
}

export function hrefForNode(node: RoadmapNode, completedLevels: Record<string, unknown> = {}) {
  if (!node.target || !targetAvailable(node)) return null;
  if (node.target.type === 'lesson') return { pathname: '/lesson/[id]' as const, params: { id: node.target.id } };
  const levels = availableLevels(node.target);
  const level = levels.find((l) => !completedLevels[l]) ?? levels[0];
  const pathname = gamePaths[node.target.id as keyof typeof gamePaths];
  if (!pathname) return null;
  return { pathname, params: { level } };
}

export function roadmapProgress(roadmap: Roadmap, completed: Record<string, string>) {
  const nodes = allNodes(roadmap);
  const done = nodes.filter((n) => completed[n.id]).length;
  return { done, total: nodes.length, ratio: nodes.length ? done / nodes.length : 0 };
}
