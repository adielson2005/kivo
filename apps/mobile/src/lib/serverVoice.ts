/**
 * Voz do servidor: o áudio vem da API do Kivo Lab (modelo de voz neural), sempre na voz da
 * Dora, em todos os idiomas do app, e por isso soa igual no computador, no Android e no iPhone.
 *
 * - Só com a API configurada e a voz ligada nela (`GET /api/v1/speech/status`), e só nos
 *   idiomas que ela diz ler (um servidor antigo, sem a lista, lê só português).
 * - Toca trecho por trecho; enquanto um toca, o próximo já está sendo preparado.
 * - Se não der (sem internet, servidor fora), quem chama usa a voz do aparelho para o que
 *   faltar, e a voz do servidor descansa alguns minutos antes de tentar de novo.
 */
import { type AudioPlayer, type AudioStatus, createAudioPlayer, setAudioModeAsync } from 'expo-audio';

import { apiUrl } from '@/services/config';

import type { SpeechLang } from './voices';

/** A primeira geração de um trecho novo pode levar alguns segundos no servidor. */
const LOAD_TIMEOUT_MS = 20_000;
/** Depois de uma falha, tempo usando só a voz do aparelho. */
const PAUSE_AFTER_FAILURE_MS = 5 * 60_000;

type Status = { available: boolean; languages: string[]; checkedAt: number };
type StatusBody = { available?: unknown; languages?: unknown };

let status: Status | null = null;
let checking: Promise<Status> | null = null;
let modeReady = false;

export const speechUrl = (text: string, lang: SpeechLang = 'pt-BR') =>
  `${apiUrl()}/api/v1/speech?text=${encodeURIComponent(text)}${lang === 'pt-BR' ? '' : `&lang=${lang}`}`;

async function readStatus(response: Response): Promise<Pick<Status, 'available' | 'languages'>> {
  if (!response.ok) return { available: false, languages: [] };
  const body = (await response.json()) as StatusBody;
  const languages = Array.isArray(body.languages)
    ? body.languages.filter((l): l is string => typeof l === 'string')
    : ['pt-BR'];
  return { available: body.available === true, languages };
}

/**
 * A voz do servidor lê este idioma agora? Pergunta uma vez (e de novo após uma falha,
 * passado um tempo).
 */
export async function serverVoiceReady(lang: SpeechLang = 'pt-BR'): Promise<boolean> {
  if (apiUrl() === null) return false;
  const fresh = status && (status.available || Date.now() - status.checkedAt < PAUSE_AFTER_FAILURE_MS);
  const current =
    fresh && status
      ? status
      : await (checking ??= fetch(`${apiUrl()}/api/v1/speech/status`)
          .then(readStatus)
          .catch(() => ({ available: false, languages: [] }))
          .then((result) => {
            status = { ...result, checkedAt: Date.now() };
            checking = null;
            return status;
          }));
  return current.available && current.languages.includes(lang);
}

function markFailed() {
  status = { available: false, languages: status?.languages ?? [], checkedAt: Date.now() };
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
export function playServerVoice(
  parts: string[],
  rate: number,
  lang: SpeechLang,
  onEnd: (result: ServerResult) => void,
): ServerPlayback {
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
    const player = createAudioPlayer({ uri: speechUrl(parts[i], lang) });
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
