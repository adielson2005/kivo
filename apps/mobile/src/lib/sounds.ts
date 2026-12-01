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

/**
 * Efeitos das aventuras de Natal (batalha e defesa da vila): também gerados por nós.
 * Um player por efeito, criado na primeira vez que toca.
 */
const SFX = {
  zap: require('../../assets/sounds/natal/zap.wav'),
  hit: require('../../assets/sounds/natal/hit.wav'),
  shield: require('../../assets/sounds/natal/shield.wav'),
  heal: require('../../assets/sounds/natal/heal.wav'),
  reveal: require('../../assets/sounds/natal/reveal.wav'),
  enemy: require('../../assets/sounds/natal/enemy.wav'),
  boss: require('../../assets/sounds/natal/boss.wav'),
  defeat: require('../../assets/sounds/natal/defeat.wav'),
  snowball: require('../../assets/sounds/natal/snowball.wav'),
  bell: require('../../assets/sounds/natal/bell.wav'),
  victory: require('../../assets/sounds/natal/victory.wav'),
  lose: require('../../assets/sounds/natal/lose.wav'),
  life: require('../../assets/sounds/natal/life.wav'),
} as const;

export type Sfx = keyof typeof SFX;
const sfxPlayers = new Map<Sfx, AudioPlayer>();

/** Toca um efeito (se os sons estiverem ligados). Falhou? Segue em silêncio. */
export function playSfx(name: Sfx, volume = 0.6) {
  if (!usePreferences.getState().sounds) return;
  try {
    let p = sfxPlayers.get(name);
    if (!p) {
      p = createAudioPlayer(SFX[name]);
      sfxPlayers.set(name, p);
    }
    p.volume = volume;
    p.seekTo(0).catch(() => undefined);
    p.play();
  } catch {
    // Sem som: o jogo continua.
  }
}

/** Só nos testes. */
export function resetSoundsForTests() {
  player = null;
  sfxPlayers.clear();
}
