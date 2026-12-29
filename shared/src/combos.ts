// Phase 49: status combos (two statuses that react on the same target) and skill chains (A, then B on the next turn).
import { STATUS_TUNING } from './constants.js';
import { isTreeAction, treeActionId } from './loadout.js';
import { TREE_SKILLS_BY_ID, type TreeRank } from './skills.js';
import type { CombatState, ComboId, PublicPlayerState, StatusKind } from './types.js';

type Owner = Pick<PublicPlayerState, 'playerClass'>;

export const COMBO_TUNING = {
  /** Vapor: of max HP. */
  vaporHp: { normal: 0.15, boss: 0.05 },
  vaporSlowTurns: 2,
  /** Toxina: of the damage both statuses still had left. */
  toxinMult: 1.5,
  exposedTurns: 2,
};

export interface ComboDef {
  id: ComboId;
  name: string;
  emoji: string;
  color: string;
  /** One status of each list makes it. */
  parts: [StatusKind[], StatusKind[]];
  /** One line. */
  text: string;
  /** What the Grimorio says before it is found. */
  hint: string;
}
const pct = (n: number): string => `${Math.round(n * 100)}%`;
export const COMBOS: Record<ComboId, ComboDef> = {
  vapor: {
    id: 'vapor', name: 'Vapor', emoji: '💨', color: '#bfeaff', parts: [['burn'], ['chilled', 'frozen']],
    text: `Quita los dos estados, hace un ${pct(COMBO_TUNING.vaporHp.normal)} de su vida (jefes ${pct(COMBO_TUNING.vaporHp.boss)}) y deja Lento ${COMBO_TUNING.vaporSlowTurns} turnos.`,
    hint: 'Junta fuego y hielo en el mismo enemigo.',
  },
  toxina: {
    id: 'toxina', name: 'Toxina', emoji: '☣️', color: '#a6f04a', parts: [['poison'], ['burn']],
    text: `Quita los dos estados y hace de golpe todo el daño que les quedaba, x${String(COMBO_TUNING.toxinMult).replace('.', ',')}.`,
    hint: 'Quema a un enemigo envenenado, o al revés.',
  },
  expuesto: {
    id: 'expuesto', name: 'Expuesto', emoji: '🎯', color: '#ff8fb3', parts: [['weak'], ['slow']],
    text: `Conserva los dos estados y recibe +${pct(STATUS_TUNING.exposedTaken)} de todo el daño ${COMBO_TUNING.exposedTurns} turnos.`,
    hint: 'Deja a un enemigo sin fuerza y sin velocidad.',
  },
};
export const COMBO_LIST = Object.values(COMBOS);

/** Statuses an action puts on enemies. */
export function foeStatuses(action: string, p: Owner): StatusKind[] {
  if (action === 'special') return [({ Fighter: 'slow', Wizard: 'burn', Rogue: 'weak' } as const)[p.playerClass]];
  const s = isTreeAction(action) ? TREE_SKILLS_BY_ID[treeActionId(action)] : undefined;
  return [...(s?.inflict ?? []), ...(s?.curse ?? [])];
}

export interface ComboHelp<T> {
  combo: ComboDef;
  /** The skill that puts the other status, or null when this one puts both. */
  partner: T | null;
}
/** The combos a skill helps to make, alone or with the first of `others` that puts the other status. */
export function combosWith<T extends { action: string; owner: Owner }>(action: string, p: Owner, others: T[]): Array<ComboHelp<T>> {
  const puts = (list: StatusKind[], part: StatusKind[]): boolean => list.some((k) => part.includes(k));
  const mine = foeStatuses(action, p);
  return COMBO_LIST.flatMap((combo): Array<ComboHelp<T>> => {
    const [a, b] = combo.parts;
    if (puts(mine, a) && puts(mine, b)) return [{ combo, partner: null }];
    const need = puts(mine, a) ? b : puts(mine, b) ? a : null;
    const partner = need && others.find((o) => puts(foeStatuses(o.action, o.owner), need));
    return partner ? [{ combo, partner }] : [];
  });
}

/** What B gets when it comes right after A. Fractions are percentages. */
export interface ChainBonus {
  /** Its damage. */
  dmg?: number;
  /** One turn more or two for the statuses it gives (Quemadura apart). */
  turns?: number;
  burnTurns?: number;
  /** Added to the chance to win a gamble, or to Aturdir. */
  win?: number;
  chance?: number;
  /** Aturdir / Congelar always works (bosses and rivals: as usual, 40% of it). */
  sure?: boolean;
  crit?: boolean;
  spirits?: number;
  /** Counts as a triple dodge with 3 perfects. */
  perfects?: boolean;
  /** Part of the damage given back, instead of its own. */
  reflect?: number;
  shield?: number;
  /** Times what it heals. */
  heal?: number;
}
export interface SkillChain {
  from: string;
  to: string;
  bonus: ChainBonus;
  /** The bonus in words. */
  text: string;
}

/** The owner edits this table: `from` and `to` are ids of TREE_SKILLS. */
export const SKILL_CHAINS: SkillChain[] = [
  { from: 'knight_guard', to: 'knight_punish', bonus: { dmg: 0.3 }, text: '+30% daño' },
  { from: 'knight_rally', to: 'knight_charge', bonus: { turns: 1 }, text: 'Furia 1 turno más' },
  { from: 'rogue_venom', to: 'rogue_backstab', bonus: { dmg: 0.4 }, text: '+40% daño' },
  { from: 'rogue_coin', to: 'rogue_double', bonus: { win: 0.1 }, text: '+10% de ganar' },
  { from: 'mage_spark', to: 'mage_detonate', bonus: { dmg: 0.4 }, text: '+40% daño' },
  { from: 'mage_shard', to: 'mage_prison', bonus: { sure: true }, text: 'Congelar 100% (jefes 40%)' },
  { from: 'explorer_snare', to: 'explorer_prey', bonus: { dmg: 0.3 }, text: '+30% daño' },
  { from: 'explorer_step', to: 'explorer_shot', bonus: { crit: true }, text: 'Crítico seguro' },
  { from: 'summoner_roots', to: 'summoner_call', bonus: { spirits: 1 }, text: 'El espíritu golpea 1 vez más' },
  { from: 'summoner_moon', to: 'summoner_fullmoon', bonus: { chance: 0.2 }, text: 'Aturdir +20%' },
  { from: 'dancer_beat', to: 'dancer_step', bonus: { perfects: true }, text: 'Cuenta como 3 perfectas' },
  { from: 'dancer_twirl', to: 'dancer_fan', bonus: { turns: 1 }, text: 'Débil 1 turno más' },
  { from: 'guardian_bash', to: 'guardian_ram', bonus: { dmg: 0.4 }, text: '+40% daño' },
  { from: 'guardian_dare', to: 'guardian_king', bonus: { reflect: 0.6 }, text: 'Devuelve 60%' },
  { from: 'forge_hammer', to: 'forge_hotiron', bonus: { burnTurns: 2 }, text: 'Quemadura 2 turnos más' },
  { from: 'forge_temper', to: 'forge_spikes', bonus: { shield: 0.1 }, text: 'Escudo +10%' },
  { from: 'berserker_chop', to: 'berserker_behead', bonus: { dmg: 0.3 }, text: '+30% daño' },
  { from: 'berserker_pact', to: 'berserker_feast', bonus: { heal: 2 }, text: 'Cura el doble' },
];

/** The chain between two actions, in this order. */
export function chainBetween(from: string | undefined, to: string): SkillChain | undefined {
  return SKILL_CHAINS.find((c) => from === `tree:${c.from}` && to === `tree:${c.to}`);
}
/** The chain a player would finish with this action now. */
export function chainReady(combat: Pick<CombatState, 'lastActions'>, playerId: string, action: string): SkillChain | undefined {
  return chainBetween(combat.lastActions?.[playerId], action);
}
/** Actions that chain with this one, before or after it. */
export function chainPartners(action: string): string[] {
  return SKILL_CHAINS.flatMap((c) => (action === `tree:${c.from}` ? [`tree:${c.to}`] : action === `tree:${c.to}` ? [`tree:${c.from}`] : []));
}

/** The numbers of B with the bonus of its chain. `crit`, `perfects` and `burnTurns` are not numbers of a rank. */
export function chainedRank(rank: TreeRank, chain: SkillChain | undefined): TreeRank {
  if (!chain) return rank;
  const b = chain.bonus;
  const r = { ...rank };
  if (b.dmg && r.dmg) r.dmg *= 1 + b.dmg;
  if (b.turns) r.turns = (r.turns ?? 1) + b.turns;
  if (b.win && r.win !== undefined) r.win = Math.min(1, r.win + b.win);
  if (b.sure) r.chance = 1;
  else if (b.chance) r.chance = Math.min(1, (r.chance ?? 0) + b.chance);
  if (b.spirits) r.spirits = (r.spirits ?? 0) + b.spirits;
  if (b.reflect) r.reflect = Math.max(r.reflect ?? 0, b.reflect);
  if (b.shield) r.shield = (r.shield ?? 0) + b.shield;
  if (b.heal) {
    if (r.steal) r.steal *= b.heal;
    if (r.heal) r.heal *= b.heal;
  }
  return r;
}
