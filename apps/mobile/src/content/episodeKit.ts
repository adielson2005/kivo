import type { CodeLang } from '@/domain/highlight';

import type { Board, VideoScene } from './videoLessons';

/** O que um episódio tem além da aula curta (ver content/episodes.ts). */
export type EpisodePlan = {
  hook: string;
  /** Título do capítulo com a explicação (as cenas da aula curta). */
  idea: string;
  practice: { title: string; scenes: VideoScene[] };
  mistake: VideoScene;
  real: VideoScene;
  tip: VideoScene;
};

/** Atalho para o quadro de código. */
export const code = (lang: CodeLang, lines: string[], caption?: string, focus?: number[]): Board => ({
  kind: 'code',
  lang,
  lines,
  ...(caption ? { caption } : {}),
  ...(focus ? { focus } : {}),
});
