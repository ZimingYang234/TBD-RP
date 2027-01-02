// Phase 55: what stands on the map throws its own shape on the ground, away from the sun. Baked, so it costs nothing while playing.
import { DECOR_BY_ID, TILE_SIZE, hasSky, type RegionMap } from '@tbd/shared';
import type { MapAtlas } from './mapAtlas';

const ALPHA = 0.3;
/** The shadow lies down to the right: how long it is, and how much it leans, for each pixel of height. */
const LONG = 0.42;
const LEAN = 0.55;

interface Area {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** `area`: the piece of the map that `ctx` draws, in px. */
export function drawSunShadows(ctx: CanvasRenderingContext2D, map: RegionMap, atlas: MapAtlas, area: Area): void {
  if (!hasSky(map)) return;
  const shape = document.createElement('canvas');
  const cut = shape.getContext('2d');
  if (!cut) return;
  // All of them on one sheet: two shadows that meet are not darker
  const sheet = document.createElement('canvas');
  sheet.width = area.w;
  sheet.height = area.h;
  const all = sheet.getContext('2d');
  if (!all) return;
  for (const piece of map.decor ?? []) {
    const def = DECOR_BY_ID[piece.id];
    // The houses have none, on purpose
    if (def?.layer !== 'stand' || def.fill || piece.rot || piece.id.startsWith('house_')) continue;
    const w = def.dw * TILE_SIZE;
    const h = def.dh * TILE_SIZE;
    const left = (piece.x + def.w / 2) * TILE_SIZE - w / 2 - area.x;
    const foot = (piece.y + 1) * TILE_SIZE - 4 - area.y;
    if (left > area.w || left + w + h * LEAN < 0 || foot - h * LONG > area.h || foot < 0) continue;
    shape.width = w;
    shape.height = h;
    cut.translate(w / 2, h / 2);
    atlas.drawOn(cut, piece.id, 'whole');
    all.setTransform(1, 0, -LEAN, LONG, left + h * LEAN, foot - h * LONG);
    all.drawImage(shape, 0, 0);
  }
  all.setTransform(1, 0, 0, 1, 0, 0);
  all.globalCompositeOperation = 'source-in';
  all.fillStyle = '#0a1230';
  all.fillRect(0, 0, area.w, area.h);
  ctx.globalAlpha = ALPHA;
  ctx.drawImage(sheet, 0, 0);
  ctx.globalAlpha = 1;
}
