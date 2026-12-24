// Click-to-walk: the way around trees, houses, walls and water.

export interface Step {
  x: number;
  y: number;
}

export interface PathGrid {
  width: number;
  height: number;
  walkable: (x: number, y: number) => boolean;
  /** Squares that do something when stepped on (portals, fights...): only crossed when there is no other way. */
  avoid: (x: number, y: number) => boolean;
  /** Phase 41: lava: only crossed when there is no other way at all. */
  burns: (x: number, y: number) => boolean;
}

const AVOID_COST = 40;
/** More than any way around. */
const BURN_COST = 1e6;
/** Tiny: between ways of the same length, the one closest to a straight line wins. */
const LINE_COST = 1e-4;

/**
 * Steps from `from` (not included) to `to`. If `to` cannot be reached, they lead to the closest square that can.
 * Empty when there is nowhere better to go.
 */
export function findPath(grid: PathGrid, from: Step, to: Step): Step[] {
  const { width, height } = grid;
  const size = width * height;
  const start = from.y * width + from.x;
  const goal = to.y * width + to.x;
  const cost = new Float64Array(size).fill(Infinity);
  const prev = new Int32Array(size).fill(-1);
  const done = new Uint8Array(size);
  // Binary heap of [cost, square]
  const heap: Array<[number, number]> = [];
  const push = (item: [number, number]): void => {
    let i = heap.push(item) - 1;
    while (i > 0) {
      const up = (i - 1) >> 1;
      if (heap[up][0] <= item[0]) break;
      heap[i] = heap[up];
      i = up;
    }
    heap[i] = item;
  };
  const pop = (): [number, number] => {
    const top = heap[0];
    const last = heap.pop()!;
    if (heap.length === 0) return top;
    let i = 0;
    for (;;) {
      let child = i * 2 + 1;
      if (child >= heap.length) break;
      if (child + 1 < heap.length && heap[child + 1][0] < heap[child][0]) child++;
      if (heap[child][0] >= last[0]) break;
      heap[i] = heap[child];
      i = child;
    }
    heap[i] = last;
    return top;
  };

  const distance = (i: number): number => Math.abs((i % width) - to.x) + Math.abs(Math.floor(i / width) - to.y);
  cost[start] = 0;
  push([0, start]);
  let best = start;
  while (heap.length > 0) {
    const i = pop()[1];
    if (done[i]) continue;
    done[i] = 1;
    // Nobody burns just to stand a little closer to a square that cannot be reached
    if (i === goal || (cost[i] < BURN_COST && distance(i) < distance(best))) best = i;
    if (i === goal) break;
    const x = i % width;
    const y = Math.floor(i / width);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= width || ny >= height || !grid.walkable(nx, ny)) continue;
      const n = ny * width + nx;
      if (done[n]) continue;
      const offLine = Math.abs((nx - from.x) * (to.y - from.y) - (ny - from.y) * (to.x - from.x)) / (width + height);
      const next = cost[i] + 1 + offLine * LINE_COST + (n === goal ? 0 : grid.burns(nx, ny) ? BURN_COST : grid.avoid(nx, ny) ? AVOID_COST : 0);
      if (next >= cost[n]) continue;
      cost[n] = next;
      prev[n] = i;
      push([next, n]);
    }
  }

  const path: Step[] = [];
  for (let i = best; i !== start; i = prev[i]) path.push({ x: i % width, y: Math.floor(i / width) });
  return path.reverse();
}
