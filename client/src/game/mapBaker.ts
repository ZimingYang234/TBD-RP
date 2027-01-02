// Phase 34: the ground, its shadows and the decorations nobody can walk behind, drawn once in chunks of 16x16 squares.
// The chunks near the camera come first (behind the "Cargando…" veil) and the others a little every frame.
import type Phaser from 'phaser';
import { ART_TILE_SIZE, DECOR_BY_ID, THEME_PALETTES, TILE_SIZE, type RegionMap } from '@tbd/shared';
import { VIEW_HEIGHT, VIEW_WIDTH } from './view';
import type { GraphicsQuality } from '../ui/quality';
import { CHUNK_PX, CHUNK_SQUARES } from './chunkGrid';
import type { DecorPlan, PlannedPart } from './decorPlan';
import { groundPixels, groundPixelsNow, loadGroundArt } from './groundArt';
import type { SquareRect } from './groundRect';
import { drawSquare } from './groundTiles';
import type { MapAtlas } from './mapAtlas';
import { hasShaders, lightGround } from './shaders';
import { drawSunShadows } from './sunShadows';

const GROUND_DEPTH = 1;
const SEAM_PX = 2;
/** Work per frame: behind the veil, and while the player already walks. */
const VEIL_BUDGET_MS = 40;
const WALK_BUDGET_MS = 4;
/** The veil goes away when the screen and this much around it are drawn. */
const READY_MARGIN_PX = TILE_SIZE * 4;
/** Pictures that take longer than this are drawn later. */
const PICTURES_WAIT_MS = 4000;
/** Chunks the worker has at once. */
const AHEAD = 3;
/** Rows of squares drawn in one go. */
const BAND = 4;
/** The baked maps that stay in memory, in pixels: a big map and the houses around it. */
const KEEP_PX = 14e6;
const ART_SCALE = TILE_SIZE / ART_TILE_SIZE;

interface Chunk {
  x: number;
  y: number;
  w: number;
  h: number;
  /** Texture of this chunk, when it is drawn. */
  texture: string | null;
  image: Phaser.GameObjects.Image | null;
}

interface Baked {
  key: string;
  chunks: Chunk[];
}

interface Job extends Baked {
  map: RegionMap;
  quality: GraphicsQuality;
  plan: DecorPlan;
  atlas: MapAtlas;
  /** Ground pictures from the worker: 'asked' until they arrive. */
  pixels: Map<Chunk, Uint8ClampedArray<ArrayBuffer> | 'asked'>;
}

const sizeOf = (b: Baked): number => b.chunks.reduce((sum, c) => sum + (c.texture ? c.w * c.h : 0), 0);

export class MapBaker {
  private job: Job | null = null;
  /** Another look of the same map: stays under the new one until that is drawn. */
  private old: Chunk[] = [];
  private kept: Baked[] = [];
  private work: { chunk: Chunk; steps: Generator<void> } | null = null;
  private waiting = false;
  private made = 0;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly ground: Phaser.GameObjects.Graphics,
    private readonly shadows: Phaser.GameObjects.Graphics,
    /** Pictures came after the map was drawn without them. */
    private readonly onLatePictures: (mapId: string) => void
  ) {}

  start(map: RegionMap, quality: GraphicsQuality, plan: DecorPlan, atlas: MapAtlas): void {
    const key = `${map.id}|${map.switchKey ?? ''}|${quality}`;
    this.dropWork();
    const last = this.job;
    this.old.forEach((c) => this.drop(c));
    this.old = [];
    if (last?.map.id === map.id) this.old = last.chunks;
    else if (last) this.keep(last);

    const known = this.kept.find((b) => b.key === key);
    this.kept = this.kept.filter((b) => b !== known);
    const chunks = known?.chunks ?? [];
    if (!known) {
      const w = map.width * TILE_SIZE;
      const h = map.height * TILE_SIZE;
      for (let y = 0; y < h; y += CHUNK_PX) {
        for (let x = 0; x < w; x += CHUNK_PX) chunks.push({ x, y, w: Math.min(CHUNK_PX, w - x), h: Math.min(CHUNK_PX, h - y), texture: null, image: null });
      }
    }
    this.job = { key, chunks, map, quality, plan, atlas, pixels: new Map() };
    for (const c of chunks) if (c.texture) this.show(c);
    this.waitForPictures(this.job);
  }

  private waitForPictures(job: Job): void {
    this.waiting = true;
    let late = false;
    const go = (): void => {
      if (this.job === job) this.waiting = false;
    };
    const timer = window.setTimeout(() => {
      late = true;
      go();
    }, PICTURES_WAIT_MS);
    void Promise.all([loadGroundArt(), job.atlas.loaded]).then(() => {
      window.clearTimeout(timer);
      go();
      if (!late || this.job !== job) return;
      this.forget();
      this.onLatePictures(job.map.id);
    });
  }

  /** The textures of the map that is left stay for the way back, if they fit. */
  private keep(b: Baked): void {
    for (const c of b.chunks) {
      c.image?.destroy();
      c.image = null;
    }
    this.kept.unshift(b);
    let total = 0;
    this.kept = this.kept.filter((k) => {
      total += sizeOf(k);
      if (total <= KEEP_PX) return true;
      k.chunks.forEach((c) => this.drop(c));
      return false;
    });
  }

  private forget(): void {
    for (const b of this.kept) b.chunks.forEach((c) => this.drop(c));
    this.kept = [];
  }

  private drop(c: Chunk): void {
    c.image?.destroy();
    c.image = null;
    if (c.texture && this.scene.textures.exists(c.texture)) this.scene.textures.remove(c.texture);
    c.texture = null;
  }

  private dropWork(): void {
    this.work = null;
    this.ground.clear();
    this.shadows.clear();
  }

  private show(c: Chunk): void {
    c.image = this.scene.add.image(c.x, c.y, c.texture!).setOrigin(0, 0).setDepth(GROUND_DEPTH);
    // Phase 55: each piece reaches a little under the next one: the rounding of a scaled canvas could leave a line between them
    c.image.setDisplaySize(c.w + SEAM_PX, c.h + SEAM_PX);
    lightGround(c.image);
  }

  /** Everything the player sees first is drawn. */
  isReady(cam: Phaser.Cameras.Scene2D.Camera): boolean {
    return this.job !== null && !this.waiting && !this.job.chunks.some((c) => !c.texture && this.isNear(c, cam, READY_MARGIN_PX));
  }

  private isNear(c: Chunk, cam: Phaser.Cameras.Scene2D.Camera, margin: number): boolean {
    return (
      c.x < cam.scrollX + VIEW_WIDTH + margin &&
      c.x + c.w > cam.scrollX - margin &&
      c.y < cam.scrollY + VIEW_HEIGHT + margin &&
      c.y + c.h > cam.scrollY - margin
    );
  }

  /** Every frame: draws a little and hides the chunks outside the screen. */
  update(cam: Phaser.Cameras.Scene2D.Camera, veiled: boolean): void {
    const { job } = this;
    if (!job) return;
    if (!this.waiting) this.bake(job, cam, veiled ? VEIL_BUDGET_MS : WALK_BUDGET_MS);
    for (const c of job.chunks) c.image?.setVisible(this.isNear(c, cam, 0));
    for (const c of this.old) c.image?.setVisible(this.isNear(c, cam, 0));
  }

  private bake(job: Job, cam: Phaser.Cameras.Scene2D.Camera, budget: number): void {
    const end = performance.now() + budget;
    const missing = job.chunks.filter((c) => !c.texture && c !== this.work?.chunk);
    if (!missing.length && !this.work) return;
    // The nearest to the middle of the screen first
    const mx = cam.scrollX + VIEW_WIDTH / 2;
    const my = cam.scrollY + VIEW_HEIGHT / 2;
    const away = (c: Chunk): number => Math.max(Math.abs(c.x + c.w / 2 - mx) / VIEW_WIDTH, Math.abs(c.y + c.h / 2 - my) / VIEW_HEIGHT);
    missing.sort((a, b) => away(a) - away(b));
    this.askPixels(job, missing);
    // A hole on the screen cannot wait (unless the old look of the map is still there)
    const urgent = (c: Chunk): boolean => budget !== VEIL_BUDGET_MS && this.old.length === 0 && this.isNear(c, cam, 0);
    do {
      if (!this.work) {
        const at = missing.findIndex((c) => urgent(c) || typeof job.pixels.get(c) === 'object');
        if (at < 0) return;
        const [chunk] = missing.splice(at, 1);
        this.work = { chunk, steps: this.draw(job, chunk) };
      }
      if (this.work.steps.next().done) this.work = null;
    } while (performance.now() < end || (this.work && urgent(this.work.chunk)));
  }

  private askPixels(job: Job, missing: Chunk[]): void {
    let asked = 0;
    for (const state of job.pixels.values()) if (state === 'asked') asked += 1;
    for (const c of missing) {
      if (asked >= AHEAD) return;
      if (job.pixels.has(c)) continue;
      asked += 1;
      job.pixels.set(c, 'asked');
      const rect = this.squaresOf(job.map, c);
      void groundPixels(job.map, rect).then((pixels) => {
        if (this.job === job && !c.texture) job.pixels.set(c, pixels ?? groundPixelsNow(job.map, rect));
      });
    }
  }

  private squaresOf(map: RegionMap, c: Chunk): SquareRect {
    const x0 = c.x / TILE_SIZE;
    const y0 = c.y / TILE_SIZE;
    return { x0, y0, x1: Math.min(map.width, x0 + CHUNK_SQUARES), y1: Math.min(map.height, y0 + CHUNK_SQUARES) };
  }

  /** Draws one chunk in short steps. */
  private *draw({ map, quality, plan, atlas, pixels }: Job, chunk: Chunk): Generator<void> {
    // Not in the texture manager until it is finished
    const canvas = document.createElement('canvas');
    canvas.width = chunk.w;
    canvas.height = chunk.h;
    // Same options as generateTexture: the first getContext decides them
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;
    const rect = this.squaresOf(map, chunk);
    const { x0, y0, x1, y1 } = rect;
    const made = pixels.get(chunk);
    ctx.putImageData(new ImageData(typeof made === 'object' ? made : groundPixelsNow(map, rect), chunk.w, chunk.h), 0, 0);
    pixels.delete(chunk);
    yield;

    // One square more on each side: some details come out of their square
    const palette = THEME_PALETTES[map.theme] ?? THEME_PALETTES.verdant;
    const { ground, shadows } = this;
    const begin = (g: Phaser.GameObjects.Graphics): void => {
      g.clear();
      g.save();
      g.translateCanvas(-chunk.x, -chunk.y);
      g.scaleCanvas(ART_SCALE, ART_SCALE);
    };
    const finish = (g: Phaser.GameObjects.Graphics): void => {
      g.restore();
      g.generateTexture(canvas, chunk.w, chunk.h);
      g.clear();
    };
    begin(shadows);
    for (let y = Math.max(0, y0 - 1); y < Math.min(map.height, y1 + 1); y += BAND) {
      begin(ground);
      for (let row = y; row < Math.min(map.height, y1 + 1, y + BAND); row++) {
        for (let x = Math.max(0, x0 - 1); x < Math.min(map.width, x1 + 1); x++) drawSquare(ground, shadows, map, x, row, palette, quality);
      }
      finish(ground);
      yield;
    }

    ctx.imageSmoothingEnabled = false;
    for (const p of plan.flat) this.stamp(ctx, atlas, p, chunk);
    if (quality === 'high') {
      this.drawFeetShadows(map, chunk);
      finish(shadows);
    }
    shadows.clear();
    yield;
    drawSunShadows(ctx, map, atlas, chunk);
    yield;
    for (const p of plan.standing) this.stamp(ctx, atlas, p, chunk);
    yield;

    this.made += 1;
    chunk.texture = `bake-${map.id}-${this.made}`;
    this.scene.textures.addCanvas(chunk.texture, canvas);
    // Phase 55: the graphics card has it now, so the copy of the page can go (half the memory)
    if (hasShaders(this.scene)) canvas.width = canvas.height = 0;
    this.show(chunk);
    // The old look under it is not needed any more
    this.old = this.old.filter((c) => {
      if (c.x !== chunk.x || c.y !== chunk.y) return true;
      this.drop(c);
      return false;
    });
  }

  private stamp(ctx: CanvasRenderingContext2D, atlas: MapAtlas, p: PlannedPart, chunk: Chunk): void {
    if (p.left >= chunk.x + chunk.w || p.right <= chunk.x || p.top >= chunk.y + chunk.h || p.bottom <= chunk.y) return;
    ctx.save();
    ctx.translate((p.left + p.right) / 2 - chunk.x, (p.top + p.bottom) / 2 - chunk.y);
    ctx.rotate(((p.piece.rot ?? 0) * Math.PI) / 2);
    atlas.drawOn(ctx, p.def.id, p.part);
    ctx.restore();
  }

  /** Phase 27: soft shadow at the foot of what stands on the ground, except the houses. */
  private drawFeetShadows(map: RegionMap, chunk: Chunk): void {
    const B = ART_TILE_SIZE;
    this.shadows.fillStyle(0x000000, 0.24);
    for (const piece of map.decor ?? []) {
      const def = DECOR_BY_ID[piece.id];
      if (def?.layer !== 'stand' || def.fill || piece.id.startsWith('house_')) continue;
      if ((piece.y + 2) * TILE_SIZE < chunk.y || piece.y * TILE_SIZE > chunk.y + chunk.h) continue;
      if ((piece.x + def.w + 1) * TILE_SIZE < chunk.x || (piece.x - 1) * TILE_SIZE > chunk.x + chunk.w) continue;
      this.shadows.fillEllipse((piece.x + def.w / 2) * B, (piece.y + 1) * B - 6, def.w * B * 1.04, 24);
    }
  }
}
