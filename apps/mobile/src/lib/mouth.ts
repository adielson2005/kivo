/**
 * A boca do mascote acompanhando a voz (videoaulas).
 *
 * - Voz do servidor: cada frase tem as marcas da boca calculadas do próprio áudio pela API
 *   (`GET /api/v1/speech/mouth`, lipsync.py). A boca segue o instante do áudio que está
 *   tocando, então fica junto com a voz mesmo se o áudio travar ou mudar de velocidade.
 * - Sem as marcas (voz do aparelho, frase ainda sem boca no servidor): a boca mexe num ritmo
 *   de fala, abrindo e fechando, enquanto a voz fala.
 * - Só busca as marcas enquanto alguma tela mostra a boca (`useMouth`): o "Ouvir" das aulas
 *   não faz pedidos a mais.
 */
import type { AudioPlayer } from 'expo-audio';
import { useEffect, useState } from 'react';

import { MOUTH_SHAPES, type MouthShape } from '@/components/mascot/mascotSvg';

export type Cue = [ms: number, shape: MouthShape];

type Talk = { player: AudioPlayer | null; cues: Cue[] | null; since: number };

let talk: Talk | null = null;
let watchers = 0;
/** Quantas frases já começaram a tocar (as legendas das videoaulas acompanham por ela). */
let spokenCount = 0;
const cache = new Map<string, Promise<Cue[] | null>>();

/** Ritmo de fala quando não há marcas: abre e fecha como quem conversa. */
const FLAP: MouthShape[] = ['C', 'A', 'E', 'X', 'O', 'A', 'I', 'C', 'E', 'U', 'A', 'X', 'E', 'O', 'C', 'X'];
const FLAP_MS = 95;
/** A boca muda até 25 vezes por segundo, como desenho animado. */
const TICK_MS = 40;

/** Alguma tela está mostrando a boca? Só então vale buscar as marcas. */
export const mouthWanted = () => watchers > 0;

function parse(body: unknown): Cue[] | null {
  const cues = (body as { cues?: unknown } | null)?.cues;
  if (!Array.isArray(cues)) return null;
  const valid = cues.filter(
    (c): c is Cue =>
      Array.isArray(c) && typeof c[0] === 'number' && MOUTH_SHAPES.includes(c[1] as MouthShape),
  );
  return valid.length ? valid : null;
}

/**
 * As marcas da boca de uma frase. Guarda as que vieram; sem resposta (áudio ainda sendo
 * gerado, sem internet), a próxima chamada pergunta de novo.
 */
export function fetchCues(url: string): Promise<Cue[] | null> {
  let pending = cache.get(url);
  if (!pending) {
    pending = fetch(url)
      .then((r) => (r.ok ? r.json() : null))
      .then(parse)
      .catch(() => null)
      .then((cues) => {
        if (!cues) cache.delete(url);
        return cues;
      });
    cache.set(url, pending);
  }
  return pending;
}

/** Uma frase começou a tocar: no áudio do servidor (`player`) ou na voz do aparelho (`null`). */
export function startTalking(player: AudioPlayer | null, cues: Promise<Cue[] | null> | null = null) {
  const mine: Talk = { player, cues: null, since: Date.now() };
  talk = mine;
  spokenCount += 1;
  void cues?.then((found) => {
    mine.cues = found;
  });
}

/** A fala parou (fim da frase, pausa, outra tela). */
export function stopTalking() {
  talk = null;
}

/** A forma da boca no instante `ms` do áudio: a última marca que já passou. */
export function mouthAt(cues: Cue[], ms: number): MouthShape {
  let lo = 0;
  let hi = cues.length - 1;
  if (hi < 0 || ms < cues[0][0]) return 'X';
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (cues[mid][0] <= ms) lo = mid;
    else hi = mid - 1;
  }
  return cues[lo][1];
}

/** A boca agora; `null` = ninguém falando. */
export function currentMouth(now = Date.now()): MouthShape | null {
  if (!talk) return null;
  if (talk.player && talk.cues) return mouthAt(talk.cues, talk.player.currentTime * 1000);
  return FLAP[Math.floor((now - talk.since) / FLAP_MS) % FLAP.length];
}

/**
 * O relógio da fala, para as legendas palavra por palavra: quantas frases já começaram
 * (`count`) e quanto da frase atual já foi dito (`progress`, de 0 a 1 — do áudio, quando ele
 * diz a duração; senão, `null` e as legendas estimam pelo tempo, `ms`).
 */
export function speechClock(now = Date.now()): { count: number; talking: boolean; ms: number; progress: number | null } {
  if (!talk) return { count: spokenCount, talking: false, ms: 0, progress: null };
  const player = talk.player;
  const duration = player?.duration ?? 0;
  return {
    count: spokenCount,
    talking: true,
    ms: player && duration > 0 ? player.currentTime * 1000 : now - talk.since,
    progress: player && duration > 0 ? Math.min(1, player.currentTime / duration) : null,
  };
}

/** Só nos testes. */
export function resetMouthForTests() {
  talk = null;
  spokenCount = 0;
  watchers = 0;
  cache.clear();
}

/**
 * A boca do mascote, atualizada enquanto a tela está aberta. `null` = ninguém falando (o
 * mascote fica com a boca fechada ou sem boca, a critério da tela).
 */
export function useMouth(active = true): MouthShape | null {
  const [shape, setShape] = useState<MouthShape | null>(null);
  useEffect(() => {
    if (!active) return;
    watchers += 1;
    const timer = setInterval(() => setShape(currentMouth()), TICK_MS);
    return () => {
      watchers -= 1;
      clearInterval(timer);
    };
  }, [active]);
  return active ? shape : null;
}
