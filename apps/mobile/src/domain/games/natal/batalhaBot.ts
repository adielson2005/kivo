import {
  type BattleState,
  canUse,
  castSkill,
  endTurn,
  ENEMY_INFO,
  incomingNet,
  intentOf,
  KIVO_HP,
  type SkillId,
  turnsToOpen,
} from './batalha';

/**
 * Um jogador automático com a estratégia "de manual" (defesa certa para cada intenção, depois
 * ataque). Serve para os testes garantirem que toda luta tem saída, e para a dica do Kivo.
 */
export function botTurn(s0: BattleState): BattleState {
  let s = s0;
  const play = (skill: SkillId, target?: string) => {
    if (!canUse(s, skill)) return false;
    const r = castSkill(s, skill, target);
    if (!r.steps.length) return false;
    s = r.state;
    return true;
  };
  if (s.kivo.locked.length) play('backup');
  for (const e of s.enemies) if (e.kind === 'impostor' && e.hidden) play('checar', e.uid);
  if (s.enemies.some((e) => e.kind === 'troia' && e.hidden)) play('escanear');
  if (s.kivo.guard === 0 && s.enemies.some((e) => intentOf(e).kind === 'senha')) play('doisfatores');
  if (!s.kivo.firewall && incomingNet(s) >= 3) play('firewall');
  if (s.kivo.breach > 0 || s.kivo.hp <= KIVO_HP - 8) play('atualizar');
  for (let guard = 0; guard < 10 && s.outcome === 'playing'; guard++) {
    const targets = s.enemies.filter((e) => !e.hidden);
    if (!targets.length) break;
    const urgent = targets.find((e) => (turnsToOpen(e) ?? 9) <= 1);
    const copying = targets.find((e) => intentOf(e).kind === 'copiar');
    const t = urgent ?? copying ?? [...targets].sort((a, b) => a.hp + a.shield - (b.hp + b.shield))[0]!;
    const malware = ENEMY_INFO[t.kind].malware;
    if (malware || t.hp + t.shield > 2) {
      if (play('antivirus', t.uid)) continue;
    }
    if (play('raio', t.uid)) continue;
    if (play('antivirus', t.uid)) continue;
    break;
  }
  return s;
}

/** Joga a luta inteira com o jogador automático. */
export function botBattle(start: BattleState, maxTurns = 40): BattleState {
  let s = start;
  for (let i = 0; i < maxTurns && s.outcome === 'playing'; i++) {
    s = botTurn(s);
    if (s.outcome !== 'playing') break;
    s = endTurn(s).state;
  }
  return s;
}
