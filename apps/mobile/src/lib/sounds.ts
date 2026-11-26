/**
 * Sons curtos do app. Hoje: o barulhinho de fase passada nos jogos (um arpejo de sininho,
 * gerado por nós, sem música de terceiros). Desliga em Perfil → "Sons dos jogos".
 *
 * Um player só, criado na primeira vez e reaproveitado: passar de fase várias vezes seguidas
 * não acumula áudio na memória. Se o áudio falhar (aparelho sem som, web sem permissão de
 * tocar), o jogo segue em silêncio.
 */
import { type AudioPlayer, createAudioPlayer } from 'expo-audio';

import { usePreferences } from '@/store/preferences';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const LEVEL_PASSED = require('../../assets/sounds/fase.wav');

let player: AudioPlayer | null = null;

/** Toca o barulhinho de fase passada (se os sons estiverem ligados). */
export function playLevelPassed() {
  if (!usePreferences.getState().sounds) return;
  try {
    player ??= createAudioPlayer(LEVEL_PASSED);
    player.volume = 0.7;
    // Volta ao começo: se a fase anterior acabou há pouco, o som recomeça em vez de sumir.
    player.seekTo(0).catch(() => undefined);
    player.play();
  } catch {
    // Sem som disponível: tudo bem, a fase continua passada.
  }
}

/** Só nos testes. */
export function resetSoundsForTests() {
  player = null;
}
