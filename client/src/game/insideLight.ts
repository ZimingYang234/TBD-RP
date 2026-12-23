// Phase 28: light inside a house: warm in the middle, dark in the corners, and a glow around every fire.
import Phaser from 'phaser';
import { TILE_SIZE, type RegionMap } from '@tbd/shared';
import { VIEW_HEIGHT, VIEW_WIDTH } from './view';
import { firesOf, radialTexture } from './fires';

/** Over everything that stands on the map. */
const LIGHT_DEPTH = 30;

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
      .setDisplaySize(Math.max(w, VIEW_WIDTH), Math.max(h, VIEW_HEIGHT))
      .setDepth(LIGHT_DEPTH),
  ];
  const glow = radialTexture(scene, 'inside-glow', [
    [0, 'rgba(255, 190, 90, 0.55)'],
    [1, 'rgba(255, 150, 50, 0)'],
  ]);
  for (const fire of firesOf(map)) {
    out.push(
      scene.add
        .image(fire.x, (fire.piece.y + 0.5) * TILE_SIZE, glow)
        .setDisplaySize(TILE_SIZE * 6, TILE_SIZE * 6)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(LIGHT_DEPTH + 1)
    );
  }
  return out;
}
