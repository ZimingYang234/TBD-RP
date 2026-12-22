// Phase 27B: pictures of the ground (art/ground/<type>.png). A type without a picture is drawn in code (ground.ts).
import { GROUND_ART, TILE_SIZE, groundPainter, type GroundArtId, type GroundPainter, type RegionMap, type TileType } from '@tbd/shared';
import { artUrl, hasArt } from '../ui/art';

const GROUND_IDS = Object.keys(GROUND_ART) as GroundArtId[];

/** Type -> pixels of its picture at TILE_SIZE. */
const pictures = new Map<string, Uint8ClampedArray>();
/** One per theme. */
const painters = new Map<string, GroundPainter>();
let loading: Promise<void> | null = null;

function pixelsOf(img: HTMLImageElement): Uint8ClampedArray | null {
  const cv = document.createElement('canvas');
  cv.width = TILE_SIZE;
  cv.height = TILE_SIZE;
  const ctx = cv.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, 0, 0, TILE_SIZE, TILE_SIZE);
  return ctx.getImageData(0, 0, TILE_SIZE, TILE_SIZE).data;
}

/** Loads the pictures once. Missing ones are skipped. */
export function loadGroundArt(): Promise<void> {
  loading ??= Promise.all(
    GROUND_IDS.filter((id) => hasArt({ type: 'ground', id })).map(
      (id) =>
        new Promise<void>((resolve) => {
          const img = new Image();
          img.onload = () => {
            const px = img.naturalWidth > 0 ? pixelsOf(img) : null;
            if (px) {
              pictures.set(id, px);
              painters.clear();
            }
            resolve();
          };
          img.onerror = () => resolve();
          img.src = artUrl('ground', id);
        })
    )
  ).then(() => undefined);
  return loading;
}

export function groundArtCount(): number {
  return pictures.size;
}

function painterFor(map: RegionMap): GroundPainter {
  let painter = painters.get(map.theme);
  if (!painter) {
    painter = groundPainter(TILE_SIZE, map.theme, (type) => pictures.get(type) ?? null);
    painters.set(map.theme, painter);
  }
  return painter;
}

/** Ground type of a square whose picture is drawn, or null when the code draws it. */
export function groundPicture(map: RegionMap, x: number, y: number): TileType | null {
  return painterFor(map).typeAt(map, x, y) ?? null;
}

/** Draws the pictures of the whole map, before everything drawn in code. */
export function paintGroundPictures(ctx: CanvasRenderingContext2D, map: RegionMap): void {
  if (pictures.size === 0) return;
  const painter = painterFor(map);
  const img = ctx.createImageData(TILE_SIZE, TILE_SIZE);
  for (let y = 0; y < map.height; y++) {
    for (let x = 0; x < map.width; x++) {
      const px = painter.square(map, x, y);
      if (!px) continue;
      img.data.set(px);
      ctx.putImageData(img, x * TILE_SIZE, y * TILE_SIZE);
    }
  }
}
