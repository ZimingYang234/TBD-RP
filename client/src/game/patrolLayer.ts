// Phase 29: visible enemies that patrol the map (picture or emoji); the name shows on hover or tap.
import Phaser from 'phaser';
import { HUNT_PATROL, PATROL_CHASE_MS, PATROL_WALK_MS, TILE_SIZE, enemyEmoji, foeArts, type PatrolSpot } from '@tbd/shared';
import { withTexture } from './pictures';
import { HUNT_SIZE, foeGlow, slowBob } from './bigFoe';
import { SORT_ORDER, sortDepth } from './decorLayer';
import type { NpcHost } from './npcLayer';

/** Height of the leader's picture in squares; the others stand behind it, smaller. */
const LEADER_SIZE = 1.35;
const FRIEND_SIZE = 1;
const FRIEND_OFFSET = [
  { x: 0.62, y: -0.2 },
  { x: -0.62, y: -0.2 },
];
const LABEL_UP = 1.15;
/** Distance in squares from the middle of an enemy that still counts as pointing at it. */
const HOVER_REACH = 0.6;
const TAP_REACH = 1;
/** The name stays this long after a tap. */
const TAP_LABEL_MS = 2500;

interface PatrolSprite {
  container: Phaser.GameObjects.Container;
  alert: Phaser.GameObjects.Text;
  /** Phase 53: parts of a hunted monster that move on their own. */
  moving: Phaser.GameObjects.GameObject[];
  label: HTMLDivElement | null;
  spot: PatrolSpot;
  /** Who is drawn: another group needs another drawing. */
  group: string;
}

const centre = (tile: number): number => tile * TILE_SIZE + TILE_SIZE / 2;
const groupOf = (s: PatrolSpot): string => `${s.enemies.join('|')}${s.elite ? '*' : ''}`;

/** "Lobo Huargo x2 y Trasgo · Élite" */
function groupName(s: PatrolSpot): string {
  const names = [...new Set(s.enemies)].map((n) => {
    const count = s.enemies.filter((e) => e === n).length;
    return count > 1 ? `${n} x${count}` : n;
  });
  const last = names.pop() ?? '';
  return `${names.length ? `${names.join(', ')} y ${last}` : last}${s.elite ? ' · ⭐ Élite' : ''}`;
}

export class PatrolLayer {
  private readonly sprites = new Map<string, PatrolSprite>();
  private hovered: string | null = null;
  private tapped: { id: string; until: number } | null = null;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly host: NpcHost,
    /** No movement: low quality or reduced motion. */
    private readonly calm: () => boolean
  ) {}

  clear(): void {
    for (const s of this.sprites.values()) this.remove(s);
    this.sprites.clear();
  }

  /** The whole list: the ones that are not in it are gone. */
  sync(spots: PatrolSpot[]): void {
    const ids = new Set(spots.map((s) => s.id));
    for (const [id, s] of this.sprites) {
      if (ids.has(id)) continue;
      this.remove(s);
      this.sprites.delete(id);
    }
    this.moveAll(spots);
  }

  /** Only the ones that changed. */
  moveAll(spots: PatrolSpot[]): void {
    for (const spot of spots) {
      const had = this.sprites.get(spot.id);
      if (had && had.group === groupOf(spot)) {
        this.move(had, spot);
        continue;
      }
      if (had) this.remove(had);
      this.sprites.set(spot.id, this.create(spot));
    }
  }

  at(x: number, y: number): string | null {
    for (const [id, s] of this.sprites) if (s.spot.x === x && s.spot.y === y) return id;
    return null;
  }

  /** The enemy drawn at this point of the map. */
  private near(worldX: number, worldY: number, reach: number): string | null {
    let best: string | null = null;
    let bestDist = reach * TILE_SIZE;
    for (const [id, s] of this.sprites) {
      const d = Math.hypot(s.container.x - worldX, s.container.y - worldY);
      if (d <= bestDist) {
        best = id;
        bestDist = d;
      }
    }
    return best;
  }

  /** First tap on an enemy: shows who it is. The next one is a normal tap. */
  tap(worldX: number, worldY: number, now: number): boolean {
    const id = this.near(worldX, worldY, TAP_REACH);
    if (!id || (this.tapped?.id === id && now < this.tapped.until)) return false;
    this.tapped = { id, until: now + TAP_LABEL_MS };
    return true;
  }

  /** Every frame: they walk under a mouse that stays still. Null = no mouse on the map. */
  showNames(mouse: { x: number; y: number } | null, now: number): void {
    this.hovered = mouse ? this.near(mouse.x, mouse.y, HOVER_REACH) : null;
    if (this.tapped && now >= this.tapped.until) this.tapped = null;
    for (const [id, s] of this.sprites) {
      const show = id === this.hovered || id === this.tapped?.id;
      if (show === Boolean(s.label)) continue;
      if (show) this.addLabel(s);
      else {
        s.label?.remove();
        s.label = null;
      }
    }
  }

  private addLabel(s: PatrolSprite): void {
    const overlay = this.host.overlay();
    if (!overlay) return;
    s.label = document.createElement('div');
    s.label.className = `map-npc-label foe${s.spot.elite ? ' elite' : ''}`;
    s.label.textContent = groupName(s.spot);
    overlay.appendChild(s.label);
    this.placeLabel(s);
  }

  private move(s: PatrolSprite, spot: PatrolSpot): void {
    const moved = s.spot.x !== spot.x || s.spot.y !== spot.y;
    s.spot = spot;
    s.alert.setVisible(Boolean(spot.chasing));
    if (!moved) return;
    s.container.setDepth(sortDepth(spot.y, SORT_ORDER.creature));
    const body = s.container.list[1] as Phaser.GameObjects.Container;
    this.host.glide(s.container, body, centre(spot.x), centre(spot.y), spot.chasing ? PATROL_CHASE_MS : PATROL_WALK_MS, () => this.placeLabel(s));
  }

  private create(spot: PatrolSpot): PatrolSprite {
    const wide = spot.enemies.length > 1 ? 1.5 : 0.7;
    const shadow = this.scene.add.ellipse(0, TILE_SIZE * 0.36, TILE_SIZE * wide, TILE_SIZE * 0.22, 0x000000, 0.32);
    // The feet of an elite glow in gold
    if (spot.elite) shadow.setFillStyle(0xfbbf24, 0.4).setStrokeStyle(2, 0xfde68a, 0.9);
    // The leader is the last one: in front
    const hunt = spot.id.startsWith(HUNT_PATROL);
    const figures = spot.enemies.map((name, i) => this.figure(name, i, hunt));
    const moving: Phaser.GameObjects.GameObject[] = [];
    const body = this.scene.add.container(0, 0, [...figures].reverse());
    if (hunt) {
      const glow = foeGlow(this.scene, HUNT_SIZE, this.calm());
      body.addAt(glow, 0);
      if (!this.calm()) slowBob(this.scene, figures[0]);
      moving.push(glow, figures[0]);
    }
    const alert = this.scene.add
      .text(0, -TILE_SIZE * 0.7, '!', {
        fontFamily: "'Segoe UI', Roboto, system-ui, sans-serif",
        fontSize: `${Math.round(TILE_SIZE * 0.7)}px`,
        fontStyle: '900',
        color: '#fde047',
        stroke: '#7f1d1d',
        strokeThickness: 7,
        resolution: 2,
      })
      .setOrigin(0.5, 1)
      .setVisible(Boolean(spot.chasing));
    const container = this.scene.add
      .container(centre(spot.x), centre(spot.y), [shadow, body, alert])
      .setDepth(sortDepth(spot.y, SORT_ORDER.creature));
    return { container, alert, moving, label: null, spot, group: groupOf(spot) };
  }

  /** One enemy of the group: its emoji until the PNG is loaded. */
  private figure(name: string, index: number, hunt: boolean): Phaser.GameObjects.Container {
    const size = index === 0 ? (hunt ? HUNT_SIZE : LEADER_SIZE) : FRIEND_SIZE;
    const offset = index === 0 ? { x: 0, y: 0 } : FRIEND_OFFSET[(index - 1) % FRIEND_OFFSET.length];
    const figure = this.scene.add.container(offset.x * TILE_SIZE, offset.y * TILE_SIZE, [
      this.scene.add
        .text(0, TILE_SIZE * 0.42, enemyEmoji(name), { fontSize: `${Math.round(TILE_SIZE * 0.64 * size)}px`, resolution: 2 })
        .setOrigin(0.5, 1),
    ]);
    withTexture(this.scene, foeArts(name, 'map'), (key) => {
      if (!figure.active) return;
      figure.removeAll(true);
      const picture = this.scene.add.image(0, TILE_SIZE * 0.45, key).setOrigin(0.5, 1);
      figure.add(picture.setScale((TILE_SIZE * size) / picture.height));
    });
    return figure;
  }

  private placeLabel(s: PatrolSprite): void {
    if (s.label) this.host.placeLabel(s.label, s.container.x, s.container.y - TILE_SIZE * LABEL_UP);
  }

  private remove(s: PatrolSprite): void {
    this.scene.tweens.killTweensOf([s.container, ...s.moving]);
    s.label?.remove();
    s.container.destroy();
  }
}
