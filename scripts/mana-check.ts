// Phase 47: checks the rules of Maná on the real fight engine. Not part of the build.
// Run: npm run build --workspace=shared && npx tsx scripts/mana-check.ts
import os from 'node:os';
import path from 'node:path';
import { MANA, SUBCLASSES, TREE_SKILLS, manaCost, manaOf, skillActionInfo, type PlayerState, type SubclassId } from '../shared/dist/index.js';
import { buildGuide } from '../server/src/combatGuide.js';
import { RoomManager } from '../server/src/roomManager.js';

const manager = new RoomManager(path.join(os.tmpdir(), 'mana-check-no-data'));
const rm = manager as unknown as { scheduleSave: () => void; levelUpOnce: (p: PlayerState, room: null) => void };
rm.scheduleSave = () => undefined;

const errors: string[] = [];
const check = (ok: boolean, msg: string): void => {
  console.log(`${ok ? 'OK ' : 'MAL'} ${msg}`);
  if (!ok) errors.push(msg);
};

let serial = 0;
/** A fight where the enemies never act and never die. */
function fight(subs: SubclassId[], levels: number[], loadout: string[], pvp = false) {
  const ids = subs.map(() => `m${serial++}`);
  const made = manager.createRoom(ids[0], 'J1', SUBCLASSES[subs[0]].race);
  if ('error' in made) throw new Error(made.error);
  const room = made.room;
  subs.slice(1).forEach((s, i) => {
    const joined = manager.joinRoom(ids[i + 1], room.code, `J${i + 2}`, SUBCLASSES[s].race);
    if ('error' in joined) throw new Error(joined.error);
  });
  room.phase = 'playing';
  room.players.forEach((p, i) => {
    p.playerClass = SUBCLASSES[subs[i]].archetype;
    while ((p.level ?? 1) < levels[i]) rm.levelUpOnce(p, null);
    if (levels[i] >= MANA.fromLevel) p.subclass = subs[i];
    p.talents = Object.fromEntries(TREE_SKILLS.filter((s) => s.subclass === p.subclass).map((s) => [s.id, 1]));
    p.maxHp = p.hp = 1e6;
  });
  if (pvp) {
    const started = manager.startPvpDuel(ids[0]);
    if ('error' in started) throw new Error(started.error);
  } else manager.startCombatForRoom(room.code);
  const combat = room.combat!;
  combat.prep = null;
  for (const e of combat.enemies) e.hp = e.maxHp = 1e6;
  combat.loadouts = Object.fromEntries(room.players.map((p) => [p.id, loadout]));
  /** Plays this action as if it was this player's turn. Returns the error, or null. */
  const act = (i: number, action: string): string | null => {
    const id = room.players[i].id;
    combat.turnIndex = combat.turnOrder.findIndex((t) => t.id === id);
    const res = manager.performCombatAction(ids[i], action as 'attack', combat.enemies[0]?.id);
    return 'error' in res ? res.error : null;
  };
  const myTurn = (i: number) => {
    combat.turnIndex = combat.turnOrder.findIndex((t) => t.id === room.players[i].id);
    return buildGuide(combat, room.players)!;
  };
  return { room, combat, act, myTurn, mana: (i: number) => manaOf(combat, room.players[i].id) };
}

const byName = (name: string): string => `tree:${TREE_SKILLS.find((s) => s.name === name)!.id}`;
const sentence = byName('Sentencia');

{
  const f = fight(['rogue'], [5], [sentence, 'special']);
  check(f.mana(0) === 50, 'cada pelea empieza con 50');
  check(!f.myTurn(0).previews[sentence], 'Sentencia sale sin usar en el turno 1');
  check(f.act(0, sentence) !== null && f.mana(0) === 50, 'nivel 5: Sentencia no se puede usar en el turno 1 (50 < 60)');
  check(f.act(0, 'attack') === null && f.mana(0) === 75, 'Atacar da +25');
  check(Boolean(f.myTurn(0).previews[sentence]), 'Sentencia sale lista después de un Atacar');
  check(f.act(0, sentence) === null && f.mana(0) === 15, 'Sentencia cuesta 60');
  check(/una vez por combate/.test(f.act(0, sentence) ?? ''), 'Sentencia sigue siendo 1 vez por combate');
}
{
  const f = fight(['rogue'], [5], ['special']);
  for (let i = 0; i < 5; i++) f.act(0, 'attack');
  check(f.mana(0) === MANA.max, 'el Maná no pasa de 100');
  check(f.act(0, 'special') === null && f.act(0, 'special') === null && f.mana(0) === 20, 'sin recarga: dos especiales seguidos, 40 cada uno');
  f.act(0, 'defend');
  check(f.mana(0) === 20, 'Defender no da Maná');
  for (const e of f.combat.enemies) e.weakness = undefined;
  const said = f.myTurn(0).advice;
  check(/Maná/.test(said?.reason ?? '') || said?.action === 'defend', 'el Consejo dice que ataques para recargar');
}
{
  const f = fight(['rogue'], [4], ['special']);
  check(f.act(0, 'special') === null && /recargando/.test(f.act(0, 'special') ?? ''), 'nivel 4: sigue la recarga de siempre');
  check(!f.combat.manaByPlayer, 'nivel 4: sin Maná');
}
{
  const time = byName('Tiempo Robado');
  const f = fight(['mage', 'knight', 'knight'], [20, 20, 4], [time, 'special']);
  f.combat.manaByPlayer = { [f.room.players[0].id]: 100, [f.room.players[1].id]: 95 };
  f.act(2, 'special');
  const id = f.room.players[2].id;
  const before = f.combat.cooldownsByPlayer[id].special;
  check(f.act(0, time) === null && f.mana(0) === 100 - 60 + 15, 'Tiempo Robado (rango 1): se paga y da +15 a quien lo usa');
  check(f.mana(1) === 100, 'Tiempo Robado: +15 a los aliados, sin pasar de 100');
  check((f.combat.cooldownsByPlayer[id].special ?? 0) === before - 1, 'Tiempo Robado: a un aliado de nivel 4 le quita un turno de recarga');
}
{
  const f = fight(['rogue', 'mage'], [8, 8], [sentence, 'special'], true);
  check(f.act(0, sentence) !== null, 'duelo PvP: también hace falta Maná');
  check(f.act(0, 'attack') === null && f.mana(0) === 75 && f.mana(1) === 50, 'duelo PvP: Atacar da +25 a quien ataca');
}
{
  const f = fight(['knight'], [30], ['special', 'skill_race']);
  const p = f.room.players[0];
  p.equippedAmuletId = 'amulet_emperor_eye';
  check(manaCost(p, 'special') === 30 && manaCost(p, 'skill_race') === 20 && manaCost(p, 'attack') === 0, 'Ojo del Emperador: 10 menos, mínimo 20');
  check(skillActionInfo('special', p).mana === 30, 'la pantalla enseña el mismo coste');
}
console.log(errors.length === 0 ? '\nOK' : `\n${errors.length} mal`);
process.exit(errors.length === 0 ? 0 : 1);
