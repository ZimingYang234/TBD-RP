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
  // Phase 42: people with a name
  rosa_panadera: { name: 'Rosa, la panadera', emoji: '👩‍🍳' },
  guardia_marta: { name: 'Marta, la guardia', emoji: '💂‍♀️' },
  lenador_ivan: { name: 'Iván, el leñador', emoji: '🪓' },
  minero_paco: { name: 'Paco, el minero', emoji: '👷' },
  lucia_prisionera: { name: 'Lucía, prisionera', emoji: '👩' },
  joaquin_prisionero: { name: 'Joaquín, prisionero', emoji: '👴' },
  granjero_tomas: { name: 'Tomás, el granjero', emoji: '👨‍🌾' },
  pablito: { name: 'Pablito', emoji: '👦' },
  superviviente_solc: { name: 'Superviviente de Solceniza', emoji: '🧕' },
  herido_solc: { name: 'Herido de Solceniza', emoji: '🤕' },
  herrero_bruno: { name: 'Bruno, el herrero', emoji: '🧔' },
  sanadora_elena: { name: 'Elena, la sanadora', emoji: '👩‍⚕️' },
  tabernero_gus: { name: 'Gus, el tabernero', emoji: '🧑‍🍳' },
  maestra_ofelia: { name: 'Ofelia, la maestra', emoji: '🧙‍♀️' },
  clara_enfermera: { name: 'Clara, la enfermera', emoji: '👩‍⚕️' },
  fermin_armero: { name: 'Fermín, el armero', emoji: '🧔' },
  ines_mensajera: { name: 'Inés, la mensajera', emoji: '👱‍♀️' },
  ines_lenadora: { name: 'Inés, la leñadora', emoji: '👩‍🌾' },
  abuela_remedios: { name: 'Abuela Remedios', emoji: '👵' },
  minero_luis: { name: 'Luis, el minero', emoji: '👷' },
  minero_beltran: { name: 'Beltrán, el minero viejo', emoji: '👴' },
  hugo_prisionero: { name: 'Hugo, prisionero', emoji: '🧑' },
  carmen_prisionera: { name: 'Carmen, prisionera', emoji: '👩' },
  anciano_bartolome: { name: 'Bartolomé, el anciano', emoji: '👴' },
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
