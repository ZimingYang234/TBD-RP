// Phase 22: numbers of the tree and scroll skills in a fight, shared by the real action and its preview.
import { TALENT, type SkillChain, type CombatState, type CombatStatus, type PlayerState, type StatusKind, type TreeRank, type TreeSkill } from '@tbd/shared';
import * as statuses from './statuses.js';
import * as traits from './traits.js';

export interface TreeHitTarget {
  hp: number;
  maxHp: number;
  statuses: CombatStatus[];
  /** Its next attack is aimed at an ally of the attacker. */
  aimsAlly: boolean;
  /** The attacker's last triple dodge was good enough for `dodged` skills. */
  dodged: boolean;
  /** The attacker has an Escudo. */
  shielded: boolean;
  /** The attacker is under half of their HP. */
  hurt: boolean;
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
    case 'dodged':
      return t.dodged;
    case 'shielded':
      return t.shielded;
    case 'hurt':
      return t.hurt;
    default:
      return false;
  }
}

/** What the `bonusIf` rules need to know about the attacker. */
export function userState(combat: CombatState, p: PlayerState, chain?: SkillChain): Pick<TreeHitTarget, 'dodged' | 'shielded' | 'hurt'> {
  return {
    dodged: Boolean(chain?.bonus.perfects) || traits.dodgedWell(combat, p.id),
    shielded: statuses.shieldLeft(combat.playerStatuses?.[p.id]) > 0,
    hurt: p.hp < p.maxHp * TALENT.hurtBelow,
  };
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
