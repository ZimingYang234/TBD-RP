// Phase 34: the ground pictures of a block of squares as one picture (used by the worker and, without it, by the game).
import type { GroundPainter, RegionMap } from '@tbd/shared';

/** In squares; x1 and y1 are out. */
export interface SquareRect {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

export type GroundRequest =
  | { type: 'pictures'; pictures: Map<string, Uint8ClampedArray> }
  | { type: 'map'; map: Pick<RegionMap, 'tiles' | 'theme'> }
  | { type: 'rect'; id: number; rect: SquareRect; size: number };

/** RGBA, see-through where a square has no picture. */
export function paintRect(painter: GroundPainter, map: Pick<RegionMap, 'tiles'>, { x0, y0, x1, y1 }: SquareRect, size: number): Uint8ClampedArray<ArrayBuffer> {
  const line = (x1 - x0) * size * 4;
  const out = new Uint8ClampedArray(line * (y1 - y0) * size);
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const px = painter.square(map, x, y);
      if (!px) continue;
      const at = (y - y0) * size * line + (x - x0) * size * 4;
      for (let row = 0; row < size; row++) out.set(px.subarray(row * size * 4, (row + 1) * size * 4), at + row * line);
    }
  }
  return out;
}
