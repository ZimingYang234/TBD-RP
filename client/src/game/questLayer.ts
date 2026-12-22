// Phase 32: things of the side quests on the map: what a villager lost, and the collectibles (only when I am close).
import Phaser from 'phaser';
import { ART_SIZE, COLLECTIBLE_SIGHT, TILE_SIZE, itemArt, sideThing, type PublicRoomState, type SideSpot, type SideThing } from '@tbd/shared';
import { artUrl, hasArt } from '../ui/art';
import { SORT_ORDER, sortDepth } from './decorLayer';

/** Size of the picture in squares. */
const THING_SIZE = 0.8;

interface Thing {
  spot: SideSpot;
  container: Phaser.GameObjects.Container;
}

const centre = (tile: number): number => tile * TILE_SIZE + TILE_SIZE / 2;

export class QuestLayer {
  private readonly things = new Map<string, Thing>();
  private me: { x: number; y: number } | null = null;

  constructor(
    private readonly scene: Phaser.Scene,
    /** No movement: low quality or reduced motion. */
    private readonly calm: () => boolean
  ) {}

  clear(): void {
    for (const t of this.things.values()) this.remove(t);
    this.things.clear();
  }

  sync(room: PublicRoomState): void {
    const wanted = new Map((room.side?.spots ?? []).map((s) => [`${s.kind}:${s.id}`, s]));
    for (const [key, t] of this.things) {
      if (wanted.has(key)) continue;
      this.remove(t);
      this.things.delete(key);
    }
    for (const [key, spot] of wanted) {
      const thing = sideThing(spot, room.regionId);
      if (thing && !this.things.has(key)) this.things.set(key, this.create(spot, thing));
    }
    this.showNear();
  }

  setMe(x: number, y: number): void {
    if (this.me?.x === x && this.me.y === y) return;
    this.me = { x, y };
    this.showNear();
  }

  private showNear(): void {
    for (const { spot, container } of this.things.values()) {
      const near = this.me !== null && Math.max(Math.abs(spot.x - this.me.x), Math.abs(spot.y - this.me.y)) <= COLLECTIBLE_SIGHT;
      container.setVisible(spot.kind === 'lost' || near);
    }
  }

  private create(spot: SideSpot, thing: SideThing): Thing {
    const glow = this.scene.add.ellipse(0, TILE_SIZE * 0.3, TILE_SIZE * 0.8, TILE_SIZE * 0.34, 0xfde68a, 0.35).setStrokeStyle(2, 0xfef3c7, 0.8);
    const body = this.scene.add.container(0, 0, [
      this.scene.add.text(0, TILE_SIZE * 0.36, thing.emoji, { fontSize: `${Math.round(TILE_SIZE * 0.52)}px`, resolution: 2 }).setOrigin(0.5, 1),
    ]);
    this.loadPicture(thing, body);
    if (!this.calm()) this.scene.tweens.add({ targets: body, y: -TILE_SIZE * 0.1, duration: 800, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    const container = this.scene.add.container(centre(spot.x), centre(spot.y), [glow, body]).setDepth(sortDepth(spot.y, SORT_ORDER.creature));
    return { spot, container };
  }

  /** The PNG takes the place of the emoji when there is one. */
  private loadPicture(thing: SideThing, body: Phaser.GameObjects.Container): void {
    const art = itemArt(thing.art);
    if (!hasArt(art)) return;
    const key = `quest-${art.id}`;
    const show = (): void => {
      if (!body.active) return;
      body.removeAll(true);
      body.add(this.scene.add.image(0, TILE_SIZE * 0.4, key).setOrigin(0.5, 1).setScale((TILE_SIZE * THING_SIZE) / ART_SIZE));
    };
    if (this.scene.textures.exists(key)) {
      show();
      return;
    }
    const img = new Image();
    img.onload = () => {
      // The game may have been closed while the picture was loading
      if (!this.scene.textures || !img.naturalWidth) return;
      if (!this.scene.textures.exists(key)) this.scene.textures.addImage(key, img);
      show();
    };
    img.src = artUrl(art.type, art.id);
  }

  private remove(t: Thing): void {
    this.scene.tweens.killTweensOf(t.container.list[1]);
    t.container.destroy();
  }
}
