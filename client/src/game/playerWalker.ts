// A player on the map: slides from square to square while its legs move, breathes, looks around, sits and celebrates.
import type Phaser from 'phaser';
import { MOVE_COOLDOWN_MS, TILE_SIZE, characterWalkArt, type Direction, type PublicPlayerState } from '@tbd/shared';
import { hasArt } from '../ui/art';
import { loadPicture, withTexture } from './pictures';

/** The picture has 3 columns and 4 rows of squares this big, with the feet on the same line in all of them. */
const FRAME_PX = 96;
const FEET_PX = 92;
const COLS = 3;
const ROWS = 4;
/** First frame (standing) of each way it can look; the two steps come after it. Left is right in the mirror. */
const LOOKING = { down: 0, side: 3, up: 6 } as const;
const SIT = 9;
const CHEER = 10;
const LOOK_AROUND = 11;
/** Step, standing, the other step, standing. */
const WALK_CYCLE = [1, 0, 2, 0];
/** How far it walks with each picture of the cycle. */
const STRIDE_PX = TILE_SIZE * 0.75;

/** A bit slower than the steps are sent, so it does not stop on every square. */
const STEP_MS = MOVE_COOLDOWN_MS + 12;
/** Farther than this it appears there (portals, coming back to life). */
const FAR_SQUARES = 3;
/** Between two steps of a held key the legs do not stop. */
const STOP_MS = 70;
const LOOK_EVERY_MS = 7000;
const LOOK_MS = 1400;
const SIT_AFTER_MS = 30000;
const BREATH_MS = 2200;
const BREATH = 0.022;
const BOB_PX = 2;
const CHEER_MS = 1300;
const CHEER_JUMPS = 2;
const CHEER_PX = 20;

/** World pixels from the middle of the square to the feet. */
const FEET_Y = TILE_SIZE * 0.36;
/** Name above the head: the pictures are one square and a half tall, the small helmet fits its square. */
const LABEL_Y = TILE_SIZE * 1.42;
const LABEL_Y_SMALL = TILE_SIZE * 0.6;

const middle = (square: number): number => square * TILE_SIZE + TILE_SIZE / 2;

export class PlayerWalker {
  /** Id of its picture: another class or race needs a new walker. */
  readonly artId: string;
  labelY: number;
  private image: Phaser.GameObjects.Image | null = null;
  private facing: Direction = 'down';
  private readonly way: Array<{ x: number; y: number }> = [];
  private walked = 0;
  private stillMs = STOP_MS;
  private cheerMs = 0;
  private cheerWaiting = false;

  constructor(
    scene: Phaser.Scene,
    /** Moves over the map. */
    private readonly outer: Phaser.GameObjects.Container,
    /** Only what belongs to the character (not the ring on the ground). */
    private readonly body: Phaser.GameObjects.Container,
    player: PublicPlayerState,
    drawHelmet: () => Phaser.GameObjects.GameObject,
    onLabelMoved: () => void
  ) {
    const art = characterWalkArt(player.playerClass, player.race);
    this.artId = art.id;
    this.labelY = hasArt(art) ? LABEL_Y : LABEL_Y_SMALL;
    const helmet = (): void => {
      if (!body.active) return;
      this.labelY = LABEL_Y_SMALL;
      body.add(drawHelmet());
      onLabelMoved();
    };
    if (!hasArt(art)) {
      helmet();
      return;
    }
    withTexture(scene, art, (key) => {
      if (!body.active) return;
      const texture = scene.textures.get(key);
      for (let i = 0; i < COLS * ROWS; i += 1) {
        if (!texture.has(String(i))) texture.add(String(i), 0, (i % COLS) * FRAME_PX, Math.floor(i / COLS) * FRAME_PX, FRAME_PX, FRAME_PX);
      }
      // The map draws its things smaller: this one keeps the pixels of its picture
      this.image = scene.add
        .image(0, FEET_Y / outer.scaleY, key, '0')
        .setOrigin(0.5, FEET_PX / FRAME_PX)
        .setScale(1 / outer.scaleX);
      body.add(this.image);
    });
    void loadPicture(art.type, art.id).then((img) => {
      if (!img) helmet();
    });
  }

  face(dir: Direction): void {
    this.facing = dir;
  }

  /** Walks to a square after the ones it still has to pass. */
  walkTo(x: number, y: number, calm: boolean): void {
    const last = this.way.at(-1) ?? { x: Math.floor(this.outer.x / TILE_SIZE), y: Math.floor(this.outer.y / TILE_SIZE) };
    if (Math.abs(x - last.x) + Math.abs(y - last.y) >= FAR_SQUARES) {
      this.jumpTo(x, y);
      return;
    }
    this.turn(x - last.x, y - last.y);
    if (calm) this.jumpTo(x, y);
    else this.way.push({ x, y });
  }

  jumpTo(x: number, y: number): void {
    this.way.length = 0;
    this.outer.setPosition(middle(x), middle(y));
  }

  /** Jumps with joy as soon as the map can be seen and it stands still. */
  cheer(): void {
    this.cheerWaiting = true;
  }

  /** The row it is drawn in: between two, the lower one. */
  row(): number {
    return Math.ceil(this.outer.y / TILE_SIZE - 0.5 - 0.01);
  }

  /** True when it moved. */
  update(delta: number, covered: boolean, calm: boolean): boolean {
    const moved = this.slide(delta);
    if (moved) {
      this.stillMs = 0;
      this.cheerMs = 0;
    } else {
      const before = this.stillMs;
      // Behind a window it finishes its step, but it does not get bored
      this.stillMs = covered ? Math.max(before, Math.min(before + delta, STOP_MS)) : before + delta;
      // The next walk starts with a step, and with the other foot
      if (before < STOP_MS && this.stillMs >= STOP_MS) this.walked = Math.ceil(this.walked / (STRIDE_PX * 2)) * STRIDE_PX * 2;
    }
    this.draw(delta, covered, calm);
    return moved;
  }

  private turn(dx: number, dy: number): void {
    if (dx) this.facing = dx < 0 ? 'left' : 'right';
    else if (dy) this.facing = dy < 0 ? 'up' : 'down';
  }

  private slide(delta: number): boolean {
    if (this.way.length === 0) return false;
    // It hurries when it is behind (a slow connection sends several steps at once)
    let left = (TILE_SIZE / STEP_MS) * delta * Math.max(1, this.way.length - 0.5);
    while (left > 0 && this.way.length > 0) {
      const to = { x: middle(this.way[0].x), y: middle(this.way[0].y) };
      const dx = to.x - this.outer.x;
      const dy = to.y - this.outer.y;
      const far = Math.hypot(dx, dy);
      this.turn(Math.round(dx), Math.round(dy));
      if (far <= left) {
        this.outer.setPosition(to.x, to.y);
        this.way.shift();
        this.walked += far;
        left -= far;
      } else {
        this.outer.setPosition(this.outer.x + (dx / far) * left, this.outer.y + (dy / far) * left);
        this.walked += left;
        left = 0;
      }
    }
    return true;
  }

  private draw(delta: number, covered: boolean, calm: boolean): void {
    const { body, image } = this;
    const side = this.facing === 'left' || this.facing === 'right';
    const standing = side ? LOOKING.side : this.facing === 'up' ? LOOKING.up : LOOKING.down;
    let frame: number = standing;
    let mirror = this.facing === 'left';
    let y = 0;
    let breath = 0;

    if (calm) {
      this.cheerWaiting = false;
    } else if (this.stillMs < STOP_MS) {
      const step = WALK_CYCLE[Math.floor(this.walked / STRIDE_PX) % WALK_CYCLE.length];
      frame = standing + step;
      if (!step) y = -BOB_PX;
    } else {
      if (this.cheerWaiting && !covered) {
        this.cheerWaiting = false;
        this.cheerMs = CHEER_MS;
        this.stillMs = STOP_MS;
      }
      if (this.cheerMs > 0) {
        if (!covered) this.cheerMs -= delta;
        const done = 1 - Math.max(0, this.cheerMs) / CHEER_MS;
        frame = CHEER;
        mirror = false;
        y = -Math.abs(Math.sin(done * Math.PI * CHEER_JUMPS)) * CHEER_PX;
      } else {
        const still = this.stillMs;
        breath = Math.sin((still / BREATH_MS) * Math.PI * 2) * BREATH;
        if (still > SIT_AFTER_MS) {
          frame = SIT;
          mirror = false;
        } else if (still > LOOK_EVERY_MS && still % LOOK_EVERY_MS < LOOK_MS) {
          frame = LOOK_AROUND;
          // One side, then the other
          mirror = Math.floor(still / LOOK_EVERY_MS) % 2 === 0;
        }
      }
    }

    body.y = y;
    if (!image) return;
    image.setFrame(String(frame)).setFlipX(mirror);
    image.scaleY = image.scaleX * (1 + breath);
  }
}
