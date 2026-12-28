// Phase 24: fights of 2 players with random legal talent builds, on the real fight engine. Not part of the build.
// Run: npm run build --workspace=shared && npx tsx scripts/duo-sim.ts [fights per skill] [level] [razas]
// `razas`: only the players without talents, to compare races. BUENO=1: players who dodge well.
// About 2 minutes for the 3 levels: run one process per level to go faster.
import os from 'node:os';
import path from 'node:path';
import {
  ITEMS_BY_ID,
  RACES,
  SUBCLASSES,
  TREE_SKILLS,
  TREE_SKILLS_BY_ID,
  WORLD_LEVELS,
  isHidden,
  isTreeAction,
  onceKey,
  skillRank,
  skillReady,
  talentError,
  talentPointsLeft,
  treeActionId,
  treeOf,
  type PlayerState,
  type SubclassId,
  type TreeSkill,
} from '../shared/dist/index.js';
import { RoomManager } from '../server/src/roomManager.js';

const FIGHTS = Number(process.argv[2]) || 150;
const LEVELS = [5, 15, 30].filter((l) => !process.argv[3] || Number(process.argv[3]) === l);
/** World of each level. */
const WORLD: Record<number, string> = { 5: 'valderroble', 15: 'solceniza', 30: 'abismo-cristal' };
/** Gear of each level: rarity and forge level of the weapon, armor and amulet. */
const GEAR: Record<number, { rarity: string; forge: number }> = { 5: { rarity: 'comun', forge: 0 }, 15: { rarity: 'epico', forge: 2 }, 30: { rarity: 'legendario', forge: 4 } };
/** A skill fails when its owner, with an ally who only defends, wins this much more often than without talents. */
const MAX_EXTRA_WINS = 0.35;
/** And no skill may win nearly always like that. */
const MAX_WINS_ALONE = 0.9;
const SUBS = Object.keys(SUBCLASSES) as SubclassId[];

const manager = new RoomManager(path.join(os.tmpdir(), 'duo-sim-no-data'));
// The private parts the simulation needs. Nothing is written to disk
const rm = manager as unknown as {
  scheduleSave: () => void;
  levelUpOnce: (p: PlayerState, room: null) => void;
  syncSubclassHp: (p: PlayerState) => void;
  setEquipped: (p: PlayerState, slot: string, id: string) => void;
  applyItemStats: (p: PlayerState, id: string, sign: 1) => void;
  rooms: Map<string, unknown>;
};
rm.scheduleSave = () => undefined;

const pick = <T>(list: T[]): T => list[Math.floor(Math.random() * list.length)];

/** Spends every talent point at random, always inside the rules. `must` is learned first, with what it needs. */
function learn(p: PlayerState, must?: TreeSkill): boolean {
  p.talents = {};
  const tree = treeOf(p.subclass);
  const buy = (s: TreeSkill): boolean => {
    if (talentError(p, s)) return false;
    p.talents = { ...p.talents, [s.id]: (p.talents?.[s.id] ?? 0) + 1 };
    return true;
  };
  if (must) {
    for (const s of tree.filter((o) => o.path === must.path && o.tier <= must.tier).sort((a, b) => a.tier - b.tier)) {
      if (!buy(s)) return false;
    }
    while (buy(must)) { /* up to the best rank */ }
  }
  for (;;) {
    const open = tree.filter((s) => !talentError(p, s));
    if (open.length === 0 || talentPointsLeft(p) <= 0) return true;
    buy(pick(open));
  }
}

let serial = 0;
type Mode = 'both' | 'alone';
interface Result { won: boolean; rounds: number; hp: number; share: number }

/** One fight. `alone`: the second player only defends. `must` = null: the first player has no talents. */
function fight(level: number, sub: SubclassId, must: TreeSkill | null, mode: Mode, boss: boolean): Result | null {
  const ids = [`a${serial}`, `b${serial}`];
  serial += 1;
  const subs = [sub, pick(SUBS)];
  const made = manager.createRoom(ids[0], 'Uno', SUBCLASSES[subs[0]].race);
  if ('error' in made) throw new Error(made.error);
  const joined = manager.joinRoom(ids[1], made.room.code, 'Dos', SUBCLASSES[subs[1]].race);
  if ('error' in joined) throw new Error(joined.error);
  const room = made.room;
  room.players.forEach((p, i) => {
    p.playerClass = SUBCLASSES[subs[i]].archetype;
    p.subclass = subs[i];
    while ((p.level ?? 1) < level) rm.levelUpOnce(p, null);
    rm.syncSubclassHp(p);
    const gear = GEAR[level];
    for (const slot of ['weapon', 'armor', 'amulet']) {
      const id = pick(Object.values(ITEMS_BY_ID).filter((x) => x.kind === slot && x.rarity === gear.rarity && !x.crafted)).id;
      p.itemUpgrades = { ...p.itemUpgrades, [id]: gear.forge };
      rm.setEquipped(p, slot, id);
      rm.applyItemStats(p, id, 1);
    }
    p.hp = p.maxHp;
  });
  const [a, b] = room.players;
  if (must ? !learn(a, must) : false) {
    rm.rooms.delete(room.code);
    return null;
  }
  if (mode === 'both') learn(b);
  room.phase = 'playing';
  room.regionId = WORLD[level];
  for (const p of room.players) p.regionId = room.regionId;
  manager.startCombatForRoom(room.code, undefined, undefined, boss);
  const combat = room.combat;
  if (!combat) throw new Error('no fight');
  combat.prep = null;
  // The skill under test always goes in, the rest is random
  for (const p of room.players) {
    const known = Object.keys(p.talents ?? {}).map((id) => `tree:${id}`);
    const others = ['special', 'skill_race', ...known].filter((x) => !(p === a && must && x === `tree:${must.id}`)).sort(() => Math.random() - 0.5);
    combat.loadouts = { ...combat.loadouts, [p.id]: [...(p === a && must ? [`tree:${must.id}`] : []), ...others].slice(0, 4) };
  }

  const dealt: Record<string, number> = { [a.id]: 0, [b.id]: 0 };
  const act = (p: PlayerState, socket: string): { type: string; outcome?: { victory: boolean } } => {
    const foes = combat.enemies.filter((e) => e.hp > 0 && !isHidden(combat.enemies, e)).sort((x, y) => x.hp - y.hp);
    const before = combat.enemies.reduce((n, e) => n + Math.max(0, e.hp), 0);
    const mates = room.players.filter((x) => x.hp > 0);
    const low = Math.min(...mates.map((x) => x.hp / x.maxHp));
    let choice: string;
    if (mode === 'alone' && p === b) choice = 'defend';
    else if (p.hp < p.maxHp * 0.35 && (combat.potionsLeftByPlayer[p.id] ?? 0) > 0) choice = 'potion';
    else {
      const ready = (combat.loadouts?.[p.id] ?? []).filter((x) => skillReady(combat, p, x)).filter((x) => {
        if (!isTreeAction(x)) return true;
        const s = TREE_SKILLS_BY_ID[treeActionId(x)];
        if (s.once && combat.traitState?.[p.id]?.[onceKey(s.id)]) return false;
        const r = s.ranks[skillRank(p, s.id) - 1];
        // Heals wait until somebody needs them, and nobody pays the last of their life
        return !(r.heal && !r.dmg && !r.duo && low > 0.75) && !(r.cost && p.hp < p.maxHp * (r.cost + 0.1));
      });
      // With an ally who only defends, Grito de Guerra and Provocar waste the turn
      if (mode === 'alone' && p.race !== 'Elf') {
        const at = ready.indexOf('skill_race');
        if (at >= 0) ready.splice(at, 1);
      }
      const best = must && p === a ? `tree:${must.id}` : '';
      choice = ready.includes(best) ? best : ready.length > 0 ? pick(ready) : 'attack';
    }
    const res = manager.performCombatAction(socket, choice as 'attack', foes[0]?.id);
    if ('error' in res) throw new Error(`${choice}: ${res.error}`);
    dealt[p.id] += Math.max(0, before - combat.enemies.reduce((n, e) => n + Math.max(0, e.hp), 0));
    return res as { type: string; outcome?: { victory: boolean } };
  };

  let won: boolean | null = null;
  for (let step = 0; step < 600 && won === null; step++) {
    const turn = combat.turnOrder[combat.turnIndex];
    let res: { type: string; outcome?: { victory: boolean } } | null;
    if (turn.kind === 'enemy') {
      const plan = manager.prepareEnemyTelegraph(room.code);
      const at = room.players.findIndex((p) => p.id === plan?.targetPlayerId);
      if (at >= 0) {
        manager.markPlayerDodged(
          ids[at],
          room.players[at].race === 'Elf'
            ? { perfects: pick(process.env.BUENO ? [1, 2, 2, 3, 3] : [0, 1, 2]) }
            : { quality: pick(process.env.BUENO ? (['medium', 'perfect', 'perfect', 'perfect', 'perfect'] as const) : (['bad', 'medium', 'medium', 'perfect'] as const)) }
        );
      }
      res = manager.executeEnemyTurn(room.code) as typeof res;
    } else {
      const at = room.players.findIndex((p) => p.id === turn.id);
      res = act(room.players[at], ids[at]);
    }
    if (res?.type === 'ended') won = Boolean(res.outcome?.victory);
    // finishCombat brings the fallen back, so their HP is read before it
  }
  const total = dealt[a.id] + dealt[b.id];
  rm.rooms.delete(room.code);
  return { won: won === true, rounds: combat.round, hp: room.players.reduce((n, p) => n + p.hp / p.maxHp, 0) / 2, share: total > 0 ? dealt[a.id] / total : 0 };
}

function many(n: number, level: number, sub: SubclassId, must: TreeSkill | null, mode: Mode): { wins: number; rounds: number; share: number } | null {
  let wins = 0;
  let rounds = 0;
  let share = 0;
  for (let i = 0; i < n; i++) {
    // One fight in four is a boss
    const r = fight(level, sub, must, mode, i % 4 === 0);
    if (!r) return null;
    wins += r.won ? 1 : 0;
    rounds += r.rounds;
    share += r.share;
  }
  return { wins: wins / n, rounds: rounds / n, share: share / n };
}

const pct = (n: number): string => `${Math.round(n * 100)}%`.padStart(5);
const flagged: string[] = [];
for (const level of LEVELS) {
  console.log(`\nNivel ${level} (${WORLD[level]}, tier ${WORLD_LEVELS[WORLD[level]].tier}) | gana solo | victorias dúo | rondas dúo | su parte del daño`);
  for (const sub of SUBS) {
    const base = many(FIGHTS * 3, level, sub, null, 'alone')!;
    const duo = many(FIGHTS * 3, level, sub, null, 'both')!;
    console.log(`${`${SUBCLASSES[sub].name} (${RACES[SUBCLASSES[sub].race].name}) sin talentos`.padEnd(36)} ${pct(base.wins)} ${pct(duo.wins)} ${duo.rounds.toFixed(1).padStart(6)} ${pct(duo.share)}`);
    if (process.argv[4] === 'razas') continue;
    for (const s of TREE_SKILLS.filter((x) => x.subclass === sub)) {
      const alone = many(FIGHTS, level, sub, s, 'alone');
      if (!alone) continue;
      const both = many(FIGHTS, level, sub, s, 'both')!;
      const bad = alone.wins > MAX_WINS_ALONE || alone.wins - base.wins > MAX_EXTRA_WINS;
      if (bad) flagged.push(`Nivel ${level} ${s.id}: gana solo ${pct(alone.wins).trim()} (sin talentos ${pct(base.wins).trim()})`);
      console.log(`  ${s.name.padEnd(34)} ${pct(alone.wins)} ${pct(both.wins)} ${both.rounds.toFixed(1).padStart(6)} ${pct(both.share)}${bad ? '  <<' : ''}`);
    }
  }
}
console.log(flagged.length === 0 ? '\nOK: ninguna habilidad gana combates sola' : `\nDemasiado fuertes:\n${flagged.join('\n')}`);
