// Phase 47: Maná. From MANA.fromLevel skills have no cooldowns: they cost Maná, and Atacar gives it back.
import { TRAIT, partyFactor } from './constants.js';
import { CRAFT, craftedId } from './crafting.js';
import { TREE_SKILLS_BY_ID } from './skills.js';
import type { CombatState, ItemRarity, PublicPlayerState } from './types.js';

type Owner = Pick<PublicPlayerState, 'level' | 'equippedAmuletId'>;
type Fight = Pick<CombatState, 'cooldownsByPlayer' | 'manaByPlayer'>;

export const MANA = {
  /** The level of the subclass. Below it skills keep their cooldowns. */
  fromLevel: 5,
  max: 100,
  /** What every fight starts with. */
  start: 50,
  /** What each Atacar gives, hit or miss. */
  attack: 25,
  special: 40,
  race: 30,
  /** Golpe Seguro, Escudo de Grupo and Descarga Certera. */
  oldSkill: 30,
};
const COST_BY_RARITY: Partial<Record<ItemRarity, number>> = { comun: 25, raro: 35, epico: 45, legendario: 60 };

/**
 * With Maná a group deals less damage and heals and stuns less than with cooldowns, more so with more players and more
 * talents. So from that level enemies have less life and hit less, by players. It keeps the wins of Phase 46 (npm run sim):
 * bosses 50%, captains and hunts 70%, elites 75%, normals 85-90%.
 */
const ENEMY_HP = [0.91, 0.87, 0.85, 0.85];
const ENEMY_DMG = [0.95, 0.97, 0.95, 0.94];
/** Less damage for each level over 10, up to level 18. */
const ENEMY_DMG_PER_LEVEL = [0.004, 0.01, 0.008, 0.007];
export function manaFightMults(level: number, players: number): { hp: number; dmg: number } {
  if (!usesMana({ level })) return { hp: 1, dmg: 1 };
  // Few skills at level 5, so Maná costs a group less there: 40% of the change, all of it from level 10
  const part = Math.min(1, 0.4 + 0.12 * (level - MANA.fromLevel));
  const dmg = partyFactor(ENEMY_DMG, players) - partyFactor(ENEMY_DMG_PER_LEVEL, players) * Math.max(0, Math.min(18, level) - 10);
  return { hp: 1 - (1 - partyFactor(ENEMY_HP, players)) * part, dmg: 1 - (1 - dmg) * part };
}

export function usesMana(p: { level?: number }): boolean {
  return (p.level ?? 1) >= MANA.fromLevel;
}

/** Cost of a skill (a combat action) before any item. */
export function baseManaCost(action: string): number {
  if (action.startsWith('tree:')) return COST_BY_RARITY[TREE_SKILLS_BY_ID[action.slice('tree:'.length)]?.rarity] ?? 0;
  if (action === 'special') return MANA.special;
  if (action === 'skill_race') return MANA.race;
  return action.startsWith('skill_') ? MANA.oldSkill : 0;
}

/** What a skill costs this player (Ojo del Emperador makes them cheaper). 0 for anything that is not a skill. */
export function manaCost(p: Owner, action: string): number {
  const base = baseManaCost(action);
  if (base === 0 || !usesMana(p)) return 0;
  const eye = 'amulet_emperor_eye';
  const cut = p.equippedAmuletId === eye ? TRAIT.emperorManaCut : p.equippedAmuletId === craftedId(eye) ? Math.floor(TRAIT.emperorManaCut * CRAFT.power) : 0;
  return Math.min(base, Math.max(TRAIT.emperorManaMin, base - cut));
}

/** Maná a player has in this fight. */
export function manaOf(combat: Fight, playerId: string): number {
  return combat.manaByPlayer?.[playerId] ?? MANA.start;
}

/** Maná a player still needs for a skill (0 = enough). */
export function missingMana(combat: Fight, p: Owner & { id: string }, action: string): number {
  return Math.max(0, manaCost(p, action) - manaOf(combat, p.id));
}

/** Neither recharging (below level 5, or blocked by a boss) nor short of Maná. */
export function skillReady(combat: Fight, p: Owner & { id: string }, action: string): boolean {
  return (combat.cooldownsByPlayer?.[p.id]?.[action] ?? 0) <= 0 && missingMana(combat, p, action) === 0;
}

/** "💧 45", "Recarga 5", or once per fight. `mana` = its cost, for who pays with Maná. */
export function rechargeText(s: { cooldown: number; once?: boolean; mana?: number }): string {
  if (s.mana) return `💧 ${s.mana} de Maná${s.once ? ', 1 vez por combate' : ''}`;
  return s.once ? '1 vez por combate' : `Recarga ${s.cooldown}`;
}
