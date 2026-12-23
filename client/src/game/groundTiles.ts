// The ground of the map, square by square, in 64 px art units (Phase 16: scaled to the square size when it is baked).
import type Phaser from 'phaser';
import {
  ART_TILE_SIZE,
  groundBase,
  groundUnder,
  hash2D,
  isCave,
  isRock,
  isSolid,
  mixColor,
  type RegionMap,
  type ThemePalette,
  type TileType,
} from '@tbd/shared';
import type { GraphicsQuality } from '../ui/quality';
import { drawGround } from './ground';
import { groundPicture } from './groundArt';

const B = ART_TILE_SIZE;

function drawWallShadow(s: Phaser.GameObjects.Graphics, map: RegionMap, x: number, y: number, q: GraphicsQuality): void {
  const below = map.tiles[y + 1]?.[x];
  if (!below || isRock(below)) return;
  s.fillStyle(0x000000, q === 'high' ? 0.28 : 0.18);
  s.fillRect(x * ART_TILE_SIZE, (y + 1) * ART_TILE_SIZE, ART_TILE_SIZE, q === 'high' ? 10 : 7);
}

/** Draws one square on `g` and the shadow it throws on `s`. Its marker (event, shop...) is a sprite of the scene. */
export function drawSquare(
  g: Phaser.GameObjects.Graphics,
  s: Phaser.GameObjects.Graphics,
  map: RegionMap,
  x: number,
  y: number,
  palette: ThemePalette,
  q: GraphicsQuality
): void {
  const tile: TileType = map.tiles[y][x];
  const px = x * B;
  const py = y * B;
  const rnd = hash2D(x, y);

  const ground = groundUnder(map, x, y);
  // Phase 27B: the picture is painted when the map is baked, under this layer
  const picture = groundPicture(map, x, y);
  if (
    (tile === ground && tile !== 'path' && !isSolid(tile)) ||
    tile === 'event' ||
    tile === 'combat' ||
    tile === 'shop' ||
    tile === 'chest' ||
    tile === 'minigame' ||
    tile === 'spring' ||
    tile === 'secret_question' ||
    tile === 'slot' ||
    tile === 'boss' ||
    tile === 'captain'
  ) {
    // Phase 27: every ground type varies a little from square to square
    if (!picture) drawGround(g, map, ground, x, y, palette, q);

    // Extra terrain detail is high quality only. It is baked once, but it
    // still makes region changes heavier on Chromebooks.
    if (!picture && ground === 'grass' && q === 'high' && rnd < 0.42) {
      const dx = px + 14 + Math.floor(rnd * 30);
      const dy = py + 14 + Math.floor(hash2D(y, x) * 30);

      if (map.theme === 'verdant') {
        g.fillStyle(palette.grassDetail, 0.7);
        g.fillRect(dx, dy, 3, 7);
        g.fillRect(dx + 5, dy + 2, 3, 5);
        if (q === 'high' && rnd < 0.14) {
          g.fillStyle(0xf2e894, 0.9);
          g.fillCircle(dx + 9, dy + 1, 2.5);
        }
      } else if (map.theme === 'desert') {
        g.fillStyle(palette.grassDetail, 0.5);
        g.fillRoundedRect(dx - 8, dy, 18, 3, 1.5);
        if (q === 'high') {
          g.fillStyle(palette.grassAccent, 0.45);
          g.fillRoundedRect(dx - 6, dy - 2, 12, 2, 1);
        }
      } else if (map.theme === 'frost') {
        g.fillStyle(palette.grassAccent, 0.75);
        g.fillCircle(dx, dy, 2.5);
        if (q === 'high') {
          g.fillStyle(palette.grassDetail, 0.45);
          g.fillEllipse(dx + 6, dy + 8, 12, 5);
        }
      } else if (map.theme === 'spaceship') {
        g.fillStyle(palette.pathStoneA, 0.55);
        g.fillRect(dx - 4, dy, 14, 3);
        if (q === 'high' && rnd < 0.22) {
          g.fillStyle(palette.grassAccent, 0.85);
          g.fillCircle(dx + 10, dy - 4, 2);
        }
      } else {
        g.fillStyle(palette.grassAccent, 0.65);
        g.fillCircle(dx, dy, 2);
        if (q === 'high' && rnd < 0.16) {
          g.fillStyle(0xffffff, 0.75);
          g.fillCircle(dx + 12, dy - 6, 1.5);
        }
      }
    }
  } else if (picture) {
    if (picture === 'wall' && !isCave(map.theme)) drawWallShadow(s, map, x, y, q);
  } else if (tile === 'path') {
    g.fillStyle(palette.pathBase, 1);
    g.fillRect(px, py, B, B);

    if (q === 'low') {
      g.fillStyle(palette.pathStoneA, 0.55);
      g.fillRect(px + 6, py + 6, B - 12, B - 12);
    } else {
      // Cobblestone pavers
      g.fillStyle(palette.pathStoneA, 1);
      g.fillRoundedRect(px + 4, py + 4, 26, 25, 6);
      g.fillRoundedRect(px + 33, py + 32, 27, 28, 6);

      g.fillStyle(palette.pathStoneB, 1);
      g.fillRoundedRect(px + 33, py + 4, 27, 25, 6);
      g.fillRoundedRect(px + 4, py + 32, 26, 28, 6);

      if (q === 'high') {
        // Subtle bevel highlight
        g.fillStyle(0xffffff, 0.11);
        g.fillRoundedRect(px + 7, py + 6, 20, 4, 2);
        g.fillRoundedRect(px + 36, py + 34, 21, 4, 2);
      }
    }
  } else if (isRock(tile)) {
    const rock = groundBase('volcanic_wall', palette)!;
    const [face, top, light] =
      tile === 'wall' ? [palette.wallFace, palette.wallTop, palette.wallHighlight] : [mixColor(rock, 0x000000, 0.5), rock, mixColor(rock, 0xff7a1a, 0.35)];
    g.fillStyle(face, 1);
    g.fillRect(px, py, B, B);

    if (q !== 'high') {
      g.fillStyle(top, 1);
      g.fillRect(px + 4, py + 4, B - 8, B - 14);
    } else {
      g.fillStyle(top, 1);
      g.fillRoundedRect(px + 3, py + 3, B - 6, B - 14, 6);

      if (q === 'high') {
        g.fillStyle(light, 0.85);
        g.fillRoundedRect(px + 5, py + 4, B - 10, 6, 3);
      }

      // Stone brick seam
      g.lineStyle(1, 0x000000, 0.28);
      g.lineBetween(px + 6, py + B - 14, px + B - 6, py + B - 14);
      g.lineBetween(px + B / 2, py + 8, px + B / 2, py + B - 14);

      // Soft shadow onto walkable tile below
      drawWallShadow(s, map, x, y, q);
    }
  } else if (tile === 'water') {
    g.fillStyle(palette.waterDeep, 1);
    g.fillRect(px, py, B, B);

    if (q === 'low') {
      g.fillStyle(palette.waterBase, 1);
      g.fillRect(px + 4, py + 4, B - 8, B - 8);
    } else {
      g.fillStyle(palette.waterBase, 1);
      g.fillRoundedRect(px + 3, py + 3, B - 6, B - 6, 8);

      g.fillStyle(palette.waterHighlight, 0.42);
      g.fillRoundedRect(px + 11, py + 18, 22, 4, 2);
      g.fillRoundedRect(px + 25, py + 39, 26, 4, 2);

      if (q === 'high' && rnd < 0.5) {
        g.fillStyle(0xffffff, 0.38);
        g.fillCircle(px + 18, py + 42, 2);
      }
    }
  } else if (tile === 'portal' && map.portals.some((p) => p.door && p.x === x && p.y === y)) {
    // Phase 28: the door of a house: a mat on the floor
    g.fillStyle(0x3f2a1a, 1);
    g.fillRect(px, py, B, B);
    g.fillStyle(0x8a5a2b, 1);
    g.fillRoundedRect(px + 8, py + 14, B - 16, B - 28, 6);
    g.fillStyle(0xc68a48, 1);
    g.fillRect(px + 14, py + 22, B - 28, 5);
    g.fillRect(px + 14, py + B - 27, B - 28, 5);
  } else if (tile === 'portal' && map.portals.some((p) => p.stairs && p.x === x && p.y === y)) {
    // Phase 35: steps that go into the dark (down) or into the light (up)
    const down = map.portals.some((p) => p.stairs === 'down' && p.x === x && p.y === y);
    g.fillStyle(0x17110f, 1);
    g.fillRect(px, py, B, B);
    for (let i = 0; i < 5; i++) {
      const light = (down ? 4 - i : i) / 4;
      g.fillStyle(mixColor(0x2a211d, 0xb9a48c, light), 1);
      g.fillRect(px + 5, py + 4 + i * 11, B - 10, 8);
    }
    g.fillStyle(0x6d5a4a, 1);
    g.fillRect(px, py, 5, B);
    g.fillRect(px + B - 5, py, 5, B);
  } else if (tile === 'portal') {
    g.fillStyle(palette.pathBase, 1);
    g.fillRect(px, py, B, B);
    g.fillStyle(palette.portalBase, 0.92);
    if (q === 'low') {
      g.fillRect(px + 5, py + 5, B - 10, B - 10);
    } else {
      g.fillRoundedRect(px + 4, py + 4, B - 8, B - 8, 12);
    }
  }

  if (q === 'high' && !picture) {
    g.lineStyle(1, 0x000000, 0.08);
    g.strokeRect(px, py, B, B);
  }
}
