// Phase 50: checks the big moves of the bosses and the cool springs on the real fight engine. Not part of the build.
// Run: npm run build --workspace=shared && npx tsx scripts/boss-check.ts
import os from 'node:os';
import path from 'node:path';
import { BOSS_BIG_MOVES, DRAGON_HEAT, DRAGON_SPRING_COOL, SMASH_MULT, type CombatRow, type CombatState } from '../shared/dist/index.js';
import { buildGuide, refreshIntents } from '../server/src/combatGuide.js';
import * as tells from '../server/src/goblinTells.js';
import { RoomManager } from '../server/src/roomManager.js';

const manager = new RoomManager(path.join(os.tmpdir(), 'boss-check-no-data'));
const rm = manager as unknown as { scheduleSave: () => void; startRound: (room: unknown, combat: CombatState) => void; checkBossPhase: (combat: CombatState) => void };
rm.scheduleSave = () => undefined;

const errors: string[] = [];
const check = (ok: boolean, msg: string): void => {
  console.log(`${ok ? 'OK ' : 'MAL'} ${msg}`);
  if (!ok) errors.push(msg);
};

const LIFE = 100_000;
let serial = 0;
function fight(hub: 'valderroble' | 'solceniza', rows: CombatRow[], hpPart: number) {
  const ids = rows.map(() => `b${serial++}`);
  const made = manager.createRoom(ids[0], 'J1', 'Human');
  if ('error' in made) throw new Error(made.error);
  const room = made.room;
  rows.slice(1).forEach((_, i) => manager.joinRoom(ids[i + 1], room.code, `J${i + 2}`, 'Human'));
  room.phase = 'playing';
  room.regionId = hub === 'valderroble' ? 'valderroble-campamento' : 'solceniza-dragon';
  room.players.forEach((p, i) => Object.assign(p, { regionId: room.regionId, row: rows[i], level: 15, maxHp: LIFE, hp: LIFE, heat: 40 }));
  const started = manager.gmStartFight(room.code, { bossRegion: hub });
  if ('error' in started) throw new Error(started.error);
  const combat = room.combat!;
  const boss = combat.enemies[0];
  boss.maxHp = LIFE;
  boss.hp = LIFE * hpPart;
  rm.checkBossPhase(combat);
  const turnOf = (id: string): void => void (combat.turnIndex = combat.turnOrder.findIndex((t) => t.id === id));
  /** Next round, and the boss acts until its turn is over. */
  const round = (onStart: () => void = () => undefined): boolean => {
    const before = combat.round;
    rm.startRound(room, combat);
    if (combat.round !== before + 1) throw new Error('round');
    onStart();
    // The boss goes first: as the last one, its turn would already start the next round
    combat.turnOrder.sort((a, b) => Number(b.id === boss.id) - Number(a.id === boss.id));
    const at = combat.round;
    turnOf(boss.id);
    const big = tells.dueBig(combat, boss) !== null;
    let left = 20;
    do manager.executeEnemyTurn(room.code);
    while (combat.round === at && combat.turnOrder[combat.turnIndex]?.id === boss.id && left-- > 0);
    if (combat.round !== at) throw new Error('la ronda avanzó sola');
    return big;
  };
  const heal = (): void => {
    for (const p of room.players) p.hp = LIFE;
    combat.playerStatuses = {};
    combat.lostTurnIds = [];
    combat.defendingIds = [];
    boss.hp = LIFE * hpPart;
    boss.statuses = [];
  };
  return { room, combat, boss, round, heal, turnOf };
}
const every3 = (list: number[]): boolean => list.length >= 3 && list.slice(1).every((n, i) => n - list[i] === 3);

for (const [hub, kind, above, under] of [['valderroble', 'smash', 0.6, 0.45], ['solceniza', 'doom', 0.45, 0.25]] as const) {
  const calm = fight(hub, ['front', 'back'], above);
  let early = false;
  for (let i = 0; i < 6; i++) {
    calm.heal();
    early = calm.round() || Boolean(calm.boss.bigTell) || early;
  }
  check(!early, `${kind}: nunca antes de la fase ${BOSS_BIG_MOVES[kind].phase}`);

  const f = fight(hub, ['front', 'back'], under);
  const done: number[] = [];
  const warned: number[] = [];
  let horn = 0;
  for (let i = 0; i < 12; i++) {
    f.heal();
    if (f.round(() => {
      if (f.boss.bigTell?.announcedRound === f.combat.round) warned.push(f.combat.round);
    })) done.push(f.combat.round);
    horn += f.combat.enemies.filter((e) => e.summoned).length;
    f.combat.enemies.splice(1);
    f.combat.turnOrder = f.combat.turnOrder.filter((t) => t.kind === 'player' || t.id === f.boss.id);
  }
  check(every3(done) && done.every((n) => warned.includes(n - 1)), `${kind}: cada 3 rondas y avisa una antes (${done.join(', ')})`);
  if (kind === 'smash') check(horn > 0, 'smash: el cuerno sigue sonando en la fase 2');
}

/** Life each player loses with the big move that comes. */
function strike(hub: 'valderroble' | 'solceniza', rows: CombatRow[], defending: number[]) {
  const f = fight(hub, rows, hub === 'valderroble' ? 0.45 : 0.25);
  while (!f.boss.bigTell) {
    f.heal();
    f.round();
  }
  f.heal();
  f.combat.playerStatuses = {};
  const base = f.boss.dmg;
  f.round(() => (f.combat.defendingIds = defending.map((i) => f.room.players[i].id)));
  return { f, base, lost: f.room.players.map((p) => (LIFE - p.hp) / LIFE), points: f.room.players.map((p) => LIFE - p.hp) };
}
{
  const { f, base, points } = strike('valderroble', ['front', 'back', 'front'], []);
  check(points[0] > base * SMASH_MULT * 0.6 && points[2] > 0 && points[1] === 0, `Garrotazo: solo Delante (${points.join(', ')})`);
  const stunned = (i: number): boolean => (f.combat.playerStatuses?.[f.room.players[i].id] ?? []).some((s) => s.kind === 'stun');
  const lostTurn = (i: number): boolean => stunned(i) || (f.combat.lostTurnIds ?? []).includes(f.room.players[i].id);
  check(lostTurn(0) && lostTurn(2) && !lostTurn(1), 'Garrotazo: Aturdido solo Delante');
  const none = strike('valderroble', ['back', 'back'], []);
  check(none.points.every((n) => n === 0), 'Garrotazo: con todos Detrás no pega a nadie');
}
{
  const { lost } = strike('solceniza', ['front', 'front', 'back', 'back'], [1, 3]);
  const want = [0.9, 0.45, 0.45, 0.225];
  check(lost.every((n, i) => Math.abs(n - want[i]) < 0.01), `Aliento del Fin: 90 / 45 / 45 / 22.5% (${lost.map((n) => (n * 100).toFixed(1)).join(' / ')})`);
}
{
  const f = fight('solceniza', ['front', 'back'], 0.25);
  f.round();
  check(f.room.players[0].heat === 40 + DRAGON_HEAT && f.room.players[1].heat === 40 - DRAGON_SPRING_COOL, `Fuentes: Delante +${DRAGON_HEAT}, Detrás −${DRAGON_SPRING_COOL} (${f.room.players.map((p) => p.heat).join(', ')})`);
  // The Consejo says Defender in the last turn before it
  while (!f.boss.bigTell) {
    f.heal();
    f.round();
  }
  f.combat.round = f.boss.bigTell.dueRound;
  f.combat.turnOrder.sort((a, b) => Number(a.id === f.boss.id) - Number(b.id === f.boss.id));
  f.heal();
  f.turnOf(f.room.players[0].id);
  refreshIntents(f.combat, f.room.players, null);
  const tip = buildGuide(f.combat, f.room.players)?.advice;
  check(tip?.action === 'defend', `Consejo antes del Aliento: ${tip?.reason}`);
}
console.log(errors.length ? `\n${errors.length} fallos` : '\nTodo bien');
process.exit(errors.length ? 1 : 0);
