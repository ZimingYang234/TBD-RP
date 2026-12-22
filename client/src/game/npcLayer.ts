// Phase 28: villagers of the map (picture or emoji, name on top).
import Phaser from 'phaser';
import { ART_SIZE, TILE_SIZE, isNextTo, markedNpcs, npcEmoji, sideMarks, type MapNpcDef, type NpcSpot, type PublicRoomState } from '@tbd/shared';
import { artUrl, hasArt } from '../ui/art';
import { SORT_ORDER, sortDepth } from './decorLayer';

/** They walk slowly: one square takes this long. */
const NPC_GLIDE_MS = 700;
/** Height of the picture in squares, and where the name goes. */
const NPC_SIZE = 1.15;
const LABEL_UP = 0.85;
/** Over the villager in reach. A phone has no keys, so it says to tap. */
const HINT_KEYS = 'Pulsa E o espacio para interactuar';
const HINT_TOUCH = 'Toca para interactuar';

interface NpcSprite {
  container: Phaser.GameObjects.Container;
  label: HTMLDivElement | null;
  def: MapNpcDef;
  x: number;
  y: number;
}

/** What the layer needs from the map scene. */
export interface NpcHost {
  overlay: () => HTMLElement | null;
  placeLabel: (el: HTMLElement, worldX: number, worldY: number) => void;
  glide: (outer: Phaser.GameObjects.Container, body: Phaser.GameObjects.Container, x: number, y: number, ms: number, onUpdate: () => void) => void;
}

const centre = (tile: number): number => tile * TILE_SIZE + TILE_SIZE / 2;

export class NpcLayer {
  private readonly sprites = new Map<string, NpcSprite>();
  private me: { x: number; y: number } | null = null;
  /** Phase 31: villagers with something for the group. */
  private marked = new Set<string>();

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly host: NpcHost
  ) {}

  clear(): void {
    for (const s of this.sprites.values()) this.remove(s);
    this.sprites.clear();
  }

  sync(room: PublicRoomState): void {
    const spots = new Map((room.npcs ?? []).map((n) => [n.id, n]));
    for (const [id, s] of this.sprites) {
      if (spots.has(id)) continue;
      this.remove(s);
      this.sprites.delete(id);
    }
    this.marked = new Set([...markedNpcs(room), ...sideMarks(room)]);
    for (const def of room.map.npcs ?? []) {
      const spot = spots.get(def.id);
      if (!spot) continue;
      if (this.sprites.has(def.id)) this.move(spot);
      else this.sprites.set(def.id, this.create(def, spot));
    }
    this.showNear();
  }

  moveAll(spots: NpcSpot[]): void {
    for (const spot of spots) this.move(spot);
    this.showNear();
  }

  /** My player is on another square: the villagers in reach show it on their name. */
  setMe(x: number, y: number): void {
    if (this.me?.x === x && this.me.y === y) return;
    this.me = { x, y };
    this.showNear();
  }

  at(x: number, y: number): string | null {
    for (const [id, s] of this.sprites) if (s.x === x && s.y === y) return id;
    return null;
  }

  /** The villager whose name is at this point of the screen (easier to tap than its square on a phone). */
  atLabel(clientX: number, clientY: number): string | null {
    for (const [id, s] of this.sprites) {
      const r = s.label?.getBoundingClientRect();
      if (r && clientX >= r.left && clientX <= r.right && clientY >= r.top && clientY <= r.bottom) return id;
    }
    return null;
  }

  spotOf(id: string): { x: number; y: number } | null {
    return this.sprites.get(id) ?? null;
  }

  isNear(id: string): boolean {
    const s = this.sprites.get(id);
    return Boolean(s && this.me && isNextTo(s, this.me));
  }

  /** The villager E talks to: straight ahead first, then diagonal. */
  nearest(): string | null {
    const me = this.me;
    if (!me) return null;
    const near = [...this.sprites].filter(([id]) => this.isNear(id));
    near.sort(([, a], [, b]) => Math.abs(a.x - me.x) + Math.abs(a.y - me.y) - (Math.abs(b.x - me.x) + Math.abs(b.y - me.y)));
    return near[0]?.[0] ?? null;
  }

  private move(spot: NpcSpot): void {
    const s = this.sprites.get(spot.id);
    if (!s || (s.x === spot.x && s.y === spot.y)) return;
    s.x = spot.x;
    s.y = spot.y;
    s.container.setDepth(sortDepth(s.y, SORT_ORDER.creature));
    const body = s.container.list[1] as Phaser.GameObjects.Container;
    this.host.glide(s.container, body, centre(s.x), centre(s.y), NPC_GLIDE_MS, () => this.placeLabel(s));
  }

  private create(def: MapNpcDef, spot: NpcSpot): NpcSprite {
    const shadow = this.scene.add.ellipse(0, TILE_SIZE * 0.36, TILE_SIZE * 0.56, TILE_SIZE * 0.2, 0x000000, 0.3);
    const body = this.scene.add.container(0, 0, [
      this.scene.add
        .text(0, TILE_SIZE * 0.42, npcEmoji(def), { fontSize: `${Math.round(TILE_SIZE * 0.74)}px`, resolution: 2 })
        .setOrigin(0.5, 1),
    ]);
    this.loadPicture(def, body);
    const container = this.scene.add
      .container(centre(spot.x), centre(spot.y), [shadow, body])
      .setDepth(sortDepth(spot.y, SORT_ORDER.creature));
    const overlay = this.host.overlay();
    let label: HTMLDivElement | null = null;
    if (overlay) {
      label = document.createElement('div');
      label.className = 'map-npc-label';
      const name = document.createElement('div');
      name.textContent = def.name;
      label.appendChild(name);
      overlay.appendChild(label);
    }
    const sprite: NpcSprite = { container, label, def, x: spot.x, y: spot.y };
    this.placeLabel(sprite);
    return sprite;
  }

  /** The PNG takes the place of the emoji when there is one. */
  private loadPicture(def: MapNpcDef, body: Phaser.GameObjects.Container): void {
    if (!hasArt({ type: 'npcs', id: def.pic })) return;
    const key = `npc-${def.pic}`;
    const show = (): void => {
      if (!body.active) return;
      body.removeAll(true);
      body.add(this.scene.add.image(0, TILE_SIZE * 0.45, key).setOrigin(0.5, 1).setScale((TILE_SIZE * NPC_SIZE) / ART_SIZE));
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
    img.src = artUrl('npcs', def.pic);
  }

  private placeLabel(s: NpcSprite): void {
    if (s.label) this.host.placeLabel(s.label, s.container.x, s.container.y - TILE_SIZE * LABEL_UP);
  }

  private showNear(): void {
    const target = this.nearest();
    for (const [id, s] of this.sprites) {
      if (!s.label) continue;
      const near = this.isNear(id);
      s.label.classList.toggle('near', near);
      s.label.classList.toggle('quest', this.marked.has(id));
      const text = near ? `💬 ${s.def.name}` : s.def.name;
      const name = s.label.firstElementChild!;
      if (name.textContent !== text) name.textContent = text;
      // Only on the one E and space talk to
      const hint = s.label.querySelector('.map-npc-hint');
      if (id !== target) hint?.remove();
      else if (!hint) s.label.appendChild(this.createHint());
    }
  }

  private createHint(): HTMLElement {
    const hint = document.createElement('div');
    hint.className = 'map-npc-hint';
    hint.textContent = window.matchMedia('(hover: none) and (pointer: coarse)').matches ? HINT_TOUCH : HINT_KEYS;
    return hint;
  }

  private remove(s: NpcSprite): void {
    this.scene.tweens.killTweensOf(s.container);
    s.label?.remove();
    s.container.destroy();
  }
}
