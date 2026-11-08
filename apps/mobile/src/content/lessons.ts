import type { Href } from 'expo-router';

import type { SceneId } from '@/components/art/Scenes';
import type { CodeLang } from '@/domain/highlight';

/**
 * Aulas como DADOS, separados da apresentação: o mesmo formato será editado
 * no painel administrativo. Termos do dicionário são marcados com
 * [[id-do-termo]] ou [[id-do-termo|texto exibido]].
 *
 * Estrutura didática (seção 35 da especificação): O que é → Por que importa →
 * Exemplo do dia a dia → Demonstração → Vamos praticar → Tente sozinho →
 * Entenda o resultado → Onde usar → Revisão. Só usamos as etapas que ajudam.
 */

export type ChoiceOption = { id: string; text: string; feedback?: string };

export type LessonStep =
  | { kind: 'intro'; objective: string; art?: SceneId; outline: string[] }
  | { kind: 'explain'; eyebrow: string; title: string; body: string; technical?: string; art?: SceneId }
  | { kind: 'steps'; eyebrow: string; title: string; steps: string[]; caption: string; art?: SceneId }
  | { kind: 'code'; eyebrow: string; title: string; body: string; lang: CodeLang; lines: string[] }
  | {
      kind: 'choice';
      eyebrow: string;
      question: string;
      code?: { lang: CodeLang; lines: string[] };
      options: ChoiceOption[];
      correct: string;
      explanation: string;
      conceptId: string;
    }
  | { kind: 'truefalse'; eyebrow: string; statement: string; answer: boolean; explanation: string; conceptId: string }
  | {
      kind: 'order';
      eyebrow: string;
      prompt: string;
      items: { id: string; text: string; indent?: 0 | 1 }[];
      solution: string[];
      explanation: string;
      conceptId: string;
    }
  | { kind: 'summary'; points: string[]; whereToUse: string };

export type Lesson = {
  id: string;
  title: string;
  subtitle: string;
  minutes: number;
  level: 'Básico' | 'Intermediário' | 'Avançado';
  kind: 'lesson' | 'assessment';
  /** Avaliações: fração mínima de acertos para concluir. */
  passRatio?: number;
  steps: LessonStep[];
  next?: { label: string; href: Href };
};

export const lessons: Lesson[] = [
  {
    id: 'algoritmos',
    title: 'Algoritmos no dia a dia',
    subtitle: 'Do café ao computador',
    minutes: 4,
    level: 'Básico',
    kind: 'lesson',
    steps: [
      {
        kind: 'intro',
        objective: 'Entender o que é um algoritmo e criar o seu primeiro.',
        art: 'coffee',
        outline: ['O que é um algoritmo', 'Um exemplo com café', 'Seu primeiro algoritmo'],
      },
      {
        kind: 'explain',
        eyebrow: 'O que é',
        title: 'Algoritmo é uma receita de passos',
        art: 'blocks',
        body: 'Um [[algoritmo]] é uma lista de passos, em ordem, para resolver um problema. Você já usa algoritmos todos os dias — só não chamava assim.',
        technical:
          'Formalmente, um algoritmo é uma sequência finita e bem definida de instruções que, executadas em ordem, levam de uma entrada a um resultado.',
      },
      {
        kind: 'explain',
        eyebrow: 'Por que importa',
        title: 'O computador faz exatamente o que foi pedido',
        art: 'computer',
        body: 'Um computador não adivinha. Ele segue as instruções na ordem em que foram escritas. Programar é, antes de tudo, saber organizar essas instruções.',
      },
      {
        kind: 'steps',
        eyebrow: 'Exemplo do dia a dia',
        title: 'Preparar um café',
        steps: [
          'Pegar a xícara',
          'Colocar o pó no filtro',
          'Ferver a água',
          'Despejar a água quente sobre o pó',
          'Servir o café na xícara',
        ],
        caption: 'Se você despejar a água antes de fervê-la, o resultado muda. A ordem faz parte do algoritmo.',
      },
      {
        kind: 'code',
        eyebrow: 'Demonstração',
        title: 'O mesmo café, em pseudocódigo',
        body: 'Pseudocódigo é um rascunho de programa escrito em linguagem humana. É o passo entre a ideia e o código.',
        lang: 'pseudo',
        lines: ['// Algoritmo: preparar café', 'pegar xícara', 'colocar pó no filtro', 'ferver água', 'despejar água sobre o pó', 'servir café na xícara'],
      },
      {
        kind: 'choice',
        eyebrow: 'Vamos praticar',
        question: 'O que acontece se um algoritmo tiver passos fora de ordem?',
        options: [
          { id: 'a', text: 'O computador corrige a ordem sozinho', feedback: 'Ele não corrige: executa exatamente o que está escrito.' },
          { id: 'b', text: 'O resultado pode sair errado' },
          { id: 'c', text: 'Nada muda, a ordem não importa', feedback: 'Importa sim — lembre do café feito com água fria.' },
        ],
        correct: 'b',
        explanation: 'O computador segue a ordem que você escreveu. Passos trocados podem gerar um resultado diferente do esperado.',
        conceptId: 'sequencia',
      },
      {
        kind: 'order',
        eyebrow: 'Tente sozinho',
        prompt: 'Toque nos passos na ordem certa para enviar uma mensagem pelo celular.',
        items: [
          { id: 'enviar', text: 'Tocar em enviar' },
          { id: 'contato', text: 'Escolher o contato' },
          { id: 'desbloquear', text: 'Desbloquear o celular' },
          { id: 'digitar', text: 'Digitar a mensagem' },
          { id: 'abrir', text: 'Abrir o app de mensagens' },
        ],
        solution: ['desbloquear', 'abrir', 'contato', 'digitar', 'enviar'],
        explanation: 'Cada passo depende do anterior: não dá para digitar antes de abrir a conversa com o contato.',
        conceptId: 'sequencia',
      },
      {
        kind: 'truefalse',
        eyebrow: 'Entenda o resultado',
        statement: 'Um algoritmo precisa ser escrito em uma linguagem de programação.',
        answer: false,
        explanation:
          'Algoritmos podem ser escritos em português, desenhados como fluxograma ou virar código. A linguagem de programação é só uma das formas.',
        conceptId: 'algoritmo',
      },
      {
        kind: 'summary',
        points: [
          'Algoritmo é uma sequência de passos para resolver um problema.',
          'A ordem dos passos pode mudar o resultado.',
          'Dá para escrever um algoritmo em português antes de virar código.',
        ],
        whereToUse:
          'Todo programa — de apps de banco a jogos — é feito de algoritmos. Profissionais de [[backend]] e de dados escrevem algoritmos todos os dias.',
      },
    ],
    next: { label: 'Praticar em Organize o Algoritmo', href: '/game/algorithm' },
  },
  {
    id: 'variaveis',
    title: 'Variáveis: caixas com etiqueta',
    subtitle: 'Guardar informações para usar depois',
    minutes: 5,
    level: 'Básico',
    kind: 'lesson',
    steps: [
      {
        kind: 'intro',
        objective: 'Entender variáveis como caixas com etiqueta que guardam informações.',
        art: 'boxes',
        outline: ['O que é uma variável', 'Como o valor muda', 'Bons nomes'],
      },
      {
        kind: 'explain',
        eyebrow: 'O que é',
        title: 'Uma caixa com etiqueta',
        body: 'Uma [[variavel|variável]] guarda uma informação e tem um nome para você encontrá-la depois. O nome é a etiqueta; o valor é o que está dentro da caixa.',
        technical:
          'Uma variável é um nome associado a um valor armazenado na [[memoria-ram|memória]]. Em Python, o valor pode ser substituído a qualquer momento durante a execução.',
      },
      {
        kind: 'explain',
        eyebrow: 'Exemplo do dia a dia',
        title: 'O placar de um jogo',
        art: 'scoreboard',
        body: 'Durante uma partida, o placar muda o tempo todo, mas continua sendo "o placar". Variáveis funcionam assim: o nome fica, o valor muda.',
      },
      {
        kind: 'code',
        eyebrow: 'Demonstração',
        title: 'Criando variáveis em Python',
        body: 'O sinal = não é o "igual" da matemática. Ele quer dizer: guarde este valor nesta caixa.',
        lang: 'python',
        lines: ['nome = "Ana"', 'pontos = 10', 'pontos = pontos + 5', 'print(nome, pontos)  # Ana 15'],
      },
      {
        kind: 'choice',
        eyebrow: 'Vamos praticar',
        question: 'Depois destas duas linhas, quanto vale pontos?',
        code: { lang: 'python', lines: ['pontos = 10', 'pontos = pontos + 5'] },
        options: [
          { id: 'a', text: '10', feedback: 'A segunda linha substitui o valor: pega 10, soma 5 e guarda o resultado.' },
          { id: 'b', text: '15' },
          { id: 'c', text: 'pontos + 5', feedback: 'O computador faz a conta antes de guardar. O que fica na caixa é o resultado.' },
        ],
        correct: 'b',
        explanation: 'Primeiro o Python calcula `pontos + 5` (10 + 5), depois guarda 15 na mesma caixa.',
        conceptId: 'variavel',
      },
      {
        kind: 'choice',
        eyebrow: 'Tente sozinho',
        question: 'Qual é o melhor nome de variável para guardar a idade de uma pessoa?',
        options: [
          { id: 'a', text: 'x', feedback: 'Funciona, mas não diz nada. Quem ler o código depois não vai saber o que é.' },
          { id: 'b', text: 'a idade da pessoa', feedback: 'Na maioria das linguagens, nomes de variáveis não podem ter espaços.' },
          { id: 'c', text: 'idade' },
        ],
        correct: 'c',
        explanation: 'Bons nomes são curtos, sem espaços e dizem o que a caixa guarda. Código é lido muito mais vezes do que é escrito.',
        conceptId: 'nomes',
      },
      {
        kind: 'truefalse',
        eyebrow: 'Entenda o resultado',
        statement: 'O valor de uma variável pode mudar enquanto o programa roda.',
        answer: true,
        explanation: 'Por isso o nome "variável": o valor pode variar. A etiqueta continua a mesma.',
        conceptId: 'variavel',
      },
      {
        kind: 'summary',
        points: [
          'Variável = nome (etiqueta) + valor (conteúdo).',
          'O sinal = guarda um valor; ele não compara.',
          'Bons nomes explicam o que a variável guarda.',
        ],
        whereToUse:
          'Toda tela de app usa variáveis: seu nome no perfil, o total do carrinho, o placar de um jogo. Em [[frontend]] e [[backend]], elas estão em todo lugar.',
      },
    ],
    next: { label: 'Próxima aula: Condições', href: { pathname: '/lesson/[id]', params: { id: 'condicoes' } } },
  },
  {
    id: 'condicoes',
    title: 'Condições: e se…?',
    subtitle: 'Ensinar o programa a decidir',
    minutes: 5,
    level: 'Básico',
    kind: 'lesson',
    steps: [
      {
        kind: 'intro',
        objective: 'Usar condições para o programa escolher entre caminhos.',
        art: 'fork',
        outline: ['SE, ENTÃO, SENÃO', 'Condições em Python', 'Comparar valores'],
      },
      {
        kind: 'explain',
        eyebrow: 'O que é',
        title: 'Se… então… senão',
        body: 'Uma [[condicional|condição]] faz o programa escolher um caminho. SE algo for verdade, faça isto. SENÃO, faça aquilo.',
        technical:
          'Estruturas condicionais avaliam uma expressão booleana (verdadeiro ou falso) e desviam o fluxo de execução conforme o resultado.',
      },
      {
        kind: 'explain',
        eyebrow: 'Exemplo do dia a dia',
        title: 'Vai chover?',
        art: 'umbrella',
        body: 'SE estiver chovendo, leve o guarda-chuva. SENÃO, leve óculos de sol. Você decide assim o tempo todo — e o computador também pode.',
      },
      {
        kind: 'code',
        eyebrow: 'Demonstração',
        title: 'A mesma decisão em Python',
        body: 'Repare nos dois-pontos e no recuo: em Python, eles mostram o que pertence a cada caminho.',
        lang: 'python',
        lines: ['chovendo = True', '', 'if chovendo:', '    print("Leve o guarda-chuva")', 'else:', '    print("Leve óculos de sol")'],
      },
      {
        kind: 'choice',
        eyebrow: 'Vamos praticar',
        question: 'O que este código mostra na tela?',
        code: { lang: 'python', lines: ['nota = 5', 'if nota >= 6:', '    print("Aprovado")', 'else:', '    print("Recuperação")'] },
        options: [
          { id: 'a', text: 'Aprovado', feedback: '`5 >= 6` é falso, então o programa segue pelo `else`.' },
          { id: 'b', text: 'Recuperação' },
          { id: 'c', text: 'Nada aparece', feedback: 'Como existe um else, um dos dois caminhos sempre acontece.' },
        ],
        correct: 'b',
        explanation: 'A comparação `5 >= 6` resulta em falso. Quando a condição é falsa, o programa executa o bloco do `else`.',
        conceptId: 'condicional',
      },
      {
        kind: 'order',
        eyebrow: 'Tente sozinho',
        prompt: 'Monte a regra do modo economia de bateria, na ordem certa.',
        items: [
          { id: 'manter', text: 'manter o modo normal', indent: 1 },
          { id: 'se', text: 'SE a bateria estiver abaixo de 20%' },
          { id: 'senao', text: 'SENÃO' },
          { id: 'ligar', text: 'ligar o modo economia', indent: 1 },
        ],
        solution: ['se', 'ligar', 'senao', 'manter'],
        explanation: 'A condição vem primeiro; logo abaixo, o que fazer quando ela é verdadeira; depois o SENÃO, com o caminho alternativo.',
        conceptId: 'condicional',
      },
      {
        kind: 'truefalse',
        eyebrow: 'Entenda o resultado',
        statement: 'Em Python, `=` e `==` significam a mesma coisa.',
        answer: false,
        explanation: '`=` guarda um valor (atribuição). `==` compara dois valores e responde verdadeiro ou falso.',
        conceptId: 'comparacao',
      },
      {
        kind: 'summary',
        points: [
          'Condições fazem o programa escolher entre caminhos.',
          'SE a condição for verdadeira, um bloco roda; SENÃO, o outro.',
          '`=` guarda, `==` compara.',
        ],
        whereToUse:
          'Login (senha certa ou errada), frete grátis acima de um valor, alertas de [[firewall]]: quase toda regra de um sistema é uma condição.',
      },
    ],
    next: { label: 'Caçar bugs em Encontre o Erro', href: '/game/bug-hunt' },
  },
  {
    id: 'checkpoint-logica',
    title: 'Checkpoint: lógica básica',
    subtitle: 'Avaliação curta da etapa',
    minutes: 4,
    level: 'Básico',
    kind: 'assessment',
    passRatio: 0.8,
    steps: [
      {
        kind: 'intro',
        objective: 'Mostrar o que você já domina de algoritmos, variáveis e condições.',
        art: 'checkpoint',
        outline: ['5 questões', 'Explicação a cada resposta', 'Aprovação com 4 acertos'],
      },
      {
        kind: 'choice',
        eyebrow: 'Questão 1 de 5',
        question: 'Qual destas opções é um algoritmo?',
        options: [
          { id: 'a', text: 'A foto de um bolo', feedback: 'Uma foto mostra o resultado, mas não os passos.' },
          { id: 'b', text: 'Uma receita de bolo com passos numerados' },
          { id: 'c', text: 'A palavra "bolo"', feedback: 'Uma palavra não descreve como resolver nada.' },
        ],
        correct: 'b',
        explanation: 'Um algoritmo descreve passos em ordem para chegar a um resultado — exatamente o que uma receita faz.',
        conceptId: 'algoritmo',
      },
      {
        kind: 'choice',
        eyebrow: 'Questão 2 de 5',
        question: 'O que aparece na tela?',
        code: { lang: 'python', lines: ['x = 3', 'x = x * 2', 'print(x)'] },
        options: [
          { id: 'a', text: '6' },
          { id: 'b', text: '3', feedback: 'A segunda linha muda o valor de `x` antes do `print`.' },
          { id: 'c', text: 'x * 2', feedback: 'O Python calcula a conta e guarda o resultado.' },
        ],
        correct: 'a',
        explanation: '`x` começa com 3; a segunda linha calcula `3 * 2` e guarda 6 em `x`.',
        conceptId: 'variavel',
      },
      {
        kind: 'choice',
        eyebrow: 'Questão 3 de 5',
        question: 'O que este código mostra?',
        code: { lang: 'python', lines: ['temperatura = 30', 'if temperatura > 25:', '    print("Calor")', 'else:', '    print("Frio")'] },
        options: [
          { id: 'a', text: 'Frio', feedback: '`30 > 25` é verdadeiro, então o bloco do `if` é executado.' },
          { id: 'b', text: 'Calor e Frio', feedback: 'Só um dos caminhos é executado.' },
          { id: 'c', text: 'Calor' },
        ],
        correct: 'c',
        explanation: '30 é maior que 25: a condição é verdadeira e o programa mostra "Calor".',
        conceptId: 'condicional',
      },
      {
        kind: 'truefalse',
        eyebrow: 'Questão 4 de 5',
        statement: 'Trocar a ordem de dois passos de um algoritmo nunca muda o resultado.',
        answer: false,
        explanation:
          'Às vezes não muda (pegar a xícara antes ou depois de ferver a água), mas muitas vezes muda. Por isso pensamos nas dependências entre os passos.',
        conceptId: 'sequencia',
      },
      {
        kind: 'choice',
        eyebrow: 'Questão 5 de 5',
        question: 'Qual linha tem erro de sintaxe em Python?',
        options: [
          { id: 'a', text: 'if idade >= 18:', feedback: 'Esta linha está correta: termina com dois-pontos.' },
          { id: 'b', text: 'if idade >= 18' },
          { id: 'c', text: 'print("Olá")', feedback: 'Esta linha está correta.' },
        ],
        correct: 'b',
        explanation: 'Falta o dois-pontos no fim do if. Em Python, ele é obrigatório para abrir um bloco.',
        conceptId: 'sintaxe',
      },
      {
        kind: 'summary',
        points: ['Algoritmos organizam passos.', 'Variáveis guardam valores que podem mudar.', 'Condições escolhem caminhos.'],
        whereToUse: 'Com essa base você está pronto para repetições, funções e o primeiro projeto.',
      },
    ],
  },
];

export const lessonById = (id: string) => lessons.find((l) => l.id === id);

/** Número de questões avaliadas de uma aula. */
export function gradedSteps(lesson: Lesson) {
  return lesson.steps.filter((s) => s.kind === 'choice' || s.kind === 'truefalse' || s.kind === 'order');
}
