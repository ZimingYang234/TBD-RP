// Phase 27: how each ground type is drawn (code only, a little different on every square).
import type Phaser from 'phaser';
import {
  ART_TILE_SIZE,
  crossesSideways,
  groundBase,
  hash2D,
  mixColor,
  type RegionMap,
  type ThemePalette,
  type TileType,
} from '@tbd/shared';
import type { GraphicsQuality } from '../ui/quality';

const B = ART_TILE_SIZE;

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

/** Base colour of one square: soft patches plus a little grain, so big areas do not look flat. */
function shade(base: number, x: number, y: number, strength: number): number {
  const v = (patches(x, y, 7) - 0.5) * 1.6 + (hash2D(x, y) - 0.5) * 0.35;
  return v > 0 ? mixColor(base, 0xffffff, v * strength) : mixColor(base, 0x000000, -v * strength);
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
    case 'cool_rock':
      // Slabs of cold rock with frost in the cracks
      g.fillStyle(mixColor(base, 0x0b1a2a, 0.4), 0.9);
      g.fillRect(px, py + 20 + r(1) * 20, B, 2);
      g.fillRect(px + 14 + r(2) * 34, py, 2, B);
      if (detail) {
        g.fillStyle(mixColor(base, 0xffffff, 0.55), 0.7);
        for (let i = 0; i < 4; i++) g.fillRect(px + 4 + r(i + 10) * 50, py + 4 + r(i + 20) * 54, 3 + r(i + 30) * 8, 2);
      }
      break;
    case 'basalt':
      // Rounded blocks of black rock with dark joints
      g.fillStyle(mixColor(base, 0x000000, 0.45), 0.9);
      g.fillRect(px, py + 18 + r(1) * 26, B, 3);
      g.fillRect(px + 16 + r(2) * 30, py, 3, B);
      if (detail) {
        g.fillStyle(mixColor(base, 0xffffff, 0.2), 0.6);
        for (let i = 0; i < 3; i++) g.fillRect(px + 5 + r(i + 10) * 46, py + 5 + r(i + 20) * 50, 4 + r(i + 30) * 8, 2.5);
      }
      break;
    case 'cracked_glow': {
      // One crooked crack across the square and a branch, with fire inside
      const from = 10 + r(1) * 44;
      const middle = 14 + r(2) * 36;
      const to = 10 + r(3) * 44;
      for (const [width, color] of [[9, 0xa8371a], [4, 0xffa53a]] as const) {
        g.lineStyle(width, color, 1);
        g.lineBetween(px + from, py, px + middle, py + 32);
        g.lineBetween(px + middle, py + 32, px + to, py + B);
        if (detail) g.lineBetween(px + middle, py + 32, px + (r(4) < 0.5 ? 0 : B), py + 22 + r(5) * 20);
      }
      break;
    }
    case 'ash':
      if (detail) {
        for (let i = 0; i < 5; i++) {
          g.fillStyle(mixColor(base, r(i) > 0.5 ? 0xffffff : 0x000000, 0.24), 0.65);
          g.fillRect(px + 3 + r(i + 10) * 50, py + 4 + r(i + 20) * 54, 3 + r(i + 30) * 7, 3);
        }
      }
      break;
    case 'lava':
      // Bright streams between darker, colder skin
      if (detail) {
        for (let i = 0; i < 3; i++) {
          g.fillStyle(0xc23a12, 0.75);
          g.fillEllipse(px + 10 + r(i + 10) * 44, py + 8 + r(i + 20) * 48, 14 + r(i + 30) * 12, 7 + r(i + 40) * 6);
        }
        g.fillStyle(0xffd25a, 0.85);
        for (let i = 0; i < 3; i++) g.fillEllipse(px + 8 + r(i + 50) * 46, py + 8 + r(i + 60) * 48, 8 + r(i + 70) * 8, 4);
      }
      break;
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
