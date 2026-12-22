import { FOG_RADIUS } from './constants.js';

/**
 * Phase 24B: fog of war of one map, one bit per square (1 = explored), row by row.
 * The server keeps it as base64 per room and map; the client opens the same squares as players walk.
 */

// Both exist in Node and in every browser, but this package has no DOM or Node types.
declare function atob(data: string): string;
declare function btoa(data: string): string;

function fogBytes(width: number, height: number): number {
  return Math.ceil((width * height) / 8);
}

/** Missing, damaged or from another map size: everything hidden. */
export function decodeFog(saved: unknown, width: number, height: number): Uint8Array {
  const mask = new Uint8Array(fogBytes(width, height));
  if (typeof saved !== 'string' || !saved) return mask;
  try {
    const raw = atob(saved);
    if (raw.length !== mask.length) return mask;
    for (let i = 0; i < raw.length; i++) mask[i] = raw.charCodeAt(i);
  } catch {
    // not base64: hidden
  }
  return mask;
}

export function encodeFog(mask: Uint8Array): string {
  let raw = '';
  for (const byte of mask) raw += String.fromCharCode(byte);
  return btoa(raw);
}

export function isExplored(mask: Uint8Array, width: number, x: number, y: number): boolean {
  const i = y * width + x;
  return (mask[i >> 3] & (1 << (i & 7))) !== 0;
}

/** Opens the squares around a player. Returns the ones that were hidden. */
export function revealFog(mask: Uint8Array, width: number, height: number, x: number, y: number): Array<{ x: number; y: number }> {
  const opened: Array<{ x: number; y: number }> = [];
  for (let sy = Math.max(0, y - FOG_RADIUS); sy <= Math.min(height - 1, y + FOG_RADIUS); sy++) {
    for (let sx = Math.max(0, x - FOG_RADIUS); sx <= Math.min(width - 1, x + FOG_RADIUS); sx++) {
      // r * (r + 1) instead of r * r: a rounder circle, without single squares sticking out
      if ((sx - x) ** 2 + (sy - y) ** 2 > FOG_RADIUS * (FOG_RADIUS + 1)) continue;
      if (isExplored(mask, width, sx, sy)) continue;
      const i = sy * width + sx;
      mask[i >> 3] |= 1 << (i & 7);
      opened.push({ x: sx, y: sy });
    }
  }
  return opened;
}
