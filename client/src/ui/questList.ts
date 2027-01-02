// Phase 39: every quest of the room as the tracker shows it, and which ones are pinned.
import {
  AREA_KEYS,
  BOSS_KEY_BY_REGION,
  COLLECTIBLE_SETS,
  HUNTS,
  REGION_INFO,
  STORY,
  VILLAGER_REQUESTS,
  areaHub,
  requestEnd,
  requestStatus,
  requestsLeft,
  storyNow,
  type PublicRoomState,
} from '@tbd/shared';
import { objective, requestTargets, tilesOf, type Point } from '../questTargets';

export interface QuestObjective {
  /** The same while it is the same thing to do. */
  key: string;
  text: string;
  now?: number;
  total?: number;
  /** Map where it is; without it, anywhere. */
  map?: string;
  /** Its squares when that map is the current one. */
  at?: Point[];
}

export interface TrackedQuest {
  /** Also the id of its row in the quest log. */
  id: string;
  icon: string;
  name: string;
  objective: QuestObjective;
}

/** Besides the main story. */
export const MAX_PINNED = 4;
export const MAIN_QUEST = 'main';

const cap = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

function mainQuest(room: PublicRoomState): TrackedQuest | null {
  const now = room.story ? storyNow(room) : null;
  if (!now) return null;
  const o = now.step.objective;
  const here = now.map === room.regionId;
  const spot = here ? objective(room) : null;
  const quest = (thing: QuestObjective): TrackedQuest => ({ id: MAIN_QUEST, icon: '📜', name: `Capítulo ${now.chapter.number} · ${now.chapter.title}`, objective: thing });
  const base = { key: `step:${now.step.id}`, text: now.line, map: now.locked ? undefined : now.map, at: spot ? [spot] : [] };
  if (o.type === 'fight') return quest({ ...base, text: now.step.text, now: Math.min(o.count, room.story?.fights ?? 0), total: o.count, at: here ? tilesOf(room.map, 'combat') : [] });
  if (o.type === 'requests') return quest({ ...base, text: now.line.replace(/ \(\d+\/\d+\)/, ''), now: o.ids.length - requestsLeft(room, o.ids).length, total: o.ids.length });
  if (o.type === 'keys') {
    const { pieces } = AREA_KEYS[o.hub];
    const have = room.keyPieces ?? [];
    const next = pieces.find((p) => !have.includes(p.id));
    if (next) return quest({ ...base, key: `piece:${next.id}`, text: `${cap(next.step)}. Fragmentos`, now: pieces.filter((p) => have.includes(p.id)).length, total: pieces.length });
  }
  return quest(base);
}

/** Phase 13: the area key of the worlds whose key is not part of the main story. */
function areaQuest(room: PublicRoomState): TrackedQuest | null {
  const hub = areaHub(room.regionId);
  const key = AREA_KEYS[hub];
  if (!key || STORY.some((c) => c.steps.some((s) => s.objective.type === 'keys' && s.objective.hub === hub))) return null;
  const have = room.keyPieces ?? [];
  const next = key.pieces.find((p) => !have.includes(p.id));
  const bossKey = BOSS_KEY_BY_REGION[hub]?.id;
  if (!next && bossKey && (room.bossKeys ?? []).includes(bossKey)) return null;
  const quest = (thing: QuestObjective): TrackedQuest => ({ id: `area:${hub}`, icon: '❗', name: key.name, objective: thing });
  return next
    ? quest({ key: `piece:${next.id}`, text: `${cap(next.step)}. Fragmentos`, now: key.pieces.length - key.pieces.filter((p) => !have.includes(p.id)).length, total: key.pieces.length, map: next.area })
    : quest({ key: `gate:${hub}`, text: `Vence al jefe del ${REGION_INFO[key.gateArea]?.name ?? 'reino'}`, map: key.gateArea });
}

/** Everything that can be on the tracker, the main story apart. */
function sideQuests(room: PublicRoomState): TrackedQuest[] {
  const out: TrackedQuest[] = [];
  const area = areaQuest(room);
  if (area) out.push(area);
  const { side, regionId, map } = room;
  const npc = (id: string): Point[] => (room.npcs ?? []).filter((n) => n.id === id);
  for (const q of side ? VILLAGER_REQUESTS : []) {
    const status = requestStatus(q, room);
    if (status !== 'active' && status !== 'ready') continue;
    const { goal } = q;
    const quest = (thing: QuestObjective): void => void out.push({ id: q.id, icon: '❗', name: q.title, objective: thing });
    if (status === 'ready') {
      const end = requestEnd(q);
      const who = goal.type === 'talk' ? `Habla con ${goal.name}` : 'Vuelve a por la recompensa';
      quest({ key: `back:${q.id}`, text: who, map: end.map, at: end.map === regionId ? npc(end.npc) : [] });
    } else if (goal.type === 'kill') quest({ key: `goal:${q.id}`, text: goal.enemy, now: side!.active[q.id] ?? 0, total: goal.count, ...(q.spawn ? { map: q.map, at: requestTargets(q, room) } : {}) });
    else if (goal.type === 'guards') quest({ key: `goal:${q.id}`, text: `Vence a ${goal.name}`, map: q.map, at: requestTargets(q, room) });
    else if (goal.type === 'find') quest({ key: `goal:${q.id}`, text: `Busca: ${goal.thing.name}`, map: goal.map, at: goal.map === regionId ? (side!.spots ?? []).filter((s) => s.kind === 'lost' && s.id === q.id) : [] });
    else quest({ key: `goal:${q.id}`, text: q.text });
  }
  for (const h of HUNTS) {
    if (side?.active[h.id] === undefined) continue;
    out.push({ id: h.id, icon: '❗', name: `Caza: ${h.name}`, objective: { key: `goal:${h.id}`, text: `Vence a ${h.name}`, map: h.map, at: h.map === regionId ? [h] : [] } });
  }
  for (const t of room.boardTasks ?? []) {
    const from = t.portalKey.split(':')[0];
    out.push({
      id: `board:${t.portalKey}`,
      icon: '📌',
      name: `Tablón hacia ${t.destination}`,
      objective: { key: `goal:board:${t.portalKey}`, text: t.kind === 'event' ? 'Eventos' : 'Combates', now: t.progress, total: t.target, map: from, at: from === regionId ? tilesOf(map, t.kind === 'event' ? 'event' : 'combat') : [] },
    });
  }
  if (room.quest) out.push({ id: 'hud', icon: '📌', name: room.quest.title, objective: { key: `goal:hud:${room.quest.id}`, text: 'Combates ganados', now: room.quest.progress, total: room.quest.target } });
  for (const [where, n] of Object.entries(side?.sets ?? {})) {
    const set = COLLECTIBLE_SETS[where];
    // Its squares are a secret: only the map
    if (set && !side!.done.includes(set.id)) out.push({ id: set.id, icon: '❗', name: set.name, objective: { key: `goal:${set.id}`, text: `Encuentra: ${set.thing.name}`, now: n.found, total: n.total, map: where } });
  }
  return out;
}

/** The thing to do is done, not just out of sight. */
export function objectiveDone(key: string, room: PublicRoomState): boolean {
  const cut = key.indexOf(':');
  const id = key.slice(cut + 1);
  switch (key.slice(0, cut)) {
    case 'step':
      return Boolean(room.story?.done.includes(id));
    case 'piece':
      return Boolean(room.keyPieces?.includes(id));
    case 'back':
      return Boolean(room.side?.done.includes(id));
    case 'goal': {
      if (id.startsWith('hud:')) return room.quest?.id !== id.slice('hud:'.length);
      if (id.startsWith('board:')) return !(room.boardTasks ?? []).some((t) => `board:${t.portalKey}` === id);
      const request = VILLAGER_REQUESTS.find((q) => q.id === id);
      return Boolean(room.side?.done.includes(id)) || Boolean(request && requestStatus(request, room) === 'ready');
    }
    default:
      return false;
  }
}

// ---------------------------------------------------------------- pins

const PINS_KEY = 'tbd_quest_pins';

/** What the player chose; the rest go by default: all but the collections. */
interface Pins {
  /** Newest first. */
  on: string[];
  off: string[];
}

let pins: Pins | null = null;

function loadPins(): Pins {
  if (pins) return pins;
  const list = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);
  try {
    const saved = JSON.parse(localStorage.getItem(PINS_KEY) ?? '{}') as Partial<Pins> | null;
    pins = { on: list(saved?.on), off: list(saved?.off) };
  } catch {
    pins = { on: [], off: [] };
  }
  return pins;
}

function pinned(room: PublicRoomState): TrackedQuest[] {
  const { on, off } = loadPins();
  const all = sideQuests(room);
  const sets = new Set(Object.values(COLLECTIBLE_SETS).map((s) => s.id));
  const chosen = on.map((id) => all.find((q) => q.id === id)).filter((q): q is TrackedQuest => q !== undefined);
  return [...chosen, ...all.filter((q) => !on.includes(q.id) && !off.includes(q.id) && !sets.has(q.id))].slice(0, MAX_PINNED);
}

/** What the tracker shows: the main story and up to MAX_PINNED more. */
export function trackedQuests(room: PublicRoomState): TrackedQuest[] {
  const main = mainQuest(room);
  return [...(main ? [main] : []), ...pinned(room)];
}

export const isPinned = (room: PublicRoomState, id: string): boolean => pinned(room).some((q) => q.id === id);

/** On: it goes first, and with MAX_PINNED already there the last one leaves. */
export function togglePin(room: PublicRoomState, id: string): void {
  const { on, off } = loadPins();
  const was = isPinned(room, id);
  pins = { on: [...(was ? [] : [id]), ...on.filter((x) => x !== id)], off: [...(was ? [id] : []), ...off.filter((x) => x !== id)] };
  try {
    localStorage.setItem(PINS_KEY, JSON.stringify(pins));
  } catch {
    // storage blocked: only for this session
  }
}
