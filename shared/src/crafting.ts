// Phase 37: materials, recipes, upgrades and salvage of Bruno's workshop. The exact data is in CRAFTING.md.
// Phase 38: gems, elements, traits of upgraded items and the nodes of the maps.
// This file imports only types: constants.ts builds the crafted items from RECIPES.
import type { ItemRarity, StatusKind } from './types.js';

export type ElementId = 'fuego' | 'hielo' | 'veneno' | 'rayo' | 'sombra' | 'luz';
export type GemId = 'gem_rubi' | 'gem_zafiro' | 'gem_esmeralda' | 'gem_topacio' | 'gem_onix' | 'gem_perla';

export type MaterialId =
  | 'hierro' | 'cristal_azul' | 'cuero' | 'colmillo' | 'retal' | 'polvora' | 'hierba'
  | 'obsidiana' | 'escama' | 'brasa' | 'aguijon' | 'flor_ceniza' | 'nucleo'
  | 'musgo' | 'piel_sapo' | 'lodo'
  | 'escarcha' | 'piel_yeti' | 'cristal_hielo'
  | 'esencia' | 'polvo' | 'escama_dragon' | 'diente_gruk'
  | GemId;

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
  /** Phase 38: a gem of this element. It goes in the socket of an item, never in a recipe. */
  gem?: ElementId;
}

const M = (id: MaterialId, emoji: string, name: string, rarity: ItemRarity, world: string | undefined, where: string): MaterialDef => ({
  id,
  name,
  emoji,
  rarity,
  ...(world ? { world } : {}),
  where,
});

const G = (id: GemId, emoji: string, name: string, gem: ElementId, where: string): MaterialDef => ({ ...M(id, emoji, name, 'epico', undefined, where), gem });

export const MATERIAL_LIST: MaterialDef[] = [
  M('hierro', '⛏️', 'Mineral de hierro', 'comun', 'valderroble', 'Vetas de la Mina, Bandido del Robledal, Trasgo Minero'),
  M('cristal_azul', '💎', 'Cristal azul', 'raro', 'valderroble', 'Vetas de la Mina, Araña de la Mina'),
  M('cuero', '🟫', 'Cuero de lobo', 'comun', 'valderroble', 'Lobo Huargo, Jabalí Acorazado'),
  M('colmillo', '🦷', 'Colmillo', 'raro', 'valderroble', 'Lobo Huargo (raro), Colmillo Alfa, Garrarroja'),
  M('retal', '🧵', 'Retal de tela', 'comun', 'valderroble', 'Trasgo Saqueador, Trasgo Arquero, Bandido del Robledal'),
  M('polvora', '🧨', 'Pólvora trasga', 'comun', 'valderroble', 'Trasgo Minero, Trasgo Lanzabombas'),
  M('hierba', '🌿', 'Hierba curativa', 'comun', 'valderroble', 'Plantas del Bosque y la Aldea, Chamán Trasgo, Murciélago Vampiro'),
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
  M('polvo', '🌟', 'Polvo de estrella', 'legendario', undefined, 'Jefes y Jackpot'),
  M('diente_gruk', '👑', 'Diente de Gruk', 'legendario', 'valderroble', 'Rey Trasgo Gruk'),
  M('escama_dragon', '🐉', 'Escama de dragón', 'legendario', 'solceniza', 'Dragón de Ceniza'),
  G('gem_rubi', '🔴', 'Rubí', 'fuego', 'Dragón de Ceniza, Matriarca Salamandra'),
  G('gem_zafiro', '🔵', 'Zafiro', 'hielo', 'Señor de la Escarcha, Espectro de Escarcha (muy raro)'),
  G('gem_esmeralda', '🟢', 'Esmeralda', 'veneno', 'Rey Escorpión, Hidra del Pantano'),
  G('gem_topacio', '🟡', 'Topacio', 'rayo', 'Capitán Brand, Rey Trasgo Gruk (raro)'),
  G('gem_onix', '⚫', 'Ónix', 'sombra', 'Caballero Hueco, Bruja del Lodo (raro)'),
  G('gem_perla', '⚪', 'Perla', 'luz', 'Jackpot y secretos'),
];
export const MATERIALS: Record<string, MaterialDef> = Object.fromEntries(MATERIAL_LIST.map((m) => [m.id, m]));

/** Item id of a material in gifts and pictures. */
export const MATERIAL_PREFIX = 'mat_';
export const materialItemId = (id: string): string => `${MATERIAL_PREFIX}${id}`;
/** The material of an id like "mat_hierro", or null. */
export function materialOfItem(itemId: string): MaterialDef | null {
  return itemId.startsWith(MATERIAL_PREFIX) ? (MATERIALS[itemId.slice(MATERIAL_PREFIX.length)] ?? null) : null;
}

/** Materials of one world and rarity (gems belong to none). */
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
  colacandente: [['aguijon', 1]],
  yunque: [['nucleo', 1]],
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
  valderroble: 'diente_gruk',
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
  /** Phase 52: beating the boss of this world. */
  | { type: 'boss'; hub: string }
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
const P = 'pantano-bruma';
const N = 'ventisca';
const BRUNO: [RecipeSource, string] = [{ type: 'bruno' }, 'Lo vende Bruno'];
const GRUK: [RecipeSource, string] = [{ type: 'boss', hub: V }, 'Vence al Rey Trasgo Gruk'];
const DRAGON: [RecipeSource, string] = [{ type: 'boss', hub: S }, 'Vence al Dragón de Ceniza'];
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
  R(V, 'amuleto_manantial', { hierba: 2, cristal_azul: 2 }, { type: 'chest', map: 'valderroble-mina' }, 'Cofre de la Mina'),
  R(V, 'amuleto_pluma', { cuero: 2, retal: 2, hierba: 1 }, { type: 'captain', map: 'valderroble-bosque' }, 'Colmillo Alfa'),
  R(V, 'gruk_corona', { diente_gruk: 1, hierro: 3, cristal_azul: 1 }, ...GRUK),
  R(V, 'gruk_garrote', { diente_gruk: 1, hierro: 2, cuero: 3 }, ...GRUK),
  R(V, 'gruk_cuerno', { diente_gruk: 1, colmillo: 2, retal: 2 }, ...GRUK),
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
  R(S, 'amuleto_purga', { flor_ceniza: 3, esencia: 1 }, { type: 'chest', map: 'solceniza-2' }, 'Cofre del Piso 2'),
  R(S, 'amuleto_escama', { escama: 2, obsidiana: 2, esencia: 1 }, { type: 'captain', map: 'solceniza-5' }, 'Matriarca Salamandra'),
  R(S, 'dragon_escama', { escama_dragon: 1, escama: 3, obsidiana: 2 }, ...DRAGON),
  R(S, 'dragon_garra', { escama_dragon: 1, obsidiana: 4, aguijon: 2 }, ...DRAGON),
  R(S, 'dragon_corazon', { escama_dragon: 1, nucleo: 2, brasa: 3 }, ...DRAGON),
  // Pantano
  R(P, 'antidoto_bruma', { musgo: 2, hierba: 1 }, { type: 'shop', map: P }, 'Mercader del Pantano'),
  R(P, 'bomba_lodo', { polvora: 2, lodo: 1 }, { type: 'chest', map: P }, 'Cofre del Pantano'),
  R(P, 'amulet_whistle', { piel_sapo: 1, hierro: 2 }, { type: 'enemy', enemy: 'saposaurio' }, 'Saposaurio'),
  R(P, 'amulet_bond', { musgo: 2, lodo: 1, esencia: 1 }, { type: 'captain', map: P }, 'Capitán del Pantano'),
  R(P, 'coraza_sapo', { piel_sapo: 3, cuero: 1 }, { type: 'chest', map: P }, 'Cofre del Pantano'),
  R(P, 'daga_lodo', { hierro: 2, lodo: 2 }, { type: 'enemy', enemy: 'bruja_del_lodo' }, 'Bruja del Lodo'),
  // Ventisca
  R(N, 'te_montana', { hierba: 1, escarcha: 1 }, { type: 'shop', map: N }, 'Mercader de Ventisca'),
  R(N, 'bomba_escarcha', { polvora: 2, escarcha: 1 }, { type: 'chest', map: N }, 'Cofre de Ventisca'),
  R(N, 'weapon_ice', { escarcha: 3, cristal_hielo: 1, hierro: 2 }, { type: 'captain', map: N }, 'Capitán de Ventisca'),
  R(N, 'armor_glacial', { escarcha: 2, piel_yeti: 2, cristal_hielo: 1 }, { type: 'chest', map: N }, 'Cofre de Ventisca'),
  R(N, 'amulet_blackflake', { cristal_hielo: 1, lodo: 1, escarcha: 2 }, { type: 'enemy', enemy: 'espectro_de_escarcha' }, 'Espectro de Escarcha'),
  R(N, 'abrigo_yeti', { piel_yeti: 3, retal: 1 }, { type: 'enemy', enemy: 'yeti_de_las_cumbres' }, 'Yeti de las Cumbres'),
  // Secret: only by trying
  R('', 'elixir', { hierba: 2, flor_ceniza: 1, cristal_azul: 1, esencia: 1 }, ...SECRET),
  R('', 'pocion_sanadora', { hierba: 3, musgo: 1, flor_ceniza: 1 }, ...SECRET),
  R('', 'bomba_racimo', { polvora: 3, brasa: 1, obsidiana: 1 }, ...SECRET),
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

// ---------------------------------------------------------------- Phase 38: elements, gems and traits

export interface ElementDef {
  id: ElementId;
  name: string;
  emoji: string;
  color: string;
  /** What it costs to infuse an item, besides ENCHANT.infuseGold. */
  mats: Materials;
  /** Statuses a hit can put, with their chance. Luz heals a part of the damage instead. */
  procs: Array<{ kind: StatusKind; chance: number }>;
  heal?: number;
  /** Statuses that last 1 turn less with an armor of this element. */
  resists: StatusKind[];
  gem: GemId;
}

const E = (def: ElementDef): [ElementId, ElementDef] => [def.id, def];
export const ELEMENTS = Object.fromEntries([
  E({ id: 'fuego', name: 'Fuego', emoji: '🔥', color: '#ff7a3c', mats: { brasa: 2 }, procs: [{ kind: 'burn', chance: 0.12 }], resists: ['burn'], gem: 'gem_rubi' }),
  E({ id: 'hielo', name: 'Hielo', emoji: '❄️', color: '#7fd8ff', mats: { cristal_hielo: 1, escarcha: 1 }, procs: [{ kind: 'slow', chance: 0.1 }, { kind: 'frozen', chance: 0.03 }], resists: ['slow', 'frozen'], gem: 'gem_zafiro' }),
  E({ id: 'veneno', name: 'Veneno', emoji: '🧪', color: '#7ad14b', mats: { aguijon: 2 }, procs: [{ kind: 'poison', chance: 0.12 }], resists: ['poison'], gem: 'gem_esmeralda' }),
  E({ id: 'rayo', name: 'Rayo', emoji: '⚡', color: '#ffd84a', mats: { cristal_azul: 3 }, procs: [{ kind: 'stun', chance: 0.05 }], resists: ['stun'], gem: 'gem_topacio' }),
  E({ id: 'sombra', name: 'Sombra', emoji: '🌑', color: '#a98bff', mats: { lodo: 2 }, procs: [{ kind: 'weak', chance: 0.1 }], resists: ['weak'], gem: 'gem_onix' }),
  E({ id: 'luz', name: 'Luz', emoji: '☀️', color: '#fff0a8', mats: { hierba: 2, cristal_azul: 1 }, procs: [], heal: 0.03, resists: ['cursed'], gem: 'gem_perla' }),
]) as Record<ElementId, ElementDef>;
export const ELEMENT_LIST: ElementDef[] = Object.values(ELEMENTS);

/** What an upgraded item or an amulet with gems gives. crit, hp, def and luck are part of the stats of the player. */
export type GearStat =
  | 'crit' | 'hp' | 'def' | 'luck'
  | 'steal' | 'elite' | 'boss' | 'finish'
  | 'cut' | 'thorns' | 'first'
  | 'gold' | 'xp' | 'mats' | 'heal';

export const ENCHANT = {
  /** Gold of infusing, by tier of the hardest world visited. */
  infuseGold: 50,
  /** A gem in a weapon: added to the chance of its element, or its chance when the weapon has no element. */
  gemPlus: 0.04,
  gemAlone: 0.06,
  /** The same for Luz, which heals instead of having a chance. */
  gemPlusHeal: 0.01,
  gemAloneHeal: 0.015,
  /** Aturdido and Congelado on bosses. */
  bossControl: 0.5,
  /** Armor against Aturdido and Congelado, which only last 1 turn: chance to avoid them. */
  resistLostTurn: 0.5,
  /** Fuego armor against the Calor (its Quemadura is one of the statuses it resists). */
  fireHeat: 0.75,
  /** "Finish" trait: enemies under this part of their HP. */
  finishBelow: 0.3,
  /** Upgrade levels that give a trait. */
  traitLevels: [3, 5],
  sockets: { comun: 0, raro: 1, maldita: 1, epico: 2, legendario: 3, exclusivo: 3 } as Record<ItemRarity, number>,
  /** Chances of a gem. */
  bossGem: 0.5,
  captainGem: 0.2,
  otherCaptainGem: 0.05,
  jackpotGem: 1,
  secretGem: 0.15,
  salvageGem: { epico: 0.15, exclusivo: 0.15, legendario: 0.5 } as Partial<Record<ItemRarity, number>>,
};

/** What a gem gives in an amulet. */
export const AMULET_GEMS: Record<GemId, { stat: GearStat; value: number; text: string }> = {
  gem_rubi: { stat: 'luck', value: 1, text: '+1 Suerte' },
  gem_zafiro: { stat: 'crit', value: 3, text: '+3% de crítico' },
  gem_esmeralda: { stat: 'hp', value: 5, text: '+5 Vida máx.' },
  gem_topacio: { stat: 'gold', value: 0.05, text: '+5% de oro' },
  gem_onix: { stat: 'xp', value: 0.05, text: '+5% de EXP' },
  gem_perla: { stat: 'heal', value: 0.03, text: '+3% de curación' },
};

export interface GearTraitDef {
  id: string;
  kind: 'weapon' | 'armor' | 'amulet';
  stat: GearStat;
  value: number;
  text: string;
}
const T = (kind: GearTraitDef['kind'], id: string, stat: GearStat, value: number, text: string): GearTraitDef => ({ id, kind, stat, value, text });
/** One of these at +3 and another one at +5, at random. */
export const GEAR_TRAITS: GearTraitDef[] = [
  T('weapon', 'w_crit', 'crit', 5, '+5% de crítico'),
  T('weapon', 'w_steal', 'steal', 0.03, 'Robo de vida del 3%'),
  T('weapon', 'w_elite', 'elite', 0.1, '+10% de daño a élites y capitanes'),
  T('weapon', 'w_boss', 'boss', 0.08, '+8% de daño a jefes'),
  T('weapon', 'w_finish', 'finish', 0.1, '+10% de daño a enemigos con menos del 30% de vida'),
  T('armor', 'a_cut', 'cut', 0.04, '-4% de daño recibido'),
  T('armor', 'a_thorns', 'thorns', 0.08, 'Devuelve el 8% del daño recibido'),
  T('armor', 'a_hp', 'hp', 6, '+6 Vida máx.'),
  T('armor', 'a_def', 'def', 1, '+1 Defensa'),
  T('armor', 'a_first', 'first', 0.1, 'El primer golpe de cada combate te hace -10%'),
  T('amulet', 'm_luck', 'luck', 1, '+1 Suerte'),
  T('amulet', 'm_gold', 'gold', 0.1, '+10% de oro'),
  T('amulet', 'm_mats', 'mats', 0.1, '+10% de materiales de enemigos'),
  T('amulet', 'm_xp', 'xp', 0.05, '+5% de EXP'),
  T('amulet', 'm_heal', 'heal', 0.05, '+5% de curación'),
];
export const GEAR_TRAITS_BY_ID: Record<string, GearTraitDef> = Object.fromEntries(GEAR_TRAITS.map((t) => [t.id, t]));

/** Phase 38: what one player did to one item (saved by item id, like its upgrade level). */
export interface ItemMods {
  element?: ElementId;
  gems?: GemId[];
  /** GEAR_TRAITS ids. */
  traits?: string[];
}

export const canInfuse = (kind: string): boolean => kind === 'weapon' || kind === 'armor';
export const isGemId = (id: string): id is GemId => Boolean(MATERIALS[id]?.gem);

/** How many traits an item of this upgrade level has. */
export const traitCount = (level: number): number => ENCHANT.traitLevels.filter((l) => level >= l).length;

/** Traits and amulet gems of one item, added up. */
export function modStats(kind: string, mods: ItemMods | undefined): Partial<Record<GearStat, number>> {
  const out: Partial<Record<GearStat, number>> = {};
  const all = [...(mods?.traits ?? []).map((id) => GEAR_TRAITS_BY_ID[id]), ...(kind === 'amulet' ? (mods?.gems ?? []).map((g) => AMULET_GEMS[g]) : [])];
  for (const t of all) if (t) out[t.stat] = (out[t.stat] ?? 0) + t.value;
  return out;
}

/** Elements of a weapon with the chance of each status, gems included. `heal` is the part of the damage that heals. */
export function weaponElements(mods: ItemMods | undefined): Array<{ element: ElementId; procs: Array<{ kind: StatusKind; chance: number }>; heal: number }> {
  const gems = mods?.gems ?? [];
  return ELEMENT_LIST.flatMap((def) => {
    const own = mods?.element === def.id;
    const n = gems.filter((g) => g === def.gem).length;
    if (!own && n === 0) return [];
    // Without an element in the weapon the first gem gives its own
    const alone = !own && !mods?.element;
    const plus = ENCHANT.gemPlus * (alone ? n - 1 : n) + (alone ? ENCHANT.gemAlone : 0);
    const heal = def.heal ? (own ? def.heal : 0) + ENCHANT.gemPlusHeal * (alone ? n - 1 : n) + (alone ? ENCHANT.gemAloneHeal : 0) : 0;
    const main = def.procs[0]?.chance ?? 1;
    // The second status of Hielo keeps its proportion
    return [{ element: def.id, procs: def.procs.map((p) => ({ kind: p.kind, chance: ((own ? main : 0) + plus) * (p.chance / main) })), heal }];
  });
}

/** Elements an armor resists: its own and the ones of its gems. */
export function armorElements(mods: ItemMods | undefined): ElementId[] {
  return ELEMENT_LIST.filter((d) => mods?.element === d.id || mods?.gems?.includes(d.gem)).map((d) => d.id);
}

/** Saved marks of the items, only the ones the game knows. `kindOf` gives the kind and rarity of an item id. */
export function cleanItemMods(raw: unknown, kindOf: (id: string) => { kind: string; rarity: ItemRarity } | undefined): Record<string, ItemMods> {
  const out: Record<string, ItemMods> = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const [id, v] of Object.entries(raw as Record<string, unknown>)) {
    const def = kindOf(id);
    if (!def || !v || typeof v !== 'object') continue;
    const { element, gems, traits } = v as Record<string, unknown>;
    const mods: ItemMods = {};
    if (typeof element === 'string' && Object.hasOwn(ELEMENTS, element) && canInfuse(def.kind)) mods.element = element as ElementId;
    const okGems = (Array.isArray(gems) ? gems : []).filter((g): g is GemId => typeof g === 'string' && Object.hasOwn(MATERIALS, g) && isGemId(g));
    if (okGems.length && ENCHANT.sockets[def.rarity]) mods.gems = okGems.slice(0, ENCHANT.sockets[def.rarity]);
    const okTraits = (Array.isArray(traits) ? traits : []).filter((t): t is string => typeof t === 'string' && Object.hasOwn(GEAR_TRAITS_BY_ID, t) && GEAR_TRAITS_BY_ID[t].kind === def.kind);
    if (okTraits.length) mods.traits = [...new Set(okTraits)].slice(0, ENCHANT.traitLevels.length);
    if (Object.keys(mods).length) out[id] = mods;
  }
  return out;
}

/** Gems of a boss (by hub), a captain (by map) and the enemies that can have one: [gem, chance]. */
export const BOSS_GEM: Record<string, [GemId, number]> = {
  valderroble: ['gem_topacio', 0.1],
  solceniza: ['gem_rubi', ENCHANT.bossGem],
  'pantano-bruma': ['gem_esmeralda', ENCHANT.bossGem],
  ventisca: ['gem_zafiro', ENCHANT.bossGem],
};
export const CAPTAIN_GEM: Record<string, GemId> = {
  solceniza: 'gem_esmeralda',
  'solceniza-3': 'gem_topacio',
  'solceniza-5': 'gem_rubi',
};
export const ENEMY_GEM: Record<string, [GemId, number]> = {
  caballero_hueco: ['gem_onix', 0.2],
  bruja_del_lodo: ['gem_onix', 0.03],
  espectro_de_escarcha: ['gem_zafiro', 0.01],
};

// ---------------------------------------------------------------- Phase 38: gathering

export type NodeKind = Extract<MaterialId, 'hierro' | 'cristal_azul' | 'obsidiana' | 'escarcha' | 'hierba' | 'flor_ceniza' | 'musgo'>;

/** A vein in the rock (`ore`) or a plant. `art` is its picture, `empty` the one after gathering. */
export const NODE_KINDS: Record<NodeKind, { ore: boolean; name: string; art: string; empty: string }> = {
  hierro: { ore: true, name: 'Veta de hierro', art: 'vein_hierro', empty: 'vein_empty' },
  cristal_azul: { ore: true, name: 'Veta de cristal azul', art: 'vein_cristal_azul', empty: 'vein_empty' },
  obsidiana: { ore: true, name: 'Veta de obsidiana', art: 'vein_obsidiana', empty: 'vein_empty' },
  escarcha: { ore: true, name: 'Veta de escarcha', art: 'vein_escarcha', empty: 'vein_empty' },
  hierba: { ore: false, name: 'Hierba curativa', art: 'plant_hierba', empty: 'plant_empty' },
  flor_ceniza: { ore: false, name: 'Flor de ceniza', art: 'plant_flor_ceniza', empty: 'plant_empty' },
  musgo: { ore: false, name: 'Musgo de bruma', art: 'plant_musgo', empty: 'plant_empty' },
};
export const MAX_NODES = 40;
export const NODE_RESPAWN_MS = 5 * 60_000;
/** Materials of one node (min, max). */
export const NODE_AMOUNT: [number, number] = [1, 2];

export interface MapNodeDef {
  id: string;
  kind: NodeKind;
  x: number;
  y: number;
}
