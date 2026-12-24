// Phase 35: what is still closed on the floors of a dungeon. The server decides; the map shows the same text.
import { AREA_CAPTAINS, DUNGEON_FLOORS } from './constants.js';
import { chapter1Done } from './story.js';
import type { PortalDef, PublicRoomState } from './types.js';

type DungeonState = Pick<PublicRoomState, 'openStairs' | 'shortcuts' | 'floorSwitches'> & Parameters<typeof chapter1Done>[0];

/** What is missing to use this portal of the map `mapId`, or null when it is open. */
export function dungeonLock(state: DungeonState, mapId: string, portal: PortalDef): string | null {
  const floor = DUNGEON_FLOORS[mapId];
  if (portal.requiresChapter1 && !chapter1Done(state)) return 'Termina el Capítulo 1 de la historia';
  if (portal.stairs === 'down' && !state.openStairs?.includes(mapId)) {
    if (floor?.opens === 'captain') return `Falta la Llave del piso: la guarda ${AREA_CAPTAINS[mapId]?.name ?? 'su capitán'}`;
    const { pressed, total } = state.floorSwitches ?? { pressed: 0, total: 0 };
    if (pressed < total) return `Faltan interruptores: ${pressed}/${total}`;
  }
  // Stones are found by stepping on them down there; from the first floor they only work once found
  const goesDown = (DUNGEON_FLOORS[portal.targetRegionId]?.minLv ?? 0) > (floor?.minLv ?? 0);
  if (portal.shortcut && goesDown && !state.shortcuts?.includes(portal.targetRegionId)) {
    return 'Apagada: primero hay que encontrarla abajo';
  }
  return null;
}
