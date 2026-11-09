import type { Href } from 'expo-router';

import type { SceneId } from '@/components/art/Scenes';
import type { CodeLang } from '@/domain/highlight';

import { assessments } from './assessments';

/**
 * Aulas como DADOS, separados da apresentação: o mesmo formato será editado
 * no painel administrativo. Termos do dicionário são marcados com
 * [[id-do-termo]] ou [[id-do-termo|texto exibido]].
 *
 * Estrutura didática (seção 35 da especificação): O que é → Por que importa →
 * Exemplo do dia a dia → Demonstração → Vamos praticar → Tente sozinho →
 * Entenda o resultado → Onde usar → Revisão. Só usamos as etapas que ajudam.
 *
 * Apoio para quem tem mais dificuldade (ver docs/adr/0008):
 *  - `say`: a fala do mascote — a ideia principal em uma frase curta;
 *  - `analogy`: "explicar de outro jeito", com uma comparação do dia a dia;
 *  - `hint`: dica antes de responder (não tira pontos).
 */

export type ChoiceOption = { id: string; text: string; feedback?: string };

/** Fala do mascote na etapa: uma frase, linguagem simples. */
type Guide = { say?: string };

export type LessonStep = Guide &
  (
    | { kind: 'intro'; objective: string; art?: SceneId; outline: string[] }
    | { kind: 'explain'; eyebrow: string; title: string; body: string; technical?: string; analogy?: string; art?: SceneId }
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
        hint?: string;
        conceptId: string;
      }
    | { kind: 'truefalse'; eyebrow: string; statement: string; answer: boolean; explanation: string; hint?: string; conceptId: string }
    | {
        kind: 'order';
        eyebrow: string;
        prompt: string;
        items: { id: string; text: string; indent?: 0 | 1 }[];
        solution: string[];
        explanation: string;
        hint?: string;
        conceptId: string;
      }
    | { kind: 'summary'; points: string[]; whereToUse: string }
  );

export type Lesson = {
  id: string;
  title: string;
  subtitle: string;
  minutes: number;
  level: 'Básico' | 'Intermediário' | 'Avançado';
  kind: 'lesson' | 'assessment';
  /** Avaliações: fração mínima de acertos para concluir. */
  passRatio?: number;
  /** Aulas: a prova curta que confirma o que foi aprendido. */
  assessmentId?: string;
  steps: LessonStep[];
  next?: { label: string; href: Href };
};

const microLessons: Lesson[] = [
  {
    id: 'algoritmos',
    title: 'Algoritmos no dia a dia',
    subtitle: 'Do café ao computador',
    minutes: 4,
    level: 'Básico',
    kind: 'lesson',
    assessmentId: 'prova-algoritmos',
    steps: [
      {
        kind: 'intro',
        objective: 'Entender o que é um algoritmo e criar o seu primeiro.',
        art: 'coffee',
        outline: ['O que é um algoritmo', 'Um exemplo com café', 'Seu primeiro algoritmo'],
        say: 'Oi! Vou estudar com você. Você vai ver que já usa algoritmos todo dia, sem perceber.',
      },
      {
        kind: 'explain',
        eyebrow: 'O que é',
        title: 'Algoritmo é uma receita de passos',
        art: 'blocks',
        body: 'Um [[algoritmo]] é uma lista de passos, em ordem, para resolver um problema. Você já usa algoritmos todos os dias — só não chamava assim.',
        technical:
          'Formalmente, um algoritmo é uma sequência finita e bem definida de instruções que, executadas em ordem, levam de uma entrada a um resultado.',
        analogy:
          'Pense numa receita de bolo. Ela diz o que fazer primeiro, depois e por último. Seguindo os passos, você chega no bolo. Um algoritmo é a mesma coisa — só que serve para resolver qualquer problema.',
        say: 'Guarde só isto: **algoritmo = passos em ordem**.',
      },
      {
        kind: 'explain',
        eyebrow: 'Por que importa',
        title: 'O computador faz exatamente o que foi pedido',
        art: 'computer',
        body: 'Um computador não adivinha. Ele segue as instruções na ordem em que foram escritas. Programar é, antes de tudo, saber organizar essas instruções.',
        analogy:
          'Imagine um amigo que faz tudo ao pé da letra. Se você diz "pegue o copo" e esquece de dizer "encha de água", ele entrega o copo vazio. O computador é esse amigo: faz só o que foi dito, do jeito que foi dito.',
        say: 'O computador não adivinha: ele **só segue o que você escreveu**.',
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
        say: 'Leia de cima para baixo. **Cada passo precisa do anterior** para dar certo.',
      },
      {
        kind: 'code',
        eyebrow: 'Demonstração',
        title: 'O mesmo café, em pseudocódigo',
        body: 'Pseudocódigo é um rascunho de programa escrito em linguagem humana. É o passo entre a ideia e o código.',
        lang: 'pseudo',
        lines: ['// Algoritmo: preparar café', 'pegar xícara', 'colocar pó no filtro', 'ferver água', 'despejar água sobre o pó', 'servir café na xícara'],
        say: 'É o mesmo café, um passo por linha. Ainda não é programa de verdade — e está tudo bem.',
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
        hint: 'Lembre do amigo que faz tudo ao pé da letra: ele arruma alguma coisa sozinho?',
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
        hint: 'Comece pelo que precisa acontecer antes de tudo: dá para usar o celular bloqueado? E o último passo é sempre enviar.',
        conceptId: 'sequencia',
      },
      {
        kind: 'truefalse',
        eyebrow: 'Entenda o resultado',
        statement: 'Um algoritmo precisa ser escrito em uma linguagem de programação.',
        answer: false,
        explanation:
          'Algoritmos podem ser escritos em português, desenhados como fluxograma ou virar código. A linguagem de programação é só uma das formas.',
        hint: 'Lembre do pseudocódigo do café: em que língua ele estava escrito?',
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
        say: 'Você aprendeu a base de toda a programação. Mandou bem!',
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
    assessmentId: 'prova-variaveis',
    steps: [
      {
        kind: 'intro',
        objective: 'Entender variáveis como caixas com etiqueta que guardam informações.',
        art: 'boxes',
        outline: ['O que é uma variável', 'Como o valor muda', 'Bons nomes'],
        say: 'O nome parece difícil, mas variável é só uma caixa com nome. Bora ver?',
      },
      {
        kind: 'explain',
        eyebrow: 'O que é',
        title: 'Uma caixa com etiqueta',
        art: 'boxes',
        body: 'Uma [[variavel|variável]] guarda uma informação e tem um nome para você encontrá-la depois. O nome é a etiqueta; o valor é o que está dentro da caixa.',
        technical:
          'Uma variável é um nome associado a um valor armazenado na [[memoria-ram|memória]]. Em Python, o valor pode ser substituído a qualquer momento durante a execução.',
        analogy:
          'Pense numa lancheira com uma etiqueta escrito "lanche". A etiqueta é o nome. O que está dentro — uma maçã, um sanduíche — é o valor. Você pode trocar o lanche, e a etiqueta continua a mesma.',
        say: 'Guarde só isto: **variável = nome + valor**.',
      },
      {
        kind: 'explain',
        eyebrow: 'Exemplo do dia a dia',
        title: 'O placar de um jogo',
        art: 'scoreboard',
        body: 'Durante uma partida, o placar muda o tempo todo, mas continua sendo "o placar". Variáveis funcionam assim: o nome fica, o valor muda.',
        analogy:
          'No seu celular, o contato "Mãe" pode trocar de número, mas você continua procurando por "Mãe". O nome do contato é a variável; o número é o valor.',
        say: 'O **nome** fica. O **valor** pode mudar.',
      },
      {
        kind: 'code',
        eyebrow: 'Demonstração',
        title: 'Criando variáveis em Python',
        body: 'O sinal = não é o "igual" da matemática. Ele quer dizer: guarde este valor nesta caixa.',
        lang: 'python',
        lines: ['nome = "Ana"', 'pontos = 10', 'pontos = pontos + 5', 'print(nome, pontos)  # Ana 15'],
        say: 'Leia o `=` como "guarde". `pontos = 10` quer dizer: guarde 10 na caixa pontos.',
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
        hint: 'Leia uma linha por vez. Na segunda, faça a conta: quanto é 10 + 5? É isso que vai para a caixa.',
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
        hint: 'Procure o nome que diz o que tem dentro da caixa e que não tem espaços.',
        conceptId: 'nomes',
      },
      {
        kind: 'truefalse',
        eyebrow: 'Entenda o resultado',
        statement: 'O valor de uma variável pode mudar enquanto o programa roda.',
        answer: true,
        explanation: 'Por isso o nome "variável": o valor pode variar. A etiqueta continua a mesma.',
        hint: 'O próprio nome dá a pista: o que é que "varia"?',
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
        say: 'Agora você sabe guardar informações. Isso aparece em todo programa!',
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
    assessmentId: 'prova-condicoes',
    steps: [
      {
        kind: 'intro',
        objective: 'Usar condições para o programa escolher entre caminhos.',
        art: 'fork',
        outline: ['SE, ENTÃO, SENÃO', 'Condições em Python', 'Comparar valores'],
        say: 'Hoje o programa aprende a decidir — do mesmo jeito que você decide se leva guarda-chuva.',
      },
      {
        kind: 'explain',
        eyebrow: 'O que é',
        title: 'Se… então… senão',
        art: 'fork',
        body: 'Uma [[condicional|condição]] faz o programa escolher um caminho. SE algo for verdade, faça isto. SENÃO, faça aquilo.',
        technical:
          'Estruturas condicionais avaliam uma expressão booleana (verdadeiro ou falso) e desviam o fluxo de execução conforme o resultado.',
        analogy:
          'Pense num semáforo para pedestres: SE estiver verde, atravesse. SENÃO, espere. Uma pergunta de sim ou não decide o que você faz — e você só faz uma das duas coisas.',
        say: '**SE** for verdade, faz uma coisa. **SENÃO**, faz a outra.',
      },
      {
        kind: 'explain',
        eyebrow: 'Exemplo do dia a dia',
        title: 'Vai chover?',
        art: 'umbrella',
        body: 'SE estiver chovendo, leve o guarda-chuva. SENÃO, leve óculos de sol. Você decide assim o tempo todo — e o computador também pode.',
        analogy:
          'É como uma estrada que se divide em duas. Uma placa pergunta: "vai para a praia?". Se sim, vire à direita; se não, siga em frente. O carro passa por um caminho só.',
        say: 'Você já toma decisões assim o dia inteiro.',
      },
      {
        kind: 'code',
        eyebrow: 'Demonstração',
        title: 'A mesma decisão em Python',
        body: 'Repare nos dois-pontos e no recuo: em Python, eles mostram o que pertence a cada caminho.',
        lang: 'python',
        lines: ['chovendo = True', '', 'if chovendo:', '    print("Leve o guarda-chuva")', 'else:', '    print("Leve óculos de sol")'],
        say: '`if` quer dizer "se" e `else` quer dizer "senão". O espaço no começo da linha mostra o que pertence a cada caminho.',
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
        hint: 'Pergunte: 5 é maior ou igual a 6? Se a resposta for "não", o programa vai para o `else`.',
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
        hint: 'A pergunta (SE) vem sempre primeiro. Logo abaixo dela fica o que fazer quando a resposta é "sim".',
        conceptId: 'condicional',
      },
      {
        kind: 'truefalse',
        eyebrow: 'Entenda o resultado',
        statement: 'Em Python, `=` e `==` significam a mesma coisa.',
        answer: false,
        explanation: '`=` guarda um valor (atribuição). `==` compara dois valores e responde verdadeiro ou falso.',
        hint: 'Um sinal guarda, dois sinais perguntam "são iguais?".',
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
        say: 'Agora seus programas sabem decidir. Isso é muito poderoso!',
      },
    ],
    next: { label: 'Caçar bugs em Encontre o Erro', href: '/game/bug-hunt' },
  },
];

export const lessons: Lesson[] = [...microLessons, ...assessments];

export const lessonById = (id: string) => lessons.find((l) => l.id === id);

/** Provas e checkpoints, na ordem em que aparecem em Aprender. */
export const assessmentList = lessons.filter((l) => l.kind === 'assessment');

/** Número de questões avaliadas de uma aula. */
export function gradedSteps(lesson: Lesson) {
  return lesson.steps.filter((s) => s.kind === 'choice' || s.kind === 'truefalse' || s.kind === 'order');
}

/** Acertos mínimos para passar numa avaliação. */
export function passMark(lesson: Lesson) {
  // Tolerância evita erro de ponto flutuante (0,7 × 10 = 7,000000000000001).
  return Math.ceil((lesson.passRatio ?? 0.7) * gradedSteps(lesson).length - 1e-9);
}
