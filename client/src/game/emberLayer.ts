// Phase 42: sparks that rise from the "ember_vent" decorations on the screen.
import type Phaser from 'phaser';
import { TILE_SIZE, hash2D, type RegionMap } from '@tbd/shared';
import { VIEW_HEIGHT, VIEW_WIDTH } from './view';
import type { GraphicsQuality } from '../ui/quality';

export const VENT = 'ember_vent';
/** Squares the sparks can be in, counting the one of the vent. */
export const VENT_HEIGHT = 2;
/** Over the baked ground and its flat decorations; whatever stands in front of a vent is a sprite above this. */
const SPARK_DEPTH = 1.23;
const SPARKS = 3;
const RISE_MS = 1500;
const RISE_PX = TILE_SIZE * 1.1;
const COLORS = [0xffe27a, 0xf59a2c, 0xff6a2a];

export class EmberLayer {
  private sparks: Array<{ dot: Phaser.GameObjects.Rectangle; x: number; y: number; shift: number; side: number }> = [];

  constructor(private readonly scene: Phaser.Scene) {}

  clear(): void {
    for (const s of this.sparks) s.dot.destroy();
    this.sparks = [];
  }

  build(map: RegionMap, quality: GraphicsQuality): void {
    this.clear();
    if (quality === 'low') return;
    for (const vent of (map.decor ?? []).filter((d) => d.id === VENT)) {
      for (let i = 0; i < SPARKS; i++) {
        const dot = this.scene.add.rectangle(0, 0, 3, 3, COLORS[i % COLORS.length]).setDepth(SPARK_DEPTH).setVisible(false);
        const rnd = hash2D(vent.x * 5 + i, vent.y * 3 + i * 7);
        this.sparks.push({ dot, x: (vent.x + 0.3 + rnd * 0.4) * TILE_SIZE, y: (vent.y + 0.55) * TILE_SIZE, shift: (i / SPARKS + rnd) * RISE_MS, side: rnd * 6 });
      }
    }
  }

  update(time: number, cam: Phaser.Cameras.Scene2D.Camera): void {
    for (const { dot, x, y, shift, side } of this.sparks) {
      const sx = x - cam.scrollX;
      const sy = y - cam.scrollY;
      const seen = sx > -TILE_SIZE && sy > -TILE_SIZE && sx < VIEW_WIDTH + TILE_SIZE && sy < VIEW_HEIGHT + RISE_PX;
      if (dot.visible !== seen) dot.setVisible(seen);
      if (!seen) continue;
      const t = ((time + shift) % RISE_MS) / RISE_MS;
      dot.setPosition(Math.round(x + Math.sin(t * 5 + side) * 5), Math.round(y - t * RISE_PX)).setAlpha(1 - t * t);
    }
  }
}
