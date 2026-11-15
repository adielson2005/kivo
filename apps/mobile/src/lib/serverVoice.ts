/**
 * Voz do servidor: em português, o áudio vem da API do Kivo Lab (modelo de voz neural), e
 * por isso soa igual no computador, no Android e no iPhone.
 *
 * - Só com a API configurada e a voz ligada nela (`GET /api/v1/speech/status`).
 * - Toca trecho por trecho; enquanto um toca, o próximo já está sendo preparado.
 * - Se não der (sem internet, servidor fora), quem chama usa a voz do aparelho para o que
 *   faltar, e a voz do servidor descansa alguns minutos antes de tentar de novo.
 */
import { type AudioPlayer, type AudioStatus, createAudioPlayer, setAudioModeAsync } from 'expo-audio';

import { apiUrl } from '@/services/config';

/** A primeira geração de um trecho novo pode levar alguns segundos no servidor. */
const LOAD_TIMEOUT_MS = 20_000;
/** Depois de uma falha, tempo usando só a voz do aparelho. */
const PAUSE_AFTER_FAILURE_MS = 5 * 60_000;

let status: { available: boolean; checkedAt: number } | null = null;
let checking: Promise<boolean> | null = null;
let modeReady = false;

export const speechUrl = (text: string) => `${apiUrl()}/api/v1/speech?text=${encodeURIComponent(text)}`;

/** A voz do servidor está ligada? Pergunta uma vez (e de novo após uma falha, passado um tempo). */
export function serverVoiceReady(): Promise<boolean> {
  if (apiUrl() === null) return Promise.resolve(false);
  if (status && (status.available || Date.now() - status.checkedAt < PAUSE_AFTER_FAILURE_MS)) {
    return Promise.resolve(status.available);
  }
  checking ??= fetch(`${apiUrl()}/api/v1/speech/status`)
    .then(async (response) => response.ok && ((await response.json()) as { available?: boolean }).available === true)
    .catch(() => false)
    .then((available) => {
      status = { available, checkedAt: Date.now() };
      checking = null;
      return available;
    });
  return checking;
}

function markFailed() {
  status = { available: false, checkedAt: Date.now() };
}

/** Só nos testes. */
export function resetServerVoiceForTests() {
  status = null;
  checking = null;
  modeReady = false;
}

async function prepareAudioMode() {
  if (modeReady) return;
  modeReady = true;
  // Toca mesmo no modo silencioso do iPhone e abaixa a música de outro app em vez de pará-la.
  await setAudioModeAsync({ playsInSilentMode: true, interruptionMode: 'duckOthers' }).catch(() => undefined);
}

export type ServerPlayback = { stop: () => void };
/** `failedAt`: o trecho que não tocou (quem chama fala dali em diante com a voz do aparelho). */
export type ServerResult = { kind: 'done' } | { kind: 'stopped' } | { kind: 'failed'; failedAt: number };

/**
 * Toca os trechos em sequência, na velocidade escolhida. `onEnd` é chamado uma vez: ao
 * terminar, ao parar (`stop`) ou se um trecho falhar.
 */
export function playServerVoice(parts: string[], rate: number, onEnd: (result: ServerResult) => void): ServerPlayback {
  const players = new Map<number, AudioPlayer>();
  const timers = new Map<number, ReturnType<typeof setTimeout>>();
  let stopped = false;
  let finished = false;
  let index = 0;

  const release = (i: number) => {
    clearTimeout(timers.get(i));
    timers.delete(i);
    const player = players.get(i);
    players.delete(i);
    if (!player) return;
    player.pause();
    player.remove();
  };
  const releaseAll = () => [...players.keys()].forEach(release);

  const finish = (result: ServerResult) => {
    if (finished || stopped) return;
    finished = true;
    releaseAll();
    if (result.kind === 'failed') markFailed();
    onEnd(result);
  };

  /** Cria o player do trecho (começa a baixar/gerar já). */
  const load = (i: number) => {
    if (i >= parts.length || players.has(i) || stopped || finished) return;
    const player = createAudioPlayer({ uri: speechUrl(parts[i]) });
    player.setPlaybackRate(rate, 'high');
    players.set(i, player);
    timers.set(
      i,
      setTimeout(() => {
        if (!player.isLoaded) finish({ kind: 'failed', failedAt: i });
      }, LOAD_TIMEOUT_MS),
    );
    player.addListener('playbackStatusUpdate', (s: AudioStatus) => onStatus(i, player, s));
  };

  let started = -1;
  const onStatus = (i: number, player: AudioPlayer, s: AudioStatus) => {
    if (stopped || finished) return;
    if (s.error) return finish({ kind: 'failed', failedAt: Math.max(i, index) });
    if (s.isLoaded) clearTimeout(timers.get(i));
    if (i !== index) return;
    if (s.isLoaded && started !== i) {
      started = i;
      player.play();
      load(i + 1); // adianta o próximo enquanto este toca
    }
    if (s.didJustFinish) {
      release(i);
      index += 1;
      if (index >= parts.length) return finish({ kind: 'done' });
      const next = players.get(index);
      if (!next) load(index);
      else if (next.isLoaded) onStatus(index, next, { ...s, didJustFinish: false, isLoaded: true, error: null });
    }
  };

  void prepareAudioMode().then(() => load(0));

  return {
    stop: () => {
      if (stopped || finished) return;
      stopped = true;
      finished = true;
      releaseAll();
      onEnd({ kind: 'stopped' });
    },
  };
}
