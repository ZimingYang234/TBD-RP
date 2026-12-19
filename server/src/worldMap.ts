import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  questBoardSpot,
  BOSS_PORTAL_MIN_LEVEL,
  MINIGAMES_ENABLED,
  DISABLED_REGIONS,
  SECRET_SPOTS,
  REGION_TRAITS,
  REGION_INFO,
  WORLD_LEVELS,
  type BlueCreatureState,
  type ChestDef,
  type PortalDef,
  type RegionMap,
  type RegionTheme,
  type RoamingMonster,
  type TileType,
} from '@tbd/shared';

const CHAR_TO_TILE: Record<string, TileType> = {
  '#': 'wall',
  '.': 'grass',
  ',': 'path',
  '~': 'water',
  P: 'portal',
  E: 'event',
  C: 'combat',
  S: 'shop',
  H: 'chest',
  M: MINIGAMES_ENABLED ? 'minigame' : 'grass',
  F: 'spring',
  X: 'grass',
  K: 'boss',
  Q: 'secret_question',
  L: 'slot',
  A: 'captain',
};

/** Phase 16: maps may have any size, but every row of a map must be the same width. */
function parseGrid(rows: string[]): TileType[][] {
  const width = rows[0]?.length ?? 0;
  return rows.map((row) => {
    if (row.length !== width) {
      throw new Error(`Invalid map row width (${row.length}, expected ${width}): ${row}`);
    }
    return row.split('').map((ch) => CHAR_TO_TILE[ch] ?? 'grass');
  });
}

export { WORLD_LEVELS };

interface RegionConfig {
  id: string;
  name: string;
  subtitle: string;
  modifierLabel?: string;
  theme: RegionTheme;
  rows: string[];
  spawn: { x: number; y: number };
  portals: PortalDef[];
  chests: ChestDef[];
}

// ---------------------------------------------------------------------------
// Map editor: a file server/maps/<regionId>.json replaces that map's rows, spawn and portals.
// A bad file is ignored (the map from the code is used) and logged, so the game never breaks.
// ---------------------------------------------------------------------------
const MAPS_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../maps');
const CODE_CONFIGS: Record<string, RegionConfig> = {};
const OVERRIDDEN = new Set<string>();
const PORTAL_STRING_FIELDS = ['requiredKey', 'requiredKeyLabel', 'requiresAreaKey'] as const;

function isInt(n: unknown, min: number, max: number): n is number {
  return typeof n === 'number' && Number.isInteger(n) && n >= min && n <= max;
}

/** Reads and checks server/maps/<id>.json. Throws with a reason when the file is wrong. */
function readOverride(config: RegionConfig): Pick<RegionConfig, 'rows' | 'spawn' | 'portals'> | null {
  const file = path.join(MAPS_DIR, `${config.id}.json`);
  if (!fs.existsSync(file)) return null;
  const data = JSON.parse(fs.readFileSync(file, 'utf8')) as Record<string, unknown>;
  const h = config.rows.length;
  const w = config.rows[0].length;
  const rows = data.rows;
  if (!Array.isArray(rows) || rows.length !== h) throw new Error(`rows must have ${h} lines`);
  for (const row of rows) {
    if (typeof row !== 'string' || row.length !== w) throw new Error(`each row must have ${w} characters`);
    for (const ch of row) if (!(ch in CHAR_TO_TILE)) throw new Error(`unknown tile "${ch}"`);
  }
  const walk = (x: number, y: number): boolean => rows[y][x] !== '#' && rows[y][x] !== '~';
  const spawn = data.spawn as { x?: unknown; y?: unknown } | undefined;
  if (!spawn || !isInt(spawn.x, 0, w - 1) || !isInt(spawn.y, 0, h - 1) || !walk(spawn.x, spawn.y)) {
    throw new Error('spawn must be a walkable tile');
  }
  if (!Array.isArray(data.portals)) throw new Error('portals must be a list');
  const portals: PortalDef[] = [];
  for (const raw of data.portals as Record<string, unknown>[]) {
    if (!raw || !isInt(raw.x, 0, w - 1) || !isInt(raw.y, 0, h - 1) || rows[raw.y][raw.x] !== 'P') {
      throw new Error('every portal must sit on a P tile');
    }
    if (typeof raw.label !== 'string' || raw.label.length > 60) throw new Error('portal label missing or too long');
    if (typeof raw.targetRegionId !== 'string' || !/^[a-z0-9-]+$/.test(raw.targetRegionId)) {
      throw new Error('portal target missing');
    }
    if (!isInt(raw.targetX, 0, 99) || !isInt(raw.targetY, 0, 99)) throw new Error('portal landing missing');
    const portal: PortalDef = {
      x: raw.x,
      y: raw.y,
      label: raw.label,
      targetRegionId: raw.targetRegionId,
      targetX: raw.targetX,
      targetY: raw.targetY,
    };
    if (raw.minLevel !== undefined) {
      if (!isInt(raw.minLevel, 1, 99)) throw new Error('portal minLevel must be 1-99');
      portal.minLevel = raw.minLevel;
    }
    for (const key of PORTAL_STRING_FIELDS) {
      if (raw[key] === undefined) continue;
      if (typeof raw[key] !== 'string') throw new Error(`portal ${key} must be text`);
      portal[key] = raw[key] as string;
    }
    if (raw.requiresFinalUnlock !== undefined) portal.requiresFinalUnlock = raw.requiresFinalUnlock === true;
    portals.push(portal);
  }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (rows[y][x] === 'P' && !portals.some((p) => p.x === x && p.y === y)) {
        throw new Error(`P tile at ${x},${y} has no portal`);
      }
    }
  }
  return { rows: rows as string[], spawn: { x: spawn.x, y: spawn.y }, portals };
}

function makeRegion(config: RegionConfig): RegionMap {
  CODE_CONFIGS[config.id] = config;
  try {
    const override = readOverride(config);
    if (override) {
      const region = buildRegion({ ...config, ...override });
      OVERRIDDEN.add(config.id);
      return region;
    }
  } catch (err) {
    console.error(`[maps] ${config.id}.json ignored: ${(err as Error).message}`);
  }
  return buildRegion(config);
}

function buildRegion(config: RegionConfig): RegionMap {
  const tiles = parseGrid(config.rows);
  const corner = bossCorner(config.id, tiles.length);
  if (corner) {
    const { x, y } = corner;
    const tile = tiles[y]?.[x];
    if (tile !== 'portal') {
      tiles[y][x] = 'boss';
    }
  }
  const board = questBoardSpot({
    id: config.id,
    name: config.name,
    subtitle: config.subtitle,
    theme: config.theme,
    width: tiles[0]?.length ?? 0,
    height: tiles.length,
    tiles,
    spawn: config.spawn,
    portals: config.portals,
    chests: config.chests,
  });
  if (board) {
    const boardTile = tiles[board.y]?.[board.x];
    if (boardTile === 'wall' || boardTile === 'water') tiles[board.y][board.x] = 'grass';
  }
  return {
    id: config.id,
    name: config.name,
    subtitle: config.subtitle,
    // Phase 5: regions show their map rule; special maps keep their own label
    modifierLabel: REGION_TRAITS[config.id] ? REGION_TRAITS[config.id].name + ': ' + REGION_TRAITS[config.id].desc : config.modifierLabel,
    theme: config.theme,
    width: config.rows[0].length,
    height: config.rows.length,
    tiles,
    spawn: config.spawn,
    portals: config.portals,
    chests: config.chests,
    ...(WORLD_LEVELS[config.id]
      ? {
          tier: WORLD_LEVELS[config.id].tier,
          minLv: WORLD_LEVELS[config.id].minLv,
          maxLv: WORLD_LEVELS[config.id].maxLv,
          ...(WORLD_LEVELS[config.id].parent ? { parentRegionId: WORLD_LEVELS[config.id].parent } : {}),
        }
      : {}),
  };
}

const BOSS_CORNER_REGIONS = new Set([
  // Phase 13: Gruk moved from the Aldea to the Campamento Trasgo
  'valderroble-campamento',
  'solceniza',
  'ventisca',
  'plano-astral',
  'pantano-bruma',
  'ruinas-olvido',
  'archipielago-coral',
  'abismo-cristal',
  'camara-final',
]);

/** Phase 16: maps converted to 40x30 (each old square = 2x2). */
export const BIG_MAP_REGIONS = ['valderroble', 'valderroble-bosque', 'valderroble-mina', 'valderroble-campamento'];

/** Phase 16: the Campamento became 40x30, so its boss keeps the old spot x2. */
const BOSS_CORNER_SPOTS: Record<string, { x: number; y: number }> = {
  'valderroble-campamento': { x: 4, y: 24 },
};

/** Where the game puts the boss of a region (null when the region has none). */
function bossCorner(regionId: string, height: number): { x: number; y: number } | null {
  if (!BOSS_CORNER_REGIONS.has(regionId)) return null;
  return BOSS_CORNER_SPOTS[regionId] ?? { x: 2, y: height - 3 };
}

export const STARTING_REGION_ID = 'valderroble';

export const REGIONS: Record<string, RegionMap> = {
  valderroble: makeRegion({
    id: 'valderroble',
    name: REGION_INFO['valderroble'].name,
    subtitle: REGION_INFO['valderroble'].subtitle,
    theme: 'verdant',
    spawn: { x: 18, y: 14 },
    // Phase 13: the Aldea is the hub (no fights): portals to the Bosque, the Mina and the Campamento gate
    rows: [
      '########################################',
      '########################################',
      '##................,,P,................##',
      '##................,,,,................##',
      '##................,,,,........####P...##',
      '##................,,,,........####....##',
      '##..........,,....,,,,....F...........##',
      '##..........,,....,,,,................##',
      '##................,,,,....~~~~........##',
      '##................,,,,....~~~~........##',
      '##........~~~~....E,,,....~~~~........##',
      '##........~~~~....,,,,....~~~~........##',
      '##......P,........,,,,....M,..........##',
      '##......,,........,,,,....,,..........##',
      '##P,,,,,,,,,,,,,S,,,,,,,,,,,,,,,,,,,P,##',
      '##,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,##',
      '##................,,,,....XX..........##',
      '##................,,,,....XX..........##',
      '##....##..........,,,,................##',
      '##....##..........,,,,................##',
      '##....##....E.....,,,,................##',
      '##....##..........,,,,................##',
      '##................,,,,........,,......##',
      '##................,,,,........,,......##',
      '##..,,....~~~~....,,,,....##~~~~~~##..##',
      '##..,,....~~~~....,,,,....##~~~~~~##..##',
      '##................,,,,............P...##',
      '##................,,,,................##',
      '########################################',
      '########################################',
    ],
    portals: [
      // Areas: Campamento up, Mina left, Bosque right
      {
        x: 20,
        y: 2,
        label: '🔒 Campamento Trasgo',
        targetRegionId: 'valderroble-campamento',
        targetX: 20,
        targetY: 24,
        requiresAreaKey: 'valderroble',
      },
      {
        x: 2,
        y: 14,
        label: '→ Mina Abandonada',
        targetRegionId: 'valderroble-mina',
        targetX: 4,
        targetY: 14,
      },
      {
        x: 36,
        y: 14,
        label: '→ Bosque del Roble',
        targetRegionId: 'valderroble-bosque',
        targetX: 4,
        targetY: 14,
      },
      {
        x: 34,
        y: 26,
        label: '→ Sala Secreta (?)',
        targetRegionId: 'sala-secreta',
        targetX: 2,
        targetY: 1,
        requiresFinalUnlock: true,
      },
      {
        x: 8,
        y: 12,
        label: '→ Slot machine',
        targetRegionId: 'sala-fortuna',
        targetX: 2,
        targetY: 1,
      },
      {
        x: 34,
        y: 4,
        label: '🔒 Claro Secreto',
        targetRegionId: 'santuario-roble',
        targetX: 2,
        targetY: 7,
        requiredKey: 'key_valderroble',
        requiredKeyLabel: 'Llave de Valderroble',
        minLevel: 15,
      },
    ],
    chests: [],
  }),

  // Phase 13: Valderroble areas (share the Aldea's tier, levels, drops and boss)
  'valderroble-bosque': makeRegion({
    id: 'valderroble-bosque',
    name: REGION_INFO['valderroble-bosque'].name,
    subtitle: REGION_INFO['valderroble-bosque'].subtitle,
    theme: 'verdant',
    spawn: { x: 4, y: 14 },
    rows: [
      '########################################',
      '########################################',
      '##......~~~~..........####........E...##',
      '##......~~~~..........####............##',
      '##..##..~~~~....C.....####............##',
      '##..##..~~~~..........####............##',
      '##..##............,,,,,,,,,,,,,,......##',
      '##..##............,,,,,,,,,,,,,,......##',
      '##........E.....,,,,..........,,..C...##',
      '##..............,,,,..........,,......##',
      '##..............,,....######..,,......##',
      '##..............,,....######..,,......##',
      '##....####......,,....######..,,......##',
      '##....####......,,....######..,,......##',
      '##P,,,,,,,,,,,,,,,............,,....A.##',
      '##,,,,,,,,,,,,,,,,............,,......##',
      '##..............,,....~~~~....,,......##',
      '##..............,,....~~~~....,,......##',
      '##....C.........,,....~~~~....,,,,,,..##',
      '##..............,,....~~~~....,,,,,,..##',
      '##..............,,............M,......##',
      '##..............,,............,,......##',
      '##..####........,,,,,,,,,,,,..........##',
      '##..####........,,,,,,,,,,,,..........##',
      '##..####....E.............####....C...##',
      '##..####..................####........##',
      '##..................F.....####........##',
      '##........................####........##',
      '########################################',
      '########################################',
    ],
    portals: [
      {
        x: 2,
        y: 14,
        label: '→ Aldea',
        targetRegionId: 'valderroble',
        targetX: 34,
        targetY: 14,
      },
    ],
    chests: [],
  }),

  'valderroble-mina': makeRegion({
    id: 'valderroble-mina',
    name: REGION_INFO['valderroble-mina'].name,
    subtitle: REGION_INFO['valderroble-mina'].subtitle,
    theme: 'cavern',
    spawn: { x: 4, y: 14 },
    rows: [
      '########################################',
      '########################################',
      '##....##########........######........##',
      '##....##########........######........##',
      '##....##......C,..............##..E...##',
      '##....##......,,..............##......##',
      '##....##..,,,,,,,,,,,,,,,,....##......##',
      '##....##..,,,,,,,,,,,,,,,,....##......##',
      '##........,,....####....,,..........C.##',
      '##........,,....####....,,............##',
      '######....,,....####....,,....######..##',
      '######....,,....####....,,....######..##',
      '##........,,....E.......,,....##......##',
      '##........,,............,,....##......##',
      '##P,,,,,,,,,............,,,,,,,,,,..A.##',
      '##,,,,,,,,,,............,,,,,,,,,,....##',
      '##........,,....~~~~....,,....##......##',
      '##........,,....~~~~....,,....##......##',
      '######....,,....~~~~....,,....######..##',
      '######....,,....~~~~....,,....######..##',
      '##..C.....,,,,,,,,,,,,,,,,............##',
      '##........,,,,,,,,,,,,,,,,............##',
      '##........####........####....E.......##',
      '##........####........####............##',
      '##..F.....####....M...####....C.......##',
      '##........####........####............##',
      '##....................................##',
      '##....................................##',
      '########################################',
      '########################################',
    ],
    portals: [
      {
        x: 2,
        y: 14,
        label: '→ Aldea',
        targetRegionId: 'valderroble',
        targetX: 4,
        targetY: 14,
      },
    ],
    chests: [],
  }),

  'valderroble-campamento': makeRegion({
    id: 'valderroble-campamento',
    name: REGION_INFO['valderroble-campamento'].name,
    subtitle: REGION_INFO['valderroble-campamento'].subtitle,
    theme: 'verdant',
    spawn: { x: 20, y: 24 },
    rows: [
      '########################################',
      '########################################',
      '##........####............####........##',
      '##........####............####........##',
      '##..C.....####....E,......####....C...##',
      '##........####....,,......####........##',
      '##................,,,,................##',
      '##................,,,,................##',
      '##....~~~~........,,,,........~~~~....##',
      '##....~~~~........,,,,........~~~~....##',
      '##....~~~~....C...,,,,..C.....~~~~....##',
      '##....~~~~........,,,,........~~~~....##',
      '##................,,,,................##',
      '##................,,,,................##',
      '##................,,,,........E.......##',
      '##................,,,,................##',
      '##..####..........,,,,..........####..##',
      '##..####..........,,,,..........####..##',
      '##..####....E.....,,,,....C.....####..##',
      '##..####..........,,,,..........####..##',
      '##................,,,,................##',
      '##................,,,,................##',
      '##........M.......,,,,........F.......##',
      '##................,,,,................##',
      '##................,,,,................##',
      '##................,,,,................##',
      '##..................P,................##',
      '##..................,,................##',
      '########################################',
      '########################################',
    ],
    portals: [
      {
        x: 20,
        y: 26,
        label: '→ Aldea',
        targetRegionId: 'valderroble',
        targetX: 20,
        targetY: 4,
      },
    ],
    chests: [],
  }),

  solceniza: makeRegion({
    id: 'solceniza',
    name: REGION_INFO['solceniza'].name,
    subtitle: REGION_INFO['solceniza'].subtitle,
    theme: 'desert',
    spawn: { x: 2, y: 7 },
    rows: [
      '####################',
      '#.........P........#',
      '#...~~~..,,..~~~~#.#',
      '#...~~~..,,..~..C..#',
      '#........,,..~~~~#.#',
      '#....##..,,....##..#',
      '#........,E........#',
      '#P,,,,,S,,,,,,,,,,P#',
      '#........,,........#',
      '#..~~~...,,........#',
      '#.~..C...,,...##...#',
      '#..~~~...,,........#',
      '#......E.,,........#',
      '#........,P........#',
      '####################',
    ],
    portals: [
      {
        x: 1,
        y: 7,
        label: '→ Valderroble',
        targetRegionId: 'valderroble',
        targetX: 34,
        targetY: 14,
      },
      {
        x: 10,
        y: 1,
        label: '→ Plano Astral',
        targetRegionId: 'plano-astral',
        targetX: 10,
        targetY: 12,
        minLevel: 15,
      },
      {
        x: 18,
        y: 7,
        label: '→ Ruinas Olvido',
        targetRegionId: 'ruinas-olvido',
        targetX: 2,
        targetY: 7,
        minLevel: 15,
      },
      {
        x: 10,
        y: 13,
        label: '🔒 Forja Oculta',
        targetRegionId: 'forja-oculta',
        targetX: 2,
        targetY: 7,
        requiredKey: 'key_solceniza',
        requiredKeyLabel: 'Llave de Solceniza',
        minLevel: 15,
      },
    ],
    chests: [],
  }),

  ventisca: makeRegion({
    id: 'ventisca',
    name: REGION_INFO['ventisca'].name,
    subtitle: REGION_INFO['ventisca'].subtitle,
    theme: 'frost',
    spawn: { x: 10, y: 12 },
    rows: [
      '####################',
      '#..~~.....P....~~..#',
      '#..~~..##..##......#',
      '#........,,...C....#',
      '#.....E..,,...~~~~.#',
      '#........,,...~~...#',
      '#..##....,,...~~...#',
      '#P,,,,,,,S,,,,,,,,P#',
      '#........,,........#',
      '#...~~~..,,..##....#',
      '#.....C..,,........#',
      '#...~~~..,,..E.....#',
      '#........,,........#',
      '#.........P........#',
      '####################',
    ],
    portals: [
      {
        x: 10,
        y: 13,
        label: '→ Valderroble',
        targetRegionId: 'valderroble',
        targetX: 20,
        targetY: 4,
      },
      {
        x: 18,
        y: 7,
        label: '→ Plano Astral',
        targetRegionId: 'plano-astral',
        targetX: 2,
        targetY: 7,
        minLevel: 15,
      },
      {
        x: 1,
        y: 7,
        label: '→ Archipiélago',
        targetRegionId: 'archipielago-coral',
        targetX: 17,
        targetY: 7,
        minLevel: 15,
      },
      {
        x: 10,
        y: 1,
        label: '🔒 Gruta Secreta',
        targetRegionId: 'gruta-hielo',
        targetX: 2,
        targetY: 7,
        requiredKey: 'key_ventisca',
        requiredKeyLabel: 'Llave de Ventisca',
        minLevel: 15,
      },
    ],
    chests: [],
  }),

  'plano-astral': makeRegion({
    id: 'plano-astral',
    name: REGION_INFO['plano-astral'].name,
    subtitle: REGION_INFO['plano-astral'].subtitle,
    theme: 'astral',
    spawn: { x: 10, y: 7 },
    rows: [
      '####################',
      '#..~~.....P....~~..#',
      '#..~~....##....~~P.#',
      '#........,,........#',
      '#.....C..,,...E....#',
      '#........,,....#...#',
      '#...#....,,....#...#',
      '#P,,,,,,S,,,,,,,,,P#',
      '#...#....,,....#...#',
      '#...#....,,....#...#',
      '#........,,........#',
      '#..~~....,,..C.....#',
      '#..~~....,,..~~~~..#',
      '#.........P........#',
      '####################',
    ],
    portals: [
      {
        x: 1,
        y: 7,
        label: '→ Ventisca',
        targetRegionId: 'ventisca',
        targetX: 17,
        targetY: 7,
      },
      {
        x: 10,
        y: 13,
        label: '→ Solceniza',
        targetRegionId: 'solceniza',
        targetX: 10,
        targetY: 2,
      },
      {
        x: 18,
        y: 7,
        label: '→ Jefe Final (Nv.30+)',
        targetRegionId: 'camara-final',
        targetX: 2,
        targetY: 7,
        minLevel: BOSS_PORTAL_MIN_LEVEL,
      },
      {
        x: 10,
        y: 1,
        label: '→ Abismo Cristal',
        targetRegionId: 'abismo-cristal',
        targetX: 10,
        targetY: 12,
        minLevel: 25,
      },
      {
        x: 17,
        y: 2,
        label: '🔒 Observatorio',
        targetRegionId: 'observatorio-astral',
        targetX: 2,
        targetY: 7,
        requiredKey: 'key_astral',
        requiredKeyLabel: 'Llave Astral',
        minLevel: 25,
      },
    ],
    chests: [],
  }),

  'pantano-bruma': makeRegion({
    id: 'pantano-bruma',
    name: REGION_INFO['pantano-bruma'].name,
    subtitle: REGION_INFO['pantano-bruma'].subtitle,
    theme: 'swamp',
    spawn: { x: 10, y: 2 },
    rows: [
      '####################',
      '#..~~.....P....~~..#',
      '#..~~~~..,,..~~~~..#',
      '#..~..C..,,........#',
      '#..~~~~..,,..~~....#',
      '#.....E..,,..~~....#',
      '#........,,........#',
      '#...,,,,S,,,,,,,,,P#',
      '#........,,........#',
      '#..~~~...,,..~~~~..#',
      '#..~~~...,,...C....#',
      '#.....C..,,..~~~~..#',
      '#........,,..E.....#',
      '#........,,........#',
      '####################',
    ],
    portals: [
      {
        x: 10,
        y: 1,
        label: '→ Valderroble',
        targetRegionId: 'valderroble',
        targetX: 20,
        targetY: 24,
      },
      {
        x: 18,
        y: 7,
        label: '→ Ruinas Olvido',
        targetRegionId: 'ruinas-olvido',
        targetX: 2,
        targetY: 7,
        minLevel: 15,
      },
    ],
    chests: [],
  }),

  'ruinas-olvido': makeRegion({
    id: 'ruinas-olvido',
    name: REGION_INFO['ruinas-olvido'].name,
    subtitle: REGION_INFO['ruinas-olvido'].subtitle,
    theme: 'ruins',
    spawn: { x: 2, y: 7 },
    rows: [
      '####################',
      '#..##..........##..#',
      '#..##....,,........#',
      '#.....E..,,..C.....#',
      '#..####..,,........#',
      '#........,,........#',
      '#........,,........#',
      '#P,,,,,,S,,,,,.....#',
      '#........,,........#',
      '#........,,...~~...#',
      '#.....C..,,...~~...#',
      '#........,,....E...#',
      '#........,,........#',
      '#.........P........#',
      '####################',
    ],
    portals: [
      {
        x: 1,
        y: 7,
        label: '→ Solceniza',
        targetRegionId: 'solceniza',
        targetX: 17,
        targetY: 7,
      },
      {
        x: 10,
        y: 13,
        label: '→ Pantano Bruma',
        targetRegionId: 'pantano-bruma',
        targetX: 17,
        targetY: 7,
      },
    ],
    chests: [],
  }),

  'archipielago-coral': makeRegion({
    id: 'archipielago-coral',
    name: REGION_INFO['archipielago-coral'].name,
    subtitle: REGION_INFO['archipielago-coral'].subtitle,
    theme: 'ocean',
    spawn: { x: 17, y: 7 },
    rows: [
      '####################',
      '#..~~~....P...~~~..#',
      '#..~~~~..,,...~~~..#',
      '#..~..C..,,........#',
      '#..~~~~..,,....E...#',
      '#........,,..~~~...#',
      '#.....E..,,..~~~...#',
      '#...,,,,S,,,,,,,,,P#',
      '#........,,........#',
      '#..~~~...,,..~~~~..#',
      '#..~~~...,,..C..~..#',
      '#........,,..~~~~..#',
      '#....C...,,........#',
      '#........,,........#',
      '####################',
    ],
    portals: [
      {
        x: 18,
        y: 7,
        label: '→ Ventisca',
        targetRegionId: 'ventisca',
        targetX: 2,
        targetY: 7,
      },
      {
        x: 10,
        y: 1,
        label: '→ Abismo Cristal',
        targetRegionId: 'abismo-cristal',
        targetX: 10,
        targetY: 12,
        minLevel: 25,
      },
    ],
    chests: [],
  }),

  'abismo-cristal': makeRegion({
    id: 'abismo-cristal',
    name: REGION_INFO['abismo-cristal'].name,
    subtitle: REGION_INFO['abismo-cristal'].subtitle,
    theme: 'cavern',
    spawn: { x: 10, y: 12 },
    rows: [
      '####################',
      '#..##..........##..#',
      '#........,,....##..#',
      '#.....C..,,...E....#',
      '#........,,........#',
      '#.....E..,,...##...#',
      '#........,,...##...#',
      '#P,,,,,,S,,,,......#',
      '#........,,........#',
      '#..##....,,........#',
      '#..##....,,..C.....#',
      '#........,,........#',
      '#........,,........#',
      '#.........P........#',
      '####################',
    ],
    portals: [
      {
        x: 10,
        y: 13,
        label: '→ Plano Astral',
        targetRegionId: 'plano-astral',
        targetX: 10,
        targetY: 3,
      },
      {
        x: 1,
        y: 7,
        label: '→ Archipiélago',
        targetRegionId: 'archipielago-coral',
        targetX: 10,
        targetY: 2,
      },
    ],
    chests: [],
  }),

  'santuario-roble': makeRegion({
    id: 'santuario-roble',
    name: REGION_INFO['santuario-roble'].name,
    subtitle: REGION_INFO['santuario-roble'].subtitle,
    theme: 'verdant',
    spawn: { x: 2, y: 7 },
    rows: [
      '####################',
      '#..~~..........~~..#',
      '#..~~..##..##..~~..#',
      '#..................#',
      '#......M...........#',
      '#...##........##...#',
      '#..................#',
      '#P,,,,,,...,,,,,...#',
      '#..................#',
      '#...##........##...#',
      '#............M.....#',
      '#..................#',
      '#..~~..##..##..~~..#',
      '#..~~..........~~..#',
      '####################',
    ],
    portals: [
      {
        x: 1,
        y: 7,
        label: '→ Valderroble',
        targetRegionId: 'valderroble',
        targetX: 34,
        targetY: 6,
      },
    ],
    chests: [],
  }),

  'forja-oculta': makeRegion({
    id: 'forja-oculta',
    name: REGION_INFO['forja-oculta'].name,
    subtitle: REGION_INFO['forja-oculta'].subtitle,
    theme: 'desert',
    spawn: { x: 2, y: 7 },
    rows: [
      '####################',
      '#..~~..........~~..#',
      '#..~~..##..##..~~..#',
      '#..................#',
      '#......M...........#',
      '#...##........##...#',
      '#..................#',
      '#P,,,,,,...,,,,,...#',
      '#..................#',
      '#...##........##...#',
      '#............M.....#',
      '#..................#',
      '#..~~..##..##..~~..#',
      '#..~~..........~~..#',
      '####################',
    ],
    portals: [
      {
        x: 1,
        y: 7,
        label: '→ Solceniza',
        targetRegionId: 'solceniza',
        targetX: 10,
        targetY: 12,
      },
    ],
    chests: [],
  }),

  'gruta-hielo': makeRegion({
    id: 'gruta-hielo',
    name: REGION_INFO['gruta-hielo'].name,
    subtitle: REGION_INFO['gruta-hielo'].subtitle,
    theme: 'frost',
    spawn: { x: 2, y: 7 },
    rows: [
      '####################',
      '#..~~..........~~..#',
      '#..~~..##..##..~~..#',
      '#..................#',
      '#......M...........#',
      '#...##........##...#',
      '#..................#',
      '#P,,,,,,...,,,,,...#',
      '#..................#',
      '#...##........##...#',
      '#............M.....#',
      '#..................#',
      '#..~~..##..##..~~..#',
      '#..~~..........~~..#',
      '####################',
    ],
    portals: [
      {
        x: 1,
        y: 7,
        label: '→ Ventisca',
        targetRegionId: 'ventisca',
        targetX: 10,
        targetY: 2,
      },
    ],
    chests: [],
  }),

  'observatorio-astral': makeRegion({
    id: 'observatorio-astral',
    name: REGION_INFO['observatorio-astral'].name,
    subtitle: REGION_INFO['observatorio-astral'].subtitle,
    theme: 'astral',
    spawn: { x: 2, y: 7 },
    rows: [
      '####################',
      '#..~~..........~~..#',
      '#..~~..##..##..~~..#',
      '#..................#',
      '#......M...........#',
      '#...##........##...#',
      '#..................#',
      '#P,,,,,,...,,,,,...#',
      '#..................#',
      '#...##........##...#',
      '#............M.....#',
      '#..................#',
      '#..~~..##..##..~~..#',
      '#..~~..........~~..#',
      '####################',
    ],
    portals: [
      {
        x: 1,
        y: 7,
        label: '→ Plano Astral',
        targetRegionId: 'plano-astral',
        targetX: 17,
        targetY: 3,
      },
    ],
    chests: [],
  }),

  'camara-final': makeRegion({
    id: 'camara-final',
    name: REGION_INFO['camara-final'].name,
    subtitle: REGION_INFO['camara-final'].subtitle,
    theme: 'boss',
    spawn: { x: 2, y: 7 },
    rows: [
      '####################',
      '#..~~..........~~..#',
      '#..~~..##..##..~~..#',
      '#........,,.....H..#',
      '#........,,........#',
      '#...#....,,....#...#',
      '#...#..........#...#',
      '#P,,,,,,...C.......#',
      '#...#..........#...#',
      '#...#....,,....#...#',
      '#........,,........#',
      '#..~~..##,,##..~~..#',
      '#..~~....,,.....H..#',
      '#........,,........#',
      '####################',
    ],
    portals: [
      {
        x: 1,
        y: 7,
        label: '→ Valderroble',
        targetRegionId: 'valderroble',
        targetX: 4,
        targetY: 14,
      },
    ],
    chests: [
      { x: 16, y: 3, rarity: 'legendario' },
      { x: 16, y: 12, rarity: 'legendario' },
    ],
  }),

  'sala-secreta': makeRegion({
    id: 'sala-secreta',
    name: 'Santuario Secreto de Ziming',
    subtitle: 'Laberinto del Enigma Final',
    modifierLabel: 'Prueba Secreta: Llega al final del laberinto',
    theme: 'astral',
    spawn: { x: 2, y: 1 },
    rows: [
      '####################',
      '#P.,#......#.......#',
      '#.##.#.####.#.####.#',
      '#....#....#.#....X.#',
      '#.######.#.#.####.##',
      '#.#......#.#.#.....#',
      '#.#.######.#.#.###.#',
      '#.#........#...#...#',
      '#.############.#.###',
      '#....X.......#.#...#',
      '####.#######.#.###.#',
      '#....#.....#.#...#.#',
      '#.####.###.#.###.#.#',
      '#......#...#..X..,Q#',
      '####################',
    ],
    portals: [
      {
        x: 1,
        y: 1,
        label: '→ Valderroble',
        targetRegionId: 'valderroble',
        targetX: 32,
        targetY: 26,
      },
    ],
    chests: [],
  }),

  'sala-fortuna': makeRegion({
    id: 'sala-fortuna',
    name: REGION_INFO['sala-fortuna'].name,
    subtitle: REGION_INFO['sala-fortuna'].subtitle,
    modifierLabel: 'Slot machine: 10 + 2 x nivel monedas por tirada. Las Fichas Doradas tiran gratis.',
    theme: 'ruins',
    spawn: { x: 2, y: 1 },
    rows: [
      '####################',
      '#P.................#',
      '#..................#',
      '#..................#',
      '#........L.........#',
      '#..................#',
      '#..................#',
      '#..................#',
      '#..................#',
      '#..................#',
      '#..................#',
      '#..................#',
      '#..................#',
      '#..................#',
      '####################',
    ],
    portals: [
      {
        x: 1,
        y: 1,
        label: '→ Valderroble',
        targetRegionId: 'valderroble',
        targetX: 10,
        targetY: 12,
      },
    ],
    chests: [],
  }),

  'nave-rota': makeRegion({
    id: 'nave-rota',
    name: 'Nave Rota',
    subtitle: 'Restos de algo que no debería existir aquí',
    modifierLabel: 'soon...',
    theme: 'spaceship',
    spawn: { x: 9, y: 6 },
    rows: [
      '####################',
      '#~~~~~~~~~~~~~~~~~~#',
      '#~~##############~~#',
      '#~~#,,,,,,,,,,,,#~~#',
      '#~~#,,##,,,,##,,#~~#',
      '#~~#,,,,,,,,,,,,#~~#',
      '#~~#,,,,,..,,,,,#~~#',
      '#~~#,,,,,,,,,,,,#~~#',
      '#~~#,,##,,,,##,,#~~#',
      '#~~#,,,,,,,,,,,,#~~#',
      '#~~######,,######~~#',
      '#~~~~~~~~,,~~~~~~~~#',
      '#~~~~~~~~P~~~~~~~~~#',
      '#~~~~~~~~~~~~~~~~~~#',
      '####################',
    ],
    portals: [
      {
        x: 9,
        y: 12,
        label: '→ Valderroble',
        targetRegionId: 'valderroble',
        targetX: 32,
        targetY: 26,
      },
    ],
    chests: [],
  }),
};

// Map editor: an edited map whose portal points to a map that does not exist falls back to the code map.
for (const id of OVERRIDDEN) {
  const bad = REGIONS[id].portals.find((p) => !REGIONS[p.targetRegionId]);
  if (bad) {
    console.error(`[maps] ${id}.json ignored: portal to unknown map "${bad.targetRegionId}"`);
    OVERRIDDEN.delete(id);
    REGIONS[id] = buildRegion(CODE_CONFIGS[id]);
  }
}

/** Everything the map editor page needs. */
export function editorSnapshot() {
  const regions = Object.values(REGIONS).map((r) => ({
    id: r.id,
    name: r.name,
    theme: r.theme,
    edited: OVERRIDDEN.has(r.id),
    disabled: DISABLED_REGIONS.has(r.id),
    rows: (OVERRIDDEN.has(r.id) ? readOverride(CODE_CONFIGS[r.id]) : null)?.rows ?? CODE_CONFIGS[r.id].rows,
    spawn: r.spawn,
    portals: r.portals.map(({ targetTier: _t, targetMinLv: _a, targetMaxLv: _b, ...p }) => p),
    bossCorner: bossCorner(r.id, r.height),
  }));
  return {
    regions,
    tiles: Object.keys(CHAR_TO_TILE),
    minigamesEnabled: MINIGAMES_ENABLED,
    secretSpots: SECRET_SPOTS.map((s) => ({ region: s.region, x: s.x, y: s.y, id: s.id })),
  };
}

// Phase 6: portals show the destination's level range and skulls
for (const region of Object.values(REGIONS)) {
  for (const portal of region.portals) {
    const target = WORLD_LEVELS[portal.targetRegionId];
    if (!target) continue;
    portal.targetTier = target.tier;
    portal.targetMinLv = target.minLv;
    portal.targetMaxLv = target.maxLv;
  }
}

/** Phase 6: world info for a region (special rooms without a tier return null). */
export function worldInfo(regionId: string): { tier: number; minLv: number; maxLv: number; parent?: string } | null {
  return WORLD_LEVELS[regionId] ?? null;
}

/** Phase 6: region whose enemies and boss a map uses (mini worlds use their parent). */
export function enemyRegionFor(regionId: string): string {
  return WORLD_LEVELS[regionId]?.parent ?? regionId;
}

export function findChestAt(map: RegionMap, x: number, y: number): ChestDef | undefined {
  return map.chests.find((c) => c.x === x && c.y === y);
}

export function getRegion(regionId: string): RegionMap {
  return REGIONS[regionId] ?? REGIONS[STARTING_REGION_ID];
}

export function isTileWalkable(map: RegionMap, x: number, y: number): boolean {
  if (x < 0 || y < 0 || x >= map.width || y >= map.height) {
    return false;
  }
  const tile = map.tiles[y]?.[x];
  return tile !== 'wall' && tile !== 'water';
}

export function findPortalAt(map: RegionMap, x: number, y: number): PortalDef | undefined {
  return map.portals.find((p) => p.x === x && p.y === y);
}

export function findWalkableNearby(map: RegionMap, originX: number, originY: number, slotIndex: number): { x: number; y: number } {
  const candidateOffsets = [
    { dx: 0, dy: 0 },
    { dx: -1, dy: 0 },
    { dx: 1, dy: 0 },
    { dx: 0, dy: -1 },
    { dx: 0, dy: 1 },
  ];

  // Try slot-preferred offset first, avoiding portal tiles so party doesn't chain-teleport
  const ordered = [
    candidateOffsets[slotIndex % candidateOffsets.length],
    ...candidateOffsets,
  ];

  for (const off of ordered) {
    const cx = originX + off.dx;
    const cy = originY + off.dy;
    if (isTileWalkable(map, cx, cy) && !findPortalAt(map, cx, cy)) {
      return { x: cx, y: cy };
    }
  }

  return { x: originX, y: originY };
}

/** Phase 13: hubs without fights (the Aldea de Valderroble). */
const NO_FIGHT_REGIONS = new Set(['valderroble']);
export function regionHasFights(regionId: string): boolean {
  return !NO_FIGHT_REGIONS.has(regionId);
}

export function spawnRoamingMonstersForRegion(map: RegionMap): RoamingMonster[] {
  if (!regionHasFights(map.id)) return [];
  const isMiniWorld =
    map.id === 'santuario-roble' ||
    map.id === 'forja-oculta' ||
    map.id === 'gruta-hielo' ||
    map.id === 'observatorio-astral';
  if (
    isMiniWorld ||
    map.id === 'camara-final' ||
    map.id === 'sala-secreta' ||
    map.id === 'nave-rota' ||
    map.id === 'sala-fortuna'
  ) {
    return [];
  }

  const candidates: Array<{ x: number; y: number }> = [];
  for (let y = 2; y < map.height - 2; y++) {
    for (let x = 2; x < map.width - 2; x++) {
      const t = map.tiles[y]?.[x];
      if ((t === 'grass' || t === 'path') && Math.abs(x - map.spawn.x) + Math.abs(y - map.spawn.y) >= 4) {
        candidates.push({ x, y });
      }
    }
  }
  const names = ['Patrulla Hostil', 'Acechador'];
  const result: RoamingMonster[] = [];
  for (let i = 0; i < 2 && candidates.length > 0; i++) {
    const idx = Math.floor(Math.random() * candidates.length);
    const pos = candidates.splice(idx, 1)[0];
    result.push({
      id: crypto.randomUUID(),
      name: names[i],
      x: pos.x,
      y: pos.y,
    });
  }
  return result;
}

const BLUE_CREATURE_KINGDOMS = [
  'valderroble-bosque',
  'solceniza',
  'ventisca',
  'plano-astral',
  'pantano-bruma',
  'ruinas-olvido',
  'archipielago-coral',
  'abismo-cristal',
];

const BLUE_CREATURE_LATE_REGIONS = ['abismo-cristal', 'observatorio-astral', 'camara-final'];

export function spawnBlueCreature(excludeRegionId?: string, tier: 1 | 2 | 3 = 1): BlueCreatureState {
  const source = tier >= 3 ? BLUE_CREATURE_LATE_REGIONS : BLUE_CREATURE_KINGDOMS;
  const pool = source.filter((id) => id !== excludeRegionId);
  const regionId = pool[Math.floor(Math.random() * pool.length)] ?? 'valderroble-bosque';
  const map = getRegion(regionId);

  const candidates: Array<{ x: number; y: number }> = [];
  for (let y = 1; y < map.height - 1; y++) {
    for (let x = 1; x < map.width - 1; x++) {
      const t = map.tiles[y]?.[x];
      const far = Math.abs(x - map.spawn.x) + Math.abs(y - map.spawn.y);
      const minFar = 3 + tier * 2;
      const corner = tier < 3 || x <= 2 || y <= 2 || x >= map.width - 3 || y >= map.height - 3;
      if ((t === 'grass' || t === 'path') && far >= minFar && corner) {
        candidates.push({ x, y });
      }
    }
  }
  const pos = candidates[Math.floor(Math.random() * candidates.length)] ?? map.spawn;
  return { regionId, x: pos.x, y: pos.y, tier };
}
