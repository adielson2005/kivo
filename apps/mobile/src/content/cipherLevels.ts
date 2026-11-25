import type { CipherLevel } from '@/domain/games/cipher';

/** Código Secreto: cifra de César. Nas primeiras mensagens a chave é dada; depois, não. */
export const cipherLevels: CipherLevel[] = [
  {
    id: 'cesar',
    title: 'A chave de César',
    xp: 20,
    concept: 'Criptografia',
    conceptId: 'criptografia',
    story:
      'Há mais de 2.000 anos, Júlio César mandava cartas com cada letra trocada pela que vinha 3 casas depois no alfabeto. Quem tinha a chave voltava as letras. Gire a chave até o valor dado.',
    success: 'Cifrar é transformar a mensagem com uma chave; decifrar é desfazer a transformação com a mesma chave.',
    messages: [
      {
        id: 'ola',
        plain: 'OLA MUNDO',
        shift: 3,
        showKey: true,
        hint: 'A chave é 3: toque em + até a chave mostrar 3.',
        explanation: 'Com a chave 3, R volta para O, O volta para L, D volta para A.',
      },
      {
        id: 'senha',
        plain: 'SENHA FORTE',
        shift: 1,
        showKey: true,
        hint: 'Chave 1: cada letra volta uma casa. T vira S.',
        explanation: 'A chave 1 troca cada letra pela vizinha. Simples de fazer, e simples de quebrar.',
      },
    ],
  },
  {
    id: 'sem-chave',
    title: 'Sem a chave',
    xp: 25,
    concept: 'Quebrar uma cifra',
    conceptId: 'criptografia',
    story: 'Agora ninguém disse a chave. Mas só existem 25 possibilidades: teste uma por uma e leia o resultado até virar português.',
    success: 'Testar todas as chaves possíveis se chama força bruta. Com só 25 chaves, a cifra de César cai em segundos.',
    messages: [
      {
        id: 'bom-dia',
        plain: 'BOM DIA',
        shift: 5,
        hint: 'Procure uma palavra curta e comum. A chave está entre 1 e 10.',
        explanation: 'Chave 5: G volta para B, T volta para O, R volta para M.',
      },
      {
        id: 'divertido',
        plain: 'PROGRAMAR É DIVERTIDO',
        shift: 10,
        hint: 'Olhe a palavra de uma letra: em português ela costuma ser E, A ou O.',
        explanation: 'Chave 10. A palavra de uma letra só ajuda muito: as opções são poucas.',
      },
      {
        id: 'treze',
        plain: 'LOGICA',
        shift: 13,
        hint: 'Esta chave é a metade do alfabeto.',
        explanation: 'Chave 13, a metade de 26: aplicar duas vezes devolve a mensagem original.',
      },
    ],
  },
  {
    id: 'agente',
    title: 'Mensagens do agente',
    xp: 30,
    concept: 'Por que chaves longas',
    conceptId: 'criptografia',
    story: 'Você interceptou mensagens de um agente. Cada uma usa uma chave diferente. Decifre todas.',
    success: 'Hoje a criptografia usa chaves com centenas de dígitos: testar todas levaria mais tempo do que a idade do universo.',
    messages: [
      {
        id: 'encontro',
        plain: 'ENCONTRO AS DEZ',
        shift: 7,
        hint: 'A última palavra tem três letras e pode ser um número.',
        explanation: 'Chave 7. Palavras curtas como AS e DEZ entregam a chave rapidinho.',
      },
      {
        id: 'mudou',
        plain: 'A SENHA MUDOU',
        shift: 20,
        hint: 'Chaves grandes também valem. Partindo do 0, o botão de menos dá a volta para 25.',
        explanation: 'Chave 20: andar 20 casas para a frente é o mesmo que voltar 6.',
      },
      {
        id: 'nunca',
        plain: 'NUNCA COMPARTILHE SENHAS',
        shift: 12,
        hint: 'A última palavra começa e termina com a mesma letra.',
        explanation: 'Chave 12. E vale para a vida real: senha não se compartilha, nem cifrada.',
      },
    ],
  },
];
