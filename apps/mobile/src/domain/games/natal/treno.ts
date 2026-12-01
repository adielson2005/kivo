import type { BaseLevel } from '../level';

/**
 * Trenó Programado (repetições): o trenó voa pelos telhados e precisa entregar um presente em
 * cada chaminé. O programa tem poucos blocos, então andar casa por casa não cabe: cada bloco
 * repete o comando algumas vezes, e o programa inteiro pode se repetir. É um laço.
 */
export type Dir = 'N' | 'L' | 'S' | 'O';
export type SleighCmd = 'frente' | 'esquerda' | 'direita' | 'entregar';
export type SleighBlock = { cmd: SleighCmd; times: number };
export type Pos = { x: number; y: number };
export type Pose = Pos & { dir: Dir };
export type SleighProgram = { blocks: SleighBlock[]; repeat: number };

export type SleighMap = {
  id: string;
  cols: number;
  rows: number;
  start: Pose;
  chimneys: Pos[];
  trees: Pos[];
  /** Quantos blocos cabem no programa. */
  maxBlocks: number;
  /** Um programa que resolve (confere que o mapa tem saída). */
  solution: SleighProgram;
  hint: string;
  explanation: string;
};

export type SleighLevel = BaseLevel & { maps: SleighMap[] };

export const SLEIGH_CMDS: readonly SleighCmd[] = ['frente', 'esquerda', 'direita', 'entregar'];
export const DIRS: readonly Dir[] = ['N', 'L', 'S', 'O'];
export const MAX_TIMES = 9;
export const MAX_REPEAT = 5;
export const MAX_GRID = 7;
/** Teto de ações executadas: um programa nunca roda para sempre. */
export const MAX_ACTIONS = 300;

const STEP: Record<Dir, Pos> = {
  N: { x: 0, y: -1 },
  L: { x: 1, y: 0 },
  S: { x: 0, y: 1 },
  O: { x: -1, y: 0 },
};
const LEFT: Record<Dir, Dir> = { N: 'O', O: 'S', S: 'L', L: 'N' };
const RIGHT: Record<Dir, Dir> = { N: 'L', L: 'S', S: 'O', O: 'N' };

export const key = (p: Pos) => `${p.x},${p.y}`;

export type SleighOutcome = 'ok' | 'crash' | 'out' | 'miss' | 'short' | 'long';

export type SleighRun = {
  /** Posição depois de cada ação (a primeira é a largada). */
  poses: Pose[];
  /** Chaminés entregues, na ordem, e em que ação. */
  deliveries: { at: number; pos: Pos }[];
  outcome: SleighOutcome;
  /** Ação que deu errado (índice em `poses` - 1), ou null. */
  failedAt: number | null;
};

/** O programa aberto em ações, uma por casa ou giro (com o teto). */
export function actions(program: SleighProgram): SleighCmd[] {
  const out: SleighCmd[] = [];
  for (let r = 0; r < program.repeat; r++) {
    for (const b of program.blocks) {
      for (let t = 0; t < b.times; t++) {
        if (out.length >= MAX_ACTIONS) return out;
        out.push(b.cmd);
      }
    }
  }
  return out;
}

export const totalActions = (program: SleighProgram) => program.repeat * program.blocks.reduce((sum, b) => sum + b.times, 0);

/** Executa o programa no mapa, ação por ação. */
export function fly(map: Pick<SleighMap, 'cols' | 'rows' | 'start' | 'chimneys' | 'trees'>, program: SleighProgram): SleighRun {
  const trees = new Set(map.trees.map(key));
  const chimneys = new Set(map.chimneys.map(key));
  const done = new Set<string>();
  let pose: Pose = { ...map.start };
  const poses: Pose[] = [pose];
  const deliveries: SleighRun['deliveries'] = [];
  if (totalActions(program) > MAX_ACTIONS) return { poses, deliveries, outcome: 'long', failedAt: 0 };
  const list = actions(program);
  for (let i = 0; i < list.length; i++) {
    const cmd = list[i];
    if (cmd === 'frente') {
      const next = {
        x: pose.x + STEP[pose.dir].x,
        y: pose.y + STEP[pose.dir].y,
        dir: pose.dir,
      };
      if (next.x < 0 || next.y < 0 || next.x >= map.cols || next.y >= map.rows) {
        return { poses, deliveries, outcome: 'out', failedAt: i };
      }
      pose = next;
      poses.push(pose);
      if (trees.has(key(pose))) return { poses, deliveries, outcome: 'crash', failedAt: i };
    } else if (cmd === 'esquerda' || cmd === 'direita') {
      pose = {
        ...pose,
        dir: cmd === 'esquerda' ? LEFT[pose.dir] : RIGHT[pose.dir],
      };
      poses.push(pose);
    } else {
      const k = key(pose);
      poses.push(pose);
      if (!chimneys.has(k) || done.has(k)) return { poses, deliveries, outcome: 'miss', failedAt: i };
      done.add(k);
      deliveries.push({ at: i, pos: { x: pose.x, y: pose.y } });
    }
  }
  return {
    poses,
    deliveries,
    outcome: done.size === chimneys.size ? 'ok' : 'short',
    failedAt: null,
  };
}

/** "Frente ×3", "Entregar". */
export function blockText(b: SleighBlock): string {
  const name = {
    frente: 'Frente',
    esquerda: 'Virar à esquerda',
    direita: 'Virar à direita',
    entregar: 'Entregar',
  }[b.cmd];
  return b.times > 1 ? `${name} ×${b.times}` : name;
}
