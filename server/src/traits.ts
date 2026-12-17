/**
 * Item traits (phase 2). Every item effect lives here; roomManager only calls the hooks.
 * Per-fight state is kept in combat.traitState[playerId].
 */
import {
  DODGE_PERFECT_PCT,
  ELITE_CURSE_HEAL_MULT,
  FORGE_WEAPON_DMG_PER_LEVEL,
  ITEMS_BY_ID,
  STATUS_TURNS,
  TRAIT,
  type CombatEnemy,
  type CombatState,
  type CombatStatus,
  type ItemSetId,
  type PlayerState,
  type StatusKind,
} from '@tbd/shared';
import * as regionTraits from './regionTraits.js';

export interface TraitWorld {
  combat: CombatState;
  players: PlayerState[];
  log: (msg: string) => void;
}

export type DamageAction = 'attack' | 'luck' | 'special' | 'skill_safe' | 'skill_pierce' | 'duo';

// ---------------------------------------------------------------------------
// Gear helpers
// ---------------------------------------------------------------------------

export function equippedIds(p: PlayerState): string[] {
  return [p.equippedWeaponId, p.equippedArmorId, p.equippedAmuletId].filter(
    (id): id is string => typeof id === 'string'
  );
}

function has(p: PlayerState, itemId: string): boolean {
  return p.equippedWeaponId === itemId || p.equippedArmorId === itemId || p.equippedAmuletId === itemId;
}

/** Pieces of a set the player wears (0-3). */
export function setPieces(p: PlayerState, set: ItemSetId): number {
  return equippedIds(p).filter((id) => ITEMS_BY_ID[id]?.set === set).length;
}

export function setComplete(p: PlayerState, set: ItemSetId): boolean {
  return setPieces(p, set) >= 3;
}

function st(world: TraitWorld, playerId: string): Record<string, number> {
  world.combat.traitState = world.combat.traitState ?? {};
  world.combat.traitState[playerId] = world.combat.traitState[playerId] ?? {};
  return world.combat.traitState[playerId];
}

function chance(p: number): boolean {
  return Math.random() < p;
}

function addStatus(combat: CombatState | undefined, list: CombatStatus[] | undefined, status: CombatStatus): CombatStatus[] {
  return regionTraits.addStatus(combat, list, status);
}

/** A burn/poison applied by this player (Corazón de Ceniza doubles their burns). */
export function makeStatus(p: PlayerState | null, kind: StatusKind): CombatStatus {
  const status: CombatStatus = { kind, turns: STATUS_TURNS };
  if (p) status.sourceId = p.id;
  if (p && kind === 'burn' && has(p, 'amulet_ash_heart')) status.mult = TRAIT.ashBurnMult;
  return status;
}

function applyToEnemy(world: TraitWorld, enemy: CombatEnemy, status: CombatStatus): void {
  enemy.statuses = addStatus(world.combat, enemy.statuses, status);
}

function applyToPlayer(world: TraitWorld, target: PlayerState, status: CombatStatus): void {
  world.combat.playerStatuses = world.combat.playerStatuses ?? {};
  world.combat.playerStatuses[target.id] = addStatus(world.combat, world.combat.playerStatuses[target.id], status);
}

// ---------------------------------------------------------------------------
// Passive numbers used outside combat hooks
// ---------------------------------------------------------------------------

/** Gold multiplier (Bolsa Rota). */
export function goldMult(p: PlayerState): number {
  return has(p, 'amulet_purse') ? 1 + TRAIT.pursesGold : 1;
}

/** Potion heal (Frasco Eterno). */
export function potionAmount(p: PlayerState, base: number): number {
  return has(p, 'amulet_flask') ? Math.round(base * (1 + TRAIT.flaskPotion)) : base;
}

/** Skill cooldown (Ojo del Emperador). */
export function cooldownFor(p: PlayerState, base: number): number {
  if (!has(p, 'amulet_emperor_eye')) return base;
  return Math.max(TRAIT.emperorCdMin, base - TRAIT.emperorCdCut);
}

/** Perfect dodge reduction in percent (Túnica Ligera). */
export function perfectDodgePct(p: PlayerState): number {
  return has(p, 'armor_light') ? TRAIT.lightPerfectDodgePct : DODGE_PERFECT_PCT;
}

/** Duo bar fill rate (Hermandad set). Used by the Duo bar. */
export function duoBarRate(p: PlayerState): number {
  return setComplete(p, 'hermandad') ? TRAIT.hermandadDuoRate : 1;
}

/** Corona Trasga: the first Suerte fail of each fight keeps the streak. */
export function keepsStreakOnLuckFail(world: TraitWorld, p: PlayerState): boolean {
  if (!has(p, 'amulet_goblin_crown')) return false;
  const s = st(world, p.id);
  if (s.crownUsed) return false;
  s.crownUsed = 1;
  return true;
}

/** Piel del Condenado: no healing in fights. */
export function blocksHealing(p: PlayerState): boolean {
  return has(p, 'armor_damned');
}

// ---------------------------------------------------------------------------
// onHeal
// ---------------------------------------------------------------------------

/**
 * Heal a player during a fight. Applies Piel del Condenado and Vínculo.
 * Returns the HP actually gained by the player.
 */
export function onHeal(world: TraitWorld, p: PlayerState, amount: number, share = true): number {
  if (amount <= 0 || p.hp <= 0) return 0;
  if (blocksHealing(p)) return 0;
  // Phase 4: Maldito elites halve healing
  const cursed = (world.combat?.playerStatuses?.[p.id] ?? []).some((s) => s.kind === 'cursed');
  const before = p.hp;
  p.hp = Math.min(p.maxHp, p.hp + Math.max(cursed ? 1 : 0, Math.round(amount * (cursed ? ELITE_CURSE_HEAL_MULT : 1))));
  const gained = p.hp - before;
  if (share && has(p, 'amulet_bond') && gained > 0) {
    const part = Math.max(1, Math.round(gained * TRAIT.bondShare));
    for (const ally of world.players) {
      if (ally.id === p.id || ally.hp <= 0) continue;
      const g = onHeal(world, ally, part, false);
      if (g > 0) world.log(`Vínculo: ${ally.name} recupera ${g} de vida.`);
    }
  }
  return gained;
}

// ---------------------------------------------------------------------------
// onTurnStart
// ---------------------------------------------------------------------------

/** Enemy turn start: Manto Helado freezes. Returns true when the enemy loses its turn. */
export function onTurnStart(world: TraitWorld, enemy: CombatEnemy): boolean {
  const frozen = (enemy.statuses ?? []).some((s) => s.kind === 'frozen');
  if (!frozen) return false;
  enemy.statuses = (enemy.statuses ?? []).filter((s) => s.kind !== 'frozen');
  world.log(`${enemy.name} está congelado y pierde su turno.`);
  return true;
}

/** Player chose Defender. Returns extra ally ids covered (Glacial set). */
export function onDefend(world: TraitWorld, p: PlayerState): string[] {
  st(world, p.id).afterDefend = 1;
  if (!setComplete(p, 'glacial') || world.combat.mode !== 'pve') return [];
  return world.players.filter((a) => a.id !== p.id && a.hp > 0).map((a) => a.id);
}

// ---------------------------------------------------------------------------
// onAttack
// ---------------------------------------------------------------------------

export interface AttackTarget {
  /** Enemy or rival id (Colmillo de Huargo). */
  id?: string;
  hp: number;
  maxHp: number;
  isBoss: boolean;
  burning: boolean;
}

/**
 * Before a damaging action. Returns an additive bonus (goes into the damage formula's
 * "1 + bonuses") and a multiplier, plus short notes.
 */
export function onAttack(
  world: TraitWorld,
  p: PlayerState,
  action: DamageAction,
  target: AttackTarget | null
): { bonus: number; mult: number; notes: string[] } {
  let bonus = 0;
  let mult = 1;
  const notes: string[] = [];
  const s = st(world, p.id);

  const weaponLevel = p.equippedWeaponId ? p.itemUpgrades?.[p.equippedWeaponId] ?? 0 : 0;
  bonus += weaponLevel * FORGE_WEAPON_DMG_PER_LEVEL;

  if (has(p, 'weapon_rusty')) bonus += TRAIT.rustyDmg;
  if (has(p, 'weapon_club') && target && target.hp >= target.maxHp) {
    bonus += TRAIT.clubFullHpDmg;
    notes.push('Garrote');
  }
  if (has(p, 'weapon_crossbow')) bonus += TRAIT.crossbowDmg;
  if (has(p, 'amulet_ember') && target?.burning) {
    bonus += TRAIT.emberBurningDmg;
    notes.push('Ascua Viva');
  }
  if (s.afterDefend) {
    s.afterDefend = 0;
    if (has(p, 'amulet_blackflake')) {
      bonus += TRAIT.blackflakeDmg;
      notes.push('Copo Negro');
    }
  }
  if (has(p, 'weapon_astral') && target?.isBoss) {
    bonus += TRAIT.dragonBossDmg;
    notes.push('Matadragones');
  }
  if (has(p, 'weapon_reaper')) {
    bonus += TRAIT.reaperDmg;
    const cost = Math.max(1, Math.round(p.maxHp * TRAIT.reaperCostPct));
    p.hp = Math.max(1, p.hp - cost);
    notes.push(`Segadora -${cost} PV`);
  }
  if (action === 'luck' && has(p, 'amulet_dice')) bonus += TRAIT.diceLuckDmg;
  // Phase 6: exclusivo
  if (has(p, 'weapon_warg_fang')) {
    const others = world.players.filter((a) => a.id !== p.id);
    if (others.length === 0) {
      bonus += TRAIT.wargSoloDmg;
      notes.push('Colmillo de Huargo');
    } else if (target?.id) {
      const hits = st(world, `hits:${target.id}`);
      const round = world.combat.round ?? 0;
      if (others.some((a) => hits[a.id] === round)) {
        bonus += TRAIT.wargAllyHitDmg;
        notes.push('Colmillo de Huargo');
      }
    }
  }
  if (has(p, 'amulet_sentinel_lens') && target && p.maxHp > 0 && target.hp / Math.max(1, target.maxHp) > p.hp / p.maxHp) {
    bonus += TRAIT.lensDmg;
    notes.push('Lente del Centinela');
  }
  if (has(p, 'weapon_giant_pincer')) {
    if (!s.pincerUsed) {
      s.pincerUsed = 1;
      bonus += TRAIT.pincerFirstDmg;
      notes.push('Pinza Gigante');
    } else if ((world.combat.round ?? 0) % 2 === 0) {
      bonus += TRAIT.pincerEvenDmg;
      notes.push('Pinza Gigante (ronda par)');
    }
  }
  if (action === 'attack' && has(p, 'weapon_hydra_fang')) {
    mult *= 2 * TRAIT.hydraHitPct;
    notes.push('Hidra: doble golpe');
  }
  if (has(p, 'amulet_blood_pact') && p.hp < p.maxHp * TRAIT.pactBelow) {
    mult *= TRAIT.pactMult;
    notes.push('Pacto de Sangre x2');
  }
  // Lanza Hermana: an ally's spear buffs this hit
  for (const ally of world.players) {
    if (ally.id === p.id) continue;
    const as = st(world, ally.id);
    if (as.sisterReady) {
      as.sisterReady = 0;
      bonus += TRAIT.sisterAllyDmg;
      notes.push('Lanza Hermana');
      break;
    }
  }
  return { bonus, mult, notes };
}

/**
 * After a damaging action landed. Procs statuses, lifesteal, splash and set effects.
 * `enemy` is the main target in PvE, `rival` in PvP.
 */
export function onAttackLanded(
  world: TraitWorld,
  p: PlayerState,
  action: DamageAction,
  damage: number,
  enemy: CombatEnemy | null,
  rival: PlayerState | null
): string[] {
  const notes: string[] = [];
  const s = st(world, p.id);
  const pve = world.combat.mode === 'pve';
  const living = pve ? world.combat.enemies.filter((e) => e.hp > 0) : [];

  const inflict = (kind: StatusKind): void => {
    const status = makeStatus(p, kind);
    if (enemy && enemy.hp > 0) applyToEnemy(world, enemy, status);
    else if (rival && rival.hp > 0 && (kind === 'burn' || kind === 'poison')) applyToPlayer(world, rival, status);
  };

  if (has(p, 'weapon_chipped') && chance(TRAIT.chippedPoison)) {
    inflict('poison');
    notes.push('+Veneno');
  }
  if (has(p, 'weapon_fiery') && chance(TRAIT.fieryBurn)) {
    inflict('burn');
    notes.push('+Quemadura');
  }
  if (has(p, 'weapon_ice') && enemy && chance(TRAIT.iceChill)) {
    inflict('chilled');
    notes.push('+Helado');
  }
  if (has(p, 'weapon_bloody') && damage > 0) {
    const g = onHeal(world, p, Math.max(1, Math.round(damage * TRAIT.bloodySteal)));
    if (g > 0) notes.push(`Robo de vida +${g}`);
  }
  if (has(p, 'weapon_sister')) s.sisterReady = 1;

  // Phase 6: remember who hit what this round (Colmillo de Huargo)
  const hitId = enemy?.id ?? rival?.id;
  if (hitId) st(world, `hits:${hitId}`)[p.id] = world.combat.round ?? 0;
  // Aguijón de Ceniza: hits on burning enemies lower their damage for 1 turn
  if (has(p, 'weapon_ash_sting') && enemy && enemy.hp > 0 && (enemy.statuses ?? []).some((x) => x.kind === 'burn')) {
    st(world, `enemy:${enemy.id}`).ashSting = 1;
    notes.push('Aguijón: -15% daño');
  }
  // Núcleo de Cuarzo: stored damage goes into the next special
  if (action === 'special' && has(p, 'amulet_quartz_core') && (s.quartz ?? 0) > 0) {
    const extra = Math.round(s.quartz);
    s.quartz = 0;
    if (enemy && enemy.hp > 0) enemy.hp = Math.max(0, enemy.hp - extra);
    else if (rival && rival.hp > 0) rival.hp = Math.max(1, rival.hp - extra);
    notes.push(`Núcleo de Cuarzo +${extra}`);
  }

  if (action === 'attack' && has(p, 'weapon_titan_hammer')) {
    s.titanCount = (s.titanCount ?? 0) + 1;
    if (s.titanCount % TRAIT.titanEvery === 0 && pve) {
      const others = living.filter((e) => e.id !== enemy?.id);
      for (const e of others) e.hp = Math.max(0, e.hp - damage);
      if (others.length > 0) notes.push(`Martillo del Titán: ${damage} a todos`);
    }
  }
  if (action === 'special' && pve && setComplete(p, 'igneo')) {
    for (const e of world.combat.enemies.filter((en) => en.hp > 0)) applyToEnemy(world, e, makeStatus(p, 'burn'));
    notes.push('Set Ígneo: todos quemados');
  }
  return notes;
}

// ---------------------------------------------------------------------------
// onHitTaken
// ---------------------------------------------------------------------------

/**
 * A player is about to take `damage` (already after DEF, Defender and dodge).
 * Applies defensive traits and their side effects. Returns the final damage.
 */
export function onHitTaken(
  world: TraitWorld,
  victim: PlayerState,
  damage: number,
  attacker: { enemy?: CombatEnemy; player?: PlayerState },
  perfectDodge = false
): { damage: number; notes: string[] } {
  const notes: string[] = [];
  const s = st(world, victim.id);
  let dmg = damage;

  // Phase 6: Aguijón de Ceniza weakened this enemy
  if (attacker.enemy) {
    const es = st(world, `enemy:${attacker.enemy.id}`);
    if (es.ashSting) {
      es.ashSting = 0;
      dmg *= 1 - TRAIT.ashStingCut;
      notes.push('Aguijón -15%');
    }
  }
  // Phase 6: Alas de Gárgola, the hit after a perfect dodge
  if (has(victim, 'armor_gargoyle_wings')) {
    if (s.gargoyleReady) {
      s.gargoyleReady = 0;
      dmg *= 1 - TRAIT.gargoyleCut;
      notes.push('Alas de Gárgola -30%');
    }
    if (perfectDodge) s.gargoyleReady = 1;
  }

  if (attacker.enemy) {
    const chilled = (attacker.enemy.statuses ?? []).some((x) => x.kind === 'chilled');
    if (chilled) {
      attacker.enemy.statuses = (attacker.enemy.statuses ?? []).filter((x) => x.kind !== 'chilled');
      dmg *= 1 - TRAIT.chillCut;
      notes.push('Helado -30%');
    }
  }
  if (has(victim, 'weapon_crossbow')) dmg *= 1 + TRAIT.crossbowTaken;
  const firstHit = !s.hitsTaken;
  s.hitsTaken = (s.hitsTaken ?? 0) + 1;
  if (firstHit && has(victim, 'armor_glacial')) {
    dmg *= 1 - TRAIT.glacialFirstHit;
    notes.push('Coraza Glacial -50%');
  } else if (firstHit && has(victim, 'armor_woodshield')) {
    dmg *= 1 - TRAIT.woodShieldFirstHit;
    notes.push('Escudo de Madera -25%');
  }
  if (has(victim, 'armor_damned')) dmg *= 1 - TRAIT.damnedCut;
  if (s.whistleGuard) {
    s.whistleGuard = 0;
    dmg *= 1 - TRAIT.whistleCut;
    notes.push('Silbato -50%');
  }
  dmg = Math.max(dmg > 0 ? 1 : 0, Math.round(dmg));

  // Escudo Gemelo: an ally takes 20% of this hit
  if (dmg > 0) {
    const twin = world.players.find((a) => a.id !== victim.id && a.hp > 1 && has(a, 'armor_twin'));
    if (twin) {
      const part = Math.round(dmg * TRAIT.twinShare);
      if (part > 0) {
        twin.hp = Math.max(1, twin.hp - part);
        dmg -= part;
        notes.push(`${twin.name} cubre ${part}`);
      }
    }
  }

  // Égida Eterna: survive a deadly hit once per fight
  if (dmg >= victim.hp && has(victim, 'armor_eternal') && !s.aegisUsed) {
    s.aegisUsed = 1;
    dmg = Math.max(0, victim.hp - 1);
    notes.push('Égida Eterna');
  }

  if (dmg > 0) {
    // Phase 6: Núcleo de Cuarzo stores 10% of the damage taken
    if (has(victim, 'amulet_quartz_core')) s.quartz = (s.quartz ?? 0) + dmg * TRAIT.quartzStore;
    // Phase 6: Piel de Yeti, the first time you fall under 50% you heal 20%
    if (has(victim, 'armor_yeti_hide') && !s.yetiUsed) {
      const left = victim.hp - dmg;
      if (left > 0 && left < victim.maxHp * TRAIT.yetiBelow) {
        s.yetiUsed = 1;
        const heal = Math.round(victim.maxHp * TRAIT.yetiHeal);
        if (!blocksHealing(victim) && heal > 0) {
          dmg = Math.max(0, dmg - heal);
          notes.push(`Piel de Yeti +${heal}`);
        }
      }
    }
    if (has(victim, 'armor_thorns')) {
      const back = Math.max(1, Math.round(dmg * TRAIT.thornsReflect));
      if (attacker.enemy) attacker.enemy.hp = Math.max(0, attacker.enemy.hp - back);
      else if (attacker.player) attacker.player.hp = Math.max(1, attacker.player.hp - back);
      notes.push(`Espinas ${back}`);
    }
    if (has(victim, 'armor_embers') && chance(TRAIT.embersBurn)) {
      if (attacker.enemy) applyToEnemy(world, attacker.enemy, makeStatus(victim, 'burn'));
      else if (attacker.player) applyToPlayer(world, attacker.player, makeStatus(victim, 'burn'));
      notes.push('Brasas');
    }
    if (has(victim, 'armor_frost_mantle') && attacker.enemy) {
      const p = attacker.enemy.isBoss ? TRAIT.frostFreezeBoss : TRAIT.frostFreeze;
      if (chance(p)) {
        applyToEnemy(world, attacker.enemy, { kind: 'frozen', turns: STATUS_TURNS });
        notes.push('¡Congelado!');
      }
    }
    if (has(victim, 'armor_leviathan')) {
      const party = world.players.filter((a) => a.hp > 0);
      const weakest = party.reduce<PlayerState | null>(
        (low, a) => (!low || a.hp / a.maxHp < low.hp / low.maxHp ? a : low),
        null
      );
      if (weakest) {
        const g = onHeal(world, weakest, Math.max(1, Math.round(dmg * TRAIT.leviathanHeal)));
        if (g > 0) notes.push(`Leviatán cura ${g} a ${weakest.name}`);
      }
    }
    // Silbato: an ally falling under 30% gets -50% on the next hit
    const after = victim.hp - dmg;
    if (after > 0 && after < victim.maxHp * TRAIT.whistleBelow) {
      const owner = world.players.find((a) => has(a, 'amulet_whistle') && !st(world, a.id).whistleUsed);
      if (owner) {
        st(world, owner.id).whistleUsed = 1;
        s.whistleGuard = 1;
        notes.push('Silbato');
      }
    }
  }
  return { damage: dmg, notes };
}

/** Phase 6: Caldero de la Bruja, each tick of your poison heals you 2% max HP. */
export function onPoisonTick(world: TraitWorld, sourceIds: string[]): void {
  for (const id of sourceIds) {
    const owner = world.players.find((p) => p.id === id);
    if (!owner || owner.hp <= 0 || !has(owner, 'amulet_witch_cauldron')) continue;
    const g = onHeal(world, owner, Math.max(1, Math.round(owner.maxHp * TRAIT.cauldronHeal)), false);
    if (g > 0) world.log(`Caldero de la Bruja: ${owner.name} recupera ${g} de vida.`);
  }
}

// ---------------------------------------------------------------------------
// onKill
// ---------------------------------------------------------------------------

/**
 * Sweep enemies that died: Corazón de Ceniza burns jump to another living enemy.
 * Clears statuses on the dead so this runs once per kill.
 */
export function onKill(world: TraitWorld): void {
  if (world.combat.mode !== 'pve') return;
  for (const dead of world.combat.enemies) {
    if (dead.hp > 0 || !dead.statuses || dead.statuses.length === 0) continue;
    const burn = dead.statuses.find((x) => x.kind === 'burn' && x.sourceId);
    dead.statuses = [];
    if (!burn) continue;
    const owner = world.players.find((p) => p.id === burn.sourceId);
    if (!owner || !has(owner, 'amulet_ash_heart')) continue;
    const living = world.combat.enemies.filter((e) => e.hp > 0);
    if (living.length === 0) continue;
    const next = living[Math.floor(Math.random() * living.length)];
    applyToEnemy(world, next, makeStatus(owner, 'burn'));
    world.log(`Corazón de Ceniza: la quemadura salta a ${next.name}.`);
  }
}
