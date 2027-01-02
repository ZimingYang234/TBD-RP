// Phase 48B: checks the skills, row and builds of the Combate menu on the real server rules. Not part of the build.
// Run: npm run build --workspace=shared && npx tsx scripts/builds-check.ts
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { SAVE_CODE_PREFIX, SCROLL_SKILLS, SUBCLASSES, TREE_SKILLS, buildsOf, defaultLoadout, learnedActions, newActions, playerRow, skillFacts, type PlayerState, type SkillKind, type SubclassId } from '../shared/dist/index.js';
import { RoomManager } from '../server/src/roomManager.js';

const DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'builds-check-'));
const manager = new RoomManager(DIR);

const errors: string[] = [];
const check = (ok: boolean, msg: string): void => {
  console.log(`${ok ? 'OK ' : 'MAL'} ${msg}`);
  if (!ok) errors.push(msg);
};
const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);

let serial = 0;
function group(subs: SubclassId[]) {
  const ids = subs.map(() => `b${serial++}`);
  const made = manager.createRoom(ids[0], 'J1', SUBCLASSES[subs[0]].race);
  if ('error' in made) throw new Error(made.error);
  const { room } = made;
  subs.slice(1).forEach((s, i) => manager.joinRoom(ids[i + 1], room.code, `J${i + 2}`, SUBCLASSES[s].race));
  room.phase = 'playing';
  room.players.forEach((p, i) => {
    p.playerClass = SUBCLASSES[subs[i]].archetype;
    p.subclass = subs[i];
    p.level = 12;
    p.scrolls = ['scroll_gust', 'scroll_oak', 'scroll_song'];
  });
  return { room, ids, p: room.players };
}
const T = (id: string): string => `tree:${id}`;
const A = ['special', 'skill_race', T('scroll_gust'), T('scroll_oak')];
const B = ['special', T('scroll_song')];

const { room, ids, p } = group(['knight', 'mage']);
const me = p[0];
const row = playerRow(me);

// Equipping
check('error' in manager.setLoadout(ids[0], []), 'Siempre queda al menos una habilidad');
manager.setLoadout(ids[0], [...A, T('scroll_song'), 'tree:rogue_execute']);
check(same(me.loadout, A), 'Como mucho 4, y solo las aprendidas');
manager.setLoadout(ids[0], B);
check(same(defaultLoadout(me), B), 'Lo que se quita no vuelve a ponerse solo');
manager.skillsSeen(ids[0]);
me.talents = { knight_slash: 1 };
check(defaultLoadout(me).includes(T('knight_slash')) && newActions(me).length === 0, 'Una habilidad nueva ocupa un hueco libre');
manager.setLoadout(ids[0], A);
me.talents = { knight_slash: 1, knight_guard: 1 };
check(same(newActions(me), [T('knight_slash'), T('knight_guard')]) && same(defaultLoadout(me), A), 'Sin hueco libre, sale como nueva');
manager.skillsSeen(ids[0]);
check(newActions(me).length === 0, 'Al abrir el menú deja de ser nueva');

// Builds
manager.setBuild(ids[0], 1);
check(same(defaultLoadout(me), A) && playerRow(me) === row, 'El equipo 2 empieza como copia del 1');
manager.setLoadout(ids[0], [T('knight_slash'), T('scroll_song')]);
manager.setRow(ids[0], 'back');
manager.renameBuild(ids[0], 1, '  <Jefes de fuego> ');
check(me.buildNames?.[1] === 'Jefes de fue', 'El nombre tiene como mucho 12 letras');
manager.setBuild(ids[0], 0);
check(same(defaultLoadout(me), A) && playerRow(me) === row, 'El equipo 1 no cambia, ni su fila');
manager.setBuild(ids[0], 1);
check(playerRow(me) === 'back' && defaultLoadout(me)[0] === T('knight_slash'), 'El equipo 2 guarda habilidades y fila');

// Codes
const code = manager.exportSaveCode(ids[0]);
if ('error' in code) throw new Error(code.error);
const before = JSON.stringify([buildsOf(me), me.build, me.buildNames, me.skillsSeen]);
manager.resetProgress(ids[0]);
check(me.build === 0 && !me.otherBuild && !me.buildNames, 'Reiniciar el progreso borra los 2 equipos');
const loaded = manager.loadSaveCode(ids[0], code.saveCode);
check(!('error' in loaded) && JSON.stringify([buildsOf(me), me.build, me.buildNames, me.skillsSeen]) === before, 'Los 2 equipos vuelven con el código');
{
  const old = JSON.parse(Buffer.from(code.saveCode.slice(SAVE_CODE_PREFIX.length).split('.')[0], 'base64url').toString()) as Record<string, unknown>;
  for (const k of ['bd', 'ob', 'bn', 'sks']) delete old[k];
  const body = Buffer.from(JSON.stringify(old)).toString('base64url');
  const sig = crypto.createHmac('sha256', process.env.SAVE_SECRET || 'tbd_rpg_save_v1_salt').update(body).digest('hex').slice(0, 10);
  const res = manager.loadSaveCode(ids[0], `${SAVE_CODE_PREFIX}${body}.${sig}`);
  check(!('error' in res) && me.build === 0 && defaultLoadout(me)[0] === T('knight_slash') && playerRow(me) === 'back' && same(buildsOf(me)[0], buildsOf(me)[1]), 'Un código de antes carga en el equipo 1');
  manager.loadSaveCode(ids[0], code.saveCode);
}

// Respec
manager.setBuild(ids[0], 0);
manager.setLoadout(ids[0], [T('knight_guard'), 'special']);
me.gold = 1e6;
manager.respecTalents(ids[0]);
check(buildsOf(me).every((b) => !b.loadout.some((a) => a.startsWith('tree:knight'))) && buildsOf(me)[1].loadout.includes(T('scroll_song')), 'Al reiniciar talentos salen de los 2 equipos');

// Fights
manager.setLoadout(ids[0], A);
manager.startCombatForRoom(room.code);
check(room.phase === 'combat' && !('prep' in room.combat!) && same(room.combat!.loadouts![me.id], A), 'La pelea empieza al momento con lo guardado');
const refused = [manager.setLoadout(ids[0], B), manager.setRow(ids[0], 'back'), manager.setBuild(ids[0], 1), manager.renameBuild(ids[0], 1, 'x')];
check(refused.every((r) => 'error' in r) && same(me.loadout, A) && me.build === 0, 'En combate no se cambia nada');
room.combat = null;
room.phase = 'playing';
const duel = manager.startPvpDuel(ids[0]);
check(!('error' in duel) && same(duel.room.combat!.loadouts![me.id], A.filter((a) => a !== 'skill_race')), 'En un duelo el hueco de la habilidad de raza queda vacío');
room.combat = null;
room.phase = 'playing';

// Leaving and coming back: the rooms on disk
async function reload(): Promise<void> {
  const kept = JSON.stringify([buildsOf(me), me.build, me.buildNames]);
  await (manager as unknown as { saveAsync: () => Promise<void> }).saveAsync();
  const again = new RoomManager(DIR) as unknown as { rooms: Map<string, { players: PlayerState[] }> };
  const back = again.rooms.get(room.code)?.players.find((x) => x.id === me.id);
  check(Boolean(back) && JSON.stringify([buildsOf(back!), back!.build, back!.buildNames]) === kept, 'Todo sigue igual al apagar y encender el servidor');
}

// Filters
{
  const kinds = (id: string): SkillKind[] => skillFacts(T(id), me).kinds;
  check(same(kinds('mage_meteor'), ['damage', 'status']), 'Meteorito sale en Daño y en Estados');
  const none = [...TREE_SKILLS, ...SCROLL_SKILLS].filter((s) => kinds(s.id).length === 0).map((s) => s.name);
  check(none.length === 0, `Cada habilidad sale en algún filtro ${none.join(', ')}`);
  const subs = Object.keys(SUBCLASSES) as SubclassId[];
  check(subs.every((s) => learnedActions({ ...me, race: SUBCLASSES[s].race, playerClass: SUBCLASSES[s].archetype, unlockedSkills: ['martial_2', 'guard_2', 'focus_2'] }).every((a) => skillFacts(a, { ...me, race: SUBCLASSES[s].race, playerClass: SUBCLASSES[s].archetype }).kinds.length > 0)), 'También las de clase, raza y árbol antiguo');
}

void reload().then(() => {
  fs.rmSync(DIR, { recursive: true, force: true });
  if (errors.length > 0) {
    console.error(`\n${errors.length} reglas mal`);
    process.exit(1);
  }
  console.log('\nTodo bien');
  process.exit(0);
});
