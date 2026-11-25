import { act, fireEvent, render, screen } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { cipherLevels } from '@/content/cipherLevels';
import { concepts } from '@/content/concepts';
import { detectiveLevels } from '@/content/detectiveLevels';
import { gatesLevels } from '@/content/gatesLevels';
import { graphLevels } from '@/content/graphLevels';
import { guessLevels } from '@/content/guessLevels';
import { hanoiLevels } from '@/content/hanoiLevels';
import { patternLevels } from '@/content/patternLevels';
import { rgbLevels } from '@/content/rgbLevels';
import { robotLevels } from '@/content/robotLevels';
import { sortLevels } from '@/content/sortLevels';
import { encrypt, isKey, normalize, shiftText } from '@/domain/games/cipher';
import { combinations, evaluate, exprText, solvable } from '@/domain/games/gates';
import { cheapest, pathCost } from '@/domain/games/graph';
import { clueFor, middle, narrow, optimalTries } from '@/domain/games/guess';
import { canMove, minMoves, move, type Pegs, solved, startPegs } from '@/domain/games/hanoi';
import { hex, offChannels } from '@/domain/games/rgb';
import { type Command, run, shortest } from '@/domain/games/robot';
import { inversions, isSorted, swapAt } from '@/domain/games/sort';
import { useProgress } from '@/store/progress';
import { ThemeProvider } from '@/theme/ThemeProvider';

import CipherGame from '@/app/game/cipher';
import DetectiveGame from '@/app/game/detective';
import GatesGame from '@/app/game/gates';
import GraphGame from '@/app/game/graph';
import GuessGame from '@/app/game/guess';
import HanoiGame from '@/app/game/hanoi';
import PatternGame from '@/app/game/pattern';
import RgbGame from '@/app/game/rgb';
import RobotGame from '@/app/game/robot';
import SortGame from '@/app/game/sort';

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

/** Solução da Torre de Hanói (recursiva), como lista de movimentos [de, para]. */
function hanoiMoves(n: number, from = 0, to = 2, via = 1): [number, number][] {
  if (n === 0) return [];
  return [...hanoiMoves(n - 1, from, via, to), [from, to], ...hanoiMoves(n - 1, via, to, from)];
}

describe('regras dos jogos de lógica', () => {
  it('portas: avalia, escreve e só há desafios que pedem alguma ação', () => {
    const expr = { op: 'AND' as const, args: ['A', { op: 'NOT' as const, args: ['B'] }] };
    expect(evaluate(expr, { A: true, B: false })).toBe(true);
    expect(evaluate(expr, { A: true, B: true })).toBe(false);
    expect(exprText({ op: 'OR', args: [{ op: 'AND', args: ['A', 'B'] }, 'C'] })).toBe('(A E B) OU C');
    expect(combinations(['A', 'B'])).toHaveLength(4);
    for (const p of gatesLevels.flatMap((l) => l.puzzles)) {
      expect(solvable(p)).toBe(true);
      // Com tudo desligado a lâmpada ainda não está como pedido.
      expect(evaluate(p.expr, {})).not.toBe(p.want);
    }
  });

  it('adivinhe: a busca binária cabe no limite de cada rodada', () => {
    expect([optimalTries(1, 10), optimalTries(1, 100), optimalTries(1, 1000)]).toEqual([4, 7, 10]);
    expect(clueFor(5, 7)).toBe('higher');
    expect(narrow({ lo: 1, hi: 10 }, 5, 'higher')).toEqual({ lo: 6, hi: 10 });
    for (const r of guessLevels.flatMap((l) => l.rounds)) {
      let range = { lo: r.min, hi: r.max };
      let tries = 0;
      for (;;) {
        const guess = middle(range);
        tries++;
        const clue = clueFor(guess, r.secret);
        if (clue === 'right') break;
        range = narrow(range, guess, clue);
      }
      expect(tries).toBeLessThanOrEqual(r.maxTries);
    }
  });

  it('ordene: o mínimo de trocas é o número de pares invertidos', () => {
    expect(inversions([3, 1, 2])).toBe(2);
    expect(inversions([5, 4, 3, 2, 1])).toBe(10);
    for (const r of sortLevels.flatMap((l) => l.rounds)) {
      // Bubble sort conta exatamente as inversões.
      let v = r.values;
      let swaps = 0;
      while (!isSorted(v)) {
        const i = v.findIndex((x, k) => k < v.length - 1 && x > v[k + 1]);
        v = swapAt(v, i);
        swaps++;
      }
      expect(swaps).toBe(inversions(r.values));
    }
  });

  it('código secreto: cifra, decifra e ignora acentos', () => {
    expect(encrypt({ plain: 'OLA MUNDO', shift: 3 })).toBe('ROD PXQGR');
    expect(normalize('Programar é divertido')).toBe('PROGRAMAR E DIVERTIDO');
    expect(shiftText(shiftText('XYZ', 5), -5)).toBe('XYZ');
    expect(isKey({ shift: 20 }, 20)).toBe(true);
    for (const m of cipherLevels.flatMap((l) => l.messages)) expect(shiftText(encrypt(m), -m.shift)).toBe(normalize(m.plain));
  });

  it('cores: hexadecimal e canais diferentes', () => {
    expect(hex([255, 128, 0])).toBe('#FF8000');
    expect(offChannels([255, 0, 0], [255, 255, 255])).toBe('Verde e Azul');
    for (const l of rgbLevels) for (const t of l.targets) for (const v of t.rgb) expect(l.values).toContain(v);
  });

  it('robô: todo mapa tem caminho dentro do limite de blocos', () => {
    for (const m of robotLevels.flatMap((l) => l.maps)) {
      const least = shortest(m);
      expect(least).not.toBeNull();
      expect(least!).toBeLessThanOrEqual(m.maxBlocks);
    }
    const map = robotLevels[0].maps[0];
    expect(run(map, ['F', 'F', 'F']).reached).toBe(true);
    const crash = run(map, ['L', 'F', 'F'] as Command[]);
    expect(crash.crashedAt).toBe(2);
  });

  it('torre: a solução recursiva usa o mínimo de movimentos', () => {
    for (const l of hanoiLevels) {
      let pegs: Pegs = startPegs(l.discs);
      const moves = hanoiMoves(l.discs);
      for (const [from, to] of moves) {
        expect(canMove(pegs, from, to)).toBe(true);
        pegs = move(pegs, from, to);
      }
      expect(solved(pegs, l.discs)).toBe(true);
      expect(moves).toHaveLength(minMoves(l.discs));
    }
    expect(canMove([[2], [1], []], 0, 1)).toBe(false);
  });

  it('caminho: cada mapa tem uma rota mais barata e a explicação diz o custo', () => {
    for (const m of graphLevels.flatMap((l) => l.maps)) {
      const best = cheapest(m);
      expect(best).not.toBeNull();
      expect(m.explanation).toContain(String(best));
    }
    expect(pathCost(graphLevels[0].maps[0], ['a', 'b', 'd'])).toBe(4);
  });

  it('fases apontam para conceitos que existem', () => {
    const all = [gatesLevels, guessLevels, sortLevels, patternLevels, robotLevels, hanoiLevels, graphLevels, cipherLevels, rgbLevels, detectiveLevels];
    for (const l of all.flat()) expect(concepts[l.conceptId]).toBeDefined();
  });
});

describe('jogos de lógica (telas)', () => {
  it('Portas Lógicas: ligar A e B acende o E', async () => {
    await wrap(<GatesGame />);
    await press('game-start');
    await press('gates-check');
    expect(screen.getByText('A lâmpada não ficou como pedido')).toBeTruthy();
    await press('game-feedback-action');
    await press('gates-input-A');
    await press('gates-input-B');
    await press('gates-check');
    expect(screen.getByText('Circuito certo!')).toBeTruthy();
  });

  it('Adivinhe o Número: responde maior/menor e acha o número', async () => {
    await wrap(<GuessGame />);
    await press('game-start');
    await press('guess-key-5');
    await press('guess-key-ok');
    expect(screen.getByTestId('guess-note')).toHaveTextContent(/É maior que 5/);
    expect(screen.getByTestId('guess-range')).toHaveTextContent('entre 6 e 10');
    await press('guess-key-7');
    await press('guess-key-ok');
    expect(screen.getByText('Achou!')).toBeTruthy();
  });

  it('Ordene a Fila: duas trocas resolvem [3, 1, 2]', async () => {
    await wrap(<SortGame />);
    await press('game-start');
    await press('sort-swap-0');
    await press('sort-swap-1');
    expect(screen.getByText('Fila em ordem!')).toBeTruthy();
    expect(screen.getByText(/o mínimo possível/)).toBeTruthy();
  });

  it('Código Secreto: chave errada avisa; a certa decifra', async () => {
    await wrap(<CipherGame />);
    await press('game-start');
    await press('cipher-plus');
    await press('cipher-check');
    expect(screen.getByText('Ainda não é a chave')).toBeTruthy();
    await press('game-feedback-action');
    await press('cipher-plus');
    await press('cipher-plus');
    expect(screen.getByTestId('cipher-preview')).toHaveTextContent('OLA MUNDO');
    await press('cipher-check');
    expect(screen.getByText('Mensagem decifrada!')).toBeTruthy();
  });

  it('Mistura de Cores: vermelho no máximo forma o vermelho', async () => {
    await wrap(<RgbGame />);
    await press('game-start');
    await press('rgb-0-plus');
    expect(screen.getByTestId('rgb-0-value')).toHaveTextContent('255 · FF');
    await press('rgb-check');
    expect(screen.getByText('Cor certa!')).toBeTruthy();
  });

  it('Qual Vem Depois?: errar marca a opção; acertar mostra a regra', async () => {
    await wrap(<PatternGame />);
    await press('game-start');
    await press('pattern-option-a');
    expect(screen.getByText('Não segue a regra')).toBeTruthy();
    await press('game-feedback-action');
    await press('pattern-option-b');
    expect(screen.getByText('Achou a regra!')).toBeTruthy();
  });

  it('Robô Programável: o programa roda e o robô chega', async () => {
    jest.useFakeTimers();
    try {
      await wrap(<RobotGame />);
      await press('game-start');
      for (let i = 0; i < 3; i++) await press('robot-add-F');
      expect(screen.getByTestId('robot-count')).toHaveTextContent('3 de 4 blocos');
      await press('robot-run');
      // Um passo por vez: cada passo agenda o próximo depois de desenhar.
      for (let i = 0; i < 4; i++) {
        await act(async () => {
          jest.advanceTimersByTime(400);
        });
      }
      expect(screen.getByText('O robô chegou!')).toBeTruthy();
    } finally {
      jest.useRealTimers();
    }
  });

  it('Torre de Hanói: três movimentos com dois discos completam a fase', async () => {
    await wrap(<HanoiGame />);
    await press('game-start');
    for (const [from, to] of hanoiMoves(2)) {
      await press(`hanoi-peg-${from}`);
      await press(`hanoi-peg-${to}`);
    }
    expect(screen.getByText(/Torre completa!/)).toBeTruthy();
    expect(useProgress.getState().gameLevels.hanoi?.dois).toBeDefined();
  });

  it('Torre de Hanói: disco grande sobre pequeno não vale', async () => {
    await wrap(<HanoiGame />);
    await press('game-start');
    await press('hanoi-peg-0');
    await press('hanoi-peg-1');
    await press('hanoi-peg-0');
    await press('hanoi-peg-1');
    expect(screen.getByTestId('hanoi-note')).toHaveTextContent('Um disco maior não pode ficar sobre um menor.');
  });

  it('Caminho Mais Curto: a rota cara pede outra; a barata vence', async () => {
    await wrap(<GraphGame />);
    await press('game-start');
    // O teste não mede a tela: os pontos só aparecem depois do onLayout.
    await fireEvent(screen.getByLabelText(/Mapa com 4 pontos/), 'layout', { nativeEvent: { layout: { width: 320, height: 230 } } });
    await press('graph-node-c');
    await press('graph-node-d');
    expect(screen.getByText('Existe um caminho mais barato')).toBeTruthy();
    await press('game-feedback-action');
    await press('graph-node-b');
    await press('graph-node-d');
    expect(screen.getByText('Caminho mais barato!')).toBeTruthy();
  });

  it('Detetive Digital: tocar na linha da pista resolve o caso', async () => {
    await wrap(<DetectiveGame />);
    await press('game-start');
    await press('detective-line-0');
    expect(screen.getByText('Essa linha não responde')).toBeTruthy();
    await press('game-feedback-action');
    await press(`detective-line-${detectiveLevels[0].cases[0].line}`);
    expect(screen.getByText('Pista encontrada!')).toBeTruthy();
  });
});
