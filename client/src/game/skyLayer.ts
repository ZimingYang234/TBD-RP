// Phase 30: day and night over the map, and the light of lamps, torches and campfires.
import Phaser from 'phaser';
import { TILE_SIZE, skyLight, type RegionMap, type SkyLight } from '@tbd/shared';
import { VIEW_HEIGHT, VIEW_WIDTH } from './view';
import { SORT_ORDER, sortDepth } from './decorLayer';
import { firesOf, radialTexture, type Fire } from './fires';

/** Over everything that stands on the map (names and buttons are not on the canvas). */
export const SKY_DEPTH = 28;
/** The dark is drawn this many times smaller than the screen: it is soft anyway, and cheap. */
const SHRINK = 8;
const DARK_KEY = 'sky-dark';
/** Phase 34: the dark stays on the map and is drawn again when the camera is this far (px), not on every frame. */
const DARK_STEP = TILE_SIZE;
const darkWidth = (): number => VIEW_WIDTH + DARK_STEP;
const darkHeight = (): number => VIEW_HEIGHT + DARK_STEP;
/** Radius in squares of the hole a lamp makes in the dark, and of the one around a player. */
const LAMP_REACH = 3.6;
const PLAYER_REACH = 2.6;
const PLAYER_SHINE = 0.45;
const GLOW_REACH = 2.8;
const GLOW_ALPHA = 0.5;
const FLAME_REACH = 0.8;
/** The light of the sky is worked out this often, and flames change this often. */
const LIGHT_MS = 250;
const FLICKER_MS = 110;

interface FireSprite {
  fire: Fire;
  /** Warm light around it (at night). */
  glow: Phaser.GameObjects.Image | null;
  /** The flame itself, day and night. */
  flame: Phaser.GameObjects.Image | null;
}

export class SkyLayer {
  private map: RegionMap | null = null;
  private dark: Phaser.GameObjects.Image | null = null;
  private spot: HTMLCanvasElement | null = null;
  private fires: FireSprite[] = [];
  private light: SkyLight | null = null;
  private color = '';
  private lightAt = 0;
  private flickerAt = 0;
  /** What the dark was drawn with: it is only drawn again when one of them changes. */
  private drawn = { color: '', x: 0, y: 0, players: 0 };

  constructor(private readonly scene: Phaser.Scene) {}

  clear(): void {
    this.dark?.destroy();
    this.dark = null;
    for (const f of this.fires) {
      f.glow?.destroy();
      f.flame?.destroy();
    }
    this.fires = [];
    this.map = null;
    this.light = null;
    this.lightAt = 0;
    this.drawn.color = '';
  }

  build(map: RegionMap, now: number, flicker: boolean): void {
    this.clear();
    this.map = map;
    const sky = skyLight(map, now) !== null;
    if (sky) this.dark = this.makeDark();
    const warm = radialTexture(this.scene, 'fire-glow', [
      [0, 'rgba(255, 186, 92, 0.75)'],
      [0.35, 'rgba(255, 150, 60, 0.32)'],
      [1, 'rgba(255, 130, 40, 0)'],
    ]);
    for (const fire of firesOf(map)) {
      const add = (reach: number, depth: number): Phaser.GameObjects.Image =>
        this.scene.add
          .image(fire.x, fire.y, warm)
          .setDisplaySize(TILE_SIZE * reach * 2, TILE_SIZE * reach * 2)
          .setBlendMode(Phaser.BlendModes.ADD)
          .setDepth(depth)
          .setVisible(false);
      this.fires.push({
        fire,
        glow: sky ? add(GLOW_REACH, SKY_DEPTH + 1) : null,
        flame: flicker && fire.flame ? add(FLAME_REACH, sortDepth(fire.piece.y, SORT_ORDER.piece + 0.05)) : null,
      });
    }
  }

  private makeDark(): Phaser.GameObjects.Image | null {
    const { textures } = this.scene;
    const [w, h] = [darkWidth() / SHRINK, darkHeight() / SHRINK];
    if (textures.exists(DARK_KEY) && (textures.get(DARK_KEY).source[0].width !== w || textures.get(DARK_KEY).source[0].height !== h)) textures.remove(DARK_KEY);
    if (!textures.exists(DARK_KEY)) {
      const tex = textures.createCanvas(DARK_KEY, w, h);
      // Smooth when it is made big again (the rest of the game is pixelated)
      tex?.setFilter(Phaser.Textures.FilterMode.LINEAR);
    }
    if (!this.spot) {
      this.spot = document.createElement('canvas');
      this.spot.width = 64;
      this.spot.height = 64;
      const ctx = this.spot.getContext('2d');
      if (ctx) {
        const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
        g.addColorStop(0, 'rgba(0, 0, 0, 1)');
        g.addColorStop(0.4, 'rgba(0, 0, 0, 0.7)');
        g.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 64, 64);
      }
    }
    return this.scene.add.image(0, 0, DARK_KEY).setOrigin(0, 0).setScale(SHRINK).setDepth(SKY_DEPTH).setVisible(false);
  }

  /** `players` in squares. */
  update(time: number, now: number, cam: Phaser.Cameras.Scene2D.Camera, players: Array<{ x: number; y: number }>): void {
    if (!this.map) return;
    if (!this.lightAt || time - this.lightAt >= LIGHT_MS) {
      this.lightAt = time || 1;
      this.light = skyLight(this.map, now);
      const l = this.light;
      this.color = l ? `rgba(${Math.round(l.r)}, ${Math.round(l.g)}, ${Math.round(l.b)}, ${l.alpha.toFixed(3)})` : '';
    }
    const lamps = this.light?.lamps ?? 0;
    const flickers = time - this.flickerAt >= FLICKER_MS;
    if (flickers) this.flickerAt = time;
    for (const f of this.fires) {
      const seen = this.onScreen(f.fire, cam, LAMP_REACH);
      f.glow?.setVisible(seen && lamps > 0.02);
      f.flame?.setVisible(seen);
      if (!seen) continue;
      if (f.flame && flickers) {
        const jump = Math.random();
        f.flame.setAlpha(0.35 + jump * 0.4).setDisplaySize(TILE_SIZE * FLAME_REACH * (1.7 + jump * 0.5), TILE_SIZE * FLAME_REACH * (1.8 + Math.random() * 0.6));
        f.glow?.setAlpha(GLOW_ALPHA * lamps * (0.86 + jump * 0.14));
      } else if (!f.flame) f.glow?.setAlpha(GLOW_ALPHA * lamps);
    }
    this.drawDark(cam, players);
  }

  private onScreen(at: { x: number; y: number }, cam: Phaser.Cameras.Scene2D.Camera, reach: number): boolean {
    const r = reach * TILE_SIZE;
    const x = at.x - cam.scrollX;
    const y = at.y - cam.scrollY;
    return x > -r && y > -r && x < VIEW_WIDTH + r && y < VIEW_HEIGHT + r;
  }

  private drawDark(cam: Phaser.Cameras.Scene2D.Camera, players: Array<{ x: number; y: number }>): void {
    const { dark, light, spot } = this;
    if (!dark || !light || !spot) return;
    dark.setVisible(light.alpha > 0.01);
    if (light.alpha <= 0.01) return;
    const { color, drawn } = this;
    const x = Math.floor(cam.scrollX / DARK_STEP) * DARK_STEP;
    const y = Math.floor(cam.scrollY / DARK_STEP) * DARK_STEP;
    let where = 0;
    for (const p of players) where = (where * 31 + p.x * 1009 + p.y) % 1e9;
    if (drawn.color === color && drawn.x === x && drawn.y === y && drawn.players === where) return;
    drawn.color = color;
    drawn.x = x;
    drawn.y = y;
    drawn.players = where;
    dark.setPosition(x, y);
    const tex = this.scene.textures.get(DARK_KEY) as Phaser.Textures.CanvasTexture;
    const ctx = tex.context;
    const w = tex.width;
    const h = tex.height;
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'destination-out';
    const hole = (px: number, py: number, reach: number, strength: number): void => {
      const r = (reach * TILE_SIZE) / SHRINK;
      ctx.globalAlpha = strength;
      ctx.drawImage(spot, (px - x) / SHRINK - r, (py - y) / SHRINK - r, r * 2, r * 2);
    };
    if (light.lamps > 0.02) {
      for (const { fire } of this.fires) if (this.onScreen(fire, cam, LAMP_REACH + DARK_STEP / TILE_SIZE)) hole(fire.x, fire.y, LAMP_REACH, light.lamps * 0.95);
      for (const p of players) hole((p.x + 0.5) * TILE_SIZE, (p.y + 0.5) * TILE_SIZE, PLAYER_REACH, light.lamps * PLAYER_SHINE);
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    tex.refresh();
  }
}
