// Phase 27: decorations of the map (trees, houses, tents...) with depth.
// Phase 34: only the ones somebody can walk behind are sprites; the others are baked in the ground (decorPlan.ts).
import type Phaser from 'phaser';
import { DECOR_BY_ID, TILE_SIZE, type DecorPiece, type RegionMap } from '@tbd/shared';
import { VIEW_HEIGHT, VIEW_WIDTH } from './view';
import type { GraphicsQuality } from '../ui/quality';
import type { ChunkGrid } from './chunkGrid';
import { planDecor, type DecorPlan, type PlannedPart } from './decorPlan';
import type { MapAtlas } from './mapAtlas';

/** Flat pieces: over the baked ground, under every marker. */
const FLAT_DEPTH = 1.5;
const SORT_BASE = 10;
const SORT_STEP = 1e-4;
/** Pieces on the same line keep the order of the map (much less than any SORT_ORDER). */
const PIECE_STEP = 1e-10;
const BEHIND_ALPHA = 0.5;
const FADE_MS = 140;
/** Pieces this far outside the screen are not drawn. */
const CULL_MARGIN = TILE_SIZE;

/** Phase 30: plants that move in the wind: a few steps, each one this long and this many degrees. */
const SWAYS: ReadonlySet<string> = new Set(['tall_grass']);
const SWAY_STEP_MS = 170;
const SWAY_DEG = 2.5;

/** Who is in front when two things stand on the same line (always less than one pixel). */
export const SORT_ORDER = { piece: 0, portal: 0.1, creature: 0.5, friend: 0.6, me: 0.7, cover: 0.9 } as const;

/** Depth of something standing on the bottom line of a row: the lower it stands, the closer it is. */
export function sortDepth(row: number, order: number): number {
  return SORT_BASE + ((row + 1) * TILE_SIZE + order) * SORT_STEP;
}

interface PieceSprite extends PlannedPart {
  image: Phaser.GameObjects.Image;
}

export class DecorLayer {
  private sprites: PieceSprite[] = [];
  private swaying: PieceSprite[] = [];
  private swayStep = -1;
  private viewX = NaN;
  private viewY = NaN;
  /** Pieces of the map that are not flat. */
  private standing: DecorPiece[] = [];
  /** The tops that cover each square ("x,y"), and the see-through ones. */
  private readonly roofs = new Map<string, PieceSprite[]>();
  private faded = new Set<PieceSprite>();

  constructor(private readonly scene: Phaser.Scene) {}

  clear(): void {
    for (const { image } of this.sprites) {
      this.scene.tweens.killTweensOf(image);
      image.destroy();
    }
    this.sprites = [];
    this.swaying = [];
    this.standing = [];
    this.roofs.clear();
    this.faded.clear();
    this.viewX = this.viewY = NaN;
  }

  /** Makes the sprites and returns what has to be baked. */
  build(map: RegionMap, quality: GraphicsQuality, atlas: MapAtlas, grid: ChunkGrid): DecorPlan {
    this.clear();
    const plan = planDecor(map, quality);
    this.standing = (map.decor ?? []).filter((p) => DECOR_BY_ID[p.id] && DECOR_BY_ID[p.id].layer !== 'flat');
    for (const { order, ...p } of plan.sprites) {
      const { layer, id } = p.def;
      const depth = layer === 'flat' ? FLAT_DEPTH : sortDepth(p.piece.y, layer === 'cover' ? SORT_ORDER.cover : SORT_ORDER.piece);
      // Plants turn around their foot
      const foot = SWAYS.has(id);
      const image = atlas
        .image(id, p.part, (p.left + p.right) / 2, foot ? p.bottom : (p.top + p.bottom) / 2)
        .setOrigin(0.5, foot ? 1 : 0.5)
        .setAngle((p.piece.rot ?? 0) * 90)
        .setDepth(depth + order * PIECE_STEP);
      const sprite = { ...p, image };
      this.sprites.push(sprite);
      if (p.part === 'roof') this.addRoof(sprite);
      grid.add((p.left + p.right) / 2, p.bottom, image);
    }
    this.swaying = this.sprites.filter((s) => SWAYS.has(s.def.id));
    return plan;
  }

  /** The squares where a player is hidden by this top. */
  private addRoof(sprite: PieceSprite): void {
    for (let y = Math.floor(sprite.top / TILE_SIZE); y < sprite.piece.y; y++) {
      for (let x = Math.floor(sprite.left / TILE_SIZE); x * TILE_SIZE < sprite.right; x++) {
        const middle = (x + 0.5) * TILE_SIZE;
        if (middle <= sprite.left || middle >= sprite.right) continue;
        const key = `${x},${y}`;
        const here = this.roofs.get(key);
        if (here) here.push(sprite);
        else this.roofs.set(key, [sprite]);
      }
    }
  }

  /** Phase 30: wind on the plants of the screen. */
  sway(time: number): void {
    const step = Math.floor(time / SWAY_STEP_MS);
    if (step === this.swayStep) return;
    this.swayStep = step;
    for (const { piece, image } of this.swaying) {
      if (image.displayList && image.visible) image.setAngle(Math.round(Math.sin(step * 0.32 + piece.x * 0.7 + piece.y * 0.4) * 2) * SWAY_DEG);
    }
  }

  /** Hides the pieces outside the screen (the far ones are already out, see ChunkGrid). */
  cull(cam: Phaser.Cameras.Scene2D.Camera): void {
    const x = Math.floor(cam.scrollX / (CULL_MARGIN / 2));
    const y = Math.floor(cam.scrollY / (CULL_MARGIN / 2));
    if (x === this.viewX && y === this.viewY) return;
    this.viewX = x;
    this.viewY = y;
    const left = cam.scrollX - CULL_MARGIN;
    const top = cam.scrollY - CULL_MARGIN;
    const right = cam.scrollX + VIEW_WIDTH + CULL_MARGIN;
    const bottom = cam.scrollY + VIEW_HEIGHT + CULL_MARGIN;
    for (const s of this.sprites) {
      if (s.image.displayList) s.image.setVisible(s.right > left && s.left < right && s.bottom > top && s.top < bottom);
    }
  }

  /** The top of a piece turns see-through while a player is behind it. */
  fadeFor(players: Array<{ x: number; y: number }>, instant: boolean): void {
    const now = new Set<PieceSprite>();
    for (const p of players) for (const s of this.roofs.get(`${p.x},${p.y}`) ?? []) now.add(s);
    for (const s of now) if (!this.faded.has(s)) this.fade(s.image, BEHIND_ALPHA, instant);
    for (const s of this.faded) if (!now.has(s)) this.fade(s.image, 1, instant);
    this.faded = now;
  }

  private fade(image: Phaser.GameObjects.Image, alpha: number, instant: boolean): void {
    this.scene.tweens.killTweensOf(image);
    if (instant) image.setAlpha(alpha);
    else this.scene.tweens.add({ targets: image, alpha, duration: FADE_MS });
  }

  /** Is this square under a standing piece (a portal in a doorway)? */
  covers(x: number, y: number): boolean {
    return this.standing.some((piece) => {
      const def = DECOR_BY_ID[piece.id];
      return x >= piece.x && x < piece.x + def.w && y <= piece.y && y > piece.y - def.h;
    });
  }
}
