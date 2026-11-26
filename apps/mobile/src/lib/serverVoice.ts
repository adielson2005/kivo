/**
 * Voz do servidor: o áudio vem da API do Kivo Lab (modelo de voz neural), sempre na mesma voz
 * (a do menino do app), em todos os idiomas do app, e por isso soa igual no computador, no Android e no iPhone.
 *
 * - Só com a API configurada e a voz ligada nela (`GET /api/v1/speech/status`), e só nos
 *   idiomas que ela diz ler (um servidor antigo, sem a lista, lê só português).
 * - Toca frase por frase; enquanto uma toca, a próxima já está sendo baixada.
 * - O app pergunta pela voz assim que abre (`warmUpServerVoice`): no plano gratuito o servidor
 *   "dorme", e acordá-lo leva perto de um minuto. Por isso a primeira frase espera mais.
 * - Uma frase sem áudio pronto (`generates: false`) sai na voz do aparelho e a voz do app continua
 *   na seguinte — nunca corta a frase que está tocando nem passa o resto para o aparelho.
 * - Servidor que não respondeu à pergunta pela voz (dormindo, rede caindo) não quer dizer voz
 *   desligada: a fala espera ele responder (tentando de novo) em vez de sair na voz do aparelho.
 * - Só quando o servidor não responde mesmo (sem internet, fora do ar) o resto sai na voz do
 *   aparelho, e a voz do servidor descansa alguns segundos antes de tentar de novo.
 * - Com a boca do mascote na tela (videoaulas, lib/mouth), cada frase traz também as marcas da
 *   boca, e ela acompanha o áudio que está tocando.
 */
import { type AudioPlayer, type AudioStatus, createAudioPlayer, setAudioModeAsync } from 'expo-audio';

import { apiUrl } from '@/services/config';

import { fetchCues, mouthWanted, startTalking, stopTalking } from './mouth';
import type { SpeechLang } from './voices';

/** A primeira frase pode esperar o servidor acordar (plano gratuito). */
const FIRST_LOAD_TIMEOUT_MS = 60_000;
/** As outras já vêm de um servidor acordado: baixar uma frase leva menos de 1 s. */
const LOAD_TIMEOUT_MS = 20_000;
/** Depois de uma falha, tempo usando só a voz do aparelho. */
const PAUSE_AFTER_FAILURE_MS = 15_000;
/** Falha rápida (rede caiu, servidor reiniciando): tenta de novo a cada tanto… */
const STATUS_RETRY_MS = 3_000;
/** …por pouco tempo: sem internet, a voz do aparelho entra logo. Servidor acordando não falha
 * rápido, ele segura o pedido: esse espera até o prazo da primeira frase. */
const STATUS_RETRY_WINDOW_MS = 9_000;
/** Frases baixadas à frente da que está tocando: a próxima começa sem silêncio. */
const AHEAD = 2;

type Status = { available: boolean; languages: string[]; generates: boolean; version: string | null; checkedAt: number };
type StatusBody = { available?: unknown; languages?: unknown; generates?: unknown; version?: unknown };
type StatusInfo = Omit<Status, 'checkedAt'>;

const OFF: StatusInfo = { available: false, languages: [], generates: true, version: null };

let status: Status | null = null;
let checking: Promise<Status | null> | null = null;
let modeReady = false;

/**
 * Endereço do áudio de uma frase. Leva a versão da voz (`v`): o navegador e o celular guardam
 * cada áudio para sempre, e sem ela continuariam tocando a voz antiga depois de uma troca.
 */
export const speechUrl = (text: string, lang: SpeechLang = 'pt-BR') =>
  `${apiUrl()}/api/v1/speech?text=${encodeURIComponent(text)}${lang === 'pt-BR' ? '' : `&lang=${lang}`}${
    status?.version ? `&v=${encodeURIComponent(status.version)}` : ''
  }`;

/** Marcas da boca do mascote para o áudio de uma frase (mesma versão da voz). */
export const mouthUrl = (text: string, lang: SpeechLang = 'pt-BR') =>
  speechUrl(text, lang).replace('/api/v1/speech?', '/api/v1/speech/mouth?');

async function readStatus(response: Response): Promise<StatusInfo> {
  if (!response.ok) return OFF;
  const body = (await response.json()) as StatusBody;
  const languages = Array.isArray(body.languages)
    ? body.languages.filter((l): l is string => typeof l === 'string')
    : ['pt-BR'];
  // Servidor antigo, sem o campo: gera na hora.
  return {
    available: body.available === true,
    languages,
    generates: body.generates !== false,
    version: typeof body.version === 'string' ? body.version : null,
  };
}

/** Pergunta ao servidor pela voz. Sem resposta (rede, servidor acordando): `null`, não "desligada". */
function askStatus(): Promise<Status | null> {
  if (checking) return checking;
  // Prazo do pedido: um servidor que nunca responde não segura a fala para sempre.
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), FIRST_LOAD_TIMEOUT_MS);
  checking = fetch(`${apiUrl()}/api/v1/speech/status`, { signal: abort.signal })
    .then(readStatus)
    .then((result): Status => (status = { ...result, checkedAt: Date.now() }))
    .catch(() => null)
    .finally(() => {
      clearTimeout(timer);
      checking = null;
    });
  return checking;
}

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/**
 * A voz do servidor lê este idioma agora? Pergunta uma vez (e de novo após uma falha,
 * passado um tempo). Sem resposta, insiste até o prazo da primeira frase: o servidor gratuito
 * leva perto de um minuto para acordar, e a voz do aparelho só entra se ele não acordar.
 */
export async function serverVoiceReady(lang: SpeechLang = 'pt-BR'): Promise<boolean> {
  if (apiUrl() === null) return false;
  const fresh = status && (status.available || Date.now() - status.checkedAt < PAUSE_AFTER_FAILURE_MS);
  let current = fresh ? status : await askStatus();
  const deadline = Date.now() + STATUS_RETRY_WINDOW_MS;
  while (!current && Date.now() < deadline) {
    await wait(STATUS_RETRY_MS);
    current = await askStatus();
  }
  if (!current) {
    // Não acordou a tempo: esta fala sai no aparelho e a próxima pergunta de novo, logo.
    status = { ...OFF, checkedAt: Date.now() };
    return false;
  }
  return current.available && current.languages.includes(lang);
}

/**
 * Acorda o servidor e já descobre se a voz dele está ligada, ao abrir o app: quando a pessoa
 * tocar em "Ouvir", a voz responde na hora em vez de esperar o servidor acordar.
 */
export function warmUpServerVoice() {
  void serverVoiceReady('pt-BR');
}

/** O servidor não respondeu (dormindo demais, fora do ar, sem internet): descansa um pouco. */
function markUnreachable() {
  status = { ...(status ?? OFF), available: false, checkedAt: Date.now() };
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
/** `failedAt`: a frase que não tocou (quem chama fala dali em diante com a voz do aparelho). */
export type FailReason = 'timeout' | 'error';
export type ServerResult =
  | { kind: 'done' }
  | { kind: 'stopped' }
  | { kind: 'failed'; failedAt: number; reason: FailReason };

/** Fala uma frase na voz do aparelho e avisa quando acabar (ou for interrompida). */
export type DeviceVoice = (text: string, done: () => void) => void;

/**
 * Toca as frases em sequência, na velocidade escolhida. `onEnd` é chamado uma vez: ao
 * terminar, ao parar (`stop`) ou se o servidor deixar de responder. Uma frase sem áudio pronto
 * sai em `device`, no lugar dela, e a voz do servidor segue na próxima.
 */
export function playServerVoice(
  parts: string[],
  rate: number,
  lang: SpeechLang,
  onEnd: (result: ServerResult) => void,
  device: DeviceVoice = (_text, done) => done(),
): ServerPlayback {
  const players = new Map<number, AudioPlayer>();
  /** Frases sem áudio no servidor: saem na voz do aparelho. */
  const missing = new Set<number>();
  /** Frases em que o servidor falhou (só quando ele gera na hora): dali em diante, o aparelho. */
  const broken = new Set<number>();
  let timer: ReturnType<typeof setTimeout> | undefined;
  let stopped = false;
  let finished = false;
  let index = 0;
  let started = -1;
  const generates = status?.generates !== false;

  const release = (i: number) => {
    const player = players.get(i);
    players.delete(i);
    if (!player) return;
    player.pause();
    player.remove();
  };
  const releaseAll = () => {
    clearTimeout(timer);
    stopTalking();
    [...players.keys()].forEach(release);
  };

  const finish = (result: ServerResult) => {
    if (finished || stopped) return;
    finished = true;
    releaseAll();
    if (result.kind === 'failed') markUnreachable();
    onEnd(result);
  };

  /** Cria o player da frase (começa a baixar já). */
  const load = (i: number) => {
    if (i >= parts.length || players.has(i) || missing.has(i) || broken.has(i) || stopped || finished) return;
    const player = createAudioPlayer({ uri: speechUrl(parts[i], lang) });
    player.setPlaybackRate(rate, 'high');
    players.set(i, player);
    if (mouthWanted()) void fetchCues(mouthUrl(parts[i], lang)); // adianta as marcas da boca
    player.addListener('playbackStatusUpdate', (s: AudioStatus) => onStatus(i, player, s));
  };

  /** A vez da frase `index`: toca se já baixou; senão espera, com prazo. */
  const advance = () => {
    if (stopped || finished) return;
    if (index >= parts.length) return finish({ kind: 'done' });
    if (broken.has(index)) return finish({ kind: 'failed', failedAt: index, reason: 'error' });
    if (missing.has(index)) return speakOnDevice(index);
    load(index);
    const player = players.get(index);
    if (player?.isLoaded) return start(index, player);
    clearTimeout(timer);
    const mine = index;
    timer = setTimeout(
      () => {
        if (index === mine && started !== mine) finish({ kind: 'failed', failedAt: mine, reason: 'timeout' });
      },
      index === 0 ? FIRST_LOAD_TIMEOUT_MS : LOAD_TIMEOUT_MS,
    );
  };

  const start = (i: number, player: AudioPlayer) => {
    if (started === i) return;
    clearTimeout(timer);
    started = i;
    player.play();
    // As marcas pedidas antes (ao baixar) servem; se ainda não existiam, o áudio já está pronto
    // agora e elas também.
    startTalking(player, mouthWanted() ? fetchCues(mouthUrl(parts[i], lang)) : null);
    // Adianta as próximas enquanto esta toca: a seguinte começa sem silêncio entre as frases.
    for (let k = 1; k <= AHEAD; k++) load(i + k);
  };

  const next = () => {
    stopTalking();
    release(index);
    index += 1;
    advance();
  };

  const speakOnDevice = (i: number) => {
    clearTimeout(timer);
    started = i;
    for (let k = 1; k <= AHEAD; k++) load(i + k);
    device(parts[i], () => {
      if (stopped || finished || index !== i) return;
      next();
    });
  };

  const onStatus = (i: number, player: AudioPlayer, s: AudioStatus) => {
    if (stopped || finished) return;
    if (s.error) {
      release(i);
      // Servidor que gera na hora e mesmo assim falhou está com problema: dali em diante, o
      // aparelho. Servidor que só entrega áudio pronto: só esta frase sai no aparelho.
      (generates ? broken : missing).add(i);
      if (i !== index) return; // a frase que está tocando segue até o fim
      if (started === i) return next(); // falhou no meio: segue para a próxima
      return advance();
    }
    if (i !== index) return;
    if (s.isLoaded && started !== i) start(i, player);
    if (s.didJustFinish) next();
  };

  void prepareAudioMode().then(advance);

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
