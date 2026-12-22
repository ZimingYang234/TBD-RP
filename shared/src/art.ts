// Phase 25: which picture each thing of the game uses. Files live in client/public/art/<type>/<id>.png (64x64).
import { CELESTIAL_NAME_PREFIX, ITEMS_BY_ID, REGION_BOSSES, REGION_TRAITS } from './constants.js';
import { isTreeAction, treeActionId } from './loadout.js';
import type { PlayerClass, PublicPlayerState, Race, StatusKind } from './types.js';

export const ART_TYPES = ['characters', 'npcs', 'enemies', 'bosses', 'items', 'skills', 'statuses', 'traits', 'tiles'] as const;
export type ArtType = (typeof ART_TYPES)[number];

export interface ArtRef {
  type: ArtType;
  id: string;
}

export const ART_SIZE = 64;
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

/** Enemy or boss by its name in the fight ("Lobo Huargo II" uses the same picture as "Lobo Huargo"). */
export function enemyArt(name: string): ArtRef {
  if (name.startsWith(CELESTIAL_NAME_PREFIX)) return { type: 'bosses', id: CELESTIAL_ART_ID };
  const base = name.replace(/ (I|II|III|IV|V|VI|VII|VIII|IX|\d+)$/, '');
  return { type: BOSS_NAMES.has(base) ? 'bosses' : 'enemies', id: artSlug(base) };
}

/** class_race, e.g. fighter_elf. */
export function characterArt(playerClass: PlayerClass, race: Race | null | undefined): ArtRef {
  return { type: 'characters', id: `${playerClass}_${race ?? 'Human'}`.toLowerCase() };
}

export function npcArt(speaker: string): ArtRef {
  return { type: 'npcs', id: artSlug(speaker) };
}

export function itemArt(itemId: string): ArtRef {
  return { type: 'items', id: itemId };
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
}

/** Never reorder a sheet: the drawings already made follow this order. New things go to a new sheet. */
export const ART_SHEETS: ArtSheet[] = [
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
];
