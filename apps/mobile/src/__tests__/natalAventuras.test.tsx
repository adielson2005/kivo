import { act, fireEvent, render, screen } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import BatalhaGame from '@/app/game/natal-batalha';
import DefesaGame from '@/app/game/natal-defesa';
import { concepts } from '@/content/concepts';
import { gameById } from '@/content/games';
import { batalhaLevels, defesaLevels } from '@/content/natal';
import { contentProblems } from '@/content/schema';
import {
  type BattleState,
  canUse,
  castSkill,
  cryptoTargets,
  endTurn,
  ENEMY_INFO,
  eventText,
  intentOf,
  startBattle,
  turnsToOpen,
} from '@/domain/games/natal/batalha';
import { botBattle } from '@/domain/games/natal/batalhaBot';
import {
  ammoFor,
  build,
  type DefenseLevel,
  FOE_INFO,
  mapProblem,
  pulse,
  type Rule,
  ruleCode,
  runWave,
  type Sim,
  startDefense,
  startWave,
  tick,
} from '@/domain/games/natal/defesa';
import { useProgress } from '@/store/progress';
import { ThemeProvider } from '@/theme/ThemeProvider';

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

const chapter = (id: string) => batalhaLevels.find((l) => l.id === id)!;
const fight = (levelId: string, battleId: string): BattleState => {
  const l = chapter(levelId);
  return startBattle(l, l.battles.find((b) => b.id === battleId)!);
};

describe('Kivo e o Vírus da Nevasca: as regras', () => {
  it('é uma aventura de Natal, com conceitos que existem e fases válidas', () => {
    const info = gameById('natal-batalha');
    expect(info.season).toBe('natal');
    expect(info.adventure).toBe(true);
    for (const l of batalhaLevels) {
      expect(concepts[l.conceptId as keyof typeof concepts]).toBeTruthy();
      expect(contentProblems('game_level', `natal-batalha:${l.id}`, l as never)).toEqual([]);
    }
    // A história fecha: o último capítulo tem o chefe, com a cena final.
    const last = batalhaLevels.at(-1)!.battles.at(-1)!;
    expect(last.enemies).toEqual(['glitch']);
    expect(last.outro.length).toBeGreaterThanOrEqual(3);
  });

  it('antivírus causa o dobro em vírus; disfarçado não sofre dano', () => {
    let s = fight('pane-na-oficina', 'primeiro-verme');
    s = castSkill(s, 'antivirus', 'e0').state;
    expect(s.outcome).toBe('won');

    let p = fight('correio-dos-elfos', 'carteiro-estranho');
    const hit = castSkill(p, 'raio', 'e0');
    expect(hit.steps.map((x) => x.event.type)).toContain('immune');
    expect(hit.state.enemies[0]!.hp).toBe(ENEMY_INFO.impostor.hp);
    p = castSkill(p, 'checar', 'e0').state;
    expect(p.enemies[0]!.hidden).toBe(false);
    expect(p.enemies[0]!.hp).toBe(ENEMY_INFO.impostor.hp - 1);
  });

  it('o impostor rouba energia sem 2FA; com 2FA, não', () => {
    const s = fight('correio-dos-elfos', 'carteiro-estranho');
    expect(intentOf(s.enemies[0]!).kind).toBe('senha');
    expect(endTurn(s).state.kivo.energy).toBe(1);
    const guarded = castSkill(s, 'doisfatores').state;
    const after = endTurn(guarded);
    expect(after.state.kivo.energy).toBe(3);
    expect(after.steps.map((x) => x.event.type)).toContain('guarded');
  });

  it('firewall bloqueia o que vem pela rede', () => {
    const s = fight('pane-na-oficina', 'avalanche');
    expect(endTurn(s).state.kivo.hp).toBe(24 - 6);
    const safe = endTurn(castSkill(s, 'firewall').state);
    expect(safe.state.kivo.hp).toBe(24);
    expect(safe.steps.filter((x) => x.event.type === 'blocked')).toHaveLength(3);
  });

  it('o presente misterioso abre no terceiro turno e solta dois vermes, se ninguém escanear', () => {
    let s = fight('presentes-suspeitos', 'presente-misterioso');
    expect(turnsToOpen(s.enemies[0]!)).toBe(3);
    s = endTurn(endTurn(s).state).state;
    expect(turnsToOpen(s.enemies[0]!)).toBe(1);
    s = endTurn(s).state;
    expect(s.enemies.map((e) => e.kind)).toEqual(['verme', 'verme']);
    // Escaneando, ele aparece e cai com um antivírus.
    let ok = fight('presentes-suspeitos', 'presente-misterioso');
    ok = castSkill(ok, 'escanear').state;
    ok = castSkill(ok, 'antivirus', 'e0').state;
    expect(ok.outcome).toBe('won');
  });

  it('ransomware tranca as duas mais caras; o backup destrava (uma vez só)', () => {
    let s = fight('sala-dos-servidores', 'barao-glitch');
    expect(cryptoTargets(s)).toEqual(['antivirus', 'raio']);
    s = endTurn(s).state;
    expect(s.kivo.locked).toEqual(['antivirus', 'raio']);
    expect(canUse(s, 'antivirus')).toBe(false);
    s = castSkill(s, 'backup').state;
    expect(s.kivo.locked).toEqual([]);
    expect(canUse(s, 'backup')).toBe(false);
  });

  it('o Barão ganha armadura de gelo na segunda fase', () => {
    let s = fight('sala-dos-servidores', 'barao-glitch');
    s = { ...s, kivo: { ...s.kivo, energy: 99 } };
    for (let i = 0; i < 3; i++) s = castSkill(s, 'antivirus', 'e0').state;
    const r = castSkill(s, 'antivirus', 'e0');
    const boss = r.state.enemies[0]!;
    expect(boss.phase).toBe(1);
    expect(boss.shield).toBe(8);
    expect(eventText(r.steps.at(-1)!.event, r.state)).toMatch(/armadura de gelo/);
  });

  it('toda luta tem saída com a estratégia certa; só atacar perde as difíceis', () => {
    for (const l of batalhaLevels) {
      for (const b of l.battles) {
        const end = botBattle(startBattle(l, b));
        expect({ battle: b.id, outcome: end.outcome }).toEqual({ battle: b.id, outcome: 'won' });
      }
    }
    const naive = (s0: BattleState) => {
      let s = s0;
      for (let turn = 0; turn < 40 && s.outcome === 'playing'; turn++) {
        for (let k = 0; k < 6; k++) {
          const t = s.enemies[0];
          if (!t) break;
          if (canUse(s, 'antivirus')) s = castSkill(s, 'antivirus', t.uid).state;
          else if (canUse(s, 'raio')) s = castSkill(s, 'raio', t.uid).state;
          else break;
        }
        if (s.outcome === 'playing') s = endTurn(s).state;
      }
      return s.outcome;
    };
    expect(naive(fight('correio-dos-elfos', 'carteiro-estranho'))).toBe('lost');
    expect(naive(fight('sala-dos-servidores', 'barao-glitch'))).toBe('lost');
  });
});

const R = (target: Rule['target'], cond: Rule['cond'], then: Rule['then'], otherwise: Rule['else']): Rule => ({
  target,
  cond,
  then,
  else: otherwise,
});

function defend(level: DefenseLevel, plan: { slot: number; rule: Rule }[], usePulse = true): Sim {
  let s = startDefense(level);
  for (let w = 0; w < level.waves.length && (s.status === 'planning' || s.status === 'running'); w++) {
    for (const p of plan) s = build(s, p.slot, p.rule);
    s = startWave(s, level);
    for (let i = 0; i < 800 && s.status === 'running'; i++) {
      if (usePulse && s.pulseReady && (s.foes.length >= 4 || s.foes.some((f) => f.pos >= level.map.path.length - 3))) s = pulse(s).sim;
      s = tick(s, level).sim;
    }
  }
  return s;
}

const smart = R('primeiro', 'blindado', 'chocolate', 'bola');
const PLANS: Record<string, { slot: number; rule: Rule }[]> = {
  'trilha-da-floresta': [
    { slot: 0, rule: R('primeiro', 'rapido', 'sino', 'bola') },
    { slot: 2, rule: R('primeiro', 'rapido', 'bola', 'bola') },
    { slot: 1, rule: R('primeiro', 'rapido', 'bola', 'bola') },
  ],
  'ponte-congelada': [1, 2, 0, 3].map((slot) => ({ slot, rule: smart })),
  'portao-da-vila': [
    { slot: 1, rule: smart },
    { slot: 0, rule: R('fraco', 'blindado', 'chocolate', 'bola') },
    { slot: 3, rule: smart },
    { slot: 2, rule: R('primeiro', 'rapido', 'sino', 'bola') },
    { slot: 5, rule: smart },
  ],
  'colosso-de-gelo': [
    { slot: 3, rule: smart },
    { slot: 2, rule: smart },
    { slot: 0, rule: smart },
    { slot: 4, rule: smart },
    { slot: 1, rule: R('primeiro', 'chefe', 'sino', 'bola') },
    { slot: 5, rule: smart },
  ],
};

describe('Cerco à Vila do Noel: as regras', () => {
  it('é uma aventura de Natal com mapas e fases válidos', () => {
    expect(gameById('natal-defesa').adventure).toBe(true);
    for (const l of defesaLevels) {
      expect(mapProblem(l.map)).toBeNull();
      expect(concepts[l.conceptId as keyof typeof concepts]).toBeTruthy();
      expect(contentProblems('game_level', `natal-defesa:${l.id}`, l as never)).toEqual([]);
    }
    expect(defesaLevels.at(-1)!.waves.at(-1)).toContain('colosso');
  });

  it('o SE/SENÃO escolhe a munição; bola de neve não fere blindado', () => {
    const rule = R('primeiro', 'blindado', 'chocolate', 'bola');
    expect(ammoFor(rule, 'blindado')).toBe('chocolate');
    expect(ammoFor(rule, 'pinguim')).toBe('bola');
    expect(ruleCode(rule)).toEqual([
      'alvo = o_primeiro(inimigos_perto)',
      'if alvo.blindado:',
      '    jogar_chocolate(alvo)',
      'else:',
      '    jogar_bola(alvo)',
    ]);
    const level: DefenseLevel = { ...defesaLevels[1]!, waves: [['blindado']] };
    let s = build(startDefense(level), 1, R('primeiro', 'blindado', 'bola', 'bola'));
    s = startWave(s, level);
    const r = runWave(s, level);
    expect(r.events.some((e) => e.type === 'noEffect')).toBe(true);
    expect(r.sim.lives).toBe(level.lives - 1);
  });

  it('o sino não congela o mesmo robô para sempre', () => {
    const level: DefenseLevel = { ...defesaLevels[0]!, waves: [['pinguim']] };
    let s = build(startDefense(level), 0, R('primeiro', 'rapido', 'sino', 'sino'));
    s = startWave(s, level);
    const r = runWave(s, level);
    expect(r.sim.status).toBe('won');
    expect(r.sim.foes).toHaveLength(0);
    expect(r.sim.lives).toBe(level.lives - 1);
  });

  it('cada fase tem saída com regras bem escritas; só bola de neve perde a partir da ponte', () => {
    for (const l of defesaLevels) {
      const end = defend(l, PLANS[l.id]!);
      expect({ level: l.id, status: end.status }).toEqual({ level: l.id, status: 'won' });
      if (l.id !== 'trilha-da-floresta') {
        const naive = defend(
          l,
          l.map.slots.map((_, slot) => ({ slot, rule: R('primeiro', l.conds[0]!, 'bola', 'bola') })),
        );
        expect({ level: l.id, status: naive.status }).toEqual({ level: l.id, status: 'lost' });
      }
    }
  });

  it('o Colosso, ferido pela metade, solta dois pinguins; o pulso vale uma vez por onda', () => {
    const level: DefenseLevel = { ...defesaLevels[3]!, waves: [['colosso']] };
    let s = startWave(startDefense(level), level);
    s = tick(s, level).sim;
    const boss = s.foes[0]!;
    s = { ...s, foes: [{ ...boss, hp: FOE_INFO.colosso.hp / 2 + 1 }] };
    const r = pulse(s);
    expect(r.events.map((e) => e.type)).toEqual(['pulse', 'split', 'spawn', 'spawn']);
    expect(r.sim.foes.filter((f) => f.kind === 'pinguim')).toHaveLength(2);
    expect(pulse(r.sim).events).toEqual([]);
  });
});

describe('as telas das aventuras', () => {
  it('Batalha: cena, luta com o antivírus, vitória e a cena depois', async () => {
    await wrap(<BatalhaGame />);
    await press('game-start');
    expect(screen.getByTestId('batalha-intro-line')).toHaveTextContent(/oficina parou/);
    await press('batalha-intro-skip');
    expect(screen.getByTestId('batalha-energy')).toBeTruthy();
    await press('batalha-skill-antivirus');
    expect(screen.getByTestId('batalha-outro-line')).toBeTruthy();
    await press('batalha-outro-skip');
    expect(screen.getByTestId('game-feedback')).toHaveTextContent(/Vitória!/);
  });

  it('Batalha: perder mostra a dica e dá para tentar de novo', async () => {
    await wrap(<BatalhaGame />);
    await press('game-start');
    await press('batalha-intro-skip');
    for (let i = 0; i < 20 && screen.queryAllByText(/sem bateria/).length === 0; i++) await press('batalha-end-turn');
    expect(screen.getByText('O Kivo ficou sem bateria')).toBeTruthy();
    await press('game-feedback-action');
    expect(screen.getByTestId('batalha-kivo-hp')).toHaveTextContent('24/24');
  });

  it('Defesa: construir, programar a torre e vencer as ondas', async () => {
    jest.useFakeTimers();
    await wrap(<DefesaGame />);
    await press('game-start');
    await press('defesa-intro-skip');
    await fireEvent(screen.getByTestId('defesa-board'), 'layout', { nativeEvent: { layout: { x: 0, y: 0, width: 322, height: 276 } } });
    expect(screen.getByTestId('defesa-wave-preview')).toBeTruthy();
    await press('defesa-slot-0');
    await press('defesa-build');
    expect(screen.getByTestId('defesa-code')).toHaveTextContent(/if alvo\.rapido:/);
    await press('defesa-then-sino');
    expect(screen.getByTestId('defesa-code')).toHaveTextContent(/tocar_sino/);
    await press('defesa-then-bola');
    await press('defesa-slot-1');
    await press('defesa-build');
    expect(screen.getByTestId('defesa-cookies')).toHaveTextContent('0');
    await press('defesa-start-wave');
    await press('defesa-skip');
    expect(screen.getByTestId('defesa-message')).toHaveTextContent(/Onda vencida/);
    await press('defesa-start-wave');
    await press('defesa-skip');
    expect(screen.getByTestId('defesa-outro-line')).toBeTruthy();
    await press('defesa-outro-skip');
    expect(screen.getByTestId('game-feedback')).toHaveTextContent(/Vila protegida!/);
    await act(async () => {
      jest.runOnlyPendingTimers();
    });
    jest.useRealTimers();
  });
});
