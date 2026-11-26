import type { PasswordLevel } from '@/domain/games/password';

/** Cofre de Senhas: as senhas são exemplos inventados — nunca use uma senha de exemplo. */
export const passwordLevels: PasswordLevel[] = [
  {
    id: 'tamanho',
    title: 'Tamanho importa',
    xp: 20,
    concept: 'Senhas fortes',
    conceptId: 'senhas',
    story: 'Quem tenta adivinhar senhas usa programas que testam milhões de combinações por segundo. Escolha a senha que daria mais trabalho para eles.',
    success: 'Senha longa é a melhor defesa: cada letra a mais multiplica as combinações que um programa precisa testar.',
    rounds: [
      {
        id: 'curta',
        ask: 'Qual destas senhas é a mais forte?',
        options: [
          { id: 'a', text: 'gato12' },
          { id: 'b', text: 'gato-azul-pula-muro' },
          { id: 'c', text: 'G4t0!' },
        ],
        correct: 'b',
        hint: 'Conte as letras de cada uma.',
        explanation: 'Uma frase com várias palavras é longa, fácil de lembrar e difícil de adivinhar.',
      },
      {
        id: 'comum',
        ask: 'E agora, qual é a mais forte?',
        options: [
          { id: 'a', text: '12345678' },
          { id: 'b', text: 'senha2024' },
          { id: 'c', text: 'mochila-verde-na-chuva' },
        ],
        correct: 'c',
        hint: 'Algumas senhas estão na lista das mais usadas do mundo.',
        explanation: '12345678 e senha2024 estão entre as primeiras que qualquer programa testa.',
      },
      {
        id: 'nome',
        ask: 'Qual senha é a melhor escolha?',
        options: [
          { id: 'a', text: 'Ana2010' },
          { id: 'b', text: 'futebol10' },
          { id: 'c', text: 'lua-pipoca-trem-7' },
        ],
        correct: 'c',
        hint: 'Nome e ano de nascimento aparecem nas redes sociais.',
        explanation: 'Nome, data e time do coração são fáceis de descobrir. Palavras sem ligação com você são mais seguras.',
      },
    ],
  },
  {
    id: 'mistura',
    title: 'Mistura e repetição',
    xp: 25,
    concept: 'Senhas fortes',
    conceptId: 'senhas',
    story: 'Tamanho vem primeiro. Depois, misturar letras, números e símbolos ajuda. E uma regra de ouro: cada conta com a sua senha.',
    success: 'Longa, misturada e única para cada conta. Um gerenciador de senhas lembra todas por você.',
    rounds: [
      {
        id: 'mistura',
        ask: 'Qual é a mais forte?',
        options: [
          { id: 'a', text: 'abcdefghij' },
          { id: 'b', text: 'Ponte#Laranja42!' },
          { id: 'c', text: 'aaaaaaaaaaaa' },
        ],
        correct: 'b',
        hint: 'Repetir a mesma letra ou seguir o alfabeto é fácil de prever.',
        explanation: 'Ela é longa e mistura maiúsculas, minúsculas, números e símbolos, sem padrão óbvio.',
      },
      {
        id: 'reuso',
        ask: 'O Rui usa a mesma senha forte no jogo, no e-mail e no banco. Qual é o risco?',
        options: [
          { id: 'a', text: 'Nenhum, a senha é forte' },
          { id: 'b', text: 'Se um site vazar, abrem as outras contas' },
          { id: 'c', text: 'A senha fica fraca com o tempo' },
        ],
        correct: 'b',
        hint: 'Sites são invadidos e listas de senhas vazam.',
        explanation: 'Quando um site vaza, os golpistas testam a mesma senha em todos os outros. Uma senha por conta evita isso.',
      },
      {
        id: 'dois',
        ask: 'Qual destas proteções mais ajuda junto com a senha?',
        options: [
          { id: 'a', text: 'Verificação em duas etapas' },
          { id: 'b', text: 'Trocar a senha todo dia' },
          { id: 'c', text: 'Anotar a senha no caderno da escola' },
        ],
        correct: 'a',
        hint: 'É aquele código que chega no celular.',
        explanation: 'Com duas etapas, mesmo quem descobrir a senha precisa do seu celular para entrar.',
      },
    ],
  },
];
