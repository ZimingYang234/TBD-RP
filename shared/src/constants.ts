import type {
  ItemDef,
  ItemRarity,
  MythicId,
  PlayerClass,
  Race,
  SkillNodeDef,
  SlotRarity,
  SubclassId,
} from './types.js';

export const GAME_TITLE = 'TBD';

export const MAX_PLAYERS = 3;
export const ROOM_CODE_LENGTH = 4;
export const TILE_SIZE = 64;
export const MOVE_COOLDOWN_MS = 130;
export const PORTAL_COOLDOWN_MS = 700;
export const EVENT_TILE_COOLDOWN_MS = 12_000;
export const COMBAT_TILE_COOLDOWN_MS = 12_000;
export const CHEST_RESPAWN_MS = 45_000;
export const MINIGAME_COOLDOWN_MS = 20_000;
export const STARTING_GOLD = 20;
export const MAX_INVENTORY_SLOTS = 5;
export const BOSS_PORTAL_MIN_LEVEL = 30;
export const TAVERN_MAX_PLAYS = 3;
export const TAVERN_WINDOW_MS = 15 * 60 * 1000;

export function xpForNextLevel(level: number): number {
  return Math.round(120 * Math.pow(1.16, Math.max(0, level - 1)));
}

/** 1 point every 2 levels through 10, then every 3 levels. */
export function skillPointOnLevel(level: number): boolean {
  if (level <= 1) return false;
  if (level <= 10) return level % 2 === 0;
  return (level - 10) % 3 === 0;
}

export const LOCAL_BOSS_KEY_IDS = [
  'key_valderroble',
  'key_solceniza',
  'key_ventisca',
  'key_astral',
] as const;

export const SLOT_COST_GOLD = 100;

export const SLOT_ODDS: Array<{ id: SlotRarity; label: string; pct: number }> = [
  { id: 'comun', label: 'Común', pct: 25 },
  { id: 'raro', label: 'Raro', pct: 35 },
  { id: 'epico', label: 'Épico', pct: 30 },
  { id: 'legendario', label: 'Legendario', pct: 9 },
  { id: 'mitico', label: 'Mítico', pct: 1 },
];

export const MYTHICS: Record<
  MythicId,
  { name: string; title: string; blurb: string }
> = {
  uriel: {
    name: 'Uriel',
    title: 'Defensa Absoluta',
    blurb: '3 rondas sin daño. Tres esquivas perfectas devuelven el golpe.',
  },
  raphael: {
    name: 'Raphael',
    title: 'Inteligencia Absoluta',
    blurb: '3 turnos enemigos: -30% de daño y cura un 15% de tu vida. Luego un haz del 95% de su vida y una maldición del 90%.',
  },
};

export const RARITY_LABELS: Record<ItemRarity, string> = {
  comun: 'Común',
  raro: 'Raro',
  epico: 'Épico',
  legendario: 'Legendario',
};

export const RARITY_COLORS: Record<ItemRarity, string> = {
  comun: '#9ca3af',
  raro: '#60a5fa',
  epico: '#c084fc',
  legendario: '#fbbf24',
};

export const ITEMS_BY_ID: Record<string, ItemDef> = {
  potion: {
    id: 'potion',
    name: 'Poción de vida',
    kind: 'consumable',
    rarity: 'comun',
    description: 'Cura un 30% de tu Vida máxima.',
  },
  bomb: {
    id: 'bomb',
    name: 'Bomba arcana',
    kind: 'consumable',
    rarity: 'raro',
    description: 'Inflige 2d6+4 de daño directo en combate.',
  },
  elixir: {
    id: 'elixir',
    name: 'Elixir Dorado',
    kind: 'consumable',
    rarity: 'epico',
    description: 'Cura toda tu Vida y otorga +30 EXP.',
  },
  // Chest Weapons
  weapon_rusty: {
    id: 'weapon_rusty',
    name: 'Espada Oxidada',
    kind: 'weapon',
    rarity: 'comun',
    description: '+1 Ataque al equipar.',
    attackBonus: 1,
  },
  weapon_elven: {
    id: 'weapon_elven',
    name: 'Hoja Élfica',
    kind: 'weapon',
    rarity: 'raro',
    description: '+3 Ataque y +1 Suerte al equipar.',
    attackBonus: 3,
    luckBonus: 1,
  },
  weapon_fiery: {
    id: 'weapon_fiery',
    name: 'Mandoble Ígneo',
    kind: 'weapon',
    rarity: 'epico',
    description: '+5 Ataque y +2 Suerte al equipar.',
    attackBonus: 5,
    luckBonus: 2,
  },
  weapon_astral: {
    id: 'weapon_astral',
    name: 'Matadragones Astral',
    kind: 'weapon',
    rarity: 'legendario',
    description: '+8 Ataque y +4 Suerte al equipar.',
    attackBonus: 8,
    luckBonus: 4,
  },
  // Chest Armors
  armor_leather: {
    id: 'armor_leather',
    name: 'Cota de Cuero',
    kind: 'armor',
    rarity: 'comun',
    description: '+1 Defensa al equipar.',
    defenseBonus: 1,
  },
  armor_steel: {
    id: 'armor_steel',
    name: 'Malla de Acero',
    kind: 'armor',
    rarity: 'raro',
    description: '+3 Defensa y +3 Vida máx al equipar.',
    defenseBonus: 3,
    hpBonus: 3,
  },
  armor_glacial: {
    id: 'armor_glacial',
    name: 'Coraza Glacial',
    kind: 'armor',
    rarity: 'epico',
    description: '+5 Defensa y +6 Vida máx al equipar.',
    defenseBonus: 5,
    hpBonus: 6,
  },
  armor_eternal: {
    id: 'armor_eternal',
    name: 'Égida Eterna',
    kind: 'armor',
    rarity: 'legendario',
    description: '+8 Defensa y +10 Vida máx al equipar.',
    defenseBonus: 8,
    hpBonus: 10,
  },
};

export interface ShopItemDef {
  id: 'potion' | 'bomb' | 'weapon_upgrade' | 'armor_upgrade' | 'luck_charm' | 'sanctum_key';
  name: string;
  category: 'consumable' | 'gear' | 'charm';
  price: number;
  maxOwned: number;
  description: string;
}

export const SHOP_ITEMS: ShopItemDef[] = [
  {
    id: 'potion',
    name: 'Poción de vida',
    category: 'consumable',
    price: 12,
    maxOwned: 5,
    description: 'Cura un 30% de tu Vida máxima (en combate o fuera de él).',
  },
  {
    id: 'bomb',
    name: 'Bomba arcana',
    category: 'consumable',
    price: 20,
    maxOwned: 3,
    description: 'Inflige 2d6+4 de daño directo en combate.',
  },
  {
    id: 'weapon_upgrade',
    name: 'Filo rúnico',
    category: 'gear',
    price: 30,
    maxOwned: 2,
    description: '+2 Ataque permanente.',
  },
  {
    id: 'armor_upgrade',
    name: 'Armadura templada',
    category: 'gear',
    price: 30,
    maxOwned: 2,
    description: '+2 Defensa permanente.',
  },
  {
    id: 'luck_charm',
    name: 'Amuleto de la Suerte',
    category: 'charm',
    price: 35,
    maxOwned: 2,
    description: '+2 Suerte permanente (más daño en las rachas de Suerte).',
  },
  {
    id: 'sanctum_key',
    name: 'Llave del Eclipse',
    category: 'charm',
    price: 10000,
    maxOwned: 1,
    description: 'Una llave negra con un eclipse grabado. No dice para qué sirve.',
  },
];

export const RACE_LIST: Race[] = ['Human', 'Elf', 'Dwarf'];

export const RACES: Record<Race, { name: string; perk: string; colorHex: string }> = {
  Human: {
    name: 'Humano',
    perk: '24 Vida, 15 Defensa, 4 Ataque. +10% EXP y 1 punto de habilidad extra al empezar.',
    colorHex: '#e7c27a',
  },
  Elf: {
    name: 'Elfo',
    perk: '22 Vida, 13 Defensa, 6 Ataque. +3 Suerte y la zona de esquiva perfecta es más ancha.',
    colorHex: '#6ee7b7',
  },
  Dwarf: {
    name: 'Enano',
    perk: '28 Vida, 17 Defensa, 4 Ataque. El más resistente.',
    colorHex: '#f0a08a',
  },
};

export const SUBCLASSES: Record<
  SubclassId,
  { name: string; race: Race; archetype: PlayerClass; perk: string }
> = {
  knight: { name: 'Caballero', race: 'Human', archetype: 'Fighter', perk: '+1 Ataque' },
  rogue: { name: 'Pícaro', race: 'Human', archetype: 'Rogue', perk: '+1 Suerte' },
  mage: { name: 'Mago', race: 'Human', archetype: 'Wizard', perk: '+1 Ataque' },
  explorer: { name: 'Explorador', race: 'Elf', archetype: 'Rogue', perk: '+2 Suerte' },
  summoner: { name: 'Invocador', race: 'Elf', archetype: 'Wizard', perk: '+1 Ataque' },
  dancer: { name: 'Bailarín', race: 'Elf', archetype: 'Rogue', perk: '+2 Suerte' },
  guardian: { name: 'Guardián', race: 'Dwarf', archetype: 'Fighter', perk: '+4 Vida y +1 Defensa' },
  forgemaster: { name: 'Forjador', race: 'Dwarf', archetype: 'Fighter', perk: '+2 Ataque' },
  berserker: { name: 'Berserker', race: 'Dwarf', archetype: 'Fighter', perk: '+3 Ataque y -1 Defensa' },
};

export const SKILL_TREE: SkillNodeDef[] = [
  {
    id: 'martial_1',
    branch: 'Marcial',
    tier: 1,
    name: 'Fuerza Constante',
    kind: 'passive',
    cost: 1,
    description: 'Pasiva: +2 Ataque permanente.',
  },
  {
    id: 'martial_2',
    branch: 'Marcial',
    tier: 2,
    name: 'Golpe Seguro',
    kind: 'active',
    cost: 2,
    requires: 'martial_1',
    combatAction: 'skill_safe',
    description: 'Activa (recarga 4 turnos): Nunca falla. Inflige x1.5 de tu daño.',
  },
  {
    id: 'guard_1',
    branch: 'Baluarte',
    tier: 1,
    name: 'Piel de Hierro',
    kind: 'passive',
    cost: 1,
    description: 'Pasiva: +2 Defensa y +4 Vida máx permanentes.',
  },
  {
    id: 'guard_2',
    branch: 'Baluarte',
    tier: 2,
    name: 'Escudo de Grupo',
    kind: 'active',
    cost: 2,
    requires: 'guard_1',
    combatAction: 'skill_shield',
    description: 'Activa (recarga 5 turnos): Cura al grupo según tu Vida y reduce un 20% el daño que recibe hasta su próximo turno.',
  },
  {
    id: 'focus_1',
    branch: 'Arcano',
    tier: 1,
    name: 'Mente Clara',
    kind: 'passive',
    cost: 1,
    description: 'Pasiva: +1 Ataque y +3 Suerte permanentes.',
  },
  {
    id: 'focus_2',
    branch: 'Arcano',
    tier: 2,
    name: 'Descarga Certera',
    kind: 'active',
    cost: 2,
    requires: 'focus_1',
    combatAction: 'skill_pierce',
    description: 'Activa (recarga 4 turnos): Nunca falla. Inflige x1.4 de tu daño e ignora la Defensa.',
  },
  {
    id: 'martial_3',
    branch: 'Marcial',
    tier: 3,
    name: 'Maestría del Filo',
    kind: 'passive',
    cost: 3,
    requires: 'martial_2',
    description: 'Pasiva: +3 Ataque permanente.',
  },
  {
    id: 'guard_3',
    branch: 'Baluarte',
    tier: 3,
    name: 'Muralla Viviente',
    kind: 'passive',
    cost: 3,
    requires: 'guard_2',
    description: 'Pasiva: +3 Defensa y +6 Vida máxima.',
  },
  {
    id: 'focus_3',
    branch: 'Arcano',
    tier: 3,
    name: 'Ojo del Oráculo',
    kind: 'passive',
    cost: 3,
    requires: 'focus_2',
    description: 'Pasiva: +4 Suerte permanente.',
  },
];

export interface ClassTemplate {
  id: PlayerClass;
  name: string;
  initial: string;
  initiativeMod: number;
  specialName: string;
  specialDesc: string;
  colorHex: string;
  colorNum: number;
  shortDesc: string;
}

export const PLAYER_CLASSES: Record<PlayerClass, ClassTemplate> = {
  Fighter: {
    id: 'Fighter',
    name: 'Guerrero',
    initial: 'G',
    initiativeMod: 1,
    specialName: 'Tajo Sísmico',
    specialDesc: 'x1.0 a todos (x1.6 si queda uno)',
    colorHex: '#e05a47',
    colorNum: 0xe05a47,
    shortDesc: 'Golpea a todo el grupo enemigo',
  },
  Wizard: {
    id: 'Wizard',
    name: 'Mago',
    initial: 'M',
    initiativeMod: 2,
    specialName: 'Bola de Fuego',
    specialDesc: 'x1.6 de daño + Quemadura',
    colorHex: '#4a90e2',
    colorNum: 0x4a90e2,
    shortDesc: 'Poder arcano y quemaduras',
  },
  Rogue: {
    id: 'Rogue',
    name: 'Pícaro',
    initial: 'P',
    initiativeMod: 3,
    specialName: 'Golpe Furtivo',
    specialDesc: 'x1.8 de daño a un objetivo',
    colorHex: '#48b878',
    colorNum: 0x48b878,
    shortDesc: 'Atacante ágil (+1 daño base)',
  },
};

export const PLAYER_CLASS_LIST: PlayerClass[] = ['Fighter', 'Wizard', 'Rogue'];


// ---------------------------------------------------------------------------
// CORE RULES (phase 1)
// ---------------------------------------------------------------------------

/** Save format version for rooms on disk and save codes. */
export const SAVE_VERSION = 2;
export const SAVE_CODE_PREFIX = 'TBD2-';

/** Attack roll: 2d6. Total <= MISS_MAX misses, total >= CRIT_MIN is a player crit. */
export const ATTACK_MISS_MAX = 3;
export const ATTACK_CRIT_MIN = 11;
export const CRIT_MULTIPLIER = 1.75;

/** Defense: damage reduction = min(DR_CAP, DEF / (DEF + DR_K)). */
export const DR_CAP = 0.5;
export const DR_K = 60;
export const DEFEND_DAMAGE_MULT = 0.8;
/** Ventisca map modifier: extra DEF for players. */
export const FROST_DEF_BONUS = 1;

export function damageReduction(def: number): number {
  const d = Math.max(0, def);
  return Math.min(DR_CAP, d / (d + DR_K));
}

/** Player damage. */
export const DEFAULT_WEAPON_DICE = '1d8';
export const CLASS_DAMAGE_MOD: Record<PlayerClass, number> = { Fighter: 3, Wizard: 3, Rogue: 4 };
export const DMG_MAXHP_PCT = 0.05;
export const DMG_PER_ATK = 0.02;
/** Every N levels adds 1d6 to player damage. */
export const LEVEL_DICE_STEP = 5;

/** Level 1 stats by race, and per-level growth. */
export const RACE_BASE_STATS: Record<Race, { hp: number; def: number; atk: number }> = {
  Human: { hp: 24, def: 15, atk: 4 },
  Elf: { hp: 22, def: 13, atk: 6 },
  Dwarf: { hp: 28, def: 17, atk: 4 },
};
export const HP_PER_LEVEL = 4;
export const ATK_PER_LEVEL = 1;
/** +1 DEF every N levels. */
export const DEF_LEVEL_STEP = 2;
export const ELF_LUCK_BONUS = 3;
export const HUMAN_XP_MULT = 1.1;

/** Skill cooldowns, counted in the player's own turns. */
export type SkillCooldownKey = 'special' | 'skill_safe' | 'skill_pierce' | 'skill_shield';
export const SKILL_COOLDOWNS: Record<SkillCooldownKey, number> = {
  special: 3,
  skill_safe: 4,
  skill_pierce: 4,
  skill_shield: 5,
};
export const SKILL_QTE_BONUS_PER_POINT = 0.05;
export const SPECIAL_MULT = {
  fighterAll: 1.0,
  fighterSingle: 1.6,
  rogue: 1.8,
  wizard: 1.6,
};
export const SKILL_SAFE_MULT = 1.5;
export const SKILL_PIERCE_MULT = 1.4;

/** Suerte (streak). */
export const LUCK_CHANCE = 0.5;
export const LUCK_STREAK_MULTS = [2, 3, 4, 5];
export const LUCK_PER_POINT = 0.02;
export const LUCK_FAIL_HP_PCT = 0.05;

export function luckStreakMultiplier(streak: number): number {
  const idx = Math.max(0, Math.min(LUCK_STREAK_MULTS.length - 1, streak));
  return LUCK_STREAK_MULTS[idx];
}

/** Dodge reductions (percent). */
export const DODGE_PERFECT_PCT = 30;
export const DODGE_MEDIUM_PCT = 15;

/** Status damage per turn as a share of the victim's max HP. */
export const STATUS_TURNS = 2;
export const STATUS_DOT_PCT: Record<'burn' | 'poison', { normal: number; boss: number }> = {
  burn: { normal: 0.04, boss: 0.015 },
  poison: { normal: 0.03, boss: 0.01 },
};

/** Enemies. x = average party level - 1. */
export function enemyDefense(level: number): number {
  return Math.round(10 + 0.6 * level);
}
export function normalEnemyHp(x: number): number {
  return 42 + 6.8 * x + 0.023 * x * x;
}
export function normalEnemyDmg(x: number): number {
  return 6.2 + 1.33 * x + 0.011 * x * x;
}
export function bossHp(x: number, players: number): number {
  return (79 + 12.78 * x + 0.044 * x * x) * (1 + 0.75 * (Math.max(1, players) - 1));
}
export function bossDmg(x: number): number {
  return 4.8 + 1.04 * x + 0.008 * x * x;
}
/** Damage factor by party size (index = players - 1). */
export const NORMAL_DMG_PARTY_FACTOR = [0.9, 1, 1.2];
export const BOSS_DMG_PARTY_FACTOR = [0.9, 1, 0.97];
export function partyFactor(table: number[], players: number): number {
  return table[Math.max(0, Math.min(table.length - 1, players - 1))];
}
export const ENEMY_HIT_MIN = 0.7;
export const ENEMY_HIT_MAX = 1.3;
export const HEAVY_EVERY = 3;
export const HEAVY_MULT = 1.6;
export const BOSS_PHASE2_AT = 0.5;
export const BOSS_PHASE2_DMG_MULT = 1.2;
export const BOSS_AREA_MULT = 0.7;
export type EnemyRole = 'normal' | 'tank' | 'glass';
export const ENEMY_ROLES: Record<EnemyRole, { hp: number; dmg: number }> = {
  normal: { hp: 1, dmg: 1 },
  tank: { hp: 1.15, dmg: 0.9 },
  glass: { hp: 0.88, dmg: 1.1 },
};
export const CELESTIAL_HP_MULT = [1.1, 1.2, 1.3];

/** Healing. */
export const BOSS_WIN_HEAL_FLOOR = 0.5;
export const DEFEAT_HP_PCT = 0.5;
export const POTION_HEAL_PCT = 0.3;
export const FREE_POTIONS_PER_FIGHT = 2;
export const SPRING_HEAL_PCT = 0.2;
export const SPRING_COOLDOWN_MS = 60_000;

export function potionHeal(maxHp: number): number {
  return Math.max(1, Math.round(maxHp * POTION_HEAL_PCT));
}

/** EXP as a share of what the player needs for the next level. */
export const XP_SHARE = {
  normal: 0.4,
  boss: 1.2,
  quest: 0.35,
  event: 0.2,
};
export const XP_SHARE_BY_RARITY: Record<ItemRarity, number> = {
  comun: 0.05,
  raro: 0.08,
  epico: 0.12,
  legendario: 0.18,
};

/** Gold per player. */
export function normalFightGold(level: number): number {
  return 20 + 4 * level;
}
export const BOSS_GOLD_MULT = 5;

/** Tavern dice. */
export const TAVERN_WIN_MIN = 8;
export const TAVERN_WIN_MULT = 2;
export const TAVERN_JACKPOT_MULT = 4;

export const BOSS_KEY_BY_REGION: Record<string, { id: string; label: string }> = {
  valderroble: { id: 'key_valderroble', label: 'Llave de Valderroble' },
  solceniza: { id: 'key_solceniza', label: 'Llave de Solceniza' },
  ventisca: { id: 'key_ventisca', label: 'Llave de Ventisca' },
  'plano-astral': { id: 'key_astral', label: 'Llave Astral' },
};
