// Phase 52: the slots of what a player wears (3 amulets), the amulets with a button and the trophies of the bosses.
import { BOSS_SETS, TRAIT } from './constants.js';
import { CRAFT, baseItemId, craftedId } from './crafting.js';
import { MANA } from './mana.js';
import type { BossSetId, EquipSlot, ItemDef, PlayerState } from './types.js';

type Wearer = Pick<PlayerState, 'equippedWeaponId' | 'equippedArmorId' | 'equippedAmuletId' | 'equippedAmulet2Id' | 'equippedAmulet3Id'>;
type Trophies = Pick<PlayerState, 'trophies'>;

/** Amulet slots and the level that opens each one. */
export const AMULET_SLOTS = [
  { slot: 'amulet', level: 1 },
  { slot: 'amulet2', level: 10 },
  { slot: 'amulet3', level: 20 },
] as const;
export const EQUIP_SLOTS: EquipSlot[] = ['weapon', 'armor', 'amulet', 'amulet2', 'amulet3'];

const FIELD = { weapon: 'equippedWeaponId', armor: 'equippedArmorId', amulet: 'equippedAmuletId', amulet2: 'equippedAmulet2Id', amulet3: 'equippedAmulet3Id' } as const;
export const slotField = (slot: EquipSlot): (typeof FIELD)[EquipSlot] => FIELD[slot];
export const isEquipSlot = (v: unknown): v is EquipSlot => EQUIP_SLOTS.includes(v as EquipSlot);

/** Kind of the items that go in a slot. */
export const slotKind = (slot: EquipSlot): 'weapon' | 'armor' | 'amulet' => (slot === 'weapon' || slot === 'armor' ? slot : 'amulet');
/** Level that opens a slot. */
export const slotLevel = (slot: EquipSlot): number => AMULET_SLOTS.find((s) => s.slot === slot)?.level ?? 1;

export const wornIn = (p: Wearer, slot: EquipSlot): string | null => p[FIELD[slot]] ?? null;
export const wornIds = (p: Wearer): string[] => EQUIP_SLOTS.map((s) => wornIn(p, s)).filter((id): id is string => Boolean(id));
/** Slot where exactly this item is. */
export const wornSlot = (p: Wearer, itemId: string): EquipSlot | null => EQUIP_SLOTS.find((s) => wornIn(p, s) === itemId) ?? null;

/** Where an item goes when nobody chose: in place of the same amulet, or in the first free slot. */
export function slotFor(p: Wearer & { level?: number }, def: Pick<ItemDef, 'id' | 'kind'>): EquipSlot | null {
  if (def.kind === 'weapon' || def.kind === 'armor') return def.kind;
  if (def.kind !== 'amulet') return null;
  const same = AMULET_SLOTS.find(({ slot }) => baseItemId(wornIn(p, slot) ?? '') === baseItemId(def.id));
  const free = AMULET_SLOTS.find(({ slot, level }) => level <= (p.level ?? 1) && !wornIn(p, slot));
  return (same ?? free ?? AMULET_SLOTS[0]).slot;
}

// ---------------------------------------------------------------- amulets with a button

export interface ActiveAmulet {
  power: 'mana' | 'row' | 'cleanse' | 'shield';
  icon: string;
  /** Text of the button. */
  button: string;
  /** Maná, or part of the max HP of the Escudo. */
  amount: number;
}
/** Once per fight, in your turn and without using it up. By the id of the item enemies drop. */
export const ACTIVE_AMULETS: Record<string, ActiveAmulet> = {
  amuleto_manantial: { power: 'mana', icon: '💧', button: '+{n} Maná', amount: 50 },
  amuleto_pluma: { power: 'row', icon: '🪶', button: 'Cambiar de fila', amount: 0 },
  amuleto_purga: { power: 'cleanse', icon: '🌺', button: 'Quitar estados malos', amount: 0 },
  amuleto_escama: { power: 'shield', icon: '🐚', button: 'Escudo {n}%', amount: 25 },
};
export const activeAmulet = (itemId: string): ActiveAmulet | null => {
  const base = baseItemId(itemId);
  const def = Object.hasOwn(ACTIVE_AMULETS, base) ? ACTIVE_AMULETS[base] : undefined;
  if (!def) return null;
  const amount = itemId === base ? def.amount : Math.floor(def.amount * CRAFT.power);
  return { ...def, amount, button: def.button.replace('{n}', String(amount)) };
};
/** Key of traitState once its button was pressed in this fight. */
export const amuletKey = (itemId: string): string => `amulet:${baseItemId(itemId)}`;

// ---------------------------------------------------------------- trophies of the bosses

export const setPiecesOf = (p: Trophies, id: BossSetId): number => BOSS_SETS[id].pieces.filter((x) => p.trophies?.includes(x)).length;
export const hasBossSet = (p: Trophies, id: BossSetId): boolean => setPiecesOf(p, id) >= 3;

/** Extra damage of the Dragón trophies (0.08 = 8%). */
export const trophyDamage = (p: Trophies): number => (setPiecesOf(p, 'dragon') >= 2 ? TRAIT.trophyDmg : 0);

/** Maná that each Atacar gives this player. */
export function attackMana(p: Wearer & Trophies): number {
  const fang = 'weapon_warg_fang';
  const worn = p.equippedWeaponId === fang || p.equippedWeaponId === craftedId(fang);
  return MANA.attack + (worn ? TRAIT.wargMana : 0) + (hasBossSet(p, 'gruk') ? TRAIT.grukMana : 0);
}
