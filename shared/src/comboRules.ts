// Phase 49: the status combos are made in the editor ("Combos" tab) and saved in server/maps/combos.json.
// Their shape, limits and words. The editor loads this same file, so it must not import any code (only types).
import type { StatusKind } from './types.js';

export interface ComboDef {
  id: string;
  name: string;
  emoji: string;
  color: string;
  /** One status of each list makes it, in any order. */
  parts: [StatusKind[], StatusKind[]];
  /** Takes off the statuses that made it. */
  removes: boolean;
  /** Damage: % of max HP. */
  hp: number;
  hpBoss: number;
  /** Damage: what the Quemadura and Veneno it takes off still had left, times this. 0 = nothing. */
  burst: number;
  /** Statuses it leaves. */
  adds: Array<{ kind: StatusKind; turns: number }>;
  /** What the Grimorio says before it is found. Empty: written from its statuses. */
  hint: string;
}

export const COMBO_LIMITS = { max: 20, name: 16, emoji: 8, hint: 80, hp: 50, hpBoss: 20, burst: 3, turns: 3, adds: 3 };
/** Statuses a combo can be made of, or leave. */
export const COMBO_STATUSES: StatusKind[] = ['burn', 'poison', 'chilled', 'frozen', 'stun', 'weak', 'slow', 'cursed', 'exposed'];
const LOSE_TURN: StatusKind[] = ['stun', 'frozen'];
const DOTS: StatusKind[] = ['burn', 'poison'];

type Names = Record<string, { name: string; emoji: string }>;
const num = (n: number): string => String(n).replace('.', ',');
const named = (k: StatusKind, names: Names): string => `${names[k]?.emoji ?? ''} ${names[k]?.name ?? k}`;

export function comboParts(c: ComboDef, names: Names): string {
  return c.parts.map((kinds) => kinds.map((k) => named(k, names)).join(' o ')).join(' + ');
}
/** What it does, in one line. */
export function comboText(c: ComboDef, names: Names): string {
  const does = [
    c.removes ? 'quita los estados que lo forman' : 'conserva los dos estados',
    ...(c.hp > 0 || c.hpBoss > 0 ? [`hace un ${num(c.hp)}% de su vida (jefes ${num(c.hpBoss)}%)`] : []),
    ...(c.burst > 0 ? [`hace de golpe el daño que les quedaba x${num(c.burst)}`] : []),
    ...c.adds.map((a) => (LOSE_TURN.includes(a.kind) ? `lo deja ${named(a.kind, names)} (jefes 40%)` : `pone ${named(a.kind, names)} ${a.turns} ${a.turns === 1 ? 'turno' : 'turnos'}`)),
  ];
  const text = does.length > 1 ? `${does.slice(0, -1).join(', ')} y ${does.at(-1)}` : does[0];
  return `${text[0].toUpperCase()}${text.slice(1)}.`;
}
export function comboHint(c: ComboDef, names: Names): string {
  return c.hint || `Junta ${c.parts.map((kinds) => names[kinds[0]]?.name ?? kinds[0]).join(' y ')} en el mismo enemigo.`;
}

/** What is wrong with a combo, in Spanish. Empty: it is fine. */
export function comboIssues(raw: unknown): string[] {
  if (!raw || typeof raw !== 'object') return ['no es un combo.'];
  const c = raw as Partial<ComboDef>;
  const L = COMBO_LIMITS;
  const out: string[] = [];
  const within = (n: unknown, max: number): boolean => typeof n === 'number' && Number.isFinite(n) && n >= 0 && n <= max;
  const text = (s: unknown, max: number, needed: boolean): boolean => typeof s === 'string' && s.length <= max && (!needed || s.trim() !== '') && !/[<>&"]/.test(s);
  const known = (k: unknown): boolean => COMBO_STATUSES.includes(k as StatusKind);
  if (typeof c.id !== 'string' || !/^[a-z0-9_-]{1,40}$/.test(c.id)) out.push('identificador no válido.');
  if (!text(c.name, L.name, true)) out.push(`pon un nombre de hasta ${L.name} letras, sin < > & ".`);
  if (!text(c.emoji, L.emoji, true)) out.push('pon un emoji.');
  if (typeof c.color !== 'string' || !/^#[0-9a-f]{6}$/i.test(c.color)) out.push('elige un color.');
  if (!text(c.hint, L.hint, false)) out.push(`la pista puede tener hasta ${L.hint} letras, sin < > & ".`);
  const parts = Array.isArray(c.parts) && c.parts.length === 2 && c.parts.every((p) => Array.isArray(p) && p.every(known)) ? c.parts : null;
  if (!parts || parts.some((p) => p.length === 0)) out.push('elige al menos un estado en cada lado.');
  else if (parts[0].some((k) => parts[1].includes(k))) out.push('un estado no puede estar en los dos lados.');
  if (typeof c.removes !== 'boolean') out.push('di si quita los estados.');
  if (!within(c.hp, L.hp)) out.push(`daño de 0 a ${L.hp}% de la vida.`);
  if (!within(c.hpBoss, L.hpBoss)) out.push(`daño a jefes de 0 a ${L.hpBoss}% de la vida.`);
  if (!within(c.burst, L.burst)) out.push(`el multiplicador del daño que quedaba va de 0 a ${L.burst}.`);
  else if (c.burst && (!c.removes || !parts?.flat().some((k) => DOTS.includes(k)))) out.push('para hacer el daño que quedaba tiene que quitar los estados, y uno debe ser Quemadura o Veneno.');
  const adds = Array.isArray(c.adds) ? c.adds : null;
  if (!adds || adds.length > L.adds || !adds.every((a) => a && known(a.kind) && Number.isInteger(a.turns) && a.turns >= 1 && a.turns <= L.turns)) out.push(`puede dejar hasta ${L.adds} estados, de 1 a ${L.turns} turnos.`);
  else if (new Set(adds.map((a) => a.kind)).size < adds.length) out.push('deja el mismo estado dos veces.');
  if (!c.hp && !c.hpBoss && !c.burst && adds?.length === 0) out.push('no hace nada: ponle daño o un estado.');
  return out;
}

/** Keeps the good combos and says what is wrong with the rest. */
export function readCombos(raw: unknown): { combos: ComboDef[]; issues: string[] } {
  if (!Array.isArray(raw)) return { combos: [], issues: ['La lista de combos no es válida.'] };
  const combos: ComboDef[] = [];
  const issues: string[] = raw.length > COMBO_LIMITS.max ? [`Como mucho ${COMBO_LIMITS.max} combos.`] : [];
  raw.slice(0, COMBO_LIMITS.max).forEach((r, i) => {
    const bad = comboIssues(r);
    const c = r as ComboDef;
    if (bad.length === 0 && combos.some((o) => o.id === c.id)) bad.push('identificador repetido.');
    if (bad.length === 0 && combos.some((o) => o.name.trim().toLowerCase() === c.name.trim().toLowerCase())) bad.push('nombre repetido.');
    if (bad.length > 0) issues.push(...bad.map((m) => `Combo ${i + 1}${typeof c?.name === 'string' && c.name ? ` (${c.name})` : ''}: ${m}`));
    else {
      const { id, name, emoji, color, parts, removes, hp, hpBoss, burst, adds, hint } = c;
      combos.push({ id, name: name.trim(), emoji: emoji.trim(), color, parts: [[...new Set(parts[0])], [...new Set(parts[1])]], removes, hp, hpBoss, burst, adds: adds.map((a) => ({ kind: a.kind, turns: a.turns })), hint: hint.trim() });
    }
  });
  return { combos, issues };
}
