// Phase 46: how long and how hard every fight is for a typical player, on the real fight engine. Not part of the build.
// Run: npm run sim                                  every map of Valderroble (levels 1, 5, 10) and Solceniza, 1 and 2 players
//      npm run sim -- valderroble-mina              one map (or a whole world: valderroble, solceniza)
//      npm run sim -- solceniza-3 14 2              one map, one level, 1-4 players
//      FIGHTS=1000 npm run sim -- valderroble       more fights per row (default 300)
import { execFile } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import {
  AREA_CAPTAINS,
  BOSS_AREA_BY_HUB,
  DUNGEON_FLOORS,
  ENEMY_COUNT_BY_PARTY,
  HEAVY_MULT,
  HUNTS,
  MANA,
  ITEMS_BY_ID,
  MAX_PLAYERS,
  REGION_BOSSES,
  REGION_ENEMIES,
  SUBCLASSES,
  areaHub,
  damageReduction,
  learnedActions,
  mapLevels,
  partyFactor,
  skillReady,
  talentError,
  talentPointsLeft,
  treeOf,
  type CombatEnemy,
  type HuntDef,
  type PlayerState,
  type SubclassId,
} from '../../shared/dist/index.js';
import { buildGuide, refreshIntents } from '../src/combatGuide.js';
import { spawnFromTemplates } from '../src/enemies.js';
import { RoomManager } from '../src/roomManager.js';
import { getRegion } from '../src/worldMap.js';

const FIGHTS = Number(process.env.FIGHTS) || 300;
/** Below this level nobody has a subclass (nor talents worth counting). */
const SUBCLASS_LEVEL = 5;
const POTION_UNDER = 0.35;
/** `timing` fights: the group starts every enemy turn with this much life at least. */
const SAFE_HP = 0.8;
const MAX_STEPS = 1500;
const VALDERROBLE_LEVELS = [1, 5, 10];
const SUBS = Object.keys(SUBCLASSES) as SubclassId[];
const RARE = (kind: string) => Object.values(ITEMS_BY_ID).filter((x) => x.kind === kind && x.rarity === 'raro' && !x.crafted);
const WEAPONS = RARE('weapon');
const ARMORS = RARE('armor');
/** Upgrades somebody of this level has on their gear: +1 every 5 levels, +3 at most in these worlds. */
const forgeAt = (level: number): number => Math.min(3, Math.floor(level / 5));

const manager = new RoomManager(path.join(os.tmpdir(), 'sim-no-data'));
// The private parts the simulation needs. Nothing is written to disk
const rm = manager as unknown as {
  scheduleSave: () => void;
  levelUpOnce: (p: PlayerState, room: null) => void;
  syncSubclassHp: (p: PlayerState) => void;
  setEquipped: (p: PlayerState, slot: string, id: string) => void;
  applyItemStats: (p: PlayerState, id: string, sign: 1) => void;
  playerDef: (room: unknown, p: PlayerState) => number;
  rooms: Map<string, unknown>;
  combatTileCooldowns: Map<string, number>;
  patrolState: (room: { regionId: string }) => unknown;
};
rm.scheduleSave = () => undefined;
// Nobody walks on the map here, and placing its enemies takes longer than the fight
rm.patrolState = (room) => ({ regionId: room.regionId, list: [], calmUntil: 0, fighting: null });

const pick = <T>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)];

/** `mix`: a random group of the map, as in the game (its mini-bosses apart); `elite`: the same with an elite. */
type Foe = { kind: 'normal' | 'mini' | 'mix' | 'elite'; name: string } | { kind: 'captain' | 'boss'; name: string } | { kind: 'hunt'; name: string; hunt: HuntDef };
type Step = { type: string; outcome?: { victory: boolean } };
interface Result {
  won: boolean;
  rounds: number;
  hp: number;
  hit: number;
  heavy: number;
}

function gearUp(p: PlayerState, sub: SubclassId, level: number): void {
  p.playerClass = SUBCLASSES[sub].archetype;
  if (level >= SUBCLASS_LEVEL) p.subclass = sub;
  while ((p.level ?? 1) < level) rm.levelUpOnce(p, null);
  if (p.subclass) rm.syncSubclassHp(p);
  for (const [slot, list] of [['weapon', WEAPONS], ['armor', ARMORS]] as const) {
    const id = pick(list).id;
    p.itemUpgrades = { ...p.itemUpgrades, [id]: forgeAt(level) };
    rm.setEquipped(p, slot, id);
    rm.applyItemStats(p, id, 1);
  }
  // Average talents: every point spent at random, always inside the rules
  p.talents = {};
  while (p.subclass && talentPointsLeft(p) > 0) {
    const open = treeOf(p.subclass).filter((s) => !talentError(p, s));
    if (open.length === 0) break;
    const s = pick(open);
    p.talents = { ...p.talents, [s.id]: (p.talents[s.id] ?? 0) + 1 };
  }
  p.hp = p.maxHp;
}

/** The numbers of the action buttons: "~34 daño", or the life left when it kills. */
function previewDamage(short: string, kills: boolean | undefined): number {
  if (kills) return Number.POSITIVE_INFINITY;
  return /daño|a todos/.test(short) ? Number(/~(\d+)/.exec(short)?.[1] ?? 0) : 0;
}

let serial = 0;
/**
 * `careful`: does what the Consejo of the game says about Defender, Dúo and Rescate, and dodges well.
 * `timing`: nobody falls, to know how long the fight is. Counting only the fights won would leave out the long ones.
 */
function fight(mapId: string, foe: Foe, level: number, size: number, mode: 'simple' | 'careful' | 'timing' = 'simple'): Result {
  const careful = mode === 'careful';
  const ids = Array.from({ length: size }, () => `s${serial++}`);
  const subs = ids.map(() => pick(SUBS));
  const made = manager.createRoom(ids[0], 'J1', SUBCLASSES[subs[0]].race);
  if ('error' in made) throw new Error(made.error);
  const room = made.room;
  for (let i = 1; i < size; i++) {
    const joined = manager.joinRoom(ids[i], room.code, `J${i + 1}`, SUBCLASSES[subs[i]].race);
    if ('error' in joined) throw new Error(joined.error);
  }
  room.players.forEach((p, i) => gearUp(p, subs[i], level));
  room.phase = 'playing';
  room.regionId = mapId;
  for (const p of room.players) p.regionId = mapId;

  const count = partyFactor(ENEMY_COUNT_BY_PARTY, size);
  if (foe.kind === 'boss') manager.startCombatForRoom(room.code, undefined, undefined, true);
  else if (foe.kind === 'captain') {
    const tiles = getRegion(mapId).tiles;
    const y = tiles.findIndex((row) => row.includes('captain'));
    manager.startCombatForRoom(room.code, tiles[y].indexOf('captain'), y);
  } else if (foe.kind === 'hunt') manager.startCombatForRoom(room.code, undefined, undefined, false, false, { enemies: [], hunt: foe.hunt, patrol: true });
  else {
    // Only one mini-boss in each fight: its company comes from the map
    const mates = (REGION_ENEMIES[mapId] ?? []).filter((e) => !e.miniBoss).map((e) => e.name);
    const enemies = Array.from({ length: count }, (_, i) => (foe.kind === 'mix' || foe.kind === 'elite' || (foe.kind === 'mini' && i > 0) ? pick(mates) : foe.name));
    manager.startCombatForRoom(room.code, undefined, undefined, false, false, { enemies, elite: foe.kind === 'elite' });
  }
  const combat = room.combat;
  if (!combat) throw new Error(`no fight: ${foe.name}`);
  const main = combat.enemies[0] as CombatEnemy;
  const cut = 1 - damageReduction(rm.playerDef(room, room.players[0]));
  const shown = { hp: main.maxHp, hit: main.dmg * cut, heavy: main.dmg * cut * HEAVY_MULT };
  // Skills: the four that hurt the most, learned from the buttons the game shows
  const guideFor = (p: PlayerState, slots: string[]) => {
    combat.loadouts = { ...combat.loadouts, [p.id]: slots };
    return buildGuide(combat, room.players)?.previews ?? {};
  };
  const advice = (): NonNullable<ReturnType<typeof buildGuide>>['advice'] => {
    refreshIntents(combat, room.players, null);
    return buildGuide(combat, room.players)?.advice ?? null;
  };
  const chosen = new Set<string>();
  const guarded = new Set<string>();

  let won: boolean | null = null;
  const score = (previews: ReturnType<typeof guideFor>, action: string): { value: number; target?: string } => {
    let best: { value: number; target?: string } = { value: 0 };
    for (const [key, v] of Object.entries(previews[action] ?? {})) {
      const foeHp = combat.enemies.find((e) => e.id === key)?.hp ?? 0;
      // Kills first, then the weakest enemy
      const value = previewDamage(v.short, v.kills) - foeHp / 1e6;
      if (value > best.value) best = { value, target: key === '_' ? undefined : key };
    }
    return best;
  };
  const act = (p: PlayerState, socket: string): Step => {
    if (!chosen.has(p.id)) {
      const all = learnedActions(p);
      // With a full bar, or the dearest skills would show no numbers
      const mana = combat.manaByPlayer;
      combat.manaByPlayer = { ...mana, [p.id]: MANA.max };
      const previews = guideFor(p, all);
      combat.manaByPlayer = mana;
      combat.loadouts = { ...combat.loadouts, [p.id]: [...all].sort((a, b) => score(previews, b).value - score(previews, a).value).slice(0, 4) };
      chosen.add(p.id);
    }
    const previews = guideFor(p, combat.loadouts?.[p.id] ?? []);
    let choice = 'attack';
    let best = score(previews, 'attack');
    const said = careful ? advice() : null;
    if (said?.action === 'rescue') {
      const up = manager.performCombatAction(socket, 'rescue', said.targetId);
      if (!('error' in up)) return up as Step;
    } else if (said?.action === 'duo') {
      const mate = room.players.findIndex((x) => x.id !== p.id && x.hp > 0);
      if (mate >= 0 && !('error' in manager.requestDuo(socket, room.players[mate].id, best.target))) {
        const both = manager.respondDuo(ids[mate], true);
        if ('type' in both) return both as Step;
      }
    }
    // Phase 50: a warning across the whole screen, so everybody gets ready for it
    refreshIntents(combat, room.players, null);
    const doom = combat.enemies.some((e) => e.hp > 0 && e.intent?.big === 'doom');
    if (doom) choice = 'defend';
    else if (p.hp < p.maxHp * POTION_UNDER && (combat.potionsLeftByPlayer[p.id] ?? 0) > 0) choice = 'potion';
    else if (said?.action === 'defend' && !guarded.has(p.id)) choice = 'defend';
    else {
      for (const a of combat.loadouts?.[p.id] ?? []) {
        if (!skillReady(combat, p, a)) continue;
        const s = score(previews, a);
        if (s.value > best.value) {
          best = s;
          choice = a;
        }
      }
    }
    // Never two turns in a row: whoever only defends does not win
    if (choice === 'defend' && !doom) guarded.add(p.id);
    else guarded.delete(p.id);
    const target = best.target ?? combat.enemies.find((e) => e.hp > 0)?.id;
    const res = manager.performCombatAction(socket, choice as 'attack', target, pick([0, 1, 2, 3]));
    if (!('error' in res)) return res as Step;
    // Everybody hides (Gusano de Lava): wait in guard
    const wait = manager.performCombatAction(socket, 'defend');
    if ('error' in wait) throw new Error(`${foe.name}, ${choice}: ${res.error}`);
    return wait as Step;
  };

  for (let step = 0; step < MAX_STEPS && won === null; step++) {
    const turn = combat.turnOrder[combat.turnIndex];
    let res: Step | null;
    if (turn.kind === 'enemy') {
      if (mode === 'timing') for (const p of room.players) p.hp = Math.max(p.hp, Math.ceil(p.maxHp * SAFE_HP));
      const plan = manager.prepareEnemyTelegraph(room.code);
      const at = room.players.findIndex((p) => p.id === plan?.targetPlayerId);
      if (at >= 0) {
        manager.markPlayerDodged(ids[at], room.players[at].race === 'Elf' ? { perfects: pick(careful ? [1, 2, 3, 3] : [0, 1, 2]) } : { quality: pick(careful ? (['medium', 'perfect', 'perfect', 'perfect'] as const) : (['bad', 'medium', 'medium', 'perfect'] as const)) });
      }
      res = manager.executeEnemyTurn(room.code) as typeof res;
    } else {
      const at = room.players.findIndex((p) => p.id === turn.id);
      res = act(room.players[at], ids[at]);
    }
    if (res?.type === 'ended') won = Boolean(res.outcome?.victory);
  }
  rm.rooms.delete(room.code);
  // Room codes repeat after thousands of fights
  rm.combatTileCooldowns.clear();
  return { won: won === true, rounds: combat.round, ...shown };
}

/** Everything that can be fought on a map. */
function foesOf(mapId: string): Foe[] {
  const out: Foe[] = [];
  const hub = areaHub(mapId);
  const bossMap = BOSS_AREA_BY_HUB[hub];
  // The Aldea and the dragon's chamber have no enemy list of their own
  if (REGION_ENEMIES[mapId] && !(bossMap && mapId === hub && !DUNGEON_FLOORS[mapId])) {
    for (const e of REGION_ENEMIES[mapId]) out.push({ kind: e.miniBoss ? 'mini' : 'normal', name: e.name });
  }
  if (out.length > 0) out.push({ kind: 'mix', name: 'Grupo normal' }, { kind: 'elite', name: 'Grupo con élite' });
  if (AREA_CAPTAINS[mapId]) out.push({ kind: 'captain', name: AREA_CAPTAINS[mapId].name });
  for (const hunt of HUNTS.filter((h) => h.map === mapId)) out.push({ kind: 'hunt', name: hunt.name, hunt });
  if ((bossMap ?? hub) === mapId && REGION_BOSSES[hub]) out.push({ kind: 'boss', name: REGION_BOSSES[hub].name });
  return out;
}

const LABEL: Record<Foe['kind'], string> = { normal: '', mini: '⭐ ', mix: '• ', elite: '• ', captain: 'Capitán: ', hunt: 'Caza: ', boss: 'JEFE: ' };
const pct = (n: number): string => `${Math.round(n * 100)}%`;
const mean = (list: number[]): number => (list.length > 0 ? list.reduce((a, b) => a + b, 0) / list.length : Number.NaN);

function table(mapId: string, level: number, size: number): void {
  const foes = foesOf(mapId);
  if (foes.length === 0) return;
  console.log(`\n${mapId} · nivel ${level} · ${size} jugador${size === 1 ? '' : 'es'} (combates de ${partyFactor(ENEMY_COUNT_BY_PARTY, size)})`);
  console.log(`${'Enemigo'.padEnd(38)} ${'Vida'.padStart(5)} ${'Golpe'.padStart(6)} ${'Fuerte'.padStart(6)} ${'Rondas'.padStart(7)} ${'Gana'.padStart(5)} ${'Gana si se cuida'.padStart(17)}`);
  const normals: number[] = [];
  for (const foe of foes) {
    const all = Array.from({ length: FIGHTS }, () => fight(mapId, foe, level, size));
    const wins = all.filter((r) => r.won);
    const good = Array.from({ length: FIGHTS }, () => fight(mapId, foe, level, size, 'careful')).filter((r) => r.won);
    const rounds = mean(Array.from({ length: Math.ceil(FIGHTS / 2) }, () => fight(mapId, foe, level, size, 'timing')).map((r) => r.rounds));
    if (foe.kind === 'normal') normals.push(rounds);
    console.log(
      `${(LABEL[foe.kind] + foe.name).padEnd(38)} ${mean(all.map((r) => r.hp)).toFixed(0).padStart(5)} ${mean(all.map((r) => r.hit)).toFixed(1).padStart(6)} ${mean(all.map((r) => r.heavy)).toFixed(1).padStart(6)} ` +
        `${rounds.toFixed(1).padStart(7)} ${pct(wins.length / all.length).padStart(5)} ${pct(good.length / FIGHTS).padStart(17)}`
    );
  }
  if (normals.length > 0) console.log(`${'Media de los normales'.padEnd(38)} ${''.padStart(5)} ${''.padStart(6)} ${''.padStart(6)} ${mean(normals).toFixed(1).padStart(7)}`);
}

const [world, levelArg, sizeArg] = process.argv.slice(2);
const every = [...Object.keys(REGION_ENEMIES).filter((id) => areaHub(id) === 'valderroble'), ...Object.keys(DUNGEON_FLOORS)];
// `solceniza` is the world and its first floor: a table of its own process asks for the floor
const maps = process.env.SIM_CHILD ? [world] : !world ? every : every.includes(world) && world !== areaHub(world) ? [world] : every.filter((id) => areaHub(id) === world);
if (maps.length === 0) {
  console.error(`No conozco "${world}". Mapas: ${every.join(', ')}`);
  process.exit(1);
}
const sizes = sizeArg ? [Math.max(1, Math.min(MAX_PLAYERS, Number(sizeArg)))] : [1, 2];
if (!process.env.SIM_CHILD) {
  console.log(`${FIGHTS} combates por fila. Jugador medio: arma y armadura raras (+${forgeAt(1)} a +${forgeAt(15)}), talentos al azar, Atacar + su mejor habilidad, poción por debajo del ${pct(POTION_UNDER)}, Defender ante el Aliento del Fin.`);
  console.log('Golpe y Fuerte: lo que pierde el jugador con su Defensa. Rondas: lo que se tarda en ganar. "Gana si se cuida": esquiva bien y usa Defender, Dúo y Rescate cuando lo dice el Consejo.');
}
const jobs = sizes.flatMap((size) =>
  maps.flatMap((id) => {
    const lv = mapLevels(id);
    if (!lv || foesOf(id).length === 0) return [];
    const levels = levelArg ? [Number(levelArg)] : DUNGEON_FLOORS[id] ? [Math.round((lv.minLv + lv.maxLv) / 2)] : VALDERROBLE_LEVELS;
    return levels.map((level) => ({ id, level, size }));
  })
);
if (jobs.length === 1) table(jobs[0].id, jobs[0].level, jobs[0].size);
else {
  // One process per table, as many at once as cores, printed in order
  const run = promisify(execFile);
  const waiting = jobs.map((j) => {
    let done!: (text: string) => void;
    const text = new Promise<string>((resolve) => (done = resolve));
    return { args: [j.id, String(j.level), String(j.size)], done, text };
  });
  const queue = [...waiting];
  const worker = async (): Promise<void> => {
    for (let job = queue.shift(); job; job = queue.shift()) {
      const { stdout } = await run(process.execPath, [...process.execArgv, fileURLToPath(import.meta.url), ...job.args], { env: { ...process.env, SIM_CHILD: '1' } });
      job.done(stdout);
    }
  };
  const workers = Promise.all(Array.from({ length: os.availableParallelism() }, worker));
  for (const job of waiting) process.stdout.write(await Promise.race([job.text, workers.then(() => job.text)]));
}

if (!process.env.SIM_CHILD && maps.includes('solceniza') && maps.length > 1) {
  // What the same player meets at the end of Valderroble and at the start of Solceniza
  const average = (pools: string[], tier: number, level: number): { hp: number; dmg: number } => {
    const all = pools.flatMap((id) => REGION_ENEMIES[id].filter((e) => !e.miniBoss).map((e) => spawnFromTemplates(() => e, 1, { tier, level, map: id }, { count: 1, eliteChance: 0 })[0]));
    return { hp: mean(all.map((e) => e.maxHp)), dmg: mean(all.map((e) => e.dmg)) };
  };
  const floor = DUNGEON_FLOORS.solceniza;
  const level = Math.round((floor.minLv + floor.maxLv) / 2);
  const last = average(['valderroble-bosque', 'valderroble-mina'], 1, 10);
  const first = average(['solceniza'], 2, level);
  console.log(`\nSalto de Valderroble (nivel 10) al piso 1 de Solceniza (nivel ${level}): vida x${(first.hp / last.hp).toFixed(2)}, daño x${(first.dmg / last.dmg).toFixed(2)}`);
}
