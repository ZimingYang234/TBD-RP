// Phase 30: ripples on the water squares of the screen (the water itself is baked in the map).
import Phaser from 'phaser';
import { THEME_PALETTES, TILE_SIZE, hash2D, type RegionMap } from '@tbd/shared';
import { VIEW_HEIGHT, VIEW_WIDTH } from './view';
import type { GraphicsQuality } from '../ui/quality';

/** Over the baked ground, under its shadows. */
const WATER_DEPTH = 1.2;
const FRAMES = 4;
const FRAME_MS = 260;
const W = 32;
const H = 14;
/** Part of the water squares that have a ripple. */
const SHARE: Record<GraphicsQuality, number> = { low: 0, medium: 0.35, high: 0.6 };

export class WaterLayer {
  private map: RegionMap | null = null;
  private share = 0;
  private key = '';
  private pool: Phaser.GameObjects.Image[] = [];
  private shown: Array<{ image: Phaser.GameObjects.Image; shift: number }> = [];
  private view = '';
  private step = -1;

  constructor(private readonly scene: Phaser.Scene) {}

  clear(): void {
    for (const image of this.pool) image.destroy();
    this.pool = [];
    this.shown = [];
    this.map = null;
    this.view = '';
    this.step = -1;
  }

  build(map: RegionMap, quality: GraphicsQuality): void {
    this.clear();
    this.share = SHARE[quality];
    if (this.share === 0 || !map.tiles.some((row) => row.includes('water'))) return;
    this.map = map;
    this.key = this.texture(map);
  }

  /** Two short waves that open and close. */
  private texture(map: RegionMap): string {
    const key = `ripple-${map.theme}`;
    if (this.scene.textures.exists(key)) return key;
    const tex = this.scene.textures.createCanvas(key, W * FRAMES, H);
    if (!tex) return key;
    const color = (THEME_PALETTES[map.theme] ?? THEME_PALETTES.verdant).waterHighlight;
    tex.context.fillStyle = `#${color.toString(16).padStart(6, '0')}`;
    for (let f = 0; f < FRAMES; f++) {
      const long = 8 + f * 5;
      tex.context.globalAlpha = [0.75, 0.95, 0.65, 0.3][f];
      tex.context.fillRect(f * W + (W - long) / 2 - 1, 2, long, 2);
      tex.context.fillRect(f * W + (W - long * 0.6) / 2 + 3, 9, long * 0.6, 2);
      tex.add(f, 0, f * W, 0, W, H);
    }
    tex.refresh();
    return key;
  }

  update(time: number, cam: Phaser.Cameras.Scene2D.Camera): void {
    if (!this.map) return;
    const x0 = Math.floor(cam.scrollX / TILE_SIZE);
    const y0 = Math.floor(cam.scrollY / TILE_SIZE);
    const view = `${x0},${y0}`;
    const moved = view !== this.view;
    if (moved) {
      this.view = view;
      this.place(this.map, x0, y0);
    }
    const step = Math.floor(time / FRAME_MS);
    if (step === this.step && !moved) return;
    this.step = step;
    for (const s of this.shown) s.image.setFrame((step + s.shift) % FRAMES);
  }

  private place(map: RegionMap, x0: number, y0: number): void {
    this.shown = [];
    let used = 0;
    for (let y = Math.max(0, y0); y <= Math.min(map.height - 1, y0 + VIEW_HEIGHT / TILE_SIZE + 1); y++) {
      for (let x = Math.max(0, x0); x <= Math.min(map.width - 1, x0 + VIEW_WIDTH / TILE_SIZE + 1); x++) {
        if (map.tiles[y][x] !== 'water') continue;
        const rnd = hash2D(x * 3 + 1, y * 5 + 2);
        if (rnd > this.share) continue;
        let image = this.pool[used];
        if (!image) {
          image = this.scene.add.image(0, 0, this.key, 0).setDepth(WATER_DEPTH);
          this.pool.push(image);
        }
        used += 1;
        const side = hash2D(y + 11, x + 7);
        image.setPosition(Math.round((x + 0.4 + side * 0.2) * TILE_SIZE), Math.round((y + 0.3 + ((side * 7) % 1) * 0.4) * TILE_SIZE)).setVisible(true);
        this.shown.push({ image, shift: Math.floor(side * FRAMES * 5) });
      }
    }
    for (let i = used; i < this.pool.length; i++) this.pool[i].setVisible(false);
  }
}
