// Phase 53: bosses, captains and hunts on the map: their picture with a soft red glow and a slow bob.
import type Phaser from 'phaser';
import { TILE_SIZE, enemyEmoji, foeArts } from '@tbd/shared';
import { withTexture } from './pictures';

/** Height of the picture in squares. */
export const BOSS_SIZE = 2.1;
export const CAPTAIN_SIZE = 1.7;
export const HUNT_SIZE = 1.7;
/** Ring of the emoji while there is no picture. */
export const BOSS_RING = 0xfbbf24;
export const CAPTAIN_RING = 0xcbd5e1;

const GLOW_KEY = 'big-foe-glow';
const GLOW_PX = 64;
const GLOW_ALPHA = 0.75;
const BOB_MS = 1500;
const BOB_PX = TILE_SIZE * 0.09;

/** One soft red light, drawn once and shared by all of them. */
function glowTexture(scene: Phaser.Scene): string {
  if (!scene.textures.exists(GLOW_KEY)) {
    const canvas = scene.textures.createCanvas(GLOW_KEY, GLOW_PX, GLOW_PX);
    if (canvas) {
      const half = GLOW_PX / 2;
      const light = canvas.context.createRadialGradient(half, half, 0, half, half, half);
      light.addColorStop(0, 'rgba(255, 60, 40, 0.95)');
      light.addColorStop(0.5, 'rgba(240, 40, 40, 0.5)');
      light.addColorStop(1, 'rgba(220, 30, 30, 0)');
      canvas.context.fillStyle = light;
      canvas.context.fillRect(0, 0, GLOW_PX, GLOW_PX);
      canvas.refresh();
    }
  }
  return GLOW_KEY;
}

/** The red light behind something `size` squares tall that stands on the bottom of its square. */
export function foeGlow(scene: Phaser.Scene, size: number, calm: boolean): Phaser.GameObjects.Image {
  const glow = scene.add
    .image(0, TILE_SIZE * (0.45 - size * 0.45), glowTexture(scene))
    .setDisplaySize(TILE_SIZE * size * 1.5, TILE_SIZE * size * 1.4)
    .setAlpha(GLOW_ALPHA);
  if (!calm) scene.tweens.add({ targets: glow, alpha: GLOW_ALPHA * 0.6, duration: BOB_MS, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  return glow;
}

export function slowBob(scene: Phaser.Scene, body: Phaser.GameObjects.Container): void {
  scene.tweens.add({ targets: body, y: body.y - BOB_PX, duration: BOB_MS, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
}

/** What goes in the container of a boss or captain square: glow, shadow and body. The emoji stays only if there is no picture. */
export function bigFoe(scene: Phaser.Scene, name: string, size: number, calm: boolean, ring: number): Phaser.GameObjects.GameObject[] {
  const shadow = scene.add.ellipse(0, TILE_SIZE * 0.38, TILE_SIZE * size * 0.55, TILE_SIZE * 0.24, 0x000000, 0.4);
  const body = scene.add.container(0, 0, [
    scene.add.circle(0, 0, TILE_SIZE * 0.36, 0x1e1420, 0.95).setStrokeStyle(3, ring, 1),
    scene.add.text(0, 0, enemyEmoji(name), { fontSize: `${Math.round(TILE_SIZE * 0.4)}px`, resolution: 2 }).setOrigin(0.5),
  ]);
  withTexture(scene, foeArts(name, 'map'), (key) => {
    if (!body.active) return;
    body.removeAll(true);
    const picture = scene.add.image(0, TILE_SIZE * 0.45, key).setOrigin(0.5, 1);
    body.add(picture.setScale((TILE_SIZE * size) / picture.height));
  });
  if (!calm) slowBob(scene, body);
  return [foeGlow(scene, size, calm), shadow, body];
}
