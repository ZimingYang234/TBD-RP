// Phase 13: enemies that telegraph. Each move is announced one round before it happens, with
// what to do about it. roomManager calls these hooks; state lives on the enemy (tell, nextTellRound).
import {
  GRUK_HORN_EVERY,
  TELL_BOMB_ROUNDS,
  TELL_COOLDOWN_ROUNDS,
  TELL_COVER_CUT,
  TELL_INFO,
  grukAddCap,
  type CombatEnemy,
  type CombatState,
  type EnemyTell,
  type PlayerState,
} from '@tbd/shared';

function living(players: PlayerState[]): PlayerState[] {
  return players.filter((p) => p.hp > 0);
}

/** Adds called by a boss that are still standing. */
export function addsAlive(combat: CombatState): number {
  return combat.enemies.filter((e) => e.summoned && e.hp > 0).length;
}

/** Fight start: the first telegraph of enemy i comes at round 1 + i, so they do not all talk at once. */
export function initTells(combat: CombatState): void {
  if (combat.mode !== 'pve') return;
  let i = 0;
  for (const e of combat.enemies) {
    if (!e.tellMove || e.tellMove === 'horn') continue;
    e.nextTellRound = 1 + i;
    i += 1;
  }
}

/**
 * Round start: covers that ran out end, new moves are announced (one round ahead).
 * Returns the log lines to add.
 */
export function onRoundStart(combat: CombatState, players: PlayerState[], pickTarget: () => string | null): string[] {
  if (combat.mode !== 'pve') return [];
  const lines: string[] = [];
  const round = combat.round;
  const alive = living(players);
  if (alive.length === 0) return lines;
  for (const e of combat.enemies) {
    if (e.hp <= 0 || !e.tellMove) continue;
    if (e.tell && e.tell.kind === 'cover' && round > e.tell.dueRound) finishTell(combat, e);
    if (e.tell) continue;
    if (e.tellMove === 'horn') {
      if (round % GRUK_HORN_EVERY === GRUK_HORN_EVERY - 1 && addsAlive(combat) < grukAddCap(players.length)) {
        e.tell = { kind: 'horn', announcedRound: round, dueRound: round + 1 };
        lines.push(`📯 Aviso: ${e.name} va a tocar el cuerno en su próximo turno y llamará a un Trasgo Saqueador. Los trasgos entrarán en Furia.`);
      }
      continue;
    }
    if ((e.nextTellRound ?? 1) > round) continue;
    const tell: EnemyTell = {
      kind: e.tellMove,
      announcedRound: round,
      dueRound: round + (e.tellMove === 'bomb' ? TELL_BOMB_ROUNDS : 1),
    };
    if (e.tellMove === 'aim' || e.tellMove === 'howl' || e.tellMove === 'steal') {
      const target = alive.find((p) => p.id === e.intentTargetId) ? e.intentTargetId ?? null : pickTarget();
      tell.targetId = target;
      e.intentTargetId = target;
    }
    e.tell = tell;
    const info = TELL_INFO[tell.kind];
    const who = alive.find((p) => p.id === tell.targetId)?.name ?? '';
    if (tell.kind === 'steal') lines.push(`${info.icon} Aviso: ${e.name} va a robar una poción. ¡Golpéalo antes de su turno!`);
    else if (tell.kind === 'howl') lines.push(`${info.icon} Aviso: ${e.name} aúlla: golpe pesado contra ${who} en su próximo turno. ¡Defender!`);
    else if (tell.kind === 'aim') lines.push(`${info.icon} Aviso: ${e.name} apunta a ${who}. ¡${who}, usa Defender para parar la flecha!`);
    else if (tell.kind === 'cover') lines.push(`${info.icon} Aviso: ${e.name} se cubrirá la próxima ronda (-50% de daño). ¡Golpead a otro!`);
    else if (tell.kind === 'bomb') lines.push(`${info.icon} Aviso: ${e.name} enciende un explosivo: estalla en ${TELL_BOMB_ROUNDS} rondas contra todos. ¡Matadlo primero!`);
  }
  return lines;
}

/** A player hit this enemy (a Saqueador that is hit after its warning drops the potion). */
export function onEnemyHit(enemy: CombatEnemy): void {
  if (enemy.tell?.kind === 'steal') enemy.tell.hit = true;
}

/** Damage taken multiplier (a covered Bandido takes -50%). */
export function damageTakenMult(combat: CombatState, enemy: CombatEnemy): number {
  const t = enemy.tell;
  if (t && t.kind === 'cover' && combat.round === t.dueRound) return 1 - TELL_COVER_CUT;
  return 1;
}

/** The telegraphed move this enemy does on this turn (cover is passive and never "due"). */
export function dueTell(combat: CombatState, enemy: CombatEnemy): EnemyTell | null {
  const t = enemy.tell;
  if (!t || t.kind === 'cover') return null;
  return combat.round >= t.dueRound ? t : null;
}

export function finishTell(combat: CombatState, enemy: CombatEnemy): void {
  enemy.tell = null;
  enemy.nextTellRound = combat.round + TELL_COOLDOWN_ROUNDS;
}

/** Howl telegraph: the next hit is heavy (for the intent line). */
export function forcesHeavy(enemy: CombatEnemy): boolean {
  return enemy.tell?.kind === 'howl';
}

/** Card line for each enemy: what it will do and what to do about it. Recomputed on every update. */
export function refreshTellTexts(combat: CombatState, players: PlayerState[]): void {
  if (combat.mode !== 'pve') return;
  for (const e of combat.enemies) {
    const t = e.tell;
    if (!t || e.hp <= 0) {
      e.tellText = null;
      continue;
    }
    const info = TELL_INFO[t.kind];
    const who = players.find((p) => p.id === t.targetId)?.name ?? '?';
    const left = Math.max(0, t.dueRound - combat.round);
    let text: string;
    if (t.kind === 'steal') {
      text = t.hit ? `${info.icon} Robo frustrado: ya lo has golpeado` : `${info.icon} Va a robar una poción: golpéalo antes de su turno`;
    } else if (t.kind === 'howl') {
      text = `${info.icon} Aullido: golpe pesado a ${who} · Defender`;
    } else if (t.kind === 'aim') {
      text = `${info.icon} Apunta a ${who} · ${who} debe usar Defender`;
    } else if (t.kind === 'cover') {
      text =
        combat.round === t.dueRound
          ? `${info.icon} Cubierto: -50% de daño esta ronda · golpea a otro`
          : `${info.icon} Se cubre la próxima ronda (-50% de daño) · golpea a otro`;
    } else if (t.kind === 'bomb') {
      text =
        left > 0
          ? `${info.icon} Explosivo en ${left} ronda${left === 1 ? '' : 's'} (a todos, aturde) · mátalo primero`
          : `${info.icon} ¡Explota en su turno! · mátalo ya`;
    } else {
      text = `${info.icon} Va a tocar el cuerno: refuerzo y Furia para los trasgos`;
    }
    e.tellText = text;
  }
}
