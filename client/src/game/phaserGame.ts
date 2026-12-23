import Phaser from 'phaser';
import { type PublicRoomState } from '@tbd/shared';
import { VIEW_HEIGHT, VIEW_WIDTH, fitView } from './view';
import { getSavedQuality, isLowPowerDevice, type GraphicsQuality } from '../ui/quality';
import { OverworldScene } from './OverworldScene';
import { setupPerfOverlay } from './perfOverlay';

export function createPhaserGame(
  parent: HTMLElement,
  _room: PublicRoomState,
  quality: GraphicsQuality = getSavedQuality()
): { game: Phaser.Game; scene: OverworldScene } {
  const scene = new OverworldScene(quality);
  const lowPower = isLowPowerDevice();
  // Canvas on anything that is not an explicit high-end desktop. WebGL context
  // loss is what makes Chromebook tabs reload.
  const useCanvas = lowPower || quality !== 'high';

  const fit = (): boolean => {
    const { paddingLeft, paddingTop } = getComputedStyle(parent);
    return fitView(parent.clientWidth - 2 * parseFloat(paddingLeft), parent.clientHeight - 2 * parseFloat(paddingTop));
  };
  fit();
  const game = new Phaser.Game({
    type: useCanvas ? Phaser.CANVAS : Phaser.AUTO,
    parent,
    // The camera follows the player on maps bigger than the view
    width: VIEW_WIDTH,
    height: VIEW_HEIGHT,
    backgroundColor: '#0c0e14',
    disableContextMenu: true,
    banner: false,
    audio: {
      noAudio: true,
    },
    render: {
      antialias: false,
      antialiasGL: false,
      pixelArt: true,
      roundPixels: true,
      transparent: false,
      powerPreference: 'low-power',
    },
    fps: {
      target: lowPower || quality === 'low' ? 24 : quality === 'medium' ? 30 : 40,
      min: 12,
      forceSetTimeOut: false,
      smoothStep: false,
    },
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    scene: [scene],
  });

  const onVisibility = (): void => {
    if (document.hidden) game.loop.sleep();
    else game.loop.wake();
  };
  document.addEventListener('visibilitychange', onVisibility);
  // Phase 43: another size of the window: the view takes its shape
  let resizeTimer = 0;
  const watcher = new ResizeObserver(() => {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      if (!fit()) return;
      game.scale.setGameSize(VIEW_WIDTH, VIEW_HEIGHT);
      scene.viewChanged();
    }, 200);
  });
  watcher.observe(parent);
  game.events.once('destroy', () => {
    window.clearTimeout(resizeTimer);
    watcher.disconnect();
    document.removeEventListener('visibilitychange', onVisibility);
  });

  setupPerfOverlay(game, parent);

  return { game, scene };
}
