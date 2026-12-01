import { fireEvent, render, screen } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { bstLevels } from '@/content/bstLevels';
import { flowLevels } from '@/content/flowLevels';
import { games } from '@/content/games';
import { passwordLevels } from '@/content/passwordLevels';
import { phishingLevels } from '@/content/phishingLevels';
import { pixelLevels } from '@/content/pixelLevels';
import { stackLevels } from '@/content/stackLevels';
import { statesLevels } from '@/content/statesLevels';
import { terminalLevels } from '@/content/terminalLevels';
import { typesLevels } from '@/content/typesLevels';
import { build, depth, insertValue, layout, route } from '@/domain/games/bst';
import { flowPath } from '@/domain/games/flow';
import { strength } from '@/domain/games/password';
import { wrongCells } from '@/domain/games/pixels';
import { outputs, pushed } from '@/domain/games/stack';
import { eventsOf, shortest, step } from '@/domain/games/states';
import { bestCommands, childrenOf, nameOf } from '@/domain/games/terminal';
import { useProfile } from '@/store/profile';
import { useProgress } from '@/store/progress';
import { ThemeProvider } from '@/theme/ThemeProvider';

import BstGame from '@/app/game/bst';
import FlowGame from '@/app/game/flow';
import PasswordGame from '@/app/game/password';
import PhishingGame from '@/app/game/phishing';
import PixelsGame from '@/app/game/pixels';
import StackGame from '@/app/game/stack';
import StatesGame from '@/app/game/states';
import TerminalGame from '@/app/game/terminal';
import TypesGame from '@/app/game/types';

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
const next = () => press('game-feedback-action');

beforeEach(() => {
  useProgress.getState().reset();
  useProfile.setState({ ageGroup: null });
  jest.clearAllMocks();
});

describe('30 jogos', () => {
  it('são trinta, mais os catorze do Especial de Natal, todos jogáveis e sem repetir', () => {
    expect(games).toHaveLength(44);
    expect(games.filter((g) => !g.season)).toHaveLength(30);
    expect(new Set(games.map((g) => g.id)).size).toBe(44);
    expect(new Set(games.map((g) => g.title)).size).toBe(44);
    expect(games.every((g) => g.status === 'available' && g.href)).toBe(true);
  });
});

describe('regras dos jogos novos', () => {
  it('senha: tamanho e mistura contam; senha comum é zero', () => {
    expect(strength('12345678')).toBe(0);
    expect(strength('gato12')).toBeLessThan(strength('gato-azul-pula-muro'));
    expect(strength('Ponte#Laranja42!')).toBe(4);
    for (const r of passwordLevels.flatMap((l) => l.rounds)) {
      if (r.id === 'reuso' || r.id === 'dois') continue; // perguntas de conceito, não de senha
      const best = r.options.find((o) => o.id === r.correct)!;
      for (const o of r.options) expect(strength(best.text)).toBeGreaterThanOrEqual(strength(o.text));
    }
  });

  it('pilha tira do topo, fila tira da frente; tirar de vazio é erro', () => {
    expect(outputs({ mode: 'pilha', ops: ['A', 'B', '-', '-'] })).toEqual(['B', 'A']);
    expect(outputs({ mode: 'fila', ops: ['A', 'B', '-', '-'] })).toEqual(['A', 'B']);
    expect(outputs({ mode: 'pilha', ops: ['-'] })).toBeNull();
    expect(pushed({ ops: ['A', '-', 'B'] })).toEqual(['A', 'B']);
    for (const p of stackLevels.flatMap((l) => l.puzzles)) expect(outputs(p)?.length).toBeGreaterThanOrEqual(2);
  });

  it('fluxograma: todo desafio chega a um fim seguindo as respostas', () => {
    for (const chart of flowLevels.flatMap((l) => l.charts)) {
      const path = flowPath(chart);
      expect(path?.at(-1)?.kind).toBe('end');
      expect(path?.some((n) => n.kind === 'decision')).toBe(true);
    }
  });

  it('pixels: marca as casas diferentes do código', () => {
    expect(wrongCells(['010', '111'], [[false, true, false], [true, true, true]])).toEqual([]);
    expect(wrongCells(['010'], [[true, true, false]])).toEqual([[0, 0]]);
    for (const art of pixelLevels.flatMap((l) => l.arts)) expect(new Set(art.rows.map((r) => r.length)).size).toBe(1);
  });

  it('terminal: o caminho mais curto é um cd por pasta e o cat', () => {
    const task = terminalLevels[0].tasks[1];
    expect(bestCommands(task)).toBe(3);
    expect(childrenOf(task, 'fotos').map(nameOf)).toEqual(['2024', '2025']);
  });

  it('árvore de busca: menor à esquerda, maior à direita, no máximo 4 níveis', () => {
    const tree = build([50, 30, 70]);
    expect(route(tree, 60).map((s) => [s.node.value, s.left])).toEqual([
      [50, false],
      [70, true],
    ]);
    expect(layout(insertValue(tree, 60)).map((n) => n.value)).toEqual([30, 50, 60, 70]);
    for (const r of bstLevels.flatMap((l) => l.rounds)) expect(depth(build([...r.tree, ...r.insert]))).toBeLessThanOrEqual(4);
  });

  it('máquina de estados: o estado pedido sempre dá para alcançar', () => {
    const porta = statesLevels[0].machines[0];
    expect(step(porta, 'trancada', 'Empurrar')).toBeNull();
    expect(shortest(porta)).toBe(2);
    expect(eventsOf(porta)).toEqual(['Girar a chave', 'Empurrar', 'Fechar']);
    for (const m of statesLevels.flatMap((l) => l.machines)) expect(shortest(m)).not.toBeNull();
  });
});

describe('telas dos jogos novos', () => {
  it('Cofre de Senhas: erra, vê a dica de novo e passa a fase', async () => {
    await wrap(<PasswordGame />);
    await press('game-start');
    const rounds = passwordLevels[0].rounds;
    await press('password-option-a');
    expect(screen.getByTestId('game-feedback')).toBeTruthy();
    await next();
    for (const [i, r] of rounds.entries()) {
      await press(`password-option-${r.correct}`);
      if (i < rounds.length - 1) await next();
    }
    expect(useProgress.getState().gameLevels.password?.tamanho).toBeDefined();
  });

  it('Golpe ou Não?: decide, e ao acertar mostra as pistas', async () => {
    await wrap(<PhishingGame />);
    await press('game-start');
    const msgs = phishingLevels[0].messages;
    for (const [i, m] of msgs.entries()) {
      await press(m.scam ? 'phishing-scam' : 'phishing-safe');
      expect(screen.getByTestId('phishing-clues')).toBeTruthy();
      if (i < msgs.length - 1) await next();
    }
    expect(useProgress.getState().gameLevels.phishing?.pressa).toBeDefined();
  });

  it('Pilha e Fila: tocar fora de ordem é erro; na ordem certa, resolve', async () => {
    await wrap(<StackGame />);
    await press('game-start');
    const puzzles = stackLevels[0].puzzles;
    await press('stack-item-A'); // na pilha, o A sai por último
    await next();
    for (const [i, p] of puzzles.entries()) {
      for (const item of outputs(p)!) await press(`stack-item-${item}`);
      if (i < puzzles.length - 1) await next();
    }
    expect(useProgress.getState().gameLevels.stack?.pilha).toBeDefined();
  });

  it('Siga o Fluxograma: responde cada losango até o fim', async () => {
    await wrap(<FlowGame />);
    await press('game-start');
    const charts = flowLevels[0].charts;
    for (const [i, chart] of charts.entries()) {
      for (const node of flowPath(chart)!.filter((n) => n.kind === 'decision')) await press(node.answer ? 'flow-yes' : 'flow-no');
      if (i < charts.length - 1) await next();
    }
    expect(useProgress.getState().gameLevels.flow?.decidir).toBeDefined();
  });

  it('Pixel a Pixel: confere e marca o que está diferente', async () => {
    await wrap(<PixelsGame />);
    await press('game-start');
    await press('pixels-check'); // grade vazia: errado
    await next();
    const arts = pixelLevels[0].arts;
    for (const [i, art] of arts.entries()) {
      for (const [r, row] of art.rows.entries()) for (const [col, bit] of Array.from(row).entries()) if (bit === '1') await press(`pixel-${r}-${col}`);
      await press('pixels-check');
      if (i < arts.length - 1) await next();
    }
    expect(useProgress.getState().gameLevels.pixels?.formas).toBeDefined();
  });

  it('Caça ao Arquivo: ls, cd e cat até abrir o arquivo', async () => {
    await wrap(<TerminalGame />);
    await press('game-start');
    const tasks = terminalLevels[0].tasks;
    for (const [i, task] of tasks.entries()) {
      const file = task.files.find((f) => f.name === task.target)!;
      for (const folder of file.folder ? file.folder.split('/') : []) await press(`terminal-cd-${folder}`);
      await press('terminal-ls');
      await press(`terminal-cat-${task.target}`);
      if (i < tasks.length - 1) await next();
    }
    expect(useProgress.getState().gameLevels.terminal?.pastas).toBeDefined();
  });

  it('Que Tipo É?: um valor por vez', async () => {
    await wrap(<TypesGame />);
    await press('game-start');
    const rounds = typesLevels[0].rounds;
    for (const [i, r] of rounds.entries()) {
      for (const v of r.values) await press(`types-${v.type}`);
      if (i < rounds.length - 1) await next();
    }
    expect(useProgress.getState().gameLevels.types?.basicos).toBeDefined();
  });

  it('Árvore de Busca: esquerda ou direita em cada nó', async () => {
    await wrap(<BstGame />);
    await press('game-start');
    const rounds = bstLevels[0].rounds;
    for (const [i, r] of rounds.entries()) {
      let tree = build(r.tree);
      for (const value of r.insert) {
        for (const s of route(tree, value)) await press(s.left ? 'bst-left' : 'bst-right');
        tree = insertValue(tree, value);
      }
      if (i < rounds.length - 1) await next();
    }
    expect(useProgress.getState().gameLevels.bst?.raiz).toBeDefined();
  });

  it('Máquina de Estados: evento que não vale não muda nada', async () => {
    await wrap(<StatesGame />);
    await press('game-start');
    await press('event-Empurrar'); // porta trancada: nada acontece
    expect(screen.getByTestId('states-note')).toHaveTextContent(/Nada acontece/);
    await press('event-Girar a chave');
    await press('event-Empurrar');
    expect(screen.getByTestId('game-feedback')).toBeTruthy();
  });
});
