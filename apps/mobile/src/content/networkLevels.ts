import type { NetworkLevel } from '@/domain/games/network';

/**
 * Monte sua Rede: o pacote tem um endereço e você faz o papel do roteador. Os IPs da
 * internet usam as faixas reservadas para exemplos (203.0.113.x e 198.51.100.x): não são
 * de ninguém de verdade.
 */
export const networkLevels: NetworkLevel[] = [
  {
    id: 'enderecos',
    title: 'Cada um no seu endereço',
    xp: 20,
    concept: 'Endereço IP',
    conceptId: 'redes',
    story:
      'Na rede de casa, cada aparelho tem um endereço, o IP, como o número de uma casa na rua. Você é o roteador: leia o endereço do pacote e entregue no aparelho certo.',
    success: 'O IP é como o número da casa: sem ele, a mensagem não sabe para onde ir. Dois aparelhos da mesma rede nunca têm o mesmo IP.',
    targets: [
      { id: 'notebook', name: 'Notebook da Ana', kind: 'laptop', ip: '192.168.0.10' },
      { id: 'celular', name: 'Celular do Léo', kind: 'phone', ip: '192.168.0.11' },
      { id: 'impressora', name: 'Impressora', kind: 'printer', ip: '192.168.0.20' },
      { id: 'tv', name: 'TV da sala', kind: 'tv', ip: '192.168.0.30' },
    ],
    routes: [],
    dns: [],
    packets: [
      {
        id: 'imprimir',
        what: 'Trabalho da escola para imprimir',
        to: '192.168.0.20',
        hint: 'Procure o aparelho que tem exatamente o endereço 192.168.0.20.',
        explanation: 'O endereço 192.168.0.20 é o da impressora. O roteador olha o número e entrega lá.',
      },
      {
        id: 'foto',
        what: 'Foto mandada do notebook',
        to: '192.168.0.11',
        hint: 'Compare o último número: termina em 11.',
        explanation: 'O 192.168.0.11 é o celular do Léo. Repare que os endereços da casa só mudam no último número.',
      },
      {
        id: 'filme',
        what: 'Filme para assistir na sala',
        to: '192.168.0.30',
        hint: 'O final do endereço é 30.',
        explanation: 'O 192.168.0.30 é a TV da sala. Endereço certo, filme na tela certa.',
      },
    ],
  },
  {
    id: 'roteador',
    title: 'Dentro ou fora de casa?',
    xp: 25,
    concept: 'Roteador',
    conceptId: 'redes',
    story:
      'O roteador é a porta da casa para a internet. Se o endereço é de um aparelho da casa, ele entrega aqui dentro. Se não é de ninguém daqui, ele manda para fora, para a internet.',
    success: 'É isso que o roteador faz o dia todo: decide se o pacote fica em casa ou sai para a internet, olhando só o endereço.',
    targets: [
      { id: 'notebook', name: 'Notebook', kind: 'laptop', ip: '192.168.0.10' },
      { id: 'celular', name: 'Celular', kind: 'phone', ip: '192.168.0.11' },
      { id: 'internet', name: 'Internet', kind: 'internet' },
    ],
    routes: [{ prefix: '*', to: 'internet' }],
    dns: [],
    packets: [
      {
        id: 'site',
        what: 'Pedido para abrir um site',
        to: '203.0.113.7',
        hint: 'Esse endereço é de algum aparelho da casa? Se não for, para onde o roteador manda?',
        explanation: 'Nenhum aparelho da casa tem o 203.0.113.7. Então o roteador manda para a internet, onde está o servidor do site.',
      },
      {
        id: 'mensagem',
        what: 'Mensagem do notebook para o celular',
        to: '192.168.0.11',
        hint: 'Esse endereço existe aqui dentro de casa.',
        explanation: 'O 192.168.0.11 é o celular, que está em casa. O pacote nem precisa sair para a internet.',
      },
      {
        id: 'jogo',
        what: 'Jogada de um jogo on-line',
        to: '198.51.100.42',
        hint: 'Os endereços da casa começam com 192.168.0. Esse começa diferente.',
        explanation: 'O 198.51.100.42 não é de casa: é o servidor do jogo, lá na internet. O roteador manda para fora.',
      },
    ],
  },
  {
    id: 'dns',
    title: 'Nomes viram números',
    xp: 25,
    concept: 'DNS',
    conceptId: 'redes',
    story:
      'Ninguém decora números. Por isso existe o DNS, uma agenda que troca o nome pelo endereço IP. Primeiro procure o nome na agenda; depois entregue o pacote.',
    success: 'Toda vez que você digita o nome de um site, o aparelho pergunta ao DNS qual é o IP. Só depois a conversa começa.',
    targets: [
      { id: 'notebook', name: 'Notebook', kind: 'laptop', ip: '192.168.0.10' },
      { id: 'impressora', name: 'Impressora', kind: 'printer', ip: '192.168.0.20' },
      { id: 'tv', name: 'TV da sala', kind: 'tv', ip: '192.168.0.30' },
      { id: 'internet', name: 'Internet', kind: 'internet' },
    ],
    routes: [{ prefix: '*', to: 'internet' }],
    dns: [
      { name: 'impressora.casa', ip: '192.168.0.20' },
      { name: 'tv.casa', ip: '192.168.0.30' },
      { name: 'videos.exemplo.com', ip: '203.0.113.7' },
    ],
    packets: [
      {
        id: 'tv',
        what: 'Música para tocar na sala',
        to: 'tv.casa',
        hint: 'Na agenda, tv.casa é 192.168.0.30. Quem tem esse IP?',
        explanation: 'A agenda diz que tv.casa é o 192.168.0.30, que é a TV da sala.',
      },
      {
        id: 'video',
        what: 'Pedido de um vídeo',
        to: 'videos.exemplo.com',
        hint: 'Troque o nome pelo IP da agenda. Algum aparelho da casa tem esse número?',
        explanation: 'videos.exemplo.com é o 203.0.113.7. Ninguém em casa tem esse IP, então o pacote vai para a internet.',
      },
      {
        id: 'imprimir',
        what: 'Convite de aniversário para imprimir',
        to: 'impressora.casa',
        hint: 'Procure impressora.casa na agenda.',
        explanation: 'impressora.casa vira 192.168.0.20, a impressora. Nome para as pessoas, número para a rede.',
      },
    ],
  },
  {
    id: 'rotas',
    title: 'Várias redes',
    xp: 30,
    concept: 'Rotas',
    conceptId: 'redes',
    story:
      'Agora você é o roteador de uma empresa com duas redes: a do escritório e a da loja. As regras dizem para onde vai cada começo de endereço. O que não combina com nenhuma vai para a internet.',
    success: 'Roteadores de verdade fazem isso com tabelas enormes, milhões de vezes por segundo. A ideia é a mesma: olhar o começo do endereço e escolher o caminho.',
    targets: [
      { id: 'escritorio', name: 'Rede do escritório', kind: 'office' },
      { id: 'loja', name: 'Rede da loja', kind: 'office' },
      { id: 'internet', name: 'Internet', kind: 'internet' },
    ],
    routes: [
      { prefix: '10.0.1.', to: 'escritorio' },
      { prefix: '10.0.2.', to: 'loja' },
      { prefix: '*', to: 'internet' },
    ],
    dns: [{ name: 'caixa.loja', ip: '10.0.2.40' }],
    packets: [
      {
        id: 'estoque',
        what: 'Planilha do estoque',
        to: '10.0.2.15',
        hint: 'O endereço começa com 10.0.2. Qual regra combina?',
        explanation: 'O 10.0.2.15 começa com 10.0.2., a regra da loja.',
      },
      {
        id: 'relatorio',
        what: 'Relatório para a chefe',
        to: '10.0.1.7',
        hint: 'Olhe os três primeiros números: 10.0.1.',
        explanation: 'O 10.0.1.7 combina com a regra 10.0.1., a rede do escritório.',
      },
      {
        id: 'caixa',
        what: 'Venda registrada no caixa',
        to: 'caixa.loja',
        hint: 'Primeiro troque o nome pelo IP na agenda; depois veja qual regra combina.',
        explanation: 'caixa.loja é o 10.0.2.40, que começa com 10.0.2.: vai para a rede da loja.',
      },
      {
        id: 'nuvem',
        what: 'Cópia de segurança na nuvem',
        to: '198.51.100.9',
        hint: 'Esse endereço não começa nem com 10.0.1. nem com 10.0.2.',
        explanation: 'Nenhuma regra da empresa combina com 198.51.100.9, então vale a regra de qualquer outro: internet.',
      },
    ],
  },
];
