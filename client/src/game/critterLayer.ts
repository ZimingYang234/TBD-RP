// Phase 30: birds, butterflies, rabbits and fireflies, and (Phase 42) the ones of the volcano. Only decoration: each screen has its own.
import Phaser from 'phaser';
import {
  ART_SIZE,
  CRITTER_ART,
  CRITTER_FEAR,
  GAME_VIEW_HEIGHT,
  GAME_VIEW_WIDTH,
  MAX_CRITTERS,
  TILE_SIZE,
  crittersAt,
  decorBlocked,
  isOpenGround,
  isRock,
  type CritterKind,
  type RegionMap,
  type TileType,
} from '@tbd/shared';
import type { GraphicsQuality } from '../ui/quality';
import { SORT_ORDER, sortDepth } from './decorLayer';
import { radialTexture } from './fires';
import type { MapAtlas } from './mapAtlas';
import { SKY_DEPTH } from './skyLayer';

/** Over trees and roofs. */
const FLYING_DEPTH = 12;
const FIREFLY_DEPTH = SKY_DEPTH + 1.2;
const COUNT: Record<GraphicsQuality, number> = { low: 0, medium: 5, high: MAX_CRITTERS };
/** They live around the screen: this many squares outside of it they move to another place. */
const HOME_MARGIN = 3;
const LEAVE_MARGIN = 6;
/** Never born this near to a player, in squares. */
const BIRTH_DISTANCE = CRITTER_FEAR + 2;
const FADE_MS = 500;
const HOP_MS = 230;
const RUN_MS = 110;
/** Squares a scared rabbit runs. */
const RUN_SQUARES = 6;
const FLY_AWAY_MS = 1300;

interface KindDef {
  /** Height of the picture in squares. */
  size: number;
  /** px per second when calm and when scared (the ones that fly around). */
  speed: number;
  flee: number;
  /** flap: flies around with wings. light: a small floating light. run: hops and runs away. peck: hops and flies away. */
  acts: 'flap' | 'light' | 'run' | 'peck';
  /** Phase 42: only walks on these, when the map has any. */
  home?: TileType[];
}
const KINDS: Record<CritterKind, KindDef> = {
  bird: { size: 0.55, speed: 0, flee: 330, acts: 'peck' },
  butterfly: { size: 0.42, speed: 34, flee: 190, acts: 'flap' },
  rabbit: { size: 0.62, speed: 0, flee: 0, acts: 'run' },
  firefly: { size: 0.36, speed: 22, flee: 210, acts: 'light' },
  fire_bat: { size: 0.6, speed: 70, flee: 240, acts: 'flap' },
  ember_fly: { size: 0.36, speed: 24, flee: 210, acts: 'light' },
  lava_lizard: { size: 0.55, speed: 0, flee: 0, acts: 'run', home: ['basalt', 'ash'] },
  ash_crow: { size: 0.58, speed: 0, flee: 330, acts: 'peck', home: ['ash'] },
};

interface Square {
  x: number;
  y: number;
}

interface Critter {
  kind: CritterKind;
  box: Phaser.GameObjects.Container;
  /** The picture: jumps and turns inside the box. */
  body: Phaser.GameObjects.Container;
  /** Feet, in px of the map. */
  x: number;
  y: number;
  /** One hop between two squares. */
  hop: { fromX: number; fromY: number; toX: number; toY: number; at: number; ms: number } | null;
  /** Squares left to run. */
  run: number;
  angle: number;
  waitUntil: number;
  scaredUntil: number;
  phase: number;
  alpha: number;
  leaving: boolean;
}

const squareOf = (c: Critter): Square => ({ x: Math.floor(c.x / TILE_SIZE), y: Math.floor((c.y - 1) / TILE_SIZE) });
const feet = (s: Square): Square => ({ x: (s.x + 0.5) * TILE_SIZE, y: (s.y + 0.85) * TILE_SIZE });
const apart = (a: Square, b: Square): number => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));

export class CritterLayer {
  private map: RegionMap | null = null;
  private atlas: MapAtlas | null = null;
  private blocked: ReadonlySet<string> = new Set();
  private count = 0;
  /** Ground types of the map. */
  private grounds: ReadonlySet<TileType> = new Set();
  private list: Critter[] = [];
  /** The next one is not born before this. */
  private bornAt = 0;

  constructor(private readonly scene: Phaser.Scene) {}

  clear(): void {
    for (const c of this.list) c.box.destroy();
    this.list = [];
    this.map = null;
  }

  build(map: RegionMap, quality: GraphicsQuality, atlas: MapAtlas): void {
    this.clear();
    this.atlas = atlas;
    this.count = COUNT[quality];
    if (this.count === 0 || map.interior) return;
    this.map = map;
    this.blocked = decorBlocked(map);
    this.grounds = new Set(map.tiles.flat());
    this.bornAt = 0;
  }

  /** `players` in squares. */
  update(time: number, delta: number, now: number, cam: Phaser.Cameras.Scene2D.Camera, players: Square[]): void {
    const map = this.map;
    if (!map) return;
    const kinds = crittersAt(map, now);
    const dt = Math.min(delta, 100);
    for (const c of this.list) {
      const at = squareOf(c);
      if (!kinds.includes(c.kind) || this.isFar(c, cam)) c.leaving = true;
      const near = players.find((p) => apart(p, at) <= CRITTER_FEAR);
      if (near && time >= c.scaredUntil) this.scare(c, near, time);
      const { acts } = KINDS[c.kind];
      if (acts === 'run') this.moveRunner(c, time, players);
      else if (acts === 'peck') this.moveBird(c, time, dt);
      else this.fly(c, time, dt);
      c.alpha = Math.max(0, Math.min(1, c.alpha + (c.leaving ? -dt : dt) / FADE_MS));
      this.show(c, time);
    }
    for (let i = this.list.length - 1; i >= 0; i--) {
      const c = this.list[i];
      if (!c.leaving || c.alpha > 0) continue;
      c.box.destroy();
      this.list.splice(i, 1);
    }
    if (kinds.length > 0 && this.list.length < this.count && time >= this.bornAt) {
      const first = this.bornAt === 0;
      do this.birth(kinds, time, cam, players);
      while (first && this.list.length < this.count && Math.random() < 0.95);
      this.bornAt = time + 1500 + Math.random() * 3500;
    }
  }

  private isFar(c: Critter, cam: Phaser.Cameras.Scene2D.Camera): boolean {
    const m = LEAVE_MARGIN * TILE_SIZE;
    const x = c.x - cam.scrollX;
    const y = c.y - cam.scrollY;
    return x < -m || y < -m || x > GAME_VIEW_WIDTH + m || y > GAME_VIEW_HEIGHT + m;
  }

  private free(kind: CritterKind, x: number, y: number): boolean {
    const tile = this.map?.tiles[y]?.[x];
    const home = KINDS[kind].home?.filter((t) => this.grounds.has(t));
    if (home?.length && !home.includes(tile!)) return false;
    return isOpenGround(tile) && !this.blocked.has(`${x},${y}`);
  }

  private birth(kinds: CritterKind[], time: number, cam: Phaser.Cameras.Scene2D.Camera, players: Square[]): void {
    const kind = kinds[Math.floor(Math.random() * kinds.length)];
    const cols = GAME_VIEW_WIDTH / TILE_SIZE + HOME_MARGIN * 2;
    const rows = GAME_VIEW_HEIGHT / TILE_SIZE + HOME_MARGIN * 2;
    for (let i = 0; i < 25; i++) {
      const at = {
        x: Math.floor(cam.scrollX / TILE_SIZE - HOME_MARGIN + Math.random() * cols),
        y: Math.floor(cam.scrollY / TILE_SIZE - HOME_MARGIN + Math.random() * rows),
      };
      if (!this.free(kind, at.x, at.y) || players.some((p) => apart(p, at) <= BIRTH_DISTANCE)) continue;
      const pos = feet(at);
      const body = this.scene.add.container(0, 0, [this.picture(kind)]);
      this.list.push({
        kind,
        box: this.scene.add.container(pos.x, pos.y, [body]),
        body,
        ...pos,
        hop: null,
        run: 0,
        angle: Math.random() * Math.PI * 2,
        waitUntil: time + 400 + Math.random() * 2500,
        scaredUntil: 0,
        phase: Math.random() * 1000,
        alpha: 0,
        leaving: false,
      });
      return;
    }
  }

  private picture(kind: CritterKind): Phaser.GameObjects.Image | Phaser.GameObjects.Text {
    const size = KINDS[kind].size * TILE_SIZE;
    if (kind !== 'firefly' && (kind !== 'ember_fly' || this.atlas?.critter(kind))) {
      const picture = this.atlas?.critter(kind);
      if (picture) return picture.setOrigin(0.5, 1).setScale(size / ART_SIZE);
      return this.scene.add.text(0, 0, CRITTER_ART[kind].emoji, { fontSize: `${Math.round(size * 0.85)}px`, resolution: 2 }).setOrigin(0.5, 1);
    }
    const key = radialTexture(this.scene, `critter-${kind}`, kind === 'firefly' ? [
      [0, 'rgba(250, 255, 190, 1)'],
      [0.25, 'rgba(214, 255, 110, 0.85)'],
      [1, 'rgba(160, 255, 60, 0)'],
    ] : [
      [0, 'rgba(255, 244, 200, 1)'],
      [0.25, 'rgba(255, 170, 60, 0.85)'],
      [1, 'rgba(255, 80, 20, 0)'],
    ], 24);
    return this.scene.add.image(0, 0, key).setDisplaySize(size, size).setBlendMode(Phaser.BlendModes.ADD);
  }

  private scare(c: Critter, from: Square, time: number): void {
    const p = feet(from);
    c.angle = Math.atan2(c.y - p.y, c.x - p.x) + (Math.random() - 0.5) * 0.6;
    c.waitUntil = 0;
    const { acts } = KINDS[c.kind];
    if (acts === 'run') {
      c.scaredUntil = time + 400;
      c.run = RUN_SQUARES;
    } else if (acts === 'peck') {
      // It flies away for good; another one comes later
      c.scaredUntil = Infinity;
      c.hop = null;
      c.phase = time;
      this.bornAt = Math.max(this.bornAt, time + 4000);
    } else c.scaredUntil = time + 900;
  }

  private startHop(c: Critter, to: Square, time: number, ms: number): void {
    const pos = feet(to);
    c.hop = { fromX: c.x, fromY: c.y, toX: pos.x, toY: pos.y, at: time, ms };
    if (Math.abs(pos.x - c.x) > 1) c.body.setScale(pos.x > c.x ? -1 : 1, 1);
  }

  /** Moves along the current hop. True while it lasts. */
  private hopping(c: Critter, time: number, height: number): boolean {
    if (!c.hop) return false;
    const t = Math.min(1, (time - c.hop.at) / c.hop.ms);
    c.x = c.hop.fromX + (c.hop.toX - c.hop.fromX) * t;
    c.y = c.hop.fromY + (c.hop.toY - c.hop.fromY) * t;
    c.body.y = -Math.sin(t * Math.PI) * height;
    if (t < 1) return true;
    c.hop = null;
    c.body.y = 0;
    return false;
  }

  /** Rabbits and lizards. */
  private moveRunner(c: Critter, time: number, players: Square[]): void {
    if (this.hopping(c, time, 9) || (c.run === 0 && time < c.waitUntil)) return;
    const at = squareOf(c);
    const next = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]
      .map(([dx, dy]) => ({ x: at.x + dx, y: at.y + dy }))
      // No squeezing between two corners
      .filter((s) => this.free(c.kind, s.x, s.y) && this.free(c.kind, s.x, at.y) && this.free(c.kind, at.x, s.y));
    if (c.run > 0) {
      c.run -= 1;
      const safe = (s: Square): number => Math.min(...players.map((p) => Math.hypot(p.x - s.x, p.y - s.y)));
      next.sort((a, b) => safe(b) - safe(a));
      if (next[0] && safe(next[0]) > safe(at)) this.startHop(c, next[0], time, RUN_MS);
      // Nowhere to run: into a hole
      else c.leaving = true;
      return;
    }
    const calm = next.filter((s) => players.every((p) => apart(p, s) > CRITTER_FEAR));
    if (calm.length > 0) this.startHop(c, calm[Math.floor(Math.random() * calm.length)], time, HOP_MS);
    // A few hops, then it stops to look around
    c.waitUntil = time + HOP_MS + (Math.random() < 0.55 ? 120 : 1500 + Math.random() * 3500);
  }

  private moveBird(c: Critter, time: number, dt: number): void {
    if (c.scaredUntil === Infinity) {
      const { flee } = KINDS[c.kind];
      c.x += (Math.cos(c.angle) * flee * dt) / 1000;
      // Always up, whichever way it goes
      c.y -= (flee * 0.8 * dt) / 1000;
      c.body.setScale(Math.cos(c.angle) > 0 ? -1 : 1, 0.8 + 0.25 * Math.sin(time / 35));
      if (time - c.phase > FLY_AWAY_MS) c.leaving = true;
      return;
    }
    if (this.hopping(c, time, 5) || time < c.waitUntil) return;
    if (Math.random() < 0.6) {
      // Pecks the ground
      c.body.setAngle(c.body.angle === 0 ? -22 * c.body.scaleX : 0);
      c.waitUntil = time + (c.body.angle === 0 ? 500 + Math.random() * 1800 : 160);
      return;
    }
    c.body.setAngle(0);
    const at = squareOf(c);
    const to = { x: at.x + Math.floor(Math.random() * 3) - 1, y: at.y + Math.floor(Math.random() * 3) - 1 };
    if (this.free(c.kind, to.x, to.y)) this.startHop(c, to, time, HOP_MS);
    c.waitUntil = time + 700 + Math.random() * 2500;
  }

  /** Butterflies, bats and the small lights: a slow way that turns all the time. */
  private fly(c: Critter, time: number, dt: number): void {
    const def = KINDS[c.kind];
    const scared = time < c.scaredUntil;
    if (!scared) c.angle += (Math.random() - 0.5) * 0.009 * dt;
    const speed = scared ? def.flee : def.speed;
    const x = c.x + (Math.cos(c.angle) * speed * dt) / 1000;
    const y = c.y + (Math.sin(c.angle) * speed * dt) / 1000;
    const tile = this.map?.tiles[Math.floor((y - 1) / TILE_SIZE)]?.[Math.floor(x / TILE_SIZE)];
    if (tile === undefined || (isRock(tile) && !scared)) c.angle += Math.PI / 2;
    else {
      c.x = x;
      c.y = y;
    }
    c.body.y = -TILE_SIZE * 0.45 + Math.sin((time + c.phase) / 260) * 5;
    if (def.acts === 'flap') {
      const wings = 0.45 + 0.55 * Math.abs(Math.sin((time + c.phase) / (scared ? 45 : 90)));
      c.body.setScale((Math.cos(c.angle) > 0 ? -1 : 1) * wings, 1);
    }
  }

  private show(c: Critter, time: number): void {
    c.box.setPosition(Math.round(c.x), Math.round(c.y));
    const { acts } = KINDS[c.kind];
    const flying = acts === 'flap' || c.scaredUntil === Infinity;
    c.box.setDepth(acts === 'light' ? FIREFLY_DEPTH : flying ? FLYING_DEPTH : sortDepth(squareOf(c).y, SORT_ORDER.creature - 0.1));
    const shine = acts === 'light' ? 0.35 + 0.65 * Math.max(0, Math.sin((time + c.phase * 6) / 700)) : 1;
    c.box.setAlpha(c.alpha * shine);
  }
}
