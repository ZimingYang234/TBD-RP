// Phase 43: how much of the map fits in the game view, in pixels of the map. It has the shape of its place on the page.

/** Pixels drawn in every shape: a wider view shows more to the sides and a bit less up and down. */
const VIEW_AREA = 1_400_000;
const MIN_RATIO = 0.5;
const MAX_RATIO = 2.4;

export let VIEW_WIDTH = 1280;
export let VIEW_HEIGHT = 960;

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
