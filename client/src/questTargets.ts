// Where the quests go: used by the star of the minimap and by the quest tracker (Phase 39).
import {
  AREA_KEYS,
  BOSS_KEY_BY_REGION,
  VILLAGER_REQUESTS,
  areaHub,
  decorBlocked,
  isSolid,
  requestEnd,
  requestStatus,
  requestsLeft,
  storyNow,
  survivorOf,
  type PublicRoomState,
  type RegionMap,
  type TileType,
  type VillagerRequest,
} from '@tbd/shared';

export interface Point {
  x: number;
  y: number;
}

/** Phase 51: where a request goes on this map: who asks or waits for it, its enemies or the lost thing. */
export function requestTargets(q: VillagerRequest, room: PublicRoomState): Point[] {
  const status = requestStatus(q, room);
  const npc = (id: string, map: string): Point[] => (map === room.regionId ? (room.npcs ?? []).filter((n) => n.id === id) : []);
  if (status === 'new') return npc(q.giver, q.map);
  if (status === 'ready') return npc(requestEnd(q).npc, requestEnd(q).map);
  if (status !== 'active') return [];
  if (q.goal.type === 'find') return (room.side?.spots ?? []).filter((s) => s.kind === 'lost' && s.id === q.id);
  return q.spawn && q.map === room.regionId ? (room.patrols ?? []).filter((p) => p.id.startsWith(`req:${q.id}:`)) : [];
}

/** Where the main story goes next on this map: a villager, a captain, a boss, a key piece... or the portal towards them. */
export function objective(room: PublicRoomState): Point | null {
  const { map } = room;
  const now = room.story ? storyNow(room) : null;
  if (now?.locked) return null;
  const o = now?.step.objective;
  if (now && o && o.type !== 'keys') {
    if (now.map !== room.regionId) return wayTo(map, now.map);
    switch (o.type) {
      case 'talk':
        return room.npcs?.find((n) => n.id === o.npc) ?? null;
      case 'captain':
        return findTile(map, 'captain');
      case 'boss':
        return findTile(map, 'boss');
      case 'secret':
        return map.secrets?.find((s) => s.id === o.secret) ?? null;
      case 'fight':
        return findTile(map, 'combat');
      case 'requests': {
        const next = requestsLeft(room, o.ids)[0];
        return (next && requestTargets(next, room)[0]) ?? null;
      }
      case 'rescue': {
        const q = VILLAGER_REQUESTS.find((r) => r.id === survivorOf(o.map)?.id);
        return (q && requestTargets(q, room)[0]) ?? null;
      }
      default:
        return null;
    }
  }
  if (room.story && !now) return null;
  const hub = areaHub(room.regionId);
  const key = AREA_KEYS[hub];
  if (!key) return null;
  const have = new Set(room.keyPieces ?? []);
  const piece = key.pieces.find((p) => !have.has(p.id));
  const bossKey = BOSS_KEY_BY_REGION[hub]?.id;
  if (!piece && bossKey && room.bossKeys.includes(bossKey)) return null;
  const area = piece?.area ?? key.gateArea;
  if (area === room.regionId) {
    const spot = piece && map.secrets?.find((s) => s.piece === piece.id);
    return spot ?? findTile(map, piece ? 'captain' : 'boss');
  }
  return wayTo(map, area);
}

/** The portal towards a map: straight, through the village, or the door of this house. */
export function wayTo(map: RegionMap, area: string): Point | null {
  const to = (id: string): Point | undefined => map.portals.find((p) => p.targetRegionId === id);
  return to(area) ?? to(areaHub(map.id)) ?? (map.interior ? map.portals[0] : null) ?? null;
}

function findTile(map: RegionMap, tile: TileType): Point | null {
  for (let y = 0; y < map.height; y++) {
    const x = map.tiles[y].indexOf(tile);
    if (x >= 0) return { x, y };
  }
  return null;
}

/** Every square of a kind: the nearest one counts. */
export function tilesOf(map: RegionMap, tile: TileType): Point[] {
  const out: Point[] = [];
  map.tiles.forEach((row, y) => row.forEach((t, x) => t === tile && out.push({ x, y })));
  return out;
}

const MAX_FIELDS = 24;

/** Steps from every square to the nearest target, walking around walls, water and trees. */
export class StepMap {
  private map: RegionMap | null = null;
  private readonly fields = new Map<string, Int32Array>();

  /** Null when there is no target or no way to it. */
  steps(map: RegionMap, targets: Point[], from: Point): number | null {
    if (!targets.length) return null;
    if (this.map !== map) {
      this.map = map;
      this.fields.clear();
    }
    const key = targets.map((t) => `${t.x},${t.y}`).join(' ');
    let field = this.fields.get(key);
    if (!field) {
      // Villagers and patrols walk: do not keep every square they were on
      if (this.fields.size >= MAX_FIELDS) this.fields.clear();
      field = this.flood(map, targets);
      this.fields.set(key, field);
    }
    const n = field[from.y * map.width + from.x];
    return n === undefined || n < 0 ? null : n;
  }

  private flood(map: RegionMap, targets: Point[]): Int32Array {
    const { width, height } = map;
    const blocked = decorBlocked(map);
    const field = new Int32Array(width * height).fill(-1);
    const queue: number[] = [];
    // Phase 41: through lava only to the squares with no other way
    const lava: number[] = [];
    for (const { x, y } of targets) {
      if (x < 0 || y < 0 || x >= width || y >= height) continue;
      field[y * width + x] = 0;
      queue.push(y * width + x);
    }
    for (let head = 0; head < queue.length || lava.length > 0; head++) {
      if (head === queue.length) queue.push(...lava.splice(0));
      const i = queue[head];
      const x = i % width;
      const y = (i - x) / width;
      for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
        if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
        const n = ny * width + nx;
        const tile = map.tiles[ny][nx];
        if (field[n] >= 0 || isSolid(tile) || blocked.has(`${nx},${ny}`)) continue;
        field[n] = field[i] + 1;
        (tile === 'lava' ? lava : queue).push(n);
      }
    }
    return field;
  }
}
