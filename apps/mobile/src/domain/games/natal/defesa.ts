import type { BaseLevel } from '../level';
import type { Line } from './batalha';

/**
 * Cerco à Vila do Noel (condições e algoritmos): defesa de torres em que a pessoa PROGRAMA
 * as torres. O exército de robôs de neve do Barão Glitch marcha pela trilha até o trenó. Cada
 * torre-elfo segue uma regra escrita pela pessoa:
 *
 *   mirar em: <o primeiro | o mais forte | o mais fraco>
 *   SE <o alvo é blindado | rápido | o chefe> ENTÃO <munição> SENÃO <munição>
 *
 * A bola de neve não fere blindados, o chocolate quente derrete a armadura mas demora a
 * recarregar e o sino das renas congela o alvo. Uma regra errada deixa o inimigo passar: é o
 * jeito de sentir, na prática, o que um SE/SENÃO e um critério de escolha fazem.
 *
 * A simulação anda em "passos" (ticks) e é determinística.
 */
export const COLS = 7;
export const ROWS = 6;
export type Cell = readonly [number, number];

export const FOES = ['boneco', 'pinguim', 'blindado', 'colosso'] as const;
export type FoeKind = (typeof FOES)[number];
export const AMMO = ['bola', 'chocolate', 'sino'] as const;
export type Ammo = (typeof AMMO)[number];
export const CONDS = ['blindado', 'rapido', 'chefe'] as const;
export type Cond = (typeof CONDS)[number];
export const PRIORITIES = ['primeiro', 'forte', 'fraco'] as const;
export type Priority = (typeof PRIORITIES)[number];

export type Rule = { target: Priority; cond: Cond; then: Ammo; else: Ammo };

export type FoeInfo = {
  name: string;
  hp: number;
  /** Anda uma casa a cada `every` passos. */
  every: number;
  armored: boolean;
  fast: boolean;
  boss: boolean;
  /** Biscoitos ganhos ao derrotar. */
  reward: number;
};

export const FOE_INFO: Record<FoeKind, FoeInfo> = {
  boneco: { name: 'Boneco-bô', hp: 6, every: 2, armored: false, fast: false, boss: false, reward: 2 },
  pinguim: { name: 'Pinguim Patinador', hp: 4, every: 1, armored: false, fast: true, boss: false, reward: 2 },
  blindado: { name: 'Boneco Blindado', hp: 10, every: 2, armored: true, fast: false, boss: false, reward: 3 },
  colosso: { name: 'Colosso de Gelo', hp: 44, every: 3, armored: true, fast: false, boss: true, reward: 0 },
};

export type AmmoInfo = { name: string; damage: number; reload: number; freeze: number; about: string };

export const AMMO_INFO: Record<Ammo, AmmoInfo> = {
  bola: { name: 'Bola de neve', damage: 1, reload: 1, freeze: 0, about: '1 de dano a cada passo. Não fere blindados.' },
  chocolate: { name: 'Chocolate quente', damage: 3, reload: 3, freeze: 0, about: '3 de dano, até em blindados. Recarrega em 3 passos.' },
  sino: {
    name: 'Sino da rena',
    damage: 0,
    reload: 3,
    freeze: 3,
    about: 'Congela o alvo por 3 passos (o chefe, por 1). Não congela de novo antes de ele andar.',
  },
};

export const COND_TEXT: Record<Cond, string> = { blindado: 'o alvo é blindado', rapido: 'o alvo é rápido', chefe: 'o alvo é o chefe' };
export const PRIORITY_TEXT: Record<Priority, string> = { primeiro: 'o primeiro da fila', forte: 'o mais forte', fraco: 'o mais fraco' };

export const TOWER_COST = 5;
export const SPAWN_GAP = 2;
export const WAVE_BONUS = 3;
export const PULSE_DAMAGE = 2;
export const MAX_LIVES = 7;
export const MAX_WAVES = 4;
export const MAX_WAVE_FOES = 12;
export const MIN_PATH = 6;
export const MAX_SLOTS = 8;
export const MAX_COOKIES = 40;

export type DefenseMap = { path: Cell[]; slots: Cell[] };

export type DefenseLevel = BaseLevel & {
  map: DefenseMap;
  cookies: number;
  lives: number;
  waves: FoeKind[][];
  /** O que a pessoa pode usar nas regras desta fase. */
  ammo: Ammo[];
  conds: Cond[];
  priorities: Priority[];
  intro: Line[];
  outro: Line[];
  hint: string;
  explanation: string;
};

export type Foe = {
  uid: string;
  kind: FoeKind;
  hp: number;
  maxHp: number;
  /** Casa da trilha. */
  pos: number;
  /** Passos até andar de novo. */
  wait: number;
  frozen: number;
  /** Acabou de descongelar: o sino não pega de novo até ele andar uma casa. */
  thawed: boolean;
  split: boolean;
};
export type Tower = { slot: number; rule: Rule; cooldown: number };

export type Sim = {
  tick: number;
  /** Onda atual (0 = primeira). */
  wave: number;
  status: 'planning' | 'running' | 'won' | 'lost';
  queue: FoeKind[];
  spawnIn: number;
  foes: Foe[];
  towers: Tower[];
  lives: number;
  cookies: number;
  pulseReady: boolean;
  nextUid: number;
};

export type SimEvent =
  | { type: 'shot'; slot: number; uid: string; ammo: Ammo; damage: number }
  | { type: 'noEffect'; slot: number; uid: string }
  | { type: 'freeze'; uid: string }
  | { type: 'defeat'; uid: string; kind: FoeKind; reward: number }
  | { type: 'escape'; uid: string; kind: FoeKind; lost: number }
  | { type: 'spawn'; uid: string; kind: FoeKind }
  | { type: 'split'; uid: string }
  | { type: 'pulse' }
  | { type: 'waveCleared'; wave: number; bonus: number }
  | { type: 'won' }
  | { type: 'lost' };

/* ---------- Mapa ---------- */

export const inGrid = ([c, r]: Cell) => c >= 0 && c < COLS && r >= 0 && r < ROWS;
export const sameCell = (a: Cell, b: Cell) => a[0] === b[0] && a[1] === b[1];
const chebyshev = (a: Cell, b: Cell) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
export const inRange = (slot: Cell, at: Cell) => chebyshev(slot, at) <= 1;

/** O mapa é válido? Trilha contínua (passos de uma casa, sem repetir) e vagas ao lado dela. */
export function mapProblem(map: DefenseMap): 'path' | 'slots' | null {
  const { path, slots } = map;
  if (path.length < MIN_PATH || !path.every(inGrid)) return 'path';
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1]!;
    const b = path[i]!;
    if (Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) !== 1) return 'path';
  }
  if (new Set(path.map((c) => c.join(','))).size !== path.length) return 'path';
  if (slots.length < 1 || slots.length > MAX_SLOTS || !slots.every(inGrid)) return 'slots';
  if (new Set(slots.map((c) => c.join(','))).size !== slots.length) return 'slots';
  if (slots.some((s) => path.some((p) => sameCell(p, s)) || !path.some((p) => inRange(s, p)))) return 'slots';
  return null;
}

/* ---------- Regras ---------- */

export function condHolds(cond: Cond, kind: FoeKind): boolean {
  const f = FOE_INFO[kind];
  return cond === 'blindado' ? f.armored : cond === 'rapido' ? f.fast : f.boss;
}

/** A munição que a regra escolhe para este alvo (o SE/SENÃO). */
export const ammoFor = (rule: Rule, kind: FoeKind): Ammo => (condHolds(rule.cond, kind) ? rule.then : rule.else);

/** O alvo pelo critério da regra, entre os inimigos ao alcance. */
export function pickTarget(foes: readonly Foe[], priority: Priority): Foe | undefined {
  const order = (a: Foe, b: Foe) => {
    if (priority === 'forte') return b.hp - a.hp || b.pos - a.pos;
    if (priority === 'fraco') return a.hp - b.hp || b.pos - a.pos;
    return b.pos - a.pos || a.hp - b.hp;
  };
  return [...foes].sort(order)[0];
}

export function ruleText(rule: Rule): string {
  return `mirar em ${PRIORITY_TEXT[rule.target]}; SE ${COND_TEXT[rule.cond]} ENTÃO ${AMMO_INFO[rule.then].name.toLowerCase()} SENÃO ${AMMO_INFO[rule.else].name.toLowerCase()}`;
}

export function defaultRule(level: Pick<DefenseLevel, 'ammo' | 'conds' | 'priorities'>): Rule {
  const first = level.ammo[0] ?? 'bola';
  return { target: level.priorities[0] ?? 'primeiro', cond: level.conds[0] ?? 'blindado', then: first, else: first };
}

/* ---------- Simulação ---------- */

const cloneSim = (s: Sim): Sim => ({
  ...s,
  queue: [...s.queue],
  foes: s.foes.map((f) => ({ ...f })),
  towers: s.towers.map((t) => ({ ...t, rule: { ...t.rule } })),
});

export function startDefense(level: Pick<DefenseLevel, 'cookies' | 'lives'>): Sim {
  return {
    tick: 0,
    wave: 0,
    status: 'planning',
    queue: [],
    spawnIn: 0,
    foes: [],
    towers: [],
    lives: level.lives,
    cookies: level.cookies,
    pulseReady: true,
    nextUid: 0,
  };
}

export function build(s: Sim, slot: number, rule: Rule): Sim {
  if (s.status !== 'planning' || s.cookies < TOWER_COST || s.towers.some((t) => t.slot === slot)) return s;
  const next = cloneSim(s);
  next.cookies -= TOWER_COST;
  next.towers.push({ slot, rule: { ...rule }, cooldown: 0 });
  next.towers.sort((a, b) => a.slot - b.slot);
  return next;
}

/** Desmonta a torre (só no planejamento) e devolve os biscoitos. */
export function demolish(s: Sim, slot: number): Sim {
  if (s.status !== 'planning' || !s.towers.some((t) => t.slot === slot)) return s;
  const next = cloneSim(s);
  next.towers = next.towers.filter((t) => t.slot !== slot);
  next.cookies += TOWER_COST;
  return next;
}

export function setRule(s: Sim, slot: number, rule: Rule): Sim {
  if (s.status !== 'planning') return s;
  const next = cloneSim(s);
  const t = next.towers.find((x) => x.slot === slot);
  if (t) t.rule = { ...rule };
  return next;
}

/** Começa a próxima onda. */
export function startWave(s: Sim, level: Pick<DefenseLevel, 'waves'>): Sim {
  if (s.status !== 'planning') return s;
  const next = cloneSim(s);
  next.status = 'running';
  next.queue = [...(level.waves[s.wave] ?? [])];
  next.spawnIn = 0;
  next.pulseReady = true;
  for (const t of next.towers) t.cooldown = 0;
  return next;
}

function hurt(s: Sim, events: SimEvent[], foe: Foe, damage: number) {
  foe.hp = Math.max(0, foe.hp - damage);
  if (foe.hp <= 0) {
    s.foes = s.foes.filter((f) => f.uid !== foe.uid);
    const reward = FOE_INFO[foe.kind].reward;
    s.cookies += reward;
    events.push({ type: 'defeat', uid: foe.uid, kind: foe.kind, reward });
    return;
  }
  // O Colosso, ferido pela metade, solta dois pinguins (uma vez só).
  if (FOE_INFO[foe.kind].boss && !foe.split && foe.hp <= foe.maxHp / 2) {
    foe.split = true;
    events.push({ type: 'split', uid: foe.uid });
    for (let i = 0; i < 2; i++) spawnAt(s, events, 'pinguim', Math.max(0, foe.pos - i));
  }
}

function spawnAt(s: Sim, events: SimEvent[], kind: FoeKind, pos: number) {
  const info = FOE_INFO[kind];
  const uid = `f${s.nextUid++}`;
  s.foes.push({ uid, kind, hp: info.hp, maxHp: info.hp, pos, wait: info.every, frozen: 0, thawed: false, split: false });
  events.push({ type: 'spawn', uid, kind });
}

/** Um passo da onda: nasce inimigo, as torres atiram, os inimigos andam. */
export function tick(s0: Sim, level: Pick<DefenseLevel, 'map' | 'waves'>): { sim: Sim; events: SimEvent[] } {
  if (s0.status !== 'running') return { sim: s0, events: [] };
  const s = cloneSim(s0);
  const events: SimEvent[] = [];
  const { path, slots } = level.map;
  s.tick += 1;

  if (s.queue.length && s.spawnIn <= 0) {
    spawnAt(s, events, s.queue.shift()!, 0);
    s.spawnIn = SPAWN_GAP;
  }
  s.spawnIn -= 1;

  for (const t of s.towers) {
    if (t.cooldown > 0) {
      t.cooldown -= 1;
      continue;
    }
    const cell = slots[t.slot];
    if (!cell) continue;
    const near = s.foes.filter((f) => path[f.pos] && inRange(cell, path[f.pos]!));
    const target = pickTarget(near, t.rule.target);
    if (!target) continue;
    const ammo = ammoFor(t.rule, target.kind);
    const info = AMMO_INFO[ammo];
    const armored = FOE_INFO[target.kind].armored;
    const damage = ammo === 'bola' && armored ? 0 : info.damage;
    t.cooldown = info.reload - 1;
    events.push({ type: 'shot', slot: t.slot, uid: target.uid, ammo, damage });
    let froze = false;
    if (info.freeze && target.frozen === 0 && !target.thawed) {
      target.frozen = FOE_INFO[target.kind].boss ? 1 : info.freeze;
      froze = true;
      events.push({ type: 'freeze', uid: target.uid });
    }
    if (damage > 0) hurt(s, events, target, damage);
    else if (!froze) events.push({ type: 'noEffect', slot: t.slot, uid: target.uid });
  }

  for (const f of [...s.foes]) {
    if (f.frozen > 0) {
      f.frozen -= 1;
      if (f.frozen === 0) f.thawed = true;
      continue;
    }
    f.wait -= 1;
    if (f.wait > 0) continue;
    f.wait = FOE_INFO[f.kind].every;
    f.pos += 1;
    f.thawed = false;
    if (f.pos >= path.length) {
      const lost = FOE_INFO[f.kind].boss ? s.lives : 1;
      s.lives = Math.max(0, s.lives - lost);
      s.foes = s.foes.filter((x) => x.uid !== f.uid);
      events.push({ type: 'escape', uid: f.uid, kind: f.kind, lost });
    }
  }

  if (s.lives <= 0) {
    s.status = 'lost';
    events.push({ type: 'lost' });
  } else if (s.queue.length === 0 && s.foes.length === 0) {
    if (s.wave >= level.waves.length - 1) {
      s.status = 'won';
      events.push({ type: 'won' });
    } else {
      s.status = 'planning';
      s.wave += 1;
      s.cookies += WAVE_BONUS;
      events.push({ type: 'waveCleared', wave: s.wave, bonus: WAVE_BONUS });
    }
  }
  return { sim: s, events };
}

/** O Pulso de Natal do Kivo: uma vez por onda, 2 de dano em todos (até blindados) e congela 1 passo. */
export function pulse(s0: Sim): { sim: Sim; events: SimEvent[] } {
  if (s0.status !== 'running' || !s0.pulseReady || s0.foes.length === 0) return { sim: s0, events: [] };
  const s = cloneSim(s0);
  const events: SimEvent[] = [{ type: 'pulse' }];
  s.pulseReady = false;
  for (const f of [...s.foes]) {
    if (f.frozen === 0) f.frozen = 1;
    const live = s.foes.find((x) => x.uid === f.uid);
    if (live) hurt(s, events, live, PULSE_DAMAGE);
  }
  return { sim: s, events };
}

/** Roda a onda até o fim (botão "pular" e testes). */
export function runWave(s0: Sim, level: Pick<DefenseLevel, 'map' | 'waves'>, maxTicks = 600): { sim: Sim; events: SimEvent[] } {
  let s = s0;
  const all: SimEvent[] = [];
  for (let i = 0; i < maxTicks && s.status === 'running'; i++) {
    const r = tick(s, level);
    s = r.sim;
    all.push(...r.events);
  }
  return { sim: s, events: all };
}

const CODE_TARGET: Record<Priority, string> = { primeiro: 'o_primeiro', forte: 'o_mais_forte', fraco: 'o_mais_fraco' };
const CODE_COND: Record<Cond, string> = { blindado: 'alvo.blindado', rapido: 'alvo.rapido', chefe: 'alvo.chefe' };
const CODE_AMMO: Record<Ammo, string> = { bola: 'jogar_bola(alvo)', chocolate: 'jogar_chocolate(alvo)', sino: 'tocar_sino(alvo)' };

/** A regra como código Python (o mesmo programa que a torre roda). */
export function ruleCode(rule: Rule): string[] {
  return [
    `alvo = ${CODE_TARGET[rule.target]}(inimigos_perto)`,
    `if ${CODE_COND[rule.cond]}:`,
    `    ${CODE_AMMO[rule.then]}`,
    'else:',
    `    ${CODE_AMMO[rule.else]}`,
  ];
}

/** Resumo de uma onda ("3 Boneco-bô, 2 Pinguim Patinador"). */
export function waveCount(wave: readonly FoeKind[]): { kind: FoeKind; count: number }[] {
  return FOES.map((kind) => ({ kind, count: wave.filter((k) => k === kind).length })).filter((x) => x.count > 0);
}
