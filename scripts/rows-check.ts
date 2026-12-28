// Phase 48: checks the rows and the enemy roles on the real fight engine. Not part of the build.
// Run: npm run build --workspace=shared && npx tsx scripts/rows-check.ts
import os from 'node:os';
import path from 'node:path';
import { ACT_GUARD_SHARE, ROW, SUBCLASSES, playerRow, type CombatEnemy, type CombatRow, type PlayerState, type SubclassId } from '../shared/dist/index.js';
import { buildGuide, pickIntentTarget, refreshIntents } from '../server/src/combatGuide.js';
import { RoomManager } from '../server/src/roomManager.js';

const manager = new RoomManager(path.join(os.tmpdir(), 'rows-check-no-data'));
const rm = manager as unknown as {
  scheduleSave: () => void;
  damageEnemy: (room: unknown, p: PlayerState, e: CombatEnemy, dmg: number, action: string, ctx: unknown) => number;
  resolveIncomingDamage: (room: unknown, p: PlayerState, raw: number, dodge: number, e: CombatEnemy) => { damage: number };
};
rm.scheduleSave = () => undefined;

const errors: string[] = [];
const check = (ok: boolean, msg: string): void => {
  console.log(`${ok ? 'OK ' : 'MAL'} ${msg}`);
  if (!ok) errors.push(msg);
};
const near = (a: number, b: number, by = 0.01): boolean => Math.abs(a - b) <= by * b;

let serial = 0;
/** A fight against these enemies, with everybody full of life. */
function fight(subs: SubclassId[], enemies: string[], rows: Array<CombatRow | undefined> = []) {
  const ids = subs.map(() => `r${serial++}`);
  const made = manager.createRoom(ids[0], 'J1', SUBCLASSES[subs[0]].race);
  if ('error' in made) throw new Error(made.error);
  const room = made.room;
  subs.slice(1).forEach((s, i) => manager.joinRoom(ids[i + 1], room.code, `J${i + 2}`, SUBCLASSES[s].race));
  room.phase = 'playing';
  room.regionId = 'valderroble-campamento';
  room.players.forEach((p, i) => {
    p.regionId = room.regionId;
    p.playerClass = SUBCLASSES[subs[i]].archetype;
    p.maxHp = p.hp = 1e6;
    if (rows[i]) manager.setRow(ids[i], rows[i]!);
  });
  manager.startCombatForRoom(room.code, undefined, undefined, false, false, { enemies });
  const combat = room.combat!;
  combat.prep = null;
  combat.goal = undefined;
  combat.region = null;
  for (const e of combat.enemies) {
    e.hp = e.maxHp = 1e6;
    e.weakness = undefined;
    e.tellMove = undefined;
    e.tell = null;
  }
  const hit = (i: number, e: CombatEnemy, action: string): number =>
    rm.damageEnemy(room, room.players[i], e, 10000, action, { notes: [], regionMult: 1, regionNoted: true, regionNotes: [] });
  const taken = (i: number, e: CombatEnemy): number => rm.resolveIncomingDamage(room, room.players[i], 10000, 0, e).damage;
  const enemyTurn = (e: CombatEnemy) => {
    combat.turnIndex = combat.turnOrder.findIndex((t) => t.id === e.id);
    const telegraph = manager.prepareEnemyTelegraph(room.code);
    manager.executeEnemyTurn(room.code);
    return telegraph;
  };
  const byName = (name: string): CombatEnemy => combat.enemies.find((e) => e.name.startsWith(name))!;
  return { room, combat, hit, taken, enemyTurn, byName, ids };
}

// Rows by race and class
const rowOf = (s: SubclassId): CombatRow => playerRow({ playerClass: SUBCLASSES[s].archetype, race: SUBCLASSES[s].race });
check((['knight', 'rogue', 'guardian', 'forgemaster', 'berserker'] as SubclassId[]).every((s) => rowOf(s) === 'front'), 'Guerrero, Pícaro y Enano empiezan Delante');
check((['mage', 'explorer', 'summoner', 'dancer'] as SubclassId[]).every((s) => rowOf(s) === 'back'), 'Mago y Elfo empiezan Detrás');

// Damage of the rows
{
  const f = fight(['knight', 'mage', 'rogue'], ['Lobo Huargo', 'Trasgo Arquero', 'Lobo Huargo'], [undefined, undefined, 'back']);
  const wolf = f.byName('Lobo');
  const archer = f.byName('Trasgo Arquero');
  check(near(f.hit(0, wolf, 'attack'), 10000 * ROW.frontDealt * ROW.frontTaken), 'Delante contra Delante: +15% y +15%');
  check(near(f.hit(0, archer, 'attack'), 10000 * ROW.frontDealt * ROW.backTaken), 'Un enemigo de Detrás recibe -25%');
  check(near(f.hit(2, wolf, 'attack'), 10000 * ROW.backMelee * ROW.frontTaken), 'De cerca desde Detrás: -15%');
  check(near(f.hit(1, wolf, 'special'), 10000 * ROW.frontTaken), 'Un hechizo desde Detrás hace todo su daño');
  check(near(f.taken(1, wolf) / f.taken(0, wolf), ROW.backTaken / ROW.frontTaken, 0.02), 'Detrás recibe -25% y Delante +15%');
  check(f.combat.enemies[2] === archer, 'La fila de Delante va primero');
  check('error' in manager.setRow(f.ids[0], 'back'), 'La fila no se cambia en mitad del combate');
  let front = 0;
  for (let i = 0; i < 6000; i++) if (pickIntentTarget(f.room.players, f.combat, wolf) === f.room.players[0].id) front++;
  check(near(front / 6000, ROW.aimFront, 0.05), `Los enemigos van Delante 2 de cada 3 veces (${((front / 6000) * 100).toFixed(0)}%)`);
  f.room.players[1].hp = 1000;
  check(pickIntentTarget(f.room.players, f.combat, archer) === f.room.players[1].id, 'El Tirador va a por quien tiene menos vida, aunque esté Detrás');
}

// Guardia
{
  const f = fight(['knight', 'rogue'], ['Bandido del Robledal', 'Lobo Huargo']);
  const wolf = f.byName('Lobo');
  const guard = f.byName('Bandido');
  const full = f.hit(0, wolf, 'attack');
  check(guard.hp === guard.maxHp, 'El Guardia no hace nada si nadie está herido');
  const half = f.hit(0, wolf, 'attack');
  check(near(half, full * (1 - ACT_GUARD_SHARE)) && near(guard.maxHp - guard.hp, full * ACT_GUARD_SHARE), 'El Guardia recibe la mitad del daño del más herido');
  f.combat.turnIndex = f.combat.turnOrder.findIndex((t) => t.kind === 'player');
  check(buildGuide(f.combat, f.room.players)!.previews.attack[wolf.id].detail.includes('recibe la otra mitad'), 'El botón avisa del Guardia');
  guard.hp = 0;
  check(near(f.hit(0, wolf, 'attack'), full), 'Sin el Guardia, el daño vuelve a entrar entero');
}

// Sanador
{
  const f = fight(['knight', 'rogue'], ['Chamán Trasgo', 'Lobo Huargo']);
  const wolf = f.byName('Lobo');
  const healer = f.byName('Chamán');
  const life = (): number => f.room.players.reduce((n, p) => n + p.hp, 0);
  wolf.hp = 5e5;
  f.combat.round = 1;
  f.enemyTurn(healer);
  check(wolf.hp === 5e5, 'El Sanador no cura en la primera ronda');
  f.combat.round = 2;
  refreshIntents(f.combat, f.room.players, null);
  check(healer.intent === null, 'Cuando va a curar no anuncia un ataque');
  // Poison or burn from its first attack must not hurt anybody now
  f.combat.playerStatuses = {};
  const before = life();
  const telegraph = f.enemyTurn(healer);
  check(wolf.hp === 5e5 + 150000 && life() === before && telegraph === null, 'En la segunda cura un 15% en vez de atacar, sin esquiva que hacer');
  f.combat.round = 3;
  f.enemyTurn(healer);
  check(wolf.hp === 650000, 'En la tercera ataca');
  f.combat.round = 4;
  wolf.isBoss = true;
  f.enemyTurn(healer);
  check(wolf.hp === 700000, 'A un jefe le cura un 5%');
}

// Bruto
{
  let last = true;
  for (let i = 0; i < 40; i++) {
    const f = fight(['knight', 'rogue'], ['Caballero Hueco', 'Lobo Huargo']);
    last &&= f.combat.turnOrder.at(-1)!.id === f.byName('Caballero').id && f.byName('Caballero').heavyEvery === 3 && f.byName('Lobo').heavyEvery === 4;
  }
  check(last, 'El Bruto actúa el último y pega fuerte cada 3 ataques');
}

// Duels have no rows
{
  const f = fight(['knight', 'rogue'], ['Lobo Huargo']);
  f.room.combat = null;
  f.room.phase = 'playing';
  const duel = manager.startPvpDuel(f.ids[0]);
  check(!('error' in duel) && duel.room.combat!.rows === undefined, 'En los duelos no hay filas');
}

if (errors.length > 0) {
  console.error(`\n${errors.length} reglas mal`);
  process.exit(1);
}
console.log('\nTodo bien');
