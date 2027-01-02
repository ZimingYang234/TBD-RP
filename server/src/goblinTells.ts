// Phase 13: enemies that telegraph. Each move is announced one round before it happens, with
// what to do about it. roomManager calls these hooks; state lives on the enemy (tell, nextTellRound).
import {
  BOSS_BIG_MOVES,
  GRUK_HORN_EVERY,
  TELL_BOMB_ROUNDS,
  TELL_CHARGE_SHIELD,
  TELL_BLESSING_REGEN_TURNS,
  TELL_COOLDOWN_BY_KIND,
  TELL_COOLDOWN_ROUNDS,
  TELL_COVER_CUT,
  TELL_INFO,
  TELL_LOB_DROP,
  TELL_MAGMA_SHIELD,
  TELL_VENOM_SHIELD,
  grukAddCap,
  isHidden,
  losesTurn,
  type CombatEnemy,
  type CombatState,
  type EnemyTell,
  type PlayerState,
} from '@tbd/shared';
import * as statuses from './statuses.js';

/** Moves against one player, chosen when they are announced. */
const AIMED: ReadonlySet<EnemyTell['kind']> = new Set(['aim', 'howl', 'steal', 'charge', 'bite', 'shadow', 'burrow', 'smoke', 'strike', 'oath', 'kindle']);
/** They last some rounds instead of happening on the enemy's turn. */
const PASSIVE: ReadonlySet<EnemyTell['kind']> = new Set(['cover', 'magma']);
/** Moves with an Escudo that strong actions break twice as fast. */
const SHIELDED: ReadonlySet<EnemyTell['kind']> = new Set(['charge', 'magma', 'venom']);

/** Phase 36: what the old soldiers say when they get ready to strike, in order. */
const WAR_CRIES: Record<string, string[]> = {
  'Caballero Calcinado': [
    '«El rey dio la orden... y nosotros la cumplimos.»',
    '«¡Por el rey! ¿O era... contra él?»',
    '«El rey dijo que en Solceniza no quedaba nadie.»',
  ],
  'Capitán Brand el Calcinado': [
    '«Luché veinte años al lado de Aldric. No hubo otro igual.»',
    '«Nos dijeron que ardiera todo y que callásemos. Yo callé.»',
    '«¿Quién creéis que encendió las antorchas? Él no.»',
  ],
};
function warCry(enemy: CombatEnemy, round: number): string | null {
  const cries = WAR_CRIES[enemy.name.replace(/ (I|II|III|IV)$/, '')];
  return cries ? `🗨️ ${enemy.name}: ${cries[Math.floor(round / 3) % cries.length]}` : null;
}

/** Phase 36: digging this round: it comes out in its next turn. */
export function digging(combat: CombatState, enemy: CombatEnemy): boolean {
  return enemy.tell?.kind === 'burrow' && combat.round < enemy.tell.dueRound;
}

/** Living enemies that can be hit now. */
export function reachable(combat: CombatState): CombatEnemy[] {
  return combat.enemies.filter((e) => e.hp > 0 && !isHidden(combat.enemies, e));
}

/** The ally a Sacerdotisa blesses: the one with the least life (herself when she is alone). */
function blessed(combat: CombatState, enemy: CombatEnemy): CombatEnemy {
  const allies = combat.enemies.filter((e) => e.hp > 0 && e.id !== enemy.id);
  return allies.sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0] ?? enemy;
}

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
export function onRoundStart(combat: CombatState, players: PlayerState[], pickTarget: (enemy: CombatEnemy) => string | null): string[] {
  if (combat.mode !== 'pve') return [];
  const lines: string[] = [];
  const round = combat.round;
  const alive = living(players);
  if (alive.length === 0) return lines;
  for (const e of combat.enemies) lines.push(...announceBig(combat, e));
  for (const e of combat.enemies) {
    if (e.hp <= 0 || !e.tellMove) continue;
    if (e.tell && e.tell.kind === 'cover' && round > e.tell.dueRound) finishTell(combat, e);
    if (e.tell?.kind === 'magma' && statuses.shieldLeft(e.statuses) <= 0) finishTell(combat, e);
    if (e.tell) continue;
    if (e.tellMove === 'horn') {
      if (round % GRUK_HORN_EVERY === GRUK_HORN_EVERY - 1 && addsAlive(combat) < grukAddCap(players.length)) {
        e.tell = { kind: 'horn', announcedRound: round, dueRound: round + 1 };
        lines.push(`📯 Aviso: ${e.name} va a tocar el cuerno en su próximo turno y llamará a un Trasgo Saqueador. Los trasgos entrarán en Furia.`);
      }
      continue;
    }
    if ((e.nextTellRound ?? 1) > round) continue;
    if (e.tellMove === 'burrow' && losesTurn(e.statuses)) continue;
    const tell: EnemyTell = {
      kind: e.tellMove,
      announcedRound: round,
      dueRound: round + (e.tellMove === 'bomb' ? TELL_BOMB_ROUNDS : 1),
    };
    if (AIMED.has(e.tellMove)) {
      // Phase 48: a Tirador looks again for who has the least life
      const target = e.act !== 'archer' && alive.some((p) => p.id === e.intentTargetId) ? e.intentTargetId ?? null : pickTarget(e);
      tell.targetId = target;
      e.intentTargetId = target;
    }
    if (tell.kind === 'blessing') tell.targetId = blessed(combat, e).id;
    e.tell = tell;
    const cry = warCry(e, round);
    if (cry) lines.push(cry);
    const info = TELL_INFO[tell.kind];
    const who = alive.find((p) => p.id === tell.targetId)?.name ?? '';
    if (tell.kind === 'steal') lines.push(`${info.icon} Aviso: ${e.name} va a robar una poción. ¡Golpéalo antes de su turno!`);
    else if (tell.kind === 'howl') lines.push(`${info.icon} Aviso: ${e.name} aúlla: golpe pesado contra ${who} en su próximo turno. ¡Defender!`);
    else if (tell.kind === 'aim') lines.push(`${info.icon} Aviso: ${e.name} apunta a ${who}. ¡${who}, usa Defender para parar la flecha!`);
    else if (tell.kind === 'cover') lines.push(`${info.icon} Aviso: ${e.name} se cubrirá la próxima ronda (-50% de daño). ¡Golpead a otro!`);
    else if (tell.kind === 'chant') lines.push(`${info.icon} Aviso: ${e.name} empieza un cántico: los trasgos entrarán en Furia. ¡Matadlo primero!`);
    else if (tell.kind === 'charge') {
      statuses.apply(combat, e.id, statuses.shieldStatus(e.maxHp, TELL_CHARGE_SHIELD, 3));
      lines.push(`${info.icon} Aviso: ${e.name} se cubre con Escudo y va a embestir a ${who}. ¡Rompedlo con golpes fuertes!`);
    } else if (tell.kind === 'web') lines.push(`${info.icon} Aviso: ${e.name} teje una telaraña para todos. ¡Defender para que no os atrape!`);
    else if (tell.kind === 'lob') lines.push(`${info.icon} Aviso: ${e.name} enciende una bomba. ¡Hacedle ${lobNeed(e)} de daño antes de su turno y se le caerá!`);
    else if (tell.kind === 'bite') lines.push(`${info.icon} Aviso: ${e.name} va a morder a ${who} para curarse. ¡Esquiva perfecta!`);
    else if (tell.kind === 'shadow') lines.push(`${info.icon} Aviso: ${e.name} prepara un Tajo Sombrío contra ${who}. ¡Quien use Defender no quedará Débil!`);
    else if (tell.kind === 'bomb') lines.push(`${info.icon} Aviso: ${e.name} enciende un explosivo: estalla en ${TELL_BOMB_ROUNDS} rondas contra todos. ¡Matadlo primero!`);
    else if (tell.kind === 'swell') lines.push(`${info.icon} Aviso: ${e.name} se infla. Explotará en su próximo turno contra todos. ¡Matadlo primero!`);
    else if (tell.kind === 'magma') {
      statuses.apply(combat, e.id, statuses.shieldStatus(e.maxHp, TELL_MAGMA_SHIELD, 3));
      lines.push(`${info.icon} Aviso: ${e.name} se cubre de magma (Escudo). Cada golpe os sube el Calor. ¡Rompedlo con golpes fuertes!`);
    } else if (tell.kind === 'blessing') {
      const ally = combat.enemies.find((x) => x.id === tell.targetId);
      lines.push(`${info.icon} Aviso: ${e.name} va a dar Regeneración (${TELL_BLESSING_REGEN_TURNS}) a ${ally === e ? 'sí misma' : ally?.name ?? 'un aliado'}. ¡Acabad antes con uno de los dos!`);
    } else if (tell.kind === 'burrow') lines.push(`${info.icon} Aviso: ${e.name} se entierra y saldrá bajo ${who}. No se le puede golpear. ¡${who}, usa Defender!`);
    else if (tell.kind === 'smoke') lines.push(`${info.icon} Aviso: ${e.name} rodea a ${who}: Débil en su próximo turno. ¡Defender lo evita!`);
    else if (tell.kind === 'strike') lines.push(`${info.icon} Aviso: ${e.name} carga contra ${who}. ¡Defender para no quedar Aturdido!`);
    else if (tell.kind === 'venom') {
      statuses.apply(combat, e.id, statuses.shieldStatus(e.maxHp, TELL_VENOM_SHIELD, 3));
      lines.push(`${info.icon} Aviso: ${e.name} se acoraza con Escudo y prepara su aguijón contra todos. ¡Rompedlo con golpes fuertes!`);
    } else if (tell.kind === 'oath') lines.push(`${info.icon} Aviso: ${e.name} levanta su espada en llamas contra ${who}. ¡Defender lo deja Aturdido!`);
    else if (tell.kind === 'kindle') lines.push(`${info.icon} Aviso: ${e.name} llama al fuego bajo ${who}. ¡Defender para no arder!`);
    else if (tell.kind === 'gust') lines.push(`${info.icon} Aviso: ${e.name} abre las alas: ráfaga contra todos en su próximo turno. ¡Defender para no quedar Lentos!`);
  }
  return lines;
}

/** Phase 50: the big move of a boss in its last phase, one round before. */
function announceBig(combat: CombatState, e: CombatEnemy): string[] {
  const round = combat.round;
  if (!e.bigMove || e.hp <= 0 || e.bigTell || (e.bossPhase ?? 1) < BOSS_BIG_MOVES[e.bigMove].phase || round < (e.nextBigRound ?? 1)) return [];
  // Never in the turn in which the horn sounds
  if (e.tellMove === 'horn' && (round + 1) % GRUK_HORN_EVERY === 0) return [];
  e.bigTell = { kind: e.bigMove, announcedRound: round, dueRound: round + 1 };
  const { icon } = TELL_INFO[e.bigMove];
  return [
    e.bigMove === 'smash'
      ? `${icon} Aviso: ${e.name} levanta su garrote. ¡Va a aplastar a la primera fila! Quien está Detrás se libra.`
      : `${icon} Aviso: ${e.name} coge aire para su Aliento del Fin. ¡Todos a Defender! Detrás también quita la mitad.`,
  ];
}

/** Phase 50: the big move happens in this turn of the boss. */
export function dueBig(combat: CombatState, enemy: CombatEnemy): EnemyTell | null {
  return enemy.bigTell && combat.round >= enemy.bigTell.dueRound ? enemy.bigTell : null;
}

export function finishBig(combat: CombatState, enemy: CombatEnemy): void {
  enemy.bigTell = null;
  // Announced one round before it happens
  if (enemy.bigMove) enemy.nextBigRound = combat.round + BOSS_BIG_MOVES[enemy.bigMove].every - 1;
}

/** Phase 50: the next turn of this boss is the one of its big move, so this is the last chance to get ready. */
export function bigComes(combat: CombatState, enemy: CombatEnemy): boolean {
  if (!enemy.bigTell) return false;
  const later = combat.turnOrder.findIndex((t) => t.id === enemy.id) >= combat.turnIndex;
  return combat.round + (later ? 0 : 1) >= enemy.bigTell.dueRound;
}

/** Phase 36: the Matriarca marks somebody every round, so the next mark comes as soon as the last one burns. Returns the log line. */
export function markNextFire(combat: CombatState, enemy: CombatEnemy, targetId: string | null, players: PlayerState[]): string {
  enemy.tell = { kind: 'kindle', announcedRound: combat.round, dueRound: combat.round + 1, targetId };
  const who = players.find((p) => p.id === targetId)?.name ?? '';
  return `${TELL_INFO.kindle.icon} Aviso: ${enemy.name} vuelve a llamar al fuego, ahora bajo ${who}. ¡Defender para no arder!`;
}

/** A player hit this enemy (a Saqueador that is hit after its warning drops the potion). */
export function onEnemyHit(enemy: CombatEnemy): void {
  if (enemy.tell?.kind === 'steal') enemy.tell.hit = true;
}

/** Phase 33: damage that makes a Lanzabombas drop its bomb. */
export function lobNeed(enemy: CombatEnemy): number {
  return Math.ceil(enemy.maxHp * TELL_LOB_DROP);
}

/** Phase 33: a Lanzabombas counts what it took since its warning. */
export function onEnemyHurt(enemy: CombatEnemy, dealt: number): void {
  if (enemy.tell?.kind === 'lob') enemy.tell.damage = (enemy.tell.damage ?? 0) + dealt;
}

/** Strong actions (Suerte, Especial, skills) take this Escudo off twice as fast. */
export function weakShield(enemy: CombatEnemy): boolean {
  return Boolean(enemy.tell && SHIELDED.has(enemy.tell.kind)) && statuses.shieldLeft(enemy.statuses) > 0;
}

/** Damage taken multiplier (a covered Bandido takes -50%). */
export function damageTakenMult(combat: CombatState, enemy: CombatEnemy): number {
  const t = enemy.tell;
  if (t && t.kind === 'cover' && combat.round === t.dueRound) return 1 - TELL_COVER_CUT;
  return 1;
}

/** The telegraphed move this enemy does on this turn (cover and magma are passive and never "due"). */
export function dueTell(combat: CombatState, enemy: CombatEnemy): EnemyTell | null {
  const t = enemy.tell;
  if (!t || PASSIVE.has(t.kind)) return null;
  return combat.round >= t.dueRound ? t : null;
}

export function finishTell(combat: CombatState, enemy: CombatEnemy): void {
  enemy.tell = null;
  enemy.nextTellRound = combat.round + ((enemy.tellMove && TELL_COOLDOWN_BY_KIND[enemy.tellMove]) ?? TELL_COOLDOWN_ROUNDS);
}

/** Phase 36: the marked player loses a lot by not defending (for the Consejo). */
export function wantsDefence(enemy: CombatEnemy, playerId: string): boolean {
  const t = enemy.tell;
  return Boolean(t && t.targetId === playerId && ['burrow', 'smoke', 'strike', 'oath', 'kindle'].includes(t.kind));
}

/** Howl telegraph: the next hit is heavy (for the intent line). */
export function forcesHeavy(enemy: CombatEnemy): boolean {
  return enemy.tell?.kind === 'howl';
}

/** Card line for each enemy: what it will do and what to do about it. Recomputed on every update. */
export function refreshTellTexts(combat: CombatState, players: PlayerState[]): void {
  if (combat.mode !== 'pve') return;
  for (const e of combat.enemies) {
    const big = e.hp > 0 ? e.bigTell : null;
    if (big) {
      const when = combat.round >= big.dueRound ? 'esta ronda' : 'la próxima ronda';
      e.bigText = `${TELL_INFO[big.kind].icon} ${big.kind === 'smash' ? `Va a aplastar a la primera fila (${when}) · Detrás a salvo` : `Aliento del Fin (${when}) · ¡Defender!`}`;
    } else e.bigText = null;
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
    } else if (t.kind === 'chant') {
      // From here on, what to do goes first: phones cut long lines
      text = `${info.icon} Mátalo primero · da Furia a los trasgos`;
    } else if (t.kind === 'charge') {
      const left = statuses.shieldLeft(e.statuses);
      text = left > 0 ? `${info.icon} Rompe su Escudo (${left}) · embiste a ${who}` : `${info.icon} Escudo roto: no podrá embestir`;
    } else if (t.kind === 'web') {
      text = `${info.icon} Defender · telaraña a todos (Lento)`;
    } else if (t.kind === 'lob') {
      const need = lobNeed(e);
      text = (t.damage ?? 0) >= need ? `${info.icon} ¡Se le va a caer la bomba!` : `${info.icon} Pégale ${t.damage ?? 0}/${need} · bomba que aturde a todos`;
    } else if (t.kind === 'bite') {
      text = `${info.icon} Esquiva perfecta · muerde a ${who} y se cura`;
    } else if (t.kind === 'shadow') {
      text = `${info.icon} Defender · tajo a ${who} y Débil a todos`;
    } else if (t.kind === 'swell') {
      text = `${info.icon} Mátalo primero · explota contra todos (Quemadura)`;
    } else if (t.kind === 'magma') {
      const shield = statuses.shieldLeft(e.statuses);
      text = shield > 0 ? `${info.icon} Rompe su Escudo (${shield}) · golpearlo sube tu Calor` : `${info.icon} Coraza rota: ya no quema`;
    } else if (t.kind === 'blessing') {
      const ally = combat.enemies.find((x) => x.id === t.targetId);
      text = !ally || ally.hp <= 0 ? `${info.icon} Su aliado ha caído: no hay bendición` : `${info.icon} Acaba con uno · da Regeneración a ${ally === e ? 'sí misma' : ally.name}`;
    } else if (t.kind === 'burrow') {
      text = isHidden(combat.enemies, e) ? `${info.icon} ${who}: Defender · bajo tierra, no se le puede golpear` : `${info.icon} ${who}: Defender · ya puedes golpearlo`;
    } else if (t.kind === 'smoke') {
      text = `${info.icon} ${who}: Defender · humo que deja Débil`;
    } else if (t.kind === 'strike') {
      text = `${info.icon} ${who}: Defender · golpe que deja Aturdido`;
    } else if (t.kind === 'venom') {
      const shield = statuses.shieldLeft(e.statuses);
      text = shield > 0 ? `${info.icon} Rompe su Escudo (${shield}) · Veneno a todos` : `${info.icon} Coraza rota: no podrá picar`;
    } else if (t.kind === 'oath') {
      text = `${info.icon} ${who}: Defender · tajo con Quemadura`;
    } else if (t.kind === 'kindle') {
      text = `${info.icon} ${who}: Defender · fuego bajo sus pies`;
    } else if (t.kind === 'gust') {
      text = `${info.icon} Defender · ráfaga a todos (Lento)`;
    } else {
      text = `${info.icon} Va a tocar el cuerno: refuerzo y Furia para los trasgos`;
    }
    e.tellText = text;
  }
}
