// Phase 32: side quests, shared by the room: villager requests, hunts and collectibles.
// New ones are only data in this file (the squares of the collectibles can be moved in the map editor).
import { ITEMS_BY_ID, type EnemyRole } from './constants.js';
import type { DialogueLine, EnemySpecial, EnemyTellKind, MapCollectibleDef, MapNpcDef } from './types.js';

export interface SideReward {
  gold: number;
  /** Item id for each player. */
  item?: string;
}

/** A thing on the ground: its picture is art type "items". */
export interface SideThing {
  art: string;
  emoji: string;
  name: string;
}

export type RequestGoal =
  /** Beat this many of an enemy, in any map. */
  | { type: 'kill'; enemy: string; count: number }
  /** Whoever carries the item gives it to the villager. */
  | { type: 'bring'; item: string }
  /** Something lost on a square, only there while the request is open. */
  | { type: 'find'; thing: SideThing; map: string; x: number; y: number }
  /** The request ends talking to this villager. */
  | { type: 'talk'; npc: string; name: string; map: string };

export interface VillagerRequest {
  /** Unique in this whole file and never changed: saves keep it. */
  id: string;
  title: string;
  /** Villager id and its map. */
  giver: string;
  map: string;
  goal: RequestGoal;
  /** Text of the quest log. */
  text: string;
  /** What the villager says to ask, while it waits, and at the end (said by the one of "talk"). */
  ask: string[];
  waiting: string;
  thanks: string[];
  /** Besides the EXP of XP_REWARD.request. For each player. */
  reward: SideReward;
}

export interface HuntDef {
  id: string;
  name: string;
  emoji: string;
  map: string;
  /** Lines of the poster on the board. */
  poster: string;
  /** Its home: it walks a short route around here. */
  x: number;
  y: number;
  role: EnemyRole;
  initiativeMod: number;
  special: EnemySpecial;
  tell: EnemyTellKind;
  /** Over a normal enemy of its role (it is always an elite too). */
  hpMult: number;
  dmgMult: number;
  /** Who comes with it in a group of 2 or more. */
  friends: [string, string];
  /** Besides XP_REWARD.hunt and a skill scroll. */
  reward: SideReward;
}

export interface CollectibleSet {
  id: string;
  /** Plural, for the counter. */
  name: string;
  thing: SideThing;
  /** Where to look, in the quest log. */
  hint: string;
  /** Besides XP_REWARD.collectibleSet. */
  reward: SideReward;
  /** Used while the map file has no "collectibles" section. */
  spots: MapCollectibleDef[];
}

export const VILLAGER_REQUESTS: VillagerRequest[] = [
  {
    id: 'pet-calabazas',
    title: 'Lobos en el huerto',
    giver: 'granjero',
    map: 'valderroble',
    goal: { type: 'kill', enemy: 'Lobo Huargo', count: 5 },
    text: 'Vence a 5 Lobos Huargo. Rondan por el Bosque del Roble.',
    ask: ['Primero los trasgos, y ahora los lobos. Esta mañana faltaban dos gallinas.', 'Si vencéis a 5 Lobos Huargo, la manada se lo pensará. ¿Me ayudáis?'],
    waiting: 'Aún los oigo aullar de noche. Volved cuando caigan 5.',
    thanks: ['¡Anoche dormí de un tirón! Ni un aullido.', 'Tomad. Lo guardaba para comprar otra valla.'],
    reward: { gold: 50, item: 'potion' },
  },
  {
    id: 'pet-peonza',
    title: 'La peonza de Pablito',
    giver: 'nino',
    map: 'valderroble',
    goal: { type: 'find', thing: { art: 'lost_top', emoji: '🪀', name: 'Peonza de Pablito' }, map: 'valderroble', x: 13, y: 37 },
    text: 'Busca la peonza al oeste de la aldea, al sur del camino de la Mina.',
    ask: ['¡Eh! Se me cayó la peonza cuando huíamos de los trasgos.', 'Fue al oeste, al sur del camino de la Mina. Me la hizo mi padre...'],
    waiting: '¿La habéis visto? Es roja, con una raya blanca.',
    thanks: ['¡Mi peonza! ¡Y aún gira!', 'Esto es todo lo que tengo ahorrado. Para vosotros.'],
    reward: { gold: 40 },
  },
  {
    id: 'pet-bomba',
    title: 'Un plan para la puerta',
    giver: 'guardia',
    map: 'valderroble',
    goal: { type: 'bring', item: 'bomb' },
    text: 'Lleva una Bomba a la Guardia Marta. El mercader las vende.',
    ask: ['Si Gruk vuelve a salir, quiero recibirlo con algo que haga ruido.', 'Traedme una Bomba. El mercader de la plaza tiene.'],
    waiting: 'Sigo esperando esa Bomba. Que me la dé quien la lleve.',
    thanks: ['Perfecta. La enterraré justo delante de la puerta.', 'El pueblo os paga el gasto, y algo más.'],
    reward: { gold: 70, item: 'potion' },
  },
  {
    id: 'pet-hermano',
    title: 'Noticias para Rosa',
    giver: 'aldeana',
    map: 'valderroble',
    goal: { type: 'talk', npc: 'lenador', name: 'Leñador Iván', map: 'valderroble-bosque' },
    text: 'Pregunta por Rosa al Leñador Iván, en el Bosque del Roble.',
    ask: ['Mi hermano Iván estaba en el Bosque cuando llegaron los trasgos.', 'Es leñador. Si lo encontráis, decidle que estoy viva.'],
    waiting: '¿Habéis encontrado a mi hermano Iván? Es leñador, en el Bosque.',
    thanks: ['¿Rosa está viva? ¡Gracias al roble!', 'Decidle que volveré en cuanto el camino sea seguro. Y tomad, por las molestias.'],
    reward: { gold: 40, item: 'potion' },
  },
  {
    id: 'pet-hacha',
    title: 'El hacha del leñador',
    giver: 'lenador',
    map: 'valderroble-bosque',
    goal: { type: 'find', thing: { art: 'lost_axe', emoji: '🪓', name: 'Hacha de Iván' }, map: 'valderroble-bosque', x: 36, y: 52 },
    text: 'Busca el hacha de Iván en el claro del sur del Bosque.',
    ask: ['Solté el hacha para correr más. Sin ella no soy nadie.', 'Se quedó en el claro del sur. Cuidado, hay arqueros en el sendero.'],
    waiting: 'Mi hacha sigue en el claro del sur. No me atrevo a ir solo.',
    thanks: ['¡Mi vieja amiga! Y sin una mella.', 'Con esto vuelvo a trabajar. Tomad vuestra parte.'],
    reward: { gold: 60 },
  },
  {
    id: 'pet-mina',
    title: 'Devolvednos la mina',
    giver: 'minero',
    map: 'valderroble-mina',
    goal: { type: 'kill', enemy: 'Trasgo Minero', count: 5 },
    text: 'Vence a 5 Trasgos Mineros en la Mina Abandonada.',
    ask: ['Esos trasgos cavan sin poner ni una viga. ¡Nos van a hundir la aldea!', 'Echad a 5 Trasgos Mineros y los demás soltarán el pico.'],
    waiting: 'Todavía oigo sus picos. Faltan mineros por echar.',
    thanks: ['¡Escuchad! Nada. Qué maravilla.', 'Quedaos esto. Lo saqué yo de la veta buena, antes de todo esto.'],
    reward: { gold: 60, item: 'bomb' },
  },
];

export const HUNTS: HuntDef[] = [
  {
    id: 'caza-garrarroja',
    name: 'Garrarroja',
    emoji: '🐺',
    map: 'valderroble-bosque',
    poster: 'SE BUSCA: Garrarroja, el huargo tuerto. Ronda la guarida del sureste, en el Bosque del Roble.',
    x: 68,
    y: 51,
    role: 'normal',
    initiativeMod: 4,
    special: 'poison',
    tell: 'howl',
    hpMult: 1.4,
    dmgMult: 1.15,
    friends: ['Lobo Huargo', 'Lobo Huargo'],
    reward: { gold: 80 },
  },
  {
    id: 'caza-muelapiedra',
    name: 'Muelapiedra',
    emoji: '👹',
    map: 'valderroble-mina',
    poster: 'SE BUSCA: Muelapiedra, el trasgo que come rocas. Lo vieron en las galerías del sureste de la Mina.',
    x: 68,
    y: 49,
    role: 'tank',
    initiativeMod: 1,
    special: 'shield',
    tell: 'bomb',
    hpMult: 1.4,
    dmgMult: 1.15,
    friends: ['Trasgo Minero', 'Murciélago Vampiro'],
    reward: { gold: 100 },
  },
];

const spots = (...list: Array<[number, number]>): MapCollectibleDef[] => list.map(([x, y], i) => ({ id: `c${i + 1}`, x, y }));

/** One set per map. */
export const COLLECTIBLE_SETS: Record<string, CollectibleSet> = {
  valderroble: {
    id: 'set-treboles',
    name: 'Tréboles de la suerte',
    thing: { art: 'collect_clover', emoji: '🍀', name: 'Trébol de la suerte' },
    hint: 'Crecen junto a las casas y en los bordes de la aldea.',
    reward: { gold: 80, item: 'amulet_dice' },
    spots: spots([47, 10], [31, 52], [11, 16], [78, 58], [56, 39], [78, 27]),
  },
  'valderroble-bosque': {
    id: 'set-bellotas',
    name: 'Bellotas doradas',
    thing: { art: 'collect_acorn', emoji: '🌰', name: 'Bellota dorada' },
    hint: 'Están en los rincones de los claros.',
    reward: { gold: 100, item: 'amulet_flask' },
    spots: spots([43, 58], [17, 7], [49, 9], [77, 37], [66, 56], [33, 47]),
  },
  'valderroble-mina': {
    id: 'set-cristales',
    name: 'Cristales azules',
    thing: { art: 'collect_crystal', emoji: '💎', name: 'Cristal azul' },
    hint: 'Brillan al fondo de las galerías.',
    reward: { gold: 100, item: 'armor_steel' },
    spots: spots([18, 39], [63, 19], [27, 11], [69, 56], [44, 37], [32, 56]),
  },
  'valderroble-campamento': {
    id: 'set-estandartes',
    name: 'Estandartes robados',
    thing: { art: 'collect_banner', emoji: '🚩', name: 'Estandarte robado' },
    hint: 'Los trasgos los tiraron por las esquinas del campamento.',
    reward: { gold: 120, item: 'amulet_whistle' },
    spots: spots([18, 40], [63, 58], [78, 1], [1, 1], [33, 12], [78, 32]),
  },
};
export const MAX_COLLECTIBLES = 12;
/** Squares around a player where a collectible shows. */
export const COLLECTIBLE_SIGHT = 3;

/** Phase 32: villagers added to a map whose file does not have them (the hunt board). */
export const SIDE_NPCS: Record<string, Array<MapNpcDef & { lines: DialogueLine[] }>> = {
  valderroble: [
    { id: 'tablon-caza', name: 'Tablón de caza', pic: 'tablon_caza', emoji: '📋', x: 40, y: 26, role: 'caza', lines: [{ text: 'Recompensas por monstruos peligrosos.' }] },
  ],
};

/** Every id that can be paid, to check saved ones. */
export const SIDE_IDS: ReadonlySet<string> = new Set([...VILLAGER_REQUESTS, ...HUNTS, ...Object.values(COLLECTIBLE_SETS)].map((q) => q.id));

/** Progress of a room (saved with it). */
export interface SideState {
  /** Requests and hunts taken: id -> progress (enemies beaten, or 1 = thing found). */
  active: Record<string, number>;
  /** Requests, hunts and sets finished. */
  done: string[];
  /** Collectibles found: "map:id". */
  found: string[];
}

export const emptySide = (): SideState => ({ active: {}, done: [], found: [] });

/** A thing on the current map that a player can pick up. */
export interface SideSpot {
  id: string;
  kind: 'lost' | 'collectible';
  x: number;
  y: number;
}

/** What the client gets. */
export interface PublicSide extends SideState {
  /** On the current map. */
  spots: SideSpot[];
  /** Collectibles of each map. */
  sets: Record<string, { found: number; total: number }>;
}

interface SideRoom {
  side?: SideState;
  players: Array<{ inventory?: Record<string, number> }>;
}

export type RequestStatus = 'new' | 'active' | 'ready' | 'done';

export function requestStatus(q: VillagerRequest, room: SideRoom): RequestStatus {
  const side = room.side;
  if (side?.done.includes(q.id)) return 'done';
  const progress = side?.active[q.id];
  if (progress === undefined) return 'new';
  switch (q.goal.type) {
    case 'kill':
      return progress >= q.goal.count ? 'ready' : 'active';
    case 'find':
      return progress > 0 ? 'ready' : 'active';
    case 'bring': {
      const { item } = q.goal;
      return room.players.some((p) => (p.inventory?.[item] ?? 0) > 0) ? 'ready' : 'active';
    }
    case 'talk':
      return 'ready';
  }
}

/** Who ends the request. */
export function requestEnd(q: VillagerRequest): { npc: string; map: string } {
  return q.goal.type === 'talk' ? { npc: q.goal.npc, map: q.goal.map } : { npc: q.giver, map: q.map };
}

/** Next thing to do in a request that was taken. */
export function requestLine(q: VillagerRequest, room: SideRoom): string {
  if (requestStatus(q, room) === 'ready' && q.goal.type !== 'talk') return '¡Hecho! Vuelve a por la recompensa.';
  return q.text;
}

/** Villagers of this map with a mark over their head because of a request. */
export function sideMarks(room: SideRoom & { regionId: string }): string[] {
  if (!room.side) return [];
  const out: string[] = [];
  for (const q of VILLAGER_REQUESTS) {
    const status = requestStatus(q, room);
    const end = requestEnd(q);
    if (status === 'new' && q.map === room.regionId) out.push(q.giver);
    if (status === 'ready' && end.map === room.regionId) out.push(end.npc);
  }
  const { active, done } = room.side;
  if (HUNTS.some((h) => active[h.id] === undefined && !done.includes(h.id))) {
    for (const n of SIDE_NPCS[room.regionId] ?? []) if (n.role === 'caza') out.push(n.id);
  }
  return out;
}

export function sideThing(spot: Pick<SideSpot, 'id' | 'kind'>, map: string): SideThing | null {
  if (spot.kind === 'collectible') return COLLECTIBLE_SETS[map]?.thing ?? null;
  const goal = VILLAGER_REQUESTS.find((q) => q.id === spot.id)?.goal;
  return goal?.type === 'find' ? goal.thing : null;
}

/** "50 oro · Poción" */
export function rewardText(r: SideReward): string {
  return [`${r.gold} oro`, r.item ? (ITEMS_BY_ID[r.item]?.name ?? r.item) : ''].filter(Boolean).join(' · ');
}
