import type { LightningRound } from '@/domain/games/lightning';

/** Rodadas do "Desafio Relâmpago": 5 perguntas curtas, cada uma com explicação. */
export const lightningRounds: LightningRound[] = [
  {
    id: 'logica',
    title: 'Rodada 1 · Lógica',
    concept: 'Algoritmos e decisões',
    story: 'Cinco perguntas rápidas sobre algoritmos, ordem e decisões.',
    xp: 20,
    questions: [
      {
        id: 'l1',
        prompt: 'Algoritmo é…',
        options: [
          { id: 'a', text: 'Uma sequência de passos' },
          { id: 'b', text: 'Um tipo de computador' },
        ],
        correct: 'a',
        explanation: 'Algoritmo = passos em ordem para resolver um problema.',
        conceptId: 'algoritmo',
      },
      {
        id: 'l2',
        prompt: 'A ordem dos passos pode mudar o resultado?',
        options: [
          { id: 'a', text: 'Sim' },
          { id: 'b', text: 'Não' },
        ],
        correct: 'a',
        explanation: 'Água fria não faz café: cada passo depende do anterior.',
        conceptId: 'sequencia',
      },
      {
        id: 'l3',
        prompt: 'Qual palavra escolhe entre dois caminhos?',
        options: [
          { id: 'a', text: 'REPITA' },
          { id: 'b', text: 'SE' },
        ],
        correct: 'b',
        explanation: 'SE (if) escolhe um caminho. REPITA é para repetir passos.',
        conceptId: 'condicional',
      },
      {
        id: 'l4',
        prompt: 'Para repetir algo 10 vezes, usamos…',
        options: [
          { id: 'a', text: 'Uma condição' },
          { id: 'b', text: 'Um laço' },
        ],
        correct: 'b',
        explanation: 'Laços (como for e while) repetem um bloco quantas vezes for preciso.',
        conceptId: 'repeticao',
      },
      {
        id: 'l5',
        prompt: 'O computador executa pseudocódigo?',
        options: [
          { id: 'a', text: 'Sim' },
          { id: 'b', text: 'Não' },
        ],
        correct: 'b',
        explanation: 'Pseudocódigo é um rascunho para pessoas. Para o computador rodar, ele vira código.',
        conceptId: 'algoritmo',
      },
    ],
  },
  {
    id: 'python',
    title: 'Rodada 2 · Python',
    concept: 'Variáveis e condições',
    story: 'Leia trechos curtos de Python e responda.',
    xp: 25,
    questions: [
      {
        id: 'p1',
        prompt: 'Quanto vale x no final?',
        code: { lang: 'python', lines: ['x = 4', 'x = x + 1'] },
        options: [
          { id: 'a', text: '4' },
          { id: 'b', text: '5' },
          { id: 'c', text: '1' },
        ],
        correct: 'b',
        explanation: 'A segunda linha soma 1 ao valor que já estava em x: 4 + 1 = 5.',
        conceptId: 'variavel',
      },
      {
        id: 'p2',
        prompt: 'Qual comando mostra algo na tela?',
        options: [
          { id: 'a', text: 'print' },
          { id: 'b', text: 'input' },
          { id: 'c', text: 'show' },
        ],
        correct: 'a',
        explanation: '`print` mostra. `input` lê o que a pessoa digita.',
        conceptId: 'sintaxe',
      },
      {
        id: 'p3',
        prompt: 'Qual sinal compara se dois valores são iguais?',
        options: [
          { id: 'a', text: '=' },
          { id: 'b', text: '==' },
        ],
        correct: 'b',
        explanation: '`=` guarda; `==` compara.',
        conceptId: 'comparacao',
      },
      {
        id: 'p4',
        prompt: 'O que aparece na tela?',
        code: { lang: 'python', lines: ['if 3 > 5:', '    print("A")', 'else:', '    print("B")'] },
        options: [
          { id: 'a', text: 'A' },
          { id: 'b', text: 'B' },
        ],
        correct: 'b',
        explanation: '3 não é maior que 5, então o programa segue pelo else.',
        conceptId: 'condicional',
      },
      {
        id: 'p5',
        prompt: 'Qual nome de variável é válido?',
        options: [
          { id: 'a', text: 'minha idade' },
          { id: 'b', text: 'minha_idade' },
          { id: 'c', text: '1idade' },
        ],
        correct: 'b',
        explanation: 'Sem espaços e sem começar com número. Use _ para separar palavras.',
        conceptId: 'nomes',
      },
    ],
  },
  {
    id: 'internet',
    title: 'Rodada 3 · Internet e segurança',
    concept: 'Segurança digital',
    story: 'Perguntas rápidas para navegar com mais segurança.',
    xp: 25,
    questions: [
      {
        id: 's1',
        prompt: 'Uma senha forte é…',
        options: [
          { id: 'a', text: 'Seu nome e ano de nascimento' },
          { id: 'b', text: 'Longa, com letras, números e símbolos' },
        ],
        correct: 'b',
        explanation: 'Senhas longas e únicas são muito mais difíceis de adivinhar. Um gerenciador de senhas ajuda.',
        conceptId: 'tecnologia',
      },
      {
        id: 's2',
        prompt: 'Chegou um link de "prêmio" pedindo para clicar rápido. Provavelmente é…',
        options: [
          { id: 'a', text: 'Phishing' },
          { id: 'b', text: 'Uma atualização' },
        ],
        correct: 'a',
        explanation: 'Pressa e prêmio são sinais clássicos de [[phishing]]. Na dúvida, não clique.',
        conceptId: 'tecnologia',
      },
      {
        id: 's3',
        prompt: 'O DNS serve para…',
        options: [
          { id: 'a', text: 'Encontrar o endereço de um site pelo nome' },
          { id: 'b', text: 'Carregar a bateria' },
        ],
        correct: 'a',
        explanation: 'O [[dns|DNS]] é a "agenda de contatos" da internet.',
        conceptId: 'tecnologia',
      },
      {
        id: 's4',
        prompt: 'O cadeado no endereço do site (https) indica…',
        options: [
          { id: 'a', text: 'Que a conexão é criptografada' },
          { id: 'b', text: 'Que o site não tem anúncios' },
        ],
        correct: 'a',
        explanation: 'A conversa entre você e o site é embaralhada. Mesmo assim, confira se o endereço é o certo.',
        conceptId: 'tecnologia',
      },
      {
        id: 's5',
        prompt: 'A verificação em duas etapas…',
        options: [
          { id: 'a', text: 'Deixa a conta mais segura' },
          { id: 'b', text: 'Apaga a sua senha' },
        ],
        correct: 'a',
        explanation: 'Mesmo que alguém descubra sua senha, ainda precisa do segundo código.',
        conceptId: 'tecnologia',
      },
    ],
  },
  {
    id: 'mistura',
    title: 'Rodada 4 · Mistura geral',
    concept: 'Revisão geral',
    story: 'Um pouco de tudo para revisar.',
    xp: 30,
    questions: [
      {
        id: 'm1',
        prompt: 'Hardware é…',
        options: [
          { id: 'a', text: 'A parte física do computador' },
          { id: 'b', text: 'Os aplicativos' },
        ],
        correct: 'a',
        explanation: '[[hardware|Hardware]] dá para tocar; [[software]] são os programas.',
        conceptId: 'tecnologia',
      },
      {
        id: 'm2',
        prompt: 'O que aparece na tela?',
        code: { lang: 'python', lines: ['nome = "Bia"', 'print(nome)'] },
        options: [
          { id: 'a', text: 'nome' },
          { id: 'b', text: 'Bia' },
        ],
        correct: 'b',
        explanation: 'Sem aspas, `nome` é a variável: o print mostra o valor guardado, "Bia".',
        conceptId: 'variavel',
      },
      {
        id: 'm3',
        prompt: 'Bug é…',
        options: [
          { id: 'a', text: 'Um erro no programa' },
          { id: 'b', text: 'Um inseto no teclado' },
        ],
        correct: 'a',
        explanation: 'O nome vem de uma história antiga com um inseto de verdade — mas hoje [[bug]] é qualquer erro no programa.',
        conceptId: 'tecnologia',
      },
      {
        id: 'm4',
        prompt: 'Qual destas é uma linguagem de programação?',
        options: [
          { id: 'a', text: 'Wi-Fi' },
          { id: 'b', text: 'Python' },
        ],
        correct: 'b',
        explanation: 'Python é uma linguagem de programação. Wi-Fi é uma forma de conexão sem fio.',
        conceptId: 'tecnologia',
      },
      {
        id: 'm5',
        prompt: 'Quem usa IA para programar deve…',
        options: [
          { id: 'a', text: 'Confiar sempre, sem revisar' },
          { id: 'b', text: 'Conferir e testar as respostas' },
        ],
        correct: 'b',
        explanation: 'IA erra com confiança. Revisar e testar faz parte do trabalho.',
        conceptId: 'ia-revisao',
      },
    ],
  },
];
