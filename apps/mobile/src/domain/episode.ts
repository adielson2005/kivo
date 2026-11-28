/**
 * O episódio: a videoaula montada como um vídeo de 3 a 5 minutos, em capítulos, com pausas
 * interativas no meio e uma dinâmica própria de cada idade.
 *
 * Uma aula vira:
 *   Abertura (saudação da idade + gancho + o que vem no episódio)
 *   1. A ideia            — as cenas da aula curta (menos o resumo)       → pausa rápida
 *   2. Mão na massa       — um exemplo completo, passo a passo
 *   3. Cuidado com o erro — o erro que quase todo mundo comete             → pausa rápida
 *   4. Na vida real       — onde isso aparece (adultos: + dica profissional)
 *   5. Missão final (crianças) · Desafio relâmpago (jovens) · Para fixar (adultos)
 *   6. Resumo             — o resumo da aula + o gancho do próximo episódio
 *
 * Crianças juntam estrelas nas missões; jovens ganham XP e combo, com 10 segundos por pergunta
 * no desafio relâmpago; adultos respondem sem relógio e ficam com a dica de quem trabalha com
 * isso. As curiosidades continuam curtas: só as cenas, com o visual novo.
 *
 * Tudo o que o episódio fala entra na lista de áudios gerados de antemão (episodeTexts, usado
 * por content/speechTexts.ts): nada aqui pode cair na voz do aparelho por falta de áudio.
 */
import { planOf } from '@/content/episodes';
import { themeOfLesson } from '@/content/themes';
import { checksOf, type VideoCheck } from '@/content/videoChecks';
import { type Board, subjectById, type VideoLesson, type VideoScene, videoLessons, videosOf } from '@/content/videoLessons';

import type { AgeGroup } from './profile';
import { spoken } from './spoken';
import { TEACHING } from './teaching';

export type PauseMode = 'mission' | 'quick' | 'flash' | 'think';

export type Beat =
  | { kind: 'chapter'; chapter: number; title: string }
  | { kind: 'scene'; chapter: number; scene: VideoScene }
  | { kind: 'pause'; chapter: number; check: VideoCheck; mode: PauseMode; intro: string };

export type Episode = {
  video: VideoLesson;
  /** Títulos dos capítulos, na ordem (o índice é o `chapter` de cada parte). */
  chapters: string[];
  beats: Beat[];
};

/** O roteiro de cada idade: o que o mascote fala em volta da aula. */
export type AgeScript = {
  greet: string;
  hookLead: string;
  stay: string;
  pauseIntro: string;
  /** A última parte do episódio. */
  finalTitle: string;
  finalIntro: string;
  /** Jovens: as perguntas seguintes do desafio relâmpago. */
  nextIntro: string;
  bye: string;
  /** Nome da pausa, como aparece no quadro. */
  pauseLabel: string;
};

export const AGE_SCRIPT: Record<AgeGroup, AgeScript> = {
  kids: {
    greet: 'Oi, oi! Que bom que você chegou.',
    hookLead: 'Antes de começar, uma pergunta:',
    stay: 'Fica comigo até o fim: tem missões valendo estrelas!',
    pauseIntro: 'Missão rápida! Me ajuda a escolher a resposta certa?',
    finalTitle: 'Missão final',
    finalIntro: 'Missão final! Essa vale a estrela dourada.',
    nextIntro: 'Mais uma missão!',
    bye: 'Até o próximo episódio, inventor!',
    pauseLabel: 'Missão',
  },
  teens: {
    greet: 'Fala aí! Episódio novo no ar.',
    hookLead: 'Se liga nessa:',
    stay: 'Fica até o final: tem desafio relâmpago valendo XP.',
    pauseIntro: 'Pausa rápida! Responde aí.',
    finalTitle: 'Desafio relâmpago',
    finalIntro: 'Desafio relâmpago! Dez segundos por pergunta. Valendo!',
    nextIntro: 'Próxima!',
    bye: 'Partiu próximo episódio?',
    pauseLabel: 'Pausa rápida',
  },
  adults: {
    greet: 'Olá! Vamos direto ao ponto.',
    hookLead: 'Uma pergunta para começar:',
    stay: 'No final, um resumo para guardar e uma dica de quem trabalha com isso.',
    pauseIntro: 'Pausa para pensar.',
    finalTitle: 'Para fixar',
    finalIntro: 'Última pergunta, para fixar.',
    nextIntro: 'Mais uma.',
    bye: 'Até o próximo episódio.',
    pauseLabel: 'Pausa para pensar',
  },
};

/** Jovens: o tempo de cada pergunta do desafio relâmpago. */
export const FLASH_SECONDS = 10;
/** Título do retorno quando o tempo do desafio relâmpago acaba. */
export const TIMEOUT_TITLE = 'Tempo esgotado!';
/** Quanto dura o cartão de capítulo na tela. */
export const CHAPTER_MS = 1900;
/** Respiro entre uma cena e a próxima. */
export const BETWEEN_BEATS_MS = 450;

/** "O que é Python" → "o que é Python" (siglas e nomes como "HTML" ficam como estão). */
const lowerFirst = (s: string) => (/^[A-ZÁÉÍÓÚÂÊÔÃÕ]([a-záéíóúâêôãõç]|\s)/.test(s) ? s[0].toLowerCase() + s.slice(1) : s);

/** "E aí, tudo certo?" no começo da aula curta: a abertura do episódio já cumprimentou. */
const withoutGreeting = (say: string) => say.replace(/^(E aí[^.!?]*|Fala, pessoal)[.!?]\s+/, '');

const ageOf = (age: AgeGroup | null | undefined): AgeGroup => age ?? 'teens';

/** As aulas da matéria na ordem dos temas (curiosidades não entram). */
export function nextEpisode(video: VideoLesson): VideoLesson | undefined {
  if (video.kind !== 'aula') return undefined;
  const list = videosOf(video.subject, 'aula');
  return list[list.findIndex((v) => v.id === video.id) + 1];
}

export const agendaText = (video: VideoLesson, age: AgeGroup) => {
  const plan = planOf(video.id);
  if (!plan) return '';
  return `Neste episódio: ${lowerFirst(plan.idea)}, ${lowerFirst(plan.practice.title)}, o erro mais comum e onde isso aparece na vida real. ${AGE_SCRIPT[age].stay}`;
};

export const openingText = (video: VideoLesson, age: AgeGroup) => {
  const plan = planOf(video.id);
  const s = AGE_SCRIPT[age];
  return plan ? `${s.greet} ${s.hookLead} ${plan.hook}` : s.greet;
};

export const teaserText = (video: VideoLesson, age: AgeGroup) => {
  const next = nextEpisode(video);
  const subject = subjectById(video.subject);
  return next
    ? `No próximo episódio: ${next.title}. ${AGE_SCRIPT[age].bye}`
    : `Você chegou ao fim dos episódios de ${subject?.name ?? 'esta matéria'}. ${AGE_SCRIPT[age].bye}`;
};

/** O que é falado numa pausa: a chamada e a pergunta, com as alternativas na ordem da tela. */
export const pauseText = (beat: Extract<Beat, { kind: 'pause' }>) => `${beat.intro} ${spoken.check.question(beat.check)}`;

/** O retorno falado depois de responder (ou de acabar o tempo). */
export function pauseFeedback(check: VideoCheck, age: AgeGroup, result: 'right' | 'wrong' | 'timeout') {
  const title = result === 'timeout' ? TIMEOUT_TITLE : result === 'right' ? TEACHING[age].right : TEACHING[age].wrong;
  return spoken.feedback(title, check.explanation);
}

type Options = {
  /** Embaralha as alternativas e sorteia a ordem das perguntas (lib/random). */
  turn?: (check: VideoCheck) => VideoCheck;
  order?: <T>(items: T[]) => T[];
};

/**
 * Monta o episódio de uma videoaula para a idade. Aulas sem roteiro de episódio (e as
 * curiosidades) ficam só com as cenas.
 */
export function buildEpisode(video: VideoLesson, ageGroup: AgeGroup | null | undefined, { turn = (c) => c, order = (l) => l }: Options = {}): Episode {
  const age = ageOf(ageGroup);
  const plan = video.kind === 'aula' ? planOf(video.id) : undefined;
  if (!plan) {
    return { video, chapters: [video.title], beats: video.scenes.map((scene) => ({ kind: 'scene', chapter: 0, scene })) };
  }

  const s = AGE_SCRIPT[age];
  const subject = subjectById(video.subject);
  const theme = themeOfLesson(video.id);
  const checks = order(checksOf(video.id)).map(turn);
  const [a, b, c] = [checks[0], checks[1 % checks.length], checks[2 % checks.length]];
  const chapters = ['Abertura', plan.idea, `Mão na massa: ${plan.practice.title}`, 'Cuidado com este erro', 'Na vida real', s.finalTitle, 'Resumo'];
  const beats: Beat[] = [];
  const chapter = (n: number) => beats.push({ kind: 'chapter', chapter: n, title: chapters[n] });
  const scene = (n: number, sc: VideoScene) => beats.push({ kind: 'scene', chapter: n, scene: sc });
  const pause = (n: number, check: VideoCheck | undefined, intro: string, mode: PauseMode) => {
    if (check) beats.push({ kind: 'pause', chapter: n, check, mode, intro });
  };
  const quick: PauseMode = age === 'kids' ? 'mission' : age === 'teens' ? 'quick' : 'think';

  // Abertura: gancho e o que vem no episódio.
  const titleBoard: Board = { kind: 'title', title: video.title, subtitle: [subject?.name, theme?.title].filter(Boolean).join(' · ') };
  scene(0, { say: openingText(video, age), board: titleBoard, pose: 'wave', face: 'joy' });
  scene(0, { say: agendaText(video, age), board: { kind: 'points', title: 'Neste episódio', items: chapters.slice(1, 5) }, pose: 'point' });

  // 1. A ideia: a aula curta, sem o resumo (ele fecha o episódio).
  const idea = video.scenes.slice(0, -1);
  chapter(1);
  idea.forEach((sc, i) => scene(1, i === 0 ? { ...sc, say: withoutGreeting(sc.say) } : sc));
  pause(1, a, s.pauseIntro, quick);

  // 2. Mão na massa.
  chapter(2);
  plan.practice.scenes.forEach((sc) => scene(2, sc));

  // 3. O erro comum.
  chapter(3);
  scene(3, plan.mistake);
  pause(3, b, s.pauseIntro, quick);

  // 4. Na vida real (adultos: e a dica de quem trabalha com isso).
  chapter(4);
  scene(4, plan.real);
  if (age === 'adults') scene(4, plan.tip);

  // 5. A parte de cada idade.
  chapter(5);
  if (age === 'teens') checks.forEach((check, i) => pause(5, check, i === 0 ? s.finalIntro : s.nextIntro, 'flash'));
  else pause(5, c, s.finalIntro, age === 'kids' ? 'mission' : 'think');

  // 6. Resumo e o próximo episódio.
  chapter(6);
  scene(6, video.scenes[video.scenes.length - 1]);
  const next = nextEpisode(video);
  scene(6, {
    say: teaserText(video, age),
    board: next ? { kind: 'title', title: next.title, subtitle: 'Próximo episódio' } : { kind: 'title', title: 'Matéria completa!', subtitle: subject?.name },
    pose: 'celebrate',
    face: 'joy',
  });

  return { video, chapters, beats };
}

// ── Duração ──────────────────────────────────────────────────────────────

/** A voz do app fala perto de 14 caracteres por segundo. */
const speechSeconds = (text: string, rate = 1) => text.length / 14 / rate;
/** Tempo médio para ler e tocar na resposta de uma pausa. */
const ANSWER_SECONDS = 6;

/** Duração estimada do episódio, em segundos. */
export function episodeSeconds(ep: Episode, age: AgeGroup | null | undefined) {
  const rate = TEACHING[ageOf(age)].videoRate;
  return ep.beats.reduce((sum, beat) => {
    if (beat.kind === 'chapter') return sum + CHAPTER_MS / 1000;
    if (beat.kind === 'scene') return sum + speechSeconds(beat.scene.say, rate) + BETWEEN_BEATS_MS / 1000 + 0.15;
    return sum + speechSeconds(pauseText(beat), rate) + ANSWER_SECONDS + speechSeconds(pauseFeedback(beat.check, ageOf(age), 'right'), rate) + 1.2;
  }, 0);
}

/** Duração em minutos, para mostrar na lista ("4 min"). */
export const episodeMinutes = (video: VideoLesson, age: AgeGroup | null | undefined) =>
  Math.max(1, Math.round(episodeSeconds(buildEpisode(video, age), age) / 60));

// ── Pontuação ────────────────────────────────────────────────────────────

export type Score = { right: number; answered: number; streak: number; best: number; xp: number };

export const emptyScore: Score = { right: 0, answered: 0, streak: 0, best: 0, xp: 0 };

/** Acertou de primeira: 10 XP, mais 5 por acerto seguido (o combo). */
export function scoreAnswer(score: Score, right: boolean): Score {
  const streak = right ? score.streak + 1 : 0;
  return {
    right: score.right + (right ? 1 : 0),
    answered: score.answered + 1,
    streak,
    best: Math.max(score.best, streak),
    xp: score.xp + (right ? 10 + 5 * (streak - 1) : 0),
  };
}

/** Jovens: a nota do episódio, de S a C. */
export function rankOf(score: Score): 'S' | 'A' | 'B' | 'C' {
  if (!score.answered) return 'B';
  const ratio = score.right / score.answered;
  return ratio === 1 ? 'S' : ratio >= 0.75 ? 'A' : ratio >= 0.5 ? 'B' : 'C';
}

/** XP de terminar um episódio pela primeira vez (as respostas somam por cima). */
export const FINISH_XP = 20;

// ── Voz ──────────────────────────────────────────────────────────────────

/**
 * Tudo o que os episódios falam, para cada idade e cada ordem de alternativas: a abertura,
 * o "neste episódio", as chamadas das pausas, as perguntas, os retornos (inclusive o de tempo
 * esgotado) e o gancho do próximo episódio. As cenas das aulas já estão em videoTexts.
 */
export function episodeTexts(rotations: (check: VideoCheck) => VideoCheck[]): string[] {
  const out: string[] = [];
  const ages: AgeGroup[] = ['kids', 'teens', 'adults'];
  for (const video of videoLessons) {
    const plan = video.kind === 'aula' ? planOf(video.id) : undefined;
    if (!plan) continue;
    for (const age of ages) {
      const s = AGE_SCRIPT[age];
      out.push(openingText(video, age), agendaText(video, age), teaserText(video, age));
      for (const check of checksOf(video.id)) {
        for (const turned of rotations(check)) {
          for (const intro of [s.pauseIntro, s.finalIntro, s.nextIntro]) out.push(`${intro} ${spoken.check.question(turned)}`);
        }
        if (age === 'teens') out.push(pauseFeedback(check, age, 'timeout'));
      }
    }
    out.push(...[plan.mistake, plan.real, plan.tip, ...plan.practice.scenes].map((sc) => sc.say));
    out.push(withoutGreeting(video.scenes[0].say));
  }
  return out;
}
