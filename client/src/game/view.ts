// Phase 43: how much of the map fits in the game view, in pixels of the map. It has the shape of its place on the page.
// Phase 47: the canvas has the pixels of the screen, not the ones of the view: sharper, and up to half the pixels to draw.
import type { GraphicsQuality } from '../ui/quality';

/** Pixels drawn in every shape: a wider view shows more to the sides and a bit less up and down. */
const VIEW_AREA = 1_400_000;
const MIN_RATIO = 0.5;
const MAX_RATIO = 2.4;
/** Most canvas pixels for each pixel of the view: more would only make the pictures bigger. */
const MAX_SCALE: Record<GraphicsQuality, number> = { low: 1, medium: 1.25, high: 2 };

export let VIEW_WIDTH = 1280;
export let VIEW_HEIGHT = 960;
/** Canvas pixels for each pixel of the map. */
export let VIEW_SCALE = 1;

export const canvasWidth = (): number => Math.round(VIEW_WIDTH * VIEW_SCALE);
export const canvasHeight = (): number => Math.round(VIEW_HEIGHT * VIEW_SCALE);

/** Fits the view to its place on the page. True when it changed. */
export function fitView(hostWidth: number, hostHeight: number): boolean {
  if (hostWidth < 50 || hostHeight < 50) return false;
  const ratio = Math.max(MIN_RATIO, Math.min(MAX_RATIO, hostWidth / hostHeight));
  // Multiples of 8: the dark of the night is drawn 8 times smaller
  const height = Math.round(Math.sqrt(VIEW_AREA / ratio) / 8) * 8;
  const width = Math.round((height * ratio) / 8) * 8;
  if (width === VIEW_WIDTH && height === VIEW_HEIGHT) return false;
  VIEW_WIDTH = width;
  VIEW_HEIGHT = height;
  return true;
}

/** `share`: part of the pixels of the screen that a slow computer draws. True when it changed. */
export function fitPixels(hostWidth: number, hostHeight: number, quality: GraphicsQuality, share: number): boolean {
  if (hostWidth < 50 || hostHeight < 50) return false;
  const dpr = quality === 'low' ? 1 : window.devicePixelRatio || 1;
  const shown = Math.min(hostWidth / VIEW_WIDTH, hostHeight / VIEW_HEIGHT) * dpr;
  const scale = Math.max(0.3, Math.min(MAX_SCALE[quality], shown) * share);
  if (Math.abs(scale - VIEW_SCALE) < 0.005) return false;
  VIEW_SCALE = scale;
  return true;
}
