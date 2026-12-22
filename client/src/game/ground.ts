// Phase 27: how each ground type is drawn (code only, a little different on every square).
import type Phaser from 'phaser';
import { ART_TILE_SIZE, isOpenGround, type RegionMap, type TileType } from '@tbd/shared';
import type { GraphicsQuality } from '../ui/quality';
import type { ThemePalette } from './palettes';

const B = ART_TILE_SIZE;

export function hash2D(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

/** Soft patches several squares wide (0..1). */
function patches(x: number, y: number, size: number): number {
  const gx = x / size;
  const gy = y / size;
  const x0 = Math.floor(gx);
  const y0 = Math.floor(gy);
  const ease = (t: number): number => t * t * (3 - 2 * t);
  const fx = ease(gx - x0);
  const fy = ease(gy - y0);
  const top = hash2D(x0, y0) * (1 - fx) + hash2D(x0 + 1, y0) * fx;
  const bottom = hash2D(x0, y0 + 1) * (1 - fx) + hash2D(x0 + 1, y0 + 1) * fx;
  return top * (1 - fy) + bottom * fy;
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
};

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
export function groundUnder(map: RegionMap, x: number, y: number): TileType {
  const tile = map.tiles[y][x];
  if (isOpenGround(tile)) return tile;
  const around = [map.tiles[y][x - 1], map.tiles[y][x + 1], map.tiles[y - 1]?.[x], map.tiles[y + 1]?.[x]];
  const best = around.find((t, i) => t !== 'grass' && t !== 'path' && isOpenGround(t) && around.indexOf(t) !== i);
  return best ?? 'grass';
}

/** Base colour of one square: soft patches plus a little grain, so big areas do not look flat. */
function shade(base: number, x: number, y: number, strength: number): number {
  const v = (patches(x, y, 7) - 0.5) * 1.6 + (hash2D(x, y) - 0.5) * 0.35;
  return v > 0 ? mixColor(base, 0xffffff, v * strength) : mixColor(base, 0x000000, -v * strength);
}

/** Which way people cross a bridge: along the row unless both ends of the row are water. */
function crossesSideways(map: RegionMap, x: number, y: number): boolean {
  const end = (dir: number): TileType | undefined => {
    let i = x;
    while (map.tiles[y][i] === 'bridge') i += dir;
    return map.tiles[y][i];
  };
  return end(-1) !== 'water' && end(1) !== 'water';
}

/** Rails along the open sides of a bridge. */
function drawBridgeRails(g: Phaser.GameObjects.Graphics, map: RegionMap, x: number, y: number): void {
  const px = x * B;
  const py = y * B;
  const rail = (rx: number, ry: number, w: number, h: number): void => {
    g.fillStyle(0x4a2f1b, 1);
    g.fillRect(rx, ry, w, h);
    g.fillStyle(0xb98d57, 1);
    g.fillRect(rx, ry, w > h ? w : 3, w > h ? 3 : h);
  };
  if (crossesSideways(map, x, y)) {
    if (map.tiles[y - 1]?.[x] !== 'bridge') rail(px, py, B, 9);
    if (map.tiles[y + 1]?.[x] !== 'bridge') rail(px, py + B - 9, B, 9);
  } else {
    if (map.tiles[y][x - 1] !== 'bridge') rail(px, py, 9, B);
    if (map.tiles[y][x + 1] !== 'bridge') rail(px + B - 9, py, 9, B);
  }
}

/** Phase 27B: over a ground picture, the border with other ground types (same colours as the code drawings). */
export function drawPictureEdges(
  g: Phaser.GameObjects.Graphics,
  map: RegionMap,
  type: TileType,
  x: number,
  y: number,
  palette: ThemePalette,
  q: GraphicsQuality
): void {
  const px = x * B;
  const py = y * B;
  const typeAt = (nx: number, ny: number): TileType | undefined => {
    const tile = map.tiles[ny]?.[nx];
    return tile === undefined || tile === 'wall' || tile === 'water' || tile === 'portal' ? tile : groundUnder(map, nx, ny);
  };
  const differs = (nx: number, ny: number): boolean => {
    const other = typeAt(nx, ny);
    return other !== undefined && other !== type;
  };
  const line = type === 'water' ? palette.waterDeep : type === 'path' ? palette.pathBase : type === 'wall' ? palette.wallFace : null;
  if (line !== null || q === 'high') {
    const size = line !== null ? 4 : 1;
    g.fillStyle(line ?? 0x000000, line !== null ? 1 : 0.08);
    if (differs(x, y - 1)) g.fillRect(px, py, B, size);
    if (differs(x, y + 1)) g.fillRect(px, py + B - size, B, size);
    if (differs(x - 1, y)) g.fillRect(px, py, size, B);
    if (differs(x + 1, y)) g.fillRect(px + B - size, py, size, B);
  }
  if (type === 'bridge') drawBridgeRails(g, map, x, y);
}

/** Fills one square with plain ground. `g` is in art units (B per square). */
export function drawGround(
  g: Phaser.GameObjects.Graphics,
  map: RegionMap,
  tile: TileType,
  x: number,
  y: number,
  palette: ThemePalette,
  q: GraphicsQuality
): void {
  const px = x * B;
  const py = y * B;
  const base = groundBase(tile, palette) ?? groundBase('grass', palette)!;
  const r = (i: number): number => hash2D(x * 7 + i, y * 13 + i * 3);
  const detail = q !== 'low';
  g.fillStyle(shade(base, x, y, tile === 'stone_floor' || tile === 'wood_floor' ? 0.14 : 0.13), 1);
  g.fillRect(px, py, B, B);

  switch (tile) {
    case 'grass_light':
    case 'grass_dark':
    case 'grass_dry':
      if (detail) {
        g.fillStyle(mixColor(base, tile === 'grass_dark' ? palette.grassAccent : 0x1b2a16, 0.3), 0.75);
        for (let i = 0; i < 3; i++) {
          if (r(i) > 0.6) continue;
          const dx = px + 6 + r(i + 10) * 46;
          const dy = py + 6 + r(i + 20) * 46;
          g.fillRect(dx, dy, 3, 8);
          g.fillRect(dx + 5, dy + 3, 3, 5);
        }
      }
      break;
    case 'dirt':
    case 'sand':
      if (detail) {
        for (let i = 0; i < 4; i++) {
          g.fillStyle(r(i) > 0.5 ? mixColor(base, 0xffffff, 0.22) : mixColor(base, 0x000000, 0.22), 0.7);
          const dx = px + 4 + r(i + 10) * 50;
          const dy = py + 4 + r(i + 20) * 52;
          if (tile === 'sand') g.fillRect(dx - 2, dy, 10 + r(i + 30) * 8, 2.5);
          else g.fillRect(dx, dy, 4 + r(i + 30) * 4, 4);
        }
      }
      break;
    case 'stone_floor': {
      // Two rows of slabs, moved half a slab every other row
      g.fillStyle(mixColor(base, 0x000000, 0.38), 1);
      g.fillRect(px, py, B, 3);
      g.fillRect(px, py + 32, B, 3);
      g.fillRect(px + 20, py, 3, 32);
      g.fillRect(px + 48, py + 32, 3, 32);
      if (detail) {
        g.fillStyle(mixColor(base, 0xffffff, 0.3), 0.55);
        g.fillRect(px + 25, py + 5, 32, 3);
        g.fillRect(px + 4, py + 37, 38, 3);
        if (r(1) < 0.3) {
          g.fillStyle(mixColor(base, 0x000000, 0.35), 0.8);
          g.fillRect(px + 30 + r(2) * 14, py + 14, 3, 10);
          g.fillRect(px + 33 + r(2) * 14, py + 22, 8, 3);
        }
      }
      break;
    }
    case 'wood_floor':
      for (let i = 0; i < 4; i++) {
        if (detail) {
          g.fillStyle(shade(base, x + i * 5, y * 4 + i, 0.3), 1);
          g.fillRect(px, py + i * 16, B, 16);
        }
        g.fillStyle(mixColor(base, 0x000000, 0.42), 1);
        g.fillRect(px, py + i * 16, B, 2);
        g.fillRect(px + ((x + i) % 2 ? 14 : 44), py + i * 16, 2, 16);
      }
      break;
    case 'bridge': {
      const sideways = crossesSideways(map, x, y);
      // Planks lie across the way people walk
      for (let i = 0; i < 4; i++) {
        g.fillStyle(shade(base, x * 4 + i, y * 4 + i, 0.32), 1);
        if (sideways) g.fillRect(px + i * 16, py, 16, B);
        else g.fillRect(px, py + i * 16, B, 16);
        g.fillStyle(0x2b1c12, 0.85);
        if (sideways) g.fillRect(px + i * 16, py, 2, B);
        else g.fillRect(px, py + i * 16, B, 2);
      }
      drawBridgeRails(g, map, x, y);
      break;
    }
    case 'stairs':
      for (let i = 0; i < 4; i++) {
        g.fillStyle(mixColor(base, 0xffffff, 0.34), 1);
        g.fillRect(px, py + i * 16, B, 5);
        g.fillStyle(mixColor(base, 0x000000, 0.45), 1);
        g.fillRect(px, py + i * 16 + 12, B, 4);
      }
      break;
    default:
      break;
  }
}
