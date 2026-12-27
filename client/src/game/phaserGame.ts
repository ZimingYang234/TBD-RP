import Phaser from 'phaser';
import { type PublicRoomState } from '@tbd/shared';
import { VIEW_HEIGHT, VIEW_WIDTH, canvasHeight, canvasWidth, fitPixels, fitView } from './view';
import { getSavedQuality, isLowPowerDevice, type GraphicsQuality } from '../ui/quality';
import { OverworldScene } from './OverworldScene';
import { setupPerfOverlay } from './perfOverlay';

const NO_WEBGL_KEY = 'tbd_no_webgl';

/** Phase 47: a real graphics card (a pretended one is slower than the plain canvas), and one that never failed in this tab. */
function hasGraphicsCard(): boolean {
  // To compare them: ?render=webgl or ?render=canvas
  const asked = new URLSearchParams(window.location.search).get('render');
  if (asked) return asked === 'webgl';
  try {
    if (window.sessionStorage.getItem(NO_WEBGL_KEY) === '1') return false;
    const gl = document.createElement('canvas').getContext('webgl', { failIfMajorPerformanceCaveat: true });
    if (!gl) return false;
    // Some browsers do not say that it is only a program that pretends to be one
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    const name = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return !/swiftshader|llvmpipe|softpipe|software|basic render/i.test(name);
  } catch {
    return false;
  }
}

/** `onLost`: the graphics card stopped answering. The next game uses the plain canvas. */
export function createPhaserGame(
  parent: HTMLElement,
  _room: PublicRoomState,
  quality: GraphicsQuality = getSavedQuality(),
  onLost: () => void = () => undefined
): { game: Phaser.Game; scene: OverworldScene } {
  const scene = new OverworldScene(quality);
  const lowPower = isLowPowerDevice();
  const useCanvas = !hasGraphicsCard();

  const fit = (): boolean => {
    const { paddingLeft, paddingTop } = getComputedStyle(parent);
    const width = parent.clientWidth - 2 * parseFloat(paddingLeft);
    const height = parent.clientHeight - 2 * parseFloat(paddingTop);
    const view = fitView(width, height);
    const pixels = fitPixels(width, height, scene.graphics, scene.pixelShare);
    return view || pixels;
  };
  fit();
  const game = new Phaser.Game({
    type: useCanvas ? Phaser.CANVAS : Phaser.WEBGL,
    parent,
    // The camera follows the player on maps bigger than the view
    width: canvasWidth(),
    height: canvasHeight(),
    backgroundColor: '#0c0e14',
    disableContextMenu: true,
    banner: false,
    audio: {
      noAudio: true,
    },
    render: {
      antialias: true,
      antialiasGL: false,
      pixelArt: false,
      roundPixels: true,
      transparent: false,
      powerPreference: quality === 'high' ? 'high-performance' : 'low-power',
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

  const resize = (redraw: boolean): void => {
    game.scale.setGameSize(canvasWidth(), canvasHeight());
    if (redraw) scene.viewChanged();
  };
  // Phase 47: only the pixels of the canvas change, the map stays as it is
  scene.setPixelsHandler(() => {
    if (fit()) resize(false);
  });
  const onContextLost = (): void => {
    try {
      window.sessionStorage.setItem(NO_WEBGL_KEY, '1');
    } catch {
      // Ignore storage errors in restricted environments
    }
    window.setTimeout(onLost, 0);
  };
  game.events.once('ready', () => game.canvas.addEventListener('webglcontextlost', onContextLost));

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
      const before = `${VIEW_WIDTH}x${VIEW_HEIGHT}`;
      if (fit()) resize(before !== `${VIEW_WIDTH}x${VIEW_HEIGHT}`);
    }, 200);
  });
  watcher.observe(parent);
  game.events.once('destroy', () => {
    game.canvas?.removeEventListener('webglcontextlost', onContextLost);
    window.clearTimeout(resizeTimer);
    watcher.disconnect();
    document.removeEventListener('visibilitychange', onVisibility);
  });

  setupPerfOverlay(game, parent);

  return { game, scene };
}
