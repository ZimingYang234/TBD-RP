// Phase 45: somebody of the story walks onto the map, talks and vanishes in black smoke.
import type Phaser from 'phaser';
import { ART_SIZE, TILE_SIZE, type Cutscene } from '@tbd/shared';
import { SORT_ORDER, sortDepth } from './decorLayer';
import { withTexture } from './pictures';

const STEP_MS = 330;
const PAN_MS = 700;
/** The villagers are 1.15: somebody of the story stands over them. */
const ACTOR_SIZE = 1.75;
const SMOKE_PUFFS = 26;
const SMOKE_MS = 1100;

const centre = (tile: number): number => tile * TILE_SIZE + TILE_SIZE / 2;

export class SceneActor {
  private readonly body: Phaser.GameObjects.Container;
  private readonly container: Phaser.GameObjects.Container;
  private readonly shade = document.createElement('div');
  private gone = false;

  constructor(
    private readonly scene: Phaser.Scene,
    overlay: HTMLElement | null,
    private readonly actor: Cutscene['actor'],
    private readonly calm: boolean
  ) {
    const { from } = actor;
    const shadow = scene.add.ellipse(0, TILE_SIZE * 0.4, TILE_SIZE * 0.9, TILE_SIZE * 0.3, 0x000000, 0.5);
    this.body = scene.add.container(0, 0);
    withTexture(scene, { type: 'npcs', id: actor.pic }, (key) => {
      if (!this.body.active) return;
      const pic = scene.add.image(0, TILE_SIZE * 0.45, key).setOrigin(0.5, 1).setTint(0xb4b0c8);
      this.body.add(pic.setScale((TILE_SIZE * ACTOR_SIZE) / ART_SIZE));
    });
    this.container = scene.add.container(centre(from.x), centre(from.y), [shadow, this.body]).setDepth(sortDepth(from.y, SORT_ORDER.creature));
    // The game has no music to turn down: the light goes away instead
    this.shade.className = 'scene-shade';
    overlay?.appendChild(this.shade);
  }

  walkIn(onArrived: () => void): void {
    const { from, to } = this.actor;
    const steps = Math.max(Math.abs(to.x - from.x), Math.abs(to.y - from.y));
    this.scene.cameras.main.stopFollow().pan(centre(to.x), centre(to.y + 1), PAN_MS, 'Sine.easeInOut');
    const { container } = this;
    this.scene.tweens.add({
      targets: container,
      x: centre(to.x),
      y: centre(to.y),
      duration: steps * STEP_MS,
      delay: PAN_MS / 2,
      onUpdate: () => container.setDepth(sortDepth(Math.floor(container.y / TILE_SIZE), SORT_ORDER.creature)),
      onComplete: () => {
        if (!this.gone) onArrived();
      },
    });
    if (!this.calm) {
      this.scene.tweens.add({ targets: this.body, y: -TILE_SIZE * 0.07, duration: STEP_MS / 2, delay: PAN_MS / 2, yoyo: true, repeat: steps - 1, ease: 'Sine.easeOut' });
    }
  }

  vanish(onGone: () => void): void {
    const { x, y } = this.container;
    const depth = this.container.depth + 1;
    for (let i = 0; i < (this.calm ? 8 : SMOKE_PUFFS); i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const far = Math.random() * TILE_SIZE * 0.35;
      const puff = this.scene.add
        .circle(x + Math.cos(angle) * far, y - Math.random() * TILE_SIZE * 0.9 + TILE_SIZE * 0.35, TILE_SIZE * (0.24 + Math.random() * 0.26), i % 3 ? 0x0b0910 : 0x2a2038, 0.85)
        .setDepth(depth)
        .setScale(0.3);
      this.scene.tweens.add({
        targets: puff,
        x: puff.x + Math.cos(angle) * TILE_SIZE * 0.6,
        y: puff.y - TILE_SIZE * (0.4 + Math.random() * 0.7),
        scale: 1.5,
        alpha: 0,
        delay: Math.random() * SMOKE_MS * 0.3,
        duration: SMOKE_MS * 0.7,
        ease: 'Quad.easeOut',
        onComplete: () => puff.destroy(),
      });
    }
    this.scene.tweens.add({
      targets: this.container,
      alpha: 0,
      duration: SMOKE_MS * 0.4,
      delay: SMOKE_MS * 0.2,
    });
    this.scene.time.delayedCall(SMOKE_MS, () => {
      if (!this.gone) onGone();
    });
  }

  destroy(): void {
    if (this.gone) return;
    this.gone = true;
    this.scene.tweens.killTweensOf([this.container, this.body]);
    this.container.destroy();
    this.shade.classList.add('out');
    window.setTimeout(() => this.shade.remove(), 500);
  }
}
