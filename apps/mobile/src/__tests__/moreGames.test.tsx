import { fireEvent, render, screen } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { aiReviewLevels } from '@/content/aiReviewLevels';
import { concepts } from '@/content/concepts';
import { networkLevels } from '@/content/networkLevels';
import { uiBuilderLevels } from '@/content/uiBuilderLevels';
import { deliver, isIp, isPrefix, resolve } from '@/domain/games/network';
import { firstDiff, MAX_UI_BLOCKS, pieces, sameLayout } from '@/domain/games/uiBuilder';
import { useProgress } from '@/store/progress';
import { ThemeProvider } from '@/theme/ThemeProvider';

import AiReviewGame from '@/app/game/ai-review';
import NetworkGame from '@/app/game/network';
import UiBuilderGame from '@/app/game/ui-builder';

const mockRouter = { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true };

jest.mock('expo-router', () => ({
  useRouter: () => mockRouter,
  useLocalSearchParams: () => ({}),
}));

jest.mock('react-native-safe-area-context', () => {
  const inset = { top: 0, right: 0, bottom: 0, left: 0 };
  return {
    SafeAreaProvider: ({ children }: { children: ReactNode }) => children,
    useSafeAreaInsets: () => inset,
  };
});

const wrap = (ui: ReactNode) => render(<ThemeProvider>{ui}</ThemeProvider>);
const press = (id: string) => fireEvent.press(screen.getByTestId(id));

beforeEach(() => {
  useProgress.getState().reset();
  jest.clearAllMocks();
});

describe('Monte sua Rede (regras)', () => {
  it('reconhece IPs e começos de IP', () => {
    expect(isIp('192.168.0.10')).toBe(true);
    expect(isIp('192.168.0.256')).toBe(false);
    expect(isIp('10.0.1')).toBe(false);
    expect(isPrefix('10.0.1.')).toBe(true);
    expect(isPrefix('*')).toBe(true);
    expect(isPrefix('10.0.1')).toBe(false);
  });

  it('entrega pelo IP do aparelho, pela agenda de nomes e pelas regras do roteador', () => {
    const rotas = networkLevels.find((l) => l.id === 'rotas')!;
    expect(resolve(rotas, 'caixa.loja')).toBe('10.0.2.40');
    expect(deliver(rotas, 'caixa.loja')).toBe('loja');
    expect(deliver(rotas, '10.0.1.7')).toBe('escritorio');
    expect(deliver(rotas, '198.51.100.9')).toBe('internet');
    expect(deliver(rotas, 'nao.existe')).toBeNull();
    const casa = networkLevels[0];
    expect(deliver(casa, '192.168.0.20')).toBe('impressora');
    expect(deliver(casa, '203.0.113.7')).toBeNull();
  });

  it('todo pacote das fases tem um destino', () => {
    for (const level of networkLevels) for (const p of level.packets) expect(deliver(level, p.to)).not.toBeNull();
  });
});

describe('Construtor de Interfaces (regras)', () => {
  it('a caixa tem as peças da tela e as de sobra, sempre na mesma mistura', () => {
    for (const s of uiBuilderLevels.flatMap((l) => l.screens)) {
      const box = pieces(s);
      expect([...box].sort()).toEqual([...s.target, ...s.extra].sort());
      expect(pieces(s)).toEqual(box);
      expect(s.target.length).toBeLessThanOrEqual(MAX_UI_BLOCKS);
    }
  });

  it('confere a ordem e diz onde a tela começa a ficar diferente', () => {
    expect(sameLayout(['title', 'button'], ['title', 'button'])).toBe(true);
    expect(sameLayout(['button', 'title'], ['title', 'button'])).toBe(false);
    expect(firstDiff(['title', 'text'], ['title', 'button'])).toBe(1);
    expect(firstDiff(['title'], ['title', 'button'])).toBe(1);
    expect(firstDiff(['title', 'button'], ['title', 'button'])).toBe(-1);
  });
});

describe('jogos novos: conteúdo', () => {
  it('fases apontam para conceitos que existem e as respostas estão nas opções', () => {
    for (const l of [...networkLevels, ...uiBuilderLevels, ...aiReviewLevels]) expect(concepts[l.conceptId]).toBeDefined();
    for (const k of aiReviewLevels.flatMap((l) => l.cases)) expect(k.options.map((o) => o.id)).toContain(k.correct);
  });
});

describe('jogos novos (telas)', () => {
  it('Monte sua Rede: entregar no aparelho errado e depois no certo', async () => {
    await wrap(<NetworkGame />);
    await press('game-start');
    expect(screen.getByTestId('network-to')).toHaveTextContent('192.168.0.20');
    await press('network-target-tv');
    expect(screen.getByText('Endereço errado')).toBeTruthy();
    await press('game-feedback-action');
    await press('network-target-impressora');
    expect(screen.getByText('Pacote entregue!')).toBeTruthy();
  });

  it('Construtor de Interfaces: monta a tela peça por peça, tira e põe de novo', async () => {
    await wrap(<UiBuilderGame />);
    await press('game-start');
    const screen0 = uiBuilderLevels[0].screens[0];
    const box = pieces(screen0);
    const at = (block: string, skip: number[] = []) => box.findIndex((b, i) => b === block && !skip.includes(i));
    // Começa pela peça errada: a tela fica diferente desde o topo.
    const wrongFirst = at(screen0.target[1]);
    await press(`ui-piece-${wrongFirst}`);
    await press('ui-check');
    expect(screen.getByText('A tela ficou diferente')).toBeTruthy();
    await press('game-feedback-action');
    // Tira a peça (tocando nela na tela) e monta na ordem do pedido.
    await press('ui-placed-0');
    const used: number[] = [];
    for (const block of screen0.target) {
      const i = at(block, used);
      used.push(i);
      await press(`ui-piece-${i}`);
    }
    await press('ui-check');
    expect(screen.getByText('Tela montada!')).toBeTruthy();
  });

  it('Desafio de IA: três casos resolvidos passam a fase, com XP e o barulhinho', async () => {
    const { __players } = jest.requireMock('expo-audio') as { __players: { play: jest.Mock }[] };
    const before = __players.length;
    await wrap(<AiReviewGame />);
    await press('game-start');
    await press('ai-option-b');
    expect(screen.getByText('Não é isso')).toBeTruthy();
    await press('game-feedback-action');
    const cases = aiReviewLevels[0].cases;
    for (const [i, k] of cases.entries()) {
      await press(`ai-option-${k.correct}`);
      expect(screen.getByText(/Olho de revisor!/)).toBeTruthy();
      if (i < cases.length - 1) await press('game-feedback-action');
    }
    expect(useProgress.getState().gameLevels['ai-review']?.inventou).toBeDefined();
    const sound = __players.slice(before).at(-1);
    expect(sound?.play).toHaveBeenCalled();
  });
});
