import { act, fireEvent, render, screen } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { concepts } from '@/content/concepts';
import { natalGames } from '@/content/games';
import {
  biscoitosLevels,
  esteiraLevels,
  fabricaLevels,
  golpeLevels,
  listaLevels,
  meiasLevels,
  piscaLevels,
  prateleiraLevels,
  rotaLevels,
  sacoLevels,
  sueterLevels,
  trenoLevels,
} from '@/content/natal';
import { claimText, culprits, liarsRule, liesIf } from '@/domain/games/natal/biscoitos';
import { beltLines, route } from '@/domain/games/natal/esteira';
import { applyOp, findOps, opLabel, output } from '@/domain/games/natal/fabrica';
import { isScam, parseLink, validOfficial } from '@/domain/games/natal/golpe';
import { findFilter, select, sqlText } from '@/domain/games/natal/lista';
import { execute, finalValues } from '@/domain/games/natal/meias';
import { lit, pattern, ruleText, samePattern } from '@/domain/games/natal/pisca';
import { finalShelf, runList } from '@/domain/games/natal/prateleira';
import { bestTour, nextStops, pathKm } from '@/domain/games/natal/rota';
import { bestPick, greedyPick, total } from '@/domain/games/natal/saco';
import { decodeRow, encodeRow, savings } from '@/domain/games/natal/sueter';
import { fly } from '@/domain/games/natal/treno';
import { useProfile } from '@/store/profile';
import { useProgress } from '@/store/progress';
import { ThemeProvider } from '@/theme/ThemeProvider';

import BiscoitosGame from '@/app/game/natal-biscoitos';
import EsteiraGame from '@/app/game/natal-esteira';
import FabricaGame from '@/app/game/natal-fabrica';
import GolpeGame from '@/app/game/natal-golpe';
import ListaGame from '@/app/game/natal-lista';
import MeiasGame from '@/app/game/natal-meias';
import PiscaGame from '@/app/game/natal-pisca';
import PrateleiraGame from '@/app/game/natal-prateleira';
import RotaGame from '@/app/game/natal-rota';
import SacoGame from '@/app/game/natal-saco';
import SueterGame from '@/app/game/natal-sueter';
import TrenoGame from '@/app/game/natal-treno';
import GamesScreen from '@/app/games';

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
async function pressTimes(id: string, n: number) {
  for (let i = 0; i < n; i++) await press(id);
}

/** Avança as animações (um passo por vez: cada passo agenda o próximo). */
async function flush(steps: number, ms = 300) {
  for (let i = 0; i < steps; i++) {
    await act(async () => {
      jest.advanceTimersByTime(ms);
    });
  }
}

beforeEach(() => {
  useProgress.getState().reset();
  useProfile.setState({ ageGroup: null });
  jest.clearAllMocks();
});

const allLevels = [
  ...trenoLevels,
  ...fabricaLevels,
  ...piscaLevels,
  ...listaLevels,
  ...rotaLevels,
  ...meiasLevels,
  ...esteiraLevels,
  ...prateleiraLevels,
  ...biscoitosLevels,
  ...golpeLevels,
  ...sueterLevels,
  ...sacoLevels,
];

describe('Especial de Natal', () => {
  it('são doze jogos e duas aventuras, todos jogáveis na temporada de Natal', () => {
    expect(natalGames).toHaveLength(14);
    expect(natalGames.filter((g) => g.adventure).map((g) => g.id)).toEqual(['natal-batalha', 'natal-defesa']);
    expect(natalGames.every((g) => g.status === 'available' && g.href && g.id.startsWith('natal-'))).toBe(true);
  });

  it('toda fase ensina um conceito que existe e tem pelo menos dois desafios', () => {
    for (const level of allLevels) {
      expect(concepts[level.conceptId]).toBeDefined();
      const items = Object.values(level).find((v) => Array.isArray(v) && v.length > 0 && typeof v[0] === 'object' && 'id' in v[0]);
      expect((items as unknown[]).length).toBeGreaterThanOrEqual(2);
    }
  });
});

describe('regras dos jogos de Natal', () => {
  it('Trenó: as soluções entregam em todas as chaminés; bater e sair do mapa falham', () => {
    for (const m of trenoLevels.flatMap((l) => l.maps)) {
      expect(fly(m, m.solution).outcome).toBe('ok');
      expect(m.solution.blocks.length).toBeLessThanOrEqual(m.maxBlocks);
    }
    const map = trenoLevels[0].maps[0];
    expect(fly(map, { blocks: [{ cmd: 'frente', times: 9 }], repeat: 1 }).outcome).toBe('out');
    expect(fly(map, { blocks: [{ cmd: 'entregar', times: 1 }], repeat: 1 }).outcome).toBe('miss');
    const quadrado = trenoLevels[1].maps[0];
    expect(fly(quadrado, { blocks: [{ cmd: 'frente', times: 1 }, { cmd: 'direita', times: 1 }, { cmd: 'frente', times: 1 }], repeat: 1 }).outcome).toBe(
      'crash',
    );
  });

  it('Fábrica: peças, divisão exata e montagem encontrada', () => {
    expect(applyOp('x3', 4)).toBe(12);
    expect(applyOp('/2', 5)).toBeNull();
    expect(output(['+2', 'x3'], 1)).toBe(9);
    expect(output(['x3', '+2'], 1)).toBe(5);
    expect(opLabel('x2')).toBe('×2');
    for (const m of fabricaLevels.flatMap((l) => l.machines)) expect(findOps(m.palette, m.slots, m.examples)).not.toBeNull();
  });

  it('Pisca-pisca: resto da divisão e padrões', () => {
    expect(lit({ every: 3, offset: 1 }, 4)).toBe(true);
    expect(pattern({ every: 2, offset: 1 }, 4)).toEqual([false, true, false, true]);
    expect(samePattern({ every: 1, offset: 0 }, { every: 1, offset: 0 }, 6)).toBe(true);
    expect(ruleText({ every: 1, offset: 0 })).toBe('sempre');
    expect(ruleText({ every: 3, offset: 2 })).toBe('passo % 3 == 2');
  });

  it('Lista: o filtro devolve as linhas e vira SQL', () => {
    const table = listaLevels[0].table;
    expect(select(table.rows, [{ col: 'idade', op: '<', value: 8 }], 'AND').sort()).toEqual(['ana', 'caio', 'enzo']);
    expect(sqlText(table, [{ col: 'cidade', op: '=', value: 'Recife' }], 'AND')).toBe("SELECT nome FROM criancas WHERE cidade = 'Recife';");
    for (const level of listaLevels) for (const q of level.queries) expect(findFilter(level.table, q.target, q.maxConds)).not.toBeNull();
    expect(findFilter(table, ['ana', 'bruno'], 1)).toBeNull();
  });

  it('Rota: a explicação mostra a volta mais curta de verdade', () => {
    for (const m of rotaLevels.flatMap((l) => l.maps)) {
      const best = bestTour(m)!;
      expect(m.explanation).toContain(`${best.km} km`);
    }
    const map = rotaLevels[0].maps[0];
    expect(pathKm(map, ['polo', 'ana', 'beto'])).toBe(10);
    expect(nextStops(map, ['polo', 'ana', 'beto', 'cris'])).toEqual(['polo']);
  });

  it('Meias: atribuição, cópia, troca e precedência como no Python', () => {
    expect(finalValues(['a = 2 + 3 * 2'])).toEqual({ a: 8 });
    expect(finalValues(['a = 6', 'b = 2', 'a, b = b, a'])).toEqual({ a: 2, b: 6 });
    expect(finalValues(['a = 6', 'b = 2', 'a = b', 'b = a'])).toEqual({ a: 2, b: 2 });
    expect(finalValues(['a = 1', 'a *= 3', 'a -= 1'])).toEqual({ a: 2 });
    expect(execute(['a = b + 1']).error).toMatch(/b ainda não existe/);
    expect(execute(['a = 1 +']).error).not.toBeNull();
    for (const p of meiasLevels.flatMap((l) => l.programs)) expect(execute(p.lines).error).toBeNull();
  });

  it('Esteira: a primeira regra verdadeira manda', () => {
    const belt = esteiraLevels[0].belts[2];
    const grandeFragil = belt.gifts[0];
    expect(route(belt, grandeFragil)).toEqual({ to: 'laco', rule: 0 });
    expect(route(belt, belt.gifts[1]).to).toBe('deposito');
    expect(beltLines(belt)[0]).toBe('se fragil == sim:');
    expect(beltLines(esteiraLevels[1].belts[0])[0]).toBe('se cor == "vermelho" e peso <= 4:');
  });

  it('Prateleira: append, insert, pop, remove, posições negativas e reverse', () => {
    expect(finalShelf(['x = ["urso", "bola"]', 'x.insert(1, "trem")', 'x[-1] = "pipa"'])).toEqual(['urso', 'trem', 'pipa']);
    expect(finalShelf(['x = ["urso", "bola", "trem"]', 'x.reverse()', 'x.pop(0)'])).toEqual(['bola', 'urso']);
    expect(runList(['x = ["urso"]', 'x.remove("bola")']).error).toMatch(/não está na lista/);
    expect(runList(['x = ["urso"]', 'x.pop(3)']).error).toMatch(/não existe/);
    for (const p of prateleiraLevels.flatMap((l) => l.programs)) {
      const end = finalShelf(p.lines);
      expect(end.length).toBeGreaterThan(0);
      for (const toy of end) expect(p.box).toContain(toy);
    }
  });

  it('Biscoitos: cada mistério tem um culpado só e as frases soam naturais', () => {
    for (const m of biscoitosLevels.flatMap((l) => l.mysteries)) expect(culprits(m)).toHaveLength(1);
    const m = biscoitosLevels[0].mysteries[1];
    expect(culprits(m)).toEqual(['faisca']);
    expect(liesIf(m, 'pipoca')).toBe(2);
    expect(claimText({ not: 'faisca' }, 'faisca', { faisca: 'Faísca' })).toBe('Não fui eu.');
    expect(claimText({ and: [{ not: 'a' }, { is: 'b' }] }, 'a', { a: 'A', b: 'Bia' })).toBe('Não fui eu e foi Bia.');
    expect(liarsRule(2, 3)).toBe('Só um diz a verdade.');
  });

  it('Golpe: o dono é o nome antes do final', () => {
    expect(parseLink('https://lojaspinheiro.com.br.natal-ofertas.shop/tv')?.domain).toBe('natal-ofertas.shop');
    expect(parseLink('https://app.bancoaurora.com.br/fatura')?.domain).toBe('bancoaurora.com.br');
    expect(parseLink('https://entregaspolo.com.br-rastreio.top/pagar')?.domain).toBe('br-rastreio.top');
    expect(parseLink('ftp://x.com')).toBeNull();
    expect(validOfficial('loja.com.br')).toBe(true);
    expect(validOfficial('www.loja.com.br')).toBe(false);
    const scams = golpeLevels.flatMap((l) => l.cases).map((k) => isScam(k));
    expect(scams).toContain(true);
    expect(scams).toContain(false);
  });

  it('Suéter: o código compactado vai e volta', () => {
    expect(decodeRow('2B 1V')).toEqual(['B', 'B', 'V']);
    expect(decodeRow('2X')).toBeNull();
    expect(encodeRow(['V', 'V', 'B', 'V'])).toBe('2V 1B 1V');
    for (const s of sueterLevels.flatMap((l) => l.sweaters)) {
      for (const row of s.rows) expect(encodeRow(decodeRow(row)!)).toBe(row);
    }
    expect(savings(['8V'])).toEqual({ raw: 8, packed: 2 });
  });

  it('Saco: a melhor escolha vence o jeito guloso', () => {
    const sack = sacoLevels[0].sacks[0];
    const best = bestPick(sack);
    expect(best.joy).toBe(15);
    expect(total(sack.gifts, greedyPick(sack)).joy).toBe(14);
    for (const s of sacoLevels.flatMap((l) => l.sacks)) expect(s.explanation).toContain(String(bestPick(s).joy));
  });
});

describe('telas', () => {
  it('Trenó Programado: o laço entrega nas chaminés; faltar chaminé mostra o erro', async () => {
    jest.useFakeTimers();
    try {
      await wrap(<TrenoGame />);
      await press('game-start');
      // Frente ×3 sem entregar: o voo termina e faltam chaminés.
      await press('treno-add-frente');
      await pressTimes('treno-times-0-plus', 2);
      await press('treno-run');
      await flush(5);
      expect(screen.getByText('Faltaram chaminés')).toBeTruthy();
      await press('game-feedback-action');
      // A solução do mapa: Frente ×2, Entregar, repetir tudo 2 vezes.
      await press('treno-times-0-minus');
      await press('treno-add-entregar');
      await press('treno-repeat-plus');
      expect(screen.getByTestId('treno-count')).toHaveTextContent('2 de 2 blocos');
      await press('treno-run');
      await flush(8);
      expect(screen.getByText(/Todas as chaminés com presente!/)).toBeTruthy();
      expect(screen.getByTestId('treno-delivered')).toHaveTextContent('Chaminés: 2 de 2');
    } finally {
      jest.useRealTimers();
    }
  });

  it('Fábrica do Duende: peça errada trava; ×2 funciona', async () => {
    await wrap(<FabricaGame />);
    await press('game-start');
    await press('fabrica-op-+2');
    await press('fabrica-run');
    expect(screen.getByText('Alguma saída não bateu')).toBeTruthy();
    await press('game-feedback-action');
    await press('fabrica-slot-0');
    await press('fabrica-op-x2');
    await press('fabrica-run');
    expect(screen.getByText('A máquina funciona!')).toBeTruthy();
    expect(screen.getByTestId('fabrica-out-0')).toHaveTextContent('6');
  });

  it('Pisca-pisca: escolher a regra de cada lâmpada', async () => {
    jest.useFakeTimers();
    try {
      await wrap(<PiscaGame />);
      await press('game-start');
      await press('pisca-l1-2-1');
      await press('pisca-l2-2-1');
      await press('pisca-check');
      expect(screen.getByText('Alguma lâmpada piscou diferente')).toBeTruthy();
      await press('game-feedback-action');
      await press('pisca-l1-2-0');
      await press('pisca-check');
      expect(screen.getByText('Pisca-pisca programado!')).toBeTruthy();
    } finally {
      jest.useRealTimers();
    }
  });

  it('Lista do Bom Velhinho: montar o WHERE e rodar', async () => {
    await wrap(<ListaGame />);
    await press('game-start');
    await press('lista-0-col-cidade');
    await press('lista-0-op-=');
    await press('lista-0-val-Recife');
    expect(screen.getByTestId('lista-sql')).toHaveTextContent(/SELECT nome FROM criancas WHERE cidade = 'Recife';/);
    await press('lista-run');
    expect(screen.getByText('Consulta certinha!')).toBeTruthy();
  });

  it('Rota da Noite de Natal: volta longa pede outra; a mais curta vence', async () => {
    await wrap(<RotaGame />);
    await press('game-start');
    for (const id of ['beto', 'ana', 'cris', 'polo']) await press(`rota-node-${id}`);
    expect(screen.getByText('Dá para economizar')).toBeTruthy();
    await press('game-feedback-action');
    for (const id of ['ana', 'beto', 'cris', 'polo']) await press(`rota-node-${id}`);
    expect(screen.getByText('A rota mais curta!')).toBeTruthy();
    expect(screen.getByTestId('rota-km')).toHaveTextContent(/Polo Norte → Ana → Beto → Cris → Polo Norte · 18 km/);
  });

  it('Meias na Lareira: pôr os doces certos em cada meia', async () => {
    await wrap(<MeiasGame />);
    await press('game-start');
    await pressTimes('meias-ana-plus', 5);
    await pressTimes('meias-leo-plus', 3);
    await press('meias-check');
    expect(screen.getByText('Alguma meia não bate')).toBeTruthy();
    await press('game-feedback-action');
    await pressTimes('meias-leo-plus', 2);
    await press('meias-check');
    expect(screen.getByText('Meias certinhas!')).toBeTruthy();
  });

  it('Esteira de Presentes: saída errada mostra a regra; certas esvaziam a esteira', async () => {
    await wrap(<EsteiraGame />);
    await press('game-start');
    await press('esteira-to-deposito');
    expect(screen.getByText('Saída errada')).toBeTruthy();
    expect(screen.getByText(/cumpre a regra "senão" e vai para Trenó/)).toBeTruthy();
    await press('game-feedback-action');
    for (const to of ['treno', 'deposito', 'treno', 'deposito']) await press(`esteira-to-${to}`);
    expect(screen.getByText('Todos os presentes no lugar!')).toBeTruthy();
  });

  it('Prateleira de Brinquedos: arrumar a lista final', async () => {
    await wrap(<PrateleiraGame />);
    await press('game-start');
    for (const toy of ['urso', 'bola', 'trem']) await press(`prateleira-toy-${toy}`);
    await press('prateleira-check');
    expect(screen.getByText('Prateleira arrumada!')).toBeTruthy();
  });

  it('Quem Comeu os Biscoitos?: acusar errado conta as mentiras', async () => {
    await wrap(<BiscoitosGame />);
    await press('game-start');
    expect(screen.getByTestId('biscoitos-rule')).toHaveTextContent('Todos estão dizendo a verdade.');
    await press('biscoitos-pipoca');
    expect(screen.getByText('A conta de mentiras não fecha')).toBeTruthy();
    expect(screen.getByText(/Se fosse Pipoca, 1 frase seria mentira/)).toBeTruthy();
    await press('game-feedback-action');
    await press('biscoitos-faisca');
    expect(screen.getByText('Mistério resolvido!')).toBeTruthy();
  });

  it('Promoção ou Golpe?: achar o dono do link e decidir', async () => {
    await wrap(<GolpeGame />);
    await press('game-start');
    await press('golpe-label-0');
    expect(screen.getByText('Não é esse pedaço')).toBeTruthy();
    await press('game-feedback-action');
    await press('golpe-label-3');
    expect(screen.getByTestId('golpe-owner')).toHaveTextContent(/Dono: natal-ofertas\.shop/);
    await press('golpe-scam');
    expect(screen.getByText('Bem visto!')).toBeTruthy();
  });

  it('Suéter Pixelado: o balde pinta a linha e os pontos acertam os detalhes', async () => {
    await wrap(<SueterGame />);
    await press('game-start');
    for (const r of [1, 2, 3, 4]) await press(`sueter-fill-${r}`);
    await press('sueter-check');
    expect(screen.getByText('Alguns pontos estão diferentes')).toBeTruthy();
    await press('game-feedback-action');
    await press('sueter-yarn-D');
    for (const r of [0, 2, 3]) await press(`sueter-${r}-2`);
    await press('sueter-check');
    expect(screen.getByText(/Suéter tricotado!/)).toBeTruthy();
  });

  it('Saco do Noel: o guloso perde; a melhor combinação vence', async () => {
    await wrap(<SacoGame />);
    await press('game-start');
    await press('saco-gift-g1');
    await press('saco-gift-g2');
    expect(screen.getByTestId('saco-weight')).toHaveTextContent('10 de 10 kg');
    await press('saco-close');
    expect(screen.getByText('Dá para mais alegria')).toBeTruthy();
    await press('game-feedback-action');
    await press('saco-gift-g1');
    await press('saco-gift-g3');
    await press('saco-gift-g4');
    expect(screen.getByTestId('saco-joy')).toHaveTextContent('15 de alegria');
    await press('saco-close');
    expect(screen.getByText('Saco perfeito!')).toBeTruthy();
  });
});

describe('hub de jogos', () => {
  it('mostra o Especial de Natal à parte e o filtro só com os jogos de Natal', async () => {
    await wrap(<GamesScreen />);
    expect(screen.getByTestId('natal-banner')).toHaveTextContent(/14 jogos novos para pensar/);
    expect(screen.getByTestId('games-adventures')).toBeTruthy();
    expect(screen.getByTestId('game-tile-natal-batalha')).toBeTruthy();
    expect(screen.getByTestId('game-tile-natal-treno')).toBeTruthy();
    expect(screen.getByTestId('games-progress')).toHaveTextContent(/de \d+ fases/);
    await fireEvent.press(screen.getByText('Natal'));
    expect(screen.queryByTestId('game-tile-algorithm')).toBeNull();
    expect(screen.getByTestId('game-tile-natal-saco')).toBeTruthy();
    await fireEvent.press(screen.getByText('Lógica'));
    expect(screen.queryByTestId('game-tile-natal-treno')).toBeNull();
    expect(screen.getByTestId('game-tile-algorithm')).toBeTruthy();
  });
});
