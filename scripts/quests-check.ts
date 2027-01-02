// Phase 51: checks the required steps of Valderroble and Solceniza, the survivors, the camp and the secret room on the real server code.
// Not part of the build. Run: npm run build --workspace=shared && npx tsx scripts/quests-check.ts
import os from 'node:os';
import path from 'node:path';
import {
  DUNGEON_FLOORS,
  ENEMY_COUNT_BY_PARTY,
  HUNTS,
  STORY,
  SURVIVORS,
  VILLAGER_REQUESTS,
  campNpc,
  decorBlocked,
  dungeonLock,
  isSolid,
  requestStatus,
  storyNow,
  trappedNpc,
  type RegionMap,
} from '../shared/dist/index.js';
import { RoomManager } from '../server/src/roomManager.js';
import { ENEMY_TEMPLATES } from '../server/src/mapContent.js';
import { getMapContent, getRegion } from '../server/src/worldMap.js';

const manager = new RoomManager(path.join(os.tmpdir(), 'quests-check-no-data'));
/* eslint-disable @typescript-eslint/no-explicit-any */
const rm = manager as any;
rm.scheduleSave = () => undefined;

const errors: string[] = [];
const check = (ok: boolean, msg: string): void => {
  console.log(`${ok ? 'OK ' : 'MAL'} ${msg}`);
  if (!ok) errors.push(msg);
};

/** Squares a player can reach from the start of a map; `open`: squares opened by a trigger. */
function reach(map: RegionMap, open = new Set<string>()): Set<string> {
  const blocked = decorBlocked(map);
  const seen = new Set([`${map.spawn.x},${map.spawn.y}`]);
  const queue = [map.spawn];
  for (const at of queue) {
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = at.x + dx;
      const y = at.y + dy;
      const key = `${x},${y}`;
      if (x < 0 || y < 0 || x >= map.width || y >= map.height || seen.has(key) || blocked.has(key)) continue;
      if (isSolid(map.tiles[y][x]) && !open.has(key)) continue;
      seen.add(key);
      queue.push({ x, y });
    }
  }
  return seen;
}
const beside = (seen: Set<string>, x: number, y: number): boolean => [-1, 0, 1].some((dx) => [-1, 0, 1].some((dy) => seen.has(`${x + dx},${y + dy}`)));

console.log('--- sitios');
for (const q of VILLAGER_REQUESTS) {
  const npc = getMapContent(q.map).npcs.find((n) => n.id === q.giver);
  check(Boolean(npc && beside(reach(getRegion(q.map)), npc.x, npc.y)), `${q.id}: se llega a ${q.giver} en ${q.map}`);
  if (q.goal.type === 'find') {
    const at = rm.lostSpots.get(q.id);
    check(reach(getRegion(at.map)).has(`${at.x},${at.y}`), `${q.id}: se llega a ${q.goal.thing.name} (${at.map} ${at.x},${at.y})`);
  }
  for (const s of q.spawn ?? []) {
    check(reach(getRegion(q.map)).has(`${s.x},${s.y}`), `${q.id}: sus enemigos están en un sitio libre (${s.x},${s.y})`);
    check(s.enemies.every((e) => ENEMY_TEMPLATES.has(e)), `${q.id}: enemigos conocidos`);
  }
}
for (const h of HUNTS) check(reach(getRegion(h.map)).has(`${h.x},${h.y}`) && h.friends.every((f) => ENEMY_TEMPLATES.has(f)), `caza ${h.name} en ${h.map}`);

let serial = 0;
function newRoom(size: number) {
  const ids = Array.from({ length: size }, () => `q${serial++}`);
  const made = manager.createRoom(ids[0], 'J1', 'Human');
  if ('error' in made) throw new Error(made.error);
  const { room } = made;
  ids.slice(1).forEach((id, i) => manager.joinRoom(id, room.code, `J${i + 2}`, 'Human'));
  room.phase = 'playing';
  const go = (map: string): void => {
    room.regionId = map;
    const { x, y } = getRegion(map).spawn;
    for (const p of room.players) Object.assign(p, { regionId: map, x, y });
    rm.npcs.delete(room.code);
  };
  const talk = (npc: string): any => {
    const n = manager.toPublicRoom(room).npcs?.find((s) => s.id === npc);
    if (!n) return { error: `no está ${npc}` };
    Object.assign(room.players[0], { x: n.x + 1, y: n.y });
    return manager.talkToNpc(ids[0], npc);
  };
  /** Touches the visible enemies `prefix` and wins or loses the fight. */
  const fight = (prefix: string, win = true): number => {
    const patrol = manager.toPublicRoom(room).patrols?.find((p) => p.id.startsWith(prefix));
    if (!patrol || !manager.startPatrolFight(room.code, patrol.id)) return 0;
    const count = room.combat!.enemies.length;
    for (const e of room.combat!.enemies) e.hp = win ? 0 : e.hp;
    if (!win) for (const p of room.players) p.hp = 0;
    rm.finishCombat(room, win);
    return count;
  };
  const lock = (map: string, to: string): string | null => dungeonLock(manager.toPublicRoom(room), map, getRegion(map).portals.find((p) => p.targetRegionId === to)!);
  const story = (): string => {
    manager.tickStory();
    return storyNow(room as any)!.step.id;
  };
  const pick = (id: string): void => {
    const at = rm.lostSpots.get(id);
    rm.trySidePickUp(room, room.players[0], at.x, at.y);
  };
  return { room, go, talk, fight, lock, story, pick };
}

for (const size of [1, 2, 4]) {
  console.log(`--- Valderroble, ${size} jugador(es)`);
  const t = newRoom(size);
  t.go('valderroble');
  t.story();
  check(/Anciano/.test(t.lock('valderroble', 'valderroble-bosque') ?? ''), `cerrado: ${t.lock('valderroble', 'valderroble-bosque')}`);
  check(t.lock('valderroble', 'valderroble-mina') === null, 'la Mina sigue abierta');
  check('story' in t.talk('anciano') && t.story() === 'cap1-peticiones', 'el Anciano da el paso de las 2 peticiones');
  console.log('   ', storyNow(t.room as any)!.line, '|', t.lock('valderroble', 'valderroble-bosque'));
  t.talk('nino');
  t.pick('pet-peonza');
  t.talk('nino');
  check(t.room.side!.done.includes('pet-peonza') && t.story() === 'cap1-peticiones', `una de dos: ${t.lock('valderroble', 'valderroble-bosque')}`);
  t.talk('granjero');
  check((manager.toPublicRoom(t.room).patrols ?? []).filter((p) => p.id.startsWith('req:')).length === 2, 'aparecen los trasgos junto al huerto');
  t.fight('req:', false);
  check(t.room.side!.active['pet-huerto'] === 0, 'perder no cuenta');
  rm.patrolRest.clear();
  rm.patrolState(t.room).list.forEach((p: any) => (p.out = true));
  let fights = 0;
  while (requestStatus(VILLAGER_REQUESTS.find((q) => q.id === 'pet-huerto')!, t.room as any) === 'active' && fights < 5) {
    check(t.fight('req:') === ENEMY_COUNT_BY_PARTY[size - 1], `combate de ${ENEMY_COUNT_BY_PARTY[size - 1]}`);
    fights++;
  }
  check((manager.toPublicRoom(t.room).patrols ?? []).length === 0, `los trasgos se van tras ${fights} combate(s)`);
  t.talk('granjero');
  check(t.story() === 'cap1-bosque' && t.lock('valderroble', 'valderroble-bosque') === null, 'el Bosque se abre');

  console.log(`--- Solceniza, ${size} jugador(es)`);
  t.room.story!.done = [...STORY[0].steps.map((s) => s.id)];
  t.room.visitedRegions.push('valderroble-bosque', 'solceniza');
  const floors = Object.keys(DUNGEON_FLOORS);
  SURVIVORS.forEach((s, i) => {
    t.go(s.floor);
    t.story();
    const next = floors[i + 1];
    // Half of the floors the other way round: first the survivor
    const beat = (): void => {
      if (DUNGEON_FLOORS[s.floor].opens === 'captain') rm.beatFloor(t.room, s.floor);
      else for (const tr of getMapContent(s.floor).triggers.filter((x) => x.opensStairs)) rm.pressSwitch(t.room, s.floor, tr.id);
    };
    const free = (): void => {
      t.talk(trappedNpc(s));
      if (s.goal.type === 'bring') {
        t.room.players[0].inventory[s.goal.item] = 1;
        t.talk(trappedNpc(s));
      } else if (s.goal.type === 'find') {
        t.pick(s.id);
        t.talk(trappedNpc(s));
      } else check(t.fight('req:') > 0, `${s.name}: sus enemigos salen al hablar`);
      check(t.room.side!.done.includes(s.id), `${s.name} está libre`);
    };
    const both = t.lock(s.floor, next);
    (size === 2 ? free : beat)();
    if (size !== 2) check((t.lock(s.floor, next) ?? '').includes(s.name), `${s.floor}: ${both} -> ${t.lock(s.floor, next)}`);
    else check(t.lock(s.floor, next) !== null, `${s.floor}: con el rescate solo -> ${t.lock(s.floor, next)}`);
    (size === 2 ? beat : free)();
    check(t.lock(s.floor, next) === null, `${s.floor}: la escalera se abre`);
    // It walks away and is gone
    t.room.players.forEach((p) => Object.assign(p, getRegion(s.floor).spawn));
    for (let n = 0; n < 400 && manager.toPublicRoom(t.room).npcs?.some((x) => x.id === trappedNpc(s)); n++) manager.tickNpcs();
    check(!manager.toPublicRoom(t.room).npcs?.some((x) => x.id === trappedNpc(s)), `${s.name} se ha ido`);
    if (s.floor === 'solceniza-3') t.talk('garrick');
    t.story();
  });
  check(t.story() === 'cap2-camara', 'la historia llega a la Cámara del Dragón');
  t.go('solceniza-3');
  const camp = manager.toPublicRoom(t.room).npcs?.map((n) => n.id) ?? [];
  check(SURVIVORS.every((s) => camp.includes(campNpc(s))), 'los 5 están en el campamento');
  t.talk('tablon-caza');
  check(HUNTS.every((h) => (t.room.side!.active[h.id] !== undefined) === (h.board === 'solceniza-3')), 'el tablón del campamento da sus 2 cazas');
  for (const h of HUNTS.filter((x) => x.board === 'solceniza-3')) {
    t.go(h.map);
    t.fight(`hunt:${h.id}`);
    check(t.room.side!.done.includes(h.id), `${h.name} cazado`);
  }
  for (const id of ['pet-garrick', 'pet-nuria', 'pet-mateo', 'pet-fermin']) {
    const q = VILLAGER_REQUESTS.find((r) => r.id === id)!;
    t.go(q.map);
    t.talk(q.giver);
    if (q.goal.type === 'kill') t.room.side!.active[id] = q.goal.count;
    else if (q.goal.type === 'find') {
      t.go(q.goal.map);
      t.pick(id);
      t.go(q.map);
    }
    const mats = JSON.stringify(t.room.players[0].materials);
    t.talk(q.giver);
    check(t.room.side!.done.includes(id) && JSON.stringify(t.room.players[0].materials) !== mats, `${id}: hecha, con materiales`);
  }
}

console.log('--- sala secreta');
{
  const map = getRegion('solceniza-4');
  const content = getMapContent('solceniza-4');
  const wall = content.triggers.find((x) => x.id === 'pared-hueca')!;
  const sw = wall.actions.find((a) => a.type === 'switch') as { squares: Array<[number, number]> };
  const before = reach(map);
  const after = reach(map, new Set(sw.squares.map(([x, y]) => `${x},${y}`)));
  check(before.has(`${wall.x},${wall.y}`), 'se llega a la pared');
  for (const s of content.secrets) check(!before.has(`${s.x},${s.y}`) && after.has(`${s.x},${s.y}`), `${s.id}: solo con la pared abierta`);
  check(content.secrets.length === 3, 'los 3 premios están');
}

console.log('--- partidas viejas');
{
  const t = newRoom(1);
  t.room.story = { started: ['cap1', 'cap2'], done: [...STORY[0].steps, ...STORY[1].steps.slice(0, 5)].map((s) => s.id).filter((id) => !/peticiones|rescate/.test(id)), fights: 0 };
  t.room.visitedRegions.push('valderroble-bosque', 'solceniza', 'solceniza-2');
  t.room.openStairs = ['solceniza', 'solceniza-2'];
  t.go('solceniza-3');
  t.story();
  check(!storyNow(t.room as any)!.step.quiet && t.lock('solceniza-2', 'solceniza-3') === null, `sigue donde estaba: ${storyNow(t.room as any)!.step.id}`);
  check(t.lock('valderroble', 'valderroble-bosque') === null, 'el Bosque sigue abierto');
}

console.log(errors.length ? `\n${errors.length} errores:\n${errors.join('\n')}` : '\nTodo bien');
process.exit(errors.length ? 1 : 0);
