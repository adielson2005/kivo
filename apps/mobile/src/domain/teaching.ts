/**
 * Jeito de ensinar de cada idade (a escolhida no começo: crianças, adolescentes ou adultos).
 *
 * O conteúdo é o mesmo; muda como ele chega:
 * - Crianças: a comparação do dia a dia aparece sozinha, a parte técnica fica guardada, a dica
 *   vem já no primeiro erro, a voz das videoaulas fala mais devagar e as práticas são curtas.
 * - Adolescentes: o padrão do app — desafios, dica a partir do segundo erro.
 * - Adultos: direto ao ponto — a explicação técnica já vem aberta, a voz um pouco mais rápida e
 *   práticas mais longas.
 *
 * Os títulos dos retornos entram na lista de áudios da voz do app (content/speechTexts.ts).
 */
import type { AgeGroup } from './profile';

export type TeachingStyle = {
  id: AgeGroup;
  /** Como aparece no perfil. */
  name: string;
  summary: string;
  /** Nas aulas, a comparação do dia a dia ("Explicar de outro jeito") já aparece aberta. */
  analogyFirst: boolean;
  /** Nas aulas, a explicação técnica já aparece aberta. */
  technicalOpen: boolean;
  /** Nos jogos, a dica aparece a partir deste erro no mesmo desafio. */
  hintAfter: number;
  /** Perguntas na prática de uma matéria. */
  practiceSize: number;
  /** Perguntas do "Entendeu?" no fim de uma videoaula. */
  checkSize: number;
  /** Velocidade da voz nas videoaulas (multiplica a escolhida em Leitura). */
  videoRate: number;
  /** Títulos do retorno nas aulas. */
  right: string;
  wrong: string;
  /** O que o mascote diz ao abrir uma videoaula curta (curiosidade). */
  videoHello: string;
  /** O que aparece ao abrir um episódio (as aulas em capítulos: domain/episode.ts). */
  episodeHello: string;
};

export const TEACHING: Record<AgeGroup, TeachingStyle> = {
  kids: {
    id: 'kids',
    name: 'Jeito criança',
    summary: 'Explicações com comparações do dia a dia, dica logo no primeiro erro, voz mais calma e práticas curtas.',
    analogyFirst: true,
    technicalOpen: false,
    hintAfter: 1,
    practiceSize: 4,
    checkSize: 2,
    videoRate: 0.9,
    right: 'Isso aí, você acertou!',
    wrong: 'Quase! Vamos ver juntos',
    videoHello: 'Aperte assistir e preste atenção no quadro: no fim, tem duas perguntinhas.',
    episodeHello: 'No meio do vídeo tem missões: acerte e ganhe estrelas!',
  },
  teens: {
    id: 'teens',
    name: 'Jeito jovem',
    summary: 'Desafios, projetos e dica a partir do segundo erro. A parte técnica fica a um toque.',
    analogyFirst: false,
    technicalOpen: false,
    hintAfter: 2,
    practiceSize: 5,
    checkSize: 3,
    videoRate: 1,
    right: 'Isso mesmo!',
    wrong: 'Ainda não — e tudo bem',
    videoHello: 'Assista com calma: no fim, três perguntas mostram se ficou claro.',
    episodeHello: 'Tem pausa rápida no meio e desafio relâmpago no fim, valendo XP. Bora?',
  },
  adults: {
    id: 'adults',
    name: 'Jeito adulto',
    summary: 'Direto ao ponto: explicação técnica aberta, voz um pouco mais rápida e práticas mais longas.',
    analogyFirst: false,
    technicalOpen: true,
    hintAfter: 2,
    practiceSize: 8,
    checkSize: 3,
    videoRate: 1.05,
    right: 'Correto.',
    wrong: 'Não é essa — veja por quê',
    videoHello: 'No fim da aula, três perguntas conferem o que você entendeu.',
    episodeHello: 'Episódio em capítulos, com pausas para pensar e uma dica de quem trabalha com isso.',
  },
};

/** O jeito de ensinar da idade escolhida (sem idade ainda: o de adolescentes). */
export const teachingFor = (age: AgeGroup | null | undefined): TeachingStyle => TEACHING[age ?? 'teens'];
