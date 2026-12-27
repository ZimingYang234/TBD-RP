// Phase 47: watches the frames per second all the time and takes pixels and effects away, step by step, when the computer is slow.
const WINDOW_MS = 2500;
const MIN_FPS = 48;
/** Longer than this between two frames: the tab was hidden or a window was open. */
const GAP_MS = 500;
const LEVEL_KEY = 'tbd_pace_v1';

/** `share`: part of the pixels of the screen (each side). `effects`: light over the whole screen (bloom, sun rays). */
const LEVELS = [
  { share: 1, effects: true },
  { share: 0.85, effects: true },
  { share: 0.85, effects: false },
  { share: 0.7, effects: false },
] as const;

function savedLevel(): number {
  try {
    return Math.max(0, Math.min(LEVELS.length - 1, Number(window.localStorage.getItem(LEVEL_KEY)) || 0));
  } catch {
    return 0;
  }
}

export class Pace {
  private at = savedLevel();
  private running = false;
  private last = 0;
  private time = 0;
  private frames = 0;
  private slow = 0;

  get level(): (typeof LEVELS)[number] {
    return LEVELS[this.at];
  }

  start(): void {
    this.running = true;
    this.last = this.time = this.frames = this.slow = 0;
  }

  stop(): void {
    this.running = false;
  }

  /** The player chose a quality: all of it again. */
  reset(): void {
    this.save(0);
    this.start();
  }

  private save(at: number): void {
    this.at = at;
    try {
      window.localStorage.setItem(LEVEL_KEY, String(at));
    } catch {
      // Ignore storage errors in restricted environments
    }
  }

  /** Every frame. `playing`: the map moves and nothing covers it. 'less': a new level. 'end': slow, and no level is left. */
  frame(playing: boolean): 'less' | 'end' | null {
    if (!this.running) return null;
    const now = performance.now();
    const ms = now - this.last;
    const counts = playing && this.last > 0 && ms < GAP_MS;
    this.last = playing ? now : 0;
    if (!counts) return null;
    this.time += ms;
    this.frames += 1;
    if (this.time < WINDOW_MS) return null;
    const fps = (this.frames * 1000) / this.time;
    this.time = this.frames = 0;
    // Twice in a row: one slow moment is not a slow computer
    this.slow = fps < MIN_FPS ? this.slow + 1 : 0;
    if (this.slow < 2) return null;
    this.slow = 0;
    if (this.at >= LEVELS.length - 1) {
      this.running = false;
      return 'end';
    }
    this.save(this.at + 1);
    return 'less';
  }
}
