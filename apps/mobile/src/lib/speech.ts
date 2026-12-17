import * as Speech from 'expo-speech';
import { useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { usePreferences } from '@/store/preferences';

import { startTalking, stopTalking } from './mouth';
import { playServerVoice, type ServerPlayback, serverVoiceReady } from './serverVoice';
import { chunks, pickVoice, serverChunks, speakable, type SpeechLang, VOICE_PROFILES } from './voices';

/**
 * Leitura em voz alta. Ajuda quem tem dislexia, baixa visão, cansa lendo ou aprende
 * melhor ouvindo.
 *
 * - A voz do app é a voz neural do servidor (lib/serverVoice), a de um menino adolescente: a
 *   mesma em todos os sistemas e em todos os idiomas (o idioma muda só a pronúncia).
 * - Só sem a voz do servidor (sem API, sem internet ou se ele falhar): o leitor do próprio
 *   aparelho, com uma voz fixa por idioma (lib/voices), para nunca ficar mudo.
 * - Um trecho por vez; sai da tela ou o app vai para o fundo, a leitura para.
 * - No iOS, a voz abaixa a música de outro app em vez de cortá-la.
 */

const VOICES_TIMEOUT_MS = 1200;
let voices: Speech.Voice[] = [];
const chosen = new Map<SpeechLang, string | null>();
/** Pedido da lista de vozes em andamento (no navegador, pode demorar ou nunca responder). */
let loading: Promise<void> | null = null;
/** Já esperou uma vez sem resposta: dali em diante fala na hora, sem esperar de novo. */
let waited = false;

function loadVoices(): Promise<void> {
  loading ??= Speech.getAvailableVoicesAsync()
    .then((list) => {
      voices = list;
    })
    .catch(() => undefined)
    .finally(() => {
      loading = null;
    });
  return loading;
}

/** A voz do idioma neste aparelho. Sem a lista ainda, a escolha fica para a próxima fala. */
async function voiceFor(lang: SpeechLang): Promise<string | null> {
  if (chosen.has(lang)) return chosen.get(lang) ?? null;
  if (!voices.length && waited) {
    // Já esperou uma vez: continua buscando por trás, mas esta fala sai na hora.
    void loadVoices();
  } else if (!voices.length) {
    // No navegador, a lista espera o evento "voiceschanged", que nunca chega quando não há
    // vozes instaladas: sem resposta logo, fala com a voz padrão em vez de ficar mudo.
    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeout = new Promise<void>((resolve) => {
      timer = setTimeout(resolve, VOICES_TIMEOUT_MS);
    });
    await Promise.race([loadVoices(), timeout]);
    clearTimeout(timer);
    if (!voices.length) waited = true;
  }
  if (!voices.length) return null;
  const id = pickVoice(voices, lang);
  chosen.set(lang, id);
  return id;
}

// Já começa a buscar as vozes ao abrir o app: o primeiro "Ouvir" sai sem espera.
void loadVoices();

/** Só nos testes: esquece as vozes já escolhidas. */
export function resetVoicesForTests() {
  voices = [];
  chosen.clear();
  loading = null;
  waited = false;
}

/** Cada nova fala ganha um número; uma fala interrompida antes de começar não começa mais. */
let current = 0;

/** A fala da voz do servidor em andamento, se houver. */
let playback: ServerPlayback | null = null;

/** Para qualquer leitura em andamento. */
export function stopSpeaking() {
  current += 1;
  stopTalking();
  const active = playback;
  playback = null;
  active?.stop();
  void Speech.stop();
}

/**
 * Fala o texto no idioma, com a voz e o ritmo dele. `onEnd` é chamado uma vez só: ao
 * terminar, ao ser interrompido ou se der erro. `rate` multiplica a velocidade escolhida em
 * Leitura (as videoaulas falam mais devagar para crianças: domain/teaching).
 */
export async function speak(
  text: string,
  lang: SpeechLang,
  onEnd: () => void = () => undefined,
  { rate = 1 }: { rate?: number } = {},
) {
  stopSpeaking();
  const mine = current;
  let ended = false;
  const end = () => {
    if (ended) return;
    ended = true;
    onEnd();
  };

  const clean = speakable(text, lang);
  const parts = chunks(clean);
  if (!parts.length) return end();
  const speed = usePreferences.getState().voiceSpeed * rate;

  // Modo baixo consumo: usa só a voz do aparelho, sem baixar áudio do servidor.
  const dataSaver = usePreferences.getState().dataSaver;

  if (!dataSaver && (await serverVoiceReady(lang))) {
    if (mine !== current) return end();
    // Uma frase por trecho, cada uma com o seu áudio (lib/voices, sentences).
    const serverParts = serverChunks(text, lang);
    playback = playServerVoice(
      serverParts,
      speed,
      lang,
      (result) => {
        playback = null;
        if (result.kind !== 'failed' || mine !== current) return end();
        // O servidor deixou de responder: o resto sai com a voz do aparelho, sem silêncio.
        void speakOnDevice(serverParts.slice(result.failedAt), lang, mine, end, rate);
      },
      // Uma frase ainda sem áudio no servidor: só ela sai na voz do aparelho.
      (part, done) => void speakOnDevice([part], lang, mine, done, rate),
    );
    return;
  }
  await speakOnDevice(parts, lang, mine, end, rate);
}

/** Fala os trechos com o leitor do aparelho, na voz fixa do idioma. */
async function speakOnDevice(parts: string[], lang: SpeechLang, mine: number, end: () => void, extra = 1) {
  const voice = await voiceFor(lang);
  if (mine !== current) return end(); // outra fala começou enquanto a voz carregava
  const { rate, pitch } = VOICE_PROFILES[lang];
  const speed = usePreferences.getState().voiceSpeed * extra;
  parts.forEach((part, i) => {
    Speech.speak(part, {
      language: lang,
      ...(voice ? { voice } : {}),
      rate: rate * speed,
      pitch,
      volume: 1,
      useApplicationAudioSession: false,
      // A boca do mascote (videoaulas) mexe enquanto a voz do aparelho fala.
      onStart: () => startTalking(null),
      // No navegador, interromper encerra o trecho atual como "terminado": se outra fala já
      // começou, este também conta como fim.
      onDone: () => {
        stopTalking();
        if (i === parts.length - 1 || mine !== current) end();
      },
      onStopped: () => {
        stopTalking();
        end();
      },
      onError: () => {
        stopTalking();
        end();
      },
    });
  });
}

/**
 * Um botão "Ouvir" por trecho: alterna entre falar e parar.
 * Ao sair da tela (ou trocar de etapa), para a leitura que este trecho começou.
 */
export function useSpeech() {
  const [speaking, setSpeaking] = useState(false);
  const mine = useRef(false);

  useEffect(() => {
    // App foi para o fundo (ligação, outro app): não continua falando sozinho.
    const sub = AppState.addEventListener('change', (state) => {
      if (state !== 'active' && mine.current) stopSpeaking();
    });
    return () => {
      sub.remove();
      if (mine.current) stopSpeaking();
    };
  }, []);

  const done = () => {
    mine.current = false;
    setSpeaking(false);
  };

  const toggle = (text: string, lang: SpeechLang = 'pt-BR') => {
    if (speaking) {
      stopSpeaking();
      done();
      return;
    }
    mine.current = true;
    setSpeaking(true);
    void speak(text, lang, done);
  };

  return { speaking, toggle };
}
