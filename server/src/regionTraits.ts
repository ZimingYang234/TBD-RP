/**
 * Phase 5: map rules. Each region has one combat rule; roomManager only calls these hooks.
 * State lives in combat.region.
 */
import {
  REGION_ASTRAL_EVERY,
  REGION_CRYSTAL_EVERY,
  REGION_CRYSTAL_MAX_PCT,
  REGION_CRYSTAL_STORE_PCT,
  REGION_FROST_REPEAT_PENALTY,
  REGION_POISON_MAX_STACKS,
  REGION_RUINS_REVIVE_PCT,
  REGION_TIDE_PCT,
  REGION_TRAITS,
  TRAP_KINDS,
  TRAP_LABELS,
  FIRE_SPOTS,
  FIRE_SPOT_LABELS,
  REGION_FIRE_BURN_BONUS,
  STATUS_TURNS,
  fireSpotOf,
  type CombatEnemy,
  type CombatState,
  type CombatStatus,
  type FireSpot,
  type PlayerState,
  type RegionCombatState,
} from '@tbd/shared';

export interface RegionWorld {
  combat: CombatState;
  players: PlayerState[];
  log: (msg: string) => void;
  /** Heals a player through the usual rules (curses, items). Returns HP gained. */
  healPlayer: (player: PlayerState, amount: number) => number;
}

/** Actions that can never be revived from in Ruinas del Olvido. */
const FINAL_BLOW_ACTIONS = new Set(['duo', 'special', 'skill_safe', 'skill_pierce']);

/** Phase 13: maps with the Trampas Trasgas rule. */
export function hasTraps(id: string | null | undefined): boolean {
  return Boolean(id && REGION_TRAITS[id]?.name === 'Trampas Trasgas');
}

/** Phase 45: the rule triggers: the client flashes it. Only the last ones are kept. */
export function proc(combat: CombatState | null | undefined, text: string, id?: string): void {
  const region = combat?.region;
  if (!region) return;
  const list = region.procs ?? [];
  region.procs = [...list, { n: (list.at(-1)?.n ?? 0) + 1, text, ...(id ? { id } : {}) }].slice(-6);
}

function setTrap(state: RegionCombatState, log?: (msg: string) => void): void {
  state.trap = TRAP_KINDS[Math.floor(Math.random() * TRAP_KINDS.length)];
  log?.(`🪤 Trampa Trasga en ${TRAP_LABELS[state.trap]} esta ronda: usarla cuesta un 10% de tu vida máxima.`);
}

/** Phase 35: maps with the Suelo Ardiente rule. */
export function hasFire(id: string | null | undefined): boolean {
  return Boolean(id && REGION_TRAITS[id]?.name === 'Suelo Ardiente');
}

const spotOf = (combat: CombatState, enemy: CombatEnemy): FireSpot => fireSpotOf(combat.enemies.indexOf(enemy), combat.enemies.length);

/** Phase 36: the Dragón de Ceniza, who decides where it burns. */
function dragonOf(combat: CombatState): CombatEnemy | undefined {
  return combat.enemies.find((e) => e.mechanic === 'dragon' && e.hp > 0);
}

/** Two of the three places, for the second phase of the dragon. */
export function markDragonFire(combat: CombatState): void {
  if (!combat.region) return;
  const safe = FIRE_SPOTS[Math.floor(Math.random() * FIRE_SPOTS.length)];
  [combat.region.fireNext, combat.region.fireNext2] = FIRE_SPOTS.filter((s) => s !== safe);
}

/** Round start in the fight against the dragon: the fire is only there in its second phase. */
function dragonRound(world: RegionWorld, state: RegionCombatState, dragon: CombatEnemy): void {
  const on = dragon.bossPhase === 2;
  state.fire = on ? (state.fireNext ?? null) : null;
  state.fire2 = on ? (state.fireNext2 ?? null) : null;
  if (on) markDragonFire(world.combat);
  else state.fireNext = state.fireNext2 = null;
  if (!state.fire || !state.fire2) return;
  const centre = inFire(world.combat, dragon);
  world.log(`🔥 Arde el suelo: ${FIRE_SPOT_LABELS[state.fire]} y ${FIRE_SPOT_LABELS[state.fire2]}. ${centre ? `Atacar de cerca a ${dragon.name} quema.` : `${dragon.name} está fuera del fuego: ¡es el momento!`}`);
}

/** The place that burns next round, where an enemy still stands. */
function nextFire(combat: CombatState): FireSpot | null {
  const alive = combat.enemies.filter((e) => e.hp > 0);
  return alive.length > 1 ? spotOf(combat, alive[Math.floor(Math.random() * alive.length)]) : null;
}

/** First fire of a fight: it is marked now and burns in round 2. */
export function lightFire(combat: CombatState): void {
  if (dragonOf(combat)) return;
  if (combat.region && hasFire(combat.region.id) && combat.mode === 'pve') combat.region.fireNext = nextFire(combat);
}

/** This enemy stands in the fire now (the last one is burned by it instead). */
export function inFire(combat: CombatState | null | undefined, enemy: CombatEnemy): boolean {
  const region = combat?.region;
  if (!combat || !region?.fire) return false;
  if (enemy.mechanic !== 'dragon' && combat.enemies.filter((e) => e.hp > 0 || e === enemy).length <= 1) return false;
  return [region.fire, region.fire2].includes(spotOf(combat, enemy));
}

/** Quemadura hurts more in the fire. */
export function burnMult(combat: CombatState, enemy: CombatEnemy | undefined): number {
  return enemy && inFire(combat, enemy) ? 1 + REGION_FIRE_BURN_BONUS : 1;
}

export function initRegion(regionId: string): RegionCombatState | null {
  const info = REGION_TRAITS[regionId];
  if (!info) return null;
  const state: RegionCombatState = { id: regionId, name: info.name, desc: info.desc };
  if (hasTraps(regionId)) setTrap(state);
  return state;
}

/** Log line shown when a fight starts. */
export function introLine(state: RegionCombatState | null): string | null {
  if (!state) return null;
  const trap = state.trap ? ` 🪤 Esta ronda la trampa está en ${TRAP_LABELS[state.trap]}.` : '';
  return `Regla del mapa: ${state.name}. ${state.desc}${trap}`;
}

/** Phase 13: the action falls in this round's trap. */
export function trappedAction(combat: CombatState | null | undefined, trap: string | null): boolean {
  return Boolean(trap && combat?.region?.trap && combat.region.trap === trap);
}

function regionId(combat: CombatState | null | undefined): string | null {
  return combat?.region?.id ?? null;
}

/** Called when a new round begins (after the round counter went up). */
export function onRoundStart(world: RegionWorld): void {
  const combat = world.combat;
  const state = combat.region;
  if (!state) return;
  const round = combat.round;

  if (hasTraps(state.id)) setTrap(state, world.log);

  const dragon = dragonOf(combat);
  if (dragon) dragonRound(world, state, dragon);
  else if (hasFire(state.id) && combat.mode === 'pve') {
    const alive = combat.enemies.filter((e) => e.hp > 0);
    state.fire = alive.length > 1 ? (state.fireNext ?? null) : null;
    state.fireNext = nextFire(combat);
    if (alive.length === 1) {
      const [last] = alive;
      last.statuses = addStatus(combat, last.statuses, { kind: 'burn', turns: STATUS_TURNS });
      world.log(`🔥 El suelo arde bajo ${last.name}: Quemadura (${STATUS_TURNS}).`);
      proc(combat, '🔥 ¡Suelo Ardiente! Quemadura', last.id);
    } else if (state.fire) {
      const burning = alive.find((e) => spotOf(combat, e) === state.fire);
      world.log(`🔥 Arde el suelo: ${FIRE_SPOT_LABELS[state.fire]}${burning ? ` (${burning.name}). Atacarlo de cerca quema.` : '.'}`);
    }
  }

  if (state.id === 'plano-astral' && round > 1 && (round - 1) % REGION_ASTRAL_EVERY === 0) {
    combat.turnOrder.reverse();
    state.reversed = !state.reversed;
    world.log('✨ ¡Inversión Astral! El orden de turnos se invierte.');
    proc(combat, '✨ ¡Inversión Astral! Turnos al revés');
  }

  if (state.id === 'archipielago-coral') proc(combat, round % 2 === 1 ? `🌊 ¡Marea alta! +${Math.round(REGION_TIDE_PCT * 100)}% de daño` : `🌊 ¡Marea baja! -${Math.round(REGION_TIDE_PCT * 100)}% de daño`);

  if (state.id === 'abismo-cristal' && round % REGION_CRYSTAL_EVERY === 0) {
    const stored = state.crystal ?? 0;
    state.crystal = 0;
    if (stored < 1) return;
    const players = world.players.filter((p) => p.hp > 0);
    const enemies = combat.mode === 'pve' ? combat.enemies.filter((e) => e.hp > 0) : [];
    const count = players.length + enemies.length;
    if (count === 0) return;
    const share = stored / count;
    let total = 0;
    // Non-lethal: the explosion never ends the fight by itself.
    for (const t of [...players, ...enemies]) {
      const cap = t.maxHp * REGION_CRYSTAL_MAX_PCT;
      const dmg = Math.max(0, Math.min(t.hp - 1, Math.round(Math.min(share, cap))));
      t.hp -= dmg;
      total += dmg;
    }
    world.log(`💎 ¡Los cristales explotan! ${total} de daño repartido entre todos.`);
    proc(combat, `💎 ¡Los cristales explotan! ${total} de daño`);
  }
}

/** Damage multiplier for every hit this round (Archipiélago). */
export function globalDamageMult(combat: CombatState | null | undefined): number {
  const id = regionId(combat);
  if (!combat || !id) return 1;
  if (id === 'archipielago-coral') return combat.round % 2 === 1 ? 1 + REGION_TIDE_PCT : 1 - REGION_TIDE_PCT;
  return 1;
}

/** Short text of the current round effect, for hit notes. */
export function globalDamageNote(combat: CombatState | null | undefined): string | null {
  const m = globalDamageMult(combat);
  if (m === 1) return null;
  const pct = Math.round((m - 1) * 100);
  return pct > 0 ? `Marea +${pct}%` : `Marea ${pct}%`;
}

/** Ventisca: penalty when a player repeats the same action. Does not record it. */
export function repeatPenalty(combat: CombatState, playerId: string, action: string): number {
  if (regionId(combat) !== 'ventisca') return 0;
  return combat.region?.lastAction?.[playerId] === action ? REGION_FROST_REPEAT_PENALTY : 0;
}

export function recordAction(combat: CombatState, playerId: string, action: string): void {
  const state = combat.region;
  if (!state || state.id !== 'ventisca') return;
  state.lastAction = { ...(state.lastAction ?? {}), [playerId]: action };
}

/** Abismo de Cristal: store part of the damage dealt. */
export function storeDamage(combat: CombatState | null | undefined, amount: number): void {
  const state = combat?.region;
  if (!state || state.id !== 'abismo-cristal' || amount <= 0) return;
  state.crystal = (state.crystal ?? 0) + amount * REGION_CRYSTAL_STORE_PCT;
}

/** Adds a status; in Pantano de Bruma poison stacks up to 3. */
export function addStatus(
  combat: CombatState | null | undefined,
  list: CombatStatus[] | undefined,
  status: CombatStatus
): CombatStatus[] {
  const cur = list ?? [];
  const old = cur.find((s) => s.kind === status.kind);
  const rest = cur.filter((s) => s.kind !== status.kind);
  if (status.kind === 'poison' && old && regionId(combat) === 'pantano-bruma') {
    const stacks = Math.min(REGION_POISON_MAX_STACKS, (old.stacks ?? 1) + (status.stacks ?? 1));
    proc(combat, `☠️ ¡Bruma Tóxica! Veneno x${stacks}`);
    return [...rest, { ...status, turns: Math.max(old.turns, status.turns), stacks }];
  }
  return [...rest, status];
}

/**
 * Ruinas del Olvido: a normal enemy that just dropped to 0 comes back once at 25%,
 * unless the killing blow was a Duo attack or a skill. Returns true if it revived.
 */
export function tryRevive(world: { combat: CombatState; log: (m: string) => void }, enemy: CombatEnemy, cause: string): boolean {
  if (regionId(world.combat) !== 'ruinas-olvido') return false;
  if (enemy.hp > 0 || enemy.isBoss || enemy.revived) return false;
  if (FINAL_BLOW_ACTIONS.has(cause)) {
    enemy.revived = true;
    return false;
  }
  enemy.revived = true;
  enemy.hp = Math.max(1, Math.round(enemy.maxHp * REGION_RUINS_REVIVE_PCT));
  enemy.statuses = [];
  proc(world.combat, `💀 ¡${enemy.name} revive!`, enemy.id);
  world.log(`💀 ¡${enemy.name} se levanta de las ruinas con ${enemy.hp} PV! (Remátalo con un Dúo o una habilidad)`);
  return true;
}
