/**
 * Item traits (phase 2). Every item effect lives here; roomManager only calls the hooks.
 * Per-fight state is kept in combat.traitState[playerId].
 */
import {
  CRAFT,
  ELEMENTS,
  ENCHANT,
  DEFEND_DAMAGE_MULT,
  DODGE_PERFECT_PCT,
  ELF_DODGE_PCT,
  RACE_TUNING,
  WEAKNESS_DMG_BONUS,
  craftedId,
  damageReduction,
  heatDefense,
  forgeBonusMult,
  ELITE_CURSE_HEAL_MULT,
  FORGE_WEAPON_DMG_PER_LEVEL,
  ITEMS_BY_ID,
  STATUS_TURNS,
  TALENT,
  STATUS_DEFS,
  STATUS_TUNING,
  TRAIT,
  armorElements,
  hasBossSet,
  modStats,
  rowIn,
  trophyDamage,
  weaponElements,
  wornIds,
  wornSlot,
  type CombatEnemy,
  type CombatState,
  type CombatStatus,
  type GearStat,
  type ItemSetId,
  type PlayerState,
  type StatusKind,
} from '@tbd/shared';
import * as statuses from './statuses.js';
import * as tells from './goblinTells.js';

export interface TraitWorld {
  combat: CombatState;
  players: PlayerState[];
  log: (msg: string) => void;
}

export type DamageAction = 'attack' | 'luck' | 'special' | 'skill_safe' | 'skill_pierce' | 'tree' | 'duo';

// ---------------------------------------------------------------------------
// Gear helpers
// ---------------------------------------------------------------------------

export function equippedIds(p: PlayerState): string[] {
  return wornIds(p);
}

function wears(p: PlayerState, itemId: string): boolean {
  return wornSlot(p, itemId) !== null;
}

/** How strong the trait of an item is on this player: 1, 0.85 for the crafted one (Phase 37), 0 without it. */
function power(p: PlayerState, itemId: string): number {
  return wears(p, itemId) ? 1 : wears(p, craftedId(itemId)) ? CRAFT.power : 0;
}

function has(p: PlayerState, itemId: string): boolean {
  return power(p, itemId) > 0;
}

/** Phase 38: one number of the traits (✦) and amulet gems of everything the player wears. */
export function gearStat(p: PlayerState, stat: GearStat): number {
  return equippedIds(p).reduce((sum, id) => sum + (modStats(ITEMS_BY_ID[id]?.kind ?? '', p.itemMods?.[id])[stat] ?? 0), 0);
}

function armorResists(p: PlayerState): ReturnType<typeof armorElements> {
  return p.equippedArmorId ? armorElements(p.itemMods?.[p.equippedArmorId]) : [];
}

/** Phase 38: statuses that last less on each player, for combat.resists. */
export function resistsOf(players: PlayerState[]): Record<string, StatusKind[]> {
  return Object.fromEntries(
    players.map((p) => [p.id, [...new Set([...armorResists(p).flatMap((e) => ELEMENTS[e].resists), ...(has(p, 'coraza_sapo') ? (['poison'] as const) : [])])]])
  );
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

/** Brasa Eterna and the 3 trophies of the Dragón: turns added to the Quemadura of this player. */
function extraBurnTurns(p: PlayerState | null): number {
  return p ? (has(p, 'brasa_eterna') ? TRAIT.eternalEmberTurns : 0) + (hasBossSet(p, 'dragon') ? TRAIT.dragonBurnTurns : 0) : 0;
}

/** Aguijón de Ceniza: how much more its owner's status combos hurt. */
export function comboMult(p: PlayerState | null | undefined): number {
  return p && has(p, 'weapon_ash_sting') ? 1 + TRAIT.ashStingCombo : 1;
}

/** Amuleto de Obsidiana: the burning ground does nothing. */
export function groundProof(p: PlayerState): boolean {
  return has(p, 'amuleto_obsidiana');
}

/** Capa Ignífuga: how fast the Calor goes up. */
export function heatRate(p: PlayerState): number {
  return (1 - (1 - TRAIT.fireproofHeat) * power(p, 'capa_ignifuga')) * (armorResists(p).includes('fuego') ? ENCHANT.fireHeat : 1);
}

/** A burn/poison applied by this player (Corazón de Ceniza doubles their burns). */
export function makeStatus(p: PlayerState | null, kind: StatusKind): CombatStatus {
  const turns = (p && kind === 'burn' && p.subclass === 'mage' ? RACE_TUNING.mageBurnTurns : STATUS_TURNS) + (kind === 'burn' ? extraBurnTurns(p) : 0);
  const status: CombatStatus = { kind, turns };
  if (p) status.sourceId = p.id;
  if (p && kind === 'burn' && has(p, 'amulet_ash_heart')) status.mult = TRAIT.ashBurnMult;
  return status;
}

/** Phase 38: a status put by a hit, with its usual turns. */
export function hitStatus(p: PlayerState, kind: StatusKind, turns?: number): CombatStatus {
  if (kind === 'burn' || kind === 'poison') return makeStatus(p, kind);
  return { kind, sourceId: p.id, turns: turns ?? (kind === 'slow' ? STATUS_TUNING.slowTurns : kind === 'weak' ? STATUS_TUNING.weakTurns : 1) };
}

function applyToEnemy(world: TraitWorld, enemy: CombatEnemy, status: CombatStatus): void {
  statuses.apply(world.combat, enemy.id, status);
}

function applyToPlayer(world: TraitWorld, target: PlayerState, status: CombatStatus): void {
  statuses.apply(world.combat, target.id, status);
}

// ---------------------------------------------------------------------------
// Passive numbers used outside combat hooks
// ---------------------------------------------------------------------------

/** Gold multiplier (Bolsa Rota, traits and gems). */
export function goldMult(p: PlayerState): number {
  return 1 + TRAIT.pursesGold * power(p, 'amulet_purse') + gearStat(p, 'gold');
}

/** Phase 38: every heal of this player (traits and gems). onHeal already counts it. */
export function healMult(p: PlayerState): number {
  return 1 + gearStat(p, 'heal');
}

/** Potion heal (Frasco Eterno). */
export function potionAmount(p: PlayerState, base: number): number {
  return Math.round(base * (1 + TRAIT.flaskPotion * power(p, 'amulet_flask')));
}

/** Skill cooldown (Ojo del Emperador). */
export function cooldownFor(p: PlayerState, base: number): number {
  if (!has(p, 'amulet_emperor_eye')) return base;
  const min = TRAIT.emperorCdMin + (power(p, 'amulet_emperor_eye') < 1 ? 1 : 0);
  return Math.min(base, Math.max(min, base - TRAIT.emperorCdCut));
}

/** Perfect dodge reduction in percent (Túnica Ligera). */
export function perfectDodgePct(p: PlayerState): number {
  return Math.round(DODGE_PERFECT_PCT + (TRAIT.lightPerfectDodgePct - DODGE_PERFECT_PCT) * power(p, 'armor_light'));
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
  p.hp = Math.min(p.maxHp, p.hp + Math.max(cursed ? 1 : 0, Math.round(amount * healMult(p) * (cursed ? ELITE_CURSE_HEAL_MULT : 1))));
  const gained = p.hp - before;
  if (share && has(p, 'amulet_bond') && gained > 0) {
    const part = Math.max(1, Math.round(gained * TRAIT.bondShare * power(p, 'amulet_bond')));
    for (const ally of world.players) {
      if (ally.id === p.id || ally.hp <= 0) continue;
      const g = onHeal(world, ally, part, false);
      if (g > 0) world.log(`Vínculo: ${ally.name} recupera ${g} de vida.`);
    }
  }
  return gained;
}

// ---------------------------------------------------------------------------
// onDefend
// ---------------------------------------------------------------------------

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
  /** Phase 38: elite, mini boss or captain. */
  elite?: boolean;
  burning: boolean;
  /** Phase 36: has an Escudo up (Guanteletes de Forja). */
  shielded?: boolean;
  /** Phase 9: the enemy's intent targets an ally of the attacker (Caballero). */
  intentAlly?: boolean;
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
  bonus += weaponLevel * FORGE_WEAPON_DMG_PER_LEVEL * forgeBonusMult(p.subclass) + trophyDamage(p);
  const rb = raceAttackBonus(world, p, target, true);
  bonus += rb.bonus;
  notes.push(...rb.notes);

  // Phase 38: traits of upgraded items
  if (target?.elite) bonus += gearStat(p, 'elite');
  if (target?.isBoss) bonus += gearStat(p, 'boss');
  if (target && target.hp < target.maxHp * ENCHANT.finishBelow) bonus += gearStat(p, 'finish');

  bonus += TRAIT.rustyDmg * power(p, 'weapon_rusty') + TRAIT.mudDmg * power(p, 'daga_lodo');
  if (has(p, 'weapon_club') && target && target.hp >= target.maxHp) {
    bonus += TRAIT.clubFullHpDmg * power(p, 'weapon_club');
    notes.push('Garrote');
  }
  bonus += TRAIT.crossbowDmg * power(p, 'weapon_crossbow');
  if (has(p, 'amulet_ember') && target?.burning) {
    bonus += TRAIT.emberBurningDmg * power(p, 'amulet_ember');
    notes.push('Ascua Viva');
  }
  if (has(p, 'guanteletes_de_forja') && target?.shielded) {
    bonus += TRAIT.gauntletShieldDmg * power(p, 'guanteletes_de_forja');
    notes.push('Guanteletes de Forja');
  }
  if (s.afterDefend) {
    s.afterDefend = 0;
    if (has(p, 'amulet_blackflake')) {
      bonus += TRAIT.blackflakeDmg * power(p, 'amulet_blackflake');
      notes.push('Copo Negro');
    }
  }
  if (has(p, 'weapon_astral') && target?.isBoss) {
    bonus += TRAIT.dragonBossDmg * power(p, 'weapon_astral');
    notes.push('Matadragones');
  }
  if (has(p, 'weapon_reaper')) {
    bonus += TRAIT.reaperDmg;
    const cost = Math.max(1, Math.round(p.maxHp * TRAIT.reaperCostPct));
    p.hp = Math.max(1, p.hp - cost);
    notes.push(`Segadora -${cost} PV`);
  }
  if (action === 'luck') bonus += TRAIT.diceLuckDmg * power(p, 'amulet_dice');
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
  // Phase 52
  if (has(p, 'amulet_sentinel_lens') && world.combat.mode === 'pve' && rowIn(world.combat, p) === 'back') bonus += TRAIT.lensBackDmg;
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
      bonus += TRAIT.sisterAllyDmg * as.sisterReady;
      as.sisterReady = 0;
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
  const living = pve ? tells.reachable(world.combat) : [];

  const inflict = (kind: StatusKind): void => {
    const status = makeStatus(p, kind);
    if (enemy && enemy.hp > 0) applyToEnemy(world, enemy, status);
    else if (rival && rival.hp > 0 && (kind === 'burn' || kind === 'poison')) applyToPlayer(world, rival, status);
  };

  /** Phase 38: any status, on enemies and rivals. */
  const inflictAny = (kind: StatusKind, note: string): void => {
    const target = enemy && enemy.hp > 0 ? enemy : !enemy && rival && rival.hp > 0 ? rival : null;
    if (target && statuses.apply(world.combat, target.id, hitStatus(p, kind))) notes.push(note);
  };

  if (chance(TRAIT.chippedPoison * power(p, 'weapon_chipped'))) {
    inflict('poison');
    notes.push('+Veneno');
  }
  if (chance(TRAIT.fieryBurn * power(p, 'weapon_fiery'))) {
    inflict('burn');
    notes.push('+Quemadura');
  }
  if (enemy && chance(TRAIT.iceChill * power(p, 'weapon_ice'))) {
    inflict('chilled');
    notes.push('+Helado');
  }
  if (has(p, 'weapon_bloody') && damage > 0) {
    const g = onHeal(world, p, Math.max(1, Math.round(damage * TRAIT.bloodySteal * power(p, 'weapon_bloody'))));
    if (g > 0) notes.push(`Robo de vida +${g}`);
  }
  if (chance(TRAIT.mudWeak * power(p, 'daga_lodo'))) inflictAny('weak', '+Débil');
  // Phase 38: element and gems of the weapon, and life steal of a trait
  const steal = gearStat(p, 'steal');
  if (steal > 0 && damage > 0) {
    const g = onHeal(world, p, Math.max(1, Math.round(damage * steal)));
    if (g > 0) notes.push(`✦ Robo de vida +${g}`);
  }
  for (const el of p.equippedWeaponId && damage > 0 ? weaponElements(p.itemMods?.[p.equippedWeaponId]) : []) {
    for (const proc of el.procs) {
      const control = enemy?.isBoss && (proc.kind === 'stun' || proc.kind === 'frozen') ? ENCHANT.bossControl : 1;
      if (chance(proc.chance * control)) inflictAny(proc.kind, `${ELEMENTS[el.element].emoji} ${STATUS_DEFS[proc.kind].name}`);
    }
    if (el.heal > 0) {
      const g = onHeal(world, p, Math.max(1, Math.round(damage * el.heal)));
      if (g > 0) notes.push(`${ELEMENTS[el.element].emoji} Luz +${g}`);
    }
  }
  if (has(p, 'weapon_sister')) s.sisterReady = power(p, 'weapon_sister');
  // Phase 9: Berserker heals 10% of the damage dealt while under 30% HP
  if (p.subclass === 'berserker' && damage > 0 && p.hp > 0 && p.hp < p.maxHp * RACE_TUNING.berserkHealBelow) {
    const g = onHeal(world, p, Math.max(1, Math.round(damage * RACE_TUNING.berserkHeal)), false);
    if (g > 0) {
      notes.push(`Berserker +${g}`);
      feed(world, `Berserker: ${p.name} se cura ${g}`);
    }
  }

  // Phase 6: remember who hit what this round (Colmillo de Huargo)
  const hitId = enemy?.id ?? rival?.id;
  if (hitId) st(world, `hits:${hitId}`)[p.id] = world.combat.round ?? 0;
  // Aguijón de Ceniza: hits on burning enemies lower their damage for 1 turn
  if (has(p, 'weapon_ash_sting') && enemy && enemy.hp > 0 && (enemy.statuses ?? []).some((x) => x.kind === 'burn')) {
    st(world, `enemy:${enemy.id}`).ashSting = 1;
    notes.push(`Aguijón: -${Math.round(TRAIT.ashStingCut * 100)}% daño`);
  }
  // Phase 52: the 3 trophies of Gruk
  if (action === 'attack' && pve && damage > 0 && hasBossSet(p, 'gruk')) {
    p.gold = (p.gold ?? 0) + TRAIT.grukGold;
    notes.push(`👑 Robas ${TRAIT.grukGold} de oro`);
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
      const splash = Math.round(damage * power(p, 'weapon_titan_hammer'));
      for (const e of others) e.hp = Math.max(0, e.hp - splash);
      if (others.length > 0) notes.push(`Martillo del Titán: ${splash} a todos`);
    }
  }
  if (action === 'special' && pve && setComplete(p, 'igneo')) {
    for (const e of tells.reachable(world.combat)) applyToEnemy(world, e, makeStatus(p, 'burn'));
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
      notes.push(`Aguijón -${Math.round(TRAIT.ashStingCut * 100)}%`);
    }
  }
  // Phase 6: Alas de Gárgola, the hit after a perfect dodge
  if (has(victim, 'armor_gargoyle_wings')) {
    if (s.gargoyleReady) {
      s.gargoyleReady = 0;
      dmg *= 1 - TRAIT.gargoyleCut;
      notes.push(`Alas de Gárgola -${Math.round(TRAIT.gargoyleCut * 100)}%`);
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
  // Phase 9: Provocar (-30% for the dwarf) and Guardián (-15% for allies while Provocar is on)
  const taunter = tauntOf(world);
  if (taunter && taunter.id === victim.id) {
    dmg *= 1 - RACE_TUNING.tauntCut;
    notes.push('Provocar -30%');
  } else if (taunter && taunter.subclass === 'guardian' && world.combat.mode === 'pve') {
    dmg *= 1 - RACE_TUNING.guardianAllyCut;
    notes.push('Guardián -15%');
  }
  const firstHit = !s.hitsTaken;
  s.hitsTaken = (s.hitsTaken ?? 0) + 1;
  if (firstHit && has(victim, 'armor_glacial')) {
    const cut = TRAIT.glacialFirstHit * power(victim, 'armor_glacial');
    dmg *= 1 - cut;
    notes.push(`Coraza Glacial -${Math.round(cut * 100)}%`);
  } else if (firstHit && has(victim, 'armor_woodshield')) {
    const cut = TRAIT.woodShieldFirstHit * power(victim, 'armor_woodshield');
    dmg *= 1 - cut;
    notes.push(`Escudo de Madera -${Math.round(cut * 100)}%`);
  }
  if (firstHit) dmg *= 1 - gearStat(victim, 'first');
  dmg *= 1 - gearStat(victim, 'cut');
  if (has(victim, 'armor_damned')) dmg *= 1 - TRAIT.damnedCut;
  if (s.whistleGuard) {
    const cut = TRAIT.whistleCut * s.whistleGuard;
    s.whistleGuard = 0;
    dmg *= 1 - cut;
    notes.push(`Silbato -${Math.round(cut * 100)}%`);
  }
  dmg = Math.max(dmg > 0 ? 1 : 0, Math.round(dmg));

  // Phase 9: Muralla, a living dwarf ally takes 25% of a hit aimed at an ally under 50% HP
  if (dmg > 0 && world.combat.mode === 'pve' && victim.hp < victim.maxHp * RACE_TUNING.dwarfCoverBelow) {
    const wall = world.players.find((a) => a.id !== victim.id && a.hp > 1 && (a.race ?? 'Human') === 'Dwarf');
    if (wall) {
      const part = Math.round(dmg * RACE_TUNING.dwarfCoverShare);
      if (part > 0) {
        const taken = Math.min(wall.hp - 1, Math.max(1, Math.round(part * (1 - damageReduction(heatDefense(wall.ac, wall.heat))))));
        wall.hp = Math.max(1, wall.hp - taken);
        dmg -= part;
        notes.push(`Muralla: ${wall.name} cubre ${part}`);
        feed(world, `Muralla: ${wall.name} recibe ${taken} por ${victim.name}`);
      }
    }
  }

  // Escudo Gemelo: an ally takes 20% of this hit
  if (dmg > 0) {
    const twin = world.players.find((a) => a.id !== victim.id && a.hp > 1 && has(a, 'armor_twin'));
    if (twin) {
      const part = Math.round(dmg * TRAIT.twinShare * power(twin, 'armor_twin'));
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
    // Phase 6: Núcleo de Cuarzo stores part of the damage taken
    if (has(victim, 'amulet_quartz_core')) s.quartz = (s.quartz ?? 0) + dmg * TRAIT.quartzStore;
    // Phase 6: Piel de Yeti, the first time you fall under 50% you heal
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
      const back = Math.max(1, Math.round(dmg * TRAIT.thornsReflect * power(victim, 'armor_thorns')));
      if (attacker.enemy) attacker.enemy.hp = Math.max(0, attacker.enemy.hp - back);
      else if (attacker.player) attacker.player.hp = Math.max(1, attacker.player.hp - back);
      notes.push(`Espinas ${back}`);
    }
    const spikes = gearStat(victim, 'thorns');
    if (spikes > 0) {
      const back = Math.max(1, Math.round(dmg * spikes));
      if (attacker.enemy) attacker.enemy.hp = Math.max(0, attacker.enemy.hp - back);
      else if (attacker.player) attacker.player.hp = Math.max(1, attacker.player.hp - back);
      notes.push(`✦ Espinas ${back}`);
    }
    // Phase 9: Provocar solo, return 30% of the damage taken. Phase 24: talents that give damage back (the best one counts)
    const soloTaunt = Boolean(taunter && taunter.id === victim.id && world.players.length === 1 && attacker.enemy);
    const reflect = Math.max(soloTaunt ? RACE_TUNING.tauntSoloReflect : 0, s.reflect ?? 0);
    if (reflect > 0) {
      const back = Math.max(1, Math.round(dmg * reflect));
      if (attacker.enemy) attacker.enemy.hp = Math.max(0, attacker.enemy.hp - back);
      else if (attacker.player) attacker.player.hp = Math.max(1, attacker.player.hp - back);
      const source = (s.reflect ?? 0) >= reflect ? 'Púas' : 'Provocar';
      notes.push(`${source} devuelve ${back}`);
      feed(world, `${source}: ${victim.name} devuelve ${back}`);
    }
    if (chance(TRAIT.embersBurn * power(victim, 'armor_embers'))) {
      if (attacker.enemy) applyToEnemy(world, attacker.enemy, makeStatus(victim, 'burn'));
      else if (attacker.player) applyToPlayer(world, attacker.player, makeStatus(victim, 'burn'));
      notes.push('Brasas');
    }
    if (has(victim, 'armor_frost_mantle') && attacker.enemy) {
      const p = attacker.enemy.isBoss ? TRAIT.frostFreezeBoss : TRAIT.frostFreeze;
      if (chance(p)) {
        if (statuses.apply(world.combat, attacker.enemy.id, { kind: 'frozen', turns: 1 })) notes.push('¡Congelado!');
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
        s.whistleGuard = power(owner, 'amulet_whistle');
        notes.push('Silbato');
      }
    }
  }
  return { damage: dmg, notes };
}

/** Phase 6: Caldero de la Bruja, each tick of your poison heals you a bit. */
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

// ---------------------------------------------------------------------------
// Phase 9: races and subclasses
// ---------------------------------------------------------------------------

function raceOf(p: PlayerState): string {
  return p.race ?? 'Human';
}

/** A short line for the plain feedback ("Muralla: Bruno recibe 6 por Ana"). */
export function feed(world: TraitWorld, msg: string): void {
  world.combat.raceFeed = [...(world.combat.raceFeed ?? []), msg].slice(-4);
}

/** Takes the feedback lines of the current action. */
export function takeFeed(combat: CombatState): string[] {
  const out = combat.raceFeed ?? [];
  combat.raceFeed = [];
  return out;
}

/** Race skills and passives that involve allies only work in PvE. */
function coop(world: TraitWorld): boolean {
  return world.combat.mode === 'pve';
}

/** Inspiración: the Duo bar fills 25% faster while a living Human is in the fight (does not stack). */
export function inspirationRate(world: TraitWorld): number {
  if (!coop(world) || world.players.length < 2) return 1;
  return world.players.some((p) => p.hp > 0 && raceOf(p) === 'Human') ? RACE_TUNING.humanDuoRate : 1;
}

/** Rescate HP: a Human rescuer brings allies back at 50%. */
export function rescueHpPct(world: TraitWorld, rescuer: PlayerState, base: number): number {
  return coop(world) && raceOf(rescuer) === 'Human' ? RACE_TUNING.humanRescueHpPct : base;
}

/** Ojo Certero: extra crit chance in percent (separate roll). */
export function raceCritPct(p: PlayerState): number {
  return raceOf(p) === 'Elf' ? RACE_TUNING.elfCritPct : 0;
}

/** Ojo Certero: hitting a weakness gives +35% instead of +25%. */
export function weaknessBonus(p: PlayerState): number {
  return raceOf(p) === 'Elf' ? RACE_TUNING.elfWeaknessBonus : WEAKNESS_DMG_BONUS;
}

/** Muralla: a Dwarf's Defender cuts 35% instead of 20%. */
export function defendMultFor(p: PlayerState): number {
  return raceOf(p) === 'Dwarf' ? RACE_TUNING.dwarfDefendMult : DEFEND_DAMAGE_MULT;
}

/** The living player whose Provocar is active, if any. */
export function tauntOf(world: Pick<TraitWorld, 'combat' | 'players'>): PlayerState | null {
  const ts = world.combat.traitState ?? {};
  return world.players.find((p) => p.hp > 0 && ts[p.id]?.taunt) ?? null;
}

/** Grito de Guerra is active this round. */
export function shoutActive(world: TraitWorld): boolean {
  const until = world.combat.traitState?._race?.shoutUntil ?? 0;
  return until > 0 && (world.combat.round ?? 0) <= until;
}

/** Start of the player's own turn: Provocar ends, the Invocador counts turns. */
export function onOwnTurnStart(world: TraitWorld, p: PlayerState): void {
  const s = st(world, p.id);
  if (s.taunt) s.taunt = 0;
  if (s.reflect) s.reflect = 0;
  s.ownTurns = (s.ownTurns ?? 0) + 1;
}

/** Invocador: the spirit hits on every 3rd own turn. */
export function spiritReady(world: TraitWorld, p: PlayerState): boolean {
  if (p.subclass !== 'summoner') return false;
  const n = st(world, p.id).ownTurns ?? 0;
  return n > 0 && n % RACE_TUNING.summonerEvery === 0;
}

/** True the first time in this fight (Phase 40: a Legendario that is ready again at once). */
export function useOnce(world: TraitWorld, p: PlayerState, key: string): boolean {
  const s = st(world, p.id);
  if (s[key]) return false;
  s[key] = 1;
  return true;
}

/** Has `useOnce` already been spent? (reads only) */
export function wasUsed(combat: CombatState, playerId: string, key: string): boolean {
  return Boolean(combat.traitState?.[playerId]?.[key]);
}

/** Explorador: the first Atacar of each fight is a guaranteed crit. */
export function explorerCrit(world: TraitWorld, p: PlayerState): boolean {
  if (p.subclass !== 'explorer') return false;
  const s = st(world, p.id);
  if (s.explorerUsed) return false;
  s.explorerUsed = 1;
  return true;
}

/** Bailarín: a perfect dodge readies +40% on the next hit. Returns the Duo bar gain. */
export function onPerfectDodge(world: TraitWorld, p: PlayerState): number {
  if (p.subclass !== 'dancer') return 0;
  st(world, p.id).danceReady = 1;
  feed(world, `Bailarín: ${p.name} prepara +40%`);
  return coop(world) ? RACE_TUNING.dancerDuo : 0;
}

// Phase 23: triple dodge talents (Elfo)

/** The next triple dodge counts `perfects` more, and a perfect one hits back for `riposte`. Does not stack. */
export function readyDodge(world: TraitWorld, p: PlayerState, perfects: number, riposte: number): void {
  const s = st(world, p.id);
  s.dodgePlus = Math.max(s.dodgePlus ?? 0, perfects);
  s.riposte = Math.max(s.riposte ?? 0, riposte);
}

/** Perfects the talents add to this player's next triple dodge. */
export function dodgePlus(combat: CombatState | null | undefined, id: string): number {
  return combat?.traitState?.[id]?.dodgePlus ?? 0;
}

/** Uses the added perfects and remembers the best dodge since the player's last turn. Returns the final perfects. */
export function countTripleDodge(world: TraitWorld, p: PlayerState, made: number): number {
  const s = st(world, p.id);
  const total = Math.min(ELF_DODGE_PCT.length - 1, made + (s.dodgePlus ?? 0));
  s.dodgePlus = 0;
  s.lastPerfects = Math.max(s.lastPerfects ?? 0, total);
  return total;
}

/** For `dodged` skills. */
export function dodgedWell(combat: CombatState, id: string): boolean {
  return (combat.traitState?.[id]?.lastPerfects ?? 0) >= TALENT.dodgedMin;
}

/** End of the player's own action: the last dodge no longer counts. */
export function forgetDodge(world: TraitWorld, p: PlayerState): void {
  st(world, p.id).lastPerfects = 0;
}

/** Takes the counter readied by Contragolpe and Danza Perfecta (0 = none). */
export function takeRiposte(world: TraitWorld, p: PlayerState): number {
  const s = st(world, p.id);
  const mult = s.riposte ?? 0;
  s.riposte = 0;
  return mult;
}

/** Phase 24: this player gives back a part of the damage taken until their next turn. Does not stack. */
export function readyReflect(world: TraitWorld, p: PlayerState, part: number): void {
  const s = st(world, p.id);
  s.reflect = Math.max(s.reflect ?? 0, part);
}

/**
 * Race and subclass damage bonuses (additive, like the other traits).
 * `consume` = false only reads (previews).
 */
export function raceAttackBonus(
  world: TraitWorld,
  p: PlayerState,
  target: AttackTarget | null,
  consume: boolean
): { bonus: number; notes: string[] } {
  let bonus = 0;
  const notes: string[] = [];
  const s = world.combat.traitState?.[p.id] ?? {};
  if (shoutActive(world) && p.hp > 0) {
    bonus += RACE_TUNING.shoutDmg;
    notes.push('Grito de Guerra');
  }
  if (p.subclass === 'knight' && target?.intentAlly && coop(world)) {
    bonus += RACE_TUNING.knightDmg;
    notes.push('Caballero');
  }
  if (p.subclass === 'dancer' && s.danceReady) {
    if (consume) st(world, p.id).danceReady = 0;
    bonus += RACE_TUNING.dancerDmg;
    notes.push('Bailarín +40%');
  }
  if (p.subclass === 'berserker' && p.maxHp > 0) {
    const missing = Math.max(0, 1 - p.hp / p.maxHp);
    const b = Math.min(RACE_TUNING.berserkMax, missing * RACE_TUNING.berserkPerMissing);
    if (b >= 0.01) {
      bonus += b;
      notes.push(`Berserker +${Math.round(b * 100)}%`);
    }
  }
  return { bonus, notes };
}

/** Grito de Guerra. Returns the Duo bar gain and the HP healed (solo). */
export function useShout(world: TraitWorld, p: PlayerState): { duo: number; healed: number } {
  const r = st(world, '_race');
  r.shoutUntil = (world.combat.round ?? 0) + 1;
  if (world.players.length <= 1) {
    const healed = onHeal(world, p, Math.max(1, Math.round(p.maxHp * RACE_TUNING.shoutSoloHeal)), false);
    return { duo: 0, healed };
  }
  return { duo: RACE_TUNING.shoutDuo, healed: 0 };
}

/** Provocar: every enemy targets this player until their next turn. */
export function useTaunt(world: TraitWorld, p: PlayerState): void {
  for (const other of world.players) {
    const os = world.combat.traitState?.[other.id];
    if (os?.taunt) os.taunt = 0;
  }
  st(world, p.id).taunt = 1;
  if (!coop(world)) return;
  for (const e of world.combat.enemies) {
    if (e.hp > 0) e.intentTargetId = p.id;
  }
}
