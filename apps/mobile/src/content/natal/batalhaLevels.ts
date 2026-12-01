import type { BattleLevel } from '@/domain/games/natal/batalha';

/**
 * Kivo e o Vírus da Nevasca: a história em quatro capítulos.
 *
 * Início: na véspera de Natal, a rede do Polo Norte é invadida e a oficina para.
 * Meio: o Kivo segue o rastro do vírus pelo correio dos elfos e pelo estábulo das renas.
 * Fim: na sala dos servidores, enfrenta o Barão Glitch, que trancou a Lista dos Presentes.
 * Objetivo: recuperar a Lista antes da meia-noite, para o trenó poder decolar.
 */
export const batalhaLevels: BattleLevel[] = [
  {
    id: 'pane-na-oficina',
    title: 'Capítulo 1: Pane na Oficina',
    xp: 30,
    concept: 'Vírus, vermes e firewall',
    conceptId: 'malware',
    story:
      'Véspera de Natal, 18h. As máquinas da oficina do Papai Noel travaram e uma nevasca de vírus tomou conta da rede do Polo Norte. Sem a rede, nenhum brinquedo fica pronto e a Lista dos Presentes não abre. O Papai Noel chama o Kivo: só um robô consegue entrar no sistema e expulsar os invasores.',
    success: 'A oficina voltou a funcionar! Mas o rastro do vírus segue para o correio dos elfos...',
    energy: 3,
    skills: ['raio', 'antivirus', 'firewall'],
    battles: [
      {
        id: 'primeiro-verme',
        place: 'oficina',
        enemies: ['verme'],
        intro: [
          { who: 'noel', text: 'Ho-ho... oh, não! Kivo, a oficina parou! As máquinas de brinquedo só soltam neve!' },
          { who: 'elfo', text: 'Eu sou o Faísca, o elfo da informática. Tem um Verme de Gelo no sistema: ele se copia sozinho pela rede!' },
          { who: 'kivo', text: 'Então eu preciso ser mais rápido que ele. Antivírus carregado!' },
        ],
        outro: [
          { who: 'elfo', text: 'Ele sumiu! A primeira máquina já está fazendo ursinhos de novo.' },
          { who: 'kivo', text: 'Olha o registro: esse verme não estava sozinho...' },
        ],
        hint: 'O Antivírus causa o dobro em vírus: 8 de dano derruba o verme de uma vez.',
        explanation: 'Vermes são vírus que se copiam pela rede. Quanto antes o antivírus age, menos cópias aparecem.',
      },
      {
        id: 'vermes-na-esteira',
        place: 'oficina',
        enemies: ['verme', 'verme', 'verme'],
        intro: [
          { who: 'elfo', text: 'Três vermes na esteira de presentes! E eles já vão se copiar!' },
          { who: 'kivo', text: 'Se eu deixar, viram seis. Preciso escolher bem o alvo e me proteger.' },
        ],
        outro: [
          { who: 'noel', text: 'A esteira voltou a andar! Muito bem, Kivo!' },
          { who: 'elfo', text: 'Mas os servidores estão lentos... tem alguma coisa entupindo a rede.' },
        ],
        hint: 'Derrube primeiro o verme que vai se copiar. Ataques "pela rede" podem ser bloqueados pelo Firewall.',
        explanation: 'Atacar quem está prestes a se multiplicar evita que o problema cresça. Prioridade também é estratégia.',
      },
      {
        id: 'avalanche',
        place: 'oficina',
        enemies: ['avalanche'],
        intro: [
          { who: 'elfo', text: 'É uma Avalanche de Pacotes! Milhares de pedidos ao mesmo tempo para derrubar a rede!' },
          { who: 'kivo', text: 'Um ataque DDoS. Ele vem pela rede... então o Firewall segura!' },
        ],
        outro: [
          { who: 'noel', text: 'A rede respirou! As luzes da oficina acenderam de novo.' },
          { who: 'elfo', text: 'Chegou um alerta do correio dos elfos. Alguém está pedindo senhas lá!' },
        ],
        hint: 'Ligue o Firewall nos turnos em que a avalanche ataca e aproveite os turnos em que ela recarrega para atacar.',
        explanation: 'Um ataque DDoS tenta derrubar um serviço com pedidos demais. O firewall filtra o tráfego que chega pela rede.',
      },
    ],
  },
  {
    id: 'correio-dos-elfos',
    title: 'Capítulo 2: O Correio dos Elfos',
    xp: 30,
    concept: 'Golpes, senhas e 2FA',
    conceptId: 'golpes',
    story:
      'No correio do Polo Norte chegam as cartas de todas as crianças do mundo. Um "elfo carteiro" que ninguém conhece está pedindo a senha de todo mundo para "conferir as cartas". O Kivo desconfia: elfo de verdade nunca pede senha.',
    success: 'O correio está seguro e as cartas, protegidas. Mas um presente estranho apareceu no estábulo das renas...',
    energy: 3,
    skills: ['raio', 'antivirus', 'firewall', 'checar', 'doisfatores'],
    battles: [
      {
        id: 'carteiro-estranho',
        place: 'correio',
        enemies: ['impostor'],
        intro: [
          { who: 'mamae', text: 'Kivo, que bom que você chegou! Esse carteiro pediu a senha do correio para "conferir as cartas".' },
          { who: 'kivo', text: 'Pedir senha é o primeiro sinal de golpe. Vou checar de onde ele veio.' },
          { who: 'glitch', text: 'Hehehe... cada senha roubada deixa o Natal mais frio. Ass.: Barão Glitch.' },
        ],
        outro: [
          { who: 'mamae', text: 'Era um golpista fantasiado! Ainda bem que ninguém deu a senha.' },
          { who: 'kivo', text: 'E quem tem 2FA fica protegido mesmo se a senha vazar. Agora quem é esse tal Barão Glitch?' },
        ],
        hint: 'Disfarçado, o impostor não sofre dano. Use "Checar o link" para desmascarar, e "Senha + 2FA" para ele não roubar sua energia.',
        explanation: 'Golpistas se fantasiam de alguém de confiança. Checar o remetente e usar 2FA (o código extra) protege a conta.',
      },
      {
        id: 'correio-lotado',
        place: 'correio',
        enemies: ['impostor', 'verme'],
        intro: [
          { who: 'elfo', text: 'Outro carteiro falso! E ele trouxe um verme escondido no saco de cartas!' },
          { who: 'kivo', text: 'Dois problemas: um rouba senha, o outro se copia. Qual eu resolvo primeiro?' },
        ],
        outro: [
          { who: 'mamae', text: 'As cartas estão salvas! Obrigada, Kivo.' },
          { who: 'rena', text: 'Kivo! Aqui é a Estrela, do estábulo. Chegou um presente sem remetente... e ele está fazendo tique-taque!' },
        ],
        hint: 'O verme se copia no segundo turno; o impostor pede senha no primeiro. 2FA e um Antivírus no verme resolvem os dois começos.',
        explanation: 'Quando dois ataques chegam juntos, ler a intenção de cada um ajuda a decidir a ordem da defesa.',
      },
    ],
  },
  {
    id: 'presentes-suspeitos',
    title: 'Capítulo 3: Presentes Suspeitos',
    xp: 35,
    concept: 'Cavalo de troia e atualizações',
    conceptId: 'malware',
    story:
      'No estábulo, as renas preparam o trenó para a grande noite. Mas apareceram presentes lindos, sem remetente, perto do trenó. O Kivo sabe que um programa que parece presente pode esconder vírus: é o famoso cavalo de troia.',
    success: 'O estábulo está limpo e o trenó, protegido. Agora o rastro leva direto à sala dos servidores...',
    energy: 3,
    skills: ['raio', 'antivirus', 'firewall', 'checar', 'doisfatores', 'escanear', 'atualizar'],
    battles: [
      {
        id: 'presente-misterioso',
        place: 'estabulo',
        enemies: ['troia'],
        intro: [
          { who: 'rena', text: 'Olha que presente bonito! Será que é para mim? Posso abrir?' },
          { who: 'noel', text: 'Presente sem remetente, Estrela? Hmm...' },
          { who: 'kivo', text: 'Antes de abrir qualquer coisa, eu escaneio. Pode ser um cavalo de troia!' },
        ],
        outro: [
          { who: 'rena', text: 'Era cheio de vírus! Ainda bem que eu não abri.' },
          { who: 'kivo', text: 'Arquivo de quem você não conhece: escaneie antes de abrir.' },
        ],
        hint: 'Escaneie para revelar o presente; revelado, o Antivírus causa 8 de dano. Ele abre no terceiro turno e solta dois vermes.',
        explanation: 'Um cavalo de troia parece algo bom, mas traz vírus escondido. O antivírus encontra o que os olhos não veem.',
      },
      {
        id: 'estabulo-invadido',
        place: 'estabulo',
        enemies: ['troia', 'impostor'],
        intro: [
          { who: 'elfo', text: 'Um presente misterioso E um carteiro falso no estábulo! Eles estão cercando o trenó!' },
          { who: 'rena', text: 'Kivo, o trenó precisa estar pronto até a meia-noite!' },
          { who: 'kivo', text: 'Um de cada vez, mas sem esquecer de nenhum. Vamos lá.' },
        ],
        outro: [
          { who: 'noel', text: 'O trenó está a salvo! Kivo, você é o melhor ajudante que o Polo Norte já teve.' },
          { who: 'elfo', text: 'Peguei o endereço do ataque: tudo vem da sala dos servidores!' },
        ],
        hint: 'O presente abre no terceiro turno; o impostor pede senha no primeiro. Proteja a energia com 2FA e resolva o presente antes que ele abra.',
        explanation:
          'Ataques combinados exploram o que você esquece. Uma rotina de segurança (2FA, escanear, atualizar) cobre vários golpes de uma vez.',
      },
      {
        id: 'portas-dos-servidores',
        place: 'estabulo',
        enemies: ['avalanche', 'verme'],
        intro: [
          { who: 'glitch', text: 'Você chegou longe, robozinho. Mas minha avalanche vai congelar seus circuitos!' },
          { who: 'kivo', text: 'Firewall para a avalanche, antivírus para o verme. Plano feito.' },
        ],
        outro: [
          { who: 'kivo', text: 'O caminho até os servidores está livre. Barão Glitch, aí vou eu!' },
          { who: 'noel', text: 'Vá com tudo, Kivo. O Natal inteiro está torcendo por você!' },
        ],
        hint: 'O verme também ataca pela rede: um Firewall bloqueia a avalanche E o verme no mesmo turno.',
        explanation:
          'Uma defesa bem escolhida protege contra vários ataques ao mesmo tempo: é o caso do firewall contra tudo o que vem pela rede.',
      },
    ],
  },
  {
    id: 'sala-dos-servidores',
    title: 'Capítulo 4: O Barão Glitch',
    xp: 50,
    concept: 'Ransomware e backup',
    conceptId: 'malware',
    story:
      'Faltam 30 minutos para a meia-noite. Na sala dos servidores, a tela mostra: "A LISTA DOS PRESENTES ESTÁ TRANCADA. PAGUE UM MILHÃO DE BISCOITOS." É um ransomware, e quem está por trás dele é o Barão Glitch, um boneco de neve feito de pixels congelados. Objetivo final: vencer o Barão e recuperar a Lista para o trenó decolar.',
    success:
      'A Lista dos Presentes voltou, o trenó decolou à meia-noite em ponto e todas as crianças vão ganhar seus presentes. Feliz Natal, Kivo!',
    energy: 4,
    skills: ['raio', 'antivirus', 'firewall', 'checar', 'doisfatores', 'escanear', 'atualizar', 'backup'],
    battles: [
      {
        id: 'guardas-do-barao',
        place: 'servidores',
        enemies: ['impostor', 'avalanche'],
        intro: [
          { who: 'elfo', text: 'Os guardas do Barão estão na porta: um impostor e uma avalanche!' },
          { who: 'kivo', text: 'Agora tenho energia para 4 ações por turno. Hora de usar tudo o que aprendi.' },
        ],
        outro: [
          { who: 'glitch', text: 'Impressionante... mas a Lista continua trancada. E só eu tenho a chave!' },
          { who: 'mamae', text: 'Não precisa de chave, Kivo! Fizemos backup da Lista ontem à noite!' },
        ],
        hint: 'Com 4 de energia dá para fazer defesa e ataque no mesmo turno: 2FA ou Firewall, e o resto em dano.',
        explanation: 'Planejar o turno inteiro (defesa primeiro, ataque com o que sobra) é como montar uma rotina de segurança.',
      },
      {
        id: 'barao-glitch',
        place: 'servidores',
        enemies: ['glitch'],
        intro: [
          {
            who: 'glitch',
            text: 'Eu sou o Barão Glitch! Sem a Lista, nenhum presente sai deste Polo! Vou trancar até as suas habilidades!',
          },
          { who: 'kivo', text: 'Ransomware tranca os dados e pede resgate. Mas quem tem backup não paga nada.' },
          { who: 'noel', text: 'Faltam poucos minutos para a meia-noite. Conto com você, Kivo!' },
        ],
        outro: [
          { who: 'glitch', text: 'Nããão! Meus pixels... estão derretendo... Feliz... Na... tal...' },
          { who: 'elfo', text: 'A Lista voltou inteirinha! Todos os nomes, todos os presentes!' },
          { who: 'rena', text: 'O trenó está carregado e as renas, prontas. Vamos voar!' },
          { who: 'noel', text: 'Ho-ho-ho! Meia-noite em ponto. Kivo, você salvou o Natal!' },
          { who: 'kivo', text: 'Objetivo cumprido: a Lista foi recuperada e o trenó decolou. Feliz Natal!' },
        ],
        hint: 'Quando o Barão trancar suas habilidades, use o Backup. Na segunda fase ele ganha uma armadura de gelo e abre brechas: a Atualização fecha.',
        explanation:
          'Contra ransomware, a melhor defesa é ter backup: os dados voltam sem pagar resgate. Atualizações fecham as brechas que os vírus usam para entrar.',
      },
    ],
  },
];
