// Phase 27: decorations on top of the ground (trees, houses, tents...) and the extra ground types.
import type { DecorPiece, RegionMap, TileType } from './types.js';

export type DecorGroup = 'nature' | 'village' | 'interior' | 'dungeon' | 'volcano';

/**
 * flat: lies on the ground, under everybody. stand: sorted by its bottom line with the players.
 * cover: like stand, but it also hides the feet of a player on its own square (tall grass).
 */
export type DecorLayer = 'flat' | 'stand' | 'cover';

export interface DecorDef {
  id: string;
  name: string;
  group: DecorGroup;
  /** Footprint in squares. The anchor of a placed piece is its bottom-left square. */
  w: number;
  h: number;
  /** Drawn size in squares: centred on the footprint, standing on its bottom line. */
  dw: number;
  dh: number;
  blocks: boolean;
  layer: DecorLayer;
  /** Footprint squares that never block (doors): [from the left, from the bottom]. */
  open?: Array<[number, number]>;
  /** Can be turned in steps of 90 degrees (1x1 only). */
  turns?: boolean;
  /** The picture fills its whole box, so pieces side by side join up. */
  fill?: boolean;
}

export const DECOR_GROUP_NAMES: Record<DecorGroup, string> = {
  nature: 'Naturaleza',
  village: 'Aldea',
  interior: 'Interior',
  dungeon: 'Trasgos y mazmorra',
  volcano: 'Volcán',
};

/** Most pieces one map can hold. */
export const MAX_DECOR = 1500;

type Extra = Partial<Pick<DecorDef, 'layer' | 'open' | 'turns' | 'fill'>>;
const def = (
  group: DecorGroup,
  id: string,
  name: string,
  [w, h]: [number, number],
  [dw, dh]: [number, number],
  blocks: boolean,
  extra: Extra = {}
): DecorDef => ({ id, name, group, w, h, dw, dh, blocks, layer: 'stand', ...extra });

/** Phase 42: a trigger with `lights` turns the unlit braziers next to it into lit ones. */
export const BRAZIER_UNLIT = 'brazier_unlit';
export const BRAZIER_LIT = 'brazier_lit';
/** The unlit braziers a trigger at (x, y) lights. */
export function braziersBy(decor: readonly DecorPiece[] | undefined, x: number, y: number): DecorPiece[] {
  return (decor ?? []).filter((d) => d.id === BRAZIER_UNLIT && Math.abs(d.x - x) <= 1 && Math.abs(d.y - y) <= 1);
}

const SMALL_DOOR: Extra = { open: [[1, 0]] };

export const DECOR_DEFS: DecorDef[] = [
  def('nature', 'oak', 'Roble', [1, 1], [2, 2.5], true),
  def('nature', 'pine', 'Pino', [1, 1], [1.5, 2.75], true),
  def('nature', 'bush', 'Arbusto', [1, 1], [1, 1], true),
  def('nature', 'flowers_red', 'Flores rojas', [1, 1], [1, 1], false, { layer: 'flat' }),
  def('nature', 'flowers_yellow', 'Flores amarillas', [1, 1], [1, 1], false, { layer: 'flat' }),
  def('nature', 'flowers_blue', 'Flores azules', [1, 1], [1, 1], false, { layer: 'flat' }),
  def('nature', 'rock_small', 'Roca pequeña', [1, 1], [1, 1], true),
  def('nature', 'rock_big', 'Roca grande', [2, 1], [2, 1.75], true),
  def('nature', 'tall_grass', 'Hierba alta', [1, 1], [1, 1], false, { layer: 'cover' }),
  def('nature', 'mushrooms', 'Setas', [1, 1], [1, 1], false, { layer: 'flat' }),
  def('nature', 'log', 'Tronco caído', [2, 1], [2, 1], true),
  def('nature', 'stump', 'Tocón', [1, 1], [1, 1], true),
  // Phase 27B: autumn and dead
  def('nature', 'oak_autumn', 'Roble otoñal', [1, 1], [2, 2.5], true),
  def('nature', 'birch', 'Abedul', [1, 1], [1.5, 2.75], true),
  def('nature', 'birch_autumn', 'Abedul otoñal', [1, 1], [1.5, 2.75], true),
  def('nature', 'dead_tree', 'Árbol seco', [1, 1], [2, 2.5], true),
  def('nature', 'dead_bush', 'Matorral seco', [1, 1], [1, 1], true),
  def('nature', 'fallen_leaves', 'Hojas caídas', [1, 1], [1, 1], false, { layer: 'flat' }),
  def('nature', 'leaf_pile', 'Montón de hojas', [1, 1], [1, 1], false, { layer: 'cover' }),
  def('nature', 'pumpkins', 'Calabazas', [1, 1], [1, 1], true),
  def('nature', 'haystack', 'Pajar', [2, 1], [2, 1.75], true),

  def('village', 'house_small_red', 'Casa pequeña roja', [3, 3], [3, 4], true, SMALL_DOOR),
  def('village', 'house_small_blue', 'Casa pequeña azul', [3, 3], [3, 4], true, SMALL_DOOR),
  def('village', 'house_small_straw', 'Casa pequeña de paja', [3, 3], [3, 4], true, SMALL_DOOR),
  def('village', 'house_big_red', 'Casa grande roja', [4, 4], [4, 5], true, SMALL_DOOR),
  def('village', 'house_big_blue', 'Casa grande azul', [4, 4], [4, 5], true, SMALL_DOOR),
  def('village', 'house_big_straw', 'Casa grande de paja', [4, 4], [4, 5], true, SMALL_DOOR),
  def('village', 'fence', 'Valla', [1, 1], [1, 1], true, { fill: true }),
  def('village', 'fence_side', 'Valla de lado', [1, 1], [1, 1.25], true, { fill: true }),
  def('village', 'gate', 'Puerta de valla', [1, 1], [1, 1], false, { fill: true }),
  def('village', 'well', 'Pozo', [2, 2], [2, 2.75], true),
  def('village', 'cart', 'Carro', [2, 1], [2, 1.5], true),
  def('village', 'market_stall', 'Puesto de mercado', [2, 2], [2, 2.75], true),
  def('village', 'lamp_post', 'Farola', [1, 1], [1, 2.25], false),
  def('village', 'barrels', 'Barriles', [1, 1], [1, 1.25], true),
  def('village', 'sign', 'Cartel', [1, 1], [1, 1.25], false),

  def('dungeon', 'tent', 'Tienda trasga', [2, 2], [2, 2.5], true),
  def('dungeon', 'totem', 'Tótem', [1, 1], [1, 2.25], true),
  def('dungeon', 'campfire', 'Hoguera', [1, 1], [1, 1.25], true),
  def('dungeon', 'rail', 'Raíl recto', [1, 1], [1, 1], false, { layer: 'flat', turns: true, fill: true }),
  def('dungeon', 'rail_corner', 'Raíl en curva', [1, 1], [1, 1], false, { layer: 'flat', turns: true, fill: true }),
  def('dungeon', 'mine_cart', 'Vagoneta', [1, 1], [1, 1.25], true),
  def('dungeon', 'crates', 'Cajas', [1, 1], [1, 1.5], true),
  def('dungeon', 'wall_torch', 'Antorcha de pared', [1, 1], [1, 1], false),
  def('dungeon', 'cave_entrance', 'Entrada de cueva', [3, 2], [3, 3], true, SMALL_DOOR),
  // Phase 27B: goblin camp
  def('dungeon', 'spikes', 'Estacas', [1, 1], [1, 1.25], true, { fill: true }),
  def('dungeon', 'goblin_banner', 'Estandarte trasgo', [1, 1], [1, 2.25], true),
  def('dungeon', 'cage', 'Jaula', [1, 1], [1, 1.5], true),
  def('dungeon', 'bone_pile', 'Montón de huesos', [1, 1], [1, 1], false, { layer: 'flat' }),
  def('dungeon', 'skull_pole', 'Poste de calaveras', [1, 1], [1, 2], true),
  def('dungeon', 'weapon_rack', 'Armero', [2, 1], [2, 1.5], true),
  def('dungeon', 'war_drum', 'Tambor de guerra', [1, 1], [1, 1.25], true),
  def('dungeon', 'cooking_pot', 'Olla trasga', [1, 1], [1, 1.25], true),
  def('dungeon', 'palisade', 'Empalizada', [1, 1], [1, 1.5], true, { fill: true }),

  // Phase 42: furniture
  def('interior', 'anvil', 'Yunque', [1, 1], [1, 1], true),
  def('interior', 'forge_furnace', 'Horno de forja', [2, 1], [2, 2], true),
  def('interior', 'tool_rack', 'Herramientas', [2, 1], [2, 1.5], true),
  def('interior', 'quench_barrel', 'Barril de temple', [1, 1], [1, 1], true),
  def('interior', 'bed', 'Cama', [1, 2], [1, 2], true),
  def('interior', 'herb_shelf', 'Estante de hierbas', [2, 1], [2, 1.75], true),
  def('interior', 'cauldron', 'Caldero', [1, 1], [1, 1.25], true),
  def('interior', 'potion_table', 'Mesa de pociones', [2, 1], [2, 1.25], true),
  def('interior', 'bar_counter', 'Barra de taberna', [3, 1], [3, 1.25], true, { fill: true }),
  def('interior', 'tavern_table', 'Mesa de taberna', [2, 1], [2, 1.25], true),
  def('interior', 'stool', 'Taburete', [1, 1], [1, 1], true),
  def('interior', 'kegs', 'Toneles', [1, 1], [1, 1.5], true),
  def('interior', 'fireplace', 'Chimenea', [2, 1], [2, 2], true),
  def('interior', 'bookshelf', 'Librería', [2, 1], [2, 2], true),
  def('interior', 'desk_books', 'Escritorio con libros', [2, 1], [2, 1.25], true),
  def('interior', 'globe', 'Globo terráqueo', [1, 1], [1, 1.5], true),
  def('interior', 'rug', 'Alfombra', [3, 2], [3, 2], false, { layer: 'flat' }),

  // Phase 42: volcano
  def('volcano', BRAZIER_LIT, 'Brasero encendido', [1, 1], [1, 1.5], true),
  def('volcano', BRAZIER_UNLIT, 'Brasero apagado', [1, 1], [1, 1.5], true),
  def('volcano', 'obsidian_spikes', 'Púas de obsidiana', [1, 1], [1, 1.25], true),
  def('volcano', 'obsidian_crystals', 'Cristales de obsidiana', [1, 1], [1, 1.5], true),
  def('volcano', 'ember_vent', 'Grieta con chispas', [1, 1], [1, 1], false, { layer: 'flat' }),
  def('volcano', 'lava_rock', 'Roca de lava', [1, 1], [1, 1], true),
  def('volcano', 'burned_banner', 'Estandarte quemado', [1, 1], [1, 2.25], true),
  def('volcano', 'broken_statue', 'Estatua rota', [1, 1], [1, 2], true),
  def('volcano', 'knight_skeleton', 'Esqueleto de caballero', [1, 1], [1, 1], false, { layer: 'flat' }),
];

export const DECOR_BY_ID: Record<string, DecorDef> = Object.fromEntries(DECOR_DEFS.map((d) => [d.id, d]));

/** Squares under a piece (`open` = a door: it never blocks). */
export function decorSquares(p: Pick<DecorPiece, 'id' | 'x' | 'y'>): Array<{ x: number; y: number; open: boolean }> {
  const d = DECOR_BY_ID[p.id];
  if (!d) return [];
  const out: Array<{ x: number; y: number; open: boolean }> = [];
  for (let dy = 0; dy < d.h; dy++) {
    for (let dx = 0; dx < d.w; dx++) {
      out.push({ x: p.x + dx, y: p.y - dy, open: Boolean(d.open?.some(([ox, oy]) => ox === dx && oy === dy)) });
    }
  }
  return out;
}

const NOTHING: ReadonlySet<string> = new Set();
const blockedCache = new WeakMap<DecorPiece[], ReadonlySet<string>>();

/** "x,y" of every square a decoration blocks. Portals and the spawn always stay free, so nobody gets locked in. */
export function decorBlocked(map: Pick<RegionMap, 'decor' | 'portals' | 'spawn'>): ReadonlySet<string> {
  if (!map.decor?.length) return NOTHING;
  let set = blockedCache.get(map.decor) as Set<string> | undefined;
  if (!set) {
    set = new Set();
    for (const p of map.decor) {
      if (!(p.blocks ?? DECOR_BY_ID[p.id]?.blocks)) continue;
      for (const s of decorSquares(p)) if (!s.open) set.add(`${s.x},${s.y}`);
    }
    for (const p of map.portals) set.delete(`${p.x},${p.y}`);
    set.delete(`${map.spawn.x},${map.spawn.y}`);
    blockedCache.set(map.decor, set);
  }
  return set;
}

/** Map characters of the extra ground types. */
export const GROUND_CHARS: Record<string, TileType> = {
  l: 'grass_light',
  d: 'grass_dark',
  y: 'grass_dry',
  t: 'dirt',
  s: 'sand',
  o: 'stone_floor',
  w: 'wood_floor',
  b: 'bridge',
  z: 'stairs',
  i: 'cool_rock',
  // Phase 41: volcanic ground
  v: 'basalt',
  g: 'cracked_glow',
  a: 'ash',
  r: 'volcanic_wall',
  j: 'lava',
};

/** Solid rock: nobody walks or sees through it. */
export function isRock(tile: TileType | undefined): boolean {
  return tile === 'wall' || tile === 'volcanic_wall';
}

/** Squares nobody can step on (what stands on them is in `decorBlocked`). */
export function isSolid(tile: TileType | undefined): boolean {
  return isRock(tile) || tile === 'water';
}

/** The same for the characters of a map file (the map editor uses them too). */
export const ROCK_CHARS = '#r';
export const SOLID_CHARS = `${ROCK_CHARS}~`;
export const LAVA_CHAR = 'j';

/** Phase 27B: ground types that can have a picture (art type "ground"). `turns`: each square turns or flips it, to hide the repetition. */
export const GROUND_ART = {
  grass: { name: 'Hierba', turns: true },
  grass_light: { name: 'Hierba clara', turns: true },
  grass_dark: { name: 'Hierba oscura', turns: true },
  grass_dry: { name: 'Hierba seca', turns: true },
  path: { name: 'Camino', turns: true },
  dirt: { name: 'Tierra', turns: true },
  sand: { name: 'Arena', turns: true },
  stone_floor: { name: 'Suelo de piedra', turns: false },
  wood_floor: { name: 'Suelo de madera', turns: false },
  water: { name: 'Agua', turns: false },
  wall: { name: 'Muro', turns: false },
  bridge: { name: 'Puente', turns: false },
  stairs: { name: 'Escaleras', turns: false },
  cool_rock: { name: 'Roca fría', turns: true },
  basalt: { name: 'Basalto', turns: false },
  cracked_glow: { name: 'Grieta ardiente', turns: false },
  ash: { name: 'Ceniza', turns: false },
  volcanic_wall: { name: 'Roca volcánica', turns: false },
  lava: { name: 'Lava', turns: false },
} satisfies Partial<Record<TileType, { name: string; turns: boolean }>>;
export type GroundArtId = keyof typeof GROUND_ART;

/** Plain ground with nothing on it: monsters, treasure and small finds can be here. Never lava. */
const OPEN_GROUND: ReadonlySet<TileType> = new Set<TileType>([
  'grass',
  'path',
  ...Object.values(GROUND_CHARS).filter((tile) => tile !== 'lava' && !isSolid(tile)),
]);

export function isOpenGround(tile: TileType | undefined): boolean {
  return tile !== undefined && OPEN_GROUND.has(tile);
}
