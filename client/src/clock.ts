// Phase 30: the clock of the server, so day, night and weather are the same for everyone.
let offset: number | null = null;

/**
 * Every room message carries the server time. An old message (or a slow one) only looks earlier,
 * so the highest difference seen is the right one.
 */
export function noteServerTime(serverNow: number | undefined): void {
  if (typeof serverNow !== 'number') return;
  const diff = serverNow - Date.now();
  if (offset === null || diff > offset) offset = diff;
}

export function serverNow(): number {
  return Date.now() + (offset ?? 0);
}
