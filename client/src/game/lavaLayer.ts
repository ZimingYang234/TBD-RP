// Phase 41: the lava of the screen glows slowly and small bubbles pop on it; the cracked floor glows a little with it.
import Phaser from 'phaser';
import { TILE_SIZE, hash2D, type RegionMap } from '@tbd/shared';
import { VIEW_HEIGHT, VIEW_WIDTH } from './view';
import type { GraphicsQuality } from '../ui/quality';

/** Over the baked ground and the ripples, under the shadows. */
const GLOW_DEPTH = 1.21;
const BUBBLE_DEPTH = 1.22;
const GLOW_KEY = 'lava-glow';
const BUBBLE_KEY = 'lava-bubble';
const GLOW_PX = 64;
const BUBBLE_PX = 20;
/** Growing twice, then the ring it leaves. */
const BUBBLE_FRAMES = 4;
const FRAME_MS = 130;
/** How often the light changes, and how long one slow pulse takes. */
const TICK_MS = 80;
const PULSE_MS = 3200;
/** Frames between two bubbles of the same square. */
const REST_FRAMES = 26;
/** Part of the lava squares with bubbles. */
const SHARE: Record<GraphicsQuality, number> = { low: 0, medium: 0.3, high: 0.6 };
const LIGHT = { lava: { min: 0.1, max: 0.42 }, cracked_glow: { min: 0.03, max: 0.2 } };

interface Glow {
  image: Phaser.GameObjects.Image;
  light: { min: number; max: number };
  shift: number;
}

export class LavaLayer {
  private map: RegionMap | null = null;
  private share = 0;
  private glowPool: Phaser.GameObjects.Image[] = [];
  private bubblePool: Phaser.GameObjects.Image[] = [];
  private glows: Glow[] = [];
  private bubbles: Array<{ image: Phaser.GameObjects.Image; shift: number }> = [];
  private view = '';
  private tick = -1;

  constructor(private readonly scene: Phaser.Scene) {}

  clear(): void {
    for (const image of [...this.glowPool, ...this.bubblePool]) image.destroy();
    this.glowPool = [];
    this.bubblePool = [];
    this.glows = [];
    this.bubbles = [];
    this.map = null;
    this.view = '';
    this.tick = -1;
  }

  build(map: RegionMap, quality: GraphicsQuality): void {
    this.clear();
    this.share = SHARE[quality];
    if (this.share === 0 || !map.tiles.some((row) => row.includes('lava') || row.includes('cracked_glow'))) return;
    this.map = map;
    this.drawTextures();
  }

  private drawTextures(): void {
    const { textures } = this.scene;
    if (!textures.exists(GLOW_KEY)) {
      const tex = textures.createCanvas(GLOW_KEY, GLOW_PX, GLOW_PX);
      if (tex) {
        const half = GLOW_PX / 2;
        const light = tex.context.createRadialGradient(half, half, 0, half, half, half);
        light.addColorStop(0, 'rgba(255, 170, 60, 1)');
        light.addColorStop(0.5, 'rgba(255, 120, 30, 0.55)');
        light.addColorStop(1, 'rgba(255, 90, 20, 0)');
        tex.context.fillStyle = light;
        tex.context.fillRect(0, 0, GLOW_PX, GLOW_PX);
        tex.refresh();
      }
    }
    if (textures.exists(BUBBLE_KEY)) return;
    const tex = textures.createCanvas(BUBBLE_KEY, BUBBLE_PX * BUBBLE_FRAMES, BUBBLE_PX);
    if (!tex) return;
    const ctx = tex.context;
    const circle = (frame: number, radius: number): void => {
      ctx.beginPath();
      ctx.arc((frame + 0.5) * BUBBLE_PX, BUBBLE_PX / 2, radius, 0, Math.PI * 2);
    };
    [3, 5, 7].forEach((radius, f) => {
      ctx.fillStyle = '#a8371a';
      circle(f, radius + 1.5);
      ctx.fill();
      ctx.fillStyle = '#ffd25a';
      circle(f, radius);
      ctx.fill();
      ctx.fillStyle = '#fff6d0';
      ctx.fillRect((f + 0.5) * BUBBLE_PX - radius * 0.5, BUBBLE_PX / 2 - radius * 0.5, 2, 2);
    });
    ctx.strokeStyle = 'rgba(255, 210, 90, 0.7)';
    ctx.lineWidth = 2;
    circle(3, 8);
    ctx.stroke();
    for (let f = 0; f < BUBBLE_FRAMES; f++) tex.add(f, 0, f * BUBBLE_PX, 0, BUBBLE_PX, BUBBLE_PX);
    tex.refresh();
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
    const tick = Math.floor(time / TICK_MS);
    if (tick === this.tick && !moved) return;
    this.tick = tick;
    for (const { image, light, shift } of this.glows) {
      const wave = 0.5 + 0.5 * Math.sin((time / PULSE_MS) * Math.PI * 2 + shift);
      image.setAlpha(light.min + (light.max - light.min) * wave);
    }
    const step = Math.floor(time / FRAME_MS);
    for (const { image, shift } of this.bubbles) {
      const frame = (step + shift) % (BUBBLE_FRAMES + REST_FRAMES);
      image.setVisible(frame < BUBBLE_FRAMES);
      if (frame < BUBBLE_FRAMES) image.setFrame(frame);
    }
  }

  private place(map: RegionMap, x0: number, y0: number): void {
    this.glows = [];
    this.bubbles = [];
    for (let y = Math.max(0, y0 - 1); y <= Math.min(map.height - 1, y0 + VIEW_HEIGHT / TILE_SIZE + 1); y++) {
      for (let x = Math.max(0, x0 - 1); x <= Math.min(map.width - 1, x0 + VIEW_WIDTH / TILE_SIZE + 1); x++) {
        const tile = map.tiles[y][x];
        if (tile !== 'lava' && tile !== 'cracked_glow') continue;
        const cx = (x + 0.5) * TILE_SIZE;
        const cy = (y + 0.5) * TILE_SIZE;
        const glow = (this.glowPool[this.glows.length] ??= this.scene.add
          .image(0, 0, GLOW_KEY)
          .setDepth(GLOW_DEPTH)
          .setDisplaySize(TILE_SIZE * 1.7, TILE_SIZE * 1.7)
          .setBlendMode(Phaser.BlendModes.ADD));
        glow.setPosition(cx, cy).setVisible(true);
        // Neighbours are almost in step: the light moves over the lava in wide, slow waves
        this.glows.push({ image: glow, light: LIGHT[tile], shift: (x + y) * 0.12 });
        if (tile !== 'lava' || hash2D(x * 3 + 5, y * 5 + 9) > this.share) continue;
        const bubble = (this.bubblePool[this.bubbles.length] ??= this.scene.add.image(0, 0, BUBBLE_KEY, 0).setDepth(BUBBLE_DEPTH));
        const side = hash2D(y + 17, x + 3);
        bubble.setPosition(Math.round(cx + (side - 0.5) * TILE_SIZE * 0.6), Math.round(cy + (((side * 7) % 1) - 0.5) * TILE_SIZE * 0.6));
        this.bubbles.push({ image: bubble, shift: Math.floor(side * 997) });
      }
    }
    for (let i = this.glows.length; i < this.glowPool.length; i++) this.glowPool[i].setVisible(false);
    for (let i = this.bubbles.length; i < this.bubblePool.length; i++) this.bubblePool[i].setVisible(false);
  }
}
