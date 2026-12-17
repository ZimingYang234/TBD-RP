/**
 * Phase 5: map rules. Each region has one combat rule; roomManager only calls these hooks.
 * State lives in combat.region.
 */
import {
  REGION_ASTRAL_EVERY,
  REGION_CRYSTAL_EVERY,
  REGION_CRYSTAL_MAX_PCT,
  REGION_CRYSTAL_STORE_PCT,
  REGION_FLOWER_BOSS_HEAL_PCT,
  REGION_FLOWER_HEAL_PCT,
  REGION_FROST_REPEAT_PENALTY,
  REGION_POISON_MAX_STACKS,
  REGION_RUINS_REVIVE_PCT,
  REGION_SUN_MAX,
  REGION_SUN_PER_ROUND,
  REGION_TIDE_PCT,
  REGION_TRAITS,
  type CombatEnemy,
  type CombatState,
  type CombatStatus,
  type CombatTurnEntry,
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

export function initRegion(regionId: string): RegionCombatState | null {
  const info = REGION_TRAITS[regionId];
  if (!info) return null;
  return { id: regionId, name: info.name, desc: info.desc };
}

/** Log line shown when a fight starts. */
export function introLine(state: RegionCombatState | null): string | null {
  return state ? `Regla del mapa: ${state.name}. ${state.desc}` : null;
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

  if (state.id === 'valderroble' && round >= 2 && round % 2 === 0) {
    state.flower = true;
    world.log('🌸 Aparece una flor: quien actúe ahora se curará.');
  }

  if (state.id === 'plano-astral' && round > 1 && (round - 1) % REGION_ASTRAL_EVERY === 0) {
    combat.turnOrder.reverse();
    state.reversed = !state.reversed;
    world.log('✨ ¡Inversión Astral! El orden de turnos se invierte.');
  }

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
  }
}

/** A combatant is about to take its turn (Valderroble flower). */
export function onTurnBegins(world: RegionWorld, entry: CombatTurnEntry): void {
  const state = world.combat.region;
  if (!state?.flower) return;
  state.flower = false;
  if (entry.kind === 'player') {
    const p = world.players.find((pl) => pl.id === entry.id);
    if (!p) return;
    const gained = world.healPlayer(p, Math.max(1, Math.round(p.maxHp * REGION_FLOWER_HEAL_PCT)));
    world.log(`🌸 ${p.name} recoge la flor y recupera ${gained} PV.`);
  } else {
    const e = world.combat.enemies.find((en) => en.id === entry.id);
    if (!e) return;
    const pct = e.isBoss ? REGION_FLOWER_BOSS_HEAL_PCT : REGION_FLOWER_HEAL_PCT;
    const before = e.hp;
    e.hp = Math.min(e.maxHp, e.hp + Math.max(1, Math.round(e.maxHp * pct)));
    world.log(`🌸 ${e.name} recoge la flor y recupera ${e.hp - before} PV.`);
  }
}

/** Damage multiplier for every hit this round (Solceniza, Archipiélago). */
export function globalDamageMult(combat: CombatState | null | undefined): number {
  const id = regionId(combat);
  if (!combat || !id) return 1;
  if (id === 'solceniza') return 1 + Math.min(REGION_SUN_MAX, REGION_SUN_PER_ROUND * combat.round);
  if (id === 'archipielago-coral') return combat.round % 2 === 1 ? 1 + REGION_TIDE_PCT : 1 - REGION_TIDE_PCT;
  return 1;
}

/** Short text of the current round effect, for hit notes. */
export function globalDamageNote(combat: CombatState | null | undefined): string | null {
  const m = globalDamageMult(combat);
  if (m === 1) return null;
  const pct = Math.round((m - 1) * 100);
  return regionId(combat) === 'archipielago-coral'
    ? pct > 0
      ? `Marea +${pct}%`
      : `Marea ${pct}%`
    : `Sol +${pct}%`;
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
  world.log(`💀 ¡${enemy.name} se levanta de las ruinas con ${enemy.hp} PV! (Remátalo con un Dúo o una habilidad)`);
  return true;
}
