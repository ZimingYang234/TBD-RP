// Phase 34: what stands still on the map, by chunks of 16x16 squares. Only the chunks near the camera are drawn and animated.
import type Phaser from 'phaser';
import { TILE_SIZE } from '@tbd/shared';
import { VIEW_HEIGHT, VIEW_WIDTH } from './view';

export const CHUNK_SQUARES = 16;
export const CHUNK_PX = CHUNK_SQUARES * TILE_SIZE;
/** A chunk wakes up when it is this near to the screen. The maps are only 5 chunks wide, so a whole chunk would be everything. */
const WAKE_PX = TILE_SIZE * 5;

interface Chunk {
  cx: number;
  cy: number;
  awake: boolean;
  objects: Phaser.GameObjects.GameObject[];
  tweens: Phaser.Tweens.Tween[];
}

export class ChunkGrid {
  private readonly chunks = new Map<string, Chunk>();
  private x0 = NaN;
  private y0 = NaN;
  private x1 = NaN;
  private y1 = NaN;

  /** The objects belong to who added them: this only forgets them. */
  clear(): void {
    this.chunks.clear();
    this.x0 = NaN;
  }

  /** `x`, `y`: where it is, in px of the map. The tweens stop while the chunk is far. */
  add(x: number, y: number, object: Phaser.GameObjects.GameObject, tweens: Phaser.Tweens.Tween[] = []): void {
    const cx = Math.floor(x / CHUNK_PX);
    const cy = Math.floor(y / CHUNK_PX);
    const key = `${cx},${cy}`;
    let chunk = this.chunks.get(key);
    if (!chunk) {
      chunk = { cx, cy, awake: true, objects: [], tweens: [] };
      this.chunks.set(key, chunk);
    }
    chunk.objects.push(object);
    chunk.tweens.push(...tweens);
    // Looked at again on the next update
    this.x0 = NaN;
  }

  update(cam: Phaser.Cameras.Scene2D.Camera): void {
    const x0 = Math.floor((cam.scrollX - WAKE_PX) / CHUNK_PX);
    const y0 = Math.floor((cam.scrollY - WAKE_PX) / CHUNK_PX);
    const x1 = Math.floor((cam.scrollX + VIEW_WIDTH + WAKE_PX) / CHUNK_PX);
    const y1 = Math.floor((cam.scrollY + VIEW_HEIGHT + WAKE_PX) / CHUNK_PX);
    if (x0 === this.x0 && y0 === this.y0 && x1 === this.x1 && y1 === this.y1) return;
    this.x0 = x0;
    this.y0 = y0;
    this.x1 = x1;
    this.y1 = y1;
    for (const chunk of this.chunks.values()) {
      const near = chunk.cx >= x0 && chunk.cx <= x1 && chunk.cy >= y0 && chunk.cy <= y1;
      if (near === chunk.awake) continue;
      chunk.awake = near;
      for (const o of chunk.objects) {
        if (near) o.addToDisplayList();
        else o.removeFromDisplayList();
      }
      for (const t of chunk.tweens) {
        if (near) t.resume();
        else t.pause();
      }
    }
  }
}
