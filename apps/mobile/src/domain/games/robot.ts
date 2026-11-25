import type { BaseLevel } from './level';

export type Dir = 'N' | 'E' | 'S' | 'W';
export type Cell = { x: number; y: number };
/** F: anda uma casa para a frente. L/R: vira 90° para a esquerda/direita, sem sair do lugar. */
export type Command = 'F' | 'L' | 'R';

export type RobotMap = {
  id: string;
  cols: number;
  rows: number;
  /** x da esquerda para a direita, y de cima para baixo; N aponta para cima. */
  start: Cell & { dir: Dir };
  goal: Cell;
  walls: Cell[];
  /** Quantos comandos cabem no programa. */
  maxBlocks: number;
  hint: string;
  explanation: string;
};

export type RobotLevel = BaseLevel & { maps: RobotMap[] };

export const DIRS: readonly Dir[] = ['N', 'E', 'S', 'W'];
export const MAX_GRID = 6;
export const MAX_BLOCKS = 12;

const STEP: Record<Dir, Cell> = { N: { x: 0, y: -1 }, E: { x: 1, y: 0 }, S: { x: 0, y: 1 }, W: { x: -1, y: 0 } };

export const turn = (dir: Dir, side: 'L' | 'R') => DIRS[(DIRS.indexOf(dir) + (side === 'R' ? 1 : 3)) % 4];

const blocked = (map: Pick<RobotMap, 'cols' | 'rows' | 'walls'>, c: Cell) =>
  c.x < 0 || c.y < 0 || c.x >= map.cols || c.y >= map.rows || map.walls.some((w) => w.x === c.x && w.y === c.y);

export type Pose = Cell & { dir: Dir };
export type RunResult = {
  /** Onde o robô esteve depois de cada comando (o primeiro é a largada). */
  poses: Pose[];
  /** Índice do comando que bateu numa parede ou na borda (o robô para ali). */
  crashedAt: number | null;
  reached: boolean;
};

export function run(map: RobotMap, program: readonly Command[]): RunResult {
  let pose: Pose = { ...map.start };
  const poses: Pose[] = [pose];
  for (const [i, cmd] of program.entries()) {
    if (cmd === 'F') {
      const next = { x: pose.x + STEP[pose.dir].x, y: pose.y + STEP[pose.dir].y };
      if (blocked(map, next)) return { poses, crashedAt: i, reached: false };
      pose = { ...next, dir: pose.dir };
    } else {
      pose = { ...pose, dir: turn(pose.dir, cmd) };
    }
    poses.push(pose);
  }
  return { poses, crashedAt: null, reached: pose.x === map.goal.x && pose.y === map.goal.y };
}

/** Menor programa que leva o robô à chegada (busca em largura), ou null se não há caminho. */
export function shortest(map: Omit<RobotMap, 'id' | 'hint' | 'explanation' | 'maxBlocks'>): number | null {
  const key = (p: Pose) => `${p.x},${p.y},${p.dir}`;
  const seen = new Set([key(map.start)]);
  let frontier: Pose[] = [{ ...map.start }];
  for (let depth = 0; frontier.length > 0; depth++) {
    if (frontier.some((p) => p.x === map.goal.x && p.y === map.goal.y)) return depth;
    const next: Pose[] = [];
    for (const p of frontier) {
      const ahead = { x: p.x + STEP[p.dir].x, y: p.y + STEP[p.dir].y };
      const moves: Pose[] = [{ ...p, dir: turn(p.dir, 'L') }, { ...p, dir: turn(p.dir, 'R') }];
      if (!blocked(map, ahead)) moves.push({ ...ahead, dir: p.dir });
      for (const m of moves) {
        if (seen.has(key(m))) continue;
        seen.add(key(m));
        next.push(m);
      }
    }
    frontier = next;
  }
  return null;
}
