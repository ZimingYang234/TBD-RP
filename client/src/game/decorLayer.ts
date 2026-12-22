// Phase 27: decorations of the map (trees, houses, tents...) with depth.
import Phaser from 'phaser';
import {
  DECOR_BY_ID,
  GAME_VIEW_HEIGHT,
  GAME_VIEW_WIDTH,
  TILE_SIZE,
  drawDecor,
  fitPicture,
  type DecorDef,
  type DecorPiece,
  type RegionMap,
} from '@tbd/shared';
import { artUrl, hasArt } from '../ui/art';

/** Flat pieces: over the baked ground, under its shadows and every marker. */
const FLAT_DEPTH = 1.5;
const SORT_BASE = 10;
const SORT_STEP = 1e-4;
const BEHIND_ALPHA = 0.5;
const FADE_MS = 140;
/** Pieces this far outside the screen are not drawn. */
const CULL_MARGIN = TILE_SIZE;

/** Phase 30: plants that move in the wind: a few steps, each one this long and this many degrees. */
const SWAYS: ReadonlySet<string> = new Set(['tall_grass', 'flowers_red', 'flowers_yellow', 'flowers_blue']);
const SWAY_STEP_MS = 170;
const SWAY_DEG = 2.5;

/** Who is in front when two things stand on the same line (always less than one pixel). */
export const SORT_ORDER = { piece: 0, portal: 0.1, creature: 0.5, friend: 0.6, me: 0.7, cover: 0.9 } as const;

/** Depth of something standing on the bottom line of a row: the lower it stands, the closer it is. */
export function sortDepth(row: number, order: number): number {
  return SORT_BASE + ((row + 1) * TILE_SIZE + order) * SORT_STEP;
}

interface PlacedPiece {
  piece: DecorPiece;
  left: number;
  top: number;
  right: number;
  bottom: number;
  parts: Phaser.GameObjects.Image[];
  /** The part above the footprint: see-through while a player is behind it. */
  roof: Phaser.GameObjects.Image | null;
  faded: boolean;
}

export class DecorLayer {
  private placed: PlacedPiece[] = [];
  private lastView = '';
  private swaying: PlacedPiece[] = [];
  private swayStep = -1;

  constructor(private readonly scene: Phaser.Scene) {}

  clear(): void {
    for (const p of this.placed) {
      if (p.roof) this.scene.tweens.killTweensOf(p.roof);
      for (const part of p.parts) part.destroy();
    }
    this.placed = [];
    this.swaying = [];
    this.lastView = '';
  }

  build(map: RegionMap): void {
    this.clear();
    for (const piece of map.decor ?? []) {
      const def = DECOR_BY_ID[piece.id];
      if (def) this.placed.push(this.place(piece, def));
    }
    this.swaying = this.placed.filter((p) => SWAYS.has(p.piece.id));
  }

  private place(piece: DecorPiece, def: DecorDef): PlacedPiece {
    const key = this.texture(def);
    const w = def.dw * TILE_SIZE;
    const h = def.dh * TILE_SIZE;
    const left = (piece.x + def.w / 2) * TILE_SIZE - w / 2;
    const bottom = (piece.y + 1) * TILE_SIZE;
    const top = bottom - h;
    const depth =
      def.layer === 'flat' ? FLAT_DEPTH : sortDepth(piece.y, def.layer === 'cover' ? SORT_ORDER.cover : SORT_ORDER.piece);
    const parts: Phaser.GameObjects.Image[] = [];
    let roof: Phaser.GameObjects.Image | null = null;
    if (def.dh > def.h) {
      roof = this.scene.add.image(left, top, key, 'roof').setOrigin(0, 0).setDepth(depth);
      parts.push(roof, this.scene.add.image(left, bottom - def.h * TILE_SIZE, key, 'foot').setOrigin(0, 0).setDepth(depth));
    } else {
      // Plants turn around their foot
      const foot = SWAYS.has(def.id);
      parts.push(
        this.scene.add
          .image(left + w / 2, foot ? bottom : top + h / 2, key)
          .setOrigin(0.5, foot ? 1 : 0.5)
          .setAngle((piece.rot ?? 0) * 90)
          .setDepth(depth)
      );
    }
    return { piece, left, top, right: left + w, bottom, parts, roof, faded: false };
  }

  /** One texture per kind of piece: the code drawing, replaced by its PNG when there is one. */
  private texture(def: DecorDef): string {
    const key = `decor-${def.id}`;
    if (this.scene.textures.exists(key)) return key;
    const w = def.dw * TILE_SIZE;
    const h = def.dh * TILE_SIZE;
    const tex = this.scene.textures.createCanvas(key, w, h);
    if (!tex) return key;
    const roofH = h - def.h * TILE_SIZE;
    if (roofH > 0) {
      tex.add('roof', 0, 0, 0, w, roofH);
      tex.add('foot', 0, 0, roofH, w, h - roofH);
    }
    const drawing = drawDecor(def.id);
    if (drawing) {
      const small = document.createElement('canvas');
      small.width = drawing.width;
      small.height = drawing.height;
      small.getContext('2d')?.putImageData(new ImageData(new Uint8ClampedArray(drawing.data), drawing.width, drawing.height), 0, 0);
      tex.context.imageSmoothingEnabled = false;
      tex.context.drawImage(small, 0, 0, w, h);
      tex.refresh();
    }
    if (hasArt({ type: 'tiles', id: def.id })) {
      const img = new Image();
      img.onload = () => {
        // The game may have been closed while the picture was loading
        if (this.scene.textures?.exists(key)) this.paintPicture(tex, img, def, w, h);
      };
      img.src = artUrl('tiles', def.id);
    }
    return key;
  }

  /** Puts the picture (without its empty border) in the box, standing on the bottom line. */
  private paintPicture(tex: Phaser.Textures.CanvasTexture, img: HTMLImageElement, def: DecorDef, w: number, h: number): void {
    const probe = document.createElement('canvas');
    probe.width = img.naturalWidth;
    probe.height = img.naturalHeight;
    const pctx = probe.getContext('2d');
    if (!pctx || !probe.width || !probe.height) return;
    pctx.drawImage(img, 0, 0);
    const fit = fitPicture(pctx.getImageData(0, 0, probe.width, probe.height), def, w, h);
    if (!fit) return;
    const ctx = tex.context;
    ctx.clearRect(0, 0, w, h);
    ctx.imageSmoothingEnabled = fit.dw < fit.sw;
    ctx.drawImage(probe, fit.sx, fit.sy, fit.sw, fit.sh, fit.dx, fit.dy, fit.dw, fit.dh);
    tex.refresh();
  }

  /** Phase 30: wind on the grass and the flowers of the screen. */
  sway(time: number): void {
    const step = Math.floor(time / SWAY_STEP_MS);
    if (step === this.swayStep) return;
    this.swayStep = step;
    for (const { piece, parts } of this.swaying) {
      if (parts[0].visible) parts[0].setAngle(Math.round(Math.sin(step * 0.32 + piece.x * 0.7 + piece.y * 0.4) * 2) * SWAY_DEG);
    }
  }

  /** Hides the pieces outside the screen. */
  cull(cam: Phaser.Cameras.Scene2D.Camera): void {
    if (!this.placed.length) return;
    const x = Math.floor(cam.scrollX / (CULL_MARGIN / 2));
    const y = Math.floor(cam.scrollY / (CULL_MARGIN / 2));
    const view = `${x},${y}`;
    if (view === this.lastView) return;
    this.lastView = view;
    const left = cam.scrollX - CULL_MARGIN;
    const top = cam.scrollY - CULL_MARGIN;
    const right = cam.scrollX + GAME_VIEW_WIDTH + CULL_MARGIN;
    const bottom = cam.scrollY + GAME_VIEW_HEIGHT + CULL_MARGIN;
    for (const p of this.placed) {
      const seen = p.right > left && p.left < right && p.bottom > top && p.top < bottom;
      for (const part of p.parts) part.setVisible(seen);
    }
  }

  /** The top of a piece turns see-through while a player is behind it. */
  fadeFor(players: Array<{ x: number; y: number }>, instant: boolean): void {
    for (const p of this.placed) {
      if (!p.roof) continue;
      const faded = players.some((pl) => {
        const cx = (pl.x + 0.5) * TILE_SIZE;
        return pl.y < p.piece.y && cx > p.left && cx < p.right && (pl.y + 1) * TILE_SIZE > p.top;
      });
      if (faded === p.faded) continue;
      p.faded = faded;
      const alpha = faded ? BEHIND_ALPHA : 1;
      this.scene.tweens.killTweensOf(p.roof);
      if (instant) p.roof.setAlpha(alpha);
      else this.scene.tweens.add({ targets: p.roof, alpha, duration: FADE_MS });
    }
  }

  /** Is this square under a standing piece (a portal in a doorway)? */
  covers(x: number, y: number): boolean {
    return this.placed.some(({ piece }) => {
      const def = DECOR_BY_ID[piece.id];
      return def.layer !== 'flat' && x >= piece.x && x < piece.x + def.w && y <= piece.y && y > piece.y - def.h;
    });
  }
}
