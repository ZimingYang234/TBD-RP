// Phase 30: decorations that give light (inside houses and at night).
import Phaser from 'phaser';
import { DECOR_BY_ID, TILE_SIZE, type DecorPiece, type RegionMap } from '@tbd/shared';

/** Height of the light over the bottom line of the piece, in squares. Flames flicker, lamps do not. */
const FIRES: Record<string, { up: number; flame: boolean }> = {
  campfire: { up: 0.55, flame: true },
  cooking_pot: { up: 0.25, flame: true },
  wall_torch: { up: 0.65, flame: true },
  lamp_post: { up: 1.75, flame: false },
  forge_furnace: { up: 0.5, flame: true },
  fireplace: { up: 0.6, flame: true },
  brazier_lit: { up: 1, flame: true },
};

export interface Fire {
  piece: DecorPiece;
  /** Middle of the light, in px of the map. */
  x: number;
  y: number;
  flame: boolean;
}

export function firesOf(map: RegionMap): Fire[] {
  const out: Fire[] = [];
  for (const piece of map.decor ?? []) {
    const fire = Object.hasOwn(FIRES, piece.id) ? FIRES[piece.id] : null;
    if (fire) out.push({ piece, x: (piece.x + DECOR_BY_ID[piece.id].w / 2) * TILE_SIZE, y: (piece.y + 1 - fire.up) * TILE_SIZE, flame: fire.flame });
  }
  return out;
}

/** A soft round spot, made once. */
export function radialTexture(scene: Phaser.Scene, key: string, stops: Array<[number, string]>, size = 128): string {
  if (scene.textures.exists(key)) return key;
  const tex = scene.textures.createCanvas(key, size, size);
  if (!tex) return key;
  const g = tex.context.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  for (const [at, color] of stops) g.addColorStop(at, color);
  tex.context.fillStyle = g;
  tex.context.fillRect(0, 0, size, size);
  tex.refresh();
  return key;
}
