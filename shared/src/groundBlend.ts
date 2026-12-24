// Phase 30: the ground made of pictures, with soft, uneven edges where two types meet.
// The game and the map editor draw it with this file (the editor loads it with decor.js and palettes.js), so both look the same.
import { GROUND_ART, isOpenGround, isRock, isSolid, type GroundArtId } from './decor.js';
import { THEME_PALETTES, type ThemePalette } from './palettes.js';
import type { RegionTheme, TileType } from './types.js';

type Tiles = readonly (readonly TileType[])[];
type Pixels = Uint8ClampedArray;

export function hash2D(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

export function mixColor(a: number, b: number, t: number): number {
  const part = (shift: number): number => {
    const from = (a >> shift) & 255;
    return Math.round(from + (((b >> shift) & 255) - from) * t) << shift;
  };
  return part(16) | part(8) | part(0);
}

const FLOOR_COLORS: Partial<Record<TileType, number>> = {
  dirt: 0x7a5b3c,
  sand: 0xd3b97c,
  stone_floor: 0x7d838e,
  wood_floor: 0x8d6440,
  bridge: 0x94693f,
  stairs: 0x8b909b,
  cool_rock: 0x6f8fb0,
  basalt: 0x3a3840,
  cracked_glow: 0x6a3426,
  ash: 0x8b8682,
  volcanic_wall: 0x3d2723,
  lava: 0xff7a1a,
};
/** The dark line where volcanic rock begins. */
const VOLCANIC_EDGE = 0x1c0f0d;
/** Phase 45: volcanic rock seen from the front, in squares: the face over the floor and the shadow it throws. */
const ROCK_FACE = 0.42;
const ROCK_SHADOW = 0.34;
const ROCK_LIP = 0xa8705a;
/** Phase 45: the hot rim of the lava and how far its light reaches, in squares. */
const LAVA_RIM = 0.09;
const LAVA_LIGHT = 0.85;
const LAVA_RIM_COLOR = 0xffd070;
const LAVA_LIGHT_COLOR = 0xff7a1e;

/** Main colour of a plain ground (the minimap uses it too); undefined for anything else. */
export function groundBase(tile: TileType, palette: ThemePalette): number | undefined {
  switch (tile) {
    case 'grass':
      return mixColor(palette.grassA, palette.grassB, 0.5);
    case 'grass_light':
      return mixColor(palette.grassB, palette.grassAccent, 0.38);
    case 'grass_dark':
      return mixColor(palette.grassA, 0x0c1420, 0.32);
    case 'grass_dry':
      return mixColor(palette.grassB, 0xc2a045, 0.55);
    default:
      return FLOOR_COLORS[tile];
  }
}

/** The ground under a marker (event, shop...): the new ground type most of its neighbours have, else grass. */
export function groundUnder(map: { tiles: Tiles }, x: number, y: number): TileType {
  const tile = map.tiles[y][x];
  if (isOpenGround(tile) || isSolid(tile) || tile === 'lava') return tile;
  const around = [map.tiles[y][x - 1], map.tiles[y][x + 1], map.tiles[y - 1]?.[x], map.tiles[y + 1]?.[x]];
  const best = around.find((t, i) => t !== 'grass' && t !== 'path' && isOpenGround(t) && around.indexOf(t) !== i);
  return best ?? 'grass';
}

/** Which way people cross a bridge: along the row unless both ends of the row are water. */
export function crossesSideways(map: { tiles: Tiles }, x: number, y: number): boolean {
  const end = (dir: number): TileType | undefined => {
    let i = x;
    while (map.tiles[y][i] === 'bridge') i += dir;
    return map.tiles[y][i];
  };
  return end(-1) !== 'water' && end(1) !== 'water';
}

/** The same colour in every world. The other types take the colours of the world. */
const OWN_COLOR: ReadonlySet<string> = new Set(['dirt', 'sand', 'stone_floor', 'wood_floor', 'bridge', 'stairs', 'cool_rock', 'basalt', 'cracked_glow', 'ash', 'volcanic_wall', 'lava']);

function themeColor(type: TileType, palette: ThemePalette): number {
  if (type === 'path') return mixColor(palette.pathStoneA, palette.pathStoneB, 0.5);
  if (type === 'wall') return palette.wallTop;
  if (type === 'water') return palette.waterBase;
  return groundBase(type, palette) ?? palette.grassA;
}

/** Gives the picture the colour of the world and keeps its light and dark parts (the drawings are made for the green world). */
function recolor(px: Pixels, color: number): void {
  const light = (o: number): number => px[o] * 0.3 + px[o + 1] * 0.59 + px[o + 2] * 0.11;
  let sum = 0;
  for (let o = 0; o < px.length; o += 4) sum += light(o);
  const mean = Math.max(1, sum / (px.length / 4));
  for (let o = 0; o < px.length; o += 4) {
    const k = light(o) / mean;
    px[o] = (color >> 16) * k;
    px[o + 1] = ((color >> 8) & 255) * k;
    px[o + 2] = (color & 255) * k;
  }
}

/** The picture turned (way 0-3) and flipped (way 4-7), without see-through pixels. */
function turned(src: Pixels, size: number, way: number, under: number): Pixels {
  const out = new Uint8ClampedArray(src.length);
  const last = size - 1;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let sx = x;
      let sy = y;
      for (let t = 0; t < way % 4; t++) [sx, sy] = [sy, last - sx];
      if (way >= 4) sx = last - sx;
      const from = (sy * size + sx) * 4;
      const to = (y * size + x) * 4;
      const a = src[from + 3] / 255;
      out[to] = src[from] * a + (under >> 16) * (1 - a);
      out[to + 1] = src[from + 1] * a + ((under >> 8) & 255) * (1 - a);
      out[to + 2] = src[from + 2] * a + (under & 255) * (1 - a);
      out[to + 3] = 255;
    }
  }
  return out;
}

/** Phase 45: near its border a picture fades into its own middle, so no line shows between two equal squares. */
function hideBorder(px: Pixels, size: number): void {
  const src = px.slice();
  const half = size >> 1;
  const strip = size * 0.2;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const edge = Math.min(x, y, size - 1 - x, size - 1 - y);
      if (edge >= strip) continue;
      const k = 1 - edge / strip;
      const o = (y * size + x) * 4;
      const from = (((y + half) % size) * size + ((x + half) % size)) * 4;
      for (let c = 0; c < 3; c++) px[o + c] = src[o + c] * (1 - k) + src[from + c] * k;
    }
  }
}

/** Types whose edges are uneven and mix with each other. The built ones (walls, wood, bridges, stairs) keep straight edges. */
const SOFT: ReadonlySet<TileType | undefined> = new Set<TileType | undefined>([
  'grass', 'grass_light', 'grass_dark', 'grass_dry', 'path', 'dirt', 'sand', 'stone_floor', 'water', 'cool_rock',
  'basalt', 'cracked_glow', 'ash', 'volcanic_wall', 'lava',
]);
/** Phase 45: volcanic floors melt into each other over a wide strip, like the grasses. */
const BURNT_FLOOR: ReadonlySet<TileType> = new Set<TileType>(['basalt', 'cracked_glow', 'ash', 'stone_floor']);

/** The walls of a cave are rock, not built: their edges are uneven too. */
export const isCave = (theme: RegionTheme): boolean => theme === 'cavern';
const SOFT_IN_CAVES: ReadonlySet<TileType | undefined> = new Set([...SOFT, 'wall']);

/** How far an edge moves from the straight line, in squares: wide curves, small bites on them, and single pixels. */
const CURVE = 0.24;
const BITE = 0.09;
const GRAIN = 0.05;
/** The small bites repeat every PERIOD squares (nobody notices, and they are worked out only once). */
const PERIOD = 8;
const BITES_PER_SQUARE = 5;
/** Reach of each square's weight past its border. Near 0.5 the corners come out round. */
const ROUND = 0.45;
/** Mixed squares a painter remembers (about 9 KB each in the game). */
const KEEP = 2500;

const ease = (t: number): number => t * t * (3 - 2 * t);

const bites = new Map<number, Float32Array>();

/** Bites and grain for each pixel of PERIOD x PERIOD squares: (x, y) pairs. */
function bitesFor(size: number): Float32Array {
  const known = bites.get(size);
  if (known) return known;
  const side = PERIOD * size;
  const n = PERIOD * BITES_PER_SQUARE;
  const out = new Float32Array(side * side * 2);
  for (let axis = 0; axis < 2; axis++) {
    const spots = Float32Array.from({ length: n * n }, (_, i) => hash2D((i % n) + 29 + axis * 40, Math.floor(i / n) + 58) * 2 - 1);
    for (let y = 0; y < side; y++) {
      const v = ((y + 0.5) / size) * BITES_PER_SQUARE;
      const y0 = Math.floor(v);
      const y1 = (y0 + 1) % n;
      const fy = ease(v - y0);
      for (let x = 0; x < side; x++) {
        const u = ((x + 0.5) / size) * BITES_PER_SQUARE;
        const x0 = Math.floor(u);
        const x1 = (x0 + 1) % n;
        const fx = ease(u - x0);
        const top = spots[y0 * n + x0] * (1 - fx) + spots[y0 * n + x1] * fx;
        const bottom = spots[y1 * n + x0] * (1 - fx) + spots[y1 * n + x1] * fx;
        out[(y * side + x) * 2 + axis] =
          (top * (1 - fy) + bottom * fy) * BITE + (hash2D(x + axis * 53, y + 7) * 2 - 1) * GRAIN;
      }
    }
  }
  bites.set(size, out);
  return out;
}

/** 1 on the edge itself (weight 0.5), 0 a little away from it. */
const rim = (weight: number): number => Math.max(0, 1 - Math.abs(weight - 0.5) * 7);

export interface GroundPainter {
  /** Ground type drawn at a square, or undefined when it has no picture (or is a portal, or is outside the map). */
  typeAt(map: { tiles: Tiles }, x: number, y: number): TileType | undefined;
  /** The square's pixels (RGBA, only good until the next call), or null when it has no picture. */
  square(map: { tiles: Tiles }, x: number, y: number): Pixels | null;
}

/** Draws squares of `size` pixels. `picture` gives the RGBA pixels of a type's picture at that size. */
export function groundPainter(size: number, theme: RegionTheme, picture: (type: GroundArtId) => Pixels | null): GroundPainter {
  const palette = THEME_PALETTES[theme] ?? THEME_PALETTES.verdant;
  const soft = isCave(theme) ? SOFT_IN_CAVES : SOFT;
  const stamps = new Map<TileType, Pixels[] | null>();
  const stampsOf = (type: TileType): Pixels[] | null => {
    let list = stamps.get(type);
    if (list !== undefined) return list;
    const src = type in GROUND_ART ? picture(type as GroundArtId) : null;
    list = null;
    if (src) {
      const color = themeColor(type, palette);
      list = Array.from({ length: GROUND_ART[type as GroundArtId].turns ? 8 : 1 }, (_, way) => {
        const px = turned(src, size, way, color);
        if (BURNT_FLOOR.has(type) && type !== 'stone_floor') hideBorder(px, size);
        if (theme !== 'verdant' && !OWN_COLOR.has(type)) recolor(px, color);
        return px;
      });
    }
    stamps.set(type, list);
    return list;
  };

  const typeAt: GroundPainter['typeAt'] = (map, x, y) => {
    const tile = map.tiles[y]?.[x];
    if (tile === undefined || tile === 'portal') return undefined;
    const type = groundUnder(map, x, y);
    return stampsOf(type) ? type : undefined;
  };

  const out = new Uint8ClampedArray(size * size * 4);
  /** Mixed squares already worked out: a door that opens redraws the whole map, and mixing is the slow part. */
  const mixed = new Map<string, Pixels>();
  const tint = (o: number, color: number, k: number): void => {
    out[o] += ((color >> 16) - out[o]) * k;
    out[o + 1] += (((color >> 8) & 255) - out[o + 1]) * k;
    out[o + 2] += ((color & 255) - out[o + 2]) * k;
  };
  const fill = (x: number, y: number, w: number, h: number, color: number, k = 1): void => {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) tint((j * size + i) * 4, color, k);
  };

  /** Mixes the square with the soft types around it. `near`: the 3x3 types, row by row. */
  const blend = (near: (TileType | undefined)[], x: number, y: number, pick: number): void => {
    const own = near[4]!;
    // Next to something built (or the end of the map) the square's own ground goes on
    const types = near.map((t) => (soft.has(t) ? t! : own));
    const px = types.map((t) => {
      const list = stampsOf(t)!;
      return list[Math.floor(pick * list.length)];
    });
    // Squares of the same type count as one: `kind` says which of `kinds` each of the nine is
    const kinds = [...new Set(types)];
    const kind = types.map((t) => kinds.indexOf(t));
    const kindPx = kinds.map((t) => px[types.indexOf(t)]);
    const isGrass = kinds.map((t) => t.startsWith('grass'));
    const water = kinds.indexOf('water');
    const rock = kinds.indexOf('wall');
    const isVolcanic = kinds.map((t) => t === 'volcanic_wall');
    const isBurnt = kinds.map((t) => BURNT_FLOOR.has(t));
    const trails = kinds.map((t) => t === 'path' || t === 'dirt');
    const weight = new Float64Array(kinds.length);

    const bite = bitesFor(size);
    const side = PERIOD * size;
    const ox = (x % PERIOD) * size;
    const oy = (y % PERIOD) * size;
    // The wide curves, from their values at the corners of the square
    const corner = (dx: number, dy: number, seed: number): number => (hash2D(x + dx + seed, y + dy + seed * 2) * 2 - 1) * CURVE;
    const curve = [17, 57].map((seed) => [corner(0, 0, seed), corner(1, 0, seed), corner(0, 1, seed), corner(1, 1, seed)]);

    for (let j = 0; j < size; j++) {
      const fy = ease((j + 0.5) / size);
      const [left, right] = [0, 1].map((n) => curve.map((c) => c[n] * (1 - fy) + c[n + 2] * fy));
      for (let i = 0; i < size; i++) {
        const fx = ease((i + 0.5) / size);
        const at = ((oy + j) * side + ox + i) * 2;
        const u = 1 + (i + 0.5) / size + left[0] * (1 - fx) + right[0] * fx + bite[at];
        const v = 1 + (j + 0.5) / size + left[1] * (1 - fx) + right[1] * fx + bite[at + 1];
        // The (up to four) squares around this point, and how much the second column and row weigh
        const cx = Math.floor(u - ROUND);
        const cy = Math.floor(v - ROUND);
        const kx = Math.max(0, (u + ROUND - cx - 1) / (2 * ROUND));
        const ky = Math.max(0, (v + ROUND - cy - 1) / (2 * ROUND));
        const c = cy * 3 + cx;
        const r = kx > 0 ? 1 : 0;
        const d = ky > 0 ? 3 : 0;
        const o = (j * size + i) * 4;
        const first = kind[c];
        if (first === kind[c + r] && first === kind[c + d] && first === kind[c + d + r]) {
          const from = kindPx[first];
          out[o] = from[o];
          out[o + 1] = from[o + 1];
          out[o + 2] = from[o + 2];
          continue;
        }
        for (let k = 0; k < weight.length; k++) weight[k] = 0;
        weight[first] += (1 - kx) * (1 - ky);
        weight[kind[c + r]] += kx * (1 - ky);
        weight[kind[c + d]] += (1 - kx) * ky;
        weight[kind[c + d + r]] += kx * ky;
        const wet = water < 0 ? 0 : weight[water];
        const stone = rock < 0 ? 0 : weight[rock];
        let grass = 0;
        let trail = 0;
        let burnt = 0;
        let floor = 0;
        for (let k = 0; k < weight.length; k++) {
          if (isBurnt[k]) floor += weight[k];
          if (isGrass[k]) grass += weight[k];
          if (trails[k]) trail += weight[k];
          if (isVolcanic[k]) burnt += weight[k];
        }
        // Far enough from the edge the other types would not show
        let main = 0;
        for (let k = 1; k < weight.length; k++) if (weight[k] > weight[main]) main = k;
        if (weight[main] > (grass > 0.7 || floor > 0.7 ? 0.86 : 0.66)) {
          const from = kindPx[main];
          out[o] = from[o];
          out[o + 1] = from[o + 1];
          out[o + 2] = from[o + 2];
          continue;
        }
        // One type gives way to the other quickly (weight^9), but two grasses mix over a wider strip (weight^3)
        const wide = Math.max(grass, floor) ** 4;
        let sum3 = 0;
        let sum9 = 0;
        for (let k = 0; k < weight.length; k++) {
          const w3 = weight[k] * weight[k] * weight[k];
          weight[k] = w3;
          sum3 += w3;
          sum9 += w3 * w3 * w3;
        }
        let red = 0;
        let green = 0;
        let blue = 0;
        for (let k = 0; k < weight.length; k++) {
          const w3 = weight[k];
          const w = (w3 / sum3) * wide + ((w3 * w3 * w3) / sum9) * (1 - wide);
          red += kindPx[k][o] * w;
          green += kindPx[k][o + 1] * w;
          blue += kindPx[k][o + 2] * w;
        }
        out[o] = red;
        out[o + 1] = green;
        out[o + 2] = blue;
        // A darker line along rock, shores and paths
        if (stone > 0) tint(o, palette.wallFace, Math.min(1, rim(stone) * 1.6));
        else if (burnt > 0) tint(o, VOLCANIC_EDGE, rim(burnt) * 0.85);
        else if (wet > 0) tint(o, palette.waterDeep, rim(wet) * 0.65);
        else if (trail > 0) tint(o, palette.pathBase, rim(trail) * 0.45);
      }
    }
  };

  /** Ground of a square with the lava taken off: a floor next to it. The lava is poured over it afterwards. */
  const underLava = (map: { tiles: Tiles }, x: number, y: number): TileType | undefined => {
    const type = typeAt(map, x, y);
    if (type !== 'lava') return type;
    for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0], [-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const other = typeAt(map, x + dx, y + dy);
      if (other !== type && other !== 'volcanic_wall' && soft.has(other)) return other;
    }
    return stampsOf('basalt') ? 'basalt' : type;
  };

  /** Which pixels of a square belong to a type, with the same uneven edge as the blend (`smooth`: only its wide curves). */
  const masks = new Map<string, Uint8Array>();
  const maskOf = (at: (x: number, y: number) => TileType | undefined, type: TileType, x: number, y: number, smooth: boolean): Uint8Array | null => {
    const own = at(x, y);
    if (!soft.has(own)) return null;
    const near: boolean[] = [];
    for (let j = -1; j <= 1; j++) {
      for (let i = -1; i <= 1; i++) {
        const t = at(x + i, y + j);
        near.push((soft.has(t) ? t : own) === type);
      }
    }
    if (!near.includes(true)) return null;
    const key = `${type}${x},${y},${near.map(Number).join('')}`;
    let mask = masks.get(key);
    if (mask) return mask;
    mask = new Uint8Array(size * size);
    if (!near.includes(false)) mask.fill(1);
    else {
      const bite = bitesFor(size);
      const side = PERIOD * size;
      const corner = (dx: number, dy: number, seed: number): number => (hash2D(x + dx + seed, y + dy + seed * 2) * 2 - 1) * CURVE;
      const [cu, cv] = [17, 57].map((seed) => [corner(0, 0, seed), corner(1, 0, seed), corner(0, 1, seed), corner(1, 1, seed)]);
      for (let j = 0; j < size; j++) {
        const fy = ease((j + 0.5) / size);
        for (let i = 0; i < size; i++) {
          const fx = ease((i + 0.5) / size);
          const b = (((y % PERIOD) * size + j) * side + (x % PERIOD) * size + i) * 2;
          const curve = (c: number[]): number => (c[0] * (1 - fx) + c[1] * fx) * (1 - fy) + (c[2] * (1 - fx) + c[3] * fx) * fy;
          const u = 1 + (i + 0.5) / size + curve(cu) + (smooth ? 0 : bite[b]);
          const v = 1 + (j + 0.5) / size + curve(cv) + (smooth ? 0 : bite[b + 1]);
          const cx = Math.floor(u - ROUND);
          const cy = Math.floor(v - ROUND);
          const kx = Math.max(0, (u + ROUND - cx - 1) / (2 * ROUND));
          const ky = Math.max(0, (v + ROUND - cy - 1) / (2 * ROUND));
          const c = cy * 3 + cx;
          const r = kx > 0 ? 1 : 0;
          const d = ky > 0 ? 3 : 0;
          const w =
            Number(near[c]) * (1 - kx) * (1 - ky) + Number(near[c + r]) * kx * (1 - ky) + Number(near[c + d]) * (1 - kx) * ky + Number(near[c + d + r]) * kx * ky;
          mask[j * size + i] = w > 0.5 ? 1 : 0;
        }
      }
    }
    if (masks.size >= KEEP) masks.clear();
    masks.set(key, mask);
    return mask;
  };

  /** Phase 45: volcanic rock has height: a dark front over the floor, a light lip on top of it and a shadow below. */
  const raiseRock = (map: { tiles: Tiles }, x: number, y: number): void => {
    const at = (i: number, j: number): TileType | undefined => underLava(map, i, j);
    const [above, here, below] = [-1, 0, 1].map((dy) => maskOf(at, 'volcanic_wall', x, y + dy, false));
    if (!above && !here) return;
    // Past the edge of the map, a door or a bridge the rock does not end
    const goesOn = below || soft.has(at(x, y + 1)) ? 0 : 1;
    const face = Math.round(size * ROCK_FACE);
    const shade = Math.round(size * ROCK_SHADOW);
    const lip = Math.max(1, Math.round(size / 24));
    for (let i = 0; i < size; i++) {
      // Down the column: how far the last rock above is; up the column: how far the floor below is
      let sinceRock = shade;
      if (above) for (let n = 0; n < shade; n++) if (above[(size - 1 - n) * size + i]) { sinceRock = n; break; }
      for (let j = 0; j < size; j++) {
        if (here?.[j * size + i]) sinceRock = -1;
        else if (sinceRock < shade) tint((j * size + i) * 4, 0x000000, 0.55 * (1 - sinceRock / shade));
        sinceRock++;
      }
      if (!here) continue;
      let toFloor = face + lip;
      for (let n = 0; n < face + lip; n++) if (!(below ? below[n * size + i] : goesOn)) { toFloor = n; break; }
      for (let j = size - 1; j >= 0; j--) {
        if (!here[j * size + i]) {
          toFloor = 0;
          continue;
        }
        if (toFloor < face) tint((j * size + i) * 4, 0x0c0605, 0.72 - (0.3 * toFloor) / face);
        else if (toFloor < face + lip) tint((j * size + i) * 4, ROCK_LIP, 0.75);
        toFloor++;
      }
    }
  };

  /** Phase 45: pours the lava over the ground: a smooth shore with a hot rim, and its light on the squares around. */
  const lights = new Map<string, Float32Array>();
  const pourLava = (map: { tiles: Tiles }, x: number, y: number): void => {
    const lava = stampsOf('lava');
    if (!lava) return;
    const at = (i: number, j: number): TileType | undefined => typeAt(map, i, j);
    let key = `${x},${y}`;
    let any = false;
    for (let j = -2; j <= 2; j++) {
      for (let i = -2; i <= 2; i++) {
        const t = at(x + i, y + j);
        key += t === 'lava' ? 'l' : soft.has(t) ? 's' : 'b';
        if (t === 'lava' && Math.abs(i) < 2 && Math.abs(j) < 2) any = true;
      }
    }
    if (!any) return;
    // Pixels from the shore: more than 0 on the ground, less inside the lava
    let far = lights.get(key);
    if (!far) {
      const side = size * 3;
      const inside = new Uint8Array(side * side);
      for (let b = 0; b < 3; b++) {
        for (let a = 0; a < 3; a++) {
          const mask = maskOf(at, 'lava', x + a - 1, y + b - 1, true);
          if (mask) for (let j = 0; j < size; j++) inside.set(mask.subarray(j * size, (j + 1) * size), (b * size + j) * side + a * size);
        }
      }
      const spread = (from: number): Float32Array => {
        const d = Float32Array.from(inside, (v) => (v === from ? 0 : 1e6));
        const step = (o: number, p: number, cost: number): void => {
          if (d[p] + cost < d[o]) d[o] = d[p] + cost;
        };
        for (let j = 1; j < side; j++) for (let i = 1; i < side - 1; i++) {
          const o = j * side + i;
          step(o, o - 1, 1);
          step(o, o - side, 1);
          step(o, o - side - 1, 1.41);
          step(o, o - side + 1, 1.41);
        }
        for (let j = side - 2; j >= 0; j--) for (let i = side - 2; i > 0; i--) {
          const o = j * side + i;
          step(o, o + 1, 1);
          step(o, o + side, 1);
          step(o, o + side + 1, 1.41);
          step(o, o + side - 1, 1.41);
        }
        return d;
      };
      const [toLava, toLand] = [spread(1), spread(0)];
      far = new Float32Array(size * size);
      for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
        const o = (size + j) * side + size + i;
        far[j * size + i] = inside[o] ? -toLand[o] : toLava[o];
      }
      if (lights.size >= KEEP) lights.clear();
      lights.set(key, far);
    }
    const rimPx = size * LAVA_RIM;
    const reach = size * LAVA_LIGHT;
    for (let p = 0; p < far.length; p++) {
      const d = far[p];
      const o = p * 4;
      if (d <= 0) {
        out[o] = lava[0][o];
        out[o + 1] = lava[0][o + 1];
        out[o + 2] = lava[0][o + 2];
        if (-d <= rimPx) tint(o, LAVA_RIM_COLOR, 0.85 * (1 + d / (rimPx * 1.4)));
      } else if (d < reach) {
        const near = 1 - d / reach;
        tint(o, LAVA_LIGHT_COLOR, near * near * 0.62);
      }
    }
  };

  const square: GroundPainter['square'] = (map, x, y) => {
    const type = underLava(map, x, y);
    if (!type) return null;
    const pick = hash2D(x * 3 + 11, y * 5 + 7);
    const list = stampsOf(type)!;
    out.set(list[Math.floor(pick * list.length)]);
    const uneven = soft.has(type);
    if (uneven) {
      const near: (TileType | undefined)[] = [];
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) near.push(underLava(map, x + i, y + j));
      if (near.some((t) => t !== type && soft.has(t))) {
        const key = `${x},${y},${near.join()}`;
        const known = mixed.get(key);
        if (known) out.set(known);
        else {
          blend(near, x, y, pick);
          if (mixed.size >= KEEP) mixed.clear();
          mixed.set(key, out.slice());
        }
      }
    }

    if (stampsOf('volcanic_wall')) raiseRock(map, x, y);
    pourLava(map, x, y);

    // Straight line against what is built
    const line = type === 'water' ? palette.waterDeep : type === 'path' ? palette.pathBase : type === 'wall' ? palette.wallFace : type === 'volcanic_wall' ? VOLCANIC_EDGE : null;
    const w = line === null ? 1 : Math.max(1, Math.round(size / 16));
    const edge = (nx: number, ny: number): boolean => {
      const tile = map.tiles[ny]?.[nx];
      if (tile === undefined) return false;
      const other = underLava(map, nx, ny);
      return other !== type && !(uneven && soft.has(other));
    };
    const paint = (px: number, py: number, pw: number, ph: number): void => fill(px, py, pw, ph, line ?? 0, line === null ? 0.08 : 1);
    if (edge(x, y - 1)) paint(0, 0, size, w);
    if (edge(x, y + 1)) paint(0, size - w, size, w);
    if (edge(x - 1, y)) paint(0, 0, w, size);
    if (edge(x + 1, y)) paint(size - w, 0, w, size);

    if (type === 'bridge') {
      // Rails along the open sides
      const thick = Math.max(2, Math.round((size * 9) / 64));
      const shine = Math.max(1, Math.round((size * 3) / 64));
      const sideways = crossesSideways(map, x, y);
      const rail = (far: boolean): void => {
        const at = far ? size - thick : 0;
        if (sideways) {
          fill(0, at, size, thick, 0x4a2f1b);
          fill(0, at, size, shine, 0xb98d57);
        } else {
          fill(at, 0, thick, size, 0x4a2f1b);
          fill(at, 0, shine, size, 0xb98d57);
        }
      };
      const open = (d: number): boolean => (sideways ? map.tiles[y + d]?.[x] : map.tiles[y][x + d]) !== 'bridge';
      if (open(-1)) rail(false);
      if (open(1)) rail(true);
      // Phase 45: burnt planks where the lava touches them
      const burn = Math.max(2, Math.round(size / 12));
      const hot = (dx: number, dy: number): boolean => map.tiles[y + dy]?.[x + dx] === 'lava';
      if (hot(0, -1)) fill(0, 0, size, burn, VOLCANIC_EDGE, 0.9);
      if (hot(0, 1)) fill(0, size - burn, size, burn, VOLCANIC_EDGE, 0.9);
      if (hot(-1, 0)) fill(0, 0, burn, size, VOLCANIC_EDGE, 0.9);
      if (hot(1, 0)) fill(size - burn, 0, burn, size, VOLCANIC_EDGE, 0.9);
    }
    return out;
  };

  return { typeAt, square };
}
