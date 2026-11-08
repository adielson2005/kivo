export type QuickChallenge = {
  id: string;
  question: string;
  options: { id: string; text: string }[];
  correct: string;
  explanation: string;
  conceptId: string;
};

/** Desafios de um minuto para recuperação de memória (prática de recuperação). */
export const quickChallenges: QuickChallenge[] = [
  {
    id: 'q-ordem',
    question: 'Em um algoritmo, o que costuma acontecer se trocarmos a ordem dos passos?',
    options: [
      { id: 'a', text: 'O resultado pode mudar' },
      { id: 'b', text: 'Nada, nunca muda' },
    ],
    correct: 'a',
    explanation: 'Passos dependem uns dos outros. Ferver a água depois de passar o café dá outro resultado.',
    conceptId: 'sequencia',
  },
  {
    id: 'q-atribuicao',
    question: 'Em Python, o que faz a linha `pontos = 10`?',
    options: [
      { id: 'a', text: 'Compara pontos com 10' },
      { id: 'b', text: 'Guarda 10 na variável pontos' },
    ],
    correct: 'b',
    explanation: 'Um único `=` é atribuição: guarda o valor na variável. Para comparar, usamos `==`.',
    conceptId: 'variavel',
  },
  {
    id: 'q-hardware',
    question: 'O teclado do computador é…',
    options: [
      { id: 'a', text: 'Software' },
      { id: 'b', text: 'Hardware' },
    ],
    correct: 'b',
    explanation: 'Hardware é a parte física — o que dá para tocar. Software são os programas.',
    conceptId: 'tecnologia',
  },
  {
    id: 'q-dns',
    question: 'Para que serve o DNS?',
    options: [
      { id: 'a', text: 'Traduzir nomes de sites em endereços IP' },
      { id: 'b', text: 'Deixar a internet mais rápida' },
      { id: 'c', text: 'Bloquear vírus' },
    ],
    correct: 'a',
    explanation: 'O DNS funciona como uma agenda: você digita o nome do site e ele encontra o endereço do servidor.',
    conceptId: 'tecnologia',
  },
  {
    id: 'q-else',
    question: 'Se a condição de um `if` for falsa e existir um `else`, o que acontece?',
    options: [
      { id: 'a', text: 'O programa para' },
      { id: 'b', text: 'O bloco do else é executado' },
    ],
    correct: 'b',
    explanation: 'O `else` é o caminho alternativo: roda exatamente quando a condição do `if` é falsa.',
    conceptId: 'condicional',
  },
  {
    id: 'q-phishing',
    question: 'Um SMS diz "seu pacote está retido, clique aqui para pagar a taxa". O mais seguro é…',
    options: [
      { id: 'a', text: 'Clicar para conferir' },
      { id: 'b', text: 'Verificar direto no site oficial, sem usar o link' },
    ],
    correct: 'b',
    explanation: 'Mensagens com urgência e link são sinais clássicos de phishing. Acesse o serviço pelo caminho oficial.',
    conceptId: 'tecnologia',
  },
  {
    id: 'q-range',
    question: 'Quais números `range(1, 4)` gera em Python?',
    options: [
      { id: 'a', text: '1, 2, 3' },
      { id: 'b', text: '1, 2, 3, 4' },
    ],
    correct: 'a',
    explanation: '`range` para antes do valor final. `range(1, 4)` gera 1, 2 e 3.',
    conceptId: 'repeticao',
  },
  {
    id: 'q-ia',
    question: 'Uma IA gerou um código que parece correto. O que fazer antes de usar?',
    options: [
      { id: 'a', text: 'Usar direto: a IA não erra' },
      { id: 'b', text: 'Ler, testar com exemplos e entender cada linha' },
    ],
    correct: 'b',
    explanation: 'Modelos de IA podem errar com confiança. Revisar e testar é parte do trabalho.',
    conceptId: 'ia-revisao',
  },
];
