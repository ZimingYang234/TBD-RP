// Phase 27B: pictures of the ground (art/ground/<type>.png). A type without a picture is drawn in code (ground.ts).
import { GROUND_ART, THEME_PALETTES, TILE_SIZE, groundBase, groundPainter, type GroundArtId, type GroundPainter, type RegionMap, type RegionTheme, type TileType } from '@tbd/shared';
import { artUrl, hasArt } from '../ui/art';
import { paintRect, type GroundRequest, type SquareRect } from './groundRect';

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

function painterFor(map: RegionMap): GroundPainter {
  let painter = painters.get(map.theme);
  if (!painter) {
    painter = groundPainter(TILE_SIZE, map.theme, (type) => pictures.get(type) ?? null);
    painters.set(map.theme, painter);
  }
  return painter;
}

/** Phase 55: main colour of a ground in a world, 0-1 (the shader looks for it). */
export function groundColor(type: GroundArtId, theme: RegionTheme): [number, number, number] {
  const px = pictures.get(type);
  // The pictures are made for the green world; the others give them their own colour
  if (theme === 'verdant' && px) {
    const sum = [0, 0, 0];
    for (let i = 0; i < px.length; i++) if (i % 4 < 3) sum[i % 4] += px[i];
    const all = (px.length / 4) * 255;
    return [sum[0] / all, sum[1] / all, sum[2] / all];
  }
  const color = type === 'water' ? (THEME_PALETTES[theme] ?? THEME_PALETTES.verdant).waterBase : groundBase(type, THEME_PALETTES[theme] ?? THEME_PALETTES.verdant) ?? 0x3a78b0;
  return [(color >> 16) / 255, ((color >> 8) & 255) / 255, (color & 255) / 255];
}

/** Ground type of a square whose picture is drawn, or null when the code draws it. */
export function groundPicture(map: RegionMap, x: number, y: number): TileType | null {
  return painterFor(map).typeAt(map, x, y) ?? null;
}

let worker: Worker | null | undefined;
let sentPictures = -1;
let sentMap: RegionMap | null = null;
let requests = 0;
const answers = new Map<number, (pixels: Uint8ClampedArray<ArrayBuffer> | null) => void>();

/** Null when this browser cannot start it. */
function startWorker(): Worker | null {
  if (worker !== undefined) return worker;
  try {
    worker = new Worker(new URL('./groundWorker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = ({ data }: MessageEvent<{ id: number; pixels: ArrayBuffer }>) => {
      answers.get(data.id)?.(new Uint8ClampedArray(data.pixels));
      answers.delete(data.id);
    };
    worker.onerror = () => {
      worker?.terminate();
      worker = null;
      for (const answer of answers.values()) answer(null);
      answers.clear();
    };
  } catch {
    worker = null;
  }
  return worker;
}

/** The pictures of some squares, made here and now. */
export function groundPixelsNow(map: RegionMap, rect: SquareRect): Uint8ClampedArray<ArrayBuffer> {
  return paintRect(painterFor(map), map, rect, TILE_SIZE);
}

/** The same, made by the worker while the game goes on. Null: it cannot, make them here. */
export function groundPixels(map: RegionMap, rect: SquareRect): Promise<Uint8ClampedArray<ArrayBuffer> | null> {
  const w = startWorker();
  if (!w) return Promise.resolve(null);
  const send = (message: GroundRequest): void => w.postMessage(message);
  if (sentPictures !== pictures.size) {
    send({ type: 'pictures', pictures });
    sentPictures = pictures.size;
  }
  if (sentMap !== map) {
    send({ type: 'map', map: { tiles: map.tiles, theme: map.theme } });
    sentMap = map;
  }
  const id = ++requests;
  return new Promise((resolve) => {
    answers.set(id, resolve);
    send({ type: 'rect', id, rect, size: TILE_SIZE });
  });
}
