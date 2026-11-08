/**
 * Regras de nível e XP.
 *
 * ATENÇÃO: no produto final, o backend é a fonte de verdade de XP e nível
 * (ver docs/adr/0003-prototype-local-state.md). Estas funções são puras para
 * serem portadas 1:1 para o serviço Python e testadas nos dois lados.
 */

/** XP acumulado necessário para atingir `level` (nível 1 = 0 XP). */
export function xpForLevel(level: number): number {
  if (level <= 1) return 0;
  return 50 * level * (level - 1);
}

export type LevelInfo = {
  level: number;
  xpIntoLevel: number;
  xpForNext: number;
  xpToNext: number;
  /** 0..1 */
  progress: number;
};

export function levelInfo(totalXp: number): LevelInfo {
  const xp = Math.max(0, Math.floor(totalXp));
  let level = 1;
  while (xpForLevel(level + 1) <= xp) level += 1;
  const floor = xpForLevel(level);
  const ceil = xpForLevel(level + 1);
  const span = ceil - floor;
  return {
    level,
    xpIntoLevel: xp - floor,
    xpForNext: span,
    xpToNext: ceil - xp,
    progress: span === 0 ? 0 : (xp - floor) / span,
  };
}

/**
 * XP de uma fase de jogo: recompensa o acerto demonstrado, reduzindo com erros,
 * mas nunca zera — errar faz parte de aprender.
 */
export function gameLevelXp(base: number, mistakes: number): number {
  const floor = Math.round(base * 0.4);
  return Math.max(floor, base - Math.max(0, mistakes) * 5);
}

export const XP_RULES = {
  lessonCompleted: 30,
  quickChallengeCorrect: 5,
  firstTermView: 2,
  firstProfessionView: 2,
} as const;
