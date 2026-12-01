import type { BaseLevel } from '../level';

/**
 * Kivo e o Vírus da Nevasca (segurança digital): batalha por turnos. Na véspera de Natal, o
 * Barão Glitch espalha vírus pela rede do Polo Norte. O Kivo luta com as defesas de verdade de
 * um computador: antivírus, firewall, checar links, senha com 2FA, escanear, atualizar e backup.
 *
 * Cada inimigo mostra o que vai fazer no próximo turno (a "intenção"). A estratégia é ler as
 * intenções e gastar a energia do turno na defesa certa: o firewall só para ataques que vêm
 * pela rede, o impostor só se desmascara checando o link, o cavalo de troia só aparece no
 * escaneamento e o ransomware do chefe só se desfaz com backup.
 *
 * Tudo é determinístico (sem sorte): a mesma jogada dá sempre o mesmo resultado.
 */
export const SKILLS = ['raio', 'antivirus', 'firewall', 'checar', 'doisfatores', 'escanear', 'atualizar', 'backup'] as const;
export type SkillId = (typeof SKILLS)[number];
export const ENEMY_KINDS = ['verme', 'impostor', 'troia', 'avalanche', 'glitch'] as const;
export type EnemyKind = (typeof ENEMY_KINDS)[number];
export const SPEAKERS = ['noel', 'mamae', 'elfo', 'rena', 'kivo', 'glitch'] as const;
export type Speaker = (typeof SPEAKERS)[number];
export const PLACES = ['oficina', 'correio', 'estabulo', 'servidores'] as const;
export type Place = (typeof PLACES)[number];

export type Line = { who: Speaker; text: string };

export type Battle = {
  id: string;
  place: Place;
  enemies: EnemyKind[];
  /** Cena antes da luta. */
  intro: Line[];
  /** Cena depois da vitória. */
  outro: Line[];
  hint: string;
  explanation: string;
};

export type BattleLevel = BaseLevel & {
  /** Energia do Kivo a cada turno. */
  energy: number;
  /** Habilidades liberadas neste capítulo. */
  skills: SkillId[];
  battles: Battle[];
};

export const KIVO_HP = 24;
export const MIN_ENERGY = 3;
export const MAX_ENERGY = 5;
export const MAX_ENEMIES = 4;
export const MAX_START_ENEMIES = 3;
export const MAX_LINES = 8;
/** Dano a mais por golpe enquanto há uma brecha aberta. */
export const BREACH_BONUS = 2;
export const STEAL = 2;

export type SkillInfo = { name: string; cost: number; target: boolean; about: string };

export const SKILL_INFO: Record<SkillId, SkillInfo> = {
  raio: { name: 'Raio de Dados', cost: 1, target: true, about: '2 de dano em um alvo.' },
  antivirus: { name: 'Antivírus', cost: 2, target: true, about: '4 de dano. Em vírus (verme e cavalo de troia), 8.' },
  firewall: { name: 'Firewall', cost: 1, target: false, about: 'Bloqueia os ataques que vêm pela rede neste turno.' },
  checar: { name: 'Checar o link', cost: 1, target: true, about: 'Desmascara um impostor e causa 1 de dano.' },
  doisfatores: { name: 'Senha + 2FA', cost: 1, target: false, about: 'Ninguém rouba sua energia por 2 turnos.' },
  escanear: { name: 'Escanear', cost: 1, target: false, about: 'Revela o que há dentro dos presentes misteriosos.' },
  atualizar: { name: 'Atualização', cost: 1, target: false, about: 'Fecha as brechas e recupera 3 de vida.' },
  backup: { name: 'Backup', cost: 2, target: false, about: 'Uma vez por luta: destrava tudo e recupera 8 de vida.' },
};

export type Intent =
  | { kind: 'atacar'; dmg: number; hits: number; net: boolean }
  | { kind: 'copiar' }
  | { kind: 'senha' }
  | { kind: 'esperar' }
  | { kind: 'abrir' }
  | { kind: 'cripto' }
  | { kind: 'invocar' }
  | { kind: 'brecha' };

const atk = (dmg: number, net = false, hits = 1): Intent => ({ kind: 'atacar', dmg, hits, net });

export type EnemyInfo = {
  name: string;
  /** Nome enquanto disfarçado. */
  disguise?: string;
  hp: number;
  /** Vírus: o antivírus causa o dobro. */
  malware: boolean;
  /** Começa disfarçado (imune até ser revelado). */
  hidden: boolean;
  /** Ciclo de intenções; o chefe tem um por fase. */
  phases: Intent[][];
  about: string;
};

/** Vida em que o chefe muda de fase (abaixo ou igual). */
export const BOSS_PHASES = [34, 17] as const;
/** Armadura de gelo que o chefe ganha ao entrar na fase 2. */
export const BOSS_SHIELD = 8;

export const ENEMY_INFO: Record<EnemyKind, EnemyInfo> = {
  verme: {
    name: 'Verme de Gelo',
    hp: 5,
    malware: true,
    hidden: false,
    phases: [[atk(2, true), { kind: 'copiar' }]],
    about: 'Um vírus que se copia sozinho pela rede.',
  },
  impostor: {
    name: 'Elfo Impostor',
    disguise: 'Elfo Carteiro',
    hp: 8,
    malware: false,
    hidden: true,
    phases: [[{ kind: 'senha' }, atk(3)]],
    about: 'Um golpista fantasiado de elfo. Pede a sua senha.',
  },
  troia: {
    name: 'Cavalo de Troia',
    disguise: 'Presente misterioso',
    hp: 6,
    malware: true,
    hidden: true,
    phases: [[{ kind: 'esperar' }, { kind: 'esperar' }, { kind: 'abrir' }]],
    about: 'Parece um presente, mas por dentro esconde vírus.',
  },
  avalanche: {
    name: 'Avalanche de Pacotes',
    hp: 14,
    malware: false,
    hidden: false,
    phases: [[atk(2, true, 3), { kind: 'esperar' }]],
    about: 'Um ataque DDoS: milhares de pedidos ao mesmo tempo.',
  },
  glitch: {
    name: 'Barão Glitch',
    hp: 50,
    malware: false,
    hidden: false,
    phases: [
      [{ kind: 'cripto' }, atk(4, true), { kind: 'invocar' }],
      [{ kind: 'brecha' }, atk(5), { kind: 'invocar' }, atk(3, true)],
      [atk(3, true, 2), atk(6)],
    ],
    about: 'O vilão de gelo e pixels. Tranca dados e pede resgate (ransomware).',
  },
};

export type Enemy = {
  uid: string;
  kind: EnemyKind;
  hp: number;
  maxHp: number;
  shield: number;
  hidden: boolean;
  /** Posição no ciclo de intenções. */
  step: number;
  phase: number;
};

export type Kivo = {
  hp: number;
  energy: number;
  maxEnergy: number;
  /** Firewall ligado até o fim do turno dos inimigos. */
  firewall: boolean;
  /** Turnos de 2FA. */
  guard: number;
  /** Turnos com brecha aberta. */
  breach: number;
  /** Energia roubada (sai do próximo turno). */
  drain: number;
  locked: SkillId[];
  backupUsed: boolean;
};

export type BattleState = {
  turn: number;
  kivo: Kivo;
  enemies: Enemy[];
  skills: SkillId[];
  nextUid: number;
  outcome: 'playing' | 'won' | 'lost';
};

export type BattleEvent =
  | { type: 'skill'; skill: SkillId; target?: string }
  | { type: 'damage'; uid: string; amount: number; absorbed: number }
  | { type: 'immune'; uid: string }
  | { type: 'reveal'; uid: string }
  | { type: 'defeat'; uid: string }
  | { type: 'heal'; amount: number }
  | { type: 'act'; uid: string; intent: Intent }
  | { type: 'hurt'; amount: number }
  | { type: 'blocked'; uid: string }
  | { type: 'spawn'; uid: string; kind: EnemyKind }
  | { type: 'steal'; amount: number }
  | { type: 'guarded'; uid: string }
  | { type: 'lock'; skills: SkillId[] }
  | { type: 'breach' }
  | { type: 'phase'; uid: string; phase: number }
  | { type: 'won' }
  | { type: 'lost' }
  | { type: 'turn'; turn: number };

/** Cada evento com o estado logo depois dele: a tela mostra a luta passo a passo. */
export type Step = { event: BattleEvent; state: BattleState };
export type Outcome = { state: BattleState; steps: Step[] };

const clone = (s: BattleState): BattleState => ({
  ...s,
  kivo: { ...s.kivo, locked: [...s.kivo.locked] },
  enemies: s.enemies.map((e) => ({ ...e })),
  skills: [...s.skills],
});

function makeEnemy(kind: EnemyKind, uid: string): Enemy {
  const info = ENEMY_INFO[kind];
  return { uid, kind, hp: info.hp, maxHp: info.hp, shield: 0, hidden: info.hidden, step: 0, phase: 0 };
}

export function startBattle(level: Pick<BattleLevel, 'energy' | 'skills'>, battle: Pick<Battle, 'enemies'>): BattleState {
  return {
    turn: 1,
    kivo: {
      hp: KIVO_HP,
      energy: level.energy,
      maxEnergy: level.energy,
      firewall: false,
      guard: 0,
      breach: 0,
      drain: 0,
      locked: [],
      backupUsed: false,
    },
    enemies: battle.enemies.map((k, i) => makeEnemy(k, `e${i}`)),
    skills: SKILLS.filter((s) => level.skills.includes(s)),
    nextUid: battle.enemies.length,
    outcome: 'playing',
  };
}

export function intentOf(e: Pick<Enemy, 'kind' | 'phase' | 'step'>): Intent {
  const phases = ENEMY_INFO[e.kind].phases;
  const cycle = phases[Math.min(e.phase, phases.length - 1)] ?? [];
  return cycle[e.step % cycle.length] ?? { kind: 'esperar' };
}

/** Quantos turnos faltam para o presente abrir (só para o cavalo de troia). */
export function turnsToOpen(e: Pick<Enemy, 'kind' | 'phase' | 'step'>): number | null {
  if (e.kind !== 'troia') return null;
  const cycle = ENEMY_INFO.troia.phases[0] ?? [];
  const at = cycle.findIndex((x) => x.kind === 'abrir');
  return ((at - (e.step % cycle.length) + cycle.length) % cycle.length) + 1;
}

export const enemyName = (e: Pick<Enemy, 'kind' | 'hidden'>) => {
  const info = ENEMY_INFO[e.kind];
  return e.hidden && info.disguise ? info.disguise : info.name;
};

export type Block = 'locked' | 'energy' | 'used' | 'over' | 'missing';

/** Por que uma habilidade não pode ser usada agora (ou null se pode). */
export function blockedBy(s: BattleState, skill: SkillId): Block | null {
  if (s.outcome !== 'playing') return 'over';
  if (!s.skills.includes(skill)) return 'missing';
  if (s.kivo.locked.includes(skill)) return 'locked';
  if (skill === 'backup' && s.kivo.backupUsed) return 'used';
  if (s.kivo.energy < SKILL_INFO[skill].cost) return 'energy';
  return null;
}

export const canUse = (s: BattleState, skill: SkillId) => blockedBy(s, skill) === null;

/** Ataques de rede que chegam no próximo turno dos inimigos (para a dica do firewall). */
export function incomingNet(s: BattleState): number {
  return s.enemies.reduce((sum, e) => {
    const i = intentOf(e);
    return i.kind === 'atacar' && i.net ? sum + i.dmg * i.hits : sum;
  }, 0);
}

class Recorder {
  steps: Step[] = [];
  constructor(public s: BattleState) {}
  push(event: BattleEvent) {
    this.steps.push({ event, state: clone(this.s) });
  }
}

function bossPhase(hp: number): number {
  return BOSS_PHASES.filter((limit) => hp <= limit).length;
}

function hitEnemy(r: Recorder, uid: string, amount: number) {
  const e = r.s.enemies.find((x) => x.uid === uid);
  if (!e) return;
  if (e.hidden) {
    r.push({ type: 'immune', uid });
    return;
  }
  const absorbed = Math.min(e.shield, amount);
  e.shield -= absorbed;
  e.hp = Math.max(0, e.hp - (amount - absorbed));
  r.push({ type: 'damage', uid, amount: amount - absorbed, absorbed });
  if (e.hp <= 0) {
    r.s.enemies = r.s.enemies.filter((x) => x.uid !== uid);
    r.push({ type: 'defeat', uid });
    return;
  }
  if (e.kind === 'glitch') {
    const phase = bossPhase(e.hp);
    if (phase > e.phase) {
      e.phase = phase;
      e.step = 0;
      if (phase === 1) e.shield += BOSS_SHIELD;
      r.push({ type: 'phase', uid, phase });
    }
  }
}

function checkWin(r: Recorder) {
  if (r.s.outcome === 'playing' && r.s.enemies.length === 0) {
    r.s.outcome = 'won';
    r.push({ type: 'won' });
  }
}

function heal(r: Recorder, amount: number) {
  const before = r.s.kivo.hp;
  r.s.kivo.hp = Math.min(KIVO_HP, before + amount);
  r.push({ type: 'heal', amount: r.s.kivo.hp - before });
}

/** Usa uma habilidade. Habilidade de alvo sem alvo válido: nada acontece. */
export function castSkill(state: BattleState, skill: SkillId, target?: string): Outcome {
  if (!canUse(state, skill)) return { state, steps: [] };
  const info = SKILL_INFO[skill];
  const aim = info.target ? state.enemies.find((e) => e.uid === target) : undefined;
  if (info.target && !aim) return { state, steps: [] };
  const r = new Recorder(clone(state));
  const k = r.s.kivo;
  k.energy -= info.cost;
  r.push({ type: 'skill', skill, target: aim?.uid });
  switch (skill) {
    case 'raio':
      hitEnemy(r, aim!.uid, 2);
      break;
    case 'antivirus':
      hitEnemy(r, aim!.uid, ENEMY_INFO[aim!.kind].malware ? 8 : 4);
      break;
    case 'firewall':
      k.firewall = true;
      break;
    case 'checar': {
      const e = r.s.enemies.find((x) => x.uid === aim!.uid)!;
      if (e.kind === 'impostor' && e.hidden) {
        e.hidden = false;
        r.push({ type: 'reveal', uid: e.uid });
      }
      hitEnemy(r, e.uid, 1);
      break;
    }
    case 'doisfatores':
      k.guard = 2;
      break;
    case 'escanear':
      for (const e of r.s.enemies) {
        if (e.kind === 'troia' && e.hidden) {
          e.hidden = false;
          r.push({ type: 'reveal', uid: e.uid });
        }
      }
      break;
    case 'atualizar':
      k.breach = 0;
      heal(r, 3);
      break;
    case 'backup':
      k.backupUsed = true;
      k.locked = [];
      heal(r, 8);
      break;
  }
  checkWin(r);
  return { state: r.s, steps: r.steps };
}

function spawn(r: Recorder, kind: EnemyKind): boolean {
  if (r.s.enemies.length >= MAX_ENEMIES) return false;
  const uid = `e${r.s.nextUid++}`;
  r.s.enemies.push(makeEnemy(kind, uid));
  r.push({ type: 'spawn', uid, kind });
  return true;
}

/** As habilidades que o ransomware tranca: as duas mais caras (o backup nunca). */
export function cryptoTargets(s: Pick<BattleState, 'skills' | 'kivo'>): SkillId[] {
  return s.skills
    .filter((x) => x !== 'backup' && !s.kivo.locked.includes(x))
    .map((x, i) => ({ x, i }))
    .sort((a, b) => SKILL_INFO[b.x].cost - SKILL_INFO[a.x].cost || a.i - b.i)
    .slice(0, 2)
    .map((o) => o.x);
}

/** Fim do turno: cada inimigo faz o que mostrou, e começa um turno novo. */
export function endTurn(state: BattleState): Outcome {
  if (state.outcome !== 'playing') return { state, steps: [] };
  const r = new Recorder(clone(state));
  const k = r.s.kivo;
  const acting = r.s.enemies.map((e) => e.uid);
  for (const uid of acting) {
    const e = r.s.enemies.find((x) => x.uid === uid);
    if (!e) continue;
    const intent = intentOf(e);
    e.step += 1;
    r.push({ type: 'act', uid, intent });
    switch (intent.kind) {
      case 'atacar':
        for (let h = 0; h < intent.hits && k.hp > 0; h++) {
          if (intent.net && k.firewall) r.push({ type: 'blocked', uid });
          else {
            const dmg = intent.dmg + (k.breach > 0 ? BREACH_BONUS : 0);
            k.hp = Math.max(0, k.hp - dmg);
            r.push({ type: 'hurt', amount: dmg });
          }
        }
        break;
      case 'copiar':
        spawn(r, 'verme');
        break;
      case 'invocar':
        spawn(r, 'verme');
        break;
      case 'senha':
        if (k.guard > 0) r.push({ type: 'guarded', uid });
        else {
          k.drain += STEAL;
          r.push({ type: 'steal', amount: STEAL });
        }
        break;
      case 'abrir':
        // O presente abre: o cavalo de troia some e solta dois vermes.
        r.s.enemies = r.s.enemies.filter((x) => x.uid !== uid);
        r.push({ type: 'defeat', uid });
        spawn(r, 'verme');
        spawn(r, 'verme');
        break;
      case 'cripto': {
        const lock = cryptoTargets(r.s);
        k.locked.push(...lock);
        if (lock.length) r.push({ type: 'lock', skills: lock });
        break;
      }
      case 'brecha':
        k.breach = 2;
        r.push({ type: 'breach' });
        break;
      case 'esperar':
        break;
    }
    if (k.hp <= 0) {
      r.s.outcome = 'lost';
      r.push({ type: 'lost' });
      return { state: r.s, steps: r.steps };
    }
  }
  r.s.turn += 1;
  k.firewall = false;
  k.guard = Math.max(0, k.guard - 1);
  k.breach = Math.max(0, k.breach - 1);
  k.energy = Math.max(1, k.maxEnergy - k.drain);
  k.drain = 0;
  r.push({ type: 'turn', turn: r.s.turn });
  return { state: r.s, steps: r.steps };
}

/** Texto curto da intenção, para mostrar sobre o inimigo. */
export function intentText(i: Intent): string {
  switch (i.kind) {
    case 'atacar':
      return `${i.hits > 1 ? `${i.hits}× ` : ''}${i.dmg} de dano${i.net ? ' pela rede' : ''}`;
    case 'copiar':
      return 'Vai se copiar';
    case 'senha':
      return 'Vai pedir sua senha';
    case 'esperar':
      return 'Esperando';
    case 'abrir':
      return 'Vai abrir!';
    case 'cripto':
      return 'Vai trancar 2 habilidades';
    case 'invocar':
      return 'Vai chamar um verme';
    case 'brecha':
      return 'Vai abrir uma brecha';
  }
}

/** O que aconteceu, em uma frase (mensagem da luta e leitor de tela). */
export function eventText(ev: BattleEvent, s: BattleState, names: Record<string, string> = {}): string {
  const who = (uid: string) =>
    names[uid] ?? (s.enemies.find((e) => e.uid === uid) ? enemyName(s.enemies.find((e) => e.uid === uid)!) : 'O inimigo');
  switch (ev.type) {
    case 'skill':
      return `Kivo usou ${SKILL_INFO[ev.skill].name}${ev.target ? ` em ${who(ev.target)}` : ''}.`;
    case 'damage':
      return ev.absorbed > 0
        ? `A armadura de gelo segurou ${ev.absorbed}; ${who(ev.uid)} perdeu ${ev.amount}.`
        : `${who(ev.uid)} perdeu ${ev.amount} de vida.`;
    case 'immune':
      return `${who(ev.uid)} está disfarçado: o ataque não pegou. Revele primeiro!`;
    case 'reveal':
      return `Revelado: era um ${ENEMY_INFO[s.enemies.find((e) => e.uid === ev.uid)?.kind ?? 'impostor'].name}!`;
    case 'defeat':
      return `${who(ev.uid)} saiu do sistema.`;
    case 'heal':
      return `Kivo recuperou ${ev.amount} de vida.`;
    case 'act':
      return `${who(ev.uid)}: ${intentText(ev.intent).toLowerCase()}.`;
    case 'hurt':
      return `Kivo levou ${ev.amount} de dano.`;
    case 'blocked':
      return 'O Firewall bloqueou o ataque pela rede!';
    case 'spawn':
      return `Apareceu um ${ENEMY_INFO[ev.kind].name}!`;
    case 'steal':
      return `Roubaram ${ev.amount} de energia do próximo turno. (Faltou o 2FA!)`;
    case 'guarded':
      return 'O 2FA protegeu a sua senha!';
    case 'lock':
      return `Ransomware! Trancou: ${ev.skills.map((x) => SKILL_INFO[x].name).join(' e ')}.`;
    case 'breach':
      return `Brecha aberta: cada golpe causa +${BREACH_BONUS} de dano até você atualizar.`;
    case 'phase':
      return ev.phase === 1 ? 'O Barão vestiu uma armadura de gelo!' : 'O Barão está furioso: ataques em dobro!';
    case 'won':
      return 'Vitória!';
    case 'lost':
      return 'O Kivo ficou sem bateria...';
    case 'turn':
      return `Turno ${ev.turn}: sua vez.`;
  }
}
