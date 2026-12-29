// Phase 22: skill trees (one per subclass) and skill scrolls. Data only: the server applies `TreeSkill`
// generically (roomManager 'tree:' actions), so a new tree is just more rows here.
import type { ItemDef, ItemRarity, StatusKind, SubclassId } from './types.js';

/** enemy = the chosen one, enemies = all, weakest = living ally with the lowest HP %, party = every living ally. */
export type TreeTarget = 'enemy' | 'enemies' | 'self' | 'weakest' | 'party';

/** Numbers of one rank. Fractions are percentages (0.25 = 25%). */
export interface TreeRank {
  /** Damage multiplier (to each target). */
  dmg?: number;
  /** Gambles: chance to win; when it is lost the hit uses `lose` instead of `dmg`. */
  win?: number;
  lose?: number;
  /** Extra damage when the skill's `bonusIf` is true. */
  bonus?: number;
  /** Chance of Aturdido / Congelado. */
  chance?: number;
  /** Turns of the statuses it gives (Quemadura keeps its own turns). */
  turns?: number;
  /** Of max HP. */
  heal?: number;
  shield?: number;
  /** Points for the Dúo bar. */
  duo?: number;
  /** Turns taken off the group's cooldowns. Who pays with Maná gets MANA_PER_CD_TURN for each one instead. */
  cdCut?: number;
  /** Extra hits of the Invocador's spirit this turn (each at RACE_TUNING.summonerPct). */
  spirits?: number;
  /** Elfo: perfects added to the user's next triple dodge (never over 3). */
  dodge?: number;
  /** Damage multiplier given back to the attacker on the user's next perfect dodge. */
  riposte?: number;
  /** Enano: part of the damage taken given back until the ally's next turn. */
  reflect?: number;
  /** Of the user's max HP, paid by the user (never kills). */
  cost?: number;
  /** Of the damage dealt, healed to the user. */
  steal?: number;
}

export interface TreeSkill {
  id: string;
  /** null = scroll skill (any class). */
  subclass: SubclassId | null;
  /** Column 0-2 and row 1-3 in the tree (scrolls: 0 and 1). */
  path: number;
  tier: 1 | 2 | 3;
  name: string;
  emoji: string;
  rarity: ItemRarity;
  /** One line, max 70 characters once filled. {dmg}, {bonus}, {heal}... come from the rank. */
  text: string;
  /** Phase 40: signature extra of a Legendario, in words (a second line under `text`). */
  extra?: string;
  /** Only for scrolls used below level 5: from there every skill costs Maná by its rarity (mana.ts). */
  cooldown: number;
  /** Phase 46: one use in each fight, no cooldown. */
  once?: boolean;
  target: TreeTarget;
  ranks: TreeRank[];
  /** Tier 2 exclusive pair of the tree: learning one locks the other. */
  exclusive?: boolean;
  /** When `bonus` applies. */
  bonusIf?: 'aims-ally' | 'has-status' | 'burning' | 'dodged' | 'shielded' | 'hurt';
  /** Statuses put on each enemy hit. */
  inflict?: StatusKind[];
  /** Statuses given to the allies of `target`. */
  grant?: StatusKind[];
  /** Attacks only: `grant`, `guard`, shield and heal go to the user. */
  self?: boolean;
  /** Every enemy attacks the user until their next turn (like Provocar). */
  taunt?: boolean;
  /** The allies of `target` also defend until their next turn. */
  guard?: boolean;
  /** Takes the bad statuses off the allies of `target`. */
  cleanse?: boolean;
  /** Ignores the Defense of the enemies hit. */
  pierce?: boolean;
  /** Always counts as hitting the enemy's weakness. */
  sureWeak?: boolean;
  /** Phase 35: a spell or a shot from far away: it does not touch the fire of Suelo Ardiente. */
  ranged?: boolean;
  /** Phase 36: a scroll that only the captains of this world (hub id) drop. */
  world?: string;
  /** Phase 40: takes the Escudo of each enemy away before hitting. */
  breakShield?: boolean;
  /** Turns of its Quemadura, when they are not the usual ones. */
  burnTurns?: number;
  /** Statuses for 1 turn on the enemy hit, or on all of them when the skill has no single target. */
  curse?: StatusKind[];
  /** Its Maná comes back at once, once per fight: when it kills its target or when the gamble is won. */
  refund?: 'kill' | 'win';
  /** Winning the gamble also raises the Suerte streak. */
  streak?: boolean;
}

export const TREE_PATHS: Partial<Record<SubclassId, [string, string, string]>> = {
  knight: ['Espada', 'Escudo', 'Mando'],
  rogue: ['Sombra', 'Veneno', 'Fortuna'],
  mage: ['Fuego', 'Hielo', 'Arcano'],
  explorer: ['Arco', 'Caza', 'Viento'],
  summoner: ['Espíritu', 'Bosque', 'Luna'],
  dancer: ['Filo', 'Ritmo', 'Escenario'],
  guardian: ['Escudo', 'Reto', 'Roca'],
  forgemaster: ['Martillo', 'Yunque', 'Runas'],
  berserker: ['Hacha', 'Sangre', 'Clan'],
};

/** Talent points: 1 every 2 levels from level 2, never more than the cap (about 60% of a tree). */
export const TALENT = {
  levelStep: 2,
  cap: 16,
  /** Respec: free below this level, then gold in the shop. */
  freeRespecBelow: 10,
  respecBase: 50,
  respecPerLevel: 10,
  /** Aturdido / Congelado chance on bosses and PvP rivals is multiplied by this. */
  controlOnBoss: 0.4,
  /** HP % of the user under which `hurt` skills hit harder. */
  hurtBelow: 0.5,
  /** Perfects of the last triple dodge that `dodged` skills need. */
  dodgedMin: 2,
  /** Turns of the Escudo given by skills. */
  shieldTurns: 2,
};

/** Skill scrolls: chance per player after a win (hunt = Criatura Celeste; the hunts of the board always give one). */
export const SCROLL_DROP: Record<'boss' | 'captain' | 'hunt', number> = { boss: 0.35, captain: 0.2, hunt: 0.35 };
export const SCROLL_RARITY_WEIGHTS: Array<[ItemRarity, number]> = [['raro', 60], ['epico', 30], ['legendario', 10]];

/** Phase 47: Maná given for each turn of `cdCut`. */
export const MANA_PER_CD_TURN = 15;

/** Skills a player takes to the fights. */
export const LOADOUT_MAX = 4;
/** Phase 48B: letters of the name of a build. */
export const BUILD_NAME_MAX = 12;

const three = (a: TreeRank, b: TreeRank, c: TreeRank): TreeRank[] => [a, b, c];

export const TREE_SKILLS: TreeSkill[] = [
  // ------------------------------------------------------------------ Caballero
  {
    id: 'knight_slash', subclass: 'knight', path: 0, tier: 1, name: 'Tajo del Rey', emoji: '⚔️', rarity: 'comun',
    text: 'Tajo que nunca falla: {dmg} de daño.', cooldown: 4, target: 'enemy',
    ranks: three({ dmg: 1.5 }, { dmg: 1.6 }, { dmg: 1.75 }),
  },
  {
    id: 'knight_punish', subclass: 'knight', path: 0, tier: 2, name: 'Castigo', emoji: '🔨', rarity: 'raro',
    text: '{dmg} de daño. +{bonus} si el enemigo apunta a un aliado.', cooldown: 4, target: 'enemy', bonusIf: 'aims-ally',
    ranks: three({ dmg: 1.7, bonus: 0.2 }, { dmg: 1.8, bonus: 0.25 }, { dmg: 1.9, bonus: 0.25 }),
  },
  {
    id: 'knight_judgement', subclass: 'knight', path: 0, tier: 3, name: 'Juicio Real', emoji: '👑', rarity: 'legendario',
    text: '{dmg} de daño y {chance} de dejarlo Aturdido.', cooldown: 5, breakShield: true, target: 'enemy', inflict: ['stun'],
    extra: 'Además quita el Escudo del objetivo antes de golpear.',
    ranks: three({ dmg: 2.6, chance: 0.4 }, { dmg: 2.85, chance: 0.45 }, { dmg: 3.1, chance: 0.55 }),
  },
  {
    id: 'knight_guard', subclass: 'knight', path: 1, tier: 1, name: 'Guardia Firme', emoji: '🛡️', rarity: 'comun',
    text: 'Ganas un Escudo del {shield} de tu vida y te defiendes.', cooldown: 4, target: 'self', grant: ['shield'], guard: true,
    ranks: three({ shield: 0.12 }, { shield: 0.15 }, { shield: 0.18 }),
  },
  {
    id: 'knight_wall', subclass: 'knight', path: 1, tier: 2, name: 'Muro de Escudos', emoji: '🏰', rarity: 'epico', exclusive: true,
    text: 'Todo el grupo gana un Escudo del {shield} de su vida.', cooldown: 5, target: 'party', grant: ['shield'],
    ranks: three({ shield: 0.11 }, { shield: 0.14 }, { shield: 0.16 }),
  },
  {
    id: 'knight_bastion', subclass: 'knight', path: 1, tier: 3, name: 'Último Bastión', emoji: '🏛️', rarity: 'legendario',
    text: 'El grupo se defiende y gana un Escudo del {shield}.', cooldown: 5, cleanse: true, target: 'party', grant: ['shield'], guard: true,
    extra: 'Además quita los estados malos al grupo.',
    ranks: three({ shield: 0.21 }, { shield: 0.26 }, { shield: 0.3 }),
  },
  {
    id: 'knight_rally', subclass: 'knight', path: 2, tier: 1, name: '¡A Formar!', emoji: '📯', rarity: 'comun',
    text: 'Cura un {heal} al grupo y llena +{duo} de la barra Dúo.', cooldown: 4, target: 'party',
    ranks: three({ heal: 0.08, duo: 8 }, { heal: 0.1, duo: 10 }, { heal: 0.13, duo: 12 }),
  },
  {
    id: 'knight_charge', subclass: 'knight', path: 2, tier: 2, name: 'Grito de Carga', emoji: '🚩', rarity: 'raro', exclusive: true,
    text: 'Furia al grupo ({turns}) y +{duo} a la barra Dúo.', cooldown: 4, target: 'party', grant: ['fury'],
    ranks: three({ turns: 2, duo: 10 }, { turns: 2, duo: 15 }, { turns: 3, duo: 15 }),
  },
  {
    id: 'knight_banner', subclass: 'knight', path: 2, tier: 3, name: 'Estandarte del Rey', emoji: '🏴', rarity: 'legendario',
    text: 'Furia al grupo ({turns}) y cura un {heal} de vida.', cooldown: 5, target: 'party', grant: ['fury'],
    extra: 'Además llena +15 de la barra Dúo.',
    ranks: three({ turns: 3, heal: 0.18, duo: 15 }, { turns: 3, heal: 0.26, duo: 15 }, { turns: 3, heal: 0.33, duo: 15 }),
  },
  // ------------------------------------------------------------------ Pícaro
  {
    id: 'rogue_stab', subclass: 'rogue', path: 0, tier: 1, name: 'Puñalada', emoji: '🗡️', rarity: 'comun',
    text: 'Golpe rápido que nunca falla: {dmg} de daño.', cooldown: 4, target: 'enemy',
    ranks: three({ dmg: 1.55 }, { dmg: 1.65 }, { dmg: 1.8 }),
  },
  {
    id: 'rogue_backstab', subclass: 'rogue', path: 0, tier: 2, name: 'Por la Espalda', emoji: '🌑', rarity: 'raro', exclusive: true,
    text: '{dmg} de daño. +{bonus} si el enemigo tiene algún estado.', cooldown: 4, target: 'enemy', bonusIf: 'has-status',
    ranks: three({ dmg: 1.7, bonus: 0.2 }, { dmg: 1.8, bonus: 0.25 }, { dmg: 1.9, bonus: 0.25 }),
  },
  {
    id: 'rogue_execute', subclass: 'rogue', path: 0, tier: 3, name: 'Sentencia', emoji: '💀', rarity: 'legendario',
    text: '{dmg} de daño y lo deja Sentenciado: en 4 rondas, muere.', cooldown: 5, once: true, target: 'enemy', inflict: ['sentenced'],
    extra: 'Jefes, capitanes, cazas y mini-jefes pierden la mitad de su vida.',
    ranks: three({ dmg: 1 }, { dmg: 1.2 }, { dmg: 1.4 }),
  },
  {
    id: 'rogue_venom', subclass: 'rogue', path: 1, tier: 1, name: 'Daga Venenosa', emoji: '🧪', rarity: 'comun',
    text: '{dmg} de daño y Veneno ({turns}).', cooldown: 4, target: 'enemy', inflict: ['poison'],
    ranks: three({ dmg: 1.15, turns: 2 }, { dmg: 1.3, turns: 2 }, { dmg: 1.4, turns: 3 }),
  },
  {
    id: 'rogue_cloud', subclass: 'rogue', path: 1, tier: 2, name: 'Nube Tóxica', emoji: '☁️', rarity: 'epico', exclusive: true,
    text: '{dmg} de daño y Veneno ({turns}) a todos.', cooldown: 5, target: 'enemies', ranged: true, inflict: ['poison'],
    ranks: three({ dmg: 0.52, turns: 2 }, { dmg: 0.69, turns: 2 }, { dmg: 0.81, turns: 2 }),
  },
  {
    id: 'rogue_plague', subclass: 'rogue', path: 1, tier: 3, name: 'Plaga Final', emoji: '☠️', rarity: 'legendario',
    text: '{dmg} de daño, Veneno y Débil ({turns}) a todos.', cooldown: 5, target: 'enemies', ranged: true, inflict: ['poison', 'weak', 'slow'],
    extra: 'Además deja Lento a todos.',
    ranks: three({ dmg: 1.2, turns: 3 }, { dmg: 1.35, turns: 3 }, { dmg: 1.5, turns: 3 }),
  },
  {
    id: 'rogue_coin', subclass: 'rogue', path: 2, tier: 1, name: 'Moneda Trucada', emoji: '🪙', rarity: 'comun',
    text: '{win}: {dmg} de daño. Si no, {lose}.', cooldown: 4, target: 'enemy',
    ranks: three({ win: 0.55, dmg: 2.05, lose: 0.81 }, { win: 0.6, dmg: 2.15, lose: 0.86 }, { win: 0.65, dmg: 2.2, lose: 0.92 }),
  },
  {
    id: 'rogue_double', subclass: 'rogue', path: 2, tier: 2, name: 'Doble o Nada', emoji: '🎲', rarity: 'raro',
    text: '{win}: {dmg} de daño y sube tu racha de Suerte. Si no, {lose}.', cooldown: 4, target: 'enemy', streak: true,
    ranks: three({ win: 0.6, dmg: 2.35, lose: 0.58 }, { win: 0.65, dmg: 2.4, lose: 0.58 }, { win: 0.7, dmg: 2.45, lose: 0.69 }),
  },
  {
    id: 'rogue_jackpot', subclass: 'rogue', path: 2, tier: 3, name: 'Premio Gordo', emoji: '🎰', rarity: 'legendario',
    text: '{win}: {dmg} de daño y sube tu racha de Suerte. Si no, {lose}.', cooldown: 5, refund: 'win', target: 'enemy', streak: true,
    extra: 'Si sale bien, recuperas su Maná (1 vez por combate).',
    ranks: three({ win: 0.65, dmg: 2.6, lose: 1.3 }, { win: 0.7, dmg: 2.85, lose: 1.4 }, { win: 0.75, dmg: 3.1, lose: 1.5 }),
  },
  // ------------------------------------------------------------------ Mago
  {
    id: 'mage_spark', subclass: 'mage', path: 0, tier: 1, name: 'Chispa', emoji: '🔥', rarity: 'comun',
    text: '{dmg} de daño y Quemadura.', cooldown: 4, target: 'enemy', ranged: true, inflict: ['burn'],
    ranks: three({ dmg: 1.15 }, { dmg: 1.25 }, { dmg: 1.4 }),
  },
  {
    id: 'mage_detonate', subclass: 'mage', path: 0, tier: 2, name: 'Detonar', emoji: '💥', rarity: 'raro', exclusive: true,
    text: '{dmg} de daño. +{bonus} si el enemigo está ardiendo.', cooldown: 4, target: 'enemy', ranged: true, bonusIf: 'burning',
    ranks: three({ dmg: 1.6, bonus: 0.25 }, { dmg: 1.75, bonus: 0.3 }, { dmg: 1.85, bonus: 0.3 }),
  },
  {
    id: 'mage_meteor', subclass: 'mage', path: 0, tier: 3, name: 'Meteorito', emoji: '☄️', rarity: 'legendario',
    text: '{dmg} de daño y Quemadura a todos los enemigos.', cooldown: 5, burnTurns: 3, target: 'enemies', ranged: true, inflict: ['burn'],
    extra: 'Su Quemadura dura 3 turnos.',
    ranks: three({ dmg: 1.2 }, { dmg: 1.35 }, { dmg: 1.5 }),
  },
  {
    id: 'mage_shard', subclass: 'mage', path: 1, tier: 1, name: 'Esquirla', emoji: '🔹', rarity: 'comun',
    text: '{dmg} de daño y Lento ({turns}).', cooldown: 4, target: 'enemy', ranged: true, inflict: ['slow'],
    ranks: three({ dmg: 1.4, turns: 1 }, { dmg: 1.5, turns: 2 }, { dmg: 1.6, turns: 2 }),
  },
  {
    id: 'mage_prison', subclass: 'mage', path: 1, tier: 2, name: 'Prisión de Hielo', emoji: '🧊', rarity: 'epico', exclusive: true,
    text: '{dmg} de daño y {chance} de dejarlo Congelado.', cooldown: 5, target: 'enemy', ranged: true, inflict: ['frozen'],
    ranks: three({ dmg: 1.25, chance: 0.5 }, { dmg: 1.35, chance: 0.6 }, { dmg: 1.45, chance: 0.7 }),
  },
  {
    id: 'mage_iceage', subclass: 'mage', path: 1, tier: 3, name: 'Era Glacial', emoji: '🌨️', rarity: 'legendario',
    text: '{dmg} de daño a todos y {chance} de Congelar a cada uno.', cooldown: 5, curse: ['slow'], target: 'enemies', ranged: true, inflict: ['frozen'],
    extra: 'Además deja Lento a todos 1 turno.',
    ranks: three({ dmg: 1.2, chance: 0.45 }, { dmg: 1.35, chance: 0.55 }, { dmg: 1.5, chance: 0.65 }),
  },
  {
    id: 'mage_barrier', subclass: 'mage', path: 2, tier: 1, name: 'Barrera Arcana', emoji: '🔮', rarity: 'comun',
    text: 'Escudo del {shield} al aliado con menos vida (o a ti).', cooldown: 4, target: 'weakest', grant: ['shield'],
    ranks: three({ shield: 0.14 }, { shield: 0.17 }, { shield: 0.21 }),
  },
  {
    id: 'mage_light', subclass: 'mage', path: 2, tier: 2, name: 'Luz Sanadora', emoji: '✨', rarity: 'raro',
    text: 'Cura un {heal} al más herido y le quita los estados malos.', cooldown: 5, target: 'weakest', cleanse: true,
    ranks: three({ heal: 0.25 }, { heal: 0.31 }, { heal: 0.37 }),
  },
  {
    id: 'mage_time', subclass: 'mage', path: 2, tier: 3, name: 'Tiempo Robado', emoji: '⏳', rarity: 'legendario',
    text: '+{cdCut} de Maná al grupo y cura un {heal} de vida.', cooldown: 5, curse: ['slow'], target: 'party',
    extra: 'Además deja Lento a todos los enemigos 1 turno.',
    ranks: three({ cdCut: 1, heal: 0.15 }, { cdCut: 2, heal: 0.15 }, { cdCut: 2, heal: 0.24 }),
  },
  // ------------------------------------------------------------------ Explorador
  {
    id: 'explorer_shot', subclass: 'explorer', path: 0, tier: 1, name: 'Flecha Precisa', emoji: '🏹', rarity: 'comun',
    text: '{dmg} de daño. Ignora la Defensa.', cooldown: 4, target: 'enemy', ranged: true, pierce: true,
    ranks: three({ dmg: 1.4 }, { dmg: 1.5 }, { dmg: 1.6 }),
  },
  {
    id: 'explorer_hawk', subclass: 'explorer', path: 0, tier: 2, name: 'Ojo de Halcón', emoji: '🦅', rarity: 'raro', exclusive: true,
    text: '{dmg} de daño. Siempre da en el punto débil.', cooldown: 4, target: 'enemy', ranged: true, sureWeak: true,
    ranks: three({ dmg: 1.4 }, { dmg: 1.5 }, { dmg: 1.6 }),
  },
  {
    id: 'explorer_star', subclass: 'explorer', path: 0, tier: 3, name: 'Flecha Celestial', emoji: '🌠', rarity: 'legendario',
    text: '{dmg} de daño. Ignora la Defensa y da en el punto débil.', cooldown: 5, breakShield: true, target: 'enemy', ranged: true, pierce: true, sureWeak: true,
    extra: 'Además quita el Escudo del objetivo antes de golpear.',
    ranks: three({ dmg: 2.6 }, { dmg: 2.85 }, { dmg: 3.1 }),
  },
  {
    id: 'explorer_snare', subclass: 'explorer', path: 1, tier: 1, name: 'Lazo de Caza', emoji: '🪢', rarity: 'comun',
    text: '{dmg} de daño y Lento ({turns}).', cooldown: 4, target: 'enemy', ranged: true, inflict: ['slow'],
    ranks: three({ dmg: 1.4, turns: 1 }, { dmg: 1.5, turns: 2 }, { dmg: 1.6, turns: 2 }),
  },
  {
    id: 'explorer_rain', subclass: 'explorer', path: 1, tier: 2, name: 'Lluvia de Flechas', emoji: '🌧️', rarity: 'epico', exclusive: true,
    text: '{dmg} de daño a todos los enemigos.', cooldown: 5, target: 'enemies', ranged: true,
    ranks: three({ dmg: 0.69 }, { dmg: 0.76 }, { dmg: 0.83 }),
  },
  {
    id: 'explorer_prey', subclass: 'explorer', path: 1, tier: 3, name: 'Presa Marcada', emoji: '🎯', rarity: 'legendario',
    text: '{dmg} de daño. +{bonus} si el enemigo tiene algún estado.', cooldown: 5, curse: ['weak'], target: 'enemy', ranged: true, bonusIf: 'has-status',
    extra: 'Además deja Débil a la presa 1 turno.',
    ranks: three({ dmg: 2.6, bonus: 0.25 }, { dmg: 2.85, bonus: 0.3 }, { dmg: 3.1, bonus: 0.3 }),
  },
  {
    id: 'explorer_step', subclass: 'explorer', path: 2, tier: 1, name: 'Paso de Viento', emoji: '🍃', rarity: 'comun',
    text: '{dmg} de daño. Próxima triple esquiva: {dodge}.', cooldown: 4, target: 'enemy', ranged: true,
    ranks: three({ dmg: 1.05, dodge: 1 }, { dmg: 1.2, dodge: 1 }, { dmg: 1.4, dodge: 1 }),
  },
  {
    id: 'explorer_camo', subclass: 'explorer', path: 2, tier: 2, name: 'Camuflaje', emoji: '🦎', rarity: 'raro',
    text: 'Escudo del {shield}. Próxima triple esquiva: {dodge}.', cooldown: 5, target: 'self', grant: ['shield'],
    ranks: three({ shield: 0.12, dodge: 1 }, { shield: 0.15, dodge: 1 }, { shield: 0.18, dodge: 1 }),
  },
  {
    id: 'explorer_gale', subclass: 'explorer', path: 2, tier: 3, name: 'Ojo del Huracán', emoji: '🌀', rarity: 'legendario',
    text: '{dmg} de daño a todos. Próxima triple esquiva: {dodge}.', cooldown: 5, self: true, grant: ['shield'], target: 'enemies', ranged: true,
    extra: 'Además ganas un Escudo del 10% de tu vida.',
    ranks: three({ dmg: 1.2, dodge: 1, shield: 0.1 }, { dmg: 1.35, dodge: 2, shield: 0.1 }, { dmg: 1.5, dodge: 2, shield: 0.1 }),
  },
  // ------------------------------------------------------------------ Invocador
  {
    id: 'summoner_call', subclass: 'summoner', path: 0, tier: 1, name: 'Llamar al Espíritu', emoji: '👻', rarity: 'comun',
    text: '{dmg} de daño y tu espíritu golpea {spirits}.', cooldown: 4, target: 'enemy', ranged: true,
    ranks: three({ dmg: 0.92, spirits: 1 }, { dmg: 1.05, spirits: 1 }, { dmg: 1.15, spirits: 1 }),
  },
  {
    id: 'summoner_pack', subclass: 'summoner', path: 0, tier: 2, name: 'Manada Espectral', emoji: '🐺', rarity: 'epico', exclusive: true,
    text: '{dmg} de daño y tu espíritu golpea {spirits}.', cooldown: 5, target: 'enemy', ranged: true,
    ranks: three({ dmg: 0.8, spirits: 2 }, { dmg: 1, spirits: 2 }, { dmg: 1.2, spirits: 2 }),
  },
  {
    id: 'summoner_avatar', subclass: 'summoner', path: 0, tier: 3, name: 'Gran Espíritu', emoji: '🦌', rarity: 'legendario',
    text: '{dmg} de daño y tu espíritu golpea {spirits}.', cooldown: 5, self: true, grant: ['shield'], target: 'enemy', ranged: true,
    extra: 'Además ganas un Escudo del 10% de tu vida.',
    ranks: three({ dmg: 2.6, spirits: 3, shield: 0.1 }, { dmg: 2.85, spirits: 3, shield: 0.1 }, { dmg: 3.1, spirits: 3, shield: 0.1 }),
  },
  {
    id: 'summoner_roots', subclass: 'summoner', path: 1, tier: 1, name: 'Raíces', emoji: '🌿', rarity: 'comun',
    text: '{dmg} de daño y Débil ({turns}).', cooldown: 4, target: 'enemy', ranged: true, inflict: ['weak'],
    ranks: three({ dmg: 1.15, turns: 1 }, { dmg: 1.25, turns: 2 }, { dmg: 1.4, turns: 2 }),
  },
  {
    id: 'summoner_spring', subclass: 'summoner', path: 1, tier: 2, name: 'Manantial', emoji: '⛲', rarity: 'raro', exclusive: true,
    text: 'Cura un {heal} al grupo y le da Regeneración ({turns}).', cooldown: 6, target: 'party', grant: ['regen'],
    ranks: three({ heal: 0.07, turns: 2 }, { heal: 0.1, turns: 2 }, { heal: 0.12, turns: 3 }),
  },
  {
    id: 'summoner_tree', subclass: 'summoner', path: 1, tier: 3, name: 'Árbol de la Vida', emoji: '🌲', rarity: 'legendario',
    text: 'Cura un {heal} al grupo y le quita los estados malos.', cooldown: 5, grant: ['regen'], target: 'party', cleanse: true,
    extra: 'Además da Regeneración al grupo 2 turnos.',
    ranks: three({ heal: 0.33, turns: 2 }, { heal: 0.41, turns: 2 }, { heal: 0.48, turns: 2 }),
  },
  {
    id: 'summoner_moon', subclass: 'summoner', path: 2, tier: 1, name: 'Rayo de Luna', emoji: '🌙', rarity: 'comun',
    text: '{dmg} de daño. Siempre da en el punto débil.', cooldown: 4, target: 'enemy', ranged: true, sureWeak: true,
    ranks: three({ dmg: 1.1 }, { dmg: 1.2 }, { dmg: 1.3 }),
  },
  {
    id: 'summoner_veil', subclass: 'summoner', path: 2, tier: 2, name: 'Velo Lunar', emoji: '🌫️', rarity: 'epico',
    text: 'Escudo del {shield} al grupo. Tu triple esquiva: {dodge}.', cooldown: 5, target: 'party', grant: ['shield'],
    ranks: three({ shield: 0.08, dodge: 1 }, { shield: 0.1, dodge: 1 }, { shield: 0.13, dodge: 1 }),
  },
  {
    id: 'summoner_fullmoon', subclass: 'summoner', path: 2, tier: 3, name: 'Luna Llena', emoji: '🌕', rarity: 'legendario',
    text: '{dmg} de daño a todos y {chance} de Aturdir a cada uno.', cooldown: 5, target: 'enemies', ranged: true, inflict: ['stun'],
    extra: 'Además tu próxima triple esquiva suma 1 perfecta.',
    ranks: three({ dmg: 1.2, chance: 0.45, dodge: 1 }, { dmg: 1.35, chance: 0.55, dodge: 1 }, { dmg: 1.5, chance: 0.65, dodge: 1 }),
  },
  // ------------------------------------------------------------------ Bailarín
  {
    id: 'dancer_twirl', subclass: 'dancer', path: 0, tier: 1, name: 'Giro Cortante', emoji: '💃', rarity: 'comun',
    text: '{dmg} de daño a todos los enemigos.', cooldown: 4, target: 'enemies',
    ranks: three({ dmg: 0.52 }, { dmg: 0.58 }, { dmg: 0.63 }),
  },
  {
    id: 'dancer_step', subclass: 'dancer', path: 0, tier: 2, name: 'Paso Mortal', emoji: '👠', rarity: 'raro', exclusive: true,
    text: '{dmg} de daño. +{bonus} si tu última triple esquiva dio 2+ perfectas.', cooldown: 4, target: 'enemy', bonusIf: 'dodged',
    ranks: three({ dmg: 1.7, bonus: 0.2 }, { dmg: 1.8, bonus: 0.25 }, { dmg: 1.9, bonus: 0.25 }),
  },
  {
    id: 'dancer_cuts', subclass: 'dancer', path: 0, tier: 3, name: 'Mil Cortes', emoji: '🎇', rarity: 'legendario',
    text: '{dmg} de daño. Ignora la Defensa.', cooldown: 5, target: 'enemy', pierce: true,
    extra: 'Además tu próxima triple esquiva suma 1 perfecta.',
    ranks: three({ dmg: 2.6, dodge: 1 }, { dmg: 2.85, dodge: 1 }, { dmg: 3.1, dodge: 1 }),
  },
  {
    id: 'dancer_beat', subclass: 'dancer', path: 1, tier: 1, name: 'Compás', emoji: '🎵', rarity: 'comun',
    text: 'Te curas un {heal}. Próxima triple esquiva: {dodge}.', cooldown: 4, target: 'self',
    ranks: three({ heal: 0.09, dodge: 1 }, { heal: 0.13, dodge: 1 }, { heal: 0.16, dodge: 1 }),
  },
  {
    id: 'dancer_riposte', subclass: 'dancer', path: 1, tier: 2, name: 'Contragolpe', emoji: '🤺', rarity: 'epico', exclusive: true,
    text: 'Triple esquiva: {dodge}. Si sale perfecta, devuelves {riposte}.', cooldown: 5, target: 'self',
    ranks: three({ dodge: 1, riposte: 1.6 }, { dodge: 1, riposte: 1.95 }, { dodge: 1, riposte: 2.3 }),
  },
  {
    id: 'dancer_perfect', subclass: 'dancer', path: 1, tier: 3, name: 'Danza Perfecta', emoji: '🌟', rarity: 'legendario',
    text: '{dmg} de daño. Esquiva: {dodge}. Si es perfecta, devuelves {riposte}.', cooldown: 5, self: true, target: 'enemy',
    extra: 'Además te curas un 8% de tu vida.',
    ranks: three({ dmg: 2.6, dodge: 1, riposte: 1.8, heal: 0.08 }, { dmg: 2.85, dodge: 2, riposte: 1.95, heal: 0.08 }, { dmg: 3.1, dodge: 2, riposte: 2.25, heal: 0.08 }),
  },
  {
    id: 'dancer_ovation', subclass: 'dancer', path: 2, tier: 1, name: 'Ovación', emoji: '👏', rarity: 'comun',
    text: 'Cura un {heal} al grupo y llena +{duo} de la barra Dúo.', cooldown: 4, target: 'party',
    ranks: three({ heal: 0.06, duo: 10 }, { heal: 0.08, duo: 13 }, { heal: 0.1, duo: 16 }),
  },
  {
    id: 'dancer_fan', subclass: 'dancer', path: 2, tier: 2, name: 'Abanico Cegador', emoji: '🪭', rarity: 'raro',
    text: '{dmg} de daño y Débil ({turns}) a todos.', cooldown: 5, target: 'enemies', inflict: ['weak'],
    ranks: three({ dmg: 0.46, turns: 1 }, { dmg: 0.58, turns: 2 }, { dmg: 0.69, turns: 2 }),
  },
  {
    id: 'dancer_show', subclass: 'dancer', path: 2, tier: 3, name: 'Gran Función', emoji: '🎭', rarity: 'legendario',
    text: 'Furia al grupo ({turns}) y +{cdCut} de Maná al grupo.', cooldown: 5, target: 'party', grant: ['fury'],
    extra: 'Además llena +15 de la barra Dúo.',
    ranks: three({ turns: 2, cdCut: 1, duo: 15 }, { turns: 3, cdCut: 1, duo: 15 }, { turns: 3, cdCut: 2, duo: 15 }),
  },
  // ------------------------------------------------------------------ Guardián
  {
    id: 'guardian_lend', subclass: 'guardian', path: 0, tier: 1, name: 'Escudo Prestado', emoji: '🤲', rarity: 'comun',
    text: 'Escudo del {shield} al más herido, que se defiende.', cooldown: 4, target: 'weakest', grant: ['shield'], guard: true,
    ranks: three({ shield: 0.12 }, { shield: 0.15 }, { shield: 0.18 }),
  },
  {
    id: 'guardian_ironwall', subclass: 'guardian', path: 0, tier: 2, name: 'Muralla de Hierro', emoji: '🧱', rarity: 'epico', exclusive: true,
    text: 'Todo el grupo gana un Escudo del {shield} de su vida.', cooldown: 5, target: 'party', grant: ['shield'],
    ranks: three({ shield: 0.12 }, { shield: 0.15 }, { shield: 0.17 }),
  },
  {
    id: 'guardian_fortress', subclass: 'guardian', path: 0, tier: 3, name: 'Fortaleza Enana', emoji: '⛰️', rarity: 'legendario',
    text: 'Escudo del {shield} y Regeneración ({turns}) al grupo.', cooldown: 5, guard: true, target: 'party', grant: ['shield', 'regen'],
    extra: 'Además todo el grupo se defiende.',
    ranks: three({ shield: 0.21, turns: 3 }, { shield: 0.26, turns: 3 }, { shield: 0.3, turns: 3 }),
  },
  {
    id: 'guardian_bash', subclass: 'guardian', path: 1, tier: 1, name: 'Golpe de Escudo', emoji: '🔰', rarity: 'comun',
    text: '{dmg} de daño y ganas un Escudo del {shield}.', cooldown: 4, target: 'enemy', self: true, grant: ['shield'],
    ranks: three({ dmg: 1.25, shield: 0.06 }, { dmg: 1.4, shield: 0.07 }, { dmg: 1.5, shield: 0.09 }),
  },
  {
    id: 'guardian_dare', subclass: 'guardian', path: 1, tier: 2, name: 'Desafío', emoji: '📢', rarity: 'raro', exclusive: true,
    text: 'Todos te atacan hasta tu turno. Ganas un Escudo del {shield}.', cooldown: 6, target: 'self', grant: ['shield'], taunt: true,
    ranks: three({ shield: 0.09 }, { shield: 0.13 }, { shield: 0.16 }),
  },
  {
    id: 'guardian_king', subclass: 'guardian', path: 1, tier: 3, name: 'Rey de la Montaña', emoji: '🏔️', rarity: 'legendario',
    text: 'Todos te atacan. Escudo del {shield} y devuelves un {reflect}.', cooldown: 5, curse: ['weak'], target: 'self', grant: ['shield'], taunt: true,
    extra: 'Además deja Débil a todos los enemigos 1 turno.',
    ranks: three({ shield: 0.21, reflect: 0.3 }, { shield: 0.26, reflect: 0.4 }, { shield: 0.3, reflect: 0.5 }),
  },
  {
    id: 'guardian_tremor', subclass: 'guardian', path: 2, tier: 1, name: 'Temblor', emoji: '🪨', rarity: 'comun',
    text: '{dmg} de daño y Lento ({turns}) a todos.', cooldown: 4, target: 'enemies', inflict: ['slow'],
    ranks: three({ dmg: 0.46, turns: 1 }, { dmg: 0.52, turns: 1 }, { dmg: 0.58, turns: 2 }),
  },
  {
    id: 'guardian_ram', subclass: 'guardian', path: 2, tier: 2, name: 'Embestida', emoji: '🐏', rarity: 'raro',
    text: '{dmg} de daño. +{bonus} si tienes un Escudo.', cooldown: 4, target: 'enemy', bonusIf: 'shielded',
    ranks: three({ dmg: 1.7, bonus: 0.2 }, { dmg: 1.8, bonus: 0.25 }, { dmg: 2, bonus: 0.3 }),
  },
  {
    id: 'guardian_rockfall', subclass: 'guardian', path: 2, tier: 3, name: 'Caída de la Montaña', emoji: '🌋', rarity: 'legendario',
    text: '{dmg} de daño y Débil ({turns}). Te defiendes.', cooldown: 5, target: 'enemy', inflict: ['weak'], self: true, grant: ['shield'], guard: true,
    extra: 'Además ganas un Escudo del 10% de tu vida.',
    ranks: three({ dmg: 2.6, turns: 2, shield: 0.1 }, { dmg: 2.85, turns: 3, shield: 0.1 }, { dmg: 3.1, turns: 3, shield: 0.1 }),
  },
  // ------------------------------------------------------------------ Forjador
  {
    id: 'forge_hammer', subclass: 'forgemaster', path: 0, tier: 1, name: 'Martillazo', emoji: '⚒️', rarity: 'comun',
    text: '{dmg} de daño. Ignora la Defensa.', cooldown: 4, target: 'enemy', pierce: true,
    ranks: three({ dmg: 1.4 }, { dmg: 1.5 }, { dmg: 1.6 }),
  },
  {
    id: 'forge_hotiron', subclass: 'forgemaster', path: 0, tier: 2, name: 'Hierro al Rojo', emoji: '♨️', rarity: 'raro', exclusive: true,
    text: '{dmg} de daño y Quemadura.', cooldown: 4, target: 'enemy', inflict: ['burn'],
    ranks: three({ dmg: 1.6 }, { dmg: 1.75 }, { dmg: 1.9 }),
  },
  {
    id: 'forge_anvil', subclass: 'forgemaster', path: 0, tier: 3, name: 'Yunque del Cielo', emoji: '🌩️', rarity: 'legendario',
    text: '{dmg} de daño. Ignora la Defensa y deja Lento ({turns}).', cooldown: 5, breakShield: true, target: 'enemy', inflict: ['slow'], pierce: true,
    extra: 'Además quita el Escudo del objetivo antes de golpear.',
    ranks: three({ dmg: 2.6, turns: 2 }, { dmg: 2.85, turns: 3 }, { dmg: 3.1, turns: 3 }),
  },
  {
    id: 'forge_temper', subclass: 'forgemaster', path: 1, tier: 1, name: 'Armadura Templada', emoji: '🦾', rarity: 'comun',
    text: 'Escudo del {shield} al aliado con menos vida (o a ti).', cooldown: 4, target: 'weakest', grant: ['shield'],
    ranks: three({ shield: 0.14 }, { shield: 0.17 }, { shield: 0.21 }),
  },
  {
    id: 'forge_spikes', subclass: 'forgemaster', path: 1, tier: 2, name: 'Placas con Púas', emoji: '🦔', rarity: 'epico', exclusive: true,
    text: 'Escudo del {shield} al más herido. Devuelve un {reflect} del daño.', cooldown: 5, target: 'weakest', grant: ['shield'],
    ranks: three({ shield: 0.15, reflect: 0.3 }, { shield: 0.18, reflect: 0.4 }, { shield: 0.22, reflect: 0.5 }),
  },
  {
    id: 'forge_masterwork', subclass: 'forgemaster', path: 1, tier: 3, name: 'Obra Maestra', emoji: '🏆', rarity: 'legendario',
    text: 'Furia ({turns}) y Escudo del {shield} a todo el grupo.', cooldown: 5, target: 'party', grant: ['fury', 'shield'],
    extra: 'Además el grupo devuelve un 20% del daño que recibe.',
    ranks: three({ turns: 2, shield: 0.15, reflect: 0.2 }, { turns: 3, shield: 0.15, reflect: 0.2 }, { turns: 3, shield: 0.21, reflect: 0.2 }),
  },
  {
    id: 'forge_mend', subclass: 'forgemaster', path: 2, tier: 1, name: 'Runa de Vigor', emoji: '💠', rarity: 'comun',
    text: 'Cura un {heal} al aliado con menos vida (o a ti).', cooldown: 4, target: 'weakest',
    ranks: three({ heal: 0.14 }, { heal: 0.17 }, { heal: 0.21 }),
  },
  {
    id: 'forge_blast', subclass: 'forgemaster', path: 2, tier: 2, name: 'Runa Explosiva', emoji: '🧨', rarity: 'raro',
    text: '{dmg} de daño y Quemadura a todos.', cooldown: 5, target: 'enemies', ranged: true, inflict: ['burn'],
    ranks: three({ dmg: 0.52 }, { dmg: 0.6 }, { dmg: 0.69 }),
  },
  {
    id: 'forge_ancient', subclass: 'forgemaster', path: 2, tier: 3, name: 'Runa Ancestral', emoji: '🗿', rarity: 'legendario',
    text: '+{cdCut} de Maná al grupo y Escudo del {shield} a todos.', cooldown: 5, cleanse: true, target: 'party', grant: ['shield'],
    extra: 'Además quita los estados malos al grupo.',
    ranks: three({ cdCut: 1, shield: 0.15 }, { cdCut: 2, shield: 0.15 }, { cdCut: 2, shield: 0.23 }),
  },
  // ------------------------------------------------------------------ Berserker
  {
    id: 'berserker_chop', subclass: 'berserker', path: 0, tier: 1, name: 'Hachazo', emoji: '🪓', rarity: 'comun',
    text: '{dmg} de daño. Pierdes un {cost} de tu vida.', cooldown: 4, target: 'enemy',
    ranks: three({ dmg: 1.75, cost: 0.05 }, { dmg: 1.85, cost: 0.05 }, { dmg: 1.95, cost: 0.05 }),
  },
  {
    id: 'berserker_whirl', subclass: 'berserker', path: 0, tier: 2, name: 'Torbellino de Hachas', emoji: '🌬️', rarity: 'raro', exclusive: true,
    text: '{dmg} de daño a todos. Pierdes un {cost} de tu vida.', cooldown: 5, target: 'enemies',
    ranks: three({ dmg: 0.75, cost: 0.06 }, { dmg: 0.8, cost: 0.06 }, { dmg: 0.87, cost: 0.06 }),
  },
  {
    id: 'berserker_behead', subclass: 'berserker', path: 0, tier: 3, name: 'Hacha del Fin', emoji: '⚰️', rarity: 'legendario',
    text: '{dmg} de daño. +{bonus} si tienes menos de la mitad de vida.', cooldown: 5, refund: 'kill', target: 'enemy', bonusIf: 'hurt',
    extra: 'Si lo mata, recuperas su Maná (1 vez por combate).',
    ranks: three({ dmg: 2.6, bonus: 0.2 }, { dmg: 2.85, bonus: 0.2 }, { dmg: 3.1, bonus: 0.25 }),
  },
  {
    id: 'berserker_bite', subclass: 'berserker', path: 1, tier: 1, name: 'Mordisco de Acero', emoji: '🦷', rarity: 'comun',
    text: '{dmg} de daño. Te curas un {steal} del daño.', cooldown: 4, target: 'enemy',
    ranks: three({ dmg: 1.25, steal: 0.2 }, { dmg: 1.4, steal: 0.25 }, { dmg: 1.5, steal: 0.3 }),
  },
  {
    id: 'berserker_pact', subclass: 'berserker', path: 1, tier: 2, name: 'Pacto de Sangre', emoji: '🩸', rarity: 'epico', exclusive: true,
    text: 'Pierdes un {cost} de tu vida y ganas Furia ({turns}).', cooldown: 6, target: 'self', grant: ['fury'],
    ranks: three({ cost: 0.12, turns: 2 }, { cost: 0.08, turns: 2 }, { cost: 0.08, turns: 3 }),
  },
  {
    id: 'berserker_feast', subclass: 'berserker', path: 1, tier: 3, name: 'Festín de Batalla', emoji: '🍖', rarity: 'legendario',
    text: '{dmg} de daño. Te curas un {steal} del daño.', cooldown: 5, self: true, grant: ['fury'], target: 'enemy',
    extra: 'Además ganas Furia 1 turno.',
    ranks: three({ dmg: 2.6, steal: 0.25, turns: 1 }, { dmg: 2.85, steal: 0.3, turns: 1 }, { dmg: 3.1, steal: 0.35, turns: 1 }),
  },
  {
    id: 'berserker_roar', subclass: 'berserker', path: 2, tier: 1, name: 'Rugido', emoji: '🦁', rarity: 'comun',
    text: '{dmg} de daño y Débil ({turns}) a todos.', cooldown: 5, target: 'enemies', inflict: ['weak'],
    ranks: three({ dmg: 0.29, turns: 1 }, { dmg: 0.4, turns: 1 }, { dmg: 0.46, turns: 2 }),
  },
  {
    id: 'berserker_brother', subclass: 'berserker', path: 2, tier: 2, name: 'Hermano de Sangre', emoji: '🫂', rarity: 'raro',
    text: 'Pierdes un {cost} de tu vida y curas un {heal} al más herido.', cooldown: 5, target: 'weakest',
    ranks: three({ cost: 0.08, heal: 0.25 }, { cost: 0.08, heal: 0.31 }, { cost: 0.08, heal: 0.37 }),
  },
  {
    id: 'berserker_laststand', subclass: 'berserker', path: 2, tier: 3, name: 'Última Resistencia', emoji: '🚨', rarity: 'legendario',
    text: 'Todos te atacan. Ganas Furia ({turns}) y Escudo del {shield}.', cooldown: 5, target: 'self', grant: ['fury', 'shield'], taunt: true,
    extra: 'Además te curas un 10% de tu vida.',
    ranks: three({ turns: 2, shield: 0.23, heal: 0.1 }, { turns: 3, shield: 0.27, heal: 0.1 }, { turns: 3, shield: 0.33, heal: 0.1 }),
  },
];

/** Skill scrolls: one rank, any class, no talent points. */
export const SCROLL_SKILLS: TreeSkill[] = [
  {
    id: 'scroll_gust', subclass: null, path: 0, tier: 1, name: 'Vendaval', emoji: '🌪️', rarity: 'raro',
    text: '{dmg} de daño a todos los enemigos.', cooldown: 4, target: 'enemies', ranged: true, ranks: [{ dmg: 0.65 }],
  },
  {
    id: 'scroll_oak', subclass: null, path: 0, tier: 1, name: 'Piel de Roble', emoji: '🌳', rarity: 'raro',
    text: 'Ganas Escudo del {shield} y Regeneración ({turns}).', cooldown: 5, target: 'self', grant: ['shield', 'regen'],
    ranks: [{ shield: 0.1, turns: 2 }],
  },
  {
    id: 'scroll_bolt', subclass: null, path: 0, tier: 1, name: 'Rayo Certero', emoji: '⚡', rarity: 'epico',
    text: '{dmg} de daño y {chance} de dejarlo Aturdido.', cooldown: 5, target: 'enemy', ranged: true, inflict: ['stun'],
    ranks: [{ dmg: 1.7, chance: 0.25 }],
  },
  {
    id: 'scroll_song', subclass: null, path: 0, tier: 1, name: 'Canto de Vida', emoji: '🎶', rarity: 'epico',
    text: 'Cura un {heal} de vida a todo el grupo.', cooldown: 6, target: 'party', ranks: [{ heal: 0.18 }],
  },
  {
    id: 'scroll_dragon', subclass: null, path: 0, tier: 1, name: 'Filo del Dragón', emoji: '🐉', rarity: 'legendario',
    text: '{dmg} de daño y Quemadura.', cooldown: 8, target: 'enemy', inflict: ['burn'], ranks: [{ dmg: 2.6 }],
  },
  {
    id: 'scroll_eclipse', subclass: null, path: 0, tier: 1, name: 'Eclipse', emoji: '🌘', rarity: 'legendario',
    text: '{dmg} de daño y Débil ({turns}) a todos.', cooldown: 8, target: 'enemies', ranged: true, inflict: ['weak'],
    ranks: [{ dmg: 0.9, turns: 2 }],
  },
  // Phase 36: from the captains of Solceniza
  {
    id: 'scroll_muro_fuego', subclass: null, path: 0, tier: 1, name: 'Muro de Fuego', emoji: '🧱', rarity: 'raro',
    text: '{dmg} de daño y Quemadura. Ganas Escudo del {shield}.', cooldown: 5, target: 'enemy', ranged: true, inflict: ['burn'],
    grant: ['shield'], self: true, world: 'solceniza', ranks: [{ dmg: 0.9, shield: 0.12 }],
  },
  {
    id: 'scroll_lluvia_ceniza', subclass: null, path: 0, tier: 1, name: 'Lluvia de Ceniza', emoji: '🌋', rarity: 'epico',
    text: '{dmg} de daño, Quemadura y Débil ({turns}) a todos.', cooldown: 6, target: 'enemies', ranged: true, inflict: ['burn', 'weak'],
    world: 'solceniza', ranks: [{ dmg: 0.6, turns: 2 }],
  },
];

export const TREE_SKILLS_BY_ID: Record<string, TreeSkill> = Object.fromEntries(
  [...TREE_SKILLS, ...SCROLL_SKILLS].map((s) => [s.id, s])
);

export function treeOf(subclass: SubclassId | null | undefined): TreeSkill[] {
  return subclass ? TREE_SKILLS.filter((s) => s.subclass === subclass) : [];
}

/** Text of a skill with the numbers of a rank (1-3). */
export function skillText(skill: TreeSkill, rank = 1): string {
  const r = skill.ranks[Math.max(0, Math.min(skill.ranks.length, rank) - 1)];
  return skill.text.replace(/\{(\w+)\}/g, (_m, key: string) => {
    const v = r[key as keyof TreeRank] ?? 0;
    if (key === 'dmg' || key === 'lose' || key === 'riposte') return `x${v}`;
    if (key === 'turns') return `${v} turno${v === 1 ? '' : 's'}`;
    if (key === 'spirits') return `${v} ${v === 1 ? 'vez' : 'veces'}`;
    if (key === 'dodge') return `+${v} perfecta${v === 1 ? '' : 's'}`;
    if (key === 'duo') return String(v);
    if (key === 'cdCut') return String(v * MANA_PER_CD_TURN);
    return `${Math.round(v * 100)}%`;
  });
}

/** Phase 46: where the fight keeps that a player already used a `once` skill (combat.traitState). */
export const onceKey = (skillId: string): string => `once:${skillId}`;

/** Scrolls are bag items: using one teaches its skill. */
export const SCROLL_ITEMS: Record<string, ItemDef> = Object.fromEntries(
  SCROLL_SKILLS.map((s) => [
    s.id,
    {
      id: s.id,
      name: `Pergamino: ${s.name}`,
      kind: 'consumable',
      rarity: s.rarity,
      description: `Úsalo para aprender ${s.emoji} ${s.name}: ${skillText(s)}`,
    } satisfies ItemDef,
  ])
);

// ---------------------------------------------------------------------------
// Rules shared by the server (checks) and the client (what to show)
// ---------------------------------------------------------------------------

/** The part of a player the talent rules need. */
export interface TalentOwner {
  level?: number;
  subclass?: SubclassId | null;
  talents?: Record<string, number>;
  scrolls?: string[];
}

export function talentPointsTotal(level: number): number {
  return Math.min(TALENT.cap, Math.floor(Math.max(1, level) / TALENT.levelStep));
}
export function talentPointsSpent(p: TalentOwner): number {
  return Object.values(p.talents ?? {}).reduce((a, n) => a + n, 0);
}
export function talentPointsLeft(p: TalentOwner): number {
  return Math.max(0, talentPointsTotal(p.level ?? 1) - talentPointsSpent(p));
}

/** 0 = free. */
export function respecCost(level: number): number {
  return level < TALENT.freeRespecBelow ? 0 : TALENT.respecBase + TALENT.respecPerLevel * level;
}

/** Learned skill that locks this one (exclusive pair or another Legendario), if any. */
export function lockedBy(p: TalentOwner, skill: TreeSkill): TreeSkill | null {
  const mine = p.talents ?? {};
  return (
    treeOf(skill.subclass).find(
      (o) =>
        o.id !== skill.id &&
        (mine[o.id] ?? 0) > 0 &&
        ((skill.tier === 3 && o.tier === 3) || Boolean(skill.exclusive && o.exclusive))
    ) ?? null
  );
}

/** Why the next rank cannot be bought, or null when it can. */
export function talentError(p: TalentOwner, skill: TreeSkill): string | null {
  if (!skill.subclass || skill.subclass !== p.subclass) return 'Ese talento no es de tu subclase.';
  const mine = p.talents ?? {};
  if ((mine[skill.id] ?? 0) >= skill.ranks.length) return 'Ya está al rango máximo.';
  const lock = lockedBy(p, skill);
  if (lock) return `Bloqueado: ya tienes ${lock.name}.`;
  if (skill.tier > 1) {
    const prev = treeOf(skill.subclass).find((o) => o.path === skill.path && o.tier === skill.tier - 1);
    if (prev && !mine[prev.id]) return `Primero aprende ${prev.name}.`;
  }
  if (talentPointsLeft(p) <= 0) return 'No te quedan puntos de talento.';
  return null;
}

/** Rank the player has of a tree or scroll skill (0 = not learned). */
export function skillRank(p: TalentOwner, skillId: string): number {
  const skill = TREE_SKILLS_BY_ID[skillId];
  if (!skill) return 0;
  if (!skill.subclass) return (p.scrolls ?? []).includes(skillId) ? 1 : 0;
  return skill.subclass === p.subclass ? Math.min(skill.ranks.length, p.talents?.[skillId] ?? 0) : 0;
}

/** Keeps only a legal set of talents (saves, subclass changes): learns them again one by one. */
export function cleanTalents(p: TalentOwner, raw: unknown): Record<string, number> {
  const wanted = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const owner: TalentOwner = { level: p.level, subclass: p.subclass, talents: {} };
  for (const skill of [...treeOf(p.subclass)].sort((a, b) => a.tier - b.tier)) {
    const want = Math.floor(Number(wanted[skill.id]) || 0);
    for (let i = 0; i < want && !talentError(owner, skill); i++) {
      owner.talents = { ...owner.talents, [skill.id]: (owner.talents?.[skill.id] ?? 0) + 1 };
    }
  }
  return owner.talents ?? {};
}

export function cleanScrolls(raw: unknown): string[] {
  return Array.isArray(raw) ? SCROLL_SKILLS.map((s) => s.id).filter((id) => raw.includes(id)) : [];
}
