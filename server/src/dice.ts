import crypto from 'node:crypto';
import { DAMAGE_SPREAD } from '@tbd/shared';

export function rollDie(sides: number): number {
  return crypto.randomInt(1, sides + 1);
}

export function rollD20(): number {
  return rollDie(20);
}

/** Phase 40: random factor of a hit, 0.9 to 1.1. */
export function damageSpread(): number {
  return 1 - DAMAGE_SPREAD + Math.random() * 2 * DAMAGE_SPREAD;
}
