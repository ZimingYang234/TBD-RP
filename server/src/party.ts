// Phase 8: late friends (Aprendiz), group level and the 3-4 player combat modifiers.
// Nothing here is saved: Aprendiz is computed from the players every time it is needed.
import {
  APRENDIZ_DMG_PER_LEVEL,
  APRENDIZ_MIN_GAP,
  FORMATION_GUARD_PCT,
  SUPPORT_ANIMAR_PCT,
  SUPPORT_CUBRIR_PCT,
  catchupXpMult,
  type CombatEnemy,
  type CombatState,
  type PlayerState,
} from '@tbd/shared';

function lv(p: PlayerState): number {
  return p.level ?? 1;
}

/** Highest level among connected players (all players if nobody is connected). */
export function highestLevel(players: PlayerState[]): number {
  const pool = players.some((p) => p.connected) ? players.filter((p) => p.connected) : players;
  return pool.reduce((m, p) => Math.max(m, lv(p)), 1);
}

export function levelsBehind(player: PlayerState, players: PlayerState[]): number {
  return Math.max(0, highestLevel(players) - lv(player));
}

/** 4+ levels below the highest connected player. */
export function isAprendiz(player: PlayerState, players: PlayerState[]): boolean {
  return levelsBehind(player, players) >= APRENDIZ_MIN_GAP;
}

/** EXP multiplier for being behind (x2 / x3 / x4). */
export function catchupMult(player: PlayerState, players: PlayerState[]): number {
  return catchupXpMult(levelsBehind(player, players));
}

/** Players that count for the group level (everyone who is not Aprendiz). */
export function groupMembers(players: PlayerState[]): PlayerState[] {
  const core = players.filter((p) => !isAprendiz(p, players));
  return core.length > 0 ? core : players;
}

/** Average level of the non-Aprendiz players. */
export function groupLevel(players: PlayerState[]): number {
  const core = groupMembers(players);
  if (core.length === 0) return 1;
  return core.reduce((sum, p) => sum + lv(p), 0) / core.length;
}

/** Aprendiz deals x(1 + 0.2 * (group level - own level)). PvE only. */
export function aprendizDealtMult(player: PlayerState, players: PlayerState[]): number {
  if (!isAprendiz(player, players)) return 1;
  return 1 + APRENDIZ_DMG_PER_LEVEL * Math.max(0, groupLevel(players) - lv(player));
}

/** Aprendiz takes x(own max HP / highest ally max HP), never above x1. PvE only. */
export function aprendizTakenMult(player: PlayerState, players: PlayerState[]): number {
  if (!isAprendiz(player, players)) return 1;
  const top = players.filter((p) => p.id !== player.id).reduce((m, p) => Math.max(m, p.maxHp), 0);
  if (top <= 0) return 1;
  return Math.min(1, Math.max(0.05, player.maxHp / top));
}

export function supportActive(combat: CombatState | null | undefined, kind: 'animar' | 'cubrir'): boolean {
  const s = combat?.support;
  return Boolean(s && s.round === combat?.round && s[kind]);
}

/** Living Guardián other than this enemy. */
export function guardedBy(combat: CombatState, enemy: CombatEnemy): CombatEnemy | null {
  return combat.enemies.find((e) => e.id !== enemy.id && e.hp > 0 && e.formation === 'guardian') ?? null;
}

/** Everything Phase 8 adds to a player's hit on an enemy. */
export function outgoingMult(
  combat: CombatState,
  players: PlayerState[],
  player: PlayerState,
  enemy: CombatEnemy | null
): { mult: number; notes: string[] } {
  if (combat.mode !== 'pve') return { mult: 1, notes: [] };
  let mult = 1;
  const notes: string[] = [];
  const ap = aprendizDealtMult(player, players);
  if (ap > 1) {
    mult *= ap;
    notes.push(`Aprendiz x${ap.toFixed(1)}`);
  }
  if (supportActive(combat, 'animar')) {
    mult *= 1 + SUPPORT_ANIMAR_PCT;
    notes.push('Animar +8%');
  }
  if (enemy && guardedBy(combat, enemy)) {
    mult *= 1 - FORMATION_GUARD_PCT;
    notes.push('Guardián -20%');
  }
  return { mult, notes };
}

/** Everything Phase 8 adds to an enemy's hit on a player. */
export function incomingMult(
  combat: CombatState | null | undefined,
  players: PlayerState[],
  player: PlayerState
): { mult: number; notes: string[] } {
  if (!combat || combat.mode !== 'pve') return { mult: 1, notes: [] };
  let mult = 1;
  const notes: string[] = [];
  const ap = aprendizTakenMult(player, players);
  if (ap < 1) {
    mult *= ap;
    notes.push(`Aprendiz x${ap.toFixed(2)}`);
  }
  if (supportActive(combat, 'cubrir')) {
    mult *= 1 - SUPPORT_CUBRIR_PCT;
    notes.push('Cubrir -8%');
  }
  return { mult, notes };
}
