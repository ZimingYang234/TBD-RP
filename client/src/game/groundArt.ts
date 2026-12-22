// Phase 27B: pictures of the ground (art/ground/<type>.png). A type without a picture is drawn in code (ground.ts).
import { GROUND_ART, TILE_SIZE, type GroundArtId, type RegionMap, type TileType } from '@tbd/shared';
import { artUrl, hasArt } from '../ui/art';
import { groundBase, groundUnder, hash2D, mixColor } from './ground';
import { THEME_PALETTES, type ThemePalette } from './palettes';

const GROUND_IDS = Object.keys(GROUND_ART) as GroundArtId[];
/** The same colour in every world. The other types take the colours of the world. */
const OWN_COLOR: ReadonlySet<string> = new Set(['dirt', 'sand', 'stone_floor', 'wood_floor', 'bridge', 'stairs']);

const pictures = new Map<string, HTMLImageElement>();
/** Theme and type -> the picture at TILE_SIZE, in every way it can be turned. */
const stamps = new Map<string, HTMLCanvasElement[]>();
let loading: Promise<void> | null = null;

/** Loads the pictures once. Missing ones are skipped. */
export function loadGroundArt(): Promise<void> {
  loading ??= Promise.all(
    GROUND_IDS.filter((id) => hasArt({ type: 'ground', id })).map(
      (id) =>
        new Promise<void>((resolve) => {
          const img = new Image();
          img.onload = () => {
            if (img.naturalWidth > 0) pictures.set(id, img);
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

/** Ground type of a square whose picture is drawn, or null when the code draws it. */
export function groundPicture(map: RegionMap, x: number, y: number): TileType | null {
  const tile = map.tiles[y][x];
  if (tile === 'portal') return null;
  const type = tile === 'wall' || tile === 'water' ? tile : groundUnder(map, x, y);
  return pictures.has(type) ? type : null;
}

function themeColor(type: TileType, palette: ThemePalette): number {
  if (type === 'path') return mixColor(palette.pathStoneA, palette.pathStoneB, 0.5);
  if (type === 'wall') return palette.wallTop;
  if (type === 'water') return palette.waterBase;
  return groundBase(type, palette) ?? palette.grassA;
}

/** Gives the picture the colour of the world and keeps its light and dark parts (the drawings are made for the green world). */
function recolor(ctx: CanvasRenderingContext2D, color: number): void {
  const img = ctx.getImageData(0, 0, TILE_SIZE, TILE_SIZE);
  const px = img.data;
  const light = (o: number): number => px[o] * 0.3 + px[o + 1] * 0.59 + px[o + 2] * 0.11;
  let sum = 0;
  for (let o = 0; o < px.length; o += 4) sum += light(o);
  const mean = Math.max(1, sum / (px.length / 4));
  for (let o = 0; o < px.length; o += 4) {
    const k = light(o) / mean;
    px[o] = (color >> 16) * k;
    px[o + 1] = ((color >> 8) & 255) * k;
    px[o + 2] = (color & 255) * k;
  }
  ctx.putImageData(img, 0, 0);
}

function stampsOf(type: TileType, map: RegionMap): HTMLCanvasElement[] {
  const key = `${map.theme}/${type}`;
  let list = stamps.get(key);
  if (list) return list;
  list = [];
  stamps.set(key, list);
  const img = pictures.get(type);
  if (!img) return list;
  const palette = THEME_PALETTES[map.theme] ?? THEME_PALETTES.verdant;
  const color = themeColor(type, palette);
  const ways = GROUND_ART[type as GroundArtId].turns ? 8 : 1;
  for (let way = 0; way < ways; way++) {
    const cv = document.createElement('canvas');
    cv.width = TILE_SIZE;
    cv.height = TILE_SIZE;
    const ctx = cv.getContext('2d');
    if (!ctx) continue;
    // Under the picture, in case it has see-through pixels
    ctx.fillStyle = `#${color.toString(16).padStart(6, '0')}`;
    ctx.fillRect(0, 0, TILE_SIZE, TILE_SIZE);
    ctx.imageSmoothingEnabled = false;
    ctx.translate(TILE_SIZE / 2, TILE_SIZE / 2);
    ctx.rotate(((way % 4) * Math.PI) / 2);
    if (way >= 4) ctx.scale(-1, 1);
    ctx.drawImage(img, -TILE_SIZE / 2, -TILE_SIZE / 2, TILE_SIZE, TILE_SIZE);
    if (map.theme !== 'verdant' && !OWN_COLOR.has(type)) recolor(ctx, color);
    list.push(cv);
  }
  return list;
}

/** Draws the pictures of the whole map, before everything drawn in code. */
export function paintGroundPictures(ctx: CanvasRenderingContext2D, map: RegionMap): void {
  if (pictures.size === 0) return;
  for (let y = 0; y < map.height; y++) {
    for (let x = 0; x < map.width; x++) {
      const type = groundPicture(map, x, y);
      if (!type) continue;
      const list = stampsOf(type, map);
      if (list.length) ctx.drawImage(list[Math.floor(hash2D(x * 3 + 11, y * 5 + 7) * list.length)], x * TILE_SIZE, y * TILE_SIZE);
    }
  }
}
