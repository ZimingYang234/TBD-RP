// Phase 30: rain, fog, leaves, snow and sparks over the camera.
import Phaser from 'phaser';
import { GAME_VIEW_HEIGHT, GAME_VIEW_WIDTH, weatherAt, type RegionMap, type WeatherId } from '@tbd/shared';
import type { GraphicsQuality } from '../ui/quality';
import { radialTexture } from './fires';
import { SKY_DEPTH } from './skyLayer';

/** Under the dark of the night, so it does not shine. Sparks are lights: over it. */
const WEATHER_DEPTH = SKY_DEPTH - 1;
const SPARK_DEPTH = SKY_DEPTH + 1.5;
const CHECK_MS = 1000;
/** One weather goes away before the next one comes. */
const FADE_MS = 2500;

type Moving = Exclude<WeatherId, 'none'>;

interface Kind {
  /** Pieces on the screen in high quality (medium has fewer). */
  count: number;
  /** px per second. */
  vx: [number, number];
  vy: [number, number];
  /** How far they swing to the sides, px. */
  swing: number;
  alpha: [number, number];
  scale: [number, number];
  /** Space around the screen where they are not seen, px. */
  margin: number;
  /** Colour over the whole screen. */
  veil?: [number, number];
}

const KINDS: Record<Moving, Kind> = {
  rain: { count: 110, vx: [-190, -190], vy: [1050, 1350], swing: 0, alpha: [0.3, 0.55], scale: [0.8, 1.2], margin: 40, veil: [0x1c2a44, 0.14] },
  fog: { count: 18, vx: [8, 26], vy: [-3, 3], swing: 30, alpha: [0.35, 0.6], scale: [1, 1.5], margin: 480, veil: [0xc9d3dc, 0.2] },
  leaves: { count: 26, vx: [-60, -25], vy: [45, 85], swing: 34, alpha: [0.8, 1], scale: [1.1, 1.7], margin: 40 },
  snow: { count: 80, vx: [-25, 15], vy: [50, 110], swing: 16, alpha: [0.6, 0.95], scale: [0.5, 1.3], margin: 30 },
  sparks: { count: 34, vx: [-14, 22], vy: [-75, -35], swing: 14, alpha: [0.5, 1], scale: [0.5, 1.2], margin: 30 },
};
const MEDIUM_SHARE = 0.55;
const LEAF_COLORS = ['#d9822b', '#c4562a', '#e0b13c', '#8a9a3a'];

interface Particle {
  image: Phaser.GameObjects.Image;
  x: number;
  y: number;
  vx: number;
  vy: number;
  alpha: number;
  phase: number;
}

const between = ([a, b]: [number, number]): number => a + Math.random() * (b - a);
const wrap = (v: number, size: number): number => ((v % size) + size) % size;

export class WeatherLayer {
  private map: RegionMap | null = null;
  private quality: GraphicsQuality = 'low';
  private now: WeatherId = 'none';
  private next: WeatherId = 'none';
  private level = 1;
  private checkedAt = 0;
  private particles: Particle[] = [];
  private veil: Phaser.GameObjects.Rectangle | null = null;

  constructor(private readonly scene: Phaser.Scene) {}

  clear(): void {
    this.empty();
    this.map = null;
    this.now = 'none';
    this.next = 'none';
  }

  private empty(): void {
    for (const p of this.particles) p.image.destroy();
    this.particles = [];
    this.veil?.destroy();
    this.veil = null;
  }

  build(map: RegionMap, quality: GraphicsQuality, now: number): void {
    this.clear();
    if (quality === 'low' || !map.weather?.length) return;
    this.map = map;
    this.quality = quality;
    this.checkedAt = 0;
    this.level = 1;
    this.next = weatherAt(map, now);
    this.start(this.next);
  }

  private start(weather: WeatherId): void {
    this.empty();
    this.now = weather;
    if (weather === 'none') return;
    const kind = KINDS[weather];
    if (kind.veil) {
      this.veil = this.scene.add
        .rectangle(0, 0, GAME_VIEW_WIDTH, GAME_VIEW_HEIGHT, kind.veil[0])
        .setOrigin(0, 0)
        .setScrollFactor(0)
        .setDepth(WEATHER_DEPTH - 0.1)
        .setAlpha(0);
    }
    const count = Math.round(kind.count * (this.quality === 'high' ? 1 : MEDIUM_SHARE));
    for (let i = 0; i < count; i++) {
      const image = this.scene.add
        .image(0, 0, this.texture(weather, i))
        .setScrollFactor(0)
        .setDepth(weather === 'sparks' ? SPARK_DEPTH : WEATHER_DEPTH)
        .setAlpha(0);
      const scale = between(kind.scale);
      if (weather === 'fog') image.setDisplaySize(760 * scale, 330 * scale);
      else image.setScale(scale);
      if (weather === 'sparks') image.setBlendMode(Phaser.BlendModes.ADD);
      this.particles.push({
        image,
        x: Math.random() * (GAME_VIEW_WIDTH + kind.margin * 2),
        y: Math.random() * (GAME_VIEW_HEIGHT + kind.margin * 2),
        vx: between(kind.vx),
        vy: between(kind.vy),
        alpha: between(kind.alpha),
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  private texture(weather: Moving, index: number): string {
    if (weather === 'fog') {
      return radialTexture(this.scene, 'weather-fog', [
        [0, 'rgba(226, 233, 240, 0.9)'],
        [0.5, 'rgba(214, 222, 230, 0.42)'],
        [1, 'rgba(205, 214, 224, 0)'],
      ], 64);
    }
    if (weather === 'sparks') {
      return radialTexture(this.scene, 'weather-spark', [
        [0, 'rgba(255, 238, 180, 1)'],
        [0.3, 'rgba(255, 160, 60, 0.9)'],
        [1, 'rgba(255, 90, 20, 0)'],
      ], 14);
    }
    const leaf = index % LEAF_COLORS.length;
    const key = weather === 'leaves' ? `weather-leaf-${leaf}` : `weather-${weather}`;
    if (this.scene.textures.exists(key)) return key;
    const [w, h] = weather === 'rain' ? [8, 30] : weather === 'snow' ? [8, 8] : [12, 8];
    const tex = this.scene.textures.createCanvas(key, w, h);
    if (!tex) return key;
    const ctx = tex.context;
    if (weather === 'rain') {
      ctx.strokeStyle = '#cfe4ff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(w - 2, 0);
      ctx.lineTo(2, h);
      ctx.stroke();
    } else if (weather === 'snow') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(2, 0, 4, 8);
      ctx.fillRect(0, 2, 8, 4);
    } else {
      ctx.fillStyle = LEAF_COLORS[leaf];
      ctx.fillRect(2, 2, 8, 4);
      ctx.fillRect(4, 0, 4, 8);
      ctx.fillStyle = 'rgba(60, 30, 10, 0.55)';
      ctx.fillRect(0, 4, 10, 1);
    }
    tex.refresh();
    return key;
  }

  update(time: number, delta: number, now: number, cam: Phaser.Cameras.Scene2D.Camera): void {
    if (!this.map) return;
    if (!this.checkedAt || time - this.checkedAt >= CHECK_MS) {
      this.checkedAt = time || 1;
      this.next = weatherAt(this.map, now);
    }
    if (this.next !== this.now) {
      this.level -= delta / FADE_MS;
      if (this.level <= 0 || this.now === 'none') {
        this.level = 0;
        this.start(this.next);
      }
    } else if (this.level < 1) this.level = Math.min(1, this.level + delta / FADE_MS);
    if (this.now === 'none') return;

    const kind = KINDS[this.now];
    const w = GAME_VIEW_WIDTH + kind.margin * 2;
    const h = GAME_VIEW_HEIGHT + kind.margin * 2;
    const dt = Math.min(delta, 100) / 1000;
    const level = Math.max(0, this.level);
    if (kind.veil) this.veil?.setAlpha(kind.veil[1] * level);
    for (const p of this.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      const wave = Math.sin(time / 900 + p.phase);
      // They stay in their place of the world when the camera moves
      p.image.setPosition(wrap(p.x + wave * kind.swing - cam.scrollX, w) - kind.margin, wrap(p.y - cam.scrollY, h) - kind.margin);
      if (this.now === 'leaves') p.image.setAngle(wave * 70);
      const twinkle = this.now === 'sparks' ? 0.6 + 0.4 * Math.sin(time / 130 + p.phase * 3) : 1;
      p.image.setAlpha(p.alpha * level * twinkle);
    }
  }
}
