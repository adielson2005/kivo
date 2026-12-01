/**
 * O que cada botão "Ouvir" lê, num lugar só.
 *
 * As telas montam o texto daqui, e `content/speechTexts.ts` usa as mesmas funções para
 * listar tudo o que o app pode ler: com essa lista, os áudios da voz do app são gerados antes
 * (ver docs/deploy.md, "Voz do app no plano gratuito"). Mudou um texto aqui, a lista
 * acompanha sozinha.
 */
import type { AlgorithmLevel } from '@/domain/games/algorithm';
import type { BugLevel } from '@/domain/games/bugHunt';
import { exprText, type GatePuzzle } from '@/domain/games/gates';
import type { LightningQuestion } from '@/domain/games/lightning';

type Option = { text: string };

/** "Opção 1: …. Opção 2: …" — as alternativas na ordem da tela. */
const numbered = (options: readonly Option[]) => options.map((o, i) => `Opção ${i + 1}: ${o.text}`).join('. ');

/** "1 troca", "3 trocas". */
const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** Título com o XP ganho, como aparece na tela. */
export const withXp = (title: string, gained: number) => (gained > 0 ? `${title} +${gained} XP` : title);

/** O XP ganho aparece na tela, mas não é lido: muda a cada partida. */
export const withoutXp = (title: string) => title.replace(/\s*\+\d+\s*XP\s*$/, '');

export const spoken = {
  /** Painel de retorno (acertou, errou, dica). */
  feedback: (title: string, body: string) => {
    const t = withoutXp(title);
    return `${t}${/[.!?…:]$/.test(t) ? '' : '.'} ${body}`;
  },

  /** Abertura das fases (Complete o Código, Memória, Relâmpago). */
  gameIntro: (title: string, story: string, tip: string) => `${title}. ${story} ${tip}`,

  /** Título do retorno depois de errar duas vezes. */
  hint: 'Dica',

  term: {
    simple: (t: { name: string; simple: string; example: string }) => `${t.name}. ${t.simple} Exemplo: ${t.example}`,
    technical: (t: { name: string; technical: string }) => `${t.name}. ${t.technical}`,
  },

  lesson: {
    right: 'Isso mesmo!',
    wrong: 'Ainda não — e tudo bem',
    /** Corpo do retorno: o comentário da opção escolhida (se houver) e, nas provas, a explicação. */
    body: (explanation: string, optionFeedback: string | undefined, assessment: boolean) =>
      optionFeedback ? `${optionFeedback} ${assessment ? explanation : ''}`.trim() : explanation,
  },

  algorithm: {
    right: 'Algoritmo correto!',
    almost: 'Quase! Revise os passos marcados',
    /** Sem um problema apontado (não acontece com fases bem montadas). */
    fallback: 'Revise a ordem dos passos.',
    howTo: (level: Pick<AlgorithmLevel, 'blocks'>) =>
      `Toque nos blocos na ordem em que devem acontecer. Toque num passo já colocado para devolvê-lo.${
        level.blocks.some((b) => b.distractor) ? ' Atenção: um dos blocos não pertence ao algoritmo.' : ''
      }`,
    intro: (level: AlgorithmLevel) => `${level.title}. ${level.story} ${spoken.algorithm.howTo(level)}`,
  },

  bugHunt: {
    tip: 'Leia o código, toque na linha com problema e depois escolha a melhor correção. Se errar, eu dou dicas — uma de cada vez.',
    wrongLine: 'Não é essa linha',
    wrongFix: 'Essa correção não resolve',
    right: 'Bug corrigido!',
    rightBody: (why: string | undefined, explanation: string) => `${why ?? ''} ${explanation}`,
    level: (level: Pick<BugLevel, 'title' | 'goal'>, intro: boolean) =>
      `${level.title}. O código deveria: ${level.goal}${intro ? ` ${spoken.bugHunt.tip}` : ''}`,
  },

  completeCode: {
    tip: 'Toque numa lacuna e depois na peça que completa o código. Errou? Toque na peça colocada para tirar. Sem pressa: não tem tempo.',
    right: 'Funcionou!',
    almost: 'Quase! Veja as lacunas em vermelho',
    almostBody: 'As lacunas verdes estão certas e vão ficar. Troque só as vermelhas.',
  },

  database: {
    tip: 'Leia a pergunta e a consulta. Toque nas linhas da tabela que ela devolve e depois em Conferir. Às vezes a resposta é nenhuma linha.',
    right: 'Consulta certa!',
    wrong: 'Ainda não é esse o resultado',
    query: (q: { ask: string; sql: string }) => `${q.ask} Em SQL: ${q.sql}`,
    wrongBody: (missing: number, extra: number) =>
      [missing > 0 ? `Falta${missing > 1 ? 'm' : ''} ${missing} linha${missing > 1 ? 's' : ''}.` : '', extra > 0 ? `Sobra${extra > 1 ? 'm' : ''} ${extra} linha${extra > 1 ? 's' : ''} que não passa${extra > 1 ? 'm' : ''} no filtro.` : '']
        .filter(Boolean)
        .join(' '),
    done: 'Fase concluída!',
  },

  binary: {
    tip: 'Cada lâmpada vale o dobro da que está à direita. Toque nas lâmpadas para acender ou apagar e depois em Conferir. Comece pela maior que cabe no número.',
    right: 'Número certo!',
    wrong: 'Ainda não é esse número',
    target: (value: number) => `Forme o número ${value}.`,
    wrongBody: (formed: string, value: number) => `As lâmpadas acesas formam ${formed}. O número pedido é ${value}.`,
    done: 'Fase concluída!',
  },

  trace: {
    tip: 'Leia o código de cima para baixo e anote o valor de cada variável. Depois escolha o que aparece na tela. Sem tempo: pode ler quantas vezes quiser.',
    right: 'Você seguiu certinho!',
    wrong: 'Não é esse o resultado',
    wrongBody: 'Leia de novo, uma linha de cada vez, anotando o valor das variáveis.',
    question: (q: { ask: string; options: readonly Option[] }) => `${q.ask} ${numbered(q.options)}`,
    path: (steps: readonly string[]) => (steps.length > 0 ? `Passo a passo: ${steps.join('; ')}.` : ''),
  },

  gates: {
    tip: 'Ligue e desligue os interruptores e toque em Conferir. E: as duas entradas ligadas. OU: pelo menos uma. NÃO: inverte. XOR: só uma das duas.',
    right: 'Circuito certo!',
    wrong: 'A lâmpada não ficou como pedido',
    goal: (p: Pick<GatePuzzle, 'expr' | 'want'>) => `${p.want ? 'Acenda' : 'Deixe apagada'} a lâmpada. Saída: ${exprText(p.expr)}.`,
    wrongBody: (values: string, out: boolean) => `Com ${values}, a saída dá ${out ? 1 : 0}. Teste outra combinação.`,
    solved: (values: string, explanation: string) => `${values}. ${explanation}`,
  },

  guess: {
    tip: 'Pensei num número. Digite um chute e eu digo se é maior ou menor. Chutar sempre no meio do que sobra acha o número mais rápido.',
    right: 'Achou!',
    ask: (r: { min: number; max: number }) => `Adivinhe o número de ${r.min} a ${r.max}.`,
    higher: (n: number) => `É maior que ${n}.`,
    lower: (n: number) => `É menor que ${n}.`,
    range: (lo: number, hi: number) => `Agora está entre ${lo} e ${hi}.`,
    out: (lo: number, hi: number) => `Esse já está fora: o número está entre ${lo} e ${hi}.`,
    solved: (r: { secret: number; maxTries: number; explanation: string }, tries: number) =>
      `O número era ${r.secret}. Você chutou ${count(tries, 'vez', 'vezes')} (dá para achar em até ${r.maxTries}). ${r.explanation}`,
  },

  sort: {
    tip: 'Toque no botão entre dois números para trocar os dois de lugar. Deixe a fila do menor para o maior com o mínimo de trocas.',
    right: 'Fila em ordem!',
    solved: (swaps: number, best: number, explanation: string) =>
      `${swaps === best ? `Em ${count(swaps, 'troca', 'trocas')}, o mínimo possível.` : `Em ${count(swaps, 'troca', 'trocas')}; dava em ${best}.`} ${explanation}`,
  },

  cipher: {
    tip: 'Cada letra da mensagem andou algumas casas no alfabeto. Gire a chave com menos e mais até a mensagem fazer sentido e toque em Conferir.',
    right: 'Mensagem decifrada!',
    wrong: 'Ainda não é a chave',
    wrongBody: 'O texto decifrado ainda não forma palavras. Tente outra chave.',
    solved: (shift: number, example: string, explanation: string) => `A chave era ${shift} (${example}). ${explanation}`,
  },

  rgb: {
    tip: 'Toda cor da tela é uma mistura de vermelho, verde e azul. Ajuste os três canais até a sua cor ficar igual à pedida e toque em Conferir.',
    right: 'Cor certa!',
    wrong: 'Ainda não é essa cor',
    target: (t: { name: string; hexOnly?: boolean }, code: string) =>
      t.hexOnly ? `Forme a cor do código ${code.split('').join(' ')}.` : `Forme a cor ${t.name}.`,
    wrongBody: (channels: string) => `Confira ${channels.includes(' e ') ? 'os canais' : 'o canal'} ${channels}.`,
    solved: (name: string, code: string, explanation: string) => `${name}: ${code}. ${explanation}`,
  },

  pattern: {
    tip: 'Olhe a sequência e descubra a regra que leva de um item ao seguinte. Depois escolha o que vem depois.',
    right: 'Achou a regra!',
    wrong: 'Não segue a regra',
    wrongBody: 'Compare cada item com o anterior: o que muda de um para o outro?',
    question: (q: { sequence: readonly string[]; options: readonly Option[] }) => `${q.sequence.join(', ')}. O que vem depois? ${numbered(q.options)}`,
  },

  robot: {
    tip: 'Monte o programa com os blocos Andar, Virar à esquerda e Virar à direita. Depois toque em Executar e veja o robô seguir cada comando, na ordem.',
    right: 'O robô chegou!',
    crash: 'O robô bateu',
    crashBody: 'Ele parou na frente de uma parede ou da borda. Veja para onde ele estava virado e ajuste o programa.',
    short: 'Não chegou à bandeira',
    shortBody: 'O programa acabou antes. Veja onde o robô parou e continue o caminho dali.',
    solved: (commands: number, explanation: string) => `Programa com ${count(commands, 'comando', 'comandos')}. ${explanation}`,
  },

  hanoi: {
    tip: 'Leve todos os discos para a última haste. Toque numa haste para pegar o disco de cima e em outra para soltar. Um disco nunca fica sobre um menor.',
    right: 'Torre completa!',
    illegal: 'Um disco maior não pode ficar sobre um menor.',
    solved: (moves: number, best: number) =>
      moves === best ? `Em ${moves} movimentos, o mínimo possível.` : `Em ${moves} movimentos; o mínimo é ${best}.`,
  },

  graph: {
    tip: 'Toque nos pontos, um vizinho de cada vez, para montar o caminho da largada até a chegada. O número em cada ligação é o custo. Ache o caminho mais barato.',
    right: 'Caminho mais barato!',
    wrong: 'Existe um caminho mais barato',
    wrongBody: (cost: number) => `Seu caminho custa ${cost}. Tente outra rota.`,
    solved: (labels: readonly string[], cost: number, explanation: string) => `${labels.join(' → ')}: custo ${cost}. ${explanation}`,
  },

  detective: {
    tip: 'Leia o registro do sistema, linha por linha, e toque na linha que responde à pergunta.',
    right: 'Pista encontrada!',
    wrong: 'Essa linha não responde',
    wrongBody: 'Leia a pergunta de novo e procure o que ela pede: um horário, um usuário, um erro.',
    question: (q: { ask: string; log: readonly string[] }) => `${q.ask} ${q.log.map((l, i) => `Linha ${i + 1}: ${l}`).join('. ')}.`,
  },

  network: {
    tip: 'Você é o roteador. Leia para onde vai o pacote e toque no destino certo. Se vier um nome, procure o número dele na agenda de nomes.',
    right: 'Pacote entregue!',
    wrong: 'Endereço errado',
    wrongBody: 'Esse destino não tem o endereço do pacote. Compare os números de novo, com calma.',
    question: (p: { what: string; to: string }) => `Pacote: ${p.what}. Para: ${p.to}. Para onde o roteador manda?`,
  },

  uiBuilder: {
    tip: 'Toque nas peças da caixa para montar a tela, de cima para baixo. Tocou na peça errada? Toque nela na tela para tirar. Depois confira.',
    right: 'Tela montada!',
    wrong: 'A tela ficou diferente',
    wrongBody: (position: number) => `Até a peça ${position} está tudo certo. Dali para baixo, a tela não bate com o pedido.`,
    wrongStart: 'Já a primeira peça não bate com o pedido. Comece de novo pelo topo.',
  },

  aiReview: {
    tip: 'Leia o pedido e a resposta da IA com olho de revisor. Depois escolha a opção certa. A IA ajuda, mas quem confere é você.',
    right: 'Olho de revisor!',
    wrong: 'Não é isso',
    wrongBody: 'Leia de novo o pedido e a resposta, devagar, e compare os dois.',
    question: (k: { prompt: string; reply: string; code?: readonly string[]; ask: string; options: readonly Option[] }) =>
      `Pedido: ${k.prompt} Resposta da IA: ${k.reply}${k.code?.length ? ' E veio um trecho de código.' : ''} ${k.ask} ${numbered(k.options)}`,
  },

  memory: {
    tip: 'Toque numa palavra e depois no significado dela. Nada fica escondido e não tem tempo. Se errar, eu te dou uma dica.',
    right: 'Todas ligadas!',
  },

  lightning: {
    tip: 'Toque na resposta e veja a explicação na hora. O relógio é opcional: deixe desligado para jogar no seu ritmo.',
    right: 'Isso!',
    timeUp: 'O tempo acabou — sem problema',
    wrong: 'Não foi dessa vez',
    question: (q: Pick<LightningQuestion, 'prompt' | 'options'>) => `${q.prompt} ${numbered(q.options)}`,
    /** Corpo do retorno quando a resposta não foi a certa (errou ou o tempo acabou). */
    answerWas: (q: Pick<LightningQuestion, 'options' | 'correct' | 'explanation'>) =>
      `A resposta é **${q.options.find((o) => o.id === q.correct)?.text}**. ${q.explanation}`,
  },

  diagnosis: (q: { question: string; options: readonly Option[] }) => `${q.question} ${numbered(q.options)}.`,

  legal: {
    intro: (page: { title: string; intro: string }) => `${page.title}. ${page.intro}`,
    section: (section: { title: string; paragraphs: string[] }) => `${section.title}. ${section.paragraphs.join(' ')}`,
  },

  /** Exemplo de voz em Perfil → Leitura. */
  // ── Jogos 22 a 30 ──────────────────────────────────────────────────────
  password: {
    tip: 'Toque na senha que daria mais trabalho para um programa adivinhar.',
    right: 'Senha forte!',
    wrong: 'Essa ainda é fácil de adivinhar',
    wrongBody: 'Olhe o tamanho e se ela é comum. Tente de novo.',
    question: (r: { ask: string; options: readonly Option[] }) => `${r.ask} ${numbered(r.options)}`,
  },
  phishing: {
    tip: 'Leia a mensagem inteira e toque em É golpe ou em É seguro.',
    right: 'Boa leitura!',
    wrong: 'Não foi dessa vez',
    wrongBody: 'Releia com calma: quem mandou, o que pede e se tem pressa.',
    question: (m: { from: string; subject?: string; body: string; link?: string }) =>
      `Mensagem de ${m.from}.${m.subject ? ` Assunto: ${m.subject}.` : ''} ${m.body}${m.link ? ' A mensagem tem um link.' : ''} É golpe ou é seguro?`,
  },
  stack: {
    tip: 'Siga as operações de cima para baixo e toque nos itens na ordem em que saem.',
    right: 'Ordem certa!',
    wrong: 'Essa ordem não bate',
    wrongBody: 'Refaça as operações uma por uma, olhando o desenho.',
    question: (mode: 'pilha' | 'fila', ops: readonly string[]) =>
      `${mode === 'pilha' ? 'Pilha' : 'Fila'}. ${ops.join(', ')}. Em que ordem os itens saem?`,
  },
  flow: {
    tip: 'Responda Sim ou Não em cada pergunta, pensando no dado da vez.',
    right: 'Chegou ao fim certo!',
    wrong: 'Por aqui não',
    wrongBody: 'Releia a pergunta pensando no dado da vez.',
    input: (input: string) => `O dado é: ${input}.`,
  },
  pixels: {
    tip: 'Toque nos quadradinhos para pintar: 1 pinta, 0 deixa vazio. Depois, confira.',
    right: 'Desenho certinho!',
    wrong: 'Alguns quadradinhos não batem',
    wrongBody: 'Os marcados estão diferentes do código. Confira linha por linha.',
    question: (name: string, rows: readonly string[]) =>
      `Desenhe: ${name}. ${rows.map((r, i) => `Linha ${i + 1}: ${r.split('').map((d) => (d === '1' ? 'um' : 'zero')).join(' ')}`).join('. ')}.`,
  },
  terminal: {
    tip: 'Toque nos comandos: ls mostra o que tem, cd entra na pasta, cd ponto ponto volta, e cat abre o arquivo.',
    right: 'Arquivo encontrado!',
    wrong: 'Esse não é o arquivo',
    wrongBody: 'Confira o nome do arquivo pedido e continue procurando.',
  },
  types: {
    tip: 'Olhe o valor com atenção, principalmente as aspas, e toque no tipo dele.',
    right: 'Tipos certos!',
    wrong: 'Não é esse tipo',
    wrongBody: 'Aspas fazem texto, ponto faz número com vírgula e colchetes fazem lista.',
    question: (text: string) => `Qual é o tipo de: ${text}?`,
  },
  bst: {
    tip: 'Compare com o nó marcado: menor vai para a esquerda, maior para a direita.',
    right: 'No lugar certo!',
    wrong: 'Para o outro lado',
    wrongBody: 'Menor vai para a esquerda, maior para a direita.',
    ask: (value: number, node: number) => `Inserir ${value}. Compare com ${node}.`,
  },
  states: {
    tip: 'Toque nos eventos para mudar o estado, até chegar ao estado pedido.',
    right: 'Estado certo!',
    nothing: 'Nada acontece: esse evento não vale neste estado.',
    question: (ask: string, now: string) => `${ask} Agora está: ${now}.`,
  },

  natal: {
    treno: {
      tip: 'Monte o programa com os blocos. Toque no número de um bloco para repetir o comando, e use Repetir tudo para rodar o programa de novo.',
      right: 'Todas as chaminés com presente!',
      crash: 'O trenó bateu num pinheiro',
      out: 'O trenó saiu do mapa',
      miss: 'O presente caiu na neve',
      short: 'Faltaram chaminés',
      crashBody: 'Confira o caminho: um pinheiro estava no meio.',
      outBody: 'O trenó andou casas demais para um lado.',
      missBody: 'Entregar só funciona em cima de uma chaminé que ainda não recebeu presente.',
      shortBody: 'O programa terminou antes de passar por todas as chaminés.',
      solved: (blocks: number, explanation: string) => `${explanation} Você usou ${count(blocks, 'bloco', 'blocos')}.`,
    },
    fabrica: {
      tip: 'Toque nas peças para montar a máquina. Depois, ligue e veja se cada entrada vira a saída certa.',
      right: 'A máquina funciona!',
      wrong: 'Alguma saída não bateu',
      wrongBody: 'Confira, exemplo por exemplo, onde o número saiu diferente.',
      question: (ask: string, examples: readonly { input: number; output: number }[]) =>
        `${ask} ${examples.map((e) => `Entra ${e.input}, sai ${e.output}`).join('. ')}.`,
    },
    pisca: {
      tip: 'Olhe quando cada lâmpada acende no desenho e escolha a regra dela. O relógio começa no passo zero.',
      right: 'Pisca-pisca programado!',
      wrong: 'Alguma lâmpada piscou diferente',
      wrongBody: 'Compare a linha da lâmpada marcada com o desenho.',
    },
    lista: {
      tip: 'Escolha a coluna, a comparação e o valor. Com duas condições, decida entre AND e OR. Depois, rode a consulta.',
      right: 'Consulta certinha!',
      wrong: 'O resultado não bateu',
      wrongBody: 'Veja quais linhas sobraram ou faltaram e ajuste o filtro.',
    },
    rota: {
      tip: 'Toque nas casas na ordem da viagem e volte ao Polo Norte. Só dá para seguir pelas estradas desenhadas.',
      right: 'A rota mais curta!',
      longer: 'Dá para economizar',
      longerBody: (km: number, best: number) => `Sua volta teve ${km} km. Existe uma de ${best} km.`,
      stuck: 'O trenó ficou preso',
      stuckBody: 'Daqui não há estrada para uma casa que falta. Desfaça e tente outro caminho.',
    },
    meias: {
      tip: 'Leia o programa de cima para baixo e use o mais e o menos para pôr em cada meia os doces que ela tem no fim.',
      right: 'Meias certinhas!',
      wrong: 'Alguma meia não bate',
      wrongBody: 'Refaça linha por linha, anotando o valor de cada meia.',
    },
    esteira: {
      tip: 'Leia as regras de cima para baixo. O presente vai para a primeira regra que vale para ele.',
      right: 'Todos os presentes no lugar!',
      wrong: 'Saída errada',
      wrongBody: (rule: string, to: string) => `Esse presente cumpre a regra "${rule}" e vai para ${to}.`,
      sorted: 'Certo! Foi para',
    },
    prateleira: {
      tip: 'Siga o programa linha por linha. Toque nos brinquedos da caixa na ordem da lista final; toque na prateleira para tirar.',
      right: 'Prateleira arrumada!',
      wrong: 'A prateleira não bate com a lista',
      wrongBody: 'Lembre: as posições começam no zero, e insert empurra os outros.',
    },
    biscoitos: {
      tip: 'Teste cada suspeito: se fosse ele, quais frases seriam mentira? O culpado é quem deixa a conta certa.',
      right: 'Mistério resolvido!',
      wrong: 'A conta de mentiras não fecha',
      wrongBody: (name: string, lies: number) => `Se fosse ${name}, ${count(lies, 'frase seria mentira', 'frases seriam mentira')}.`,
    },
    golpe: {
      tip: 'Primeiro toque no pedaço do endereço que diz quem é o dono do link. Depois decida: loja de verdade ou golpe?',
      ownerRight: 'Esse é o dono do link.',
      ownerWrong: 'Não é esse pedaço',
      ownerWrongBody: 'O dono é o nome logo antes do final (.com.br, .com, .shop…). O que vem antes dele é enfeite.',
      right: 'Bem visto!',
      wrong: 'Cuidado',
      question: (from: string, message: string, url: string) => `Mensagem de ${from}: ${message} Link: ${url}`,
    },
    sueter: {
      tip: 'Escolha a cor da lã e toque nos pontos. Cada código diz quantos pontos de cada cor, em ordem.',
      right: 'Suéter tricotado!',
      wrong: 'Alguns pontos estão diferentes',
      wrongBody: 'Os pontos marcados não batem com o código. Confira linha por linha.',
    },
    saco: {
      tip: 'Toque nos presentes para pôr ou tirar do saco. Sem passar do peso, junte a maior alegria possível.',
      right: 'Saco perfeito!',
      wrong: 'Dá para mais alegria',
      wrongBody: (joy: number, best: number) => `Seu saco tem ${joy} de alegria. Dá para chegar a ${best}.`,
    },
    batalha: {
      tip: 'Cada inimigo mostra o que vai fazer no próximo turno. Gaste a energia na defesa certa e no ataque, depois encerre o turno.',
      start: 'Sua vez! Leia as intenções dos inimigos e escolha as habilidades.',
      right: 'Vitória!',
      wrong: 'O Kivo ficou sem bateria',
      wrongBody: 'Releia as intenções: qual defesa teria segurado aquele ataque? Tente de novo.',
      summary: {
        title: 'Natal salvo!',
        body: 'A Lista dos Presentes voltou e o trenó decolou. Antivírus, firewall, 2FA, escanear, atualizar e backup: são as mesmas defesas que protegem o seu computador e o seu celular.',
      },
    },
    defesa: {
      tip: 'Toque numa vaga para construir uma torre-elfo e escreva a regra dela: em quem mirar e, com SE/SENÃO, qual munição usar. Depois solte a onda.',
      plan: 'Construa as torres e programe cada uma. Quando estiver pronto, solte a onda.',
      right: 'Vila protegida!',
      wrong: 'A árvore apagou',
      wrongBody: 'Alguns robôs chegaram ao trenó. Reveja as regras: qual condição deixou eles passarem?',
      noEffect: 'Uma bola de neve bateu num blindado e não fez nada! Uma regra SE blindado ENTÃO chocolate resolve.',
      defeat: (name: string, reward: number) => `${name} derretido! +${reward} biscoitos.`,
      escape: (name: string) => `${name} chegou ao trenó e apagou uma luz da árvore!`,
      boss: 'O Colosso de Gelo entrou na trilha! Ele é blindado E é o chefe.',
      split: 'O Colosso rachou e soltou dois pinguins!',
      pulse: 'Pulso de Natal! Todos os robôs levaram dano e congelaram.',
      waveStart: (wave: number, total: number) => `Onda ${wave} de ${total}: lá vêm eles!`,
      waveCleared: (next: number, total: number, bonus: number) =>
        `Onda vencida! +${bonus} biscoitos. Ajuste as torres para a onda ${next + 1} de ${total}.`,
      buildAbout: 'Uma torre-elfo atira em quem passa nas casas em volta dela, seguindo o programa que você escrever.',
      summary: {
        title: 'O trenó decolou!',
        body: 'Cada torre rodou um programa pequeno: um critério (em quem mirar) e uma condição (SE/SENÃO). Juntas, as regras viraram um algoritmo que salvou o Natal.',
      },
    },
  },

  sample: 'Um algoritmo é uma lista de passos, em ordem, para resolver um problema.',

  /** "Entendeu?" do fim das videoaulas e prática das matérias (components/learning/CheckQuiz). */
  check: {
    question: (q: { question: string; options: readonly Option[] }) => `${q.question} ${numbered(q.options)}`,
  },
};
