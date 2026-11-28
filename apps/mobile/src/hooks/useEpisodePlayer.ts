import { useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

import type { PauseState } from '@/components/video/PauseCard';
import {
  BETWEEN_BEATS_MS,
  CHAPTER_MS,
  emptyScore,
  type Episode,
  FLASH_SECONDS,
  pauseFeedback,
  pauseText,
  type Score,
  scoreAnswer,
} from '@/domain/episode';
import type { AgeGroup } from '@/domain/profile';
import { haptic } from '@/lib/haptics';
import { speechClock } from '@/lib/mouth';
import { speak, stopSpeaking } from '@/lib/speech';

export type PlayerStatus = 'idle' | 'playing' | 'paused' | 'done';

const FRESH: PauseState = { chosen: null, timedOut: false, endsAt: null };
/** Depois do retorno de uma pausa, um respiro antes de o vídeo seguir. */
const AFTER_FEEDBACK_MS = 1200;

type Options = { age: AgeGroup; rate: number; onFinish: (score: Score) => void };
type Live = Options & { episode: Episode; index: number; pause: PauseState; status: PlayerStatus; score: Score };

/**
 * Toca o episódio parte por parte: cenas faladas, cartões de capítulo (tempo fixo) e pausas
 * (fala a pergunta e espera a resposta; no desafio relâmpago, com relógio). Cada play, pausa ou
 * pulo ganha um número: uma fala antiga que termina depois não avança o vídeo.
 * Sai da tela ou o app vai para o fundo: pausa.
 */
export function useEpisodePlayer(episode: Episode, options: Options) {
  const [index, setIndex] = useState(0);
  const [status, setStatus] = useState<PlayerStatus>('idle');
  const [pause, setPause] = useState<PauseState>(FRESH);
  const [score, setScore] = useState<Score>(emptyScore);
  /** Conta os acertos: cada um solta um confete. */
  const [burst, setBurst] = useState(0);
  /** Quantas frases já tinham tocado quando a fala atual começou (as legendas contam daí). */
  const [speechBase, setSpeechBase] = useState(0);

  // O estado mais recente, para as falas e os relógios que terminam depois.
  const live = useRef<Live>({ ...options, episode, index, pause, status, score });
  useEffect(() => {
    live.current = { ...live.current, ...options, episode, index, pause, status };
  });

  const [player] = useState(() => {
    let run = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let clock: ReturnType<typeof setTimeout> | undefined;
    /** Pausas já respondidas (voltar e responder de novo não conta em dobro). */
    const answered = new Set<number>();

    const halt = () => {
      run += 1;
      clearTimeout(timer);
      clearTimeout(clock);
      stopSpeaking();
    };

    /** Fala marcando o começo: a legenda acompanha a partir desta frase. */
    const say = (text: string, onEnd: () => void) => {
      stopSpeaking();
      setSpeechBase(speechClock().count);
      void speak(text, 'pt-BR', onEnd, { rate: live.current.rate });
    };

    const show = (i: number, p: PauseState, s: PlayerStatus) => {
      live.current = { ...live.current, index: i, pause: p, status: s };
      setIndex(i);
      setPause(p);
      setStatus(s);
    };

    const go = (i: number, mine: number) => {
      const { episode: ep } = live.current;
      if (mine !== run) return;
      if (i >= ep.beats.length) {
        live.current.status = 'done';
        setStatus('done');
        live.current.onFinish(live.current.score);
        return;
      }
      show(i, FRESH, 'playing');
      const beat = ep.beats[i];
      const next = () => {
        if (mine !== run) return;
        timer = setTimeout(() => go(i + 1, mine), BETWEEN_BEATS_MS);
      };
      if (beat.kind === 'chapter') {
        timer = setTimeout(() => go(i + 1, mine), CHAPTER_MS);
      } else if (beat.kind === 'scene') {
        say(beat.scene.say, next);
      } else {
        const startClock = () => {
          if (mine !== run || beat.mode !== 'flash') return;
          // Desafio relâmpago: o relógio começa quando a pergunta termina de ser lida.
          const endsAt = Date.now() + FLASH_SECONDS * 1000;
          const p = { ...live.current.pause, endsAt };
          live.current.pause = p;
          setPause(p);
          clock = setTimeout(() => resolve(i, null), FLASH_SECONDS * 1000);
        };
        say(pauseText(beat), startClock);
      }
    };

    /** Resposta (ou tempo esgotado, `null`) da pausa `i`: conta, mostra e fala o retorno. */
    const resolve = (i: number, chosen: string | null) => {
      const beat = live.current.episode.beats[i];
      if (beat?.kind !== 'pause') return;
      halt();
      const mine = run;
      const right = chosen === beat.check.correct;
      show(i, { chosen, timedOut: chosen === null, endsAt: null }, 'playing');
      if (!answered.has(i)) {
        answered.add(i);
        const updated = scoreAnswer(live.current.score, right);
        live.current.score = updated;
        setScore(updated);
      }
      if (right) {
        haptic.success();
        setBurst((b) => b + 1);
      } else haptic.error();
      const result = chosen === null ? 'timeout' : right ? 'right' : 'wrong';
      say(pauseFeedback(beat.check, live.current.age, result), () => {
        if (mine !== run) return;
        timer = setTimeout(() => go(i + 1, mine), AFTER_FEEDBACK_MS);
      });
    };

    const playFrom = (i: number) => {
      halt();
      if (i === 0) {
        answered.clear();
        live.current.score = emptyScore;
        setScore(emptyScore);
      }
      go(i, run);
    };

    /** Depois do retorno: segue o vídeo sem esperar. */
    const continueNow = () => {
      halt();
      go(live.current.index + 1, run);
    };

    const pauseVideo = () => {
      halt();
      show(live.current.index, { ...live.current.pause, endsAt: null }, 'paused');
    };

    return {
      halt,
      playFrom,
      continueNow,
      pauseVideo,
      answer: (id: string) => {
        const { index: i, pause: p } = live.current;
        if (p.chosen !== null || p.timedOut) return;
        resolve(i, id);
      },
      resume: () => {
        const { index: i, pause: p, episode: ep } = live.current;
        // Uma pausa já respondida não pergunta de novo.
        if (ep.beats[i]?.kind === 'pause' && (p.chosen !== null || p.timedOut)) return continueNow();
        playFrom(i);
      },
      /** Pula para uma parte: tocando, continua dali; parado, só mostra. */
      jump: (to: number) => {
        const i = Math.max(0, Math.min(live.current.episode.beats.length - 1, to));
        if (live.current.status === 'playing') return playFrom(i);
        halt();
        show(i, FRESH, 'paused');
      },
    };
  });

  // Saiu da tela: para de falar. App foi para o fundo: pausa.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state !== 'active' && live.current.status === 'playing') player.pauseVideo();
    });
    return () => {
      sub.remove();
      player.halt();
    };
  }, [player]);

  return { index, status, pause, score, burst, speechBase, ...player };
}
