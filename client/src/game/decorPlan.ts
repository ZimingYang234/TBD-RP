// Phase 34: which decorations are baked in the ground and which ones stay as sprites (somebody can walk behind them).
import { DECOR_BY_ID, TILE_SIZE, decorBlocked, isOpenGround, isRock, isSolid, type DecorDef, type DecorPiece, type RegionMap } from '@tbd/shared';
import type { GraphicsQuality } from '../ui/quality';
import type { DecorPart } from './mapAtlas';
import { VENT, VENT_HEIGHT } from './emberLayer';
import { firesOf } from './fires';

/** Who walks takes this much room around its square, in squares (a group of enemies is the widest). */
const WALKER_SIDE = 0.65;
/** Radius in squares of a flame, which is drawn between the pieces. */
const FLAME_ROOM = 1;

interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** One picture (or half of one) in px of the map. */
export interface PlannedPart extends Box {
  piece: DecorPiece;
  def: DecorDef;
  part: DecorPart;
}

export interface DecorPlan {
  /** Baked under the shadows of the ground. */
  flat: PlannedPart[];
  /** Baked over them, from back to front. */
  standing: PlannedPart[];
  /** `order`: place in the list of the map, for pieces on the same line. */
  sprites: Array<PlannedPart & { order: number }>;
}

const overlap = (a: Box, b: Box): boolean => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;

/** Boxes by square, to find quickly the ones that touch another one. */
class BoxIndex {
  private readonly rows = new Map<number, Box[]>();

  add(box: Box): void {
    for (let r = Math.floor(box.top / TILE_SIZE); r * TILE_SIZE < box.bottom; r++) {
      const row = this.rows.get(r);
      if (row) row.push(box);
      else this.rows.set(r, [box]);
    }
  }

  touches(box: Box): boolean {
    for (let r = Math.floor(box.top / TILE_SIZE); r * TILE_SIZE < box.bottom; r++) {
      if (this.rows.get(r)?.some((other) => overlap(box, other))) return true;
    }
    return false;
  }
}

function partsOf(piece: DecorPiece, def: DecorDef): PlannedPart[] {
  const w = def.dw * TILE_SIZE;
  const left = (piece.x + def.w / 2) * TILE_SIZE - w / 2;
  const bottom = (piece.y + 1) * TILE_SIZE;
  const top = bottom - def.dh * TILE_SIZE;
  const box = { piece, def, left, right: left + w };
  if (def.dh <= def.h) return [{ ...box, part: 'whole', top, bottom }];
  const middle = bottom - def.h * TILE_SIZE;
  return [
    { ...box, part: 'roof', top, bottom: middle },
    { ...box, part: 'foot', top: middle, bottom },
  ];
}

export function planDecor(map: RegionMap, quality: GraphicsQuality): DecorPlan {
  const plan: DecorPlan = { flat: [], standing: [], sprites: [] };
  const blocked = decorBlocked(map);
  const walkable = (x: number, y: number): boolean => {
    const tile = map.tiles[y]?.[x];
    return tile !== undefined && !isSolid(tile) && !blocked.has(`${x},${y}`);
  };
  /** Can somebody whose feet are higher on the screen than this piece be hidden by this part? */
  const hides = (p: PlannedPart): boolean => {
    for (let y = Math.max(0, Math.floor(p.top / TILE_SIZE)); y < p.piece.y; y++) {
      for (let x = Math.floor(p.left / TILE_SIZE - 1 - WALKER_SIDE) + 1; (x - WALKER_SIDE) * TILE_SIZE < p.right; x++) {
        if (walkable(x, y)) return true;
      }
    }
    return false;
  };

  // What is drawn between the ground and the pieces: markers, signs, portals, the ripples of the water and the glow of the lava
  const between = new BoxIndex();
  const addSquare = (x: number, y: number): void =>
    between.add({ left: x * TILE_SIZE, top: y * TILE_SIZE, right: (x + 1) * TILE_SIZE, bottom: (y + 1) * TILE_SIZE });
  map.tiles.forEach((row, y) =>
    row.forEach((tile, x) => {
      const moves = tile === 'water' || tile === 'lava' || tile === 'cracked_glow';
      if (moves ? quality === 'low' : isRock(tile) || isOpenGround(tile)) return;
      addSquare(x, y);
    })
  );
  for (const { x, y } of [...(map.signs ?? []), ...(map.secrets ?? [])]) addSquare(x, y);

  // A baked picture is under every sprite, so one that covers a sprite has to be a sprite too
  const sprites = new BoxIndex();
  const flames = quality === 'low' ? [] : firesOf(map).filter((f) => f.flame);
  const pieces = (map.decor ?? [])
    .map((piece, order) => ({ piece, order, def: DECOR_BY_ID[piece.id] }))
    .filter((p) => p.def);
  const level = ({ piece, def }: { piece: DecorPiece; def: DecorDef }): number => (def.layer === 'flat' ? -1 : piece.y + (def.layer === 'cover' ? 0.5 : 0));
  pieces.sort((a, b) => level(a) - level(b) || a.order - b.order);
  for (const { piece, order, def } of pieces) {
    for (const p of partsOf(piece, def)) {
      const flat = def.layer === 'flat';
      // High quality keeps the plants that cover the feet of who walks through them
      const sprite = between.touches(p) || (!flat && ((def.layer === 'cover' && quality === 'high') || hides(p) || sprites.touches(p)));
      if (sprite) {
        plan.sprites.push({ ...p, order });
        sprites.add(p);
      } else (flat ? plan.flat : plan.standing).push(p);
    }
    if (piece.id === VENT && quality !== 'low') {
      const [x, y] = [piece.x * TILE_SIZE, (piece.y + 1) * TILE_SIZE];
      sprites.add({ left: x, top: y - VENT_HEIGHT * TILE_SIZE, right: x + TILE_SIZE, bottom: y });
    }
    for (const f of flames) {
      if (f.piece !== piece) continue;
      const r = FLAME_ROOM * TILE_SIZE;
      sprites.add({ left: f.x - r, top: f.y - r, right: f.x + r, bottom: f.y + r });
    }
  }
  return plan;
}
