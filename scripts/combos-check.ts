// Phase 49: checks the status combos and the skill chains on the real fight engine. Not part of the build.
// Run: npm run build --workspace=shared && npx tsx scripts/combos-check.ts
import os from 'node:os';
import path from 'node:path';
import {
  DISCOVER_COMBO_PREFIX,
  SKILL_CHAINS,
  STATUS_DOT_PCT,
  STATUS_TUNING,
  SUBCLASSES,
  TREE_SKILLS_BY_ID,
  chainReady,
  chainedRank,
  comboText,
  readCombos,
  setCombos,
  STATUS_DEFS,
  type ComboDef,
  type CombatEnemy,
  type PlayerState,
  type StatusKind,
  type SubclassId,
} from '../shared/dist/index.js';
import { buildGuide } from '../server/src/combatGuide.js';
import { RoomManager } from '../server/src/roomManager.js';
import * as statuses from '../server/src/statuses.js';

const manager = new RoomManager(path.join(os.tmpdir(), 'combos-check-no-data'));
const rm = manager as unknown as { scheduleSave: () => void; settleCombos: (room: unknown) => string[] };
rm.scheduleSave = () => undefined;

const errors: string[] = [];
const check = (ok: boolean, msg: string): void => {
  console.log(`${ok ? 'OK ' : 'MAL'} ${msg}`);
  if (!ok) errors.push(msg);
};
const near = (a: number, b: number, by = 0.01): boolean => Math.abs(a - b) <= Math.max(1, by * Math.abs(b));

// Combos like the ones the editor makes: the game itself brings none
const COMBO_TUNING = { vaporHp: { normal: 0.15, boss: 0.05 }, toxinMult: 1.5 };
const base = { emoji: '💥', color: '#ffffff', hp: 0, hpBoss: 0, burst: 0, adds: [], hint: '' };
const made: ComboDef[] = [
  { ...base, id: 'vapor', name: 'Vapor', parts: [['burn'], ['chilled', 'frozen']], removes: true, hp: 15, hpBoss: 5, adds: [{ kind: 'slow', turns: 2 }] },
  { ...base, id: 'toxina', name: 'Toxina', parts: [['poison'], ['burn']], removes: true, burst: 1.5 },
  { ...base, id: 'expuesto', name: 'Expuesto', parts: [['weak'], ['slow']], removes: false, adds: [{ kind: 'exposed', turns: 2 }] },
];
const LIFE = 1e6;
let serial = 0;
function fight(subs: SubclassId[], enemies = ['Lobo Huargo', 'Lobo Huargo']) {
  const ids = subs.map(() => `c${serial++}`);
  const made = manager.createRoom(ids[0], 'J1', SUBCLASSES[subs[0]].race);
  if ('error' in made) throw new Error(made.error);
  const room = made.room;
  subs.slice(1).forEach((s, i) => manager.joinRoom(ids[i + 1], room.code, `J${i + 2}`, SUBCLASSES[s].race));
  room.phase = 'playing';
  room.regionId = 'valderroble-campamento';
  room.players.forEach((p, i) => {
    p.regionId = room.regionId;
    p.playerClass = SUBCLASSES[subs[i]].archetype;
    p.subclass = subs[i];
    p.level = 30;
    p.maxHp = p.hp = LIFE;
  });
  manager.startCombatForRoom(room.code, undefined, undefined, false, false, { enemies });
  const combat = room.combat!;
  combat.goal = undefined;
  combat.region = null;
  for (const e of combat.enemies) {
    e.hp = e.maxHp = LIFE;
    e.weakness = undefined;
    e.tellMove = undefined;
    e.tell = null;
    e.statuses = [];
  }
  const put = (id: string, ...kinds: StatusKind[]): void => kinds.forEach((kind) => void statuses.apply(combat, id, { kind, turns: 2 }));
  const kinds = (id: string): string => statuses.listOf(combat, id).map((s) => s.kind).sort().join('+');
  const settle = (): string[] => rm.settleCombos(room);
  /** Player i uses an action on the first enemy, on their turn, with everything ready. */
  const act = (i: number, action: string, target?: CombatEnemy): void => {
    const p = room.players[i];
    combat.turnIndex = combat.turnOrder.findIndex((t) => t.id === p.id);
    combat.cooldownsByPlayer[p.id] = {};
    combat.manaByPlayer = { ...combat.manaByPlayer, [p.id]: 100 };
    if (action.startsWith('tree:')) {
      p.talents = { ...p.talents, [action.slice(5)]: 1 };
      combat.loadouts = { ...combat.loadouts, [p.id]: [action] };
    }
    const res = manager.performCombatAction(ids[i], action as 'attack', (target ?? combat.enemies[0]).id);
    if ('error' in res) throw new Error(`${action}: ${res.error}`);
  };
  return { room, combat, put, kinds, settle, act, ids };
}
const lost = (u: { hp: number }): number => LIFE - u.hp;

// The combos of the editor
{
  const f = fight(['mage']);
  f.put(f.combat.enemies[0].id, 'burn', 'chilled');
  check(f.settle().length === 0 && f.kinds(f.combat.enemies[0].id) === 'burn+chilled', 'Sin combos creados no salta ninguno');
  const read = readCombos(made);
  check(read.issues.length === 0 && read.combos.length === 3, 'Los combos bien hechos se aceptan');
  const bad = (change: Partial<Record<keyof ComboDef, unknown>>): boolean => readCombos([{ ...made[0], ...change }]).combos.length === 0;
  check(
    bad({ name: '' }) && bad({ name: '<b>' }) && bad({ emoji: '<i>' }) && bad({ color: 'red' }) && bad({ parts: [['burn'], []] }) && bad({ parts: [['burn'], ['burn']] }) && bad({ parts: [['burn'], ['shield']] }) && bad({ hp: 80 }) && bad({ hp: -1 }) &&
      bad({ removes: false, burst: 1 }) && bad({ adds: [{ kind: 'slow', turns: 9 }] }) && bad({ hp: 0, hpBoss: 0, adds: [] }),
    'Los combos mal hechos se rechazan'
  );
  check(readCombos([made[0], made[0]]).combos.length === 1 && readCombos(null).combos.length === 0, 'Los repetidos se saltan');
  // Two combos that feed each other must stop
  setCombos([
    { ...base, id: 'a', name: 'A', parts: [['burn'], ['slow']], removes: true, adds: [{ kind: 'weak', turns: 1 }, { kind: 'poison', turns: 1 }] },
    { ...base, id: 'b', name: 'B', parts: [['weak'], ['poison']], removes: true, adds: [{ kind: 'burn', turns: 1 }, { kind: 'slow', turns: 1 }] },
  ]);
  const g = fight(['mage']);
  g.put(g.combat.enemies[0].id, 'burn', 'slow');
  check(g.settle().length === 2, 'Dos combos que se llaman uno a otro no se quedan en bucle');
  setCombos(read.combos);
  console.log(made.map((c) => comboText(c, STATUS_DEFS)).join('\n'));
}

// The table
check(SKILL_CHAINS.length === 18 && SKILL_CHAINS.every((c) => TREE_SKILLS_BY_ID[c.from] && TREE_SKILLS_BY_ID[c.to]), 'Las 18 cadenas usan habilidades que existen');
check(SKILL_CHAINS.every((c) => TREE_SKILLS_BY_ID[c.from].subclass === TREE_SKILLS_BY_ID[c.to].subclass), 'Cada cadena es de una sola subclase');
for (const c of SKILL_CHAINS) {
  const s = TREE_SKILLS_BY_ID[c.to];
  const extra = Boolean(c.bonus.crit || c.bonus.perfects || c.bonus.burnTurns);
  check(extra || s.ranks.every((r) => JSON.stringify(chainedRank(r, c)) !== JSON.stringify(r)), `${TREE_SKILLS_BY_ID[c.from].name} → ${s.name}: ${c.text}`);
}

// Vapor
{
  const f = fight(['mage', 'rogue']);
  const [e, boss] = f.combat.enemies;
  boss.isBoss = true;
  f.put(e.id, 'burn', 'chilled');
  f.put(boss.id, 'frozen', 'burn');
  const lines = f.settle();
  check(lost(e) === LIFE * COMBO_TUNING.vaporHp.normal && f.kinds(e.id) === 'slow', 'Vapor: 15% de vida, quita los dos y deja Lento');
  check(lost(boss) === LIFE * COMBO_TUNING.vaporHp.boss, 'Vapor a un jefe: 5%, también con el orden al revés');
  check(lines.length === 2 && f.settle().length === 0, 'Cada combo se cobra una sola vez');
  check(f.room.players.every((p) => p.discovered?.includes(`${DISCOVER_COMBO_PREFIX}vapor`)), 'El primer Vapor entra en el Grimorio de todos');
  check(f.combat.statusEvents!.some((s) => s.combo === 'vapor' && s.targetId === e.id && s.amount === lost(e)), 'La pantalla recibe el nombre y el daño');
}

// Toxina
{
  const f = fight(['mage']);
  const [e] = f.combat.enemies;
  statuses.apply(f.combat, e.id, { kind: 'poison', turns: 3 });
  statuses.apply(f.combat, e.id, { kind: 'burn', turns: 2 });
  f.settle();
  const left = LIFE * (STATUS_DOT_PCT.poison.normal * 3 + STATUS_DOT_PCT.burn.normal * 2);
  check(near(lost(e), left * COMBO_TUNING.toxinMult) && f.kinds(e.id) === '', `Toxina: el daño que quedaba x1,5 (${lost(e)})`);
}

// Expuesto
{
  const f = fight(['rogue']);
  const [e] = f.combat.enemies;
  f.put(e.id, 'weak');
  const before = statuses.takenMult(e.statuses);
  f.put(e.id, 'slow');
  f.settle();
  check(f.kinds(e.id) === 'exposed+slow+weak' && near(statuses.takenMult(e.statuses) / before, 1 + STATUS_TUNING.exposedTaken, 0.001), 'Expuesto: conserva los dos y recibe +25%');
  statuses.remove(f.combat, e.id, 'exposed');
  f.put(e.id, 'weak');
  check(f.kinds(e.id) === 'slow+weak', 'Renovar Débil no vuelve a dar Expuesto');
}

// A player, who never dies from it
{
  const f = fight(['mage', 'rogue']);
  const p = f.room.players[0];
  f.put(p.id, 'burn', 'chilled');
  f.settle();
  check(lost(p) === LIFE * COMBO_TUNING.vaporHp.normal, 'Un jugador también sufre Vapor');
  p.hp = 10;
  f.put(p.id, 'burn', 'chilled');
  f.settle();
  check(p.hp === 1, 'Un combo no mata a un jugador');
}

// With real skills, and a combo that kills
{
  const f = fight(['mage', 'rogue']);
  const [e] = f.combat.enemies;
  f.put(e.id, 'chilled');
  e.hp = LIFE * 0.1;
  f.act(0, 'special', e);
  check(e.hp === 0 && f.combat.enemies.length === 2, 'La Bola de Fuego sobre un Helado hace Vapor y lo puede matar');
  check(f.combat.turnOrder[f.combat.turnIndex].id !== e.id, 'El muerto no tiene turno');
}

// Chains in a real fight: average damage with and without the first skill
{
  const damage = (sub: SubclassId, first: string | null, second: string): number => {
    let sum = 0;
    const n = 300;
    const f = fight([sub, 'rogue']);
    const [e] = f.combat.enemies;
    for (let i = 0; i < n; i++) {
      f.combat.lastActions = first ? { [f.room.players[0].id]: first } : {};
      f.combat.traitState = {};
      f.combat.playerStatuses = {};
      e.statuses = [];
      e.hp = LIFE;
      f.act(0, second, e);
      sum += lost(e);
    }
    return sum / n;
  };
  const ratio = (sub: SubclassId, a: string, b: string): number => damage(sub, `tree:${a}`, `tree:${b}`) / damage(sub, null, `tree:${b}`);
  const punish = ratio('knight', 'knight_guard', 'knight_punish');
  check(near(punish * 100, 130, 0.06), `Cadena de +30%: x${punish.toFixed(2)}`);
  const shot = ratio('explorer', 'explorer_step', 'explorer_shot');
  check(shot > 1.2, `Crítico seguro: x${shot.toFixed(2)}`);
}
{
  const f = fight(['knight', 'rogue']);
  const [me, mate] = f.room.players;
  const ready = (p: PlayerState): boolean => Boolean(chainReady(f.combat, p.id, 'tree:knight_punish'));
  f.act(0, 'tree:knight_guard');
  check(ready(me) && !ready(mate), 'La cadena se enciende solo para quien usó la primera');
  f.combat.loadouts = { ...f.combat.loadouts, [me.id]: ['tree:knight_punish'] };
  me.talents = { ...me.talents, knight_punish: 1 };
  f.combat.cooldownsByPlayer[me.id] = {};
  f.combat.turnIndex = f.combat.turnOrder.findIndex((t) => t.id === me.id);
  const preview = JSON.stringify(buildGuide(f.combat, f.room.players)!.previews['tree:knight_punish']);
  check(preview.includes('En cadena'), 'El botón avisa del premio antes de pulsarlo');
  f.act(1, 'attack');
  check(ready(me), 'El turno de un amigo no rompe la cadena');
  f.act(0, 'attack');
  check(!ready(me), 'Otra acción en medio la rompe');
  f.act(0, 'tree:knight_guard');
  f.combat.turnIndex = f.combat.turnOrder.findIndex((t) => t.id === me.id);
  manager.skipCombatTurn(f.ids[0]);
  check(!ready(me), 'Perder el turno la rompe');
}

// Duels
{
  const f = fight(['mage', 'rogue']);
  f.room.combat = null;
  f.room.phase = 'playing';
  const duel = manager.startPvpDuel(f.ids[0]);
  if ('error' in duel) throw new Error(duel.error);
  const combat = duel.room.combat!;
  const rival = f.room.players[1];
  rival.hp = rival.maxHp;
  const hp = rival.hp;
  statuses.apply(combat, rival.id, { kind: 'burn', turns: 2 });
  statuses.apply(combat, rival.id, { kind: 'chilled', turns: 2 });
  rm.settleCombos(duel.room);
  check(near(hp - rival.hp, rival.maxHp * COMBO_TUNING.vaporHp.normal) && !combat.lastActions, 'En los duelos valen igual y las cadenas empiezan de cero');
}

if (errors.length > 0) {
  console.error(`\n${errors.length} reglas mal`);
  process.exit(1);
}
console.log('\nTodo bien');
