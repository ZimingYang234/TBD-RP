/**
 * Phase 18: map content made in the editor (server/maps/<id>.json, optional sections).
 * Each section is checked on its own: a bad one is ignored with a [maps] log and the
 * code version of that section is used, so the rest of the map still loads.
 */
import {
  AREA_KEYS,
  COLLECTIBLE_SETS,
  DECOR_BY_ID,
  GROUND_CHARS,
  LAVA_CHAR,
  ROCK_CHARS,
  SOLID_CHARS,
  ITEMS_BY_ID,
  MAX_COLLECTIBLES,
  MAX_NODES,
  NODE_KINDS,
  MAX_DECOR,
  MAX_NPCS,
  MAX_PATROLS,
  MAX_PATROL_ROUTE,
  NPC_ROLES,
  REGION_ENEMIES,
  MAX_WEATHERS,
  SECRET_SPOTS,
  WEATHERS,
  decorSquares,
  type ChestDef,
  type DayHalf,
  type DecorPiece,
  type DialogueLine,
  type EnemyTemplateDef,
  type ItemRarity,
  type MapArea,
  type MapCollectibleDef,
  type MapNodeDef,
  type NodeKind,
  type MapNpcDef,
  type MapSecretDef,
  type WeatherId,
} from '@tbd/shared';
import { loadFallbackEvents, validateDmEventPayload, type DmEvent } from './aiDm.js';

export type TriggerAction =
  | { type: 'text'; lines: DialogueLine[] }
  | { type: 'hp'; pct: number }
  | { type: 'gold'; amount: number }
  | { type: 'item'; itemId: string }
  | { type: 'switch'; squares: Array<[number, number]>; to: string }
  | { type: 'fight'; enemies: string[]; elite?: boolean }
  | { type: 'event'; eventId?: string; event?: DmEvent };

export interface MapTrigger {
  id: string;
  x: number;
  y: number;
  visible?: 'none' | 'sign' | 'npc';
  icon?: string;
  once: boolean;
  /** Phase 30: only works by day or by night. */
  when?: DayHalf;
  /** Phase 35: pressing all of these on a map opens its stairs down. */
  opensStairs?: boolean;
  /** Phase 42: lights the unlit braziers next to it, for the whole room. */
  lights?: boolean;
  actions: TriggerAction[];
}

export interface MapEnemies {
  pool: Array<{ name: string; weight: number }>;
  /** Percent, 0-50. */
  eliteChance?: number;
  /** Roaming monsters on the map, 0-12. */
  roaming?: number;
}

/** Phase 28: a villager with its lines (they never leave the server). */
export interface MapNpc extends MapNpcDef {
  lines: DialogueLine[];
}

/** Phase 29: a group of enemies that walks a route back and forth. */
export interface MapPatrol {
  id: string;
  enemies: string[];
  elite?: boolean;
  /** [x, y] of each square, in order, each one next to the one before. */
  route: Array<[number, number]>;
}

export interface MapContent {
  tileEvents: Record<string, DmEvent>;
  secrets: MapSecretDef[];
  chests: ChestDef[];
  /** Undefined: the code enemy list of the region is used. */
  enemies?: MapEnemies;
  triggers: MapTrigger[];
  /** Phase 27: decorations on top of the ground. */
  decor: DecorPiece[];
  /** Phase 28: villagers, with what they say. */
  npcs: MapNpc[];
  /** Phase 29: visible enemies (they never leave the server with their route). */
  patrols: MapPatrol[];
  /** Phase 32: squares of the set of this map (COLLECTIBLE_SETS). */
  collectibles: MapCollectibleDef[];
  /** Phase 38: veins and plants to gather. */
  nodes: MapNodeDef[];
  /** Phase 30: the weather changes between these. */
  weather: WeatherId[];
  /** Phase 35: rectangles where patrols cannot go. */
  safeZones: MapArea[];
  /** Which sections came from the map file (for the editor). */
  fromFile: string[];
}

export const CHEST_RARITIES: ItemRarity[] = ['comun', 'raro', 'epico', 'legendario'];
/** Tiles a "switch" action can turn a square into (terrain only). */
export const SWITCH_TILES = ['#', '.', ',', '~', 'X', ...Object.keys(GROUND_CHARS)];
export const MAX_ROAMING = 12;
export const MAX_ELITE_PCT = 50;
export const MAX_SAFE_ZONES = 10;

/** Every normal enemy by name (all regions; captains and bosses are not in these lists). */
export const ENEMY_TEMPLATES: Map<string, EnemyTemplateDef> = (() => {
  const out = new Map<string, EnemyTemplateDef>();
  for (const list of Object.values(REGION_ENEMIES)) {
    for (const tpl of list) {
      const had = out.get(tpl.name);
      // keep the version that telegraphs a move (the area goblins) when there are two
      if (!had || (!had.tell && tpl.tell)) out.set(tpl.name, tpl);
    }
  }
  return out;
})();

export function findEventById(id: string): DmEvent | undefined {
  try {
    return loadFallbackEvents().find((e) => e.id === id);
  } catch {
    return undefined;
  }
}

/** The secret spots the code defines for a map (used when the file has no "secrets" section). */
export function codeSecrets(regionId: string): MapSecretDef[] {
  return SECRET_SPOTS.filter((s) => s.region === regionId).map(({ region: _r, ...rest }) => ({ ...rest }));
}

const ALL_PIECES = new Set(Object.values(AREA_KEYS).flatMap((k) => k.pieces.map((p) => p.id)));

function isObj(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}
function isInt(n: unknown, min: number, max: number): n is number {
  return typeof n === 'number' && Number.isInteger(n) && n >= min && n <= max;
}
function str(v: unknown, max: number, what: string, optional = false): string | undefined {
  if (v === undefined && optional) return undefined;
  if (typeof v !== 'string' || (!optional && !v.trim()) || v.length > max) throw new Error(`${what} must be text (max ${max})`);
  return v;
}

interface Grid {
  rows: string[];
  w: number;
  h: number;
}
const walkable = (g: Grid, x: number, y: number): boolean =>
  x >= 0 && y >= 0 && x < g.w && y < g.h && !SOLID_CHARS.includes(g.rows[y][x]);
/** Phase 51: the ground once every switch of the map was used: a hidden room can hold secrets and triggers. */
function openedGrid(g: Grid, triggers: unknown): Grid {
  const rows = g.rows.map((r) => [...r]);
  for (const t of Array.isArray(triggers) ? triggers : []) {
    for (const a of isObj(t) && Array.isArray(t.actions) ? t.actions : []) {
      if (!isObj(a) || a.type !== 'switch' || !Array.isArray(a.squares) || typeof a.to !== 'string' || !SWITCH_TILES.includes(a.to)) continue;
      for (const sq of a.squares) if (Array.isArray(sq) && isInt(sq[0], 0, g.w - 1) && isInt(sq[1], 0, g.h - 1)) rows[sq[1]][sq[0]] = a.to;
    }
  }
  return { ...g, rows: rows.map((r) => r.join('')) };
}
/** Squares that are free now or after a switch. */
const someday = (g: Grid, opened: Grid, x: number, y: number): boolean => usable(g, x, y) || usable(opened, x, y);

/** Phase 41: where the map can put things and people: not in lava. */
const usable = (g: Grid, x: number, y: number): boolean => walkable(g, x, y) && g.rows[y][x] !== LAVA_CHAR;

function parseTileEvents(raw: unknown, g: Grid, regionId: string): Record<string, DmEvent> {
  if (!isObj(raw)) throw new Error('must be an object { "x,y": event }');
  const out: Record<string, DmEvent> = {};
  for (const [key, ev] of Object.entries(raw)) {
    const m = /^(\d+),(\d+)$/.exec(key);
    if (!m) throw new Error(`bad square "${key}"`);
    const x = Number(m[1]);
    const y = Number(m[2]);
    if (g.rows[y]?.[x] !== 'E') throw new Error(`${key} is not an event (!) square`);
    const res = validateDmEventPayload(ev, { regionId });
    if (!res.ok) throw new Error(`${key}: ${res.error}`);
    out[`${x},${y}`] = { ...res.value, id: `tile-${regionId}-${x}-${y}`, regionId };
  }
  return out;
}

function parseSecrets(raw: unknown, g: Grid, opened: Grid, regionId: string, usedIds: Set<string>): MapSecretDef[] {
  if (!Array.isArray(raw)) throw new Error('must be a list');
  const out: MapSecretDef[] = [];
  const ids = new Set<string>();
  for (const s of raw) {
    if (!isObj(s)) throw new Error('each secret must be an object');
    const id = str(s.id, 40, 'secret id')!;
    if (!/^[a-z0-9:_-]+$/i.test(id)) throw new Error(`secret id "${id}" has bad characters`);
    if (ids.has(id) || usedIds.has(id)) throw new Error(`secret id "${id}" is repeated`);
    ids.add(id);
    if (!isInt(s.x, 0, g.w - 1) || !isInt(s.y, 0, g.h - 1) || !someday(g, opened, s.x, s.y)) {
      throw new Error(`secret "${id}" must be on a walkable square`);
    }
    const spot: MapSecretDef = { id, x: s.x, y: s.y };
    if (s.gold !== undefined) {
      if (!isInt(s.gold, 1, 1000)) throw new Error(`secret "${id}": gold must be 1-1000`);
      spot.gold = s.gold;
    }
    if (s.item !== undefined) {
      if (typeof s.item !== 'string' || !ITEMS_BY_ID[s.item]) throw new Error(`secret "${id}": unknown item`);
      spot.item = s.item;
    }
    if (s.piece !== undefined) {
      if (typeof s.piece !== 'string' || !ALL_PIECES.has(s.piece)) throw new Error(`secret "${id}": unknown key piece`);
      spot.piece = s.piece;
    }
    if (!spot.gold && !spot.item && !spot.piece) throw new Error(`secret "${id}" has no reward`);
    out.push(spot);
  }
  // A quest key piece can be moved, never deleted
  for (const code of codeSecrets(regionId)) {
    if (code.piece && !out.some((s) => s.piece === code.piece)) throw new Error(`key piece ${code.piece} is missing`);
  }
  return out;
}

function parseChests(raw: unknown, g: Grid): ChestDef[] {
  if (!Array.isArray(raw)) throw new Error('must be a list');
  const out: ChestDef[] = [];
  for (const c of raw) {
    if (!isObj(c) || !isInt(c.x, 0, g.w - 1) || !isInt(c.y, 0, g.h - 1)) throw new Error('chest needs x and y');
    if (g.rows[c.y][c.x] !== 'H') throw new Error(`chest at ${c.x},${c.y} is not on a chest (H) square`);
    if (!CHEST_RARITIES.includes(c.rarity as ItemRarity)) throw new Error(`chest at ${c.x},${c.y}: bad rarity`);
    if (out.some((o) => o.x === c.x && o.y === c.y)) throw new Error(`two chests at ${c.x},${c.y}`);
    out.push({ x: c.x, y: c.y, rarity: c.rarity as ItemRarity });
  }
  return out;
}

function enemyName(v: unknown): string {
  if (typeof v !== 'string' || !ENEMY_TEMPLATES.has(v)) throw new Error(`unknown enemy "${String(v)}"`);
  return v;
}

function parseEnemies(raw: unknown): MapEnemies {
  if (!isObj(raw) || !Array.isArray(raw.pool)) throw new Error('needs a pool list');
  const pool = raw.pool.map((e) => {
    if (!isObj(e)) throw new Error('bad pool entry');
    if (!isInt(e.weight, 1, 100)) throw new Error('weight must be 1-100');
    return { name: enemyName(e.name), weight: e.weight };
  });
  const out: MapEnemies = { pool };
  if (raw.eliteChance !== undefined) {
    if (typeof raw.eliteChance !== 'number' || raw.eliteChance < 0 || raw.eliteChance > MAX_ELITE_PCT) {
      throw new Error(`eliteChance must be 0-${MAX_ELITE_PCT}`);
    }
    out.eliteChance = raw.eliteChance;
  }
  if (raw.roaming !== undefined) {
    if (!isInt(raw.roaming, 0, MAX_ROAMING)) throw new Error(`roaming must be 0-${MAX_ROAMING}`);
    out.roaming = raw.roaming;
  }
  return out;
}

function parseLines(raw: unknown, where: string): DialogueLine[] {
  if (!Array.isArray(raw) || raw.length < 1 || raw.length > 30) throw new Error(`${where}: text needs 1-30 lines`);
  return raw.map((l) => {
    if (!isObj(l)) throw new Error(`${where}: bad line`);
    const line: DialogueLine = { text: str(l.text, 300, 'line text')! };
    const speaker = str(l.speaker, 40, 'speaker', true);
    const emoji = str(l.emoji, 8, 'emoji', true);
    if (speaker) line.speaker = speaker;
    if (emoji) line.emoji = emoji;
    return line;
  });
}

function parseAction(a: unknown, g: Grid, regionId: string, where: string): TriggerAction {
  if (!isObj(a)) throw new Error(`${where}: bad action`);
  switch (a.type) {
    case 'text': {
      return { type: 'text', lines: parseLines(a.lines, where) };
    }
    case 'hp':
      if (!isInt(a.pct, -100, 100) || a.pct === 0) throw new Error(`${where}: hp pct must be -100..100, not 0`);
      return { type: 'hp', pct: a.pct };
    case 'gold':
      if (!isInt(a.amount, -1000, 1000) || a.amount === 0) throw new Error(`${where}: gold must be -1000..1000, not 0`);
      return { type: 'gold', amount: a.amount };
    case 'item':
      if (typeof a.itemId !== 'string' || !ITEMS_BY_ID[a.itemId]) throw new Error(`${where}: unknown item`);
      return { type: 'item', itemId: a.itemId };
    case 'switch': {
      if (!Array.isArray(a.squares) || a.squares.length < 1 || a.squares.length > 64) throw new Error(`${where}: switch needs 1-64 squares`);
      const squares = a.squares.map((sq) => {
        if (!Array.isArray(sq) || !isInt(sq[0], 0, g.w - 1) || !isInt(sq[1], 0, g.h - 1)) throw new Error(`${where}: switch square outside the map`);
        if (g.rows[sq[1]][sq[0]] === 'P') throw new Error(`${where}: a switch cannot change a portal`);
        return [sq[0], sq[1]] as [number, number];
      });
      if (typeof a.to !== 'string' || !SWITCH_TILES.includes(a.to)) throw new Error(`${where}: switch "to" must be one of ${SWITCH_TILES.join(' ')}`);
      return { type: 'switch', squares, to: a.to };
    }
    case 'fight': {
      if (!Array.isArray(a.enemies) || a.enemies.length < 1 || a.enemies.length > 3) throw new Error(`${where}: fight needs 1-3 enemies`);
      return { type: 'fight', enemies: a.enemies.map(enemyName), ...(a.elite === true ? { elite: true } : {}) };
    }
    case 'event': {
      if (typeof a.eventId === 'string') {
        if (!findEventById(a.eventId)) throw new Error(`${where}: unknown event id "${a.eventId}"`);
        return { type: 'event', eventId: a.eventId };
      }
      const res = validateDmEventPayload(a.event, { regionId });
      if (!res.ok) throw new Error(`${where}: ${res.error}`);
      return { type: 'event', event: res.value };
    }
    default:
      throw new Error(`${where}: unknown action "${String(a.type)}"`);
  }
}

function parseTriggers(raw: unknown, g: Grid, opened: Grid, regionId: string, noFights: boolean): MapTrigger[] {
  if (!Array.isArray(raw)) throw new Error('must be a list');
  const out: MapTrigger[] = [];
  for (const t of raw) {
    if (!isObj(t)) throw new Error('each trigger must be an object');
    const id = str(t.id, 40, 'trigger id')!;
    if (out.some((o) => o.id === id)) throw new Error(`trigger id "${id}" is repeated`);
    if (!isInt(t.x, 0, g.w - 1) || !isInt(t.y, 0, g.h - 1) || !someday(g, opened, t.x, t.y)) {
      throw new Error(`trigger "${id}" must be on a walkable square`);
    }
    if (g.rows[t.y][t.x] === 'P') throw new Error(`trigger "${id}" cannot be on a portal`);
    if (out.some((o) => o.x === t.x && o.y === t.y)) throw new Error(`two triggers at ${t.x},${t.y}`);
    const visible = t.visible ?? 'none';
    if (visible !== 'none' && visible !== 'sign' && visible !== 'npc') throw new Error(`trigger "${id}": bad visible`);
    if (!Array.isArray(t.actions) || t.actions.length < 1 || t.actions.length > 20) throw new Error(`trigger "${id}" needs 1-20 actions`);
    const trigger: MapTrigger = {
      id,
      x: t.x,
      y: t.y,
      visible,
      once: t.once === true,
      actions: t.actions.map((a, i) => parseAction(a, g, regionId, `trigger "${id}" action ${i + 1}`)),
    };
    if (noFights && trigger.actions.some((a) => a.type === 'fight')) throw new Error(`trigger "${id}": no fights inside a house`);
    const icon = str(t.icon, 8, 'icon', true);
    if (icon) trigger.icon = icon;
    if (t.when !== undefined) {
      if (t.when !== 'day' && t.when !== 'night') throw new Error(`trigger "${id}": when must be day or night`);
      trigger.when = t.when;
    }
    if (t.opensStairs === true) trigger.opensStairs = true;
    if (t.lights === true) trigger.lights = true;
    out.push(trigger);
  }
  return out;
}

function parseArea(a: unknown, g: Grid, where: string): MapArea {
  if (!isObj(a) || !isInt(a.x, 0, g.w - 1) || !isInt(a.y, 0, g.h - 1) || !isInt(a.w, 1, g.w - a.x) || !isInt(a.h, 1, g.h - a.y)) {
    throw new Error(`${where}: its area must be inside the map`);
  }
  return { x: a.x, y: a.y, w: a.w, h: a.h };
}

/** Phase 35: places without patrols. */
function parseSafeZones(raw: unknown, g: Grid): MapArea[] {
  if (!Array.isArray(raw)) throw new Error('must be a list');
  if (raw.length > MAX_SAFE_ZONES) throw new Error(`too many (max ${MAX_SAFE_ZONES})`);
  return raw.map((a, i) => parseArea(a, g, `safe zone ${i + 1}`));
}

/** Phase 28: villagers. */
function parseNpcs(raw: unknown, g: Grid): MapNpc[] {
  if (!Array.isArray(raw)) throw new Error('must be a list');
  if (raw.length > MAX_NPCS) throw new Error(`too many villagers (max ${MAX_NPCS})`);
  const out: MapNpc[] = [];
  for (const n of raw) {
    if (!isObj(n)) throw new Error('each villager must be an object');
    const id = str(n.id, 40, 'villager id')!;
    const where = `villager "${id}"`;
    if (out.some((o) => o.id === id)) throw new Error(`${where} is repeated`);
    if (!isInt(n.x, 0, g.w - 1) || !isInt(n.y, 0, g.h - 1) || !usable(g, n.x, n.y) || g.rows[n.y][n.x] === 'P') {
      throw new Error(`${where} must be on a walkable square that is not a portal`);
    }
    if (out.some((o) => o.x === n.x && o.y === n.y)) throw new Error(`two villagers at ${n.x},${n.y}`);
    const pic = str(n.pic, 40, `${where}: pic`)!;
    if (!/^[a-z0-9_]+$/.test(pic)) throw new Error(`${where}: bad picture id "${pic}"`);
    const npc: MapNpc = { id, name: str(n.name, 40, `${where}: name`)!, pic, x: n.x, y: n.y, lines: parseLines(n.lines, where) };
    const emoji = str(n.emoji, 8, 'emoji', true);
    if (emoji) npc.emoji = emoji;
    if (n.role !== undefined) {
      if (typeof n.role !== 'string' || !Object.hasOwn(NPC_ROLES, n.role)) throw new Error(`${where}: unknown role "${String(n.role)}"`);
      npc.role = n.role as MapNpc['role'];
    }
    if (n.area !== undefined) {
      const a = parseArea(n.area, g, where);
      if (n.x < a.x || n.y < a.y || n.x >= a.x + a.w || n.y >= a.y + a.h) throw new Error(`${where} must start inside its area`);
      npc.area = a;
    }
    out.push(npc);
  }
  return out;
}

/** Phase 29: visible enemies with a route. */
function parsePatrols(raw: unknown, g: Grid): MapPatrol[] {
  if (!Array.isArray(raw)) throw new Error('must be a list');
  if (raw.length > MAX_PATROLS) throw new Error(`too many patrols (max ${MAX_PATROLS})`);
  const out: MapPatrol[] = [];
  for (const p of raw) {
    if (!isObj(p)) throw new Error('each patrol must be an object');
    const id = str(p.id, 40, 'patrol id')!;
    const where = `patrol "${id}"`;
    if (out.some((o) => o.id === id)) throw new Error(`${where} is repeated`);
    if (!Array.isArray(p.enemies) || p.enemies.length < 1 || p.enemies.length > 3) throw new Error(`${where} needs 1-3 enemies`);
    if (!Array.isArray(p.route) || p.route.length < 1 || p.route.length > MAX_PATROL_ROUTE) {
      throw new Error(`${where} needs a route of 1-${MAX_PATROL_ROUTE} squares`);
    }
    const route = p.route.map((sq, i): [number, number] => {
      if (!Array.isArray(sq) || !isInt(sq[0], 0, g.w - 1) || !isInt(sq[1], 0, g.h - 1) || !walkable(g, sq[0], sq[1]) || g.rows[sq[1]][sq[0]] === 'P') {
        throw new Error(`${where}: square ${i + 1} of its route is not walkable`);
      }
      return [sq[0], sq[1]];
    });
    if (route.some(([x, y], i) => i > 0 && Math.abs(x - route[i - 1][0]) + Math.abs(y - route[i - 1][1]) !== 1)) {
      throw new Error(`${where}: its route has a jump`);
    }
    out.push({ id, enemies: p.enemies.map(enemyName), ...(p.elite === true ? { elite: true } : {}), route });
  }
  return out;
}

/** Phase 32: hidden things of the set of this map. */
function parseCollectibles(raw: unknown, g: Grid, regionId: string): MapCollectibleDef[] {
  if (!Array.isArray(raw)) throw new Error('must be a list');
  if (raw.length > 0 && !Object.hasOwn(COLLECTIBLE_SETS, regionId)) throw new Error('this map has no set');
  if (raw.length > MAX_COLLECTIBLES) throw new Error(`too many (max ${MAX_COLLECTIBLES})`);
  const out: MapCollectibleDef[] = [];
  for (const c of raw) {
    if (!isObj(c)) throw new Error('each one must be an object');
    const id = str(c.id, 20, 'id')!;
    if (!/^[a-z0-9_-]+$/i.test(id) || out.some((o) => o.id === id)) throw new Error(`bad or repeated id "${id}"`);
    if (!isInt(c.x, 0, g.w - 1) || !isInt(c.y, 0, g.h - 1) || !usable(g, c.x, c.y) || g.rows[c.y][c.x] === 'P') {
      throw new Error(`"${id}" must be on a walkable square that is not a portal`);
    }
    out.push({ id, x: c.x, y: c.y });
  }
  return out;
}

/** Phase 38: a vein goes in a wall next to the floor, a plant on a square where one can walk. */
function parseNodes(raw: unknown, g: Grid): MapNodeDef[] {
  if (!Array.isArray(raw)) throw new Error('must be a list');
  if (raw.length > MAX_NODES) throw new Error(`too many (max ${MAX_NODES})`);
  const out: MapNodeDef[] = [];
  for (const n of raw) {
    if (!isObj(n)) throw new Error('each one must be an object');
    const id = str(n.id, 20, 'id')!;
    if (!/^[a-z0-9_-]+$/i.test(id) || out.some((o) => o.id === id)) throw new Error(`bad or repeated id "${id}"`);
    if (typeof n.kind !== 'string' || !Object.hasOwn(NODE_KINDS, n.kind)) throw new Error(`"${id}": unknown kind`);
    const kind = n.kind as NodeKind;
    const { x, y } = n;
    if (!isInt(x, 0, g.w - 1) || !isInt(y, 0, g.h - 1) || out.some((o) => o.x === x && o.y === y)) throw new Error(`"${id}" needs its own square inside the map`);
    const beside = [[0, 1], [0, -1], [1, 0], [-1, 0]].some(([dx, dy]) => usable(g, x + dx, y + dy));
    if (NODE_KINDS[kind].ore ? !ROCK_CHARS.includes(g.rows[y][x]) || !beside : !usable(g, x, y) || g.rows[y][x] === 'P') {
      throw new Error(`"${id}" must be ${NODE_KINDS[kind].ore ? 'in a wall next to the floor' : 'on a walkable square that is not a portal'}`);
    }
    out.push({ id, kind, x, y });
  }
  return out;
}

/** Phase 30: one kind of weather, or two it changes between. */
function parseWeather(raw: unknown): WeatherId[] {
  if (!Array.isArray(raw) || raw.length < 1 || raw.length > MAX_WEATHERS) throw new Error(`needs 1-${MAX_WEATHERS} kinds`);
  return raw.map((w) => {
    if (typeof w !== 'string' || !Object.hasOwn(WEATHERS, w)) throw new Error(`unknown weather "${String(w)}"`);
    return w as WeatherId;
  });
}

function parseDecor(raw: unknown, g: Grid): DecorPiece[] {
  if (!Array.isArray(raw)) throw new Error('must be a list');
  if (raw.length > MAX_DECOR) throw new Error(`too many pieces (max ${MAX_DECOR})`);
  return raw.map((d) => {
    if (!isObj(d) || typeof d.id !== 'string' || !Object.hasOwn(DECOR_BY_ID, d.id)) throw new Error(`unknown piece "${isObj(d) ? String(d.id) : ''}"`);
    if (!isInt(d.x, 0, g.w - 1) || !isInt(d.y, 0, g.h - 1)) throw new Error(`${d.id} needs x and y inside the map`);
    const piece: DecorPiece = { id: d.id, x: d.x, y: d.y };
    if (decorSquares(piece).some((s) => s.x >= g.w || s.y < 0)) throw new Error(`${d.id} at ${d.x},${d.y} does not fit in the map`);
    if (d.blocks !== undefined) {
      if (typeof d.blocks !== 'boolean') throw new Error(`${d.id} at ${d.x},${d.y}: blocks must be true or false`);
      piece.blocks = d.blocks;
    }
    if (d.rot !== undefined && d.rot !== 0) {
      if (!isInt(d.rot, 1, 3) || !DECOR_BY_ID[d.id].turns) throw new Error(`${d.id} at ${d.x},${d.y}: bad rot`);
      piece.rot = d.rot as 1 | 2 | 3;
    }
    return piece;
  });
}

/** Phase 46: a patrol or a trigger fight with an enemy that does not live on its map is most likely a mistake. */
function warnStrangers(regionId: string, content: MapContent): void {
  const local = new Set([...(REGION_ENEMIES[regionId as keyof typeof REGION_ENEMIES] ?? []), ...(content.enemies?.pool ?? [])].map((e) => e.name));
  if (local.size === 0) return;
  const check = (where: string, names: string[]): void => {
    for (const name of names) {
      if (!local.has(name)) console.warn(`[maps] ${regionId}.json: ${where}: "${name}" is not in the enemy list of this map`);
    }
  };
  for (const p of content.patrols) check(`patrol "${p.id}"`, p.enemies);
  for (const t of content.triggers) {
    for (const a of t.actions) if (a.type === 'fight') check(`trigger "${t.id}"`, a.enemies);
  }
}

/**
 * Reads the content sections of a map file. `rows` are the tiles the game uses for the map.
 * `usedSecretIds` are secret ids of other maps (ids must be unique in the whole world).
 */
export function readMapContent(
  regionId: string,
  file: Record<string, unknown> | null,
  rows: string[],
  codeChests: ChestDef[],
  usedSecretIds: Set<string>,
  /** Phase 28: inside a house: no fights, no patrols (Phase 30: and no weather). */
  noFights = false,
  /** Phase 35: what the code puts on the map when the file has no such section. */
  code: Partial<Pick<MapContent, 'triggers' | 'npcs' | 'safeZones'>> = {}
): MapContent {
  const g: Grid = { rows, w: rows[0]?.length ?? 0, h: rows.length };
  const content: MapContent = {
    tileEvents: {},
    secrets: codeSecrets(regionId),
    chests: codeChests,
    triggers: code.triggers ?? [],
    decor: [],
    npcs: [...(code.npcs ?? [])],
    patrols: [],
    collectibles: COLLECTIBLE_SETS[regionId]?.spots ?? [],
    nodes: [],
    weather: [],
    safeZones: code.safeZones ?? [],
    fromFile: [],
  };
  const section = <T>(key: string, parse: (raw: unknown) => T, apply: (v: T) => void): void => {
    if (!file || file[key] === undefined) return;
    try {
      apply(parse(file[key]));
      content.fromFile.push(key);
    } catch (err) {
      console.error(`[maps] ${regionId}.json: section "${key}" ignored: ${(err as Error).message}`);
    }
  };
  const opened = openedGrid(g, file?.triggers);
  section('tileEvents', (r) => parseTileEvents(r, g, regionId), (v) => (content.tileEvents = v));
  section('secrets', (r) => parseSecrets(r, g, opened, regionId, usedSecretIds), (v) => (content.secrets = v));
  section('chests', (r) => parseChests(r, g), (v) => (content.chests = v));
  section('enemies', parseEnemies, (v) => (content.enemies = v));
  section('triggers', (r) => parseTriggers(r, g, opened, regionId, noFights), (v) => (content.triggers = v));
  section('decor', (r) => parseDecor(r, g), (v) => (content.decor = v));
  section('npcs', (r) => parseNpcs(r, g), (v) => (content.npcs = v));
  if (!noFights) section('patrols', (r) => parsePatrols(r, g), (v) => (content.patrols = v));
  if (!noFights) section('collectibles', (r) => parseCollectibles(r, g, regionId), (v) => (content.collectibles = v));
  section('nodes', (r) => parseNodes(r, g), (v) => (content.nodes = v));
  if (!noFights) section('weather', parseWeather, (v) => (content.weather = v));
  if (!noFights) section('safeZones', (r) => parseSafeZones(r, g), (v) => (content.safeZones = v));
  if (!noFights) warnStrangers(regionId, content);
  for (const s of content.secrets) usedSecretIds.add(s.id);
  return content;
}

/** Picks an enemy name from a weighted pool. */
export function pickWeighted(pool: Array<{ name: string; weight: number }>): string {
  const total = pool.reduce((sum, e) => sum + e.weight, 0);
  let roll = Math.random() * total;
  for (const e of pool) {
    roll -= e.weight;
    if (roll < 0) return e.name;
  }
  return pool[pool.length - 1].name;
}
