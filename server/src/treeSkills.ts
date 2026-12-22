// Phase 22: numbers of the tree and scroll skills in a fight, shared by the real action and its preview.
import { TALENT, type CombatStatus, type StatusKind, type TreeRank, type TreeSkill } from '@tbd/shared';

export interface TreeHitTarget {
  hp: number;
  maxHp: number;
  statuses: CombatStatus[];
  /** Its next attack is aimed at an ally of the attacker. */
  aimsAlly: boolean;
  /** The attacker's last triple dodge was good enough for `dodged` skills. */
  dodged: boolean;
}

/** Good statuses do not count for "has a status" and are never cleansed. */
const GOOD: StatusKind[] = ['fury', 'shield', 'regen'];
export function isBadStatus(kind: StatusKind): boolean {
  return !GOOD.includes(kind);
}

export function bonusActive(skill: TreeSkill, t: TreeHitTarget): boolean {
  switch (skill.bonusIf) {
    case 'aims-ally':
      return t.aimsAlly;
    case 'has-status':
      return t.statuses.some((s) => isBadStatus(s.kind));
    case 'burning':
      return t.statuses.some((s) => s.kind === 'burn');
    case 'low-hp':
      return t.hp < t.maxHp * TALENT.lowHp;
    case 'dodged':
      return t.dodged;
    default:
      return false;
  }
}

/** Damage multiplier on one target. `won` = result of a gamble. */
export function damageMult(skill: TreeSkill, rank: TreeRank, t: TreeHitTarget, won = true): number {
  const base = (won ? rank.dmg : rank.lose) ?? 0;
  return base * (bonusActive(skill, t) ? 1 + (rank.bonus ?? 0) : 1);
}

/** Chance of Aturdido / Congelado (lower on bosses and rivals). */
export function controlChance(rank: TreeRank, hard: boolean): number {
  return (rank.chance ?? 1) * (hard ? TALENT.controlOnBoss : 1);
}
