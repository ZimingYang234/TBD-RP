// Phase 30: day and night, weather and critters. Everything comes from the server clock, so the whole room sees the same.
import { DUNGEON_FLOORS } from './constants.js';
import type { RegionMap, RegionTheme } from './types.js';

// ---------- Day and night ----------
/** A full day in real time. */
export const DAY_CYCLE_MS = 20 * 60_000;
/** Dawn starts the cycle. Part of it (0-1) at which each of the others starts. */
export const DAY_STARTS = 0.1;
export const DUSK_STARTS = 0.55;
export const NIGHT_STARTS = 0.65;

export type DayPhase = 'dawn' | 'day' | 'dusk' | 'night';

/** 0-1: where in the day this moment is. */
export function dayPart(now: number): number {
  return (((now % DAY_CYCLE_MS) + DAY_CYCLE_MS) % DAY_CYCLE_MS) / DAY_CYCLE_MS;
}

export function dayPhase(now: number): DayPhase {
  const t = dayPart(now);
  if (t < DAY_STARTS) return 'dawn';
  if (t < DUSK_STARTS) return 'day';
  return t < NIGHT_STARTS ? 'dusk' : 'night';
}

/** When a trigger works. Missing = always. */
export type DayHalf = 'day' | 'night';

/** Dawn and dusk count as day. */
export function isTime(when: DayHalf | undefined, now: number): boolean {
  return !when || (dayPhase(now) === 'night') === (when === 'night');
}

/** Chance that a random event under the night sky is one of the night. */
export const NIGHT_EVENT_CHANCE = 0.4;

/** Colour over the map: r, g, b (0-255), how strong it is (0-1) and how much the lamps shine (0-1). */
export interface SkyLight {
  r: number;
  g: number;
  b: number;
  alpha: number;
  lamps: number;
}

const NIGHT: SkyLight = { r: 10, g: 16, b: 52, alpha: 0.48, lamps: 1 };
const DAWN: SkyLight = { r: 255, g: 150, b: 100, alpha: 0.16, lamps: 0.35 };
const DUSK: SkyLight = { r: 255, g: 104, b: 48, alpha: 0.2, lamps: 0.45 };
/** Under the ground there is no sky: always the same soft dark, with the torches lit. */
const CAVE: SkyLight = { r: 8, g: 10, b: 28, alpha: 0.34, lamps: 0.8 };

/** Phase 47: Solceniza is red already, and the orange of the afternoon made it look on fire: always the same light, a bit cold. */
const VOLCANO: SkyLight = { r: 14, g: 14, b: 38, alpha: 0.3, lamps: 0.8 };

const SKY: Array<[number, SkyLight]> = [
  [0, NIGHT],
  [DAY_STARTS / 2, DAWN],
  [DAY_STARTS, { ...DAWN, alpha: 0, lamps: 0 }],
  [DUSK_STARTS, { ...DUSK, alpha: 0, lamps: 0 }],
  [(DUSK_STARTS + NIGHT_STARTS) / 2, DUSK],
  [NIGHT_STARTS, NIGHT],
  [1, NIGHT],
];

/** Houses, caves, the ship and Solceniza (inside the volcano) have no sky over them. */
export function hasSky(map: Pick<RegionMap, 'id' | 'theme' | 'interior'>): boolean {
  return !DUNGEON_FLOORS[map.id] && !map.interior && map.theme !== 'cavern' && map.theme !== 'spaceship';
}

/** Null: this map has its own light (the inside of a house). */
export function skyLight(map: Pick<RegionMap, 'id' | 'theme' | 'interior'>, now: number): SkyLight | null {
  if (DUNGEON_FLOORS[map.id]) return VOLCANO;
  if (!hasSky(map)) return map.theme === 'cavern' ? CAVE : null;
  const t = dayPart(now);
  const i = Math.max(1, SKY.findIndex(([at]) => at >= t));
  const [from, a] = SKY[i - 1];
  const [to, b] = SKY[i];
  const f = to > from ? (t - from) / (to - from) : 0;
  const mix = (k: keyof SkyLight): number => a[k] + (b[k] - a[k]) * f;
  return { r: mix('r'), g: mix('g'), b: mix('b'), alpha: mix('alpha'), lamps: mix('lamps') };
}

// ---------- Weather ----------
export const WEATHERS = {
  none: 'Despejado',
  rain: 'Lluvia',
  fog: 'Niebla',
  leaves: 'Hojas que caen',
  snow: 'Nieve',
  sparks: 'Chispas',
} as const;
export type WeatherId = keyof typeof WEATHERS;

/** Most kinds of weather one map changes between. */
export const MAX_WEATHERS = 2;
/** The weather is picked again this often. */
export const WEATHER_CHANGE_MS = 4 * 60_000;

/** Weather of a map now: picked at random, but the same for everyone. */
export function weatherAt(map: Pick<RegionMap, 'id' | 'weather' | 'interior'>, now: number): WeatherId {
  const options = map.weather ?? [];
  if (map.interior || options.length === 0) return 'none';
  let h = Math.floor(now / WEATHER_CHANGE_MS) | 0;
  for (const c of map.id) h = Math.imul(h ^ c.charCodeAt(0), 0x5bd1e995);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h ^= h >>> 13;
  return options[(h >>> 0) % options.length];
}

// ---------- Critters ----------
export type CritterKind = 'bird' | 'butterfly' | 'rabbit' | 'firefly' | 'fire_bat' | 'ember_fly' | 'lava_lizard' | 'ash_crow';

/** Critters with a picture (art type "critters"; it looks to the left) and the emoji until it exists. Fireflies are a light. */
export const CRITTER_ART: Record<Exclude<CritterKind, 'firefly'>, { name: string; emoji: string }> = {
  bird: { name: 'Pájaro', emoji: '🐦' },
  butterfly: { name: 'Mariposa', emoji: '🦋' },
  rabbit: { name: 'Conejo', emoji: '🐇' },
  fire_bat: { name: 'Murciélago de fuego', emoji: '🦇' },
  ember_fly: { name: 'Mosca de brasa', emoji: '✨' },
  lava_lizard: { name: 'Lagarto de lava', emoji: '🦎' },
  ash_crow: { name: 'Cuervo de ceniza', emoji: '🐦‍⬛' },
};

/** Most critters on a map at once, and how near (in squares) a player scares them. */
export const MAX_CRITTERS = 8;
export const CRITTER_FEAR = 2;

const CRITTERS: Partial<Record<RegionTheme, Record<DayHalf, CritterKind[]>>> = {
  verdant: { day: ['bird', 'butterfly', 'rabbit'], night: ['firefly', 'firefly', 'firefly', 'rabbit'] },
  swamp: { day: ['butterfly', 'bird'], night: ['firefly'] },
  ruins: { day: ['bird', 'butterfly'], night: ['firefly'] },
  desert: { day: ['bird', 'rabbit'], night: ['rabbit'] },
  frost: { day: ['bird', 'rabbit'], night: ['rabbit'] },
  ocean: { day: ['bird'], night: ['firefly'] },
  astral: { day: ['butterfly'], night: ['firefly'] },
  cavern: { day: ['firefly'], night: ['firefly'] },
};

/** Phase 42: the floors of Solceniza have their own, by day and by night: it is always dark down there. */
const VOLCANO_CRITTERS: CritterKind[] = ['fire_bat', 'ember_fly', 'ember_fly', 'lava_lizard', 'ash_crow'];

/** Critters that can show up on a map now (repeated = more often). */
export function crittersAt(map: Pick<RegionMap, 'id' | 'theme'>, now: number): CritterKind[] {
  if (DUNGEON_FLOORS[map.id]) return VOLCANO_CRITTERS;
  return CRITTERS[map.theme]?.[isTime('night', now) ? 'night' : 'day'] ?? [];
}
