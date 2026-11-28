import { act, render, screen } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { ThemeProvider } from '@/theme/ThemeProvider';

import { KineticCaption } from '../KineticCaption';
import { STUDIO } from '../palette';

let mockClock = { count: 0, talking: false, ms: 0, progress: null as number | null };
jest.mock('@/lib/mouth', () => ({ speechClock: () => mockClock }));

const wrap = (ui: ReactNode) => render(<ThemeProvider>{ui}</ThemeProvider>);
const TEXT = 'Primeira frase aqui. Agora a segunda frase.';
/** As palavras na tela e quais já acenderam (cor cheia, sem o cinza das que faltam). */
const words = () =>
  screen.getAllByTestId(/^cap-w\d+$/).map((n) => {
    const style = [n.props.style].flat(3).filter(Boolean) as { color?: string }[];
    const color = style.map((st) => st.color).filter(Boolean).pop();
    return `${String([n.props.children].flat()[0])}${color === STUDIO.dim ? '' : '*'}`;
  });

describe('legenda que acompanha a voz', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('mostra uma frase por vez e acende as palavras conforme a fala anda', async () => {
    mockClock = { count: 5, talking: false, ms: 0, progress: null };
    await wrap(<KineticCaption text={TEXT} live base={5} testID="cap" />);
    // A voz ainda não começou: a primeira frase, apagada.
    expect(words()).toEqual(['Primeira', 'frase', 'aqui.']);
    // Primeira frase na metade.
    mockClock = { count: 6, talking: true, ms: 0, progress: 0.5 };
    await act(async () => jest.advanceTimersByTime(100));
    expect(words().filter((w) => w.endsWith('*'))).toHaveLength(2);
    // Segunda frase começou: a legenda troca de frase.
    mockClock = { count: 7, talking: true, ms: 0, progress: 0.1 };
    await act(async () => jest.advanceTimersByTime(100));
    expect(words().map((w) => w.replace('*', ''))).toEqual(['Agora', 'a', 'segunda', 'frase.']);
    expect(screen.getByTestId('cap').props.accessibilityLabel).toBe(TEXT);
  });
});
