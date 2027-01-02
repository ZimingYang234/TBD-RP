// Phase 48: rows and enemies that act by their role (see shared/src/rows.ts for the numbers).
import {
  ACT_GUARD_SHARE,
  ACT_HEAL_EVERY,
  ACT_HEAL_PCT,
  ACT_HEAL_PCT_BOSS,
  ENEMY_ACTS,
  enemyRow,
  guardOf,
  healTarget,
  isRangedAction,
  ROW,
  ROW_INFO,
  rowDealtMult,
  rowIn,
  rowTakenMult,
  type CombatEnemy,
  type CombatState,
  type PlayerState,
} from '@tbd/shared';
import * as tells from './goblinTells.js';

/** A player's hit on an enemy: both rows, and the Guardia that takes half of it. PvE only. */
export function outgoing(combat: CombatState, player: PlayerState, enemy: CombatEnemy, action: string): { mult: number; notes: string[]; guard: CombatEnemy | null } {
  if (combat.mode !== 'pve') return { mult: 1, notes: [], guard: null };
  const mine = rowDealtMult(rowIn(combat, player), isRangedAction(action, player));
  return {
    mult: mine * rowTakenMult(enemyRow(enemy)),
    notes: mine < 1 ? [`Desde detrás ${pctText(mine)}`] : [],
    guard: guardOf(combat.enemies, enemy),
  };
}
export const GUARD_SHARE = ACT_GUARD_SHARE;

/** What an enemy's hit on a player is multiplied by. */
export function incomingMult(combat: CombatState | null | undefined, player: PlayerState, enemy?: CombatEnemy): number {
  if (!combat || combat.mode !== 'pve') return 1;
  // Whoever stands behind shoots or casts: nothing to lose
  return playerTakenMult(combat, player) * (enemy ? rowDealtMult(enemyRow(enemy), true) : 1);
}
export function playerTakenMult(combat: CombatState | null | undefined, player: PlayerState): number {
  return combat?.mode === 'pve' ? rowTakenMult(rowIn(combat, player)) : 1;
}
export function rowLabel(combat: CombatState | null | undefined, player: PlayerState): string {
  return ROW_INFO[rowIn(combat, player)].name;
}
function pctText(mult: number): string {
  const n = Math.round((mult - 1) * 100);
  return `${n > 0 ? '+' : ''}${n}%`;
}

/** Who an enemy attacks: a Tirador, whoever has the least life; the rest, the front row 2 of every 3 times. */
export function aim(alive: PlayerState[], combat: CombatState | null | undefined, enemy?: CombatEnemy): PlayerState {
  if (enemy?.act === 'archer') return [...alive].sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
  const front = alive.filter((p) => rowIn(combat, p) === 'front');
  const back = alive.filter((p) => rowIn(combat, p) === 'back');
  const pool = front.length === 0 ? back : back.length === 0 || Math.random() < ROW.aimFront ? front : back;
  return pool[Math.floor(Math.random() * pool.length)];
}

/** Fight start: a Sanador heals from round 2, and the Brutos act last. */
export function initRoles(combat: CombatState): void {
  for (const e of combat.enemies) if (e.act === 'healer') e.healRound = ACT_HEAL_EVERY;
}
export function bruisersLast<T extends { id: string }>(order: T[], enemies: CombatEnemy[]): T[] {
  const last = (t: T): boolean => enemies.some((e) => e.id === t.id && e.act === 'bruiser');
  return [...order.filter((t) => !last(t)), ...order.filter(last)];
}

/** The heal comes in this turn (an announced move of its own goes first). */
export function healsNow(combat: CombatState, enemy: CombatEnemy): CombatEnemy | null {
  if (enemy.act !== 'healer' || combat.mode !== 'pve' || combat.round < (enemy.healRound ?? 0) || tells.dueTell(combat, enemy)) return null;
  return healTarget(combat.enemies, enemy);
}
/** A Sanador's turn: the heal it does, or null (nobody to heal: it attacks and tries again next round). */
export function takeHeal(combat: CombatState, enemy: CombatEnemy): { target: CombatEnemy; amount: number } | null {
  if (enemy.act !== 'healer' || combat.round < (enemy.healRound ?? 0)) return null;
  const target = healsNow(combat, enemy);
  enemy.healRound = combat.round + (target ? ACT_HEAL_EVERY : 1);
  if (!target) return null;
  const amount = Math.min(target.maxHp - target.hp, Math.max(1, Math.round(target.maxHp * (target.isBoss ? ACT_HEAL_PCT_BOSS : ACT_HEAL_PCT))));
  target.hp += amount;
  return { target, amount };
}

const hasAlly = (combat: CombatState, enemy: CombatEnemy): boolean => combat.enemies.some((e) => e.id !== enemy.id && e.hp > 0);
/** Round start: heals that come next round. */
export function announceHeals(combat: CombatState): string[] {
  return combat.enemies
    .filter((e) => e.act === 'healer' && e.hp > 0 && e.healRound === combat.round + 1 && hasAlly(combat, e))
    .map((e) => `${ENEMY_ACTS.healer.icon} Aviso: ${e.name} curará al enemigo más herido la próxima ronda. ¡Acabad antes con uno de los dos!`);
}
/** Card line of the next heal. */
export function refreshHealTexts(combat: CombatState): void {
  for (const e of combat.enemies) {
    if (e.act !== 'healer') continue;
    const left = (e.healRound ?? 0) - combat.round;
    const who = healTarget(combat.enemies, e)?.name ?? 'el más herido';
    e.healText = e.hp <= 0 || left > 1 || !hasAlly(combat, e) ? null : `${ENEMY_ACTS.healer.icon} Mátalo primero · cura a ${who}${left > 0 ? ' la próxima ronda' : ' en su turno'}`.replace('a el', 'al');
  }
}
