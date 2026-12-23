// Phase 34: the frames per second of the first seconds on a map, to lower the quality on a slow computer.
const CHECK_MS = 5000;
const MIN_FPS = 40;
/** Longer than this between two frames: the tab was hidden or a window was open. */
const GAP_MS = 500;

export class FpsCheck {
  private running = false;
  private last = 0;
  private time = 0;
  private frames = 0;

  start(): void {
    this.running = true;
    this.last = this.time = this.frames = 0;
  }

  stop(): void {
    this.running = false;
  }

  /** Every frame. `playing`: the map moves and nothing covers it. True once, when the map turned out slow. */
  frame(playing: boolean): boolean {
    if (!this.running) return false;
    const now = performance.now();
    const ms = now - this.last;
    const counts = playing && this.last > 0 && ms < GAP_MS;
    this.last = playing ? now : 0;
    if (!counts) return false;
    this.time += ms;
    this.frames += 1;
    if (this.time < CHECK_MS) return false;
    this.running = false;
    return (this.frames * 1000) / this.time < MIN_FPS;
  }
}
