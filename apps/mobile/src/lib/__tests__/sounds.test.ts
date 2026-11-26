import { createAudioPlayer } from 'expo-audio';

import { playLevelPassed, resetSoundsForTests } from '@/lib/sounds';
import { usePreferences } from '@/store/preferences';

const created = createAudioPlayer as jest.Mock;

beforeEach(() => {
  resetSoundsForTests();
  created.mockClear();
  usePreferences.getState().set({ sounds: true });
});

describe('barulhinho de fase passada', () => {
  it('toca do começo, reaproveitando o mesmo player', () => {
    playLevelPassed();
    playLevelPassed();
    expect(created).toHaveBeenCalledTimes(1);
    const player = created.mock.results[0].value as { play: jest.Mock; seekTo: jest.Mock; volume: number };
    expect(player.play).toHaveBeenCalledTimes(2);
    expect(player.seekTo).toHaveBeenCalledWith(0);
    expect(player.volume).toBeLessThan(1);
  });

  it('fica em silêncio com os sons desligados no perfil', () => {
    usePreferences.getState().set({ sounds: false });
    playLevelPassed();
    expect(created).not.toHaveBeenCalled();
  });

  it('se o áudio falhar, o jogo segue', () => {
    created.mockImplementationOnce(() => {
      throw new Error('sem áudio');
    });
    expect(() => playLevelPassed()).not.toThrow();
  });
});
