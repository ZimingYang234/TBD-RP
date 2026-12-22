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
