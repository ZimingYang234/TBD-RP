// Phase 7: clear combat. Enemy intent, weaknesses, action previews, Consejo and plain feedback lines.
// Everything here is read-only (no rolls, no state changes) except the intent/weakness helpers,
// which only touch the Phase 7 fields of the enemies.
import {
  ADVICE_LOW_HP_PCT,
  BOSS_ARMOR_CUT,
  BOSS_AREA_MULT,
  CRIT_MULTIPLIER,
  chainReady,
  chainedRank,
  BOMB_POWER,
  DEFEND_DAMAGE_MULT,
  DUO_BAR_MAX,
  DUO_MULT,
  TRIO_MIN_PLAYERS,
  TRIO_MULT,
  ELITE_PROTECT_PCT,
  ENEMY_SPECIAL_LABELS,
  HEAVY_EVERY,
  HEAVY_MULT,
  ITEMS_BY_ID,
  attackOdds,
  hitBase,
  weaponUpgradeBonus,
  LUCK_FAIL_HP_PCT,
  LUCK_PER_POINT,
  MYTHICS,
  MYTHICS_ENABLED,
  BATTLE_ITEMS,
  BOMB_MAXHP_PCT,
  isItemAction,
  PLAYER_CLASSES,
  RACE_SKILL,
  RACE_TUNING,
  SMASH_MULT,
  rowIn,
  RELAY_DMG_BONUS,
  RESCUE_HP_PCT,
  SKILL_PIERCE_MULT,
  SKILL_SAFE_MULT,
  SKILL_TREE,
  SPECIAL_MULT,
  WEAKNESS_DMG_BONUS,
  WEAKNESS_KINDS,
  WEAKNESS_LABELS,
  STATUS_DEFS,
  STATUS_TUNING,
  combatGroupUnlocked,
  damageReduction,
  heatDefense,
  losesTurn,
  luckStreakMultiplier,
  potionHeal,
  weaknessOfAction,
  type ActionPreview,
  type CombatAdvice,
  type CombatEnemy,
  type CombatGroup,
  type CombatGuide,
  type CombatState,
  type DiceRollBreakdown,
  type EnemyIntent,
  type MythicId,
  type PlayerState,
  bossRage,
  type WeaknessKind,
  type CombatStatus,
  TREE_SKILLS_BY_ID,
  STATUS_TURNS,
  isRangedAction,
  guardOf,
  isTreeAction,
  onceKey,
  attackMana,
  trophyDamage,
  missingMana,
  skillActionInfo,
  skillReady,
  rechargeText,
  skillRank,
  skillText,
  treeActionId,
} from '@tbd/shared';
import * as traits from './traits.js';
import * as regionTraits from './regionTraits.js';
import * as party from './party.js';
import * as roles from './roles.js';
import * as tells from './goblinTells.js';
import * as statuses from './statuses.js';
import * as treeSkills from './treeSkills.js';

// ---------------------------------------------------------------------------
// Weakness
// ---------------------------------------------------------------------------

/** Weakness kinds the group can use (buttons appear by level). */
export function weaknessKindsFor(players: PlayerState[]): WeaknessKind[] {
  const lvl = groupMaxLevel(players);
  return WEAKNESS_KINDS.filter((k) => combatGroupUnlocked(k === 'skill' ? 'skills' : k, lvl, lvl));
}

/** A new weakness, never the same as the current one (unless the group only has one option). */
export function rollWeakness(players: PlayerState[], current?: WeaknessKind): WeaknessKind {
  const usable = weaknessKindsFor(players);
  const options = usable.filter((k) => k !== current);
  const pool = options.length > 0 ? options : usable.length > 0 ? usable : WEAKNESS_KINDS;
  return pool[Math.floor(Math.random() * pool.length)];
}

/** The action hits this enemy's weakness (a Duo attack always counts). */
export function hitsWeakness(enemy: CombatEnemy, action: string): boolean {
  if (!enemy.weakness) return false;
  return action === 'duo' || weaknessOfAction(action) === enemy.weakness;
}

// ---------------------------------------------------------------------------
// Enemy intent
// ---------------------------------------------------------------------------

function living(players: PlayerState[]): PlayerState[] {
  return players.filter((p) => p.hp > 0);
}

export function pickIntentTarget(players: PlayerState[], combat?: CombatState, enemy?: CombatEnemy): string | null {
  const alive = living(players);
  if (alive.length === 0) return null;
  // Phase 9: Provocar, every enemy targets the dwarf
  if (combat && combat.mode === 'pve') {
    const taunter = traits.tauntOf({ combat, players });
    if (taunter) return taunter.id;
  }
  return roles.aim(alive, combat, enemy).id;
}

/** Estimated damage of an enemy hit on a player, after Defense / Defender / map rule / statuses (Escudo not taken off). */
function estimateIncoming(combat: CombatState, target: PlayerState, raw: number, defending?: boolean, players: PlayerState[] = [], enemy?: CombatEnemy): number {
  const dr = damageReduction(heatDefense(target.ac, target.heat));
  const def = defending ?? combat.defendingIds.includes(target.id);
  let mult =
    regionTraits.globalDamageMult(combat) *
    party.incomingMult(combat, players, target).mult *
    roles.incomingMult(combat, target, enemy) *
    statuses.takenMult(combat.playerStatuses?.[target.id]);
  // Phase 9: Provocar -30% for the dwarf, Guardián -15% for allies
  const taunter = combat.mode === 'pve' ? traits.tauntOf({ combat, players }) : null;
  if (taunter && taunter.id === target.id) mult *= 1 - RACE_TUNING.tauntCut;
  else if (taunter && taunter.subclass === 'guardian') mult *= 1 - RACE_TUNING.guardianAllyCut;
  return Math.max(1, Math.round(raw * (1 - dr) * (def ? traits.defendMultFor(target) : 1) * mult));
}

/** Next heavy attack and its effect, without changing the enemy. */
function nextHeavy(enemy: CombatEnemy): { heavy: boolean; effect?: string; shield: boolean } {
  const every = enemy.heavyEvery ?? HEAVY_EVERY;
  const heavy = ((enemy.attacksMade ?? 0) + 1) % every === 0;
  if (!heavy) return { heavy: false, shield: false };
  let special = enemy.special;
  if (enemy.specials && enemy.specials.length > 1) {
    const idx = Math.floor(((enemy.attacksMade ?? 0) + 1) / every) - 1;
    special = enemy.specials[idx % enemy.specials.length];
  }
  if (special === 'shield') return { heavy: false, effect: 'Se escuda', shield: true };
  const effect =
    special === 'poison' ? 'Veneno' : special === 'burn' ? 'Quemadura' : special === 'weaken' ? 'Débil' : special === 'slow' ? 'Lento' : undefined;
  return { heavy: true, effect, shield: false };
}

/**
 * Keeps each enemy's planned target valid (plans again if the target fell) and fills `intent`.
 * Bosses in the middle of their turn show the next player of their queue.
 */
export function refreshIntents(combat: CombatState, players: PlayerState[], activeEnemyId: string | null): void {
  if (combat.mode !== 'pve') return;
  const alive = living(players);
  const taunter = traits.tauntOf({ combat, players });
  for (const e of combat.enemies) {
    // Phase 21: whoever is Aturdido or Congelado will not attack (a boss in the middle of its turn still does)
    const midTurn = e.id === activeEnemyId;
    if (e.hp <= 0 || alive.length === 0 || (losesTurn(e.statuses) && !midTurn) || tells.digging(combat, e) || (!midTurn && roles.healsNow(combat, e))) {
      e.intent = null;
      continue;
    }
    // Phase 48: a Tirador follows whoever has the least life, unless it already announced its target
    if (!e.intentTargetId || !alive.some((p) => p.id === e.intentTargetId) || (e.act === 'archer' && !e.tell?.targetId && !midTurn)) {
      e.intentTargetId = pickIntentTarget(players, combat, e);
    }
    // Phase 9: Provocar shows "→ {name}" at once
    if (taunter) e.intentTargetId = taunter.id;
    let targetId = e.intentTargetId ?? null;
    let area = false;
    if (e.isBoss && e.id === activeEnemyId && (combat.bossQueue ?? []).length > 0) {
      const next = (combat.bossQueue ?? []).find((id) => id === '__area__' || alive.some((p) => p.id === id));
      if (next === '__area__') area = true;
      else if (next) targetId = taunter ? taunter.id : next;
    }
    // Phase 33: after the villager (a move that is due now still goes to the players)
    const villager = !taunter && e.onVillager && !tells.dueTell(combat, e) && combat.goal?.kind === 'protect' && combat.goal.hp > 0 ? combat.goal : null;
    const target = villager ? null : alive.find((p) => p.id === targetId) ?? null;
    const h = nextHeavy(e);
    // Phase 13: a howl means the next hit is heavy
    if (tells.forcesHeavy(e) && !h.heavy) {
      h.heavy = true;
      h.shield = false;
    }
    const phaseMult = bossRage(e);
    const raw = e.dmg * (h.heavy ? HEAVY_MULT : 1) * phaseMult * (area ? BOSS_AREA_MULT : 1) * statuses.dealtMult(e.statuses);
    const intent: EnemyIntent = {
      targetId: area ? null : target?.id ?? null,
      targetName: area ? 'todos' : villager?.name ?? target?.name ?? '?',
      heavy: h.heavy,
      area,
      dmg: target
        ? Math.max(0, estimateIncoming(combat, target, raw, undefined, players, e) - statuses.shieldLeft(combat.playerStatuses?.[target.id]))
        : Math.round(raw),
      ...(h.effect ? { effect: h.effect } : {}),
      ...(e.alert ? { mechanic: e.alert } : {}),
    };
    // Phase 50: its next turn is the big move
    if (e.bigTell && !midTurn && tells.bigComes(combat, e)) {
      const smash = e.bigTell.kind === 'smash';
      const front = smash ? alive.filter((p) => rowIn(combat, p) === 'front') : [];
      Object.assign(intent, {
        targetId: null,
        targetName: smash ? 'la primera fila' : 'todos',
        heavy: true,
        area: true,
        dmg: front.length > 0 ? estimateIncoming(combat, front[0], e.dmg * SMASH_MULT * phaseMult * statuses.dealtMult(e.statuses), undefined, players, e) : 0,
        big: e.bigMove,
      });
      delete intent.effect;
    }
    e.intent = intent;
  }
}

// ---------------------------------------------------------------------------
// Action previews
// ---------------------------------------------------------------------------

/** Average hit of a player: Poder, level, class, max HP and ATK (hitBase), then the bonuses and the upgrades of the weapon. */
export function avgPlayerDamage(player: PlayerState, bonuses: number): number {
  return Math.max(1, hitBase(player) * Math.max(0, 1 + bonuses + weaponUpgradeBonus(player) + trophyDamage(player)));
}

interface HitTarget {
  id: string;
  name: string;
  hp: number;
  def: number;
  defending: boolean;
  enemy?: CombatEnemy;
}

interface PreviewCtx {
  combat: CombatState;
  players: PlayerState[];
  player: PlayerState;
  bonus: number;
}

/** Same steps as hitFor + damageEnemy, without rolling or changing anything. */
function estimateHit(ctx: PreviewCtx, raw: number, t: HitTarget, action: string, ignoreDef = false, forceWeak = false, breakShield = false): { dmg: number; weak: boolean } {
  const { combat, player } = ctx;
  const dr = ignoreDef ? 0 : damageReduction(t.def);
  const rival = t.enemy ? null : ctx.players.find((p) => p.id === t.id);
  let d = raw * (1 - dr) * (t.defending ? (rival ? traits.defendMultFor(rival) : DEFEND_DAMAGE_MULT) : 1);
  d *= regionTraits.globalDamageMult(combat) * (1 - regionTraits.repeatPenalty(combat, player.id, action));
  const victim: CombatStatus[] | undefined = t.enemy ? t.enemy.statuses : combat.playerStatuses?.[t.id];
  d *= statuses.dealtMult(combat.playerStatuses?.[player.id]) * statuses.takenMult(victim);
  let weak = false;
  const e = t.enemy;
  if (e) {
    // Phase 8: Aprendiz, Animar, Guardián
    d *= party.outgoingMult(combat, ctx.players, player, e).mult;
    // Phase 48: rows, and the Guardia that takes half
    const row = roles.outgoing(combat, player, e, action);
    d *= row.mult * (row.guard ? 1 - roles.GUARD_SHARE : 1);
    // Phase 9: Caballero +25% on an enemy aiming at an ally
    if (player.subclass === 'knight' && e.intent && ((e.intent.targetId && e.intent.targetId !== player.id) || (e.intent.area && ctx.players.length > 1))) {
      d *= 1 + RACE_TUNING.knightDmg;
    }
    if (forceWeak || hitsWeakness(e, action)) {
      d *= 1 + traits.weaknessBonus(player);
      weak = true;
    }
    if (combat.enemies.some((o) => o.id !== e.id && o.hp > 0 && o.elite && (o.elite === 'protector' || o.elite2 === 'protector'))) {
      d *= 1 - ELITE_PROTECT_PCT;
    }
    const mech = e.mechanic === 'shifting' ? e.mech?.active ?? null : e.mechanic ?? null;
    if (mech === 'armor' && e.mech && e.mech.brokenRound !== combat.round) {
      const breaks = e.mech.lastHitType && e.mech.lastHitType !== action && e.mech.lastHitRound === combat.round;
      if (!breaks) d *= 1 - BOSS_ARMOR_CUT;
    }
  }
  return { dmg: Math.max(0, Math.max(1, Math.round(d)) - (breakShield ? 0 : statuses.shieldLeft(victim))), weak };
}

/** Phase 9: weakness bonus of the acting player (Elfo +35%), set by buildGuide. */
let previewWeakPct = 25;

function dmgPreview(dmg: number, t: HitTarget, weak: boolean, detail: string, prefix = '', weakPct = previewWeakPct): ActionPreview {
  const kills = dmg >= t.hp;
  const short = kills ? '¡Lo mata!' : `${prefix}~${dmg} daño`;
  const weakNote = weak ? ` ¡Punto débil! (+${weakPct}%)` : '';
  return { short, detail: `${detail}${weakNote}`, kills, weak };
}

function targetsFor(combat: CombatState, players: PlayerState[], me: PlayerState): HitTarget[] {
  if (combat.mode === 'pvp') {
    return players
      .filter((p) => p.id !== me.id && p.hp > 0)
      .map((p) => ({ id: p.id, name: p.name, hp: p.hp, def: p.ac, defending: combat.defendingIds.includes(p.id) }));
  }
  return tells
    .reachable(combat)
    .map((e) => ({ id: e.id, name: e.name, hp: e.hp, def: e.ac, defending: false, enemy: e }));
}

/** The player who may act now (Relevo receiver included). */
export function actingPlayer(combat: CombatState, players: PlayerState[]): PlayerState | null {
  const turn = combat.turnOrder[combat.turnIndex];
  if (!turn || turn.kind !== 'player') return null;
  const id = combat.relay && combat.relay.giverId === turn.id ? combat.relay.receiverId : turn.id;
  return players.find((p) => p.id === id) ?? null;
}

export function groupMaxLevel(players: PlayerState[]): number {
  return players.reduce((m, p) => Math.max(m, p.level ?? 1), 1);
}

/** Server check: buttons appear by level; actions of a hidden button are refused. */
export function groupOfAction(action: string): CombatGroup | null {
  if (action === 'attack') return 'attack';
  if (action === 'luck') return 'luck';
  if (action === 'defend') return 'defend';
  if (action === 'potion' || action === 'bomb' || isItemAction(action)) return 'items';
  if (action === 'relay' || action === 'rescue' || action === 'duo') return 'team';
  if (action === 'special' || isTreeAction(action) || action.startsWith('skill_') || action.startsWith('mythic_')) return 'skills';
  return null;
}

export function actionAllowed(action: string, player: PlayerState, players: PlayerState[]): boolean {
  const g = groupOfAction(action);
  if (!g) return true;
  return combatGroupUnlocked(g, player.level ?? 1, groupMaxLevel(players));
}

export function buildGuide(combat: CombatState, players: PlayerState[]): CombatGuide | null {
  const me = actingPlayer(combat, players);
  if (!me || me.hp <= 0) return null;
  const coop = combat.mode === 'pve';
  const inRelay = Boolean(combat.relay && combat.relay.receiverId === me.id);
  // Phase 9: race/subclass bonuses (Grito de Guerra, Bailarín, Berserker), read only
  const raceBonus = traits.raceAttackBonus({ combat, players, log: () => undefined }, me, null, false).bonus;
  const ctx: PreviewCtx = {
    combat,
    players,
    player: me,
    bonus: (inRelay ? RELAY_DMG_BONUS : 0) + raceBonus,
  };
  const targets = targetsFor(combat, players, me);
  previewWeakPct = Math.round(traits.weaknessBonus(me) * 100);
  const previews: Record<string, Record<string, ActionPreview>> = {};
  const put = (action: string, key: string, p: ActionPreview): void => {
    previews[action] = previews[action] ?? {};
    previews[action][key] = p;
  };
  const ready = (act: string): boolean => skillReady(combat, me, act);
  /** "Cuesta 45 de Maná.", or its cooldown below level 5. */
  const useText = (act: string): string => {
    const info = skillActionInfo(act, me);
    return info.mana ? `Cuesta ${info.mana} de Maná${info.once ? ', 1 vez por combate' : ''}.` : info.once ? `${rechargeText(info)}.` : `${rechargeText(info)} turnos.`;
  };
  const base = avgPlayerDamage(me, ctx.bonus);
  const relayNote = inRelay ? ' Incluye +30% del Relevo.' : '';

  // Atacar
  for (const t of targets) {
    const h = estimateHit(ctx, base, t, 'attack');
    const scout = me.subclass === 'explorer' && !(combat.traitState?.[me.id]?.explorerUsed);
    const p = scout
      ? dmgPreview(estimateHit(ctx, base * CRIT_MULTIPLIER, t, 'attack').dmg, t, h.weak, `Explorador: tu primer Atacar del combate es un crítico seguro (x${CRIT_MULTIPLIER}).${relayNote}`)
      : dmgPreview(h.dmg, t, h.weak, `${attackOdds(me)} (x${CRIT_MULTIPLIER}). Daño medio contra ${t.name}: ~${h.dmg}.${relayNote}`);
    put('attack', t.id, p);
  }

  // Suerte
  const streak = combat.luckStreakByPlayer?.[me.id] ?? 0;
  const streakMult = luckStreakMultiplier(streak);
  const luckMult = streakMult * (1 + LUCK_PER_POINT * Math.max(0, me.luckBonus ?? 0));
  const rogue = me.subclass === 'rogue';
  const selfDmg = rogue ? 0 : Math.max(1, Math.round(me.maxHp * LUCK_FAIL_HP_PCT));
  const loseText = rogue ? 'Pierde (Pícaro): sin daño y la racha baja 1.' : `Pierde: -${selfDmg} PV y la racha vuelve a x2.`;
  for (const t of targets) {
    const h = estimateHit(ctx, base * luckMult, t, 'luck');
    put('luck', t.id, {
      short: rogue
        ? h.dmg >= t.hp ? '50%: ¡lo mata! o nada' : `50%: ~${h.dmg} o nada`
        : h.dmg >= t.hp ? `50%: ¡lo mata! o -${selfDmg}` : `50%: ~${h.dmg} o -${selfDmg} vida`,
      detail: `Moneda al aire. Gana: x${streakMult} de daño (~${h.dmg}) y la racha sube. ${loseText}${h.weak ? ` ¡Punto débil! (+${previewWeakPct}%)` : ''}`,
      kills: h.dmg >= t.hp,
      weak: h.weak,
    });
  }

  // Defender
  const defPct = Math.round((1 - traits.defendMultFor(me)) * 100);
  const muralla = (me.race ?? 'Human') === 'Dwarf' ? ' (Muralla)' : '';
  const aimed = coop ? combat.enemies.filter((e) => e.hp > 0 && e.intent && (e.intent.area || e.intent.targetId === me.id)) : [];
  if (aimed.length > 0) {
    let without = 0;
    let withDef = 0;
    for (const e of aimed) {
      const phaseMult = bossRage(e);
      const raw =
        e.dmg * (e.intent?.heavy ? HEAVY_MULT : 1) * phaseMult * (e.intent?.area ? BOSS_AREA_MULT : 1) * statuses.dealtMult(e.statuses);
      without += estimateIncoming(combat, me, raw, false, players, e);
      withDef += estimateIncoming(combat, me, raw, true, players, e);
    }
    const myShield = statuses.shieldLeft(combat.playerStatuses?.[me.id]);
    without = Math.max(0, without - myShield);
    withDef = Math.max(0, withDef - myShield);
    put('defend', '_', {
      short: withDef < without ? `Recibes ~${withDef} en vez de ~${without}` : `Recibes ~${withDef} (-${defPct}%)`,
      detail: `Hasta tu próximo turno recibes un ${defPct}% menos de daño${muralla}. Te van a atacar: ~${without} sin defender, ~${withDef} defendiendo.`,
    });
  } else {
    put('defend', '_', { short: `-${defPct}% daño recibido`, detail: `Hasta tu próximo turno recibes un ${defPct}% menos de daño${muralla}.` });
  }

  // Objetos
  const potionsLeft = (combat.potionsLeftByPlayer[me.id] ?? 0) + (me.inventory?.potion ?? 0);
  if (potionsLeft > 0) {
    const heal = Math.min(me.maxHp - me.hp, Math.round(traits.potionAmount(me, potionHeal(me.maxHp)) * traits.healMult(me)));
    put('potion', '_', { short: `Cura ~${Math.max(0, heal)}`, detail: `Bebes una poción: recuperas el 30% de tu vida. Te quedan ${potionsLeft}.` });
  }
  if ((me.inventory?.bomb ?? 0) > 0) {
    const raw = BOMB_POWER + Math.max(1, Math.round(me.maxHp * BOMB_MAXHP_PCT));
    for (const t of targets) {
      const h = estimateHit(ctx, raw, t, 'bomb');
      put('bomb', t.id, dmgPreview(h.dmg, t, false, `Bomba arcana: Poder ${BOMB_POWER} + 10% de tu vida, nunca falla. ~${h.dmg} a ${t.name}.`));
    }
  }

  // Phase 37: items of the workshop
  for (const [id, item] of Object.entries(BATTLE_ITEMS)) {
    const have = me.inventory?.[id] ?? 0;
    if (have <= 0) continue;
    const act = `item:${id}`;
    const text = `${ITEMS_BY_ID[id].name}: ${ITEMS_BY_ID[id].description} Te quedan ${have}.`;
    if (item.power) {
      const raw = item.power + Math.max(1, Math.round(me.maxHp * BOMB_MAXHP_PCT));
      if (item.target === 'all') {
        const total = targets.reduce((sum, t) => sum + estimateHit(ctx, raw, t, act).dmg, 0);
        put(act, '_', { short: `~${total} entre todos`, detail: text });
      } else for (const t of targets) put(act, t.id, dmgPreview(estimateHit(ctx, raw, t, act).dmg, t, false, text));
    } else if (item.heal) {
      put(act, '_', { short: `Cura ~${Math.max(0, Math.min(me.maxHp - me.hp, Math.round(traits.potionAmount(me, Math.round(me.maxHp * item.heal)) * traits.healMult(me))))}`, detail: text });
    } else {
      const cures = item.cures?.map((k) => STATUS_DEFS[k].name).join(' y ');
      put(act, '_', { short: cures ? `Quita ${cures}` : `${STATUS_DEFS[item.status!].name} a todos`, detail: text });
    }
  }

  // Habilidades. Phase 22: only the ones chosen for this fight
  const slots = combat.loadouts?.[me.id];
  const inSlots = (a: string): boolean => !slots || slots.includes(a);
  if (inSlots('special') && ready('special')) {
    const cls = PLAYER_CLASSES[me.playerClass];
    if (me.playerClass === 'Fighter' && coop && targets.length > 1) {
      let sum = 0;
      for (const t of targets) sum += estimateHit(ctx, base * SPECIAL_MULT.fighterAll, t, 'special').dmg;
      put('special', '_', { short: `~${sum} a todos`, detail: `${cls.specialName}: golpea a todos los enemigos (~${sum} en total) y los deja Lentos. Más daño con el minijuego 1-2-3.` });
    } else {
      const mult = me.playerClass === 'Fighter' ? SPECIAL_MULT.fighterSingle : me.playerClass === 'Wizard' ? SPECIAL_MULT.wizard : SPECIAL_MULT.rogue;
      for (const t of targets) {
        const h = estimateHit(ctx, base * mult, t, 'special');
        put('special', t.id, dmgPreview(h.dmg, t, h.weak, `${cls.specialName}: x${mult} de daño, nunca falla y ${me.playerClass === 'Wizard' ? 'quema' : me.playerClass === 'Rogue' ? 'deja Débil' : 'deja Lento'}. Más daño con el minijuego 1-2-3.`));
      }
    }
  }
  const unlocked = me.unlockedSkills ?? [];
  for (const node of SKILL_TREE) {
    const act = node.combatAction;
    if (!act || !inSlots(act) || !unlocked.includes(node.id) || !ready(act)) continue;
    if (act === 'skill_shield') {
      const heal = 8 + Math.round(me.maxHp * 0.2);
      put(act, '_', { short: `Cura ~${heal} al grupo`, detail: `${node.name}: cura ~${heal} a cada aliado vivo y todos reciben -20% de daño hasta su turno, con un Escudo del ${Math.round(STATUS_TUNING.groupShieldHp * 100)}% de su vida.` });
    } else {
      const pierce = act === 'skill_pierce';
      const mult = pierce ? SKILL_PIERCE_MULT : SKILL_SAFE_MULT;
      for (const t of targets) {
        const h = estimateHit(ctx, base * mult, t, act, pierce);
        put(act, t.id, dmgPreview(h.dmg, t, h.weak, `${node.name}: x${mult} de daño, nunca falla${pierce ? `, ignora la Defensa y aturde el ${Math.round((t.enemy?.isBoss ? STATUS_TUNING.pierceStunChanceBoss : STATUS_TUNING.pierceStunChance) * 100)}% de las veces` : ''}.`));
      }
    }
  }
  // Phase 22: talents and scrolls
  for (const act of (slots ?? []).filter(isTreeAction)) {
    const skill = TREE_SKILLS_BY_ID[treeActionId(act)];
    const lvl = skill ? skillRank(me, skill.id) : 0;
    if (!skill || lvl <= 0 || !ready(act)) continue;
    if (skill.once && traits.wasUsed(combat, me.id, onceKey(skill.id))) continue;
    const chain = chainReady(combat, me.id, act);
    const r = chainedRank(skill.ranks[lvl - 1], chain);
    const detail = `${skill.name}: ${skillText(skill, lvl)}${skill.extra ? ` ${skill.extra}` : ''} ${useText(act)}${chain ? ` 🔗 En cadena: ${chain.text}.` : ''}`;
    if (skill.target === 'enemy' || skill.target === 'enemies') {
      const hitOn = (t: HitTarget): { dmg: number; weak: boolean } => {
        const intent = t.enemy?.intent;
        const mult = treeSkills.damageMult(skill, r, {
          hp: t.hp,
          maxHp: t.enemy?.maxHp ?? players.find((p) => p.id === t.id)?.maxHp ?? t.hp,
          statuses: statuses.listOf(combat, t.id),
          aimsAlly: Boolean(intent && ((intent.targetId && intent.targetId !== me.id) || (intent.area && players.length > 1))),
          ...treeSkills.userState(combat, me, chain),
        });
        return estimateHit(ctx, base * mult * (chain?.bonus.crit ? CRIT_MULTIPLIER : 1), t, act, skill.pierce, coop && skill.sureWeak, skill.breakShield);
      };
      if (skill.target === 'enemies' && targets.length > 1) {
        const sum = targets.reduce((a, t) => a + hitOn(t).dmg, 0);
        put(act, '_', { short: `~${sum} a todos`, detail });
      } else {
        for (const t of targets) {
          const h = hitOn(t);
          const p = dmgPreview(h.dmg, t, h.weak, detail);
          if (skill.inflict?.includes('sentenced') && !p.kills) p.short += ' + 💀 Sentencia';
          if (r.spirits && !p.kills) p.short += ` + 👻 x${r.spirits}`;
          put(act, t.id, r.win === undefined ? p : { ...p, kills: false, short: `${Math.round(r.win * 100)}%: ${h.dmg >= t.hp ? '¡lo mata!' : `~${h.dmg}`}` });
        }
      }
      continue;
    }
    const pctOf = (n: number): string => `${Math.round(n * 100)}%`;
    const who = !coop || players.length <= 1 || skill.target === 'self' ? '' : skill.target === 'party' ? ' al grupo' : ' al más herido';
    const short = r.shield ? `Escudo ${pctOf(r.shield)}${who}` : r.heal ? `Cura ${pctOf(r.heal)}${who}` : r.dodge ? `Triple esquiva +${r.dodge}` : `Furia${who}${r.cost ? ` y -${pctOf(r.cost)} vida` : ''}`;
    put(act, '_', { short, detail });
  }
  const usedMythics = combat.mythicsUsedByPlayer?.[me.id] ?? [];
  for (const id of MYTHICS_ENABLED ? (me.unlockedMythics ?? []) : []) {
    if (usedMythics.includes(id)) continue;
    const info = MYTHICS[id as MythicId];
    put(`mythic_${id}`, '_', {
      short: id === 'uriel' ? 'Bloquea golpes 3 rondas' : 'Te protege y cura',
      detail: `${info.name}: ${info.blurb}`,
    });
  }

  // Phase 9: race skill (PvE only)
  if (coop && inSlots('skill_race') && ready('skill_race')) {
    const race = me.race ?? 'Human';
    const name = RACE_SKILL[race].name;
    const cd = useText('skill_race');
    const solo = players.length <= 1;
    if (race === 'Elf') {
      for (const t of targets) {
        const h = estimateHit(ctx, base * RACE_TUNING.elfShotMult, t, 'skill_race', false, true);
        put('skill_race', t.id, dmgPreview(h.dmg, t, true, `${name}: x${RACE_TUNING.elfShotMult} de daño que siempre da en el punto débil. Nunca falla. ${cd}`));
      }
    } else if (race === 'Human') {
      const heal = Math.min(me.maxHp - me.hp, Math.round(me.maxHp * RACE_TUNING.shoutSoloHeal));
      put('skill_race', '_', solo
        ? { short: `+20% daño y cura ~${Math.max(0, heal)}`, detail: `${name}: haces +20% de daño hasta el final de la ronda siguiente y te curas el 10% de tu vida. ${cd}` }
        : { short: '+20% daño al grupo', detail: `${name}: todos los aliados vivos hacen +20% de daño hasta el final de la ronda siguiente y la barra Dúo sube +${RACE_TUNING.shoutDuo}. ${cd}` });
    } else {
      put('skill_race', '_', solo
        ? { short: '-30% daño y devuelves 30%', detail: `${name}: hasta tu próximo turno recibes -30% de daño y devuelves el 30% del daño que recibes. ${cd}` }
        : { short: `Te atacan a ti, -30%`, detail: `${name}: todos los enemigos te atacan solo a ti hasta tu próximo turno y recibes -30% de daño${me.subclass === 'guardian' ? ' (tus aliados -15%)' : ''}. Los ataques en área del jefe siguen golpeando a todos. ${cd}` });
    }
  }

  // Equipo
  if (coop && players.length > 1) {
    const allies = players.filter((p) => p.id !== me.id);
    if ((combat.duoBar ?? 0) >= DUO_BAR_MAX) {
      for (const t of targets) {
        const e = t.enemy;
        const h = estimateHit(ctx, base * DUO_MULT, t, 'duo');
        put('duo', t.id, dmgPreview(h.dmg, t, Boolean(e?.weakness), `Ataque Dúo: tu aliado se une, x${DUO_MULT} o más según las clases. Siempre cuenta como punto débil.`));
      }
      // Phase 8: Ataque Trío with 3+ players and 2 allies ready
      const ready = allies.filter((x) => x.hp > 0 && x.connected);
      if (players.length >= TRIO_MIN_PLAYERS && ready.length >= 2) {
        for (const t of targets) {
          const h = estimateHit(ctx, base * TRIO_MULT, t, 'trio');
          put('trio', t.id, dmgPreview(h.dmg, t, h.weak, `Ataque Trío: dos aliados se unen (6 s para aceptar). x${TRIO_MULT} al objetivo y x1 a los demás enemigos. Si solo acepta uno, se convierte en Dúo.`));
        }
      }
    }
    const relayCd = combat.cooldownsByPlayer?.[me.id]?.relay ?? 0;
    if (!inRelay && relayCd <= 0) {
      for (const a of allies.filter((x) => x.hp > 0 && x.connected)) {
        put('relay', a.id, { short: `${a.name} actúa +30%`, detail: `Relevo: cedes tu turno a ${a.name}, que actúa ahora con +30% de daño y conserva su turno.` });
      }
    }
    const rescued = combat.rescuedIds ?? [];
    for (const a of allies.filter((x) => x.hp <= 0 && !rescued.includes(x.id))) {
      const pct = (me.race ?? 'Human') === 'Human' ? RACE_TUNING.humanRescueHpPct : RESCUE_HP_PCT;
      const back = Math.max(1, Math.round(a.maxHp * pct));
      put('rescue', a.id, { short: `Vuelve con ~${back} vida`, detail: `Rescate: usas tu turno para levantar a ${a.name} con el ${Math.round(pct * 100)}% de su vida y Regeneración (una vez por combate).` });
    }
  }

  // Phase 35 Suelo Ardiente: hitting the enemy in the fire from close range burns
  const burning = combat.enemies.filter((e) => e.hp > 0 && regionTraits.inFire(combat, e));
  for (const [action, byTarget] of Object.entries(previews)) {
    if (!burning.length || isRangedAction(action, me)) continue;
    for (const e of burning) {
      const p = byTarget[e.id];
      if (p) byTarget[e.id] = { ...p, short: `${p.short} 🔥`, detail: `${p.detail} 🔥 ${e.name} está en el fuego: atacarlo de cerca te da Quemadura (${STATUS_TURNS}).` };
    }
  }

  // Phase 48: half of the hit goes to its Guardia
  for (const e of coop ? combat.enemies.filter((x) => x.hp > 0) : []) {
    const guard = guardOf(combat.enemies, e);
    if (!guard) continue;
    for (const byTarget of Object.values(previews)) {
      const p = byTarget[e.id];
      if (p) byTarget[e.id] = { ...p, detail: `${p.detail} 🛡️ ${guard.name} recibe la otra mitad.` };
    }
  }

  return { playerId: me.id, previews, advice: buildAdvice(combat, players, me, previews) };
}

/** Consejo: first match wins. */
function buildAdvice(
  combat: CombatState,
  players: PlayerState[],
  me: PlayerState,
  previews: Record<string, Record<string, ActionPreview>>
): CombatAdvice | null {
  const lvl = me.level ?? 1;
  const maxLvl = groupMaxLevel(players);
  const open = (g: CombatGroup): boolean => combatGroupUnlocked(g, lvl, maxLvl);
  const has = (a: string): boolean => Boolean(previews[a] && Object.keys(previews[a]).length > 0);

  if (open('team') && has('rescue')) {
    const id = Object.keys(previews.rescue)[0];
    const name = players.find((p) => p.id === id)?.name ?? 'tu aliado';
    return { group: 'team', action: 'rescue', targetId: id, reason: `¡Levanta a ${name}!` };
  }
  if (open('items') && has('potion') && me.hp < me.maxHp * ADVICE_LOW_HP_PCT) {
    return { group: 'items', action: 'potion', reason: 'Tienes poca vida: cúrate' };
  }
  // Phase 9: Provocar when a heavy hit targets an ally under 50% HP
  const race = me.race ?? 'Human';
  if (open('skills') && has('skill_race') && race === 'Dwarf') {
    const danger = combat.enemies.find((e) => {
      if (e.hp <= 0 || !e.intent?.heavy || e.intent.area || !e.intent.targetId || e.intent.targetId === me.id) return false;
      const ally = players.find((p) => p.id === e.intent?.targetId);
      return Boolean(ally && ally.hp > 0 && ally.hp < ally.maxHp * 0.5);
    });
    if (danger) {
      return { group: 'skills', action: 'skill_race', reason: `Provocar: protege a ${danger.intent?.targetName ?? 'tu aliado'} del golpe pesado` };
    }
  }
  const heavyAtMe = combat.mode === 'pve' && combat.enemies.some((e) => e.hp > 0 && (e.intent?.big !== 'smash' || rowIn(combat, me) === 'front') && ((e.intent?.heavy && (e.intent.area || e.intent.targetId === me.id)) || tells.wantsDefence(e, me.id)));
  if (open('defend') && heavyAtMe) {
    const doom = combat.enemies.some((e) => e.hp > 0 && e.intent?.big === 'doom');
    return { group: 'defend', action: 'defend', reason: doom ? '¡Viene el Aliento del Fin!' : 'Viene un golpe pesado' };
  }
  if (open('team') && has('duo')) return { group: 'team', action: 'duo', reason: '¡La barra Dúo está llena!' };
  // Phase 9: Disparo Certero when a target has under 25% HP left
  if (open('skills') && has('skill_race') && race === 'Elf') {
    const low = combat.enemies.find((e) => e.hp > 0 && e.hp < e.maxHp * 0.25 && previews.skill_race?.[e.id]);
    if (low) return { group: 'skills', action: 'skill_race', targetId: low.id, reason: `Disparo Certero: remata a ${low.name}` };
  }
  // Phase 9: Grito de Guerra when 2+ allies can still act this round
  if (open('skills') && has('skill_race') && race === 'Human') {
    const later = combat.turnOrder.filter(
      (t, i) => i > combat.turnIndex && t.kind === 'player' && t.id !== me.id && players.some((p) => p.id === t.id && p.hp > 0)
    );
    if (later.length >= 2) return { group: 'skills', action: 'skill_race', reason: 'Grito de Guerra: aún actúan 2 aliados' };
  }
  if (combat.mode === 'pve') {
    const enemies = tells.reachable(combat).filter((e) => e.weakness);
    for (const e of enemies) {
      const w = e.weakness as WeaknessKind;
      if (w === 'attack' && open('attack')) return { group: 'attack', action: 'attack', targetId: e.id, reason: `Punto débil de ${e.name}` };
      if (w === 'luck' && open('luck')) return { group: 'luck', action: 'luck', targetId: e.id, reason: `Punto débil de ${e.name}` };
      if (w === 'skill' && open('skills')) {
        const attacks = Object.keys(previews).filter((a) => {
          const skill = isTreeAction(a) ? TREE_SKILLS_BY_ID[treeActionId(a)] : undefined;
          return skill?.target === 'enemy' || skill?.target === 'enemies';
        });
        const act = ['special', 'skill_safe', 'skill_pierce', ...attacks].find((a) => previews[a]?.[e.id] || previews[a]?._);
        if (act) return { group: 'skills', action: act, targetId: e.id, reason: `Punto débil de ${e.name}` };
      }
    }
  }
  const readySkill = ['special', 'skill_safe', 'skill_pierce', 'skill_shield', 'skill_race', ...Object.keys(previews).filter(isTreeAction)].find(has);
  if (open('skills') && readySkill) {
    return { group: 'skills', action: readySkill, reason: 'Tienes una habilidad lista' };
  }
  // Phase 47: nothing can be paid
  const dry = open('skills') && (combat.loadouts?.[me.id] ?? []).some((a) => missingMana(combat, me, a) > 0);
  return { group: 'attack', action: 'attack', reason: dry ? `Ataca: +${attackMana(me)} de Maná` : 'Ataca al enemigo' };
}

// ---------------------------------------------------------------------------
// Plain feedback line
// ---------------------------------------------------------------------------

export function weaknessLabel(w: WeaknessKind | undefined): string {
  return w ? WEAKNESS_LABELS[w] : '';
}

/** One big line in plain words after each action. */
export function plainLine(roll: DiceRollBreakdown, viewerBlocked = 0): string {
  const weak = roll.weakBonus && roll.weakBonus > 0 ? `¡Punto débil! +${roll.weakBonus} · ` : '';
  const dmg = roll.damageTotal ?? 0;
  const who = roll.actorName;
  const tgt = roll.targetName ?? '';
  if (roll.actorKind === 'enemy') {
    if (roll.actionType === 'skip') return roll.headline ? `${who}: ${roll.headline}` : roll.summary;
    if (!roll.hit) return `${who} falló contra ${tgt}`;
    const base = `${who} golpea a ${tgt}: ${dmg} daño`;
    return viewerBlocked > 0 ? `Defender paró ${viewerBlocked} de daño · ${base}` : base;
  }
  switch (roll.actionType) {
    case 'attack':
      if (!roll.hit) return `Fallo contra ${tgt}`;
      return `${weak}${roll.critical ? '¡Crítico!' : 'Golpe:'} ${dmg} daño a ${tgt}`;
    case 'luck':
      return roll.luckOutcome === 'jackpot'
        ? `${weak}¡Suerte! ${dmg} daño a ${tgt}`
        : dmg > 0 ? `Mala suerte: pierdes ${dmg} de vida` : 'Mala suerte: sin daño';
    case 'defend':
      return `${who} se defiende: ${(roll.headline?.match(/-\d+%/) ?? ['-20%'])[0]} daño`;
    case 'potion':
      return `${who} se cura ${roll.healAmount ?? 0}`;
    case 'rescue':
      return `${tgt} vuelve con ${roll.healAmount ?? 0} de vida`;
    case 'relay':
      return `${tgt} actúa ahora con +30%`;
    case 'skill_shield':
      return `Grupo curado +${roll.healAmount ?? 0} y protegido`;
    case 'skill_race':
      return roll.damageTotal !== undefined ? `${weak}${dmg} daño a ${tgt}` : roll.headline ?? roll.summary;
    case 'skip':
      return roll.summary;
    case 'duo':
      return `${weak}¡Dúo! ${dmg} daño${tgt ? ` a ${tgt}` : ''}`;
    case 'trio':
      return `${weak}¡Trío! ${dmg} daño en total`;
    case 'bomb':
      return `¡Bomba! ${dmg} daño${tgt ? ` a ${tgt}` : ''}`;
    default:
      if (roll.damageTotal === undefined) return roll.headline ?? roll.summary;
      return `${weak}${dmg} daño${tgt ? ` a ${tgt}` : ''}`;
  }
}
