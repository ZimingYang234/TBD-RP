// Phase 34: numbers of the game on screen (F3 or ?debug=1): FPS, work per frame, objects, draw calls, textures, map load.
import Phaser from 'phaser';

const REFRESH_MS = 500;

/** The last map that was drawn: how long it took until it was on the screen. */
const lastLoad = { map: '-', ms: 0 };

export function noteMapLoad(map: string, ms: number): void {
  lastLoad.map = map;
  lastLoad.ms = ms;
}

/** Draws of the last frame. Phaser counts them only on a plain canvas; on WebGL the calls are counted here. */
function drawCounter(game: Phaser.Game): () => number {
  const { renderer } = game;
  if (renderer instanceof Phaser.Renderer.Canvas.CanvasRenderer) return () => renderer.drawCount;
  const gl = renderer.gl as WebGLRenderingContext;
  let now = 0;
  let last = 0;
  for (const name of ['drawArrays', 'drawElements'] as const) {
    const draw = (gl[name] as (...args: number[]) => void).bind(gl);
    (gl as unknown as Record<string, unknown>)[name] = (...args: number[]) => {
      now += 1;
      draw(...args);
    };
  }
  game.events.on(Phaser.Core.Events.POST_RENDER, () => {
    last = now;
    now = 0;
  });
  return () => last;
}

class PerfOverlay {
  private readonly el = document.createElement('pre');
  private readonly draws: () => number;
  private frameStart = 0;
  private lastFrame = 0;
  private shownAt = 0;
  private frames = 0;
  private frameMs = 0;
  private worstMs = 0;
  private workMs = 0;

  constructor(
    private readonly game: Phaser.Game,
    host: HTMLElement
  ) {
    this.el.className = 'perf-overlay';
    host.appendChild(this.el);
    this.draws = drawCounter(game);
    game.events.on(Phaser.Core.Events.PRE_STEP, this.begin, this);
    game.events.on(Phaser.Core.Events.POST_RENDER, this.end, this);
    game.events.once(Phaser.Core.Events.DESTROY, () => this.el.remove());
  }

  get hidden(): boolean {
    return this.el.hidden;
  }

  set hidden(hidden: boolean) {
    this.el.hidden = hidden;
  }

  private begin(): void {
    this.frameStart = performance.now();
  }

  private end(): void {
    const now = performance.now();
    this.workMs += now - this.frameStart;
    if (this.lastFrame) {
      const ms = now - this.lastFrame;
      this.frames += 1;
      this.frameMs += ms;
      this.worstMs = Math.max(this.worstMs, ms);
    }
    this.lastFrame = now;
    if (now - this.shownAt < REFRESH_MS || !this.frames) return;
    if (!this.el.hidden) this.show();
    this.shownAt = now;
    this.frames = this.frameMs = this.worstMs = this.workMs = 0;
  }

  private show(): void {
    const { scene, textures, renderer } = this.game;
    const objects = scene.getScenes(true)[0]?.children.list ?? [];
    const visible = objects.filter((o) => (o as Phaser.GameObjects.Image).visible).length;
    const ms = this.frameMs / this.frames;
    this.el.textContent = [
      `FPS       ${(1000 / ms).toFixed(0)}`,
      `Cuadro    ${ms.toFixed(1)} ms (peor ${this.worstMs.toFixed(0)})`,
      `Trabajo   ${(this.workMs / this.frames).toFixed(1)} ms`,
      `Objetos   ${objects.length} (${visible} visibles)`,
      `Dibujos   ${this.draws()}`,
      `Texturas  ${textures.getTextureKeys().length}`,
      `Mapa      ${lastLoad.map} ${lastLoad.ms.toFixed(0)} ms`,
      `Render    ${renderer.type === Phaser.WEBGL ? 'WebGL' : 'Canvas'}`,
    ].join('\n');
  }
}

/** F3 shows and hides it. Nothing is measured until the first time. */
export function setupPerfOverlay(game: Phaser.Game, host: HTMLElement): void {
  let overlay: PerfOverlay | null = null;
  const toggle = (): void => {
    if (!overlay) overlay = new PerfOverlay(game, host);
    else overlay.hidden = !overlay.hidden;
  };
  const onKey = (e: KeyboardEvent): void => {
    if (e.key !== 'F3') return;
    // The search bar of the browser
    e.preventDefault();
    if (!e.repeat) toggle();
  };
  window.addEventListener('keydown', onKey);
  game.events.once(Phaser.Core.Events.DESTROY, () => window.removeEventListener('keydown', onKey));
  if (new URLSearchParams(window.location.search).get('debug') === '1') game.events.once(Phaser.Core.Events.READY, toggle);
}
