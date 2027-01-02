// Phase 25: which picture each thing of the game uses. Files live in client/public/art/<type>/<id>.png (64x64).
import { baseItemId } from './crafting.js';
import { CELESTIAL_NAME_PREFIX, DISCOVER_ENEMY_PREFIX, ITEMS_BY_ID, REGION_BOSSES, REGION_TRAITS } from './constants.js';
import { DECOR_BY_ID } from './decor.js';
import { isTreeAction, treeActionId } from './loadout.js';
import type { CombatRow, EnemyAct, PlayerClass, PublicPlayerState, Race, SlotSymbol, StatusKind } from './types.js';

export const ART_TYPES = ['characters', 'npcs', 'enemies', 'bosses', 'items', 'skills', 'statuses', 'traits', 'tiles', 'ground', 'critters', 'nodes', 'elements', 'scenes'] as const;
export type ArtType = (typeof ART_TYPES)[number];

/** The wide scenes are 1920x1080 WebP (a PNG of that size is too heavy); everything else is PNG. */
export const artExt = (type: ArtType): 'png' | 'webp' => (type === 'scenes' ? 'webp' : 'png');

export interface ArtRef {
  type: ArtType;
  id: string;
}

export const ART_SIZE = 64;

/** Phase 42: wide pictures (16:9) behind the chapter cards and the lobby. They are not cut from a sheet. */
export const SCENE_ART: Record<string, string> = {
  title: 'Portada (inicio del juego)',
  chapter_1: 'Capítulo 1',
  chapter_2: 'Capítulo 2',
  // Phase 54: behind the fights (`_noche`: at night, `_arriba`: seen from above, for the bosses)
  fight_aldea: 'Pelea · Aldea',
  fight_aldea_noche: 'Pelea · Aldea de noche',
  fight_bosque: 'Pelea · Bosque',
  fight_bosque_noche: 'Pelea · Bosque de noche',
  fight_mina: 'Pelea · Mina',
  fight_campamento: 'Pelea · Campamento',
  fight_campamento_noche: 'Pelea · Campamento de noche',
  fight_claro: 'Pelea · Claro Secreto',
  fight_claro_noche: 'Pelea · Claro Secreto de noche',
  fight_solceniza_1: 'Pelea · Solceniza, piso 1',
  fight_solceniza_2: 'Pelea · Solceniza, piso 2',
  fight_solceniza_3: 'Pelea · Solceniza, piso 3',
  fight_solceniza_4: 'Pelea · Solceniza, piso 4',
  fight_solceniza_5: 'Pelea · Solceniza, piso 5',
  fight_duelo: 'Pelea · Duelo entre jugadores',
  fight_gruk_arriba: 'Pelea · Gruk, desde arriba',
  fight_dragon_arriba: 'Pelea · Dragón, desde arriba',
};
export const SCENE_WIDTH = 1920;
export const SCENE_HEIGHT = 1080;

/** The pictures of the slot machine. */
export function slotArt(symbol: SlotSymbol): ArtRef {
  return { type: 'items', id: `slot_${symbol}` };
}
export const CELESTIAL_ART_ID = 'criatura_celeste';

/** "Dragón Menor de Ceniza" -> "dragon_menor_de_ceniza". */
export function artSlug(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

const BOSS_NAMES = new Set(Object.values(REGION_BOSSES).map((b) => b.name));

/** Pictures drawn under an older name. */
const OLD_ART_IDS: Record<string, string> = { dragon_de_ceniza: 'dragon_menor_de_ceniza' };

/** Enemy or boss by its name in the fight ("Lobo Huargo II" uses the same picture as "Lobo Huargo"). */
export function enemyArt(name: string): ArtRef {
  if (name.startsWith(CELESTIAL_NAME_PREFIX)) return { type: 'bosses', id: CELESTIAL_ART_ID };
  const base = name.replace(/ (I|II|III|IV|V|VI|VII|VIII|IX|\d+)$/, '');
  const id = artSlug(base);
  return { type: BOSS_NAMES.has(base) ? 'bosses' : 'enemies', id: OLD_ART_IDS[id] ?? id };
}

/** Phase 53: pictures made for the map, by name: bosses, captains and hunts. */
export const MAP_FOE_ART: Record<string, string> = {
  'Rey Trasgo Gruk': 'gruk',
  'Dragón de Ceniza': 'dragon_ceniza',
  'Colmillo Alfa': 'colmillo_alfa',
  'Capataz Trasgo': 'capataz_trasgo',
  'Rey Escorpión': 'rey_escorpion',
  'Capitán Brand el Calcinado': 'capitan_brand',
  'Matriarca Salamandra': 'matriarca_salamandra',
  Garrarroja: 'garrarroja',
  Muelapiedra: 'muelapiedra',
};

/** Pictures of an enemy in the order they are tried. In a fight its portrait goes first; on the map, the one made for the map. */
export function foeArts(name: string, where: 'fight' | 'map'): ArtRef[] {
  const portrait = enemyArt(name);
  const id = MAP_FOE_ART[name];
  if (!id) return [portrait];
  const onMap: ArtRef = { type: 'bosses', id };
  return where === 'map' ? [onMap, portrait] : [portrait, onMap];
}

/** Phase 26: Grimorio id of an enemy, captain or boss the group has met. */
export function enemyDiscoverId(name: string): string {
  return `${DISCOVER_ENEMY_PREFIX}${enemyArt(name).id}`;
}

/** class_race, e.g. fighter_elf. */
export function characterArt(playerClass: PlayerClass, race: Race | null | undefined): ArtRef {
  return { type: 'characters', id: `${playerClass}_${race ?? 'Human'}`.toLowerCase() };
}

/** Phase 50: the same character from behind, for the fights against bosses. */
export function characterBackArt(playerClass: PlayerClass, race: Race | null | undefined): ArtRef {
  return { type: 'characters', id: `${characterArt(playerClass, race).id}_back` };
}

/** Its walking pictures for the map: 3 x 4 squares of 96 px (front, side, back, and sitting / happy / looking around). */
export function characterWalkArt(playerClass: PlayerClass, race: Race | null | undefined): ArtRef {
  return { type: 'characters', id: `${characterArt(playerClass, race).id}_walk` };
}

/** Speakers whose picture is not called like them. */
const SPEAKER_ART: Record<string, string> = {
  nuria_la_aguadora: 'superviviente_solc',
  mateo_el_zapador: 'herido_solc',
  clara_la_enfermera: 'clara_enfermera',
  fermin_el_armero: 'fermin_armero',
  ines_la_mensajera: 'ines_mensajera',
  ines_la_lenadora: 'ines_lenadora',
  rosa_la_panadera: 'rosa_panadera',
};

export function npcArt(speaker: string): ArtRef {
  const id = artSlug(speaker);
  return { type: 'npcs', id: SPEAKER_ART[id] ?? id };
}

/** Items that use the picture of another one. Phase 52: trophies take the ones of retired items. */
const SHARED_ITEM_ART: Record<string, string> = {
  mat_escama_dragon: 'escama_del_dragon',
  dragon_escama: 'escama_del_dragon',
  dragon_corazon: 'amulet_ash_heart',
  gruk_corona: 'amulet_goblin_crown',
};

export function itemArt(itemId: string): ArtRef {
  // Phase 37: a crafted item uses the picture of the one enemies drop. Phase 38: gems have no "mat_"
  if (itemId.startsWith('mat_gem_')) return { type: 'items', id: itemId.slice('mat_'.length) };
  return { type: 'items', id: SHARED_ITEM_ART[itemId] ?? baseItemId(itemId) };
}

/** Icons of the fight that are not statuses: Maná, the rows and the job of an enemy. */
export type FightMark = 'mana' | `row_${CombatRow}` | `act_${EnemyAct}`;
export function markArt(mark: FightMark): ArtRef {
  return { type: 'statuses', id: mark };
}

export function statusArt(kind: StatusKind): ArtRef {
  return { type: 'statuses', id: kind };
}

/** Map rule of a region. The Valderroble areas share one rule, so they share one picture. */
export function traitArt(regionId: string): ArtRef {
  return { type: 'traits', id: artSlug(REGION_TRAITS[regionId]?.name ?? regionId) };
}

/** Tree skill or scroll skill. A scroll and the skill it teaches share the scroll's picture. */
export function skillArt(skillId: string): ArtRef {
  return ITEMS_BY_ID[skillId] ? itemArt(skillId) : { type: 'skills', id: skillId };
}

/** Skill as a combat action: the special goes by class and the race skill by race. */
export function skillActionArt(action: string, p: Pick<PublicPlayerState, 'playerClass' | 'race'>): ArtRef {
  if (isTreeAction(action)) return skillArt(treeActionId(action));
  if (action === 'special') return skillArt(`special_${p.playerClass}`.toLowerCase());
  if (action === 'skill_race') return skillArt(`race_${p.race ?? 'Human'}`.toLowerCase());
  return skillArt(action);
}

/** Phase 25B: a picture with several drawings in a grid on magenta, cut by the "Arte" tab of the map editor. */
export interface ArtSheet {
  id: string;
  /** Folder of its files. */
  type: ArtType;
  cols: number;
  rows: number;
  /** Left to right, top to bottom. */
  ids: string[];
  /** Size in px of each saved picture (square). Missing = ART_SIZE. */
  sizes?: Record<string, number>;
}

/** Big decorations are saved bigger so they stay sharp: 64 px per drawn square, max 256. */
export function tileArtSize(id: string): number {
  const d = DECOR_BY_ID[id];
  if (!d) return ART_SIZE;
  return Math.min(256, ART_SIZE * Math.ceil(Math.max(d.dw, d.dh)));
}

const MAP_FOE_IDS = Object.values(MAP_FOE_ART);
const MAP_FOE_ART_SIZE = 128;

/** Never reorder a sheet: the drawings already made follow this order. New things go to a new sheet. */
const SHEET_LIST: ArtSheet[] = [
  {
    id: 'characters', type: 'characters', cols: 3, rows: 3,
    ids: [
      'fighter_human', 'fighter_elf', 'fighter_dwarf',
      'wizard_human', 'wizard_elf', 'wizard_dwarf',
      'rogue_human', 'rogue_elf', 'rogue_dwarf',
    ],
  },
  {
    id: 'items-1', type: 'items', cols: 3, rows: 3,
    ids: [
      'potion', 'bomb', 'elixir',
      'scroll_gust', 'scroll_oak', 'scroll_bolt',
      'scroll_song', 'scroll_dragon', 'scroll_eclipse',
    ],
  },
  {
    id: 'items-2', type: 'items', cols: 3, rows: 3,
    ids: [
      'weapon_rusty', 'weapon_club', 'weapon_chipped',
      'weapon_elven', 'weapon_bloody', 'weapon_crossbow',
      'weapon_fiery', 'weapon_ice', 'weapon_sister',
    ],
  },
  {
    id: 'items-3', type: 'items', cols: 3, rows: 3,
    ids: [
      'weapon_titan_hammer', 'weapon_hydra_fang', 'weapon_astral',
      'weapon_reaper', 'weapon_warg_fang', 'weapon_ash_sting',
      'weapon_giant_pincer', 'armor_leather', 'armor_patched',
    ],
  },
  {
    id: 'items-4', type: 'items', cols: 3, rows: 3,
    ids: [
      'armor_woodshield', 'armor_steel', 'armor_thorns',
      'armor_light', 'armor_embers', 'armor_glacial',
      'armor_twin', 'armor_frost_mantle', 'armor_eternal',
    ],
  },
  {
    id: 'items-5', type: 'items', cols: 3, rows: 3,
    ids: [
      'armor_leviathan', 'armor_damned', 'armor_yeti_hide',
      'armor_gargoyle_wings', 'amulet_clover', 'amulet_wolf',
      'amulet_purse', 'amulet_dice', 'amulet_flask',
    ],
  },
  {
    id: 'items-6', type: 'items', cols: 3, rows: 3,
    ids: [
      'amulet_whistle', 'amulet_ember', 'amulet_blackflake',
      'amulet_bond', 'amulet_goblin_crown', 'amulet_ash_heart',
      'amulet_emperor_eye', 'amulet_blood_pact', 'amulet_witch_cauldron',
    ],
  },
  {
    id: 'items-7', type: 'items', cols: 2, rows: 1,
    ids: [
      'amulet_sentinel_lens', 'amulet_quartz_core',
    ],
  },
  {
    id: 'npcs-1', type: 'npcs', cols: 1, rows: 1,
    ids: [
      'mercader',
    ],
  },
  {
    id: 'enemies-1', type: 'enemies', cols: 3, rows: 3,
    ids: [
      'trasgo_saqueador', 'lobo_huargo', 'bandido_del_robledal',
      'trasgo_arquero', 'trasgo_minero', 'colmillo_alfa',
      'capataz_trasgo', 'murcielago_sombrio', 'escorpion_de_ceniza',
    ],
  },
  {
    id: 'enemies-2', type: 'enemies', cols: 3, rows: 3,
    ids: [
      'salamandra_ignea', 'espectro_de_escarcha', 'yeti_de_las_cumbres',
      'centinela_astral', 'devorador_de_eter', 'saposaurio',
      'bruja_del_lodo', 'esqueleto_guardian', 'gargola_antigua',
    ],
  },
  {
    id: 'enemies-3', type: 'enemies', cols: 3, rows: 1,
    ids: [
      'sirena_abisal', 'cangrejo_gigante', 'golem_de_cuarzo',
    ],
  },
  {
    id: 'bosses-1', type: 'bosses', cols: 3, rows: 3,
    ids: [
      'rey_trasgo_gruk', 'dragon_menor_de_ceniza', 'senor_de_la_escarcha',
      'titan_del_vacio', 'hidra_del_pantano', 'coloso_de_piedra',
      'leviatan_de_coral', 'dragon_de_cristal', 'emperador_del_abismo',
    ],
  },
  {
    id: 'bosses-2', type: 'bosses', cols: 1, rows: 1,
    ids: [
      'criatura_celeste',
    ],
  },
  {
    id: 'items-8', type: 'items', cols: 1, rows: 1,
    ids: [
      'sanctum_key',
    ],
  },
  {
    id: 'skills-1', type: 'skills', cols: 3, rows: 3,
    ids: [
      'special_fighter', 'special_wizard', 'special_rogue',
      'race_human', 'race_elf', 'race_dwarf',
      'skill_safe', 'skill_shield', 'skill_pierce',
    ],
  },
  {
    id: 'skills-2', type: 'skills', cols: 3, rows: 3,
    ids: [
      'knight_slash', 'knight_punish', 'knight_judgement',
      'knight_guard', 'knight_wall', 'knight_bastion',
      'knight_rally', 'knight_charge', 'knight_banner',
    ],
  },
  {
    id: 'skills-3', type: 'skills', cols: 3, rows: 3,
    ids: [
      'rogue_stab', 'rogue_backstab', 'rogue_execute',
      'rogue_venom', 'rogue_cloud', 'rogue_plague',
      'rogue_coin', 'rogue_double', 'rogue_jackpot',
    ],
  },
  {
    id: 'skills-4', type: 'skills', cols: 3, rows: 3,
    ids: [
      'mage_spark', 'mage_detonate', 'mage_meteor',
      'mage_shard', 'mage_prison', 'mage_iceage',
      'mage_barrier', 'mage_light', 'mage_time',
    ],
  },
  {
    id: 'skills-5', type: 'skills', cols: 3, rows: 3,
    ids: [
      'explorer_shot', 'explorer_hawk', 'explorer_star',
      'explorer_snare', 'explorer_rain', 'explorer_prey',
      'explorer_step', 'explorer_camo', 'explorer_gale',
    ],
  },
  {
    id: 'skills-6', type: 'skills', cols: 3, rows: 3,
    ids: [
      'summoner_call', 'summoner_pack', 'summoner_avatar',
      'summoner_roots', 'summoner_spring', 'summoner_tree',
      'summoner_moon', 'summoner_veil', 'summoner_fullmoon',
    ],
  },
  {
    id: 'skills-7', type: 'skills', cols: 3, rows: 3,
    ids: [
      'dancer_twirl', 'dancer_step', 'dancer_cuts',
      'dancer_beat', 'dancer_riposte', 'dancer_perfect',
      'dancer_ovation', 'dancer_fan', 'dancer_show',
    ],
  },
  {
    id: 'skills-8', type: 'skills', cols: 3, rows: 3,
    ids: [
      'guardian_lend', 'guardian_ironwall', 'guardian_fortress',
      'guardian_bash', 'guardian_dare', 'guardian_king',
      'guardian_tremor', 'guardian_ram', 'guardian_rockfall',
    ],
  },
  {
    id: 'skills-9', type: 'skills', cols: 3, rows: 3,
    ids: [
      'forge_hammer', 'forge_hotiron', 'forge_anvil',
      'forge_temper', 'forge_spikes', 'forge_masterwork',
      'forge_mend', 'forge_blast', 'forge_ancient',
    ],
  },
  {
    id: 'skills-10', type: 'skills', cols: 3, rows: 3,
    ids: [
      'berserker_chop', 'berserker_whirl', 'berserker_behead',
      'berserker_bite', 'berserker_pact', 'berserker_feast',
      'berserker_roar', 'berserker_brother', 'berserker_laststand',
    ],
  },
  {
    id: 'statuses-1', type: 'statuses', cols: 3, rows: 3,
    ids: [
      'burn', 'poison', 'stun',
      'frozen', 'fury', 'weak',
      'slow', 'shield', 'regen',
    ],
  },
  {
    id: 'statuses-2', type: 'statuses', cols: 2, rows: 1,
    ids: [
      'chilled', 'cursed',
    ],
  },
  {
    id: 'statuses-3', type: 'statuses', cols: 1, rows: 1,
    ids: ['sentenced'],
  },
  {
    id: 'statuses-4', type: 'statuses', cols: 1, rows: 1,
    ids: ['exposed'],
  },
  {
    // Icons of the fight that are not statuses: Maná, rows and what an enemy does (see markArt)
    id: 'statuses-5', type: 'statuses', cols: 4, rows: 2,
    ids: [
      'mana', 'row_front', 'row_back', 'act_healer',
      'act_guard', 'act_archer', 'act_bruiser',
    ],
  },
  {
    id: 'traits-1', type: 'traits', cols: 4, rows: 2,
    ids: [
      'trampas_trasgas', 'sol_abrasador', 'viento_helado', 'inversion_astral',
      'bruma_toxica', 'ecos_de_las_ruinas', 'mareas', 'cristales_del_abismo',
    ],
  },
  {
    id: 'tiles-1', type: 'tiles', cols: 3, rows: 3,
    ids: [
      'oak', 'pine', 'bush',
      'flowers_red', 'flowers_yellow', 'flowers_blue',
      'rock_small', 'rock_big', 'tall_grass',
    ],
  },
  {
    id: 'tiles-2', type: 'tiles', cols: 3, rows: 3,
    ids: [
      'mushrooms', 'log', 'stump',
      'house_small_red', 'house_small_blue', 'house_small_straw',
      'house_big_red', 'house_big_blue', 'house_big_straw',
    ],
  },
  {
    id: 'tiles-3', type: 'tiles', cols: 3, rows: 3,
    ids: [
      'fence', 'fence_side', 'gate',
      'well', 'cart', 'market_stall',
      'lamp_post', 'barrels', 'sign',
    ],
  },
  {
    id: 'tiles-4', type: 'tiles', cols: 3, rows: 3,
    ids: [
      'tent', 'totem', 'campfire',
      'rail', 'rail_corner', 'mine_cart',
      'crates', 'wall_torch', 'cave_entrance',
    ],
  },
  {
    id: 'tiles-5', type: 'tiles', cols: 3, rows: 3,
    ids: [
      'oak_autumn', 'birch', 'birch_autumn',
      'dead_tree', 'dead_bush', 'fallen_leaves',
      'leaf_pile', 'pumpkins', 'haystack',
    ],
  },
  {
    id: 'tiles-6', type: 'tiles', cols: 3, rows: 3,
    ids: [
      'spikes', 'goblin_banner', 'cage',
      'bone_pile', 'skull_pole', 'weapon_rack',
      'war_drum', 'cooking_pot', 'palisade',
    ],
  },
  {
    id: 'ground-1', type: 'ground', cols: 3, rows: 3,
    ids: [
      'grass', 'grass_light', 'grass_dark',
      'grass_dry', 'path', 'dirt',
      'sand', 'stone_floor', 'wood_floor',
    ],
  },
  {
    id: 'ground-2', type: 'ground', cols: 2, rows: 2,
    ids: [
      'water', 'wall',
      'bridge', 'stairs',
    ],
  },
  {
    id: 'npcs-2', type: 'npcs', cols: 3, rows: 3,
    ids: [
      'herrero', 'sanador', 'tabernero',
      'maestro', 'aldeano', 'aldeana',
      'anciano', 'anciana', 'nino',
    ],
  },
  {
    id: 'critters-1', type: 'critters', cols: 3, rows: 1,
    ids: [
      'bird', 'butterfly', 'rabbit',
    ],
  },
  {
    id: 'npcs-3', type: 'npcs', cols: 1, rows: 1,
    ids: [
      'sir_aldric',
    ],
  },
  {
    id: 'items-9', type: 'items', cols: 1, rows: 1,
    ids: [
      'black_knight_seal',
    ],
  },
  {
    id: 'items-10', type: 'items', cols: 3, rows: 2,
    ids: [
      'collect_clover', 'collect_acorn', 'collect_crystal',
      'collect_banner', 'lost_top', 'lost_axe',
    ],
  },
  {
    id: 'npcs-4', type: 'npcs', cols: 1, rows: 1,
    ids: [
      'tablon_caza',
    ],
  },
  {
    id: 'enemies-4', type: 'enemies', cols: 2, rows: 1,
    ids: [
      'garrarroja', 'muelapiedra',
    ],
  },
  {
    id: 'enemies-5', type: 'enemies', cols: 3, rows: 2,
    ids: [
      'chaman_trasgo', 'jabali_acorazado', 'arana_de_la_mina',
      'trasgo_lanzabombas', 'murcielago_vampiro', 'caballero_hueco',
    ],
  },
  {
    id: 'enemies-6', type: 'enemies', cols: 3, rows: 1,
    ids: [
      'rey_escorpion', 'capitan_brand_el_calcinado', 'matriarca_salamandra',
    ],
  },
  {
    id: 'items-11', type: 'items', cols: 1, rows: 1,
    ids: [
      'agua_fresca',
    ],
  },
  {
    id: 'traits-2', type: 'traits', cols: 1, rows: 1,
    ids: [
      'suelo_ardiente',
    ],
  },
  {
    id: 'ground-3', type: 'ground', cols: 1, rows: 1,
    ids: [
      'cool_rock',
    ],
  },
  {
    id: 'items-12', type: 'items', cols: 4, rows: 2,
    ids: [
      'key_valderroble', 'key_solceniza', 'key_ventisca', 'key_astral',
      'monster_key', 'camp_key_piece', 'camp_key', 'floor_key',
    ],
  },
  {
    id: 'items-13', type: 'items', cols: 3, rows: 3,
    ids: [
      'mat_hierro', 'mat_cristal_azul', 'mat_cuero',
      'mat_colmillo', 'mat_retal', 'mat_polvora',
      'mat_hierba', 'mat_obsidiana', 'mat_escama',
    ],
  },
  {
    id: 'items-14', type: 'items', cols: 3, rows: 3,
    ids: [
      'mat_brasa', 'mat_aguijon', 'mat_flor_ceniza',
      'mat_nucleo', 'mat_musgo', 'mat_piel_sapo',
      'mat_lodo', 'mat_escarcha', 'mat_piel_yeti',
    ],
  },
  {
    id: 'items-15', type: 'items', cols: 3, rows: 1,
    ids: [
      'mat_cristal_hielo', 'mat_esencia', 'mat_polvo',
    ],
  },
  {
    id: 'items-16', type: 'items', cols: 3, rows: 2,
    ids: [
      'gem_rubi', 'gem_zafiro', 'gem_esmeralda',
      'gem_topacio', 'gem_onix', 'gem_perla',
    ],
  },
  {
    id: 'items-17', type: 'items', cols: 4, rows: 2,
    ids: [
      'capa_ignifuga', 'guanteletes_de_forja', 'amuleto_obsidiana', 'brasa_eterna',
      'scroll_muro_fuego', 'scroll_lluvia_ceniza', 'escama_del_dragon', 'bomba_ignea',
    ],
  },
  {
    id: 'items-18', type: 'items', cols: 3, rows: 3,
    ids: [
      'antidoto_bruma', 'bomba_lodo', 'coraza_sapo',
      'daga_lodo', 'te_montana', 'bomba_escarcha',
      'abrigo_yeti', 'pocion_sanadora', 'bomba_racimo',
    ],
  },
  {
    id: 'items-21', type: 'items', cols: 4, rows: 2,
    ids: [
      'mat_diente_gruk', 'gruk_garrote', 'gruk_cuerno', 'dragon_garra',
      'amuleto_manantial', 'amuleto_pluma', 'amuleto_purga', 'amuleto_escama',
    ],
  },
  {
    id: 'enemies-7', type: 'enemies', cols: 3, rows: 2,
    ids: [
      'diablillo_de_brasa', 'golem_de_magma', 'sacerdotisa_de_la_llama',
      'gusano_de_lava', 'espiritu_de_humo', 'caballero_calcinado',
    ],
  },
  {
    id: 'npcs-5', type: 'npcs', cols: 1, rows: 1,
    ids: [
      'garrick',
    ],
  },
  {
    id: 'nodes-1', type: 'nodes', cols: 3, rows: 3,
    ids: [
      'vein_hierro', 'vein_cristal_azul', 'vein_obsidiana',
      'vein_escarcha', 'vein_empty', 'plant_hierba',
      'plant_flor_ceniza', 'plant_musgo', 'plant_empty',
    ],
  },
  {
    id: 'elements-1', type: 'elements', cols: 3, rows: 2,
    ids: [
      'fuego', 'hielo', 'veneno',
      'rayo', 'sombra', 'luz',
    ],
  },
  {
    id: 'ground-4', type: 'ground', cols: 5, rows: 1,
    ids: [
      'basalt', 'cracked_glow', 'ash', 'volcanic_wall', 'lava',
    ],
  },
  {
    id: 'npcs-6', type: 'npcs', cols: 3, rows: 3,
    ids: [
      'rosa_panadera', 'guardia_marta', 'lenador_ivan',
      'minero_paco', 'lucia_prisionera', 'joaquin_prisionero',
      'granjero_tomas', 'pablito', 'superviviente_solc',
    ],
  },
  {
    id: 'npcs-7', type: 'npcs', cols: 3, rows: 2,
    ids: [
      'herido_solc', 'herrero_bruno', 'sanadora_elena',
      'tabernero_gus', 'maestra_ofelia', 'anciano_bartolome',
    ],
  },
  {
    // The survivors of Solceniza and the villagers that are in the fights
    id: 'npcs-8', type: 'npcs', cols: 3, rows: 3,
    ids: [
      'clara_enfermera', 'fermin_armero', 'ines_mensajera',
      'ines_lenadora', 'abuela_remedios', 'minero_luis',
      'minero_beltran', 'hugo_prisionero', 'carmen_prisionera',
    ],
  },
  {
    id: 'tiles-7', type: 'tiles', cols: 3, rows: 3,
    ids: [
      'anvil', 'forge_furnace', 'tool_rack',
      'quench_barrel', 'bed', 'herb_shelf',
      'cauldron', 'potion_table', 'bar_counter',
    ],
  },
  {
    id: 'tiles-8', type: 'tiles', cols: 4, rows: 2,
    ids: [
      'tavern_table', 'stool', 'kegs', 'fireplace',
      'bookshelf', 'desk_books', 'globe', 'rug',
    ],
  },
  {
    id: 'tiles-9', type: 'tiles', cols: 3, rows: 3,
    ids: [
      'brazier_lit', 'brazier_unlit', 'obsidian_spikes',
      'obsidian_crystals', 'ember_vent', 'lava_rock',
      'burned_banner', 'broken_statue', 'knight_skeleton',
    ],
  },
  {
    id: 'critters-2', type: 'critters', cols: 2, rows: 2,
    ids: [
      'fire_bat', 'ember_fly',
      'lava_lizard', 'ash_crow',
    ],
  },
  {
    id: 'items-19', type: 'items', cols: 5, rows: 1,
    ids: [
      'slot_moneda', 'slot_espada', 'slot_pocion', 'slot_gema', 'slot_estrella',
    ],
  },
  {
    // Phase 50: the party from behind
    id: 'characters-back', type: 'characters', cols: 3, rows: 3,
    ids: [
      'fighter_human_back', 'fighter_elf_back', 'fighter_dwarf_back',
      'wizard_human_back', 'wizard_elf_back', 'wizard_dwarf_back',
      'rogue_human_back', 'rogue_elf_back', 'rogue_dwarf_back',
    ],
    sizes: Object.fromEntries(['fighter', 'wizard', 'rogue'].flatMap((c) => ['human', 'elf', 'dwarf'].map((r) => [`${c}_${r}_back`, 128]))),
  },
  {
    // Phase 51: the hunts of the camp and what the survivors lost
    id: 'enemies-8', type: 'enemies', cols: 2, rows: 1,
    ids: [
      'colacandente', 'yunque',
    ],
  },
  {
    id: 'items-20', type: 'items', cols: 2, rows: 2,
    ids: [
      'lost_crowbar', 'lost_shackle_key',
      'lost_canteen', 'lost_hammer',
    ],
  },
  {
    // Phase 53: bosses, captains and hunts on the map. They are drawn about two squares big
    id: 'bosses-mapa', type: 'bosses', cols: 3, rows: 3,
    ids: MAP_FOE_IDS,
    sizes: Object.fromEntries(MAP_FOE_IDS.map((id) => [id, MAP_FOE_ART_SIZE])),
  },
];

/** Never reorder a sheet: the drawings already made follow this order. New things go to a new sheet. */
export const ART_SHEETS: ArtSheet[] = SHEET_LIST.map((sheet) =>
  sheet.type === 'tiles' ? { ...sheet, sizes: Object.fromEntries(sheet.ids.map((id) => [id, tileArtSize(id)])) } : sheet
);
