import { CRAFT, ENCHANT, RECIPES, craftedId } from './crafting.js';
import { SCROLL_ITEMS } from './skills.js';
import type {
  BossBigMove,
  BossMechanic,
  SkillFacts,
  CombatEnemy,
  EliteTrait,
  EnemySpecial,
  ItemDef,
  ItemRarity,
  ItemSetId,
  BossSetId,
  MythicId,
  PlayerClass,
  Race,
  SkillNodeDef,
  SlotSymbol,
  SubclassId,
  CombatGroup,
  WeaknessKind,
  FormationRole,
  EnemyTellKind,
  EnemyAct,
  TrapKind,
  GmEventKind,
  CombatStatus,
  StatusDef,
  StatusKind,
  FireSpot,
} from './types.js';

export const GAME_TITLE = 'TBD';

export const MAX_PLAYERS = 4;
export const ROOM_CODE_LENGTH = 4;
/** Phase 16: smaller squares (was 64); the camera follows the player on big maps. */
export const TILE_SIZE = 48;
/** Size the old drawings were made for: fixed-pixel art scales by TILE_SIZE / ART_TILE_SIZE. */
export const ART_TILE_SIZE = 64;
/** Phase 17: one square at a time, 8 squares per second (was 65 ms). */
export const MOVE_COOLDOWN_MS = 125;
/** Steps my player may show before the server answers (1.5 s of walking); then it waits instead of jumping back. */
export const MAX_UNCONFIRMED_STEPS = 12;
/** Steps that a slow connection may deliver at once: more than the client ever has on the way. */
export const MOVE_BURST_STEPS = MAX_UNCONFIRMED_STEPS + 4;
/** Phase 16: roaming monsters (Phase 29: only those of an Invasión) step twice as often (was 5000 ms). */
export const ROAMING_STEP_MS = 2500;
/** Phase 29: visible enemies. Squares per second: 2 on their route, 3 in a chase (players walk 8). */
export const PATROL_TICK_MS = 100;
export const PATROL_WALK_MS = 500;
export const PATROL_CHASE_MS = 333;
/** They see a player this many squares away and chase for at most this many squares. */
export const PATROL_SIGHT = 4;
export const PATROL_CHASE_SQUARES = 8;
/** The "!" before the chase, and how long they see nobody after going back. */
export const PATROL_ALERT_MS = 350;
export const PATROL_BLIND_MS = 2000;
/** They come back this long after the fight. */
export const PATROL_RESPAWN_MS = 3 * 60_000;
/** Phase 51: the enemies of a request come back sooner after a lost fight. */
export const QUEST_RESPAWN_MS = 15_000;
/** Nobody is chased for this long after a fight, an event or a new map... */
export const PATROL_CALM_MS = 6000;
/** ...nor after standing still this long (reading a menu). */
export const PATROL_IDLE_MS = 8000;
export const MAX_PATROLS = 20;
export const MAX_PATROL_ROUTE = 200;
/** Squares of the route of an enemy that was not placed in the editor. */
export const PATROL_AUTO_ROUTE = 8;
/** Decoration that hides a player from them. */
export const HIDING_DECOR = 'tall_grass';
/** Phase 28: villagers think about a step this often and take it with this chance. */
export const NPC_STEP_MS = 1200;
export const NPC_STEP_CHANCE = 0.45;
/** A villager waits this long for a player who stops next to it, and this long after talking. */
export const NPC_WAIT_NEAR_MS = 6000;
export const NPC_WAIT_TALK_MS = 15_000;
/** The Sanador and other paid services still work this many squares away (the villager may have moved). */
export const NPC_SERVICE_RANGE = 3;
export const MAX_NPCS = 30;
/** Size of a new inside map, and the limits of any inside map. */
export const INTERIOR_WIDTH = 16;
export const INTERIOR_HEIGHT = 12;
export const INTERIOR_MIN_SIDE = 5;
export const INTERIOR_MAX_SIDE = 40;
/** Sanador: gold for a full heal. */
export function healerCost(level: number): number {
  return 5 + 2 * Math.max(1, level);
}
/** Phase 16: the blue creature ticks twice as often (was 2400 ms); jumps and hiding keep their old pace. */
export const BLUE_CREATURE_STEP_MS = 1200;
export const PORTAL_COOLDOWN_MS = 700;
/** Phase 21B: anti-farming. Each event / fight square, per room. */
export const EVENT_TILE_COOLDOWN_MS = 5 * 60_000;
export const COMBAT_TILE_COOLDOWN_MS = 90_000;
/** Phase 21B: the same event pays EXP and gold to a room only once in this time. */
export const EVENT_REPEAT_REWARD_MS = 30 * 60_000;
/** Phase 21B: a beaten boss comes back for the room after this time. */
export const BOSS_COOLDOWN_MS = 20 * 60_000;
/** "4:05" */
export function countdown(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
/** Phase 31: the title card of a chapter stays this long, and the "step done" notice. */
export const CHAPTER_CARD_MS = 3000;
export const STORY_DONE_MS = 5000;
/** Phase 21B: fights per HUD mission. */
export const QUEST_FIGHTS = 5;
export const CHEST_RESPAWN_MS = 45_000;
export const MINIGAME_COOLDOWN_MS = 20_000;
/** Minigame tiles (Reflejos, Memoria, Cofre, Acertijos, Arena portal) are off: M tiles become grass. The boss arena (Jefe button) stays. */
export const MINIGAMES_ENABLED = false;
/** Worlds turned off while they are reworked like Valderroble. Saves inside them go back to the Aldea. */
export const DISABLED_REGIONS: ReadonlySet<string> = new Set([
  'ventisca',
  'plano-astral',
  'pantano-bruma',
  'ruinas-olvido',
  'archipielago-coral',
  'abismo-cristal',
  'forja-oculta',
  'gruta-hielo',
  'observatorio-astral',
  'camara-final',
]);
export const STARTING_GOLD = 20;
export const BOSS_PORTAL_MIN_LEVEL = 30;
export const TAVERN_MAX_PLAYS = 3;
export const TAVERN_WINDOW_MS = 15 * 60 * 1000;

/** Phase 21B: fights of your level needed to pass it: 3 at level 1, never more than 20. */
export function fightsPerLevel(level: number): number {
  return 3 + 17 * (1 - Math.exp(-(Math.max(1, level) - 1) / 7));
}
/** Phase 21B: EXP needed to pass this level (L1 55, L10 840, L20 1795, L52 4455). */
export function xpForNextLevel(level: number): number {
  const l = Math.max(1, level);
  return Math.round((fightsPerLevel(l) * (15 + 4 * l)) / 5) * 5;
}
/** Phase 20: saved EXP always stays under what the level needs (older saves had much bigger needs). */
export function clampSavedXp(xp: number, level: number): number {
  return Math.min(Math.max(0, Math.floor(xp)), xpForNextLevel(level) - 1);
}

/** 1 point every 2 levels through 10, then every 3 levels. */
export function skillPointOnLevel(level: number): boolean {
  if (level <= 1) return false;
  if (level <= 10) return level % 2 === 0;
  return (level - 10) % 3 === 0;
}

export const LOCAL_BOSS_KEY_IDS = [
  'key_valderroble',
  'key_solceniza',
  'key_ventisca',
  'key_astral',
] as const;

/** Phase 10: slot machine. A spin costs 10 + 2*level gold (no keys). */
export function slotCost(level: number): number {
  return 10 + 2 * Math.max(1, level);
}

/** Phase 10: reel symbols and weights out of 20. */
export const SLOT_SYMBOLS: Array<{ id: SlotSymbol; label: string; weight: number }> = [
  { id: 'moneda', label: 'Moneda', weight: 6 },
  { id: 'espada', label: 'Espada', weight: 5 },
  { id: 'pocion', label: 'Poción', weight: 4 },
  { id: 'gema', label: 'Gema', weight: 3 },
  { id: 'estrella', label: 'Estrella', weight: 2 },
];
export const SLOT_BOTE_START = 200;
export const SLOT_BOTE_SHARE = 0.1;
/** Spins without a jackpot before the next one is a sure jackpot. */
export const SLOT_PITY_SPINS = 60;
/** Spins in a row without a prize before Fever (Moneda weight x2). */
export const SLOT_FEVER_AFTER = 3;
export const SLOT_HOLD_MS = 20000;
/** Redeemed code that gives a 50% jackpot chance per paid spin. */
export const SLOT_BOOST_CODE = 'N7QK-4MVR-X2LP';
export const SLOT_BOOST_JACKPOT_PCT = 50;
export const SLOT_PAIR_MULT: Record<SlotSymbol, number> = {
  moneda: 1,
  estrella: 1,
  espada: 0.5,
  pocion: 0.5,
  gema: 0.5,
};
export const SLOT_MONEDA3_MULT = 4;
export const SLOT_POTION3_HEAL = 0.5;
export const SLOT_PRIZE_TABLE: Array<{ combo: string; prize: string; symbols: SlotSymbol[] }> = [
  { combo: 'Estrella x3', prize: 'JACKPOT: 3 materiales raros + Polvo de estrella + todo el Bote', symbols: ['estrella'] },
  { combo: 'Moneda x3', prize: 'x4 la apuesta', symbols: ['moneda'] },
  { combo: 'Gema x3', prize: 'Objeto épico', symbols: ['gema'] },
  { combo: 'Espada x3', prize: 'Objeto del botín normal', symbols: ['espada'] },
  { combo: 'Poción x3', prize: 'Todo el grupo cura 50% + 1 poción cada uno', symbols: ['pocion'] },
  { combo: '2 Moneda o Estrella', prize: 'x1 la apuesta', symbols: ['moneda', 'estrella'] },
  { combo: '2 Espada, Poción o Gema', prize: 'x0.5 la apuesta', symbols: ['espada', 'pocion', 'gema'] },
];

/** Phase 37: Uriel and Raphael are off: nobody can win or use them. Saves keep them. */
export const MYTHICS_ENABLED = false;
export const MYTHICS: Record<
  MythicId,
  { name: string; title: string; blurb: string }
> = {
  uriel: {
    name: 'Uriel',
    title: 'Defensa Absoluta',
    blurb: '3 rondas sin daño. Tres esquivas perfectas devuelven el golpe.',
  },
  raphael: {
    name: 'Raphael',
    title: 'Inteligencia Absoluta',
    blurb: '3 turnos enemigos: -30% de daño y cura un 15% de tu vida. Luego un haz del 95% de su vida y una maldición del 90%.',
  },
};

export const RARITY_LABELS: Record<ItemRarity, string> = {
  comun: 'Común',
  raro: 'Raro',
  epico: 'Épico',
  legendario: 'Legendario',
  maldita: 'Maldita',
  exclusivo: 'Exclusivo',
};

export const RARITY_COLORS: Record<ItemRarity, string> = {
  comun: '#9ca3af',
  raro: '#60a5fa',
  epico: '#c084fc',
  legendario: '#fbbf24',
  maldita: '#b91c1c',
  exclusivo: '#d4a017',
};

// ---------------------------------------------------------------------------
// ITEMS (phase 2)
// ---------------------------------------------------------------------------

/** Bag size (distinct item stacks). */
export const MAX_INVENTORY_SLOTS = 12;

/** Phase 40: Poder of a weapon by rarity. */
export const POWER_BY_RARITY: Record<ItemRarity, number> = { comun: 6, raro: 7, epico: 9, maldita: 9, legendario: 11, exclusivo: 11 };

/** Base stats by rarity for gear; the trait is added on top. */
export const GEAR_BASE: Record<
  ItemRarity,
  { weaponAtk: number; armorDef: number; armorHp: number; amuletLuck: number }
> = {
  comun: { weaponAtk: 1, armorDef: 2, armorHp: 4, amuletLuck: 1 },
  raro: { weaponAtk: 3, armorDef: 5, armorHp: 8, amuletLuck: 2 },
  epico: { weaponAtk: 5, armorDef: 8, armorHp: 14, amuletLuck: 4 },
  maldita: { weaponAtk: 5, armorDef: 8, armorHp: 14, amuletLuck: 4 },
  legendario: { weaponAtk: 8, armorDef: 12, armorHp: 22, amuletLuck: 6 },
  // Phase 52: as strong as the legendarios were
  exclusivo: { weaponAtk: 8, armorDef: 12, armorHp: 22, amuletLuck: 6 },
};
/** What an exclusivo gave before Phase 52: whoever wears one gets the difference (migrateForge). */
export const OLD_EXCLUSIVO = { weaponAtk: 5, armorDef: 8, armorHp: 14, amuletLuck: 4 };

export const ITEM_SETS: Record<ItemSetId, { name: string; bonus: string }> = {
  igneo: { name: 'Ígneo', bonus: 'Tu especial quema a todos los enemigos.' },
  glacial: { name: 'Glacial', bonus: 'Defender también cubre a tus aliados.' },
  hermandad: { name: 'Hermandad', bonus: 'La barra Dúo se llena un 30% más rápido.' },
};

type GearExtra = Partial<Pick<ItemDef, 'attackBonus' | 'defenseBonus' | 'hpBonus' | 'luckBonus' | 'critBonus' | 'set' | 'hpPenaltyPct' | 'world'>>;

function gear(
  id: string,
  name: string,
  kind: 'weapon' | 'armor' | 'amulet',
  rarity: ItemRarity,
  trait: string,
  extra: GearExtra = {}
): ItemDef {
  const base = GEAR_BASE[rarity];
  const def: ItemDef = { id, name, kind, rarity, trait, description: trait };
  if (kind === 'weapon') {
    def.power = POWER_BY_RARITY[rarity];
    def.attackBonus = base.weaponAtk;
  } else if (kind === 'armor') {
    def.defenseBonus = base.armorDef;
    def.hpBonus = base.armorHp;
  } else {
    def.luckBonus = base.amuletLuck;
  }
  if (extra.attackBonus) def.attackBonus = (def.attackBonus ?? 0) + extra.attackBonus;
  if (extra.defenseBonus) def.defenseBonus = (def.defenseBonus ?? 0) + extra.defenseBonus;
  if (extra.hpBonus) def.hpBonus = (def.hpBonus ?? 0) + extra.hpBonus;
  if (extra.luckBonus) def.luckBonus = (def.luckBonus ?? 0) + extra.luckBonus;
  if (extra.critBonus) def.critBonus = extra.critBonus;
  if (extra.set) def.set = extra.set;
  if (extra.hpPenaltyPct) def.hpPenaltyPct = extra.hpPenaltyPct;
  if (extra.world) def.world = extra.world;
  return def;
}

const GEAR_LIST: ItemDef[] = [
  // Común
  gear('weapon_rusty', 'Espada Oxidada', 'weapon', 'comun', '+5% de daño.'),
  gear('weapon_club', 'Garrote', 'weapon', 'comun', '+15% de daño a enemigos con la vida llena.'),
  gear('weapon_chipped', 'Daga Mellada', 'weapon', 'comun', '10% de envenenar al golpear.'),
  gear('armor_leather', 'Cota de Cuero', 'armor', 'comun', '+2 Defensa.', { defenseBonus: 2 }),
  gear('armor_patched', 'Chaleco Remendado', 'armor', 'comun', '+6 Vida máx.', { hpBonus: 6 }),
  gear('armor_woodshield', 'Escudo de Madera', 'armor', 'comun', 'El primer golpe que recibes en cada combate hace -25%.'),
  gear('amulet_clover', 'Trébol Seco', 'amulet', 'comun', '+2 Suerte.', { luckBonus: 2 }),
  gear('amulet_wolf', 'Diente de Lobo', 'amulet', 'comun', '+5% de crítico.', { critBonus: 5 }),
  gear('amulet_purse', 'Bolsa Rota', 'amulet', 'comun', '+15% de oro.'),
  // Raro
  gear('weapon_elven', 'Hoja Élfica', 'weapon', 'raro', '+12% de crítico.', { critBonus: 12 }),
  gear('weapon_bloody', 'Daga Sangrienta', 'weapon', 'raro', 'Robo de vida del 8% del daño que haces.'),
  gear('weapon_crossbow', 'Ballesta Pesada', 'weapon', 'raro', '+25% de daño, pero recibes +10% de daño.'),
  gear('armor_steel', 'Malla de Acero', 'armor', 'raro', '+5 Defensa y +8 Vida máx.', { defenseBonus: 5, hpBonus: 8 }),
  gear('armor_thorns', 'Cota de Espinas', 'armor', 'raro', 'Devuelve el 15% del daño recibido.'),
  gear('armor_light', 'Túnica Ligera', 'armor', 'raro', 'La esquiva perfecta reduce un 50%, pero -3 Defensa. No cambia la triple esquiva del Elfo.', { defenseBonus: -3 }),
  gear('amulet_dice', 'Dado Cargado', 'amulet', 'raro', 'Suerte hace +20% de daño.'),
  gear('amulet_flask', 'Frasco Eterno', 'amulet', 'raro', 'Las pociones curan un 30% más.'),
  gear('amulet_whistle', 'Silbato', 'amulet', 'raro', 'Una vez por combate, el aliado que baje del 30% de vida recibe -50% del siguiente golpe.'),
  // Épico (sets)
  gear('weapon_fiery', 'Mandoble Ígneo', 'weapon', 'epico', '30% de quemar al golpear.', { set: 'igneo' }),
  gear('armor_embers', 'Coraza de Brasas', 'armor', 'epico', '30% de quemar a quien te ataca.', { set: 'igneo' }),
  gear('amulet_ember', 'Ascua Viva', 'amulet', 'epico', '+20% de daño a enemigos quemados.', { set: 'igneo' }),
  gear('weapon_ice', 'Hacha de Hielo', 'weapon', 'epico', '25% de que el siguiente golpe del objetivo haga -30%.', { set: 'glacial' }),
  gear('armor_glacial', 'Coraza Glacial', 'armor', 'epico', 'El primer golpe que recibes en cada combate hace -50%.', { set: 'glacial' }),
  gear('amulet_blackflake', 'Copo Negro', 'amulet', 'epico', '+30% de daño en el ataque después de Defender.', { set: 'glacial' }),
  gear('weapon_sister', 'Lanza Hermana', 'weapon', 'epico', 'Tu golpe da +15% al siguiente golpe de un aliado.', { set: 'hermandad' }),
  gear('armor_twin', 'Escudo Gemelo', 'armor', 'epico', 'Recibes el 20% del daño de tus aliados por ellos.', { set: 'hermandad' }),
  gear('amulet_bond', 'Vínculo', 'amulet', 'epico', 'Tus curaciones también dan a tus aliados el 40%.', { set: 'hermandad' }),
  // Legendario. Phase 52: retired. Nothing gives them; they stay here to take them out of old saves with a refund
  gear('amulet_goblin_crown', 'Corona Trasga', 'amulet', 'legendario', 'El primer fallo de Suerte de cada combate no rompe la racha.'),
  gear('amulet_ash_heart', 'Corazón de Ceniza', 'amulet', 'legendario', 'Tus quemaduras hacen el doble y saltan a otro enemigo cuando el objetivo muere.'),
  gear('armor_frost_mantle', 'Manto Helado', 'armor', 'legendario', '20% de que quien te ataca pierda su siguiente turno (jefes: 10%).'),
  gear('weapon_titan_hammer', 'Martillo del Titán', 'weapon', 'legendario', 'Cada 3er ataque golpea a todos los enemigos.'),
  gear('weapon_hydra_fang', 'Colmillo de Hidra', 'weapon', 'legendario', 'Tus ataques golpean dos veces al 60%.'),
  gear('armor_eternal', 'Égida Eterna', 'armor', 'legendario', 'Una vez por combate sobrevives a un golpe mortal con 1 de vida.'),
  gear('armor_leviathan', 'Escamas del Leviatán', 'armor', 'legendario', 'El 25% del daño que recibes cura al aliado más débil.'),
  gear('weapon_astral', 'Matadragones', 'weapon', 'legendario', '+25% de daño a jefes.'),
  gear('amulet_emperor_eye', 'Ojo del Emperador', 'amulet', 'legendario', 'Tus habilidades cuestan 10 menos de Maná (mínimo 20).'),
  // Maldita
  gear('weapon_reaper', 'Segadora', 'weapon', 'maldita', '+60% de daño, pero cada ataque te cuesta un 6% de tu vida máx.'),
  gear('armor_damned', 'Piel del Condenado', 'armor', 'maldita', '-35% de daño recibido, pero no puedes curarte en combate.'),
  gear('amulet_blood_pact', 'Pacto de Sangre', 'amulet', 'maldita', 'Daño x2 por debajo del 40% de vida, pero -30% de vida máx.', { hpPenaltyPct: 30 }),
  // Exclusivo (phase 6): only drop in their own world
  gear('weapon_warg_fang', 'Colmillo de Huargo', 'weapon', 'exclusivo', '+30% de daño si un aliado ya golpeó a ese objetivo esta ronda. En solitario: +15% siempre. +10 Maná por Atacar.'),
  gear('weapon_ash_sting', 'Aguijón de Ceniza', 'weapon', 'exclusivo', 'Tus golpes a enemigos quemados les bajan el daño un 22% durante 1 turno. Tus combos de estado hacen +30% de daño.'),
  gear('armor_yeti_hide', 'Piel de Yeti', 'armor', 'exclusivo', 'La primera vez que bajas del 50% de vida, te curas un 30%.'),
  gear('amulet_witch_cauldron', 'Caldero de la Bruja', 'amulet', 'exclusivo', 'Cada tic de tu veneno te cura un 3% de tu vida máx.'),
  gear('amulet_sentinel_lens', 'Lente del Centinela', 'amulet', 'exclusivo', '+22% de daño a enemigos con más % de vida que tú. Desde Detrás haces +15% de daño.'),
  gear('armor_gargoyle_wings', 'Alas de Gárgola', 'armor', 'exclusivo', 'Tras una esquiva perfecta, el siguiente golpe que recibes hace -45%.'),
  gear('weapon_giant_pincer', 'Pinza Gigante', 'weapon', 'exclusivo', '+38% de daño en tu primer ataque de cada combate y +15% en rondas pares.'),
  gear('amulet_quartz_core', 'Núcleo de Cuarzo', 'amulet', 'exclusivo', 'Guarda el 15% del daño que recibes y lo suma a tu próximo especial.'),
  // Phase 36: Solceniza
  gear('capa_ignifuga', 'Capa Ignífuga', 'armor', 'raro', 'Tu Calor sube un 50% más despacio. +2 Defensa.', { defenseBonus: 2, world: 'solceniza' }),
  gear('guanteletes_de_forja', 'Guanteletes de Forja', 'weapon', 'epico', '+25% de daño a enemigos con Escudo.', { world: 'solceniza' }),
  gear('amuleto_obsidiana', 'Amuleto de Obsidiana', 'amulet', 'epico', 'El Suelo Ardiente no te quema.', { world: 'solceniza' }),
  gear('brasa_eterna', 'Brasa Eterna', 'amulet', 'epico', 'Tus Quemaduras duran 1 turno más.', { world: 'solceniza' }),
  // Phase 52: amulets with a button in the fight (ACTIVE_AMULETS in equip.ts)
  gear('amuleto_manantial', 'Gota de Manantial', 'amulet', 'raro', 'Activo, 1 vez por combate: recuperas 50 de Maná.', { world: 'valderroble' }),
  gear('amuleto_pluma', 'Pluma de Halcón', 'amulet', 'raro', 'Activo, 1 vez por combate: cambias de fila sin gastar turno.', { world: 'valderroble' }),
  gear('amuleto_purga', 'Flor de Fénix', 'amulet', 'epico', 'Activo, 1 vez por combate: te quita todos los estados malos.', { world: 'solceniza' }),
  gear('amuleto_escama', 'Escama Guardiana', 'amulet', 'epico', 'Activo, 1 vez por combate: un Escudo del 25% de tu vida máx.', { world: 'solceniza' }),
];

/** Phase 52: the 3 trophies of each boss. They use no slot and all of them count at once. */
export const BOSS_SETS: Record<BossSetId, { name: string; boss: string; hub: string; pieces: string[]; two: string; three: string }> = {
  gruk: {
    name: 'Trofeos de Gruk',
    boss: 'Rey Trasgo Gruk',
    hub: 'valderroble',
    pieces: ['gruk_corona', 'gruk_garrote', 'gruk_cuerno'],
    two: '+8% de Vida máx.',
    three: 'Tu Atacar roba 2 de oro con cada golpe y da +5 de Maná.',
  },
  dragon: {
    name: 'Trofeos del Dragón',
    boss: 'Dragón de Ceniza',
    hub: 'solceniza',
    pieces: ['dragon_escama', 'dragon_garra', 'dragon_corazon'],
    two: '+8% de daño.',
    three: 'Tu Calor no sube en los combates y tus Quemaduras duran 1 turno más.',
  },
};
const TROPHY_NAMES: Record<string, string> = {
  gruk_corona: 'Corona de Gruk',
  gruk_garrote: 'Garrote de Gruk',
  gruk_cuerno: 'Cuerno de Gruk',
  dragon_escama: 'Escama del Dragón',
  dragon_garra: 'Garra del Dragón',
  dragon_corazon: 'Corazón del Dragón',
};
const TROPHY_LIST: ItemDef[] = Object.values(BOSS_SETS).flatMap((s) =>
  s.pieces.map((id): ItemDef => ({
    id,
    name: TROPHY_NAMES[id],
    kind: 'trophy',
    rarity: 'exclusivo',
    world: s.hub,
    description: `Trofeo de jefe: no ocupa hueco. Con 2: ${s.two} Con 3: ${s.three}`,
  }))
);

/** Phase 37: trait texts of the crafted versions that are not just "every percent at 85%". */
const CRAFTED_TRAITS: Record<string, string> = {
  weapon_crossbow: '+21% de daño, pero recibes +10% de daño.',
  armor_light: 'La esquiva perfecta reduce un 47%, pero -3 Defensa. No cambia la triple esquiva del Elfo.',
  amulet_whistle: 'Una vez por combate, el aliado que baje del 30% de vida recibe -43% del siguiente golpe.',
  weapon_ice: '21% de que el siguiente golpe del objetivo haga -30%.',
  capa_ignifuga: 'Tu Calor sube un 43% más despacio. +1 Defensa.',
  brasa_eterna: 'Tus Quemaduras duran 1 turno más.',
  amuleto_manantial: 'Activo, 1 vez por combate: recuperas 42 de Maná.',
};

/** Phase 37: the version of an item made at the workshop: 85% of the good stats, and the bad ones in full. */
function crafted(base: ItemDef): ItemDef {
  const cut = (n: number | undefined): number | undefined => (n && n > 0 ? Math.floor(n * CRAFT.power) : n);
  const def: ItemDef = {
    ...base,
    id: craftedId(base.id),
    name: `${base.name} ⚒`,
    crafted: true,
    power: base.power ? Math.round(base.power * CRAFT.power * 10) / 10 : base.power,
    attackBonus: cut(base.attackBonus),
    defenseBonus: cut(base.defenseBonus),
    hpBonus: cut(base.hpBonus),
    critBonus: cut(base.critBonus),
    // Suerte goes up 1 by 1: a whole number would cost too much
    luckBonus: base.luckBonus ? Math.round(base.luckBonus * CRAFT.power * 10) / 10 : base.luckBonus,
  };
  const text = base.trait ?? '';
  def.trait =
    CRAFTED_TRAITS[base.id] ??
    text
      .replace(/(\d+)%/g, (_, n) => `${Math.round(Number(n) * CRAFT.power)}%`)
      .replace(/\+(\d+) Suerte/, (_, n) => `+${String(Math.round(Number(n) * CRAFT.power * 10) / 10).replace('.', ',')} Suerte`)
      .replace(/\+(\d+) (Defensa|Vida)/g, (_, n, what) => `+${Math.floor(Number(n) * CRAFT.power)} ${what}`);
  def.description = def.trait;
  return def;
}

/** Phase 37: every piece of equipment with a recipe has a crafted version. They never drop. */
const CRAFTED_LIST: ItemDef[] = [
  ...RECIPES.flatMap((r) => GEAR_LIST.filter((g) => g.id === r.id)),
  // Phase 52: no recipe makes them now, but old saves have them
  ...GEAR_LIST.filter((g) => g.rarity === 'legendario'),
].map(crafted);

/** Phase 38: equipment that only exists as crafted: the base of a crafted raro plus these numbers in full. */
function onlyCrafted(id: string, name: string, kind: 'weapon' | 'armor' | 'amulet', trait: string, extra: { defenseBonus?: number; hpBonus?: number } = {}): ItemDef {
  const base = crafted(gear(id, name, kind, 'raro', trait));
  return {
    ...base,
    id,
    trait,
    description: trait,
    ...(extra.defenseBonus ? { defenseBonus: (base.defenseBonus ?? 0) + extra.defenseBonus } : {}),
    ...(extra.hpBonus ? { hpBonus: (base.hpBonus ?? 0) + extra.hpBonus } : {}),
  };
}
const ONLY_CRAFTED: ItemDef[] = [
  onlyCrafted('coraza_sapo', 'Coraza de sapo', 'armor', '+4 Defensa. El Veneno te dura 1 turno menos.', { defenseBonus: 4 }),
  onlyCrafted('daga_lodo', 'Daga de lodo', 'weapon', '+5% de daño. 15% de dejar Débil al golpear.'),
  onlyCrafted('abrigo_yeti', 'Abrigo de yeti', 'armor', '+5 Defensa y +10 Vida máx.', { defenseBonus: 5, hpBonus: 10 }),
];

/** Part of your max HP that every bomb adds to its Poder. */
export const BOMB_MAXHP_PCT = 0.1;
/** Poder of the Bomba arcana. */
export const BOMB_POWER = 11;

/** Phase 37: fighting items that only come from recipes. `target`: one enemy, all of them, or yourself. */
export interface BattleItemDef {
  target: 'enemy' | 'all' | 'self';
  power?: number;
  /** Status for every enemy hit. */
  status?: StatusKind;
  /** Phase 38: statuses it takes off you, or off the whole group. */
  cures?: StatusKind[];
  curesGroup?: boolean;
  /** Turns of that status, when they are not the usual ones. */
  turns?: number;
  /** Part of the max HP. */
  heal?: number;
}
export const BATTLE_ITEMS: Record<string, BattleItemDef> = {
  bomba_ignea: { target: 'enemy', power: 11, status: 'burn' },
  bomba_racimo: { target: 'all', power: 9 },
  pocion_sanadora: { target: 'self', heal: 0.6 },
  antidoto_bruma: { target: 'self', cures: ['poison', 'weak'] },
  bomba_lodo: { target: 'all', status: 'slow', turns: 2 },
  te_montana: { target: 'self', heal: 0.2, cures: ['frozen'], curesGroup: true },
  bomba_escarcha: { target: 'enemy', power: 7, status: 'frozen' },
};

export const ITEMS_BY_ID: Record<string, ItemDef> = {
  ...SCROLL_ITEMS,
  potion: {
    id: 'potion',
    name: 'Poción de vida',
    kind: 'consumable',
    rarity: 'comun',
    description: 'Cura un 30% de tu Vida máxima.',
  },
  bomb: {
    id: 'bomb',
    name: 'Bomba arcana',
    kind: 'consumable',
    rarity: 'raro',
    description: 'Poder 11 más el 10% de tu Vida máx., directo a un enemigo.',
  },
  elixir: {
    id: 'elixir',
    name: 'Elixir Dorado',
    kind: 'consumable',
    rarity: 'epico',
    description: 'Cura toda tu Vida y otorga +30 EXP.',
  },
  // Phase 35: only useful in Solceniza
  agua_fresca: {
    id: 'agua_fresca',
    name: 'Agua fresca',
    kind: 'consumable',
    rarity: 'comun',
    description: 'Baja 40 de Calor en Solceniza.',
  },
  // Phase 37: from the workshop
  bomba_ignea: {
    id: 'bomba_ignea',
    name: 'Bomba ígnea',
    kind: 'consumable',
    rarity: 'raro',
    description: 'Poder 11 más el 10% de tu Vida máx. y Quemadura a un enemigo.',
  },
  pocion_sanadora: {
    id: 'pocion_sanadora',
    name: 'Poción de la Sanadora',
    kind: 'consumable',
    rarity: 'raro',
    description: 'Cura un 60% de tu Vida máxima.',
  },
  bomba_racimo: {
    id: 'bomba_racimo',
    name: 'Bomba de racimo',
    kind: 'consumable',
    rarity: 'epico',
    description: 'Poder 9 más el 10% de tu Vida máx. a todos los enemigos.',
  },
  // Phase 38
  antidoto_bruma: {
    id: 'antidoto_bruma',
    name: 'Antídoto de bruma',
    kind: 'consumable',
    rarity: 'comun',
    description: 'En combate: te quita Veneno y Débil.',
  },
  bomba_lodo: {
    id: 'bomba_lodo',
    name: 'Bomba de lodo',
    kind: 'consumable',
    rarity: 'raro',
    description: 'Lento a todos los enemigos durante 2 turnos.',
  },
  te_montana: {
    id: 'te_montana',
    name: 'Té de montaña',
    kind: 'consumable',
    rarity: 'comun',
    description: 'Cura un 20% de tu Vida máxima. En combate, quita Congelado a todo el grupo.',
  },
  bomba_escarcha: {
    id: 'bomba_escarcha',
    name: 'Bomba de escarcha',
    kind: 'consumable',
    rarity: 'raro',
    description: 'Poder 7 más el 10% de tu Vida máx. y Congelado a un enemigo.',
  },
  ...Object.fromEntries([...GEAR_LIST, ...CRAFTED_LIST, ...ONLY_CRAFTED, ...TROPHY_LIST].map((item) => [item.id, item])),
};

/** Phase 37: what a recipe makes: equipment with a normal version comes out as its crafted one. */
export const craftResult = (recipeId: string): string => (ITEMS_BY_ID[craftedId(recipeId)] ? craftedId(recipeId) : recipeId);

export function isGear(def: ItemDef | undefined): boolean {
  return Boolean(def && (def.kind === 'weapon' || def.kind === 'armor' || def.kind === 'amulet'));
}

/** Gear ids that can drop by rarity (chests, minigames and normal fights). `hub` adds what only drops in that world. */
export function gearPool(rarity: ItemRarity, hub?: string): string[] {
  return GEAR_LIST.filter((item) => item.rarity === rarity && (!item.world || item.world === hub)).map((item) => item.id);
}

/** Phase 52: legendarios (and the ones made at the workshop) are out of the game. */
export function isRetired(itemId: string): boolean {
  const def = ITEMS_BY_ID[itemId];
  return isGear(def) && def.rarity === 'legendario';
}
/** What a retired item pays: gold (its sell price x this) and materials of its world. */
export const RETIRED_REFUND = { gold: 2, mats: 3 };

/** World of each retired legendario. */
export const LEGENDARY_BY_REGION: Record<string, string> = {
  valderroble: 'amulet_goblin_crown',
  solceniza: 'amulet_ash_heart',
  ventisca: 'armor_frost_mantle',
  'plano-astral': 'weapon_titan_hammer',
  'pantano-bruma': 'weapon_hydra_fang',
  'ruinas-olvido': 'armor_eternal',
  'archipielago-coral': 'armor_leviathan',
  'abismo-cristal': 'weapon_astral',
  'camara-final': 'amulet_emperor_eye',
};

/** Phase 6: exclusive item of each world. */
export const EXCLUSIVE_BY_REGION: Record<string, string> = {
  valderroble: 'weapon_warg_fang',
  solceniza: 'weapon_ash_sting',
  ventisca: 'armor_yeti_hide',
  'pantano-bruma': 'amulet_witch_cauldron',
  'plano-astral': 'amulet_sentinel_lens',
  'ruinas-olvido': 'armor_gargoyle_wings',
  'archipielago-coral': 'weapon_giant_pincer',
  'abismo-cristal': 'amulet_quartz_core',
};
/** Exclusive drop chance per player: normal fight / elite fight. */
export const EXCLUSIVE_DROP_CHANCE = 0.04;
export const EXCLUSIVE_ELITE_DROP_CHANCE = 0.2;

/** Drops. */
export const NORMAL_DROP_CHANCE = 0.35;
/** Phase 6: rarity odds in percent (comun/raro/epico/maldita) by world tier (index = tier - 1). Phase 21B: épico halved. */
export const DROP_RARITY_BY_TIER: Array<[number, number, number, number]> = [
  [80, 20, 0, 0],
  [40, 56, 4, 0],
  [12, 70.5, 15.5, 2],
  [0, 67.5, 27.5, 5],
  [0, 67.5, 27.5, 5],
];
export function dropOddsForTier(tier: number): [number, number, number, number] {
  return DROP_RARITY_BY_TIER[Math.max(0, Math.min(DROP_RARITY_BY_TIER.length - 1, Math.round(tier) - 1))];
}
/** Chests/minigames: a "legendario" result gives an épico item plus this gold. */
export const CHEST_LEGENDARY_GOLD = 100;

/** Upgrades (the Forja until Phase 37). */
export const FORGE_MAX_LEVEL = 5;
export const FORGE_BASE_COST: Record<ItemRarity, number> = {
  comun: 20,
  raro: 40,
  epico: 80,
  legendario: 150,
  maldita: 150,
  exclusivo: 80,
};
/** Success chance in percent for +1..+5. */
export const FORGE_SUCCESS_PCT = [100, 85, 70, 55, 40];
export const FORGE_WEAPON_DMG_PER_LEVEL = 0.05;
export const FORGE_ARMOR_DEF_PER_LEVEL = 1.5;
export const FORGE_AMULET_LUCK_PER_LEVEL = 1;
export function forgeCost(rarity: ItemRarity, nextLevel: number): number {
  return FORGE_BASE_COST[rarity] * nextLevel;
}
/** Phase 37: 2 = the armor on this save already counts 1.5 Defensa per level (before it was 1). Phase 52: 3 = the exclusivos on it have their new stats. */
export const FORGE_VERSION = 3;
/** Selling pays half of the Forge base cost. */
export function sellPrice(rarity: ItemRarity): number {
  return Math.floor(FORGE_BASE_COST[rarity] / 2);
}
/** Gold to break a maldita item's curse. */
export function curseLiftCost(level: number): number {
  return 150 + 10 * level;
}

/** Trait numbers. */
export const TRAIT = {
  rustyDmg: 0.05,
  mudDmg: 0.05,
  mudWeak: 0.15,
  clubFullHpDmg: 0.15,
  chippedPoison: 0.1,
  woodShieldFirstHit: 0.25,
  pursesGold: 0.15,
  bloodySteal: 0.08,
  crossbowDmg: 0.25,
  crossbowTaken: 0.1,
  thornsReflect: 0.15,
  lightPerfectDodgePct: 50,
  diceLuckDmg: 0.2,
  flaskPotion: 0.3,
  whistleBelow: 0.3,
  whistleCut: 0.5,
  fieryBurn: 0.3,
  embersBurn: 0.3,
  emberBurningDmg: 0.2,
  iceChill: 0.25,
  chillCut: 0.3,
  glacialFirstHit: 0.5,
  blackflakeDmg: 0.3,
  sisterAllyDmg: 0.15,
  twinShare: 0.2,
  bondShare: 0.4,
  hermandadDuoRate: 1.3,
  ashBurnMult: 2,
  frostFreeze: 0.2,
  frostFreezeBoss: 0.1,
  titanEvery: 3,
  hydraHitPct: 0.6,
  leviathanHeal: 0.25,
  dragonBossDmg: 0.25,
  emperorCdCut: 1,
  emperorCdMin: 2,
  /** Phase 47: the same amulet for who pays with Maná. */
  emperorManaCut: 10,
  emperorManaMin: 20,
  reaperDmg: 0.6,
  reaperCostPct: 0.06,
  damnedCut: 0.35,
  pactBelow: 0.4,
  pactMult: 2,
  // Phase 6: exclusivo
  wargAllyHitDmg: 0.3,
  wargSoloDmg: 0.15,
  wargMana: 10,
  ashStingCut: 0.22,
  ashStingCombo: 0.3,
  yetiBelow: 0.5,
  yetiHeal: 0.3,
  cauldronHeal: 0.03,
  lensDmg: 0.22,
  lensBackDmg: 0.15,
  gargoyleCut: 0.45,
  pincerFirstDmg: 0.38,
  pincerEvenDmg: 0.15,
  quartzStore: 0.15,
  // Phase 52: boss sets
  trophyHp: 0.08,
  trophyDmg: 0.08,
  grukGold: 2,
  grukMana: 5,
  dragonBurnTurns: 1,
  shieldTurns: 3,
  // Phase 36: Solceniza
  fireproofHeat: 0.5,
  gauntletShieldDmg: 0.25,
  eternalEmberTurns: 1,
};

export interface ShopItemDef {
  id: 'potion' | 'bomb' | 'sanctum_key' | 'agua_fresca';
  name: string;
  category: 'consumable' | 'gear' | 'charm';
  price: number;
  maxOwned: number;
  description: string;
  /** Phase 35: sold only in this world (hub id). */
  world?: string;
}

export const SHOP_ITEMS: ShopItemDef[] = [
  {
    id: 'potion',
    name: 'Poción de vida',
    category: 'consumable',
    price: 12,
    maxOwned: 5,
    description: 'Cura un 30% de tu Vida máxima (en combate o fuera de él).',
  },
  {
    id: 'bomb',
    name: 'Bomba arcana',
    category: 'consumable',
    price: 20,
    maxOwned: 3,
    description: 'Poder 11 más el 10% de tu Vida máx., directo a un enemigo.',
  },
  {
    id: 'agua_fresca',
    name: 'Agua fresca',
    category: 'consumable',
    price: 15,
    maxOwned: 5,
    description: 'Baja 40 de Calor en Solceniza.',
    world: 'solceniza',
  },
  {
    id: 'sanctum_key',
    name: 'Llave del Eclipse',
    category: 'charm',
    price: 10000,
    maxOwned: 1,
    description: 'Una llave negra con un eclipse grabado. No dice para qué sirve.',
  },
];

export const RACE_LIST: Race[] = ['Human', 'Elf', 'Dwarf'];

export const RACES: Record<
  Race,
  { name: string; perk: string; colorHex: string; role: string; passive: string; skill: string }
> = {
  Human: {
    name: 'Humano',
    perk: '24 Vida, 15 Defensa, 4 Ataque. +10% EXP y 1 punto de habilidad extra al empezar.',
    colorHex: '#e7c27a',
    role: 'Líder',
    passive: 'Inspiración: la barra Dúo se llena un 25% más rápido y tu Rescate levanta con 50% de vida.',
    skill: 'Grito de Guerra: aliados +20% daño hasta el final de la ronda siguiente y +15 a la barra Dúo.',
  },
  Elf: {
    name: 'Elfo',
    perk: '22 Vida, 13 Defensa, 6 Ataque. +3 Suerte. Triple esquiva: 1/2/3 perfectas = -5/-20/-45% de daño; los fallos no reducen nada.',
    colorHex: '#6ee7b7',
    role: 'Precisión',
    passive: 'Ojo Certero: +10% de crítico y el punto débil da +35% en vez de +25%.',
    skill: 'Disparo Certero: x1.2 de daño que siempre da en el punto débil. Nunca falla.',
  },
  Dwarf: {
    name: 'Enano',
    perk: '28 Vida, 17 Defensa, 4 Ataque. El más resistente.',
    colorHex: '#f0a08a',
    role: 'Protector',
    passive: 'Muralla: Defender quita 35% y recibes el 25% del daño a un aliado con menos de 50% de vida.',
    skill: 'Provocar: todos los enemigos te atacan solo a ti y recibes -30% hasta tu próximo turno.',
  },
};

export const SUBCLASSES: Record<
  SubclassId,
  { name: string; race: Race; archetype: PlayerClass; perk: string }
> = {
  knight: { name: 'Caballero', race: 'Human', archetype: 'Fighter', perk: '+25% de daño a un enemigo que apunta a un aliado.' },
  rogue: { name: 'Pícaro', race: 'Human', archetype: 'Rogue', perk: 'Fallar Suerte no te quita vida y la racha solo baja 1.' },
  mage: { name: 'Mago', race: 'Human', archetype: 'Wizard', perk: 'Tus quemaduras duran 3 turnos y tu especial quema a todos los enemigos.' },
  explorer: { name: 'Explorador', race: 'Elf', archetype: 'Rogue', perk: 'Tu primer Atacar de cada combate es un crítico seguro.' },
  summoner: { name: 'Invocador', race: 'Elf', archetype: 'Wizard', perk: 'Un espíritu te ayuda: cada 3 turnos tuyos golpea a un enemigo al azar con el 60% de tu daño.' },
  dancer: { name: 'Bailarín', race: 'Elf', archetype: 'Rogue', perk: 'Tras una esquiva perfecta tu próximo golpe hace +40% y la barra Dúo sube +10.' },
  guardian: { name: 'Guardián', race: 'Dwarf', archetype: 'Fighter', perk: '+10% de vida máxima. Con Provocar activo, tus aliados reciben -15% de daño.' },
  forgemaster: { name: 'Forjador', race: 'Dwarf', archetype: 'Fighter', perk: 'Mejorar en el Taller cuesta -25%, +15 puntos de éxito y sus mejoras valen x1.5.' },
  berserker: { name: 'Berserker', race: 'Dwarf', archetype: 'Fighter', perk: '+1% de daño por cada 2% de vida que te falta (máx. +40%). Bajo 30% de vida, te curas el 10% del daño que haces.' },
};

/** Phase 9: race skills (Habilidades menu). */
export const RACE_SKILL: Record<Race, { name: string; cooldown: number; facts: SkillFacts }> = {
  Human: { name: 'Grito de Guerra', cooldown: 5, facts: { target: 'party', kinds: ['status'] } },
  Elf: { name: 'Disparo Certero', cooldown: 5, facts: { target: 'enemy', kinds: ['damage'] } },
  Dwarf: { name: 'Provocar', cooldown: 4, facts: { target: 'self', kinds: ['shield'] } },
};
/** Phase 9: race and subclass numbers (all percentages). */
export const RACE_TUNING = {
  /** Humano: Inspiración, Duo bar fill rate while a living Human is in the fight. */
  humanDuoRate: 1.25,
  humanRescueHpPct: 0.5,
  /** Grito de Guerra. */
  shoutDmg: 0.2,
  shoutDuo: 15,
  shoutSoloHeal: 0.1,
  /** Elfo: Ojo Certero. */
  elfCritPct: 10,
  elfWeaknessBonus: 0.35,
  /** Disparo Certero: damage multiplier (the weakness bonus goes on top). */
  elfShotMult: 1.2,
  /** Enano: Muralla. */
  dwarfDefendMult: 0.65,
  dwarfCoverShare: 0.25,
  dwarfCoverBelow: 0.5,
  /** Provocar. */
  tauntCut: 0.3,
  tauntSoloReflect: 0.3,
  /** Subclasses. */
  knightDmg: 0.25,
  mageBurnTurns: 3,
  summonerEvery: 3,
  summonerPct: 0.6,
  dancerDmg: 0.4,
  dancerDuo: 10,
  guardianHpPct: 0.1,
  guardianAllyCut: 0.15,
  forgeCostCut: 0.25,
  forgeSuccessBonus: 15,
  forgeBonusMult: 1.5,
  berserkPerMissing: 0.5,
  berserkMax: 0.4,
  berserkHealBelow: 0.3,
  berserkHeal: 0.1,
};
/** Phase 9: Forge cost, success chance and bonus multiplier (Forjador). */
export function forgeCostFor(rarity: ItemRarity, nextLevel: number, subclass?: SubclassId | null): number {
  const base = forgeCost(rarity, nextLevel);
  return subclass === 'forgemaster' ? Math.round(base * (1 - RACE_TUNING.forgeCostCut)) : base;
}
export function forgeSuccessFor(level: number, subclass?: SubclassId | null, bruno = 0, dust = 0): number {
  const base = FORGE_SUCCESS_PCT[level] ?? 0;
  const bonus =
    (subclass === 'forgemaster' ? RACE_TUNING.forgeSuccessBonus : 0) +
    Math.min(CRAFT.brunoMax, bruno * CRAFT.brunoBonus) +
    Math.min(CRAFT.dustMax, dust) * CRAFT.dustBonus;
  return Math.min(100, base + bonus);
}
/** Defensa of an armor or Suerte of an amulet at an upgrade level. */
export function forgeStat(kind: string, level: number, subclass?: SubclassId | null): number {
  const per = kind === 'armor' ? FORGE_ARMOR_DEF_PER_LEVEL : kind === 'amulet' ? FORGE_AMULET_LUCK_PER_LEVEL : 0;
  return Math.round(level * per * forgeBonusMult(subclass));
}
export function forgeBonusMult(subclass?: SubclassId | null): number {
  return subclass === 'forgemaster' ? RACE_TUNING.forgeBonusMult : 1;
}

export const SKILL_TREE: SkillNodeDef[] = [
  {
    id: 'martial_1',
    branch: 'Marcial',
    tier: 1,
    name: 'Fuerza Constante',
    kind: 'passive',
    cost: 1,
    description: 'Pasiva: +2 Ataque permanente.',
  },
  {
    id: 'martial_2',
    branch: 'Marcial',
    tier: 2,
    name: 'Golpe Seguro',
    kind: 'active',
    cost: 2,
    requires: 'martial_1',
    combatAction: 'skill_safe',
    facts: { target: 'enemy', kinds: ['damage'] },
    description: 'Activa (recarga 4 turnos; desde el nivel 5, 30 de Maná): Nunca falla. Inflige x1.5 de tu daño.',
  },
  {
    id: 'guard_1',
    branch: 'Baluarte',
    tier: 1,
    name: 'Piel de Hierro',
    kind: 'passive',
    cost: 1,
    description: 'Pasiva: +2 Defensa y +4 Vida máx permanentes.',
  },
  {
    id: 'guard_2',
    branch: 'Baluarte',
    tier: 2,
    name: 'Escudo de Grupo',
    kind: 'active',
    cost: 2,
    requires: 'guard_1',
    combatAction: 'skill_shield',
    facts: { target: 'party', kinds: ['heal', 'shield'] },
    description: 'Activa (recarga 5 turnos; desde el nivel 5, 30 de Maná): Cura al grupo según tu Vida y reduce un 20% el daño que recibe hasta su próximo turno. Da un Escudo del 5% de la vida.',
  },
  {
    id: 'focus_1',
    branch: 'Arcano',
    tier: 1,
    name: 'Mente Clara',
    kind: 'passive',
    cost: 1,
    description: 'Pasiva: +1 Ataque y +3 Suerte permanentes.',
  },
  {
    id: 'focus_2',
    branch: 'Arcano',
    tier: 2,
    name: 'Descarga Certera',
    kind: 'active',
    cost: 2,
    requires: 'focus_1',
    combatAction: 'skill_pierce',
    facts: { target: 'enemy', kinds: ['damage', 'status'] },
    description: 'Activa (recarga 4 turnos; desde el nivel 5, 30 de Maná): Nunca falla. Inflige x1.4 de tu daño e ignora la Defensa. 25% de Aturdir (jefes 10%).',
  },
  {
    id: 'martial_3',
    branch: 'Marcial',
    tier: 3,
    name: 'Maestría del Filo',
    kind: 'passive',
    cost: 3,
    requires: 'martial_2',
    description: 'Pasiva: +3 Ataque permanente.',
  },
  {
    id: 'guard_3',
    branch: 'Baluarte',
    tier: 3,
    name: 'Muralla Viviente',
    kind: 'passive',
    cost: 3,
    requires: 'guard_2',
    description: 'Pasiva: +3 Defensa y +6 Vida máxima.',
  },
  {
    id: 'focus_3',
    branch: 'Arcano',
    tier: 3,
    name: 'Ojo del Oráculo',
    kind: 'passive',
    cost: 3,
    requires: 'focus_2',
    description: 'Pasiva: +4 Suerte permanente.',
  },
];

export interface ClassTemplate {
  id: PlayerClass;
  name: string;
  initial: string;
  initiativeMod: number;
  specialName: string;
  specialDesc: string;
  special: SkillFacts;
  colorHex: string;
  colorNum: number;
  shortDesc: string;
}

export const PLAYER_CLASSES: Record<PlayerClass, ClassTemplate> = {
  Fighter: {
    id: 'Fighter',
    name: 'Guerrero',
    initial: 'G',
    initiativeMod: 1,
    specialName: 'Tajo Sísmico',
    specialDesc: 'x1.0 a todos (x1.6 si queda uno) + Lento',
    special: { target: 'enemies', kinds: ['damage', 'status'] },
    colorHex: '#e05a47',
    colorNum: 0xe05a47,
    shortDesc: 'Golpea a todo el grupo enemigo',
  },
  Wizard: {
    id: 'Wizard',
    name: 'Mago',
    initial: 'M',
    initiativeMod: 2,
    specialName: 'Bola de Fuego',
    specialDesc: 'x1.6 de daño + Quemadura',
    special: { target: 'enemy', kinds: ['damage', 'status'] },
    colorHex: '#4a90e2',
    colorNum: 0x4a90e2,
    shortDesc: 'Poder arcano y quemaduras',
  },
  Rogue: {
    id: 'Rogue',
    name: 'Pícaro',
    initial: 'P',
    initiativeMod: 3,
    specialName: 'Golpe Furtivo',
    specialDesc: 'x1.8 de daño a un objetivo + Débil',
    special: { target: 'enemy', kinds: ['damage', 'status'] },
    colorHex: '#48b878',
    colorNum: 0x48b878,
    shortDesc: 'Atacante ágil (+1 daño base)',
  },
};

export const PLAYER_CLASS_LIST: PlayerClass[] = ['Fighter', 'Wizard', 'Rogue'];


// ---------------------------------------------------------------------------
// CORE RULES (phase 1)
// ---------------------------------------------------------------------------

/** Save format version for rooms on disk and save codes. */
export const SAVE_VERSION = 2;
export const SAVE_CODE_PREFIX = 'TBD2-';

/** Attack roll: 2d6, never shown. Total <= MISS_MAX misses, total >= CRIT_MIN is a player crit. */
export const ATTACK_MISS_MAX = 3;
export const ATTACK_CRIT_MIN = 11;
export const CRIT_MULTIPLIER = 1.75;

/** Defense: damage reduction = min(DR_CAP, DEF / (DEF + DR_K)). */
export const DR_CAP = 0.5;
export const DR_K = 60;
export const DEFEND_DAMAGE_MULT = 0.8;

export function damageReduction(def: number): number {
  const d = Math.max(0, def);
  return Math.min(DR_CAP, d / (d + DR_K));
}

/** Phase 40: chance in percent that the 2d6 of an attack misses, and that it crits. */
const rollPct = (hits: (total: number) => boolean): number => {
  let n = 0;
  for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) if (hits(a + b)) n += 1;
  return (n / 36) * 100;
};
export const ATTACK_MISS_PCT = rollPct((n) => n <= ATTACK_MISS_MAX);
export const ATTACK_CRIT_PCT = rollPct((n) => n >= ATTACK_CRIT_MIN);

/** Player damage. Poder without a weapon. */
export const DEFAULT_WEAPON_POWER = 5;
export const CLASS_DAMAGE_MOD: Record<PlayerClass, number> = { Fighter: 3, Wizard: 3, Rogue: 4 };
export const DMG_MAXHP_PCT = 0.05;
export const DMG_PER_ATK = 0.02;
/** Poder that every level adds. */
export const POWER_PER_LEVEL = 0.7;
/** Every hit goes up or down by this much. */
export const DAMAGE_SPREAD = 0.1;

/** Level 1 stats by race, and per-level growth. */
export const RACE_BASE_STATS: Record<Race, { hp: number; def: number; atk: number }> = {
  Human: { hp: 24, def: 15, atk: 4 },
  Elf: { hp: 22, def: 13, atk: 6 },
  Dwarf: { hp: 28, def: 17, atk: 4 },
};
export const HP_PER_LEVEL = 4;
export const ATK_PER_LEVEL = 1;
/** +1 DEF every N levels. */
export const DEF_LEVEL_STEP = 2;
export const ELF_LUCK_BONUS = 3;
/** Test code (server/src/roomManager.ts): stats and damage x2, EXP x3, only for who redeems it. */
export const TEST_BOOST = { stats: 2, xp: 3 };

export const HUMAN_XP_MULT = 1.1;

/** Skill cooldowns, counted in the player's own turns. Only below level 5: from there skills cost Maná (mana.ts). */
export type SkillCooldownKey = 'special' | 'skill_safe' | 'skill_pierce' | 'skill_shield' | 'skill_race';
export const SKILL_COOLDOWNS: Record<SkillCooldownKey, number> = {
  special: 3,
  skill_safe: 4,
  skill_pierce: 4,
  skill_shield: 5,
  skill_race: 4,
};
export const SKILL_QTE_BONUS_PER_POINT = 0.05;
export const SPECIAL_MULT = {
  fighterAll: 1.0,
  fighterSingle: 1.6,
  rogue: 1.8,
  wizard: 1.6,
};
export const SKILL_SAFE_MULT = 1.5;
export const SKILL_PIERCE_MULT = 1.4;

/** Suerte (streak). */
export const LUCK_CHANCE = 0.5;
export const LUCK_STREAK_MULTS = [2, 3, 4, 5];
export const LUCK_PER_POINT = 0.02;
export const LUCK_FAIL_HP_PCT = 0.05;

export function luckStreakMultiplier(streak: number): number {
  const idx = Math.max(0, Math.min(LUCK_STREAK_MULTS.length - 1, streak));
  return LUCK_STREAK_MULTS[idx];
}

/** Dodge reductions (percent). */
export const DODGE_PERFECT_PCT = 30;
export const DODGE_MEDIUM_PCT = 15;
/** Phase 15: Elfo triple dodge, reduction by number of perfect bars (index = perfects, 0-3). */
export const ELF_DODGE_PCT = [0, 5, 20, 45];
/** Phase 15: perfect zone half-width per Elfo bar (cursor %, centre 50). */
export const ELF_DODGE_BANDS = [11, 8, 5];
/** Phase 15: the enemy telegraph window is this many times longer for an Elfo target. */
export const ELF_DODGE_WINDOW_MULT = 3;

/** Burn/poison length and damage per turn as a share of the victim's max HP. */
export const STATUS_TURNS = 2;
export const STATUS_DOT_PCT: Record<'burn' | 'poison', { normal: number; boss: number }> = {
  burn: { normal: 0.04, boss: 0.015 },
  poison: { normal: 0.03, boss: 0.01 },
};
/** Phase 21: status numbers. Shares of max HP where it says HP. */
export const STATUS_TUNING = {
  furyDealt: 0.3,
  furyTaken: 0.15,
  weakDealt: 0.25,
  frozenTaken: 0.2,
  /** Phase 49: Expuesto, from hits, statuses and combos. */
  exposedTaken: 0.25,
  regenHp: { normal: 0.05, boss: 0.015 },
  /** Enemy "Se escuda". */
  enemyShieldHp: 0.1,
  enemyShieldTurns: 2,
  /** Escudo de Grupo, on top of its -20%. */
  groupShieldHp: 0.05,
  groupShieldTurns: 1,
  /** Heavy hits of ice, siren and witch enemies. */
  weakTurns: 1,
  slowTurns: 1,
  /** Gruk's horn on his goblins. */
  hornFuryTurns: 2,
  /** Trasgo Minero explosion. */
  bombStunTurns: 1,
  /** Descarga Certera. */
  pierceStunChance: 0.25,
  pierceStunChanceBoss: 0.1,
  /** Phase 46 Sentencia: rounds after the one it was used in, and what the big ones lose of their max HP (the others die). */
  sentenceRounds: 4,
  sentenceHardHp: 0.5,
  /** Rescate: the ally comes back with Regeneración. */
  rescueRegenTurns: 2,
};
const sPct = (n: number): string => `${Math.round(n * 1000) / 10}%`;
/** Phase 21: the one table of statuses (order = Grimorio order). */
export const STATUS_DEFS: Record<StatusKind, StatusDef> = {
  burn: { id: 'burn', name: 'Quemadura', emoji: '🔥', color: '#ff8a3d', text: `Pierde un ${sPct(STATUS_DOT_PCT.burn.normal)} de vida al empezar su turno.`, maxTurns: 5, counts: 'start', strength: 7 },
  poison: { id: 'poison', name: 'Veneno', emoji: '☠️', color: '#5fd35f', text: `Pierde un ${sPct(STATUS_DOT_PCT.poison.normal)} de vida al empezar su turno.`, stacks: true, maxTurns: 3, counts: 'start', strength: 6 },
  stun: { id: 'stun', name: 'Aturdido', emoji: '💫', color: '#ffe14d', text: 'Pierde su próximo turno.', maxTurns: 1, counts: 'start', strength: 11 },
  frozen: { id: 'frozen', name: 'Congelado', emoji: '❄️', color: '#8fe3ff', text: `Pierde su próximo turno. El próximo golpe le hace +${sPct(STATUS_TUNING.frozenTaken)}.`, maxTurns: 1, counts: 'start', strength: 10 },
  fury: { id: 'fury', name: 'Furia', emoji: '😡', color: '#ff4d4d', text: `Hace +${sPct(STATUS_TUNING.furyDealt)} de daño y recibe +${sPct(STATUS_TUNING.furyTaken)}.`, maxTurns: 4, counts: 'end', strength: 9 },
  weak: { id: 'weak', name: 'Débil', emoji: '💔', color: '#c39bff', text: `Hace -${sPct(STATUS_TUNING.weakDealt)} de daño.`, maxTurns: 3, counts: 'end', strength: 5 },
  slow: { id: 'slow', name: 'Lento', emoji: '🐌', color: '#d0a16b', text: 'Actúa el último de la ronda.', maxTurns: 3, counts: 'end', strength: 4 },
  shield: { id: 'shield', name: 'Escudo', emoji: '🛡️', color: '#5aa9ff', text: 'Absorbe daño hasta gastar sus puntos.', maxTurns: 3, counts: 'start', strength: 8 },
  regen: { id: 'regen', name: 'Regeneración', emoji: '💚', color: '#4be08a', text: `Recupera un ${sPct(STATUS_TUNING.regenHp.normal)} de vida al empezar su turno.`, maxTurns: 3, counts: 'start', strength: 3 },
  chilled: { id: 'chilled', name: 'Helado', emoji: '🧊', color: '#b9ecff', text: 'Su próximo golpe hace -30%.', maxTurns: 3, counts: 'start', strength: 2 },
  cursed: { id: 'cursed', name: 'Maldito', emoji: '💜', color: '#b05cff', text: 'Recibe la mitad de curación.', maxTurns: 3, counts: 'start', strength: 1 },
  sentenced: { id: 'sentenced', name: 'Sentenciado', emoji: '💀', color: '#e0486b', text: `Cuando la cuenta llega a 0 cae. Los jefes, capitanes, cazas y mini-jefes pierden el ${sPct(STATUS_TUNING.sentenceHardHp)} de su vida.`, maxTurns: STATUS_TUNING.sentenceRounds, counts: 'round', strength: 12 },
  exposed: { id: 'exposed', name: 'Expuesto', emoji: '🎯', color: '#ff8fb3', text: `Recibe +${sPct(STATUS_TUNING.exposedTaken)} de todo el daño.`, maxTurns: 3, counts: 'end', strength: 9.5 },
};
/** Phase 52: statuses nobody wants. */
export const BAD_STATUSES: StatusKind[] = ['burn', 'poison', 'stun', 'frozen', 'weak', 'slow', 'chilled', 'cursed', 'sentenced', 'exposed'];
/** Statuses that make the owner lose the next turn. */
export function losesTurn(statuses: CombatStatus[] | undefined): StatusKind | null {
  const list = statuses ?? [];
  if (list.some((s) => s.kind === 'frozen')) return 'frozen';
  return list.some((s) => s.kind === 'stun') ? 'stun' : null;
}

/** Enemies. x = average party level - 1. */
export function enemyDefense(level: number): number {
  return Math.round(10 + 0.6 * level);
}
/** Phase 46: normal fights of 4-5 rounds (npm run sim). */
export const NORMAL_FIGHT_LENGTH = 1.5;
export function normalEnemyHp(x: number): number {
  return (42 + 6.8 * x + 0.023 * x * x) * NORMAL_FIGHT_LENGTH;
}
export function normalEnemyDmg(x: number): number {
  return 6.2 + 1.33 * x + 0.011 * x * x;
}
export function bossHp(x: number, players: number): number {
  return (79 + 12.78 * x + 0.044 * x * x) * (1 + 0.75 * (Math.max(1, players) - 1));
}
export function bossDmg(x: number): number {
  return 4.8 + 1.04 * x + 0.008 * x * x;
}
/** Party factors by players in the fight (index = players - 1). Phase 8: 3 and 4 players. */
export const ENEMY_COUNT_BY_PARTY = [1, 2, 3, 3];
export const NORMAL_HP_PARTY_FACTOR = [1, 1, 1.3, 1.7];
export const NORMAL_DMG_PARTY_FACTOR = [0.9, 1, 1.08, 1.45];
/**
 * On top, by map (or its world) and players: a group wins about 90% of the normal fights, 85% in Solceniza (npm run sim).
 * The Mina has more bombs and webs, so its enemies hit less in big groups.
 */
export const NORMAL_DMG_TUNING: Record<string, number[]> = {
  valderroble: [1, 1.1, 0.95, 0.95],
  'valderroble-bosque': [1, 1.14, 1.03, 1.06],
  'valderroble-mina': [1, 0.88, 0.73, 0.69],
  'valderroble-campamento': [1.04, 1.02, 0.8, 0.81],
  solceniza: [1.12, 1, 0.83, 0.81],
};
/** The same for an elite, over a normal enemy: a group wins about 75%. Captains and hunts are not in here. */
export const ELITE_TUNING: Record<string, { hp: number[]; dmg: number[] }> = {
  valderroble: { hp: [1.1, 1.2, 1.2, 1.2], dmg: [1.04, 1.01, 1.11, 1.11] },
  'valderroble-bosque': { hp: [1.1, 1.2, 1.2, 1.2], dmg: [1.07, 1.1, 1.08, 1.05] },
  'valderroble-mina': { hp: [1.1, 1.2, 1.2, 1.2], dmg: [1.04, 0.98, 1.15, 1.1] },
  solceniza: { hp: [1.03, 1.1, 1.2, 1.2], dmg: [0.98, 0.96, 0.91, 0.9] },
};
/** Boss HP on top of bossHp(x, players). */
export const BOSS_HP_PARTY_FACTOR = [1, 1, 1.3, 1.2];
export const BOSS_DMG_PARTY_FACTOR = [0.9, 1, 0.97, 1.02];
export function partyFactor(table: number[], players: number): number {
  return table[Math.max(0, Math.min(table.length - 1, players - 1))];
}
export const ENEMY_HIT_MIN = 0.7;
export const ENEMY_HIT_MAX = 1.3;
export const HEAVY_EVERY = 3;
/** Phase 6: heavy attack every N attacks by world tier (index = tier - 1). */
export const HEAVY_EVERY_BY_TIER = [4, 3, 3, 3, 3];
/** Phase 6: from this tier enemies alternate 2 heavy-attack effects. */
export const DUAL_EFFECT_TIER = 3;

/** Phase 6: worlds. Multipliers on top of the enemy formulas, by tier (index = tier - 1). */
export const WORLD_TIER_MULTS: Array<{ hp: number; dmg: number; bossHp: number; bossDmg: number }> = [
  { hp: 1, dmg: 1, bossHp: 1, bossDmg: 1 },
  { hp: 1.35, dmg: 1.3, bossHp: 1.1, bossDmg: 1.1 },
  { hp: 1.4, dmg: 1.2, bossHp: 1.2, bossDmg: 1.05 },
  { hp: 1.6, dmg: 1.15, bossHp: 1.3, bossDmg: 1.05 },
  { hp: 1.6, dmg: 1.15, bossHp: 1.45, bossDmg: 0.95 },
];
export function worldTierMults(tier: number) {
  return WORLD_TIER_MULTS[Math.max(0, Math.min(WORLD_TIER_MULTS.length - 1, Math.round(tier) - 1))];
}
/** "Nivel 15-26" (difficulty symbol removed for now; tier kept for a future one). */
export function worldLevelLabel(minLv: number, maxLv: number, _tier?: number): string {
  return `Nivel ${minLv === maxLv ? minLv : `${minLv}-${maxLv}`}`;
}
/** Phase 6: Pase de Riesgo. */
export const RISK_PASS_GOLD_PER_LEVEL = 20;
export const RISK_PASS_MIN_LEVEL = 3;
export const RISK_PASS_MAX_GAP = 5;
export const RISK_PASS_BLOCKED_REGIONS = ['camara-final', 'sala-secreta'];
/** Phase 21B: all EXP and gold x this per party level above the world's maxLv (floor 5%). */
export const OVERLEVEL_REWARD_CUT = 0.6;
export const OVERLEVEL_REWARD_MIN = 0.05;
export function overlevelMult(partyLevel: number, maxLv: number): number {
  const above = Math.floor(partyLevel) - maxLv;
  return above <= 0 ? 1 : Math.max(OVERLEVEL_REWARD_MIN, OVERLEVEL_REWARD_CUT ** above);
}
export const HEAVY_MULT = 1.6;
export const BOSS_PHASE2_AT = 0.5;
export const BOSS_PHASE2_DMG_MULT = 1.2;
export const BOSS_AREA_MULT = 0.7;
export type EnemyRole = 'normal' | 'tank' | 'glass';
export const ENEMY_ROLES: Record<EnemyRole, { hp: number; dmg: number }> = {
  normal: { hp: 1, dmg: 1 },
  tank: { hp: 1.15, dmg: 0.9 },
  glass: { hp: 0.88, dmg: 1.1 },
};
export const CELESTIAL_HP_MULT = [1.1, 1.2, 1.3];

/** Phase 3: playing together (Duo bar, Relevo, Rescate). */
export const DUO_BAR_MAX = 100;
export const DUO_GAIN_HIT = 12;
export const DUO_GAIN_PERFECT_DODGE = 8;
export const DUO_PROMPT_MS = 6000;
export const DUO_MULT = 2.5;
/** Guerrero + Pícaro: the hit crits, total multiplier. */
export const DUO_MULT_FIGHTER_ROGUE = 3;
/** Guerrero + Mago: multiplier to every enemy, plus burn. */
export const DUO_MULT_FIGHTER_WIZARD_ALL = 1.5;
/** Pícaro + Mago: extra damage for each burn/poison removed from the target. */
export const DUO_STATUS_CONSUME_BONUS = 0.4;
/** Same class pair. */
export const DUO_MULT_SAME_CLASS = 2.8;
export const RELAY_DMG_BONUS = 0.3;
export const RELAY_COOLDOWN = 3;
export const RESCUE_HP_PCT = 0.3;

/** Healing. */
export const BOSS_WIN_HEAL_FLOOR = 0.5;
export const DEFEAT_HP_PCT = 0.5;
export const POTION_HEAL_PCT = 0.3;
export const FREE_POTIONS_PER_FIGHT = 2;
export const SPRING_HEAL_PCT = 0.2;
export const SPRING_COOLDOWN_MS = 60_000;

export function potionHeal(maxHp: number): number {
  return Math.max(1, Math.round(maxHp * POTION_HEAL_PCT));
}

/** Fixed EXP by source (Phase 21B amounts). e = enemy level, w = world level: party level clamped to the map's range. */
export const XP_REWARD = {
  normal: (e: number) => 15 + 4 * e,
  eliteMult: 1.5,
  captain: (e: number) => 50 + 10 * e,
  boss: (e: number) => 120 + 16 * e,
  event: (w: number) => 20 + 3 * w,
  /** Main story step (Phase 31). */
  mainQuest: (w: number) => 200 + 10 * w,
  /** Villager requests (Phase 32) and the repeating "Misión" of the HUD. */
  request: (w: number) => 30 + 5 * w,
  /** Hunts and collectible sets (Phase 32). */
  hunt: (w: number) => 100 + 10 * w,
  collectibleSet: (w: number) => 150 + 10 * w,
  secret: (w: number) => 15 + 2 * w,
  chestPerLevel: 2,
  chest: { comun: 10, raro: 20, epico: 40, legendario: 70, maldita: 40, exclusivo: 40 } as Record<ItemRarity, number>,
};
export type FightKind = 'normal' | 'elite' | 'captain' | 'boss';
export function fightXp(kind: FightKind, enemyLevel: number): number {
  if (kind === 'boss') return XP_REWARD.boss(enemyLevel);
  if (kind === 'captain') return XP_REWARD.captain(enemyLevel);
  return Math.round(XP_REWARD.normal(enemyLevel) * (kind === 'elite' ? XP_REWARD.eliteMult : 1));
}
export function chestXp(rarity: ItemRarity, worldLevel: number): number {
  return XP_REWARD.chest[rarity] + XP_REWARD.chestPerLevel * worldLevel;
}

/** Phase 20: every MILESTONE_STEP levels: a chest of the next rarity and a new title. */
export const MILESTONE_STEP = 5;
export const MILESTONE_CHESTS: ItemRarity[] = ['comun', 'raro', 'raro', 'epico', 'epico', 'legendario'];
export const PLAYER_TITLES = ['Novato', 'Aventurero', 'Veterano', 'Campeón', 'Héroe', 'Leyenda', 'Mito', 'Eterno'];
/** Chest rarity of a milestone level, or null when the level is not a milestone. */
export function milestoneChest(level: number): ItemRarity | null {
  if (level < MILESTONE_STEP || level % MILESTONE_STEP !== 0) return null;
  return MILESTONE_CHESTS[Math.min(MILESTONE_CHESTS.length, level / MILESTONE_STEP) - 1];
}
/** Title shown under the name (none below level 5; the last one from level 40). */
export function titleForLevel(level: number): string | null {
  const n = Math.min(PLAYER_TITLES.length, Math.floor(level / MILESTONE_STEP));
  return n > 0 ? PLAYER_TITLES[n - 1] : null;
}

/** Phase 8: Aprendiz (late friend). Levels behind the highest connected player. */
export const APRENDIZ_MIN_GAP = 4;
/** EXP multiplier by levels behind (first match wins). */
export const CATCHUP_XP_MULTS: Array<{ behind: number; mult: number }> = [
  { behind: 8, mult: 4 },
  { behind: 4, mult: 3 },
  { behind: 2, mult: 2 },
];
export function catchupXpMult(behind: number): number {
  for (const row of CATCHUP_XP_MULTS) if (behind >= row.behind) return row.mult;
  return 1;
}
/** Aprendiz damage dealt: x(1 + this * (group level - own level)). */
export const APRENDIZ_DMG_PER_LEVEL = 0.2;

/** Phase 8: Apoyo (3+ players, off-turn, once per round). */
export const SUPPORT_MIN_PLAYERS = 3;
export const SUPPORT_ANIMAR_PCT = 0.08;
export const SUPPORT_CUBRIR_PCT = 0.08;
/** Phase 8: Ataque Trío. */
export const TRIO_MIN_PLAYERS = 3;
export const TRIO_MULT = 3.5;
export const TRIO_SPLASH_MULT = 1;
/** Phase 8: Formación (one of 3 enemies gets a role). */
export const FORMATION_ROLES: Record<FormationRole, { name: string; icon: string; desc: string }> = {
  guardian: { name: 'Guardián', icon: '🛡️', desc: 'Mientras viva, los demás enemigos reciben -20% de daño.' },
  tirador: { name: 'Tirador', icon: '🏹', desc: 'Menos vida (-15%) pero pega más fuerte (+15%).' },
  sanador: { name: 'Sanador', icon: '✚', desc: 'Cada 2 rondas cura al enemigo más herido un 6% de su vida.' },
};
export const FORMATION_GUARD_PCT = 0.2;
export const FORMATION_TIRADOR_HP = 0.85;
export const FORMATION_TIRADOR_DMG = 1.15;
export const FORMATION_HEAL_EVERY = 2;
export const FORMATION_HEAL_PCT = 0.06;
/** Phase 8: enemy animations speed when 2+ enemies act in a row. */
export const ENEMY_CHAIN_SPEED = 1.5;

/** Phase 8: gifts. */
export const GIFT_GOLD_PRESETS = [10, 50, 100];
export const RACE_ICONS: Record<Race, string> = { Human: '🧑', Elf: '🧝', Dwarf: '🧔' };

/** Gold per player. */
export function normalFightGold(level: number): number {
  return 20 + 4 * level;
}
export const BOSS_GOLD_MULT = 5;

/** Tavern dice. */
export const TAVERN_WIN_MIN = 8;
export const TAVERN_WIN_MULT = 2;
export const TAVERN_JACKPOT_MULT = 4;

export const BOSS_KEY_BY_REGION: Record<string, { id: string; label: string }> = {
  valderroble: { id: 'key_valderroble', label: 'Llave de Valderroble' },
  solceniza: { id: 'key_solceniza', label: 'Llave de Solceniza' },
  ventisca: { id: 'key_ventisca', label: 'Llave de Ventisca' },
  'plano-astral': { id: 'key_astral', label: 'Llave Astral' },
};

/** Keys with their own picture (ids of the items sheet). */
export const KEY_NAMES: Record<string, string> = {
  ...Object.fromEntries(Object.values(BOSS_KEY_BY_REGION).map((k) => [k.id, k.label])),
  monster_key: 'Llave de monstruo',
  camp_key_piece: 'Fragmento de la Llave del Campamento',
  camp_key: 'Llave del Campamento',
  floor_key: 'Llave del piso',
};

/** Phase 4: enemies and bosses. */
export const ENEMY_SPECIAL_LABELS: Record<EnemySpecial, string> = {
  poison: 'Golpe pesado + Veneno',
  burn: 'Golpe pesado + Quemadura',
  weaken: 'Golpe pesado + Débil',
  slow: 'Golpe pesado + Lento',
  shield: `Gana Escudo (absorbe un ${sPct(STATUS_TUNING.enemyShieldHp)} de su vida)`,
  plain: 'Golpe pesado (x1.6)',
};

/** Phase 6: elite chance by world tier (index = tier - 1). Replaces the flat 15%. */
export const ELITE_CHANCE_BY_TIER = [0.08, 0.15, 0.22, 0.3, 0.3];
/** Phase 6: from this tier elites have 2 traits. */
export const ELITE_DOUBLE_TRAIT_TIER = 4;
export const ELITE_VAMP_PCT = 0.3;
export const ELITE_THORNS_PCT = 0.1;
export const ELITE_EXPLODE_MULT = 0.8;
export const ELITE_PROTECT_PCT = 0.2;
export const ELITE_CURSE_HEAL_MULT = 0.5;
export const ELITE_CURSE_TURNS = 2;
export const ELITE_TRAITS: Record<EliteTrait, { name: string; desc: string }> = {
  vampirico: { name: 'Vampírico', desc: 'Se cura un 30% del daño que hace.' },
  espinoso: { name: 'Espinoso', desc: 'Devuelve un 10% del daño que recibe.' },
  explosivo: { name: 'Explosivo', desc: 'Al morir explota contra todo el grupo.' },
  veloz: { name: 'Veloz', desc: 'Siempre actúa primero.' },
  protector: { name: 'Protector', desc: 'Mientras viva, sus aliados reciben -20% de daño.' },
  maldito: { name: 'Maldito', desc: 'Sus golpes reducen tu curación a la mitad durante 2 turnos.' },
};

export const BOSS_GOLD_STEAL_PCT = 0.05;
export const BOSS_CHARGE_EVERY = 4;
export const BOSS_CHARGE_MULT = 1.5;
export const BOSS_CHARGE_CANCEL_PCT = 0.12;
export const BOSS_FREEZE_EVERY = 3;
export const BOSS_REGROW_PCT = 0.05;
export const BOSS_ARMOR_CUT = 0.5;
export const BOSS_WAVE_EVERY = 3;
export const BOSS_WAVE_MULT = 1;
/** Leviatán wave ignores DEF; only Defender halves it. */
export const BOSS_WAVE_DEFEND_MULT = 0.5;
export const BOSS_MIRROR_PCT = 0.2;
export const BOSS_SKILL_BLOCK_TURNS = 2;
export const BOSS_MECHANICS: Record<BossMechanic, { name: string; desc: string }> = {
  gold_thief: { name: 'Ladrón', desc: 'Roba un 5% de tu oro por golpe. Si ganáis, lo devuelve doble.' },
  charge: {
    name: 'Aliento',
    desc: 'Cada 4 rondas carga un aliento (x1.5 a todos). Hacedle un 12% de su vida mientras carga para cancelarlo.',
  },
  freeze: {
    name: 'Congelación',
    desc: 'Marca a un jugador para congelarlo (pierde un turno) salvo que un aliado golpee antes al jefe. En solitario, Defender lo evita.',
  },
  swap: {
    name: 'Vacío',
    desc: 'Una vez intercambia el % de vida del más sano y el más herido. En solitario bloquea una habilidad 2 turnos.',
  },
  regrow: { name: 'Regeneración', desc: 'Recupera un 5% de vida por ronda salvo que esté quemado o envenenado.' },
  armor: {
    name: 'Coraza',
    desc: 'Recibe -50% de daño hasta que lo golpeen 2 tipos de acción distintos en la misma ronda.',
  },
  wave: { name: 'Marea', desc: 'Cada 3 rondas lanza una ola a todos que ignora la Defensa. Solo Defender la reduce a la mitad.' },
  mirror: { name: 'Espejo', desc: 'En las rondas pares refleja un 20% del daño de Suerte y habilidades.' },
  dragon: {
    name: 'Tres fases',
    desc: 'Hasta el 60% de vida lanza ráfagas de alas que dejan Lento. Del 60% al 30% arden 2 de los 3 sitios. Por debajo del 30% el Calor sube 20 cada ronda a quien está Delante y baja 15 a quien está Detrás, y cada 3 rondas lanza su Aliento del Fin.',
  },
  shifting: { name: 'Cambiante', desc: 'Cada 25% de vida perdida cambia a la mecánica de otro jefe.' },
};
/** Phase 36 Dragón de Ceniza: HP parts where phases 2 and 3 start, and Calor per round in the last one. */
export const DRAGON_PHASES_AT = [0.6, 0.3];
export const DRAGON_HEAT = 20;
/** Phase 50: Calor that whoever stands Detrás, next to the springs, loses instead. */
export const DRAGON_SPRING_COOL = 15;
/** Phase 50: the big move of a boss: from which phase and every how many rounds. Announced one round before. */
export const BOSS_BIG_MOVES: Record<BossBigMove, { phase: 2 | 3; every: number }> = {
  smash: { phase: 2, every: 3 },
  doom: { phase: 3, every: 3 },
};
export const BOSS_BIG_MOVE_BY_REGION: Record<string, BossBigMove> = { valderroble: 'smash', solceniza: 'doom' };
/** Garrotazo: to everybody Delante. */
export const SMASH_MULT = 2.2;
/** Aliento del Fin: part of the maximum life. Defender and Detrás halve it, each. */
export const DOOM_HP_PCT = 0.9;
export const DOOM_CUT = 0.5;
/** Phase 50: under the name in the boss bar and the intro card. */
export const BOSS_TITLES: Record<string, string> = {
  'Rey Trasgo Gruk': 'Señor del Robledal',
  'Dragón de Ceniza': 'El que quema el cielo',
};
/** Phase 50: big text when a phase starts. */
export function bossPhaseText(name: string, phase: number): string {
  if (name === 'Rey Trasgo Gruk') return '¡Gruk está furioso!';
  if (name === 'Dragón de Ceniza') return phase === 2 ? '¡El dragón alza el vuelo!' : '¡El aire arde!';
  return `¡${name} se enfurece!`;
}
/** Life parts where the phases of a boss start. */
export function bossPhasesAt(e: { mechanic?: BossMechanic }): number[] {
  return e.mechanic === 'dragon' ? DRAGON_PHASES_AT : [BOSS_PHASE2_AT];
}
/** Damage multiplier of a boss from its second phase on (the dragon: only in its last one, its fire already hurts). */
export function bossRage(e: { isBoss?: boolean; bossPhase?: number; mechanic?: BossMechanic }): number {
  return e.isBoss && (e.bossPhase ?? 1) >= (e.mechanic === 'dragon' ? 3 : 2) ? BOSS_PHASE2_DMG_MULT : 1;
}
/** Boss mechanic by region. */
export const BOSS_MECHANIC_BY_REGION: Record<string, BossMechanic> = {
  valderroble: 'gold_thief',
  solceniza: 'dragon',
  ventisca: 'freeze',
  'plano-astral': 'swap',
  'pantano-bruma': 'regrow',
  'ruinas-olvido': 'armor',
  'archipielago-coral': 'wave',
  'abismo-cristal': 'mirror',
  'camara-final': 'shifting',
};

// ---------------------------------------------------------------------------
// Phase 5: map rules (one per region, logic in server/src/regionTraits.ts)
// ---------------------------------------------------------------------------

export interface RegionTrait {
  name: string;
  /** The whole rule, for the Grimorio. */
  desc: string;
  emoji: string;
  /** Colour of its flash and of the text when it triggers. */
  color: string;
  /** Phase 45: the rule in one line (max 70 characters). */
  short: string;
  /** Phase 45: what "Ver más" says (max 3 lines). */
  details: string[];
}

const TRAPS: RegionTrait = {
  name: 'Trampas Trasgas',
  desc: 'Cada ronda los trasgos esconden una trampa 🪤 en una acción (Atacar, Habilidad, Suerte o Especial). Usarla funciona, pero cuesta un 10% de tu vida máxima.',
  emoji: '🪤',
  color: '#f0b44c',
  short: 'Cada ronda una acción tiene trampa: usarla cuesta un 10% de vida.',
  details: ['La acción con 🪤 cambia cada ronda y está marcada en su botón.', 'Usarla funciona igual, pero pierdes un 10% de tu vida máxima.', 'La trampa nunca te deja sin vida.'],
};

const BURNING_GROUND: RegionTrait = {
  name: 'Suelo Ardiente',
  desc: 'Cada ronda arde el sitio de un enemigo 🔥. Atacarlo de cerca te quema 2 turnos; a distancia, no. Ahí la Quemadura le hace +20%. Si queda uno solo, arde él.',
  emoji: '🔥',
  color: '#ff8a3d',
  short: 'Cada ronda arde un enemigo: atacarlo de cerca te quema.',
  details: ['El sitio que arderá se marca una ronda antes.', 'Atacar de cerca te quema 2 turnos. A distancia, no.', 'En el fuego la Quemadura hace +20%. Si queda un solo enemigo, arde él.'],
};

export const REGION_TRAITS: Record<string, RegionTrait> = {
  'valderroble-bosque': TRAPS,
  'valderroble-mina': TRAPS,
  'valderroble-campamento': TRAPS,
  // Phase 35: every floor of Solceniza
  ...Object.fromEntries(['solceniza', 'solceniza-2', 'solceniza-3', 'solceniza-4', 'solceniza-5'].map((id) => [id, BURNING_GROUND])),
  // Phase 36: the dragon decides where it burns
  'solceniza-dragon': {
    ...BURNING_GROUND,
    desc: 'Aquí manda el dragón. Del 60% al 30% de su vida arden 2 de los 3 sitios cada ronda 🔥. Él está en el centro: si arde, atacarlo de cerca te quema 2 turnos.',
    short: 'El dragón hace arder el suelo: si arde el centro, no te acerques.',
    details: ['Del 60% al 30% de su vida arden 2 de los 3 sitios cada ronda.', 'Él está en el centro: si arde, atacarlo de cerca te quema 2 turnos.', 'Si el centro no arde, es el momento de atacar.'],
  },
  ventisca: {
    name: 'Viento Helado',
    desc: 'Si repites la misma acción dos veces seguidas, la segunda hace -30% de daño.',
    emoji: '❄️',
    color: '#8fd8ff',
    short: 'Repetir la misma acción hace -30% de daño.',
    details: ['Cuenta la última acción de cada jugador.', 'Cambia de acción en cada turno para hacer todo el daño.'],
  },
  'plano-astral': {
    name: 'Inversión Astral',
    desc: 'Cada 3 rondas el orden de turnos se invierte.',
    emoji: '✨',
    color: '#c9a4ff',
    short: 'Cada 3 rondas el orden de turnos se invierte.',
    details: ['El último pasa a ser el primero.', 'Mira el orden de turnos arriba antes de gastar tus habilidades.'],
  },
  'pantano-bruma': {
    name: 'Bruma Tóxica',
    desc: 'El veneno se acumula hasta 3 veces, en jugadores y enemigos.',
    emoji: '☠️',
    color: '#a5e06a',
    short: 'El veneno se acumula hasta 3 veces, también en ti.',
    details: ['Cada veneno nuevo suma su daño al anterior, hasta 3.', 'Vale para jugadores y enemigos.'],
  },
  'ruinas-olvido': {
    name: 'Ecos de las Ruinas',
    desc: 'Cada enemigo normal revive una vez con 25% de vida, salvo si lo mata un ataque Dúo o una habilidad.',
    emoji: '💀',
    color: '#d6cfe0',
    short: 'Los enemigos normales reviven una vez con 25% de vida.',
    details: ['Si los mata un Dúo o una habilidad, no reviven.', 'Los jefes no reviven.'],
  },
  'archipielago-coral': {
    name: 'Mareas',
    desc: 'Rondas impares: +15% de daño para todos. Rondas pares: -15% de daño recibido para todos.',
    emoji: '🌊',
    color: '#5cc8f2',
    short: 'Rondas impares: +15% de daño para todos. Pares: -15%.',
    details: ['Vale para el grupo y para los enemigos.', 'Guarda tus mejores golpes para las rondas impares.'],
  },
  'abismo-cristal': {
    name: 'Cristales del Abismo',
    desc: 'Los cristales guardan el 15% de todo el daño; cada 3 rondas explotan y lo reparten entre todos (máx. 10% de la vida de cada uno).',
    emoji: '💎',
    color: '#8ff0e4',
    short: 'Los cristales guardan daño y explotan cada 3 rondas.',
    details: ['Guardan el 15% de todo el daño que se hace.', 'Cada 3 rondas lo reparten entre todos: máximo un 10% de tu vida.', 'La explosión nunca te deja sin vida.'],
  },
};

/** Phase 45: a cutscene never holds the group longer than this. */
export const CUTSCENE_MAX_MS = 60_000;

/** Phase 45: maps far harder than the ones around them. Their portal, banner and name on the minimap warn about it. */
export const DANGER_REGIONS: ReadonlySet<string> = new Set(['santuario-roble']);

/** "⚠ Zona peligrosa · Nivel 15-26", or null for any other map. */
export function dangerLabel(regionId: string): string | null {
  const lv = WORLD_LEVELS[regionId];
  return DANGER_REGIONS.has(regionId) && lv ? `⚠ Zona peligrosa · ${worldLevelLabel(lv.minLv, lv.maxLv)}` : null;
}

/** Phase 13 Trampas Trasgas: using the trapped action costs this much max HP (never kills). */
export const TRAP_HP_PCT = 0.1;
export const TRAP_KINDS: TrapKind[] = ['attack', 'skill', 'luck', 'special'];
export const TRAP_LABELS: Record<TrapKind, string> = {
  attack: 'Atacar',
  skill: 'Habilidad',
  luck: 'Suerte',
  special: 'Especial',
};
/** Which trap an action falls into (null = never trapped: Defender, potions, team moves). */
export function trapOfAction(action: string): TrapKind | null {
  if (action === 'attack') return 'attack';
  if (action === 'luck') return 'luck';
  if (action === 'special') return 'special';
  if (action === 'skill_safe' || action === 'skill_pierce' || action === 'skill_shield' || action === 'skill_race' || action.startsWith('tree:')) return 'skill';
  return null;
}
/** Phase 35 Suelo Ardiente: extra Quemadura damage for an enemy standing in the fire. */
export const REGION_FIRE_BURN_BONUS = 0.2;
export const FIRE_SPOTS: FireSpot[] = ['left', 'centre', 'right'];
export const FIRE_SPOT_LABELS: Record<FireSpot, string> = { left: 'izquierda', centre: 'centro', right: 'derecha' };
/** Where the enemy number `index` of a fight stands: one is in the centre, two on the sides. */
export function fireSpotOf(index: number, total: number): FireSpot {
  if (total <= 1) return 'centre';
  if (total === 2) return index === 0 ? 'left' : 'right';
  return FIRE_SPOTS[Math.min(2, Math.floor((index * 3) / total))];
}
/** Phase 36: under the ground, so nobody can hit it. When everyone left is down there, they can be hit. */
export function isHidden(enemies: CombatEnemy[], enemy: CombatEnemy): boolean {
  return enemy.tell?.kind === 'burrow' && enemies.some((e) => e.hp > 0 && e.tell?.kind !== 'burrow');
}
export const REGION_FROST_REPEAT_PENALTY = 0.3;
export const REGION_ASTRAL_EVERY = 3;
export const REGION_POISON_MAX_STACKS = 3;
export const REGION_RUINS_REVIVE_PCT = 0.25;
export const REGION_TIDE_PCT = 0.15;
export const REGION_CRYSTAL_STORE_PCT = 0.15;
export const REGION_CRYSTAL_EVERY = 3;
export const REGION_CRYSTAL_MAX_PCT = 0.1;

// Phase 7: clear combat
/** Hitting an enemy's weakness: +25% damage. */
export const WEAKNESS_DMG_BONUS = 0.25;
/** Enemies get +10% HP to compensate for weaknesses (PvE). */
export const WEAKNESS_HP_BONUS = 0.1;
export const WEAKNESS_KINDS: WeaknessKind[] = ['attack', 'skill', 'luck'];
export const WEAKNESS_LABELS: Record<WeaknessKind, string> = {
  attack: 'Atacar',
  skill: 'Habilidad',
  luck: 'Suerte',
};
/** Which weakness an action uses (null = none; Dúo always counts). */
export function weaknessOfAction(action: string): WeaknessKind | null {
  if (action === 'attack') return 'attack';
  if (action === 'luck') return 'luck';
  if (action === 'special' || action === 'skill_safe' || action === 'skill_pierce' || action === 'skill_race' || action === 'spirit' || action.startsWith('tree:')) return 'skill';
  return null;
}
/** Level at which each combat button appears. */
export const COMBAT_GROUP_UNLOCK: Record<CombatGroup, number> = {
  attack: 1,
  defend: 1,
  items: 1,
  skills: 2,
  luck: 3,
  team: 4,
};
/** If anyone in the group has this level, Equipo is shown to everyone. */
export const TEAM_GROUP_EARLY_LEVEL = 5;
/** Consejo: low HP threshold for the potion advice. */
export const ADVICE_LOW_HP_PCT = 0.35;
/** Consejo is on by default up to this level. */
export const ADVICE_DEFAULT_MAX_LEVEL = 7;
/** Taps ignored at the start of your turn. */
export const TURN_INPUT_LOCK_MS = 500;

/** Player names of the combat buttons. */
export const COMBAT_GROUP_NAMES: Record<CombatGroup, string> = {
  attack: 'Atacar',
  defend: 'Defender',
  items: 'Objetos',
  skills: 'Habilidades',
  luck: 'Suerte',
  team: 'Equipo',
};

export function combatGroupUnlocked(group: CombatGroup, level: number, groupMaxLevel: number): boolean {
  if (group === 'team' && groupMaxLevel >= TEAM_GROUP_EARLY_LEVEL) return true;
  return level >= COMBAT_GROUP_UNLOCK[group];
}

// ---------------------------------------------------------------------------
// Phase 12: combat portraits (client only)
// ---------------------------------------------------------------------------

/** Emoji portrait by enemy name (without the " II" suffix). Fallback: ENEMY_EMOJI_FALLBACK. */
export const ENEMY_EMOJI: Record<string, string> = {
  'Trasgo Saqueador': '👺',
  'Lobo Huargo': '🐺',
  'Bandido del Robledal': '🥷',
  'Trasgo Arquero': '🏹',
  'Trasgo Minero': '🧨',
  'Colmillo Alfa': '🐺',
  'Capataz Trasgo': '⛏️',
  Garrarroja: '🐺',
  'Chamán Trasgo': '🔮',
  'Jabalí Acorazado': '🐗',
  'Araña de la Mina': '🕷️',
  'Trasgo Lanzabombas': '💣',
  'Murciélago Vampiro': '🦇',
  'Caballero Hueco': '🛡️',
  Muelapiedra: '👹',
  Colacandente: '🦂',
  Yunque: '🗿',
  'Escorpión de Ceniza': '🦂',
  'Salamandra Ígnea': '🦎',
  'Rey Escorpión': '🦂',
  'Capitán Brand el Calcinado': '🔥',
  'Matriarca Salamandra': '🦎',
  'Diablillo de Brasa': '👿',
  'Gólem de Magma': '🌋',
  'Sacerdotisa de la Llama': '🕯️',
  'Gusano de Lava': '🪱',
  'Espíritu de Humo': '💨',
  'Caballero Calcinado': '⚔️',
  'Espectro de Escarcha': '👻',
  'Yeti de las Cumbres': '🦍',
  'Centinela Astral': '🤖',
  'Devorador de Éter': '🐙',
  Saposaurio: '🐸',
  'Bruja del Lodo': '🧙‍♀️',
  'Esqueleto Guardián': '☠️',
  'Gárgola Antigua': '😈',
  'Sirena Abisal': '🧜‍♀️',
  'Cangrejo Gigante': '🦀',
  'Gólem de Cuarzo': '🪨',
  'Murciélago Sombrío': '🦇',
  'Rey Trasgo Gruk': '👹',
  'Dragón de Ceniza': '🐉',
  'Señor de la Escarcha': '🥶',
  'Titán del Vacío': '🌑',
  'Hidra del Pantano': '🐍',
  'Coloso de Piedra': '🗿',
  'Leviatán de Coral': '🐋',
  'Dragón de Cristal': '🐲',
  'Emperador del Abismo': '👑',
};
export const ENEMY_EMOJI_FALLBACK = '👾';
/** Criatura Celeste fights (name starts with "?"). */
export const CELESTIAL_NAME_PREFIX = '?';
export const CELESTIAL_EMOJI = '✨';

export const PLAYER_EMOJI: Record<PlayerClass, string> = {
  Fighter: '⚔️',
  Wizard: '🧙',
  Rogue: '🗡️',
};

/** Small badge on the player portrait. */
export const RACE_EMOJI: Record<Race, string> = {
  Human: '🧑',
  Elf: '🧝',
  Dwarf: '🧔',
};

export function enemyEmoji(name: string): string {
  if (name.startsWith(CELESTIAL_NAME_PREFIX)) return CELESTIAL_EMOJI;
  const base = name.replace(/ (I|II|III|IV|\d+)$/, '');
  return ENEMY_EMOJI[base] ?? ENEMY_EMOJI_FALLBACK;
}

/** Floating combat numbers and big moments (ms). */
export const FX_FLOAT_MS = 900;
export const FX_BOSS_BANNER_MS = 1500;
/** Phase 50: name of the boss at the start of the fight, and the text of a new phase. */
export const FX_BOSS_INTRO_MS = 1500;
export const FX_BOSS_PHASE_MS = 1800;
export const FX_FLY_MS = 300;
export const FX_LEVEL_BANNER_MS = 1400;
/** Phase 20: full-screen level-up banner (a tap closes it), longer when there is a chest to read. */
export const FX_LEVEL_UP_MS = 4500;
export const FX_LEVEL_UP_CHEST_MS = 9000;
/** Phase 14: battle screen. "¡Tu turno!" banner, attacker lunge, one effect per action. */
export const FX_TURN_BANNER_MS = 1000;
/** Phase 21: gap between status numbers, and how long the stars or ice of a lost turn stay. */
export const FX_STATUS_STEP_MS = 550;
export const FX_LOST_TURN_MS = 1500;
export const FX_LUNGE_MS = 300;
export const FX_EFFECT_MS = 650;

// ---------------------------------------------------------------------------
// Phase 11: one source of truth for enemies, bosses and maps (used by the server and the Grimorio)
// ---------------------------------------------------------------------------

/** Enemy template. Stats come from the CORE formulas x its role x its own profile. */
export interface EnemyTemplateDef {
  name: string;
  initiativeMod: number;
  role: EnemyRole;
  /** Phase 46: its own profile, on top of the role (missing = 1). */
  hp?: number;
  dmg?: number;
  def?: number;
  special?: EnemySpecial;
  /** Phase 13: move it telegraphs one round ahead. */
  tell?: EnemyTellKind;
  /** Phase 48: its job in the fight (none = in front, only attacks). */
  act?: EnemyAct;
  /** Phase 33: how often it comes, next to the others of its area (missing = 1). */
  weight?: number;
  /** Phase 33: much tougher than the others; only one in each fight. */
  miniBoss?: boolean;
  /** Phase 33: every hit leaves the target Débil, unless it defends. */
  hitWeak?: boolean;
}

/** Phase 33: enemies the Chamán and Gruk's horn put in Furia. */
const GOBLINS = new Set(['Trasgo', 'Chamán', 'Capataz', 'Muelapiedra']);
export function isGoblin(name: string): boolean {
  return GOBLINS.has(name.split(' ')[0]);
}

// Phase 46: every enemy has its own profile (hp, dmg, def on top of its role). One player of its level with rare gear wins about 90% (npm run sim)
const SAQUEADOR: EnemyTemplateDef = { name: 'Trasgo Saqueador', initiativeMod: 3, role: 'glass', hp: 1.23, dmg: 1.52, def: 0.9, special: 'plain', tell: 'steal' };
const LOBO: EnemyTemplateDef = { name: 'Lobo Huargo', initiativeMod: 4, role: 'normal', hp: 1.01, dmg: 1.23, def: 0.8, special: 'poison', tell: 'howl' };
const BANDIDO: EnemyTemplateDef = { name: 'Bandido del Robledal', initiativeMod: 1, role: 'tank', hp: 1.2, dmg: 0.89, def: 1.2, special: 'plain', tell: 'cover', act: 'guard' };
const ARQUERO: EnemyTemplateDef = { name: 'Trasgo Arquero', initiativeMod: 3, role: 'glass', hp: 0.8, dmg: 1.05, def: 0.8, special: 'plain', tell: 'aim', act: 'archer' };
const MINERO: EnemyTemplateDef = { name: 'Trasgo Minero', initiativeMod: 1, role: 'normal', hp: 1.12, dmg: 0.98, def: 1.1, special: 'plain', tell: 'bomb' };

// Phase 33: new Valderroble enemies, each with one move and one clear answer (TELL_INFO)
const CHAMAN: EnemyTemplateDef = { name: 'Chamán Trasgo', initiativeMod: 3, role: 'glass', hp: 0.9, dmg: 1.31, def: 0.9, special: 'weaken', tell: 'chant', act: 'healer' };
const JABALI: EnemyTemplateDef = { name: 'Jabalí Acorazado', initiativeMod: 0, role: 'normal', hp: 1.05, dmg: 0.81, def: 1.15, special: 'plain', tell: 'charge', act: 'guard' };
const ARANA: EnemyTemplateDef = { name: 'Araña de la Mina', initiativeMod: 3, role: 'normal', hp: 1.12, dmg: 1.47, def: 0.9, special: 'poison', tell: 'web' };
const LANZABOMBAS: EnemyTemplateDef = { name: 'Trasgo Lanzabombas', initiativeMod: 1, role: 'normal', hp: 0.92, dmg: 1.22, def: 0.9, special: 'plain', tell: 'lob', act: 'archer' };
const MURCIELAGO: EnemyTemplateDef = { name: 'Murciélago Vampiro', initiativeMod: 5, role: 'glass', hp: 1.06, dmg: 1.25, def: 0.7, special: 'plain', tell: 'bite' };
/** Mini-boss: a scout of Sir Aldric. */
const CABALLERO: EnemyTemplateDef = { name: 'Caballero Hueco', initiativeMod: 2, role: 'normal', hp: 1.5, dmg: 1.2, def: 1.2, special: 'plain', tell: 'shadow', weight: 0.35, miniBoss: true, hitWeak: true, act: 'bruiser' };

// Phase 36: Solceniza, the same way
const ESCORPION: EnemyTemplateDef = { name: 'Escorpión de Ceniza', initiativeMod: 2, role: 'glass', hp: 1.01, dmg: 0.92, def: 1.1, special: 'poison' };
const SALAMANDRA: EnemyTemplateDef = { name: 'Salamandra Ígnea', initiativeMod: 3, role: 'tank', hp: 1.23, dmg: 0.88, def: 1, special: 'burn', act: 'bruiser' };
const DIABLILLO: EnemyTemplateDef = { name: 'Diablillo de Brasa', initiativeMod: 5, role: 'glass', hp: 0.95, dmg: 1.01, def: 0.7, special: 'burn', tell: 'swell' };
const GOLEM: EnemyTemplateDef = { name: 'Gólem de Magma', initiativeMod: 0, role: 'tank', hp: 0.8, dmg: 0.7, def: 1.2, special: 'plain', tell: 'magma', act: 'guard' };
const SACERDOTISA: EnemyTemplateDef = { name: 'Sacerdotisa de la Llama', initiativeMod: 2, role: 'glass', hp: 0.8, dmg: 1.21, def: 0.9, special: 'burn', tell: 'blessing', act: 'healer' };
const GUSANO: EnemyTemplateDef = { name: 'Gusano de Lava', initiativeMod: 1, role: 'normal', hp: 1.18, dmg: 1.06, def: 1, special: 'plain', tell: 'burrow', act: 'bruiser' };
const HUMO: EnemyTemplateDef = { name: 'Espíritu de Humo', initiativeMod: 5, role: 'glass', hp: 1.01, dmg: 1.01, def: 0.6, special: 'plain', tell: 'smoke' };
/** Mini-boss: a burned soldier of the old royal army. */
const CALCINADO: EnemyTemplateDef = { name: 'Caballero Calcinado', initiativeMod: 2, role: 'normal', hp: 1.3, dmg: 1.15, def: 1.2, special: 'burn', tell: 'strike', weight: 0.35, miniBoss: true, act: 'bruiser' };

export const REGION_ENEMIES: Record<string, EnemyTemplateDef[]> = {
  valderroble: [
    { ...SAQUEADOR, tell: undefined },
    { ...LOBO, tell: undefined },
    { ...BANDIDO, tell: undefined },
  ],
  // Phase 13: Valderroble areas, each with its own goblins that telegraph
  'valderroble-bosque': [
    SAQUEADOR,
    LOBO,
    ARQUERO,
    CHAMAN,
    JABALI,
  ],
  'valderroble-mina': [
    BANDIDO,
    MINERO,
    ARANA,
    LANZABOMBAS,
    MURCIELAGO,
  ],
  'valderroble-campamento': [
    SAQUEADOR,
    LOBO,
    ARQUERO,
    BANDIDO,
    MINERO,
    CHAMAN,
    JABALI,
    LANZABOMBAS,
    CABALLERO,
  ],
  // Each floor brings something new
  solceniza: [ESCORPION, SALAMANDRA, DIABLILLO],
  'solceniza-2': [ESCORPION, SALAMANDRA, DIABLILLO, GOLEM, HUMO],
  'solceniza-3': [ESCORPION, SALAMANDRA, DIABLILLO, GOLEM, SACERDOTISA, GUSANO, HUMO, CALCINADO],
  'solceniza-4': [SALAMANDRA, DIABLILLO, GOLEM, SACERDOTISA, GUSANO, HUMO, CALCINADO],
  'solceniza-5': [ESCORPION, SALAMANDRA, DIABLILLO, GOLEM, SACERDOTISA, GUSANO, HUMO, CALCINADO],
  ventisca: [
    { name: 'Espectro de Escarcha', initiativeMod: 3, role: 'glass', special: 'weaken' },
    { name: 'Yeti de las Cumbres', initiativeMod: 2, role: 'tank', special: 'slow' },
  ],
  'plano-astral': [
    { name: 'Centinela Astral', initiativeMod: 3, role: 'glass', special: 'plain' },
    { name: 'Devorador de Éter', initiativeMod: 3, role: 'tank', special: 'plain' },
  ],
  'pantano-bruma': [
    { name: 'Saposaurio', initiativeMod: 2, role: 'tank', special: 'poison' },
    { name: 'Bruja del Lodo', initiativeMod: 3, role: 'glass', special: 'weaken' },
  ],
  'ruinas-olvido': [
    { name: 'Esqueleto Guardián', initiativeMod: 2, role: 'glass', special: 'shield' },
    { name: 'Gárgola Antigua', initiativeMod: 2, role: 'tank', special: 'shield' },
  ],
  'archipielago-coral': [
    { name: 'Sirena Abisal', initiativeMod: 4, role: 'glass', special: 'weaken' },
    { name: 'Cangrejo Gigante', initiativeMod: 1, role: 'tank', special: 'shield' },
  ],
  'abismo-cristal': [
    { name: 'Gólem de Cuarzo', initiativeMod: 2, role: 'tank', special: 'shield' },
    { name: 'Murciélago Sombrío', initiativeMod: 4, role: 'glass', special: 'poison' },
  ],
};

/** Boss of each region. */
export const REGION_BOSSES: Record<string, EnemyTemplateDef> = {
  valderroble: { name: 'Rey Trasgo Gruk', initiativeMod: 2, role: 'normal' },
  solceniza: { name: 'Dragón de Ceniza', initiativeMod: 3, role: 'normal' },
  ventisca: { name: 'Señor de la Escarcha', initiativeMod: 2, role: 'normal' },
  'plano-astral': { name: 'Titán del Vacío', initiativeMod: 3, role: 'normal' },
  'pantano-bruma': { name: 'Hidra del Pantano', initiativeMod: 2, role: 'normal' },
  'ruinas-olvido': { name: 'Coloso de Piedra', initiativeMod: 1, role: 'normal' },
  'archipielago-coral': { name: 'Leviatán de Coral', initiativeMod: 3, role: 'normal' },
  'abismo-cristal': { name: 'Dragón de Cristal', initiativeMod: 3, role: 'normal' },
  'camara-final': { name: 'Emperador del Abismo', initiativeMod: 4, role: 'normal' },
};
/** Phase 13: boss HP multiplier by region (Gruk -10% to keep fight length with his summons). */
export const BOSS_HP_MULT_BY_REGION: Record<string, number> = { valderroble: 1.25, solceniza: 1.3 };
/** Phase 46: the same for its damage. A normal hit of Gruk is like a heavy one of his goblins. */
export const BOSS_DMG_MULT_BY_REGION: Record<string, number> = { valderroble: 1.6, solceniza: 1.4 };
/** Phase 13: hubs whose boss lives in one area (the boss tile and the Jefe button only work there). */
export const BOSS_AREA_BY_HUB: Record<string, string> = { valderroble: 'valderroble-campamento', solceniza: 'solceniza-dragon' };

/**
 * Phase 6: world tier and enemy level range. Enemy level = average party level clamped to [minLv, maxLv].
 * Mini worlds use the enemies and boss of their parent region.
 */
export const WORLD_LEVELS: Record<string, { tier: number; minLv: number; maxLv: number; parent?: string }> = {
  valderroble: { tier: 1, minLv: 1, maxLv: 10 },
  // Phase 35: the order of the story is Valderroble, Solceniza, Pantano, Ventisca
  solceniza: { tier: 2, minLv: 10, maxLv: 18 },
  'pantano-bruma': { tier: 3, minLv: 16, maxLv: 24 },
  ventisca: { tier: 4, minLv: 24, maxLv: 35 },
  'plano-astral': { tier: 3, minLv: 15, maxLv: 26 },
  'ruinas-olvido': { tier: 3, minLv: 15, maxLv: 26 },
  'archipielago-coral': { tier: 3, minLv: 15, maxLv: 26 },
  // Phase 13: Valderroble areas share the hub's tier, levels, drops, exclusive and legendary
  'valderroble-bosque': { tier: 1, minLv: 1, maxLv: 10, parent: 'valderroble' },
  'valderroble-mina': { tier: 1, minLv: 1, maxLv: 10, parent: 'valderroble' },
  'valderroble-campamento': { tier: 1, minLv: 1, maxLv: 10, parent: 'valderroble' },
  // Phase 35: floors of Solceniza (floor 1 is `solceniza`; see DUNGEON_FLOORS for its own levels)
  'solceniza-2': { tier: 2, minLv: 12, maxLv: 14, parent: 'solceniza' },
  'solceniza-3': { tier: 2, minLv: 13, maxLv: 15, parent: 'solceniza' },
  'solceniza-4': { tier: 2, minLv: 15, maxLv: 17, parent: 'solceniza' },
  'solceniza-5': { tier: 2, minLv: 16, maxLv: 18, parent: 'solceniza' },
  'solceniza-dragon': { tier: 2, minLv: 18, maxLv: 18, parent: 'solceniza' },
  'santuario-roble': { tier: 3, minLv: 15, maxLv: 26, parent: 'valderroble' },
  'forja-oculta': { tier: 3, minLv: 15, maxLv: 26, parent: 'solceniza' },
  'gruta-hielo': { tier: 3, minLv: 15, maxLv: 26, parent: 'ventisca' },
  'abismo-cristal': { tier: 4, minLv: 25, maxLv: 32 },
  'observatorio-astral': { tier: 4, minLv: 25, maxLv: 32, parent: 'plano-astral' },
  'camara-final': { tier: 5, minLv: 30, maxLv: 34 },
};

// ---------------------------------------------------------------------------
// Phase 35: Solceniza is a dungeon with floors, locked stairs and heat
// ---------------------------------------------------------------------------

export interface DungeonFloor {
  /** Name in the HUD and on the minimap. */
  label: string;
  /** Enemy levels of the floor. */
  minLv: number;
  maxLv: number;
  /** What opens the stairs down. */
  opens?: 'captain' | 'switches';
  /** Steps that give +1 Calor. */
  heatSteps: number;
}
export const DUNGEON_FLOORS: Record<string, DungeonFloor> = {
  solceniza: { label: 'Solceniza · Piso 1', minLv: 10, maxLv: 12, opens: 'captain', heatSteps: 4 },
  'solceniza-2': { label: 'Solceniza · Piso 2', minLv: 12, maxLv: 14, opens: 'switches', heatSteps: 3 },
  'solceniza-3': { label: 'Solceniza · Piso 3', minLv: 13, maxLv: 15, opens: 'captain', heatSteps: 3 },
  'solceniza-4': { label: 'Solceniza · Piso 4', minLv: 15, maxLv: 17, opens: 'switches', heatSteps: 2 },
  'solceniza-5': { label: 'Solceniza · Piso 5', minLv: 16, maxLv: 18, opens: 'captain', heatSteps: 2 },
  'solceniza-dragon': { label: 'Solceniza · Cámara del Dragón', minLv: 18, maxLv: 18, heatSteps: 2 },
};
export const DUNGEON_ENTRY = 'solceniza';
/** Monster keys are shared by all the floors of the dungeon: its boss lives where there are no other fights. */
export function monsterKeyRegion(regionId: string): string {
  return DUNGEON_FLOORS[regionId] ? DUNGEON_ENTRY : regionId;
}

/** Enemy levels of a map: those of its floor, or of its world. */
export function mapLevels(regionId: string): { tier: number; minLv: number; maxLv: number } | undefined {
  const world = WORLD_LEVELS[regionId];
  const floor = DUNGEON_FLOORS[regionId];
  return world && floor ? { ...world, minLv: floor.minLv, maxLv: floor.maxLv } : world;
}

export const HEAT = {
  max: 100,
  /** Per second on Roca fría or close to a spring. */
  coolPerSecond: 2,
  /** Squares around a spring that cool. */
  springReach: 2,
  /** Agua fresca. */
  water: 40,
  /** Acalorado: part of the Defensa lost in fights. */
  hotAt: 50,
  hotDefLoss: 0.1,
  /** Sofocado: every fight starts with Quemadura. */
  chokeAt: 80,
  chokeBurnTurns: 2,
  /** Max HP lost per step at 100 (never below 1). */
  stepHpPct: 0.02,
};

/** Phase 41: each step onto lava. */
export const LAVA = {
  /** Max HP lost (never below 1). */
  hpPct: 0.05,
  /** Calor, only in Solceniza. */
  heat: 10,
};

export interface HeatLevel {
  at: number;
  name: string;
  icon: string;
  color: string;
  warn: string;
}
export const HEAT_LEVELS: HeatLevel[] = [
  { at: 0, name: 'Calor', icon: '🌡️', color: '#e0a13a', warn: '' },
  { at: HEAT.hotAt, name: 'Acalorado', icon: '🥵', color: '#ea7a2c', warn: 'Acalorado: -10% de Defensa en los combates.' },
  { at: HEAT.chokeAt, name: 'Sofocado', icon: '🔥', color: '#dd4326', warn: 'Sofocado: empiezas cada combate con Quemadura 2 turnos.' },
  { at: HEAT.max, name: 'Abrasado', icon: '☠️', color: '#b3122a', warn: 'Calor al máximo: pierdes un 2% de vida en cada paso. ¡Busca agua o Roca fría!' },
];
export function heatLevel(heat: number): HeatLevel {
  return [...HEAT_LEVELS].reverse().find((l) => heat >= l.at) ?? HEAT_LEVELS[0];
}
/** Defensa in fights with this Calor. */
export function heatDefense(def: number, heat: number | undefined): number {
  return (heat ?? 0) >= HEAT.hotAt ? Math.round(def * (1 - HEAT.hotDefLoss)) : def;
}

/** Highest world tier among the visited maps (1 at least). */
export function highestTier(visited: readonly string[] | undefined): number {
  return Math.max(1, ...(visited ?? []).map((id) => WORLD_LEVELS[id]?.tier ?? 1));
}
/** Phase 21B: max forge level by highest visited tier: tier + 1 (Valderroble +2). */
export function forgeCap(visited: readonly string[] | undefined): number {
  return Math.min(FORGE_MAX_LEVEL, highestTier(visited) + 1);
}
/** Phase 21B: in worlds up to this tier drops are at most raro (except the boss legendary and the exclusive item). */
export const RARO_CAP_MAX_TIER = 1;
/** Phase 38: gold of putting an element in an item. */
export const infuseCost = (visited: string[] | undefined): number => ENCHANT.infuseGold * highestTier(visited);

/** Phase 37: can the workshop make this yet? Phase 52: the trophies of a boss, always. */
export function canCraftItem({ kind, rarity }: Pick<ItemDef, 'kind' | 'rarity'>, visited: readonly string[] | undefined): boolean {
  return kind === 'trophy' || rarity === 'comun' || rarity === 'raro' || highestTier(visited) > RARO_CAP_MAX_TIER;
}

/** Phase 21B: one-time rebalance of saves from before it. */
export const BALANCE_VERSION = 1;
export const REBALANCE_MAX_LEVEL = 15;
export const REBALANCE_MAX_FORGE = 2;

/**
 * Names of the maps listed in the Grimorio (the server map layouts use these names too).
 * hidden: shown as "???" until the group has visited it. The secret room is not listed here on purpose.
 */
export const REGION_INFO: Record<string, { name: string; short: string; subtitle: string; hidden?: boolean }> = {
  valderroble: { name: 'Aldea de Valderroble', short: 'Valderroble', subtitle: 'Refugio entre robles (sin combates)' },
  'valderroble-bosque': { name: 'Bosque del Roble', short: 'Bosque del Roble', subtitle: 'Valderroble · Senda de los huargos' },
  'valderroble-mina': { name: 'Mina Abandonada', short: 'Mina Abandonada', subtitle: 'Valderroble · Túneles del Capataz' },
  'valderroble-campamento': { name: 'Campamento Trasgo', short: 'Campamento Trasgo', subtitle: 'Valderroble · Guarida del Rey Gruk' },
  solceniza: { name: 'Solceniza · Piso 1', short: 'Solceniza', subtitle: 'La entrada de la mazmorra de fuego' },
  'solceniza-2': { name: 'Solceniza · Piso 2', short: 'Solceniza · Piso 2', subtitle: 'Los interruptores' },
  'solceniza-3': { name: 'Solceniza · Piso 3', short: 'Solceniza · Piso 3', subtitle: 'El campamento de los supervivientes' },
  'solceniza-4': { name: 'Solceniza · Piso 4', short: 'Solceniza · Piso 4', subtitle: 'Los interruptores profundos' },
  'solceniza-5': { name: 'Solceniza · Piso 5', short: 'Solceniza · Piso 5', subtitle: 'La antesala del dragón' },
  'solceniza-dragon': { name: 'Solceniza · Cámara del Dragón', short: 'Cámara del Dragón', subtitle: 'El nido del Dragón de Ceniza' },
  ventisca: { name: 'Reino de Ventisca', short: 'Ventisca', subtitle: 'Cumbres del Invierno Eterno' },
  'pantano-bruma': { name: 'Pantano de la Bruma', short: 'Pantano Bruma', subtitle: 'Ciénagas de Niebla Eterna' },
  'plano-astral': { name: 'Plano Astral', short: 'Plano Astral', subtitle: 'Santuario entre Estrellas' },
  'ruinas-olvido': { name: 'Ruinas del Olvido', short: 'Ruinas del Olvido', subtitle: 'Templos de Piedra Antigua' },
  'archipielago-coral': { name: 'Archipiélago de Coral', short: 'Archipiélago', subtitle: 'Islas de Arrecifes Profundos' },
  'abismo-cristal': { name: 'Abismo de Cristal', short: 'Abismo Cristal', subtitle: 'Cavernas de Cuarzo Vivo' },
  'santuario-roble': { name: 'Claro Secreto del Roble', short: 'Claro del Roble', subtitle: 'Santuario Oculto de Valderroble', hidden: true },
  'forja-oculta': { name: 'Forja Oculta de Solceniza', short: 'Forja Oculta', subtitle: 'Crisol Secreto del Desierto', hidden: true },
  'gruta-hielo': { name: 'Gruta Secreta de Ventisca', short: 'Gruta de Hielo', subtitle: 'Caverna Oculta de Escarcha', hidden: true },
  'observatorio-astral': { name: 'Observatorio Secreto Astral', short: 'Observatorio', subtitle: 'Cúpula Oculta de las Estrellas', hidden: true },
  'camara-final': { name: 'Cámara del Rey Final', short: 'Cámara Final', subtitle: 'Santuario del Emperador (Nv. 10+)' },
  'sala-fortuna': { name: 'Slot machine', short: 'Slot machine', subtitle: 'Tres rodillos, un Bote para todos. Retén y vuelve a girar.' },
};
/**
 * Phase 13: hub of an area. An area is a map whose parent has the same tier (Valderroble's Bosque,
 * Mina and Campamento); it shares the hub's drops, exclusive, legendary, boss key and boss.
 * Mini worlds of a higher tier keep their own id.
 */
export function areaHub(regionId: string): string {
  const lv = WORLD_LEVELS[regionId];
  const parent = lv?.parent;
  if (!parent || WORLD_LEVELS[parent]?.tier !== lv.tier) return regionId;
  return parent;
}

/** Phase 53: the boss that stands on the boss square of a map. */
export function bossOfMap(mapId: string): string {
  return (REGION_BOSSES[mapId] ?? REGION_BOSSES[WORLD_LEVELS[mapId]?.parent ?? ''] ?? REGION_BOSSES.valderroble).name;
}

/** Phase 28: the inside of a house counts as part of the map outside (levels, key quest, boss). */
export function registerInterior(id: string, outsideId: string): void {
  const lv = WORLD_LEVELS[outsideId];
  if (lv && !WORLD_LEVELS[id]) WORLD_LEVELS[id] = { ...lv, parent: areaHub(outsideId) };
}

// ---------------------------------------------------------------------------
// Phase 13: Valderroble rework (key quest, captains, secret spots, telegraphs)
// ---------------------------------------------------------------------------

/** Key quest of a hub: pieces in order, each with where it is and the HUD step text. */
export interface AreaKeyPieceDef {
  id: string;
  area: string;
  step: string;
}
export const AREA_KEYS: Record<string, { name: string; gateArea: string; reward: number; pieces: AreaKeyPieceDef[] }> = {
  valderroble: {
    name: 'Llave del Campamento',
    gateArea: 'valderroble-campamento',
    reward: 150,
    pieces: [
      { id: 'valderroble:aldea', area: 'valderroble', step: 'busca un lugar secreto en la Aldea' },
      { id: 'valderroble:bosque', area: 'valderroble-bosque', step: 'derrota a Colmillo Alfa en el Bosque' },
      { id: 'valderroble:mina', area: 'valderroble-mina', step: 'derrota al Capataz en la Mina' },
    ],
  },
};

/** Area captains: a fixed tile, an elite that gives a key piece (or opens the stairs of its floor) and a guaranteed raro item. */
export interface CaptainDef {
  name: string;
  role: EnemyRole;
  initiativeMod: number;
  special: EnemySpecial;
  tell: EnemyTellKind;
  /** Piece of the hub's key; floor captains drop the Llave del piso instead. */
  piece?: string;
  /** HP multiplier over a normal enemy of its role: about 2 times the average enemy of its map. */
  hpMult: number;
}
/** Phase 46: damage of a captain over a normal enemy of its role. */
export const CAPTAIN_DMG_MULT = 1.15;
/**
 * Bosses, captains, hunts and mini-bosses by players in the fight (1, 2, 3, 4), on top of everything else.
 * Tuned with npm run sim at the level of each fight, with rare gear: bosses are won about 50% of the time,
 * captains and hunts 70%, mini-bosses 75% (they count as elites).
 */
export const BIG_FIGHT_TUNING: Record<string, { hp?: number[]; dmg?: number[] }> = {
  'Rey Trasgo Gruk': { hp: [1.17, 1.05, 0.99, 0.99], dmg: [0.56, 0.63, 0.51, 0.53] },
  'Dragón de Ceniza': { hp: [0.99, 0.99, 0.89, 0.89], dmg: [0.52, 0.53, 0.44, 0.47] },
  'Colmillo Alfa': { hp: [1.13, 1.13, 1.13, 1.13], dmg: [0.63, 0.83, 0.71, 0.71] },
  'Capataz Trasgo': { hp: [1.13, 1.13, 1.13, 1.13], dmg: [0.78, 0.95, 0.75, 0.83] },
  'Rey Escorpión': { hp: [0.9, 1.02, 1.02, 1.02], dmg: [0.74, 0.76, 0.59, 0.61] },
  'Capitán Brand el Calcinado': { hp: [0.96, 0.93, 0.93, 0.93], dmg: [0.57, 0.51, 0.41, 0.44] },
  'Matriarca Salamandra': { hp: [0.96, 0.96, 1.07, 1.07], dmg: [0.68, 0.62, 0.42, 0.46] },
  Garrarroja: { hp: [1.13, 1.13, 1.13, 1.13], dmg: [0.76, 1, 1.03, 1.05] },
  Muelapiedra: { hp: [1.02, 1.02, 1.02, 1.02], dmg: [0.74, 0.96, 0.68, 0.62] },
  Colacandente: { hp: [0.9, 0.95, 0.95, 0.95], dmg: [0.8, 0.73, 0.66, 0.66] },
  Yunque: { hp: [0.85, 0.9, 0.95, 0.95], dmg: [0.54, 0.6, 0.71, 0.79] },
  'Caballero Hueco': { hp: [1.02, 1.13, 1.13, 1.13], dmg: [0.64, 0.79, 0.83, 0.9] },
  'Caballero Calcinado': { hp: [0.96, 1.07, 1.07, 1.07], dmg: [0.52, 0.53, 0.57, 0.66] },
};
export function bigMult(name: string, by: 'hp' | 'dmg', players: number): number {
  return BIG_FIGHT_TUNING[name]?.[by]?.[Math.max(1, players) - 1] ?? 1;
}
export const AREA_CAPTAINS: Record<string, CaptainDef> = {
  'valderroble-bosque': { name: 'Colmillo Alfa', role: 'normal', initiativeMod: 4, special: 'poison', tell: 'howl', piece: 'valderroble:bosque', hpMult: 1.6 },
  'valderroble-mina': { name: 'Capataz Trasgo', role: 'tank', initiativeMod: 1, special: 'plain', tell: 'cover', piece: 'valderroble:mina', hpMult: 1.5 },
  // Phase 35: one per odd floor of Solceniza
  solceniza: { name: 'Rey Escorpión', role: 'tank', initiativeMod: 2, special: 'poison', tell: 'venom', hpMult: 1.6 },
  'solceniza-3': { name: 'Capitán Brand el Calcinado', role: 'normal', initiativeMod: 3, special: 'burn', tell: 'oath', hpMult: 1.8 },
  'solceniza-5': { name: 'Matriarca Salamandra', role: 'tank', initiativeMod: 3, special: 'burn', tell: 'kindle', hpMult: 1.6 },
};

/** Hidden secret spots: look like grass, glow softly when a player is next to them. Found once per room. */
export interface SecretSpotDef {
  id: string;
  region: string;
  x: number;
  y: number;
  gold?: number;
  item?: 'potion' | 'bomb';
  piece?: string;
}
export const SECRET_SPOTS: SecretSpotDef[] = [
  { id: 'aldea-llave', region: 'valderroble', x: 72, y: 48, piece: 'valderroble:aldea' },
  { id: 'aldea-1', region: 'valderroble', x: 8, y: 16, gold: 30 },
  { id: 'aldea-2', region: 'valderroble', x: 64, y: 36, item: 'potion' },
  { id: 'bosque-1', region: 'valderroble-bosque', x: 12, y: 4, gold: 40 },
  { id: 'bosque-2', region: 'valderroble-bosque', x: 72, y: 52, item: 'potion' },
  { id: 'mina-1', region: 'valderroble-mina', x: 4, y: 4, gold: 45 },
  { id: 'mina-2', region: 'valderroble-mina', x: 72, y: 48, item: 'bomb' },
  { id: 'campamento-1', region: 'valderroble-campamento', x: 72, y: 4, gold: 50 },
  { id: 'campamento-2', region: 'valderroble-campamento', x: 4, y: 28, item: 'potion' },
];

/** Telegraphs: what each move says on the card (one round before) and what to do. */
export const TELL_INFO: Record<EnemyTellKind, { icon: string; name: string; warn: string; counter: string }> = {
  steal: { icon: '👝', name: 'Robo', warn: 'Va a robar una poción', counter: 'golpéalo antes de su turno' },
  howl: { icon: '🐺', name: 'Aullido', warn: 'Aullido: golpe pesado', counter: 'Defender' },
  aim: { icon: '🏹', name: 'Apunta', warn: 'Apunta a', counter: 'que se defienda con Defender' },
  cover: { icon: '🛡️', name: 'Se cubre', warn: 'Se cubre la próxima ronda (-50% de daño)', counter: 'golpea a otro' },
  bomb: { icon: '🧨', name: 'Explosivo', warn: 'Explosivo contra todos: aturde 1 turno', counter: 'mátalo primero' },
  horn: { icon: '📯', name: 'Cuerno', warn: 'Va a tocar el cuerno: llega un Trasgo Saqueador y los trasgos entran en Furia', counter: 'acaba con los refuerzos' },
  chant: { icon: '🔮', name: 'Cántico', warn: 'Cántico: los trasgos entran en Furia', counter: 'mátalo primero' },
  charge: { icon: '🐗', name: 'Embestida', warn: 'Se cubre con Escudo y va a embestir muy fuerte', counter: 'rompe su Escudo antes de su turno (Suerte, Especial y habilidades le quitan el doble)' },
  web: { icon: '🕸️', name: 'Telaraña', warn: 'Telaraña contra todos: Lento 2 turnos', counter: 'Defender para que no te atrape' },
  lob: { icon: '💣', name: 'Bombazo', warn: 'Va a lanzar una bomba a todos: aturde 1 turno', counter: 'pégale fuerte entre todos y se le caerá encima' },
  bite: { icon: '🦇', name: 'Mordisco', warn: 'Va a morder y ganar Regeneración', counter: 'haz una esquiva perfecta y no se curará' },
  shadow: { icon: '🌑', name: 'Tajo Sombrío', warn: 'Tajo muy fuerte a uno y Débil para todo el grupo', counter: 'quien use Defender se libra de Débil' },
  swell: { icon: '🎈', name: 'Se infla', warn: 'Se infla y va a explotar contra todos: Quemadura', counter: 'mátalo primero' },
  magma: { icon: '🌋', name: 'Coraza de magma', warn: 'Se cubre con Escudo y golpearlo sube tu Calor', counter: 'rompe su Escudo con Suerte, Especial o habilidades: le quitan el doble' },
  blessing: { icon: '🕯️', name: 'Bendición de la Llama', warn: 'Va a dar Regeneración a un aliado', counter: 'acaba antes con ella o con su aliado' },
  burrow: { icon: '🪱', name: 'Bajo tierra', warn: 'Se entierra, no se le puede golpear y saldrá bajo un jugador', counter: 'quien está marcado usa Defender' },
  smoke: { icon: '💨', name: 'Humo espeso', warn: 'Va a dejar a un jugador Débil 2 turnos', counter: 'Defender lo evita, y también lo quita' },
  strike: { icon: '⚔️', name: 'Carga calcinada', warn: 'Golpe muy fuerte que deja Aturdido', counter: 'Defender para no quedar Aturdido' },
  venom: { icon: '🦂', name: 'Aguijón real', warn: 'Se acoraza con Escudo y va a envenenar a todos', counter: 'rompe su Escudo antes de su turno (Suerte, Especial y habilidades le quitan el doble)' },
  oath: { icon: '🔥', name: 'Tajo Calcinado', warn: 'Tajo muy fuerte a uno con Quemadura', counter: 'Defender: no ardes y él queda Aturdido' },
  kindle: { icon: '☄️', name: 'Llamada del fuego', warn: 'Cada ronda hace arder el suelo bajo un jugador', counter: 'quien está marcado usa Defender' },
  gust: { icon: '🌬️', name: 'Ráfaga de alas', warn: 'Ráfaga contra todos: Lento 2 turnos', counter: 'Defender para que no te frene' },
  smash: { icon: '🏏', name: 'Garrotazo', warn: 'Aplasta a todos los que están Delante y los deja Aturdidos', counter: 'Detrás estás a salvo; Delante, usa Defender' },
  doom: { icon: '☠️', name: 'Aliento del Fin', warn: 'Quita a todos el 90% de su vida máxima', counter: 'Defender o estar Detrás lo parte por la mitad; las dos cosas, a un cuarto' },
};
/** Phase 36: moves of Solceniza. */
export const TELL_SWELL_MULT = 0.8;
export const TELL_MAGMA_SHIELD = 0.3;
/** Calor for hitting a Coraza de magma. */
export const TELL_MAGMA_HEAT = 5;
export const TELL_BLESSING_REGEN_TURNS = 3;
export const TELL_BURROW_MULT = 1.6;
/** When the marked player defends (on top of Defender itself). */
export const TELL_BURROW_DEFENDED_MULT = 0.8;
export const TELL_SMOKE_MULT = 0.6;
export const TELL_SMOKE_WEAK_TURNS = 2;
export const TELL_STRIKE_MULT = 1.3;
export const TELL_VENOM_SHIELD = 0.2;
export const TELL_VENOM_MULT = 0.6;
export const TELL_OATH_MULT = 1.3;
export const TELL_GUST_MULT = 0.8;
export const TELL_GUST_SLOW_TURNS = 2;
/** Phase 33: moves of the new enemies. */
export const TELL_FURY_TURNS = 2;
export const TELL_CHARGE_SHIELD = 0.25;
export const TELL_CHARGE_MULT = 1.8;
/** Strong actions (Suerte, Especial, skills) against the Escudo of the Embestida. */
export const TELL_CHARGE_BREAK = 2;
export const TELL_WEB_MULT = 0.5;
export const TELL_WEB_SLOW_TURNS = 2;
export const TELL_LOB_MULT = 0.9;
/** Damage after the warning (part of its max HP) that makes it drop the bomb, and what that takes from each enemy. */
export const TELL_LOB_DROP = 0.25;
export const TELL_LOB_SELF = 0.2;
export const TELL_BITE_MULT = 1.2;
export const TELL_BITE_REGEN_TURNS = 3;
export const TELL_SHADOW_MULT = 1.5;
export const TELL_SHADOW_WEAK_TURNS = 2;

/** Phase 33: 1 in 6 fights of these maps has a goal that gives more EXP. */
export const GOAL_CHANCE = 1 / 6;
export const GOAL_XP_BONUS = 0.5;
export const GOAL_SURVIVE_ROUNDS = 4;
/** The enemies of a fight to survive have more HP. */
export const GOAL_SURVIVE_HP = 2.2;
/** Chance that the next attack of an enemy goes to the villager, and how much less it takes while somebody defends. */
export const GOAL_VILLAGER_AIM = 0.45;
export const GOAL_VILLAGER_GUARD = 0.5;
/** HP of the villager, in average enemy hits: this + this for each enemy. */
export const GOAL_VILLAGER_HITS = { base: 1, perEnemy: 0.8 };
/** Who needs help in each map. */
export const GOAL_VILLAGERS: Record<string, Array<{ name: string; pic: string; emoji: string }>> = {
  'valderroble-bosque': [
    { name: 'Inés la leñadora', pic: 'ines_lenadora', emoji: '👩‍🌾' },
    { name: 'Abuela Remedios', pic: 'abuela_remedios', emoji: '👵' },
  ],
  'valderroble-mina': [
    { name: 'Minero Luis', pic: 'minero_luis', emoji: '🧑‍🌾' },
    { name: 'Minero Beltrán', pic: 'minero_beltran', emoji: '👴' },
  ],
  'valderroble-campamento': [
    { name: 'Hugo, prisionero', pic: 'hugo_prisionero', emoji: '🧑‍🌾' },
    { name: 'Carmen, prisionera', pic: 'carmen_prisionera', emoji: '👩‍🌾' },
  ],
};
export const GOAL_VILLAGER_ID = 'goal-villager';
/** First telegraph of enemy i comes at round 1 + i; after one, the next comes this many rounds later. */
export const TELL_COOLDOWN_ROUNDS = 3;
/** Phase 36: moves that come more often. */
export const TELL_COOLDOWN_BY_KIND: Partial<Record<EnemyTellKind, number>> = { blessing: 1, gust: 2 };
/** Aimed arrow: x this damage, fully blocked by Defender. */
export const TELL_AIM_MULT = 1.8;
/** Covered bandit takes this much less damage. */
export const TELL_COVER_CUT = 0.5;
/** Minero bomb: area hit x this, in this many rounds. */
export const TELL_BOMB_MULT = 1.3;
export const TELL_BOMB_ROUNDS = 2;
/** Gruk horn: every N rounds, while fewer than 1 + floor(players / 2) adds are alive. Adds have this much HP. */
export const GRUK_HORN_EVERY = 3;
/** Phase 46: the goblins of his horn, over a normal Trasgo Saqueador: they bother, he is the one who hits. */
export const GRUK_ADD = { hp: 0.2, dmg: 0.3 };
export function grukAddCap(players: number): number {
  return 1 + Math.floor(Math.max(1, players) / 2);
}
/** Boss telegraphs by region. */
export const BOSS_TELL_BY_REGION: Record<string, EnemyTellKind> = { valderroble: 'horn', solceniza: 'gust' };

/** Grimorio map order. */
export const GUIDE_REGION_ORDER = Object.keys(REGION_INFO);

/** Phase 11: collection (Grimorio). Discovered ids: item ids, `boss:<regionId>`, `elite:<trait>`; Phase 26: `enemy:<picture id>`. */
export const DISCOVER_BOSS_PREFIX = 'boss:';
export const DISCOVER_ELITE_PREFIX = 'elite:';
/** Phase 49 */
export const DISCOVER_COMBO_PREFIX = 'combo:';
export const DISCOVER_ENEMY_PREFIX = 'enemy:';
/** Items that count for the collection (all gear). */
export const COLLECTION_ITEM_IDS: string[] = Object.keys(ITEMS_BY_ID).filter((id) => isGear(ITEMS_BY_ID[id]) && !ITEMS_BY_ID[id].crafted && !isRetired(id));
/** Rewards at 25/50/75/100% of the items found. */
export const COLLECTION_REWARDS: Array<{ pct: number; gold: number; goldenTokens: number }> = [
  { pct: 25, gold: 100, goldenTokens: 0 },
  { pct: 50, gold: 200, goldenTokens: 0 },
  { pct: 75, gold: 400, goldenTokens: 0 },
  { pct: 100, gold: 500, goldenTokens: 1 },
];
export function collectionItemsFound(discovered: string[] | undefined): number {
  const set = new Set(discovered ?? []);
  return COLLECTION_ITEM_IDS.filter((id) => set.has(id)).length;
}
/** How many collection reward steps this many found items reaches. */
export function collectionStepsReached(found: number): number {
  const total = COLLECTION_ITEM_IDS.length || 1;
  return COLLECTION_REWARDS.filter((r) => found * 100 >= r.pct * total).length;
}
/** Phase 9: level at which the subclass is chosen. */
export const SUBCLASS_MIN_LEVEL = 5;

/** Phase 19: game master panel and live/timed events. */
export const GM_MAX_TRIES = 5;
export const GM_TRY_WINDOW_MS = 10 * 60_000;
export const GM_ANNOUNCE_MAX = 140;
export const GM_BANNER_MS = 6000;
export const GM_EVENT_MIN_MINUTES = 5;
export const GM_EVENT_MAX_MINUTES = 120;
export const GM_INVASION_MAX = 10;
export const GM_ELITE_PCT_MAX = 50;
export const GM_TREASURE_MAX = 8;
/** Doble oro / Doble EXP: rewards x2 (never stacks). */
export const GM_REWARD_MULT = 2;
export const GM_EVENT_NAMES: Record<GmEventKind, string> = {
  oro: 'Doble oro',
  exp: 'Doble EXP',
  ambos: 'Doble oro y EXP',
  invasion: 'Invasión',
  tesoro: 'Búsqueda del tesoro',
  jefe: 'Asalto de jefe',
};
/** Phase 19: timed events use this time zone. */
export const GM_TIME_ZONE = 'Europe/Madrid';

/** Phase 24B: minimap. Squares this close to any player are explored for the whole room. */
export const FOG_RADIUS = 6;
/** Squares seen at each zoom level, closest first (null = the whole map). */
export const MINIMAP_ZOOMS: ReadonlyArray<{ w: number; h: number } | null> = [{ w: 16, h: 12 }, { w: 32, h: 24 }, { w: 64, h: 48 }, null];
export const MINIMAP_REDRAW_MS = 100;
