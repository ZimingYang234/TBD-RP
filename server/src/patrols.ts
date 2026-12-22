// Phase 29: visible enemies that walk a route, chase the players they see and go back.
// Only the rules of one patrol; roomManager.ts knows the map and the players.
import {
  PATROL_ALERT_MS,
  PATROL_BLIND_MS,
  PATROL_CHASE_MS,
  PATROL_CHASE_SQUARES,
  PATROL_SIGHT,
  PATROL_WALK_MS,
} from '@tbd/shared';

export interface Square {
  x: number;
  y: number;
}

export interface Patrol extends Square {
  id: string;
  enemies: string[];
  elite: boolean;
  /** Made by the game (not in the editor): the party size decides how many of its enemies fight. */
  auto: boolean;
  /** Each square is next to the one before. */
  route: Square[];
  /** Where it is on its route, and which way it goes. */
  at: number;
  dir: 1 | -1;
  mode: 'route' | 'chase' | 'back';
  target: string | null;
  /** Squares walked in this chase. */
  chased: number;
  /** Times in a row it could not go back. */
  stuck: number;
  nextAt: number;
  /** It sees nobody until then (just back from a chase). */
  blindUntil: number;
  /** On the map (false: beaten a moment ago, or no room for it). */
  out: boolean;
}

/** A player that can be chased. */
export interface Prey extends Square {
  id: string;
  /** In tall grass. */
  hidden: boolean;
}

export interface PatrolWorld {
  now: number;
  /** Ground a patrol can be on, with nobody it must walk around. */
  free: (x: number, y: number) => boolean;
  blocksSight: (x: number, y: number) => boolean;
  prey: Prey[];
}

/** Longest way it works out (a chase and the way back are shorter). */
const MAX_WAY = 30;
const DIRS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
] as const;

const keyOf = (s: Square): string => `${s.x},${s.y}`;
const same = (a: Square, b: Square): boolean => a.x === b.x && a.y === b.y;

export function inSight(a: Square, b: Square): boolean {
  return (a.x - b.x) ** 2 + (a.y - b.y) ** 2 <= PATROL_SIGHT ** 2;
}

/** Nothing that blocks the sight on the straight line between two squares. */
export function clearLine(a: Square, b: Square, blocks: (x: number, y: number) => boolean): boolean {
  const steps = Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y));
  for (let i = 1; i < steps; i++) {
    if (blocks(Math.round(a.x + ((b.x - a.x) * i) / steps), Math.round(a.y + ((b.y - a.y) * i) / steps))) return false;
  }
  return true;
}

/** Steps to every square reachable from `from`, up to `max` away. */
function distances(from: Square, max: number, free: (x: number, y: number) => boolean, until?: Square): Map<string, number> {
  const dist = new Map([[keyOf(from), 0]]);
  const queue = [from];
  for (let i = 0; i < queue.length; i++) {
    const s = queue[i];
    const d = dist.get(keyOf(s))!;
    if (d >= max || (until && same(s, until))) break;
    for (const [dx, dy] of DIRS) {
      const n = { x: s.x + dx, y: s.y + dy };
      if (dist.has(keyOf(n)) || !(free(n.x, n.y) || (until && same(n, until)))) continue;
      dist.set(keyOf(n), d + 1);
      queue.push(n);
    }
  }
  return dist;
}

/** First step of the shortest way to a square; null when there is none. */
function stepTo(from: Square, to: Square, free: (x: number, y: number) => boolean): Square | null {
  if (!free(to.x, to.y)) return null;
  const dist = distances(to, MAX_WAY, free, from);
  const mine = dist.get(keyOf(from));
  if (!mine) return null;
  const next = DIRS.map(([dx, dy]) => ({ x: from.x + dx, y: from.y + dy })).filter((s) => dist.get(keyOf(s)) === mine - 1);
  // Of two ways of the same length, the longer side first: it looks like a straight run
  const spread = (s: Square): number => Math.max(Math.abs(s.x - to.x), Math.abs(s.y - to.y));
  return next.sort((a, b) => spread(a) - spread(b))[0] ?? null;
}

/** A route of a few squares from `start` for a patrol the editor did not place. */
export function randomRoute(start: Square, length: number, free: (x: number, y: number) => boolean): Square[] {
  const dist = distances(start, length, free);
  const far = Math.max(...dist.values());
  const ends = [...dist].filter(([, d]) => d === far).map(([k]) => k);
  const [x, y] = ends[Math.floor(Math.random() * ends.length)].split(',').map(Number);
  const route: Square[] = [{ x, y }];
  for (let d = far - 1; d >= 0; d--) {
    const last = route[route.length - 1];
    const back = DIRS.map(([dx, dy]) => ({ x: last.x + dx, y: last.y + dy })).filter((s) => dist.get(keyOf(s)) === d);
    route.push(back[Math.floor(Math.random() * back.length)]);
  }
  return route.reverse();
}

/** Puts it at the start of its route. */
export function resetPatrol(p: Patrol, now: number): void {
  Object.assign(p, { ...p.route[0], at: 0, dir: 1, mode: 'route', target: null, chased: 0, stuck: 0, nextAt: now + PATROL_WALK_MS, blindUntil: 0 });
}

/** One look around and at most one step. `touched` = it reached a player: the fight starts. */
export function tickPatrol(p: Patrol, w: PatrolWorld): { changed: boolean; touched?: string } {
  if (p.mode === 'route' && w.now >= p.blindUntil) {
    const seen = w.prey
      .filter((q) => !q.hidden && inSight(p, q) && clearLine(p, q, w.blocksSight))
      .sort((a, b) => Math.abs(a.x - p.x) + Math.abs(a.y - p.y) - Math.abs(b.x - p.x) - Math.abs(b.y - p.y))[0];
    if (seen) {
      p.mode = 'chase';
      p.target = seen.id;
      p.chased = 0;
      p.nextAt = w.now + PATROL_ALERT_MS;
      return { changed: true };
    }
  }
  if (w.now < p.nextAt) return { changed: false };

  let changed = false;
  let next: Square | null = null;
  if (p.mode === 'chase') {
    const target = w.prey.find((q) => q.id === p.target);
    if (target && !target.hidden && p.chased < PATROL_CHASE_SQUARES) next = stepTo(p, target, w.free);
    if (next) p.chased += 1;
    else {
      p.mode = 'back';
      p.target = null;
      p.stuck = 0;
      changed = true;
    }
  }
  if (p.mode === 'back') {
    const home = p.route[p.at];
    if (same(p, home)) {
      p.mode = 'route';
      p.blindUntil = w.now + PATROL_BLIND_MS;
    } else {
      next = stepTo(p, home, w.free);
      // The way closed behind it (a door): it appears on its route again
      if (!next && ++p.stuck >= 10 && w.free(home.x, home.y) && !w.prey.some((q) => same(q, home))) next = home;
      if (next) p.stuck = 0;
    }
  }
  if (p.mode === 'route' && p.route.length > 1) {
    if (!p.route[p.at + p.dir]) p.dir = p.dir === 1 ? -1 : 1;
    const to = p.route[p.at + p.dir];
    if (w.free(to.x, to.y)) {
      next = to;
      p.at += p.dir;
    } else {
      // Something is in the way: it turns round
      p.dir = p.dir === 1 ? -1 : 1;
    }
  }
  // From the planned time, not from now: the clock of the server is coarser than a step
  p.nextAt = Math.max(p.nextAt, w.now - PATROL_WALK_MS / 2) + (p.mode === 'chase' ? PATROL_CHASE_MS : PATROL_WALK_MS);
  if (!next) return { changed };
  p.x = next.x;
  p.y = next.y;
  const touched = w.prey.find((q) => same(q, p));
  return { changed: true, ...(touched ? { touched: touched.id } : {}) };
}
