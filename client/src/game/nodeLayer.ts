// Phase 38: veins and plants to gather. Next to one, its name says what to press.
import Phaser from 'phaser';
import { ART_SIZE, MATERIALS, NODE_KINDS, TILE_SIZE, isNextTo, itemArt, materialItemId, type ArtRef, type MapNodeDef, type MaterialId, type PublicRoomState } from '@tbd/shared';
import { serverNow } from '../clock';
import { hasArt } from '../ui/art';
import { SORT_ORDER, sortDepth } from './decorLayer';
import type { NpcHost } from './npcLayer';
import { loadPicture } from './pictures';

/** Sizes in squares. */
const NODE_SIZE = 0.95;
const MATERIAL_SIZE = 0.72;
const LABEL_UP = 0.75;
const EMPTY_ALPHA = 0.3;
const SHAKE_MS = 70;
const FLOAT_MS = 1100;

interface NodeSprite {
  def: MapNodeDef;
  container: Phaser.GameObjects.Container;
  body: Phaser.GameObjects.Container;
  label: HTMLDivElement | null;
  full: boolean | null;
}

const centre = (tile: number): number => tile * TILE_SIZE + TILE_SIZE / 2;

export class NodeLayer {
  private readonly sprites = new Map<string, NodeSprite>();
  private me: { x: number; y: number } | null = null;
  private backAt: Record<string, number> = {};

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly host: NpcHost,
    /** No movement: low quality or reduced motion. */
    private readonly calm: () => boolean
  ) {}

  clear(): void {
    for (const s of this.sprites.values()) {
      this.scene.tweens.killTweensOf(s.body);
      s.label?.remove();
      s.container.destroy();
    }
    this.sprites.clear();
  }

  sync(room: PublicRoomState): void {
    this.backAt = room.nodesBackAt ?? {};
    for (const def of room.map.nodes ?? []) if (!this.sprites.has(def.id)) this.sprites.set(def.id, this.create(def));
    this.refresh();
  }

  setMe(x: number, y: number): void {
    if (this.me?.x === x && this.me.y === y) return;
    this.me = { x, y };
    this.showNear();
  }

  /** Every second: the ones that are back look full again. */
  refresh(): void {
    let changed = false;
    for (const s of this.sprites.values()) {
      const full = this.isFull(s.def.id);
      if (s.full === full) continue;
      s.full = full;
      changed = true;
      this.draw(s);
    }
    if (changed) this.showNear();
  }

  /** A full one at this square. */
  at(x: number, y: number): string | null {
    for (const [id, s] of this.sprites) if (s.def.x === x && s.def.y === y && this.isFull(id)) return id;
    return null;
  }

  spotOf(id: string): { x: number; y: number } | null {
    return this.sprites.get(id)?.def ?? null;
  }

  isNear(id: string): boolean {
    const s = this.sprites.get(id);
    return Boolean(s && this.me && (isNextTo(s.def, this.me) || (s.def.x === this.me.x && s.def.y === this.me.y)));
  }

  /** The full one E gathers. */
  nearest(): string | null {
    const me = this.me;
    if (!me) return null;
    const far = (d: MapNodeDef): number => Math.abs(d.x - me.x) + Math.abs(d.y - me.y);
    const near = [...this.sprites].filter(([id]) => this.isFull(id) && this.isNear(id));
    near.sort(([, a], [, b]) => far(a.def) - far(b.def));
    return near[0]?.[0] ?? null;
  }

  /** Somebody gathered it: it shakes and the material flies up. */
  gathered(id: string, material: MaterialId, amount: number): void {
    const s = this.sprites.get(id);
    if (!s) return;
    if (!this.calm()) this.scene.tweens.add({ targets: s.body, x: { from: -3, to: 3 }, duration: SHAKE_MS, yoyo: true, repeat: 2, onComplete: () => s.body.setX(0) });
    const text = this.scene.add
      .text(centre(s.def.x), centre(s.def.y) - TILE_SIZE * 0.4, `+${amount} ${MATERIALS[material].name}`, {
        fontFamily: 'system-ui, sans-serif', fontSize: `${Math.round(TILE_SIZE * 0.32)}px`, fontStyle: 'bold', color: '#fef3c7', stroke: '#1a1206', strokeThickness: 5, resolution: 2,
      })
      .setOrigin(0.5, 1)
      .setDepth(sortDepth(s.def.y + 2, SORT_ORDER.cover));
    this.scene.tweens.add({ targets: text, y: text.y - (this.calm() ? 0 : TILE_SIZE * 0.8), alpha: { from: 1, to: 0 }, duration: FLOAT_MS, ease: 'Cubic.easeIn', onComplete: () => text.destroy() });
  }

  isFull(id: string): boolean {
    return (this.backAt[id] ?? 0) <= serverNow();
  }

  private create(def: MapNodeDef): NodeSprite {
    const body = this.scene.add.container(0, 0);
    const container = this.scene.add.container(centre(def.x), centre(def.y), [body]).setDepth(sortDepth(def.y, SORT_ORDER.piece));
    const overlay = this.host.overlay();
    let label: HTMLDivElement | null = null;
    if (overlay) {
      label = document.createElement('div');
      label.className = 'map-npc-label near';
      label.innerHTML = '<div></div><div class="map-npc-hint"></div>';
      label.firstElementChild!.textContent = `${MATERIALS[def.kind].emoji} ${NODE_KINDS[def.kind].name}`;
      label.lastElementChild!.textContent = window.matchMedia('(hover: none) and (pointer: coarse)').matches ? 'Toca para recoger' : 'Pulsa E para recoger';
      label.style.display = 'none';
      overlay.appendChild(label);
    }
    return { def, container, body, label, full: null };
  }

  /** Its own picture, or the one of the material on a stone or a patch of leaves while there is none. */
  private draw(s: NodeSprite): void {
    const info = NODE_KINDS[s.def.kind];
    const full = s.full === true;
    const own: ArtRef = { type: 'nodes', id: full ? info.art : info.empty };
    const hasOwn = hasArt(own);
    s.body.removeAll(true);
    if (!hasOwn) {
      const base = info.ore
        ? this.scene.add.ellipse(0, TILE_SIZE * 0.08, TILE_SIZE * 0.86, TILE_SIZE * 0.72, 0x2b2f3a, 0.9).setStrokeStyle(2, 0x11131a, 0.9)
        : this.scene.add.ellipse(0, TILE_SIZE * 0.26, TILE_SIZE * 0.72, TILE_SIZE * 0.32, 0x1f5a2c, 0.6);
      s.body.add(base);
    }
    const ref = hasOwn ? own : itemArt(materialItemId(s.def.kind));
    void loadPicture(ref.type, ref.id).then((img) => {
      // Another map, or it was gathered while the picture was loading
      if (!s.body.active || (s.full === true) !== full) return;
      const size = TILE_SIZE * (hasOwn ? NODE_SIZE : MATERIAL_SIZE);
      if (img) {
        const key = `node-${ref.id}`;
        if (!this.scene.textures.exists(key)) this.scene.textures.addImage(key, img);
        s.body.add(this.scene.add.image(0, 0, key).setScale(size / ART_SIZE).setAlpha(full || hasOwn ? 1 : EMPTY_ALPHA));
      } else {
        s.body.add(this.scene.add.text(0, 0, MATERIALS[s.def.kind].emoji, { fontSize: `${Math.round(size * 0.8)}px`, resolution: 2 }).setOrigin(0.5).setAlpha(full ? 1 : EMPTY_ALPHA));
      }
    });
  }

  private showNear(): void {
    const target = this.nearest();
    for (const [id, s] of this.sprites) {
      if (!s.label) continue;
      s.label.style.display = id === target ? '' : 'none';
      if (id === target) this.host.placeLabel(s.label, s.container.x, s.container.y - TILE_SIZE * LABEL_UP);
    }
  }
}
