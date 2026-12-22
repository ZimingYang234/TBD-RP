// Phase 28: light inside a house: warm in the middle, dark in the corners, and a glow around every fire.
import Phaser from 'phaser';
import { DECOR_BY_ID, GAME_VIEW_HEIGHT, GAME_VIEW_WIDTH, TILE_SIZE, type RegionMap } from '@tbd/shared';

/** Over everything that stands on the map. */
const LIGHT_DEPTH = 30;
const FIRES: ReadonlySet<string> = new Set(['campfire', 'wall_torch', 'lamp_post', 'cooking_pot']);

function radialTexture(scene: Phaser.Scene, key: string, stops: Array<[number, string]>): string {
  if (scene.textures.exists(key)) return key;
  const size = 128;
  const tex = scene.textures.createCanvas(key, size, size);
  if (!tex) return key;
  const g = tex.context.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  for (const [at, color] of stops) g.addColorStop(at, color);
  tex.context.fillStyle = g;
  tex.context.fillRect(0, 0, size, size);
  tex.refresh();
  return key;
}

export function addInsideLight(scene: Phaser.Scene, map: RegionMap): Phaser.GameObjects.Image[] {
  const w = map.width * TILE_SIZE;
  const h = map.height * TILE_SIZE;
  const dark = radialTexture(scene, 'inside-dark', [
    [0, 'rgba(255, 205, 120, 0.12)'],
    [0.45, 'rgba(120, 62, 18, 0.14)'],
    [1, 'rgba(20, 8, 2, 0.62)'],
  ]);
  const out = [
    scene.add
      .image(w / 2, h / 2, dark)
      .setDisplaySize(Math.max(w, GAME_VIEW_WIDTH), Math.max(h, GAME_VIEW_HEIGHT))
      .setDepth(LIGHT_DEPTH),
  ];
  const glow = radialTexture(scene, 'inside-glow', [
    [0, 'rgba(255, 190, 90, 0.55)'],
    [1, 'rgba(255, 150, 50, 0)'],
  ]);
  for (const piece of map.decor ?? []) {
    const def = DECOR_BY_ID[piece.id];
    if (!def || !FIRES.has(piece.id)) continue;
    out.push(
      scene.add
        .image((piece.x + def.w / 2) * TILE_SIZE, (piece.y + 0.5) * TILE_SIZE, glow)
        .setDisplaySize(TILE_SIZE * 6, TILE_SIZE * 6)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(LIGHT_DEPTH + 1)
    );
  }
  return out;
}
