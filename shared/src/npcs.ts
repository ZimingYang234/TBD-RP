import type { NpcRole } from './types.js';

/** Phase 28: villagers of the maps (section "npcs" of a map file) and the services they give. */

export const NPC_ROLES: Record<NpcRole, { name: string; pic: string; emoji: string }> = {
  herrero: { name: 'Herrero', pic: 'herrero', emoji: '🧔' },
  sanador: { name: 'Sanador', pic: 'sanador', emoji: '🧑‍⚕️' },
  tabernero: { name: 'Tabernero', pic: 'tabernero', emoji: '🧑‍🍳' },
  maestro: { name: 'Maestro', pic: 'maestro', emoji: '🧙' },
  tienda: { name: 'Tienda', pic: 'mercader', emoji: '🧑‍💼' },
  caza: { name: 'Tablón de caza', pic: 'tablon_caza', emoji: '📋' },
};

/** Picture ids the editor offers (art type "npcs"), with the emoji shown until the PNG exists. */
export const NPC_PICS: Record<string, { name: string; emoji: string }> = {
  aldeano: { name: 'Aldeano', emoji: '🧑‍🌾' },
  aldeana: { name: 'Aldeana', emoji: '👩‍🌾' },
  anciano: { name: 'Anciano', emoji: '👴' },
  anciana: { name: 'Anciana', emoji: '👵' },
  nino: { name: 'Niño', emoji: '👦' },
  herrero: { name: 'Herrero', emoji: '🧔' },
  sanador: { name: 'Sanador', emoji: '🧑‍⚕️' },
  tabernero: { name: 'Tabernero', emoji: '🧑‍🍳' },
  maestro: { name: 'Maestro', emoji: '🧙' },
  mercader: { name: 'Mercader', emoji: '🧑‍💼' },
  sir_aldric: { name: 'Sir Aldric', emoji: '🗡️' },
  tablon_caza: { name: 'Tablón de caza', emoji: '📋' },
  garrick: { name: 'Garrick', emoji: '🪖' },
};

/** Emoji of a villager while its picture does not exist. */
export function npcEmoji(npc: { pic: string; emoji?: string }): string {
  return npc.emoji || NPC_PICS[npc.pic]?.emoji || '🧑';
}

/** Talk from any of the 8 squares around a villager. */
export function isNextTo(a: { x: number; y: number }, b: { x: number; y: number }): boolean {
  const d = Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
  return d === 1;
}
