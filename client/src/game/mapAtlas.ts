// Phase 34: every decoration and critter picture of a map packed in one texture (more only when they do not fit).
import type Phaser from 'phaser';
import { ART_SIZE, CRITTER_ART, DECOR_BY_ID, TILE_SIZE, drawDecor, fitPicture, type CritterKind, type DecorDef } from '@tbd/shared';
import { hasArt } from '../ui/art';
import { loadPicture } from './pictures';

const PAGE_PX = 2048;
/** Empty pixels around each picture, so its neighbours never show on its edges. */
const GAP = 2;
/** Atlases that stay in memory. */
const KEEP = 8;
const CRITTERS = Object.keys(CRITTER_ART) as Array<Exclude<CritterKind, 'firefly'>>;

/** Part of a tall decoration: over its footprint, and the footprint itself. */
export type DecorPart = 'whole' | 'roof' | 'foot';

interface Slot {
  page: number;
  x: number;
  y: number;
  w: number;
  h: number;
}

const critterName = (kind: string): string => `critter:${kind}`;

const fits = new Map<string, ReturnType<typeof fitPicture>>();

/** Looks for the empty border of a picture only once. */
function fitOf(img: HTMLImageElement, def: DecorDef, w: number, h: number): ReturnType<typeof fitPicture> {
  let fit = fits.get(def.id);
  if (fit !== undefined) return fit;
  const probe = document.createElement('canvas');
  probe.width = img.naturalWidth;
  probe.height = img.naturalHeight;
  const ctx = probe.getContext('2d', { willReadFrequently: true });
  ctx?.drawImage(img, 0, 0);
  fit = ctx && fitPicture(ctx.getImageData(0, 0, probe.width, probe.height), def, w, h);
  fits.set(def.id, fit);
  return fit;
}

/** The picture without its empty border, in its box and standing on the bottom line; the code drawing when there is none. */
function paintDecor(ctx: CanvasRenderingContext2D, img: HTMLImageElement | null, def: DecorDef, { x, y, w, h }: Slot): void {
  ctx.clearRect(x, y, w, h);
  if (img) {
    const fit = fitOf(img, def, w, h);
    if (fit) {
      ctx.imageSmoothingEnabled = fit.dw < fit.sw;
      ctx.drawImage(img, fit.sx, fit.sy, fit.sw, fit.sh, x + fit.dx, y + fit.dy, fit.dw, fit.dh);
      return;
    }
  }
  const drawing = drawDecor(def.id);
  if (!drawing) return;
  const small = document.createElement('canvas');
  small.width = drawing.width;
  small.height = drawing.height;
  small.getContext('2d')?.putImageData(new ImageData(new Uint8ClampedArray(drawing.data), drawing.width, drawing.height), 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(small, x, y, w, h);
}

export class MapAtlas {
  private readonly slots = new Map<string, Slot>();
  private readonly pages: Phaser.Textures.CanvasTexture[] = [];
  private readonly critters = new Set<string>();
  /** Every picture arrived (or failed) and is painted. */
  readonly loaded: Promise<void>;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly key: string,
    private readonly decor: readonly string[]
  ) {
    this.pack();
    this.loaded = Promise.all([
      ...decor.map((id) => loadPicture('tiles', id)),
      ...CRITTERS.map((kind) => loadPicture('critters', kind)),
    ]).then((images) => this.paint(images));
  }

  /** Rows of pictures, the tallest first. */
  private pack(): void {
    const boxes = this.decor.map((id) => ({ name: id, w: DECOR_BY_ID[id].dw * TILE_SIZE, h: DECOR_BY_ID[id].dh * TILE_SIZE }));
    for (const kind of CRITTERS) if (hasArt({ type: 'critters', id: kind })) boxes.push({ name: critterName(kind), w: ART_SIZE, h: ART_SIZE });
    boxes.sort((a, b) => b.h - a.h);
    const sizes: Array<{ w: number; h: number }> = [];
    let x = 0;
    let y = 0;
    let row = 0;
    for (const { name, w, h } of boxes) {
      if (x + w > PAGE_PX) {
        x = 0;
        y += row + GAP;
        row = 0;
      }
      if (!sizes.length || y + h > PAGE_PX) {
        sizes.push({ w: 0, h: 0 });
        x = y = row = 0;
      }
      const page = sizes[sizes.length - 1];
      this.slots.set(name, { page: sizes.length - 1, x, y, w, h });
      page.w = Math.max(page.w, x + w);
      page.h = Math.max(page.h, y + h);
      row = Math.max(row, h);
      x += w + GAP;
    }
    sizes.forEach(({ w, h }, i) => {
      const page = this.scene.textures.createCanvas(`${this.key}:${i}`, w, h);
      if (page) this.pages.push(page);
    });
    for (const [name, slot] of this.slots) {
      const page = this.pages[slot.page];
      const def = DECOR_BY_ID[name];
      page.add(`${name}:whole`, 0, slot.x, slot.y, slot.w, slot.h);
      if (!def || def.dh <= def.h) continue;
      const foot = def.h * TILE_SIZE;
      page.add(`${name}:roof`, 0, slot.x, slot.y, slot.w, slot.h - foot);
      page.add(`${name}:foot`, 0, slot.x, slot.y + slot.h - foot, slot.w, foot);
    }
  }

  private paint(images: Array<HTMLImageElement | null>): void {
    // The game may have been closed, or this atlas dropped, while the pictures were loading
    if (!this.scene.textures?.exists(`${this.key}:0`)) return;
    this.decor.forEach((id, i) => {
      const slot = this.slots.get(id)!;
      paintDecor(this.pages[slot.page].context, images[i], DECOR_BY_ID[id], slot);
    });
    CRITTERS.forEach((kind, i) => {
      const img = images[this.decor.length + i];
      const slot = this.slots.get(critterName(kind));
      if (!img || !slot) return;
      const { context } = this.pages[slot.page];
      context.imageSmoothingEnabled = false;
      context.drawImage(img, slot.x, slot.y, slot.w, slot.h);
      this.critters.add(kind);
    });
    for (const page of this.pages) page.refresh();
  }

  image(id: string, part: DecorPart, x: number, y: number): Phaser.GameObjects.Image {
    return this.scene.add.image(x, y, `${this.key}:${this.slots.get(id)!.page}`, `${id}:${part}`);
  }

  critter(kind: string): Phaser.GameObjects.Image | null {
    return this.critters.has(kind) ? this.image(critterName(kind), 'whole', 0, 0) : null;
  }

  /** Draws a picture on another canvas, with its middle at (0, 0). */
  drawOn(ctx: CanvasRenderingContext2D, id: string, part: DecorPart): void {
    const slot = this.slots.get(id)!;
    const frame = this.pages[slot.page].get(`${id}:${part}`);
    ctx.drawImage(this.pages[slot.page].canvas, frame.cutX, frame.cutY, frame.cutWidth, frame.cutHeight, -frame.cutWidth / 2, -frame.cutHeight / 2, frame.cutWidth, frame.cutHeight);
  }

  destroy(): void {
    for (const page of this.pages) page.destroy();
  }
}

/** The atlases of the last maps. */
export class MapAtlases {
  private readonly known = new Map<string, MapAtlas>();

  constructor(private readonly scene: Phaser.Scene) {}

  /** Also used to have the next map ready before the trip. */
  get(mapId: string, decor: Iterable<string>, inUse?: MapAtlas): MapAtlas {
    const ids = [...new Set(decor)].filter((id) => DECOR_BY_ID[id]).sort();
    // Named after what is in it: the same map can come with other decorations after a deploy
    const key = `atlas:${mapId}:${ids.join(',')}`;
    const atlas = this.known.get(key) ?? new MapAtlas(this.scene, key, ids);
    this.known.delete(key);
    this.known.set(key, atlas);
    for (const [old, other] of this.known) {
      if (this.known.size <= KEEP) break;
      if (other === inUse || other === atlas) continue;
      this.known.delete(old);
      other.destroy();
    }
    return atlas;
  }
}
