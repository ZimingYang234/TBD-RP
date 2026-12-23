// Phase 34: mixes the ground pictures of one chunk away from the main thread (it is the slowest part of a new map).
import { groundPainter, type GroundPainter, type RegionMap } from '@tbd/shared';
import { paintRect, type GroundRequest } from './groundRect';

const scope = self as unknown as {
  onmessage: ((e: MessageEvent<GroundRequest>) => void) | null;
  postMessage(message: { id: number; pixels: ArrayBuffer }, transfer: Transferable[]): void;
};

let pictures = new Map<string, Uint8ClampedArray>();
let painters = new Map<string, GroundPainter>();
let map: Pick<RegionMap, 'tiles' | 'theme'> | null = null;

scope.onmessage = ({ data }) => {
  if (data.type === 'pictures') {
    pictures = data.pictures;
    painters = new Map();
    return;
  }
  if (data.type === 'map') {
    map = data.map;
    return;
  }
  if (!map) return;
  let painter = painters.get(map.theme);
  if (!painter) {
    painter = groundPainter(data.size, map.theme, (type) => pictures.get(type) ?? null);
    painters.set(map.theme, painter);
  }
  const pixels = paintRect(painter, map, data.rect, data.size);
  scope.postMessage({ id: data.id, pixels: pixels.buffer }, [pixels.buffer]);
};
