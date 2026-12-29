// Phase 21: status effects. One place to add them, read their numbers and keep the event list
// the screen plays. roomManager calls these; what each status is lives in STATUS_DEFS (shared).
import {
  COMBO_LIST,
  TALENT,
  comboById,
  STATUS_DEFS,
  STATUS_DOT_PCT,
  STATUS_TUNING,
  ENCHANT,
  losesTurn,
  type CombatEnemy,
  type CombatState,
  type CombatStatus,
  type ComboId,
  type StatusEvent,
  type StatusKind,
} from '@tbd/shared';
import * as regionTraits from './regionTraits.js';

const EVENTS_KEPT = 30;

export function has(list: CombatStatus[] | undefined, kind: StatusKind): boolean {
  return (list ?? []).some((s) => s.kind === kind);
}

/** Statuses of a player or enemy. */
export function listOf(combat: CombatState, id: string): CombatStatus[] {
  const enemy = combat.enemies.find((e) => e.id === id);
  return (enemy ? enemy.statuses : combat.playerStatuses?.[id]) ?? [];
}

function setList(combat: CombatState, id: string, list: CombatStatus[]): void {
  const enemy = combat.enemies.find((e) => e.id === id);
  if (enemy) enemy.statuses = list;
  else combat.playerStatuses = { ...(combat.playerStatuses ?? {}), [id]: list };
}

export function remove(combat: CombatState, id: string, kind: StatusKind): void {
  setList(combat, id, listOf(combat, id).filter((s) => s.kind !== kind));
}

export function pushEvent(
  combat: CombatState,
  targetId: string,
  kind: StatusKind,
  type: StatusEvent['type'],
  amount = 0,
  combo?: ComboId
): void {
  const events = combat.statusEvents ?? [];
  const seq = (events[events.length - 1]?.seq ?? 0) + 1;
  combat.statusEvents = [...events, { seq, targetId, kind, type, amount, ...(combo ? { combo } : {}) }].slice(-EVENTS_KEPT);
}

/**
 * Puts a status on a player or enemy. Returns false when it did not stick:
 * nobody who just lost a turn can be stunned or frozen again until they have played one.
 */
export function apply(combat: CombatState, id: string, status: CombatStatus): boolean {
  const def = STATUS_DEFS[status.kind];
  const cur = listOf(combat, id);
  if (status.kind === 'stun' || status.kind === 'frozen') {
    if ((combat.lostTurnIds ?? []).includes(id) || losesTurn(cur)) return false;
  }
  let turns = Math.max(1, Math.min(def.maxTurns, status.turns));
  // Phase 38: 1 turn less for who resists it. Aturdido and Congelado only last 1, so those are avoided by chance
  if (combat.resists?.[id]?.includes(status.kind)) {
    if (status.kind === 'stun' || status.kind === 'frozen' ? Math.random() < ENCHANT.resistLostTurn : turns === 1) return false;
    turns = Math.max(1, turns - 1);
  }
  const old = cur.find((s) => s.kind === status.kind);
  const next: CombatStatus = { ...status, turns };
  // A new Escudo never lowers the one already up
  if (status.kind === 'shield' && old) next.amount = Math.max(old.amount ?? 0, status.amount ?? 0);
  if (def.counts === 'end' && combat.turnOrder[combat.turnIndex]?.id === id) next.fresh = true;
  setList(combat, id, regionTraits.addStatus(combat, cur, next));
  if (status.kind === 'slow') delayThisRound(combat, id);
  combine(combat, id, status.kind, !old);
  return true;
}

// ---------------------------------------------------------------------------
// Phase 49: combos
// ---------------------------------------------------------------------------

/** A combo that just happened. Its damage waits for roomManager, that knows the life of everybody. */
export interface PendingCombo {
  id: string;
  combo: ComboId;
  /** What made it (some combos pay the damage they had left). */
  used: CombatStatus[];
  /** More of it when the target was already Expuesto. */
  mult: number;
}
const pending = new WeakMap<CombatState, PendingCombo[]>();

/** Combos already done by the status being put: one that leaves what it needs must not start again. */
let running: Set<ComboId> | null = null;

/** Statuses that react on the same target. `fresh`: the one just put was not there before. */
function combine(combat: CombatState, id: string, kind: StatusKind, fresh: boolean): void {
  const first = running === null;
  const done = (running ??= new Set());
  try {
    for (const c of COMBO_LIST) {
      const list = listOf(combat, id);
      if (!has(list, kind)) break;
      const used = list.filter((s) => c.parts.flat().includes(s.kind));
      if (done.has(c.id) || !c.parts.flat().includes(kind) || !c.parts.every((p) => p.some((k) => has(list, k)))) continue;
      // While both stay, only a new one makes it again
      if (!c.removes && !fresh) continue;
      done.add(c.id);
      pending.set(combat, [...(pending.get(combat) ?? []), { id, combo: c.id, used, mult: exposedMult(list) }]);
      if (c.removes) for (const s of used) remove(combat, id, s.kind);
      const hard = combat.mode === 'pvp' || Boolean(combat.enemies.find((e) => e.id === id)?.isBoss);
      for (const a of c.adds) {
        if (hard && (a.kind === 'stun' || a.kind === 'frozen') && Math.random() >= TALENT.controlOnBoss) continue;
        apply(combat, id, { kind: a.kind, turns: a.turns });
      }
    }
  } finally {
    if (first) running = null;
  }
}

export function takeCombos(combat: CombatState): PendingCombo[] {
  const list = pending.get(combat) ?? [];
  pending.delete(combat);
  return list;
}

/** Life a combo takes. `fire`: how much more Quemadura hurts there. */
export function comboDamage(c: PendingCombo, maxHp: number, isBoss: boolean, fire = 1): number {
  const def = comboById(c.combo);
  if (!def) return 0;
  const left = def.burst * c.used.reduce((sum, s) => sum + (s.kind === 'burn' || s.kind === 'poison' ? tickAmount(s, maxHp, isBoss) * s.turns * (s.kind === 'burn' ? fire : 1) : 0), 0);
  return c.mult * (left + (maxHp * (isBoss ? def.hpBoss : def.hp)) / 100);
}

export function shieldStatus(maxHp: number, pct: number, turns: number): CombatStatus {
  return { kind: 'shield', turns, amount: Math.max(1, Math.round(maxHp * pct)) };
}

/** Phase 46: Sentenciado by this player, counted from the round it is used in. False when somebody else already did it. */
export function sentence(combat: CombatState, id: string, sourceId: string): boolean {
  if (has(listOf(combat, id), 'sentenced')) return false;
  const turns = STATUS_TUNING.sentenceRounds;
  return apply(combat, id, { kind: 'sentenced', turns, sourceId, dueRound: combat.round + turns });
}

/** The round `combat.round` starts: the countdowns go down. Returns who has to pay now, without the status. */
export function sentencesDue(combat: CombatState, ids: string[]): string[] {
  return ids.filter((id) => {
    const s = listOf(combat, id).find((x) => x.kind === 'sentenced');
    if (!s) return false;
    const left = (s.dueRound ?? 0) - combat.round + 1;
    if (left <= 0) remove(combat, id, 'sentenced');
    else setList(combat, id, listOf(combat, id).map((x) => (x === s ? { ...x, turns: Math.min(STATUS_TUNING.sentenceRounds, left) } : x)));
    return left <= 0;
  });
}

/** Whoever sentenced them is down: nothing happens to them. Returns the ids set free. */
export function cancelSentences(combat: CombatState, ids: string[], sourceId: string): string[] {
  const free = ids.filter((id) => listOf(combat, id).some((s) => s.kind === 'sentenced' && s.sourceId === sourceId));
  for (const id of free) remove(combat, id, 'sentenced');
  return free;
}

// ---------------------------------------------------------------------------
// Numbers
// ---------------------------------------------------------------------------

/** Damage dealt multiplier (Furia, Débil). */
export function dealtMult(list: CombatStatus[] | undefined): number {
  return (has(list, 'fury') ? 1 + STATUS_TUNING.furyDealt : 1) * (has(list, 'weak') ? 1 - STATUS_TUNING.weakDealt : 1);
}

/** Phase 49: Expuesto raises everything, statuses and combos too. */
export function exposedMult(list: CombatStatus[] | undefined): number {
  return has(list, 'exposed') ? 1 + STATUS_TUNING.exposedTaken : 1;
}

/** Damage taken multiplier (Furia, Expuesto, and Congelado on the first hit). */
export function takenMult(list: CombatStatus[] | undefined): number {
  const ice = (list ?? []).some((s) => s.kind === 'frozen' && !s.cracked);
  return (has(list, 'fury') ? 1 + STATUS_TUNING.furyTaken : 1) * (ice ? 1 + STATUS_TUNING.frozenTaken : 1) * exposedMult(list);
}

export function shieldLeft(list: CombatStatus[] | undefined): number {
  return (list ?? []).find((s) => s.kind === 'shield')?.amount ?? 0;
}

/** Short notes of what changed a hit, for the log. */
export function hitNotes(attacker: CombatStatus[] | undefined, victim: CombatStatus[] | undefined): string[] {
  const pct = (n: number): number => Math.round(n * 100);
  const notes: string[] = [];
  if (has(attacker, 'fury')) notes.push(`Furia +${pct(STATUS_TUNING.furyDealt)}%`);
  if (has(attacker, 'weak')) notes.push(`Débil -${pct(STATUS_TUNING.weakDealt)}%`);
  if (has(victim, 'fury')) notes.push(`Objetivo con Furia +${pct(STATUS_TUNING.furyTaken)}%`);
  if (has(victim, 'exposed')) notes.push(`Expuesto +${pct(STATUS_TUNING.exposedTaken)}%`);
  if ((victim ?? []).some((s) => s.kind === 'frozen' && !s.cracked)) {
    notes.push(`Congelado +${pct(STATUS_TUNING.frozenTaken)}%`);
  }
  return notes;
}

/** The hit landed: the ice gives its extra damage only once. */
export function crackIce(combat: CombatState, id: string): void {
  if (!has(listOf(combat, id), 'frozen')) return;
  setList(combat, id, listOf(combat, id).map((s) => (s.kind === 'frozen' ? { ...s, cracked: true } : s)));
}

/** Escudo takes its part of a hit. Returns what is left and what it absorbed. */
export function absorb(combat: CombatState, id: string, damage: number): { damage: number; absorbed: number } {
  const left = shieldLeft(listOf(combat, id));
  const absorbed = Math.min(left, Math.max(0, damage));
  if (absorbed <= 0) return { damage, absorbed: 0 };
  setList(
    combat,
    id,
    listOf(combat, id)
      .map((s) => (s.kind === 'shield' ? { ...s, amount: left - absorbed } : s))
      .filter((s) => s.kind !== 'shield' || (s.amount ?? 0) > 0)
  );
  pushEvent(combat, id, 'shield', 'absorb', absorbed);
  return { damage: damage - absorbed, absorbed };
}

/** HP that one burn, poison or regeneration tick moves. */
export function tickAmount(status: CombatStatus, maxHp: number, isBoss: boolean): number {
  const table =
    status.kind === 'burn' || status.kind === 'poison'
      ? STATUS_DOT_PCT[status.kind]
      : status.kind === 'regen'
        ? STATUS_TUNING.regenHp
        : null;
  if (!table) return 0;
  return Math.max(1, Math.round(maxHp * (isBoss ? table.boss : table.normal) * (status.mult ?? 1) * (status.stacks ?? 1)));
}

// ---------------------------------------------------------------------------
// Turns
// ---------------------------------------------------------------------------

/** One turn less for the statuses counted at this moment of the owner's turn. */
export function countDown(combat: CombatState, id: string, when: 'start' | 'end'): void {
  const next: CombatStatus[] = [];
  for (const s of listOf(combat, id)) {
    // Aturdido and Congelado end by losing the turn, not by counting
    if (STATUS_DEFS[s.kind].counts !== when || s.kind === 'stun' || s.kind === 'frozen') next.push(s);
    else if (s.fresh) next.push({ ...s, fresh: false });
    else if (s.turns > 1) next.push({ ...s, turns: s.turns - 1 });
  }
  setList(combat, id, next);
}

/** Lento put on someone who has not played this round: they go to the end of it. */
function delayThisRound(combat: CombatState, id: string): void {
  const at = combat.turnOrder.findIndex((t) => t.id === id);
  if (at <= combat.turnIndex) return;
  combat.slowBaseOrder = combat.slowBaseOrder ?? combat.turnOrder.map((t) => t.id);
  const order = [...combat.turnOrder];
  order.push(...order.splice(at, 1));
  combat.turnOrder = order;
}

/** New round, before the map rule: everyone goes back to their normal place. */
export function restoreOrder(combat: CombatState): void {
  const base = combat.slowBaseOrder;
  if (!base) return;
  combat.slowBaseOrder = undefined;
  // Someone who joined later (Gruk's goblins) stays at the end
  const place = (id: string): number => (base.includes(id) ? base.indexOf(id) : base.length);
  combat.turnOrder = [...combat.turnOrder].sort((a, b) => place(a.id) - place(b.id));
}

/** New round, after the map rule: the slow ones act last. */
export function sendSlowLast(combat: CombatState): void {
  const slow = combat.turnOrder.filter((t) => has(listOf(combat, t.id), 'slow'));
  if (slow.length === 0) return;
  combat.slowBaseOrder = combat.turnOrder.map((t) => t.id);
  combat.turnOrder = [...combat.turnOrder.filter((t) => !slow.includes(t)), ...slow];
}

/** Room loaded from disk: drops statuses that no longer exist. */
export function cleanSaved(combat: CombatState): void {
  const ok = (list: CombatStatus[] | undefined): CombatStatus[] => (list ?? []).filter((s) => s && STATUS_DEFS[s.kind]);
  for (const e of combat.enemies as CombatEnemy[]) e.statuses = ok(e.statuses);
  for (const id of Object.keys(combat.playerStatuses ?? {})) {
    (combat.playerStatuses as Record<string, CombatStatus[]>)[id] = ok(combat.playerStatuses?.[id]);
  }
}
