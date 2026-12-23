// Phase 37: materials, recipes, upgrades and salvage of Bruno's workshop. The exact data is in CRAFTING.md.
// This file imports only types: constants.ts builds the crafted items from RECIPES.
import type { ItemRarity } from './types.js';

export type MaterialId =
  | 'hierro' | 'cristal_azul' | 'cuero' | 'colmillo' | 'retal' | 'polvora' | 'hierba'
  | 'obsidiana' | 'escama' | 'brasa' | 'aguijon' | 'flor_ceniza' | 'nucleo'
  | 'musgo' | 'piel_sapo' | 'lodo'
  | 'escarcha' | 'piel_yeti' | 'cristal_hielo'
  | 'esencia' | 'polvo' | 'escama_dragon';

export type Materials = Partial<Record<MaterialId, number>>;

export interface MaterialDef {
  id: MaterialId;
  name: string;
  emoji: string;
  rarity: ItemRarity;
  /** Hub of its world (none = every world). */
  world?: string;
  /** Where it comes from, for the player. */
  where: string;
}

const M = (id: MaterialId, emoji: string, name: string, rarity: ItemRarity, world: string | undefined, where: string): MaterialDef => ({
  id,
  name,
  emoji,
  rarity,
  ...(world ? { world } : {}),
  where,
});

export const MATERIAL_LIST: MaterialDef[] = [
  M('hierro', '⛏️', 'Mineral de hierro', 'comun', 'valderroble', 'Bandido del Robledal, Trasgo Minero'),
  M('cristal_azul', '💎', 'Cristal azul', 'raro', 'valderroble', 'Araña de la Mina'),
  M('cuero', '🟫', 'Cuero de lobo', 'comun', 'valderroble', 'Lobo Huargo, Jabalí Acorazado'),
  M('colmillo', '🦷', 'Colmillo', 'raro', 'valderroble', 'Lobo Huargo (raro), Colmillo Alfa, Garrarroja'),
  M('retal', '🧵', 'Retal de tela', 'comun', 'valderroble', 'Trasgo Saqueador, Trasgo Arquero, Bandido del Robledal'),
  M('polvora', '🧨', 'Pólvora trasga', 'comun', 'valderroble', 'Trasgo Minero, Trasgo Lanzabombas'),
  M('hierba', '🌿', 'Hierba curativa', 'comun', 'valderroble', 'Chamán Trasgo, Murciélago Vampiro'),
  M('obsidiana', '🪨', 'Obsidiana', 'raro', 'solceniza', 'Gólem de Magma'),
  M('escama', '🦎', 'Escama ígnea', 'raro', 'solceniza', 'Salamandra Ígnea, Matriarca Salamandra'),
  M('brasa', '🔥', 'Brasa viva', 'raro', 'solceniza', 'Diablillo de Brasa, Sacerdotisa de la Llama'),
  M('aguijon', '🦂', 'Aguijón de escorpión', 'raro', 'solceniza', 'Escorpión de Ceniza, Rey Escorpión'),
  M('flor_ceniza', '🌺', 'Flor de ceniza', 'comun', 'solceniza', 'Espíritu de Humo'),
  M('nucleo', '🌋', 'Núcleo de magma', 'epico', 'solceniza', 'Gólem de Magma (raro), Gusano de Lava, Capitán Brand'),
  M('musgo', '🍃', 'Musgo de bruma', 'comun', 'pantano-bruma', 'Bruja del Lodo'),
  M('piel_sapo', '🐸', 'Piel de sapo', 'raro', 'pantano-bruma', 'Saposaurio'),
  M('lodo', '🖤', 'Lodo negro', 'raro', 'pantano-bruma', 'Bruja del Lodo, Hidra del Pantano'),
  M('escarcha', '❄️', 'Mineral de escarcha', 'raro', 'ventisca', 'Espectro de Escarcha'),
  M('piel_yeti', '🦍', 'Piel de yeti', 'raro', 'ventisca', 'Yeti de las Cumbres'),
  M('cristal_hielo', '🧊', 'Cristal de hielo', 'epico', 'ventisca', 'Espectro de Escarcha (raro), Señor de la Escarcha'),
  M('esencia', '✨', 'Esencia de capitán', 'epico', undefined, 'Capitanes y cofres épicos'),
  M('polvo', '🌟', 'Polvo de estrella', 'legendario', undefined, 'Jefes, Jackpot y desguazar legendarios'),
  M('escama_dragon', '🐉', 'Escama de dragón', 'legendario', 'solceniza', 'Dragón de Ceniza'),
];
export const MATERIALS: Record<string, MaterialDef> = Object.fromEntries(MATERIAL_LIST.map((m) => [m.id, m]));

/** Item id of a material in gifts and pictures. */
export const MATERIAL_PREFIX = 'mat_';
export const materialItemId = (id: string): string => `${MATERIAL_PREFIX}${id}`;
/** The material of an id like "mat_hierro", or null. */
export function materialOfItem(itemId: string): MaterialDef | null {
  return itemId.startsWith(MATERIAL_PREFIX) ? (MATERIALS[itemId.slice(MATERIAL_PREFIX.length)] ?? null) : null;
}

/** Materials of one world and rarity. */
export function worldMaterials(hub: string, rarity?: ItemRarity): MaterialId[] {
  return MATERIAL_LIST.filter((m) => m.world === hub && m.rarity !== 'legendario' && (!rarity || m.rarity === rarity)).map((m) => m.id);
}

// ---------------------------------------------------------------- where materials come from

/** Chance per enemy and player, by picture id of the enemy. Elites give 1 more. */
export const ENEMY_MATERIALS: Record<string, Array<[MaterialId, number]>> = {
  lobo_huargo: [['cuero', 0.35], ['colmillo', 0.1]],
  jabali_acorazado: [['cuero', 0.4]],
  trasgo_saqueador: [['retal', 0.35]],
  trasgo_arquero: [['retal', 0.35]],
  bandido_del_robledal: [['hierro', 0.3], ['retal', 0.25]],
  trasgo_minero: [['hierro', 0.35], ['polvora', 0.25]],
  trasgo_lanzabombas: [['polvora', 0.4]],
  chaman_trasgo: [['hierba', 0.4]],
  murcielago_vampiro: [['hierba', 0.35]],
  arana_de_la_mina: [['cristal_azul', 0.3]],
  caballero_hueco: [['hierro', 0.4]],
  garrarroja: [['colmillo', 1]],
  muelapiedra: [['hierro', 1]],
  escorpion_de_ceniza: [['aguijon', 0.3]],
  salamandra_ignea: [['escama', 0.3]],
  diablillo_de_brasa: [['brasa', 0.3]],
  golem_de_magma: [['obsidiana', 0.35], ['nucleo', 0.1]],
  sacerdotisa_de_la_llama: [['brasa', 0.35]],
  espiritu_de_humo: [['flor_ceniza', 0.4]],
  gusano_de_lava: [['nucleo', 0.25]],
  caballero_calcinado: [['obsidiana', 0.35]],
  saposaurio: [['piel_sapo', 0.3]],
  bruja_del_lodo: [['musgo', 0.35], ['lodo', 0.25]],
  espectro_de_escarcha: [['escarcha', 0.3], ['cristal_hielo', 0.1]],
  yeti_de_las_cumbres: [['piel_yeti', 0.3]],
};
/** An enemy without its own material (worlds that have none yet). */
export const OTHER_ENEMY_MATERIAL: [MaterialId, number] = ['cristal_azul', 0.25];

/** The one a captain or a boss always gives, by the map of the captain or the hub of the boss. */
export const CAPTAIN_MATERIAL: Record<string, MaterialId> = {
  'valderroble-bosque': 'colmillo',
  solceniza: 'aguijon',
  'solceniza-3': 'nucleo',
  'solceniza-5': 'escama',
};
export const BOSS_MATERIAL: Record<string, MaterialId> = {
  solceniza: 'escama_dragon',
  'pantano-bruma': 'lodo',
  ventisca: 'cristal_hielo',
};

export const CRAFT = {
  /** Base stats and traits of a crafted item, against the one enemies drop. */
  power: 0.85,
  /** Materials of a captain (min, max) and its essences (min, max). */
  captainMats: [2, 3],
  captainEssence: [1, 2],
  bossMats: 3,
  bossDust: 1,
  jackpotMats: 3,
  jackpotDust: 1,
  /** Materials of a chest, and essences of an épico one. */
  chestMats: { comun: 2, raro: 3, epico: 3, legendario: 4, maldita: 3, exclusivo: 3 } as Record<ItemRarity, number>,
  chestEssence: 1,
  secretMats: 2,
  /** Blueprints: chance in the chests of its map, and from an enemy that has one. */
  chestPlan: 0.5,
  enemyPlan: 0.1,
  planPrice: { comun: 25, raro: 60, epico: 150, legendario: 400, maldita: 150, exclusivo: 150 } as Record<ItemRarity, number>,
  /** Slots of the workbench and the most of one material in a try. */
  slots: 4,
  maxPerSlot: 9,
  minToTry: 2,
  maxStack: 999,
  dustBonus: 15,
  dustMax: 2,
  brunoBonus: 1,
  brunoMax: 10,
  salvageGold: 0.25,
};

// ---------------------------------------------------------------- recipes

export type RecipeSource =
  /** Bruno sells the blueprint. */
  | { type: 'bruno' }
  /** The merchant of this map sells it. */
  | { type: 'shop'; map: string }
  | { type: 'chest'; map: string }
  /** Picture id of the enemy. */
  | { type: 'enemy'; enemy: string }
  | { type: 'captain'; map: string }
  /** Id of the request, the hunt or the story step that gives it. */
  | { type: 'quest'; id: string }
  /** Opening the stairs of this floor. */
  | { type: 'stairs'; map: string }
  | { type: 'secret' };

export interface Recipe {
  /** Id of the item in ITEMS_BY_ID (equipment comes out as its crafted version). */
  id: string;
  mats: Materials;
  /** Hub of the world of the recipe ('' = secret). */
  world: string;
  source: RecipeSource;
  /** Where the blueprint is, for the player. */
  where: string;
}

const R = (world: string, id: string, mats: Materials, source: RecipeSource, where: string): Recipe => ({ id, mats, world, source, where });
const V = 'valderroble';
const S = 'solceniza';
const BRUNO: [RecipeSource, string] = [{ type: 'bruno' }, 'Lo vende Bruno'];
const SECRET: [RecipeSource, string] = [{ type: 'secret' }, 'Secreta'];

export const RECIPES: Recipe[] = [
  // Valderroble
  R(V, 'potion', { hierba: 2 }, ...BRUNO),
  R(V, 'bomb', { polvora: 2, cristal_azul: 1 }, { type: 'chest', map: 'valderroble-mina' }, 'Cofre de la Mina'),
  R(V, 'weapon_rusty', { hierro: 2, retal: 1 }, ...BRUNO),
  R(V, 'weapon_club', { hierro: 2, cuero: 1 }, ...BRUNO),
  R(V, 'weapon_chipped', { hierro: 2, hierba: 1 }, { type: 'enemy', enemy: 'trasgo_arquero' }, 'Trasgo Arquero'),
  R(V, 'weapon_elven', { hierro: 3, cristal_azul: 1, colmillo: 1 }, { type: 'captain', map: 'valderroble-bosque' }, 'Colmillo Alfa'),
  R(V, 'weapon_bloody', { hierro: 2, colmillo: 2 }, { type: 'quest', id: 'caza-garrarroja' }, 'Garrarroja (caza)'),
  R(V, 'weapon_crossbow', { hierro: 3, cuero: 2, retal: 1 }, { type: 'captain', map: 'valderroble-mina' }, 'Capataz Trasgo'),
  R(V, 'armor_leather', { cuero: 3 }, ...BRUNO),
  R(V, 'armor_patched', { retal: 3 }, ...BRUNO),
  R(V, 'armor_woodshield', { hierro: 1, cuero: 2 }, { type: 'chest', map: 'valderroble' }, 'Cofre de la Aldea'),
  R(V, 'armor_steel', { hierro: 4, cristal_azul: 1 }, { type: 'captain', map: 'valderroble-mina' }, 'Capataz Trasgo'),
  R(V, 'armor_thorns', { cuero: 2, colmillo: 2, hierro: 1 }, { type: 'quest', id: 'caza-muelapiedra' }, 'Muelapiedra (caza)'),
  R(V, 'amulet_clover', { hierba: 2, retal: 1 }, { type: 'quest', id: 'pet-peonza' }, 'Pablito (petición)'),
  R(V, 'amulet_wolf', { colmillo: 1, cuero: 1 }, { type: 'quest', id: 'pet-hacha' }, 'Leñador Iván (petición)'),
  R(V, 'amulet_purse', { retal: 2, cuero: 1 }, ...BRUNO),
  // Solceniza
  R(S, 'agua_fresca', { flor_ceniza: 2, hierba: 1 }, { type: 'shop', map: 'solceniza-3' }, 'Mercader del Piso 3'),
  R(S, 'armor_light', { retal: 3, flor_ceniza: 1, cristal_azul: 1 }, { type: 'chest', map: 'solceniza' }, 'Cofre del Piso 1'),
  R(S, 'capa_ignifuga', { escama: 2, retal: 2, flor_ceniza: 1 }, { type: 'captain', map: 'solceniza' }, 'Rey Escorpión'),
  R(S, 'amulet_dice', { aguijon: 1, obsidiana: 2, cristal_azul: 1 }, { type: 'stairs', map: 'solceniza-2' }, 'Palancas del Piso 2'),
  R(S, 'amulet_flask', { flor_ceniza: 2, cristal_azul: 1, hierba: 1 }, { type: 'quest', id: 'cap2-garrick' }, 'Garrick'),
  R(S, 'weapon_fiery', { obsidiana: 3, brasa: 2, nucleo: 1 }, { type: 'captain', map: 'solceniza-3' }, 'Capitán Brand'),
  R(S, 'weapon_sister', { hierro: 3, obsidiana: 2, escama: 1 }, { type: 'chest', map: 'solceniza-3' }, 'Cofre del Piso 3'),
  R(S, 'guanteletes_de_forja', { obsidiana: 3, nucleo: 1, hierro: 2 }, { type: 'stairs', map: 'solceniza-4' }, 'Braseros del Piso 4'),
  R(S, 'armor_embers', { escama: 3, brasa: 2, obsidiana: 1 }, { type: 'captain', map: 'solceniza-5' }, 'Matriarca Salamandra'),
  R(S, 'armor_twin', { obsidiana: 4, hierro: 2, esencia: 1 }, { type: 'chest', map: 'solceniza-5' }, 'Cofre del Piso 5'),
  R(S, 'amulet_ember', { brasa: 2, nucleo: 1, cristal_azul: 1 }, { type: 'chest', map: 'solceniza-4' }, 'Cofre del Piso 4'),
  R(S, 'amuleto_obsidiana', { obsidiana: 3, escama: 1, esencia: 1 }, { type: 'captain', map: 'solceniza' }, 'Rey Escorpión'),
  R(S, 'brasa_eterna', { brasa: 3, nucleo: 1 }, { type: 'captain', map: 'solceniza-3' }, 'Capitán Brand'),
  R(S, 'bomba_ignea', { polvora: 2, brasa: 1 }, { type: 'chest', map: 'solceniza-2' }, 'Cofre del Piso 2'),
  // Secret: only by trying
  R('', 'elixir', { hierba: 2, flor_ceniza: 1, cristal_azul: 1, esencia: 1 }, ...SECRET),
  R('', 'pocion_sanadora', { hierba: 3, musgo: 1, flor_ceniza: 1 }, ...SECRET),
  R('', 'bomba_racimo', { polvora: 3, brasa: 1, obsidiana: 1 }, ...SECRET),
  R('', 'weapon_astral', { hierro: 5, nucleo: 1, escama_dragon: 1, polvo: 1 }, ...SECRET),
  R('', 'weapon_titan_hammer', { hierro: 6, obsidiana: 3, escama_dragon: 1, polvo: 1 }, ...SECRET),
  R('', 'amulet_emperor_eye', { cristal_hielo: 1, nucleo: 1, esencia: 2, polvo: 1 }, ...SECRET),
];
export const RECIPES_BY_ID: Record<string, Recipe> = Object.fromEntries(RECIPES.map((r) => [r.id, r]));

/** Crafted equipment has its own id, so it never mixes with the one enemies drop. */
export const CRAFTED_PREFIX = 'craft_';
export const craftedId = (itemId: string): string => `${CRAFTED_PREFIX}${itemId}`;
export const baseItemId = (itemId: string): string => (itemId.startsWith(CRAFTED_PREFIX) ? itemId.slice(CRAFTED_PREFIX.length) : itemId);

const entries = (mats: Materials): Array<[MaterialId, number]> => (Object.entries(mats) as Array<[MaterialId, number]>).filter(([, n]) => n > 0);
export { entries as materialEntries };

export function sumMaterials(mats: Materials): number {
  return entries(mats).reduce((sum, [, n]) => sum + n, 0);
}

export function hasMaterials(have: Materials | undefined, need: Materials): boolean {
  return entries(need).every(([id, n]) => (have?.[id] ?? 0) >= n);
}

/** The recipe of exactly these materials. */
export function recipeOf(mats: Materials): Recipe | null {
  const mine = entries(mats);
  return RECIPES.find((r) => entries(r.mats).length === mine.length && mine.every(([id, n]) => r.mats[id] === n)) ?? null;
}

/** "2 Mineral de hierro + 1 Cristal azul" */
export function materialsText(mats: Materials): string {
  return entries(mats).map(([id, n]) => `${n} ${MATERIALS[id].name}`).join(' + ');
}

/** A saved or received list, only with known materials and whole amounts. */
export function cleanMaterials(raw: unknown, max = CRAFT.maxStack): Materials {
  const out: Materials = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const [id, v] of Object.entries(raw as Record<string, unknown>)) {
    const n = Math.floor(Number(v));
    if (Object.hasOwn(MATERIALS, id) && Number.isFinite(n) && n > 0) out[id as MaterialId] = Math.min(max, n);
  }
  return out;
}

export function cleanRecipes(raw: unknown): string[] {
  return Array.isArray(raw) ? [...new Set(raw.filter((x): x is string => typeof x === 'string' && Object.hasOwn(RECIPES_BY_ID, x)))] : [];
}

// ---------------------------------------------------------------- upgrades and salvage

const UPGRADE_MATS: Materials[] = [
  { hierro: 2 },
  { hierro: 3, cristal_azul: 1 },
  { obsidiana: 2, cristal_azul: 1, esencia: 1 },
  { obsidiana: 3, nucleo: 1, esencia: 1 },
  { escarcha: 2, cristal_hielo: 1, esencia: 2 },
];

/** Materials to go up to `nextLevel` (1-5). From épico on, 1 more of each. */
export function upgradeMaterials(rarity: ItemRarity, nextLevel: number): Materials {
  const base = UPGRADE_MATS[nextLevel - 1] ?? {};
  const more = rarity === 'comun' || rarity === 'raro' ? 0 : 1;
  return Object.fromEntries(entries(base).map(([id, n]) => [id, n + more]));
}

/** How many materials an item gives when it is taken apart (min, max). */
export const SALVAGE_COUNT: Record<ItemRarity, [number, number]> = {
  comun: [1, 2],
  raro: [2, 3],
  epico: [3, 4],
  legendario: [4, 5],
  maldita: [3, 4],
  exclusivo: [3, 4],
};
/** What an item of each kind is made of. */
export const SALVAGE_BASIC: Record<string, MaterialId[]> = {
  weapon: ['hierro'],
  armor: ['cuero', 'retal'],
  amulet: ['retal', 'hierba'],
};

/** Materials and blueprints one player got from a fight, a chest or a secret. */
export interface CraftGain {
  mats: Materials;
  recipes: string[];
}
