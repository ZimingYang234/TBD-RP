// Phase 52: checks retired legendarios, exclusivos, the 3 amulets and the boss sets on the real server code. Not part of the build.
// Run: npm run build --workspace=shared && npx tsx scripts/items-check.ts
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  ACTIVE_AMULETS,
  BOSS_SETS,
  COLLECTION_ITEM_IDS,
  GEAR_BASE,
  ITEMS_BY_ID,
  MANA,
  RECIPES,
  RECIPES_BY_ID,
  attackMana,
  cleanMaterials,
  craftedId,
  gearPool,
  isRetired,
  manaOf,
  materialEntries,
  recipeOf,
  rowIn,
  type CombatState,
  type PlayerState,
} from '../shared/dist/index.js';
import * as crafting from '../server/src/crafting.js';
import { RoomManager } from '../server/src/roomManager.js';
import * as statuses from '../server/src/statuses.js';
import * as traits from '../server/src/traits.js';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'items-check-'));
const errors: string[] = [];
const check = (ok: boolean, msg: string): void => {
  console.log(`${ok ? 'OK ' : 'MAL'} ${msg}`);
  if (!ok) errors.push(msg);
};
const quiet = (m: RoomManager): RoomManager => {
  (m as unknown as { scheduleSave: () => void }).scheduleSave = () => undefined;
  return m;
};
const manager = quiet(new RoomManager(path.join(dir, 'a')));
const rm = manager as unknown as {
  storePath: string;
  levelUpOnce: (p: PlayerState, room: null) => void;
  bindWorkshop: (id: string) => unknown;
  rollFightLoot: (room: unknown, boss: string | null) => Record<string, Array<{ itemId: string; rarity: string }>>;
  heatUp: (room: unknown, p: PlayerState, n: number) => number;
  settleCombos: (room: unknown) => string[];
};
let serial = 0;
function join(level = 1) {
  const id = `i${serial++}`;
  const made = manager.createRoom(id, 'J1', 'Human');
  if ('error' in made) throw new Error(made.error);
  const room = made.room;
  room.phase = 'playing';
  const p = room.players[0];
  while ((p.level ?? 1) < level) rm.levelUpOnce(p, null);
  rm.bindWorkshop = () => ({ room, player: p });
  const stats = (): string => [p.maxHp, p.ac, p.attackMod, p.luckBonus, p.critBonus ?? 0].join(',');
  return { id, room, p, stats, own: (...ids: string[]) => ids.forEach((x) => (p.inventory[x] = (p.inventory[x] ?? 0) + 1)) };
}
const fails = (r: object): boolean => 'error' in r;

// ---------------------------------------------------------------- legendarios and exclusivos
{
  const gone = Object.keys(ITEMS_BY_ID).filter(isRetired);
  check(gone.length === 18 && !RECIPES.some((r) => isRetired(r.id)) && !COLLECTION_ITEM_IDS.some(isRetired), 'legendarios: fuera de recetas y del Grimorio');
  check(Object.values(GEAR_BASE.exclusivo).join() === Object.values(GEAR_BASE.legendario).join(), 'exclusivos: números de los antiguos legendarios');
  const seen = new Set<string>();
  const { room } = join();
  for (const hub of ['valderroble', 'solceniza']) {
    room.regionId = hub === 'valderroble' ? 'valderroble-campamento' : 'solceniza-dragon';
    for (let i = 0; i < 300; i++) {
      room.players[0].inventory = {};
      const drops = rm.rollFightLoot(room, hub)[room.players[0].id];
      if (!drops?.length) errors.push('un jefe sin objeto');
      for (const d of drops ?? []) seen.add(d.itemId);
    }
  }
  check(seen.size > 5 && ![...seen].some(isRetired), `botín de jefe: siempre un objeto, nunca legendario (${seen.size} distintos)`);
  check(RECIPES.every((r) => recipeOf(r.mats) === r), 'cada receta tiene su propia mezcla');
}

// ---------------------------------------------------------------- an old save
{
  const { room, p, own, id, stats } = join(12);
  const clean = stats();
  p.materials = {};
  for (const x of ['weapon_astral', 'armor_eternal', 'amulet_emperor_eye']) {
    own(x);
    manager.equipItem(id, x);
  }
  own('weapon_hydra_fang', 'weapon_hydra_fang', craftedId('weapon_titan_hammer'), 'weapon_rusty');
  p.gold = 0;
  const saved = JSON.parse(JSON.stringify([...(manager as unknown as { rooms: Map<string, unknown> }).rooms.values()].filter((r) => r === room)));
  // As a save from before this phase
  for (const k of ['equippedAmulet2Id', 'equippedAmulet3Id', 'trophies', 'trophyHpBonus']) delete saved[0].players[0][k];
  saved[0].players[0].discovered = ['boss:valderroble'];
  const store = path.join(dir, 'old');
  const probe = quiet(new RoomManager(store)) as unknown as { storePath: string };
  fs.mkdirSync(path.dirname(probe.storePath), { recursive: true });
  fs.writeFileSync(probe.storePath, JSON.stringify(saved));
  const again = quiet(new RoomManager(store));
  const q = again.getRoom(room.code)!.players[0];
  const mats = materialEntries(cleanMaterials(q.materials)).reduce((n, [, x]) => n + x, 0);
  check([q.maxHp, q.ac, q.attackMod, q.luckBonus, q.critBonus ?? 0].join(',') === clean, `partida vieja: sin el equipo legendario quedan sus números (${clean})`);
  check(q.gold === 6 * 150 && mats === 18, `partida vieja: 6 legendarios pagan ${q.gold} de oro y ${mats} materiales`);
  check(q.inventory.weapon_rusty === 1 && !Object.keys(q.inventory).some(isRetired) && !q.equippedWeaponId && !q.equippedAmuletId, 'partida vieja: lo demás sigue en la mochila');
  check(/legendarios/.test(q.rebalanceNotice ?? ''), `aviso: ${q.rebalanceNotice}`);
  check(BOSS_SETS.gruk.pieces.every((x) => q.recipes?.includes(x)) && !q.recipes?.includes('dragon_garra'), 'partida vieja: quien ya venció a Gruk tiene sus planos');
}
{
  // An exclusivo worn before this phase gets the difference, and taking it off leaves no trace
  const { room, p, own, id, stats } = join(12);
  const clean = stats();
  own('weapon_warg_fang', 'armor_yeti_hide', 'amulet_quartz_core');
  for (const x of ['weapon_warg_fang', 'armor_yeti_hide', 'amulet_quartz_core']) manager.equipItem(id, x);
  const now = stats();
  Object.assign(p, { attackMod: p.attackMod - 3, ac: p.ac - 4, maxHp: p.maxHp - 8, luckBonus: p.luckBonus - 2, forgeV: 2 });
  const code = manager.exportSaveCode(id);
  if ('error' in code) throw new Error(code.error);
  manager.loadSaveCode(id, code.saveCode);
  check(stats() === now, `exclusivo ya puesto: recibe la diferencia (${now})`);
  for (const s of ['weapon', 'armor', 'amulet'] as const) manager.unequipItem(id, s);
  check(stats() === clean, 'exclusivo: al quitarlo todo vuelve a su sitio');
  void room;
}

// ---------------------------------------------------------------- 3 amulets
{
  const { p, own, id, stats } = join(9);
  const clean = stats();
  own('amulet_clover', craftedId('amulet_clover'), 'amulet_wolf', 'amulet_dice', 'amulet_purse');
  check(!fails(manager.equipItem(id, 'amulet_clover')) && fails(manager.equipItem(id, 'amulet_wolf', false, 'amulet2')), 'nivel 9: solo el primer hueco');
  rm.levelUpOnce(p, null);
  const at10 = stats();
  check(!fails(manager.equipItem(id, 'amulet_wolf')) && p.equippedAmulet2Id === 'amulet_wolf' && p.equippedAmuletId === 'amulet_clover', 'nivel 10: el segundo va al hueco libre');
  check(fails(manager.equipItem(id, craftedId('amulet_clover'), false, 'amulet2')), 'el mismo amuleto no va en 2 huecos, ni fabricado');
  check(!fails(manager.equipItem(id, craftedId('amulet_clover'))) && p.equippedAmuletId === craftedId('amulet_clover'), 'el fabricado cambia al normal en su hueco');
  check(fails(manager.equipItem(id, 'amulet_dice', false, 'amulet3')), 'nivel 10: el tercero sigue cerrado');
  check(fails(manager.equipItem(id, 'amulet_dice', false, 'weapon')) === false && p.equippedWeaponId === null, 'un amuleto nunca va en el hueco del arma');
  while (p.level < 20) rm.levelUpOnce(p, null);
  const at20 = stats();
  check(!fails(manager.equipItem(id, 'amulet_purse')) && p.equippedAmulet3Id === 'amulet_purse', 'nivel 20: el tercero');
  check(traits.goldMult(p) > 1.1, 'el rasgo del tercer amuleto funciona');
  const code = manager.exportSaveCode(id);
  if ('error' in code) throw new Error(code.error);
  const before = JSON.stringify([stats(), traits.equippedIds(p)]);
  manager.resetProgress(id);
  check(traits.equippedIds(p).length === 0 && p.level === 1, 'empezar de cero vacía los 3 huecos');
  manager.loadSaveCode(id, code.saveCode);
  check(JSON.stringify([stats(), traits.equippedIds(p)]) === before, 'el código de guardado recuerda los 3 amuletos');
  for (const s of ['amulet', 'amulet2', 'amulet3'] as const) manager.unequipItem(id, s);
  check(traits.equippedIds(p).length === 0 && p.critBonus === 0, 'se quitan los 3');
  void [clean, at10, at20];
}

// ---------------------------------------------------------------- active amulets
{
  const { room, p, own, id } = join(20);
  own('amuleto_manantial', 'amuleto_pluma', craftedId('amuleto_escama'), 'amuleto_purga');
  check(Object.keys(ACTIVE_AMULETS).every((x) => RECIPES_BY_ID[x] && gearPool(ITEMS_BY_ID[x].rarity, ITEMS_BY_ID[x].world).includes(x)), '4 amuletos activos: caen y se fabrican');
  for (const x of ['amuleto_manantial', 'amuleto_pluma', craftedId('amuleto_escama')]) manager.equipItem(id, x);
  p.row = 'front';
  check(fails(manager.useAmulet(id, 'amuleto_pluma')), 'fuera de un combate no hacen nada');
  manager.startCombatForRoom(room.code);
  const combat = room.combat as CombatState;
  const mine = combat.turnOrder.findIndex((t) => t.id === p.id);
  combat.turnIndex = combat.turnOrder.findIndex((t) => t.kind === 'enemy');
  check(fails(manager.useAmulet(id, 'amuleto_pluma')), 'solo en tu turno');
  combat.turnIndex = mine;
  const turn = [combat.round, combat.turnIndex].join();
  combat.manaByPlayer = { [p.id]: 30 };
  check(!fails(manager.useAmulet(id, 'amuleto_manantial')) && manaOf(combat, p.id) === 80, 'Gota de Manantial: +50 de Maná');
  check(!fails(manager.useAmulet(id, 'amuleto_pluma')) && rowIn(combat, p) === 'back', 'Pluma de Halcón: cambia de fila');
  check(!fails(manager.useAmulet(id, craftedId('amuleto_escama'))) && statuses.shieldLeft(statuses.listOf(combat, p.id)) === Math.round(p.maxHp * 0.21), 'Escama Guardiana fabricada: Escudo del 21%');
  check([combat.round, combat.turnIndex].join() === turn, 'ninguno gasta el turno');
  check(fails(manager.useAmulet(id, 'amuleto_pluma')), 'una vez por combate');
  check(fails(manager.useAmulet(id, 'amuleto_purga')), 'hay que llevarlo puesto');
  p.equippedAmulet2Id = 'amuleto_purga';
  check(fails(manager.useAmulet(id, 'amuleto_purga')), 'Flor de Fénix: sin estados malos no se gasta');
  statuses.apply(combat, p.id, { kind: 'poison', turns: 2 });
  statuses.apply(combat, p.id, { kind: 'weak', turns: 2 });
  check(!fails(manager.useAmulet(id, 'amuleto_purga')) && statuses.listOf(combat, p.id).map((s) => s.kind).join() === 'shield', 'Flor de Fénix: quita lo malo y deja lo bueno');
}

// ---------------------------------------------------------------- boss sets
{
  const { room, p, id } = join(20);
  p.recipes = [];
  const gain = crafting.fightGain(p, { enemies: [], region: 'valderroble-campamento', boss: true });
  check(gain.mats.diente_gruk === 1 && BOSS_SETS.gruk.pieces.every((x) => gain.recipes.includes(x)) && gain.recipes.length === 3, 'vencer a Gruk: 1 diente y sus 3 planos');
  const gain2 = crafting.fightGain(p, { enemies: [], region: 'solceniza-dragon', boss: true });
  check(gain2.mats.escama_dragon === 1 && gain2.recipes.length === 3, 'vencer al Dragón: 1 escama y sus 3 planos');
  room.visitedRegions = ['valderroble'];
  const hp = p.maxHp;
  const bag = JSON.stringify(p.inventory);
  const make = (x: string) => {
    for (const [m, n] of materialEntries(RECIPES_BY_ID[x].mats)) p.materials = { ...p.materials, [m]: n };
    return manager.craftItem(id, RECIPES_BY_ID[x].mats);
  };
  check(!fails(make('gruk_corona')) && p.maxHp === hp, '1 trofeo: aún sin bonus (y se fabrica sin salir de Valderroble)');
  check(fails(make('gruk_corona')) && p.materials?.diente_gruk === 1, 'el mismo trofeo no se hace 2 veces ni gasta materiales');
  make('gruk_garrote');
  check(p.maxHp === hp + Math.round(hp * 0.08), `2 de Gruk: +8% de Vida (${hp} → ${p.maxHp})`);
  rm.levelUpOnce(p, null);
  const base = p.maxHp - (p.trophyHpBonus ?? 0);
  check(p.trophyHpBonus === Math.round(base * 0.08), 'el +8% crece al subir de nivel');
  check(attackMana(p) === MANA.attack, '2 de Gruk: Atacar da lo de siempre');
  make('gruk_cuerno');
  check(attackMana(p) === MANA.attack + 5, '3 de Gruk: Atacar da +5 de Maná');
  check(JSON.stringify(p.inventory) === bag, 'los trofeos no van a la mochila');
  const world = { combat: { mode: 'pve', round: 1, enemies: [], turnOrder: [], turnIndex: 0, log: [] } as unknown as CombatState, players: [p], log: () => undefined };
  const gold = p.gold;
  traits.onAttackLanded(world, p, 'attack', 10, null, null);
  traits.onAttackLanded(world, p, 'special', 10, null, null);
  traits.onAttackLanded(world, p, 'attack', 0, null, null);
  check(p.gold === gold + 2, '3 de Gruk: 2 de oro por Atacar que acierta');
  const dmg = () => traits.onAttack(world, p, 'attack', null).bonus;
  const before = dmg();
  const burn = traits.makeStatus(p, 'burn').turns;
  for (const x of BOSS_SETS.dragon.pieces.slice(0, 2)) make(x);
  check(Math.abs(dmg() - before - 0.08) < 1e-9 && traits.makeStatus(p, 'burn').turns === burn, '2 del Dragón: +8% de daño');
  room.regionId = 'solceniza-dragon';
  room.phase = 'combat';
  p.heat = 10;
  check(rm.heatUp(room, p, 5) > 0, '2 del Dragón: el Calor aún sube');
  make('dragon_corazon');
  room.phase = 'playing';
  make('dragon_corazon');
  room.phase = 'combat';
  check(rm.heatUp(room, p, 5) === 0 && traits.makeStatus(p, 'burn').turns === burn + 1, '3 del Dragón: sin Calor en combate y Quemadura +1');
  room.phase = 'playing';
  check(rm.heatUp(room, p, 5) > 0, '3 del Dragón: andando el Calor sube igual');
  check(attackMana(p) === MANA.attack + 5 && (p.trophyHpBonus ?? 0) > 0, 'los 2 sets cuentan a la vez');
  const code = manager.exportSaveCode(id);
  if ('error' in code) throw new Error(code.error);
  const max = p.maxHp;
  manager.resetProgress(id);
  check(!p.trophies?.length && !p.trophyHpBonus, 'empezar de cero quita los trofeos');
  manager.loadSaveCode(id, code.saveCode);
  check(p.trophies?.length === 6 && p.maxHp === max, 'el código de guardado recuerda los trofeos');
}

// ---------------------------------------------------------------- traits of the exclusivos
{
  const { room, p, own, id } = join(20);
  own('weapon_warg_fang', 'weapon_ash_sting', 'amulet_sentinel_lens');
  manager.equipItem(id, 'weapon_warg_fang');
  check(attackMana(p) === MANA.attack + 10, 'Colmillo de Huargo: +10 de Maná por Atacar');
  manager.equipItem(id, 'weapon_ash_sting');
  check(Math.abs(traits.comboMult(p) - 1.3) < 1e-9 && attackMana(p) === MANA.attack, 'Aguijón de Ceniza: combos +30%');
  manager.equipItem(id, 'amulet_sentinel_lens');
  manager.startCombatForRoom(room.code);
  const combat = room.combat as CombatState;
  const world = { combat, players: room.players, log: () => undefined };
  const bonus = (row: 'front' | 'back') => {
    combat.rows = { [p.id]: row };
    return traits.onAttack(world, p, 'attack', null).bonus;
  };
  check(Math.abs(bonus('back') - bonus('front') - 0.15) < 1e-9, 'Lente del Centinela: +15% desde Detrás');
}

fs.rmSync(dir, { recursive: true, force: true });
console.log(errors.length ? `\n${errors.length} fallos` : '\nTodo bien');
process.exit(errors.length ? 1 : 0);
