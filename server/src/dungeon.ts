/**
 * Phase 35: the floors of Solceniza as the code makes them. They are almost all rock: the corridors and
 * rooms are drawn in the map editor, which saves over this (server/maps/<id>.json).
 */
import { REGION_INFO, type ChestDef, type MapArea, type PortalDef, type RegionTheme } from '@tbd/shared';
import type { MapNpc, MapTrigger } from './mapContent.js';

interface FloorConfig {
  id: string;
  name: string;
  subtitle: string;
  theme: RegionTheme;
  rows: string[];
  spawn: { x: number; y: number };
  portals: PortalDef[];
  chests: ChestDef[];
}

/** What stands on a floor until the editor saves its own. */
interface FloorContent {
  triggers?: MapTrigger[];
  npcs?: MapNpc[];
  safeZones?: MapArea[];
}

const WIDTH = 80;
const HEIGHT = 60;
/** The open room of each floor. */
const ROOM: MapArea = { x: 31, y: 24, w: 19, h: 13 };
const UP = { x: 40, y: 25 };
const DOWN = { x: 40, y: 35 };
/** Where the group stands after coming down, and after coming up. */
const TOP = { x: 40, y: 27 };
const BOTTOM = { x: 40, y: 33 };
const DRAGON_START = { x: 20, y: 25 };

/** Rock with an open room; `marks` are squares written on it. */
function carve(w: number, h: number, room: MapArea, marks: Array<[x: number, y: number, ch: string]>): string[] {
  const rows = Array.from({ length: h }, (_, y) =>
    Array.from({ length: w }, (_, x): string => (x >= room.x && y >= room.y && x < room.x + room.w && y < room.y + room.h ? '.' : '#'))
  );
  for (const [x, y, ch] of marks) rows[y][x] = ch;
  return rows.map((r) => r.join(''));
}

const block = (area: MapArea, ch: string): Array<[number, number, string]> =>
  Array.from({ length: area.w * area.h }, (_, i) => [area.x + (i % area.w), area.y + Math.floor(i / area.w), ch]);

const floorId = (n: number): string => (n === 1 ? 'solceniza' : n === 6 ? 'solceniza-dragon' : `solceniza-${n}`);

/** The squares that make each floor different. */
const EXTRA: Record<number, Array<[number, number, string]>> = {
  1: [[46, 33, 'A']],
  // The camp: a spring and cold rock
  3: [...block({ x: 33, y: 30, w: 5, h: 4 }, 'i'), [35, 28, 'F'], [46, 34, 'A']],
  5: [[46, 33, 'A']],
};

/** Stones that go back to the start of the first floor, and from there to them. */
const STONE = { x: 33, y: 26 };
const STONES_BELOW: Record<number, { x: number; y: number }> = { 3: { x: 33, y: 28 }, 5: { x: 47, y: 28 } };

function makeFloor(n: number): FloorConfig {
  const id = floorId(n);
  const portals: PortalDef[] = [
    n === 1
      ? { ...UP, label: '→ Aldea', targetRegionId: 'valderroble', targetX: 40, targetY: 54, stairs: 'up' }
      : { ...UP, label: `Piso ${n - 1}`, targetRegionId: floorId(n - 1), targetX: BOTTOM.x, targetY: BOTTOM.y, stairs: 'up' },
    n === 5
      ? { ...DOWN, label: 'Cámara del Dragón', targetRegionId: floorId(6), targetX: DRAGON_START.x, targetY: DRAGON_START.y, stairs: 'down' }
      : { ...DOWN, label: `Piso ${n + 1}`, targetRegionId: floorId(n + 1), targetX: TOP.x, targetY: TOP.y, stairs: 'down' },
  ];
  if (n === 1) {
    for (const [below, at] of Object.entries(STONES_BELOW)) {
      portals.push({ ...at, label: `Piedra del Piso ${below}`, targetRegionId: floorId(Number(below)), targetX: STONE.x, targetY: STONE.y + 1, shortcut: true });
    }
  } else if (STONES_BELOW[n]) {
    portals.push({ ...STONE, label: 'Volver a la entrada', targetRegionId: floorId(1), targetX: TOP.x, targetY: TOP.y, shortcut: true });
  }
  return {
    id,
    name: REGION_INFO[id].name,
    subtitle: REGION_INFO[id].subtitle,
    theme: 'desert',
    rows: carve(WIDTH, HEIGHT, ROOM, [...(EXTRA[n] ?? []), ...portals.map((p): [number, number, string] => [p.x, p.y, 'P'])]),
    spawn: TOP,
    portals,
    chests: [],
  };
}

function makeDragonChamber(): FloorConfig {
  const id = floorId(6);
  const up = { x: 20, y: 27 };
  return {
    id,
    name: REGION_INFO[id].name,
    subtitle: REGION_INFO[id].subtitle,
    theme: 'desert',
    rows: carve(40, 30, { x: 2, y: 2, w: 36, h: 26 }, [
      // Lava in the corners
      ...block({ x: 4, y: 4, w: 6, h: 5 }, '~'),
      ...block({ x: 30, y: 4, w: 6, h: 5 }, '~'),
      ...block({ x: 4, y: 19, w: 6, h: 5 }, '~'),
      ...block({ x: 30, y: 19, w: 6, h: 5 }, '~'),
      [up.x, up.y, 'P'],
    ]),
    spawn: DRAGON_START,
    portals: [{ ...up, label: 'Piso 5', targetRegionId: floorId(5), targetX: BOTTOM.x, targetY: BOTTOM.y, stairs: 'up' }],
    chests: [],
  };
}

export const DUNGEON_CONFIGS: FloorConfig[] = [...[1, 2, 3, 4, 5].map(makeFloor), makeDragonChamber()];
/** Where the dragon waits. */
export const DRAGON_SPOT = { x: 20, y: 8 };

const lever = (n: number, x: number, y: number): MapTrigger => ({
  id: `interruptor-${n}`,
  x,
  y,
  visible: 'sign',
  icon: '🕹️',
  once: true,
  opensStairs: true,
  actions: [{ type: 'text', lines: [{ emoji: '🕹️', text: 'La palanca baja con un golpe seco. Algo se mueve bajo el suelo.' }] }],
});

export const DUNGEON_CONTENT: Record<string, FloorContent> = {
  'solceniza-2': { triggers: [lever(1, 34, 33), lever(2, 46, 33)] },
  'solceniza-3': {
    safeZones: [{ x: 31, y: 24, w: 19, h: 9 }],
    npcs: [
      {
        id: 'mercader-solceniza',
        name: 'Mercader superviviente',
        pic: 'mercader',
        x: 44,
        y: 28,
        role: 'tienda',
        lines: [{ text: 'Aquí el agua vale más que el oro. Llevaos Agua fresca antes de seguir bajando.' }],
      },
    ],
  },
  'solceniza-4': { triggers: [lever(1, 34, 33), lever(2, 46, 33), lever(3, 34, 27)] },
};
