// Phase 40: Poder, the numbers behind the stat bars and the title of a player.
import {
  ATTACK_CRIT_PCT,
  ATTACK_MISS_PCT,
  CLASS_DAMAGE_MOD,
  DAMAGE_SPREAD,
  DEFAULT_WEAPON_POWER,
  DMG_MAXHP_PCT,
  DMG_PER_ATK,
  FORGE_MAX_LEVEL,
  FORGE_WEAPON_DMG_PER_LEVEL,
  ITEMS_BY_ID,
  MILESTONE_STEP,
  PLAYER_TITLES,
  POWER_PER_LEVEL,
  RACE_TUNING,
  TEST_BOOST,
  forgeBonusMult,
  forgeStat,
  isGear,
} from './constants.js';
import { modStats, type ItemMods } from './crafting.js';
import { trophyDamage } from './equip.js';
import type { ItemDef, PublicPlayerState, SubclassId } from './types.js';

type Fighter = Omit<PublicPlayerState, 'catchupMult' | 'aprendiz'>;

/** Average hit before bonuses and defense: (Poder + 0.7 x level + class + 5% max HP) x (1 + ATK x 0.02). */
export function hitBase(p: Fighter): number {
  const weapon = p.equippedWeaponId ? ITEMS_BY_ID[p.equippedWeaponId] : undefined;
  const boost = p.testBoost;
  const base =
    (weapon?.power ?? DEFAULT_WEAPON_POWER) +
    POWER_PER_LEVEL * (p.level ?? 1) +
    (CLASS_DAMAGE_MOD[p.playerClass] ?? 3) +
    (p.maxHp - (boost?.hp ?? 0)) * DMG_MAXHP_PCT;
  return base * Math.max(0, 1 + ((p.attackMod ?? 0) - (boost?.atk ?? 0)) * DMG_PER_ATK) * (boost ? TEST_BOOST.stats : 1);
}

/** Extra damage from the upgrades of the weapon in use (0.1 = 10%). */
export function weaponUpgradeBonus(p: Fighter): number {
  const level = p.equippedWeaponId ? (p.itemUpgrades?.[p.equippedWeaponId] ?? 0) : 0;
  return level * FORGE_WEAPON_DMG_PER_LEVEL * forgeBonusMult(p.subclass);
}

/** Weakest and strongest normal hit, with the trophies but before the traits of the items and the defense of the enemy. */
export function hitRange(p: Fighter): [number, number] {
  const avg = hitBase(p) * (1 + weaponUpgradeBonus(p) + trophyDamage(p));
  return [Math.round(avg * (1 - DAMAGE_SPREAD)), Math.round(avg * (1 + DAMAGE_SPREAD))];
}

/** Chance in percent of a critical Atacar, with the bonuses of items and race. */
export function critPct(p: Fighter): number {
  return Math.min(100, Math.round(ATTACK_CRIT_PCT + (p.critBonus ?? 0) + (p.race === 'Elf' ? RACE_TUNING.elfCritPct : 0)) * (p.testBoost ? TEST_BOOST.stats : 1));
}

/** "8% de fallar · 8% de crítico" */
export function attackOdds(p: Fighter): string {
  return `${Math.round(ATTACK_MISS_PCT)}% de fallar · ${critPct(p)}% de crítico`;
}

// ---------------------------------------------------------------- item bars

export type BarStat = 'power' | 'atk' | 'def' | 'hp' | 'luck' | 'crit';
export type ItemStats = Record<BarStat, number>;

const tenth = (n: number): number => Math.round(n * 10) / 10;

/** Every stat of a piece of equipment, with its upgrades, traits and gems. */
export function itemStats(def: ItemDef, level = 0, subclass?: SubclassId | null, mods?: ItemMods): ItemStats {
  const extra = modStats(def.kind, mods);
  return {
    power: tenth((def.power ?? 0) * (1 + level * FORGE_WEAPON_DMG_PER_LEVEL * forgeBonusMult(subclass))),
    atk: def.attackBonus ?? 0,
    def: (def.defenseBonus ?? 0) + forgeStat(def.kind === 'armor' ? 'armor' : '', level, subclass) + (extra.def ?? 0),
    hp: (def.hpBonus ?? 0) + (extra.hp ?? 0),
    luck: tenth((def.luckBonus ?? 0) + forgeStat(def.kind === 'amulet' ? 'amulet' : '', level, subclass) + (extra.luck ?? 0)),
    crit: (def.critBonus ?? 0) + (extra.crit ?? 0),
  };
}

/** A full bar: the best value of the stat on any item of the game, fully upgraded. */
export const BEST_STATS: ItemStats = Object.values(ITEMS_BY_ID)
  .filter(isGear)
  .map((def) => itemStats(def, FORGE_MAX_LEVEL))
  .reduce((best, s) => {
    for (const key of Object.keys(best) as BarStat[]) best[key] = Math.max(best[key], s[key]);
    return best;
  });

// ---------------------------------------------------------------- titles

/** Titles a player of this level can show, newest first. */
export function titlesFor(level: number): string[] {
  return PLAYER_TITLES.slice(0, Math.floor(level / MILESTONE_STEP)).reverse();
}

/** Title under the name: the chosen one, or the newest. */
export function titleOf(p: { level?: number; title?: string }): string | null {
  const mine = titlesFor(p.level ?? 1);
  return p.title && mine.includes(p.title) ? p.title : (mine[0] ?? null);
}
