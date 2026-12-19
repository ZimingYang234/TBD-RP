// Phase 19: timed events from server/maps/schedule.json (written by the editor's "Eventos programados" tab).
// Times are Europe/Madrid. A bad entry is logged and skipped; a broken file means no timed events.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  GM_ELITE_PCT_MAX,
  GM_EVENT_NAMES,
  GM_INVASION_MAX,
  GM_TIME_ZONE,
  GM_TREASURE_MAX,
  type GmEventKind,
  type ItemRarity,
} from '@tbd/shared';
import { CHEST_RARITIES } from './mapContent.js';

export type TimedKind = Exclude<GmEventKind, 'jefe'>;
export const TIMED_KINDS: TimedKind[] = ['oro', 'exp', 'ambos', 'invasion', 'tesoro'];

export type TimedWhen =
  | { kind: 'range'; start: string; end: string }
  /** days: 1 = lunes ... 7 = domingo. from/to "HH:MM"; to <= from ends the next day. */
  | { kind: 'weekly'; days: number[]; from: string; to: string };

export interface TimedEntry {
  id: string;
  type: TimedKind;
  count?: number;
  elitePct?: number;
  rarity?: ItemRarity;
  when: TimedWhen;
}

const SCHEDULE_FILE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../maps/schedule.json');
const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/;
const TIME_RE = /^(\d{2}):(\d{2})$/;

function isInt(n: unknown, min: number, max: number): n is number {
  return typeof n === 'number' && Number.isInteger(n) && n >= min && n <= max;
}

function parseTime(v: unknown): number {
  const m = typeof v === 'string' ? TIME_RE.exec(v) : null;
  if (!m || Number(m[1]) > 23 || Number(m[2]) > 59) throw new Error(`bad time "${String(v)}" (HH:MM)`);
  return Number(m[1]) * 60 + Number(m[2]);
}

function parseDate(v: unknown): number {
  const m = typeof v === 'string' ? DATE_RE.exec(v) : null;
  if (!m) throw new Error(`bad date "${String(v)}" (YYYY-MM-DDTHH:MM)`);
  const [y, mo, d, h, mi] = m.slice(1).map(Number);
  if (mo < 1 || mo > 12 || d < 1 || d > 31 || h > 23 || mi > 59) throw new Error(`bad date "${String(v)}"`);
  return madridToUtc(y, mo, d, h * 60 + mi);
}

/** Checks one entry. Throws with a reason when it is wrong. */
export function validateEntry(raw: unknown, index: number): TimedEntry {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error('not an object');
  const e = raw as Record<string, unknown>;
  const id = typeof e.id === 'string' && e.id.trim() ? e.id.trim().slice(0, 40) : `e${index + 1}`;
  if (!TIMED_KINDS.includes(e.type as TimedKind)) throw new Error(`unknown type "${String(e.type)}"`);
  const type = e.type as TimedKind;
  const out: TimedEntry = { id, type, when: { kind: 'weekly', days: [], from: '00:00', to: '00:00' } };
  if (type === 'invasion') {
    if (!isInt(e.count, 1, GM_INVASION_MAX)) throw new Error(`count must be 1-${GM_INVASION_MAX}`);
    if (!isInt(e.elitePct, 0, GM_ELITE_PCT_MAX)) throw new Error(`elitePct must be 0-${GM_ELITE_PCT_MAX}`);
    out.count = e.count;
    out.elitePct = e.elitePct;
  } else if (type === 'tesoro') {
    if (!isInt(e.count, 1, GM_TREASURE_MAX)) throw new Error(`count must be 1-${GM_TREASURE_MAX}`);
    if (!CHEST_RARITIES.includes(e.rarity as ItemRarity)) throw new Error(`bad rarity "${String(e.rarity)}"`);
    out.count = e.count;
    out.rarity = e.rarity as ItemRarity;
  }
  const w = e.when as Record<string, unknown> | undefined;
  if (!w || typeof w !== 'object') throw new Error('missing "when"');
  if (w.kind === 'range') {
    const start = parseDate(w.start);
    const end = parseDate(w.end);
    if (end <= start) throw new Error('end must be after start');
    out.when = { kind: 'range', start: w.start as string, end: w.end as string };
  } else if (w.kind === 'weekly') {
    if (!Array.isArray(w.days) || w.days.length === 0 || !w.days.every((d) => isInt(d, 1, 7))) {
      throw new Error('days must be 1-7 (1 = lunes)');
    }
    const from = parseTime(w.from);
    const to = parseTime(w.to);
    if (from === to) throw new Error('from and to are the same time');
    out.when = { kind: 'weekly', days: [...new Set(w.days as number[])].sort(), from: w.from as string, to: w.to as string };
  } else {
    throw new Error('when.kind must be "range" or "weekly"');
  }
  return out;
}

/** Reads and validates the schedule file (bad entries are skipped and logged). */
export function loadSchedule(): TimedEntry[] {
  if (!fs.existsSync(SCHEDULE_FILE)) return [];
  let data: unknown;
  try {
    data = JSON.parse(fs.readFileSync(SCHEDULE_FILE, 'utf8'));
  } catch (err) {
    console.error(`[schedule] schedule.json ignored: ${(err as Error).message}`);
    return [];
  }
  const list = (data as { events?: unknown })?.events;
  if (!Array.isArray(list)) {
    console.error('[schedule] schedule.json ignored: "events" must be a list');
    return [];
  }
  const out: TimedEntry[] = [];
  list.forEach((raw, i) => {
    try {
      const entry = validateEntry(raw, i);
      if (out.some((o) => o.id === entry.id)) throw new Error(`duplicate id "${entry.id}"`);
      out.push(entry);
    } catch (err) {
      console.error(`[schedule] event ${i + 1} ignored: ${(err as Error).message}`);
    }
  });
  if (out.length) console.log(`[schedule] ${out.length} timed event(s) loaded`);
  return out;
}

// ---------------------------------------------------------------------------
// Europe/Madrid time math (works across summer time changes)
// ---------------------------------------------------------------------------
const FMT = new Intl.DateTimeFormat('en-GB', {
  timeZone: GM_TIME_ZONE,
  hourCycle: 'h23',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  weekday: 'short',
});
const WEEKDAYS: Record<string, number> = { Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6, Sun: 7 };

interface MadridParts {
  y: number;
  mo: number;
  d: number;
  /** Minutes since local midnight. */
  min: number;
  /** 1 = lunes ... 7 = domingo. */
  wd: number;
}

function madridParts(t: number): MadridParts {
  const p: Record<string, string> = {};
  for (const part of FMT.formatToParts(new Date(t))) p[part.type] = part.value;
  return {
    y: Number(p.year),
    mo: Number(p.month),
    d: Number(p.day),
    min: Number(p.hour) * 60 + Number(p.minute),
    wd: WEEKDAYS[p.weekday] ?? 1,
  };
}

/** Offset of Madrid from UTC at time t, in ms. */
function offsetAt(t: number): number {
  const p = madridParts(t);
  const asUtc = Date.UTC(p.y, p.mo - 1, p.d, 0, p.min);
  return asUtc - Math.floor(t / 60_000) * 60_000;
}

/** Epoch ms of a Madrid local date and minute of day (day may overflow, Date.UTC fixes it). */
function madridToUtc(y: number, mo: number, d: number, min: number): number {
  const guess = Date.UTC(y, mo - 1, d, 0, min);
  let t = guess - offsetAt(guess);
  t = guess - offsetAt(t);
  return t;
}

/** Start and end of the occurrence active at `now`, or null. */
export function activeWindow(e: TimedEntry, now: number): { start: number; end: number } | null {
  const w = e.when;
  if (w.kind === 'range') {
    const start = parseDate(w.start);
    const end = parseDate(w.end);
    return now >= start && now < end ? { start, end } : null;
  }
  const from = parseTime(w.from);
  const to = parseTime(w.to);
  const p = madridParts(now);
  const overnight = to < from;
  if (w.days.includes(p.wd) && p.min >= from && (overnight || p.min < to)) {
    return {
      start: madridToUtc(p.y, p.mo, p.d, from),
      end: madridToUtc(p.y, p.mo, p.d + (overnight ? 1 : 0), to),
    };
  }
  const prevDay = p.wd === 1 ? 7 : p.wd - 1;
  if (overnight && w.days.includes(prevDay) && p.min < to) {
    return { start: madridToUtc(p.y, p.mo, p.d - 1, from), end: madridToUtc(p.y, p.mo, p.d, to) };
  }
  return null;
}

/** Next start after `now` (within 8 days for weekly entries), or null. */
export function nextStart(e: TimedEntry, now: number): number | null {
  const w = e.when;
  if (w.kind === 'range') {
    const start = parseDate(w.start);
    return start > now ? start : null;
  }
  const from = parseTime(w.from);
  const p = madridParts(now);
  for (let k = 0; k <= 7; k++) {
    const wd = ((p.wd - 1 + k) % 7) + 1;
    if (!w.days.includes(wd)) continue;
    const t = madridToUtc(p.y, p.mo, p.d + k, from);
    if (t > now) return t;
  }
  return null;
}

export function entryLabel(e: { type: GmEventKind; count?: number; elitePct?: number; rarity?: ItemRarity }): string {
  const name = GM_EVENT_NAMES[e.type];
  if (e.type === 'invasion') return `${name} (${e.count} monstruos, ${e.elitePct}% élite)`;
  const rarity: Record<string, string> = { comun: 'comunes', raro: 'raros', epico: 'épicos', legendario: 'legendarios' };
  if (e.type === 'tesoro') return `${name} (${e.count} cofres ${rarity[e.rarity ?? 'comun'] ?? e.rarity})`;
  return name;
}
