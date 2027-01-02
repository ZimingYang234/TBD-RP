// Phase 22: every skill a player can take into a fight (class special, race skill, old tree, talents, scrolls).
import { COMBAT_GROUP_UNLOCK, PLAYER_CLASSES, RACES, RACE_SKILL, SKILL_COOLDOWNS, SKILL_TREE } from './constants.js';
import { manaCost, usesMana } from './mana.js';
import { LOADOUT_MAX, SCROLL_SKILLS, TREE_SKILLS_BY_ID, skillRank, skillText, treeOf } from './skills.js';
import type { BuildIndex, CombatBuild, ItemRarity, PlayerClass, PlayerState, PublicPlayerState, Race, SkillFacts, SkillKind, TreeAction, ItemAction } from './types.js';

type Owner = Omit<PublicPlayerState, 'catchupMult' | 'aprendiz'>;

export interface SkillActionInfo {
  name: string;
  icon: string;
  /** null = not from a tree or scroll. */
  rarity: ItemRarity | null;
  text: string;
  /** The extra of a Legendario. */
  extra?: string;
  cooldown: number;
  /** Phase 47: its cost, for who pays with Maná (level 5+). */
  mana?: number;
  /** One use in each fight. */
  once?: boolean;
  rank?: number;
}

export function isTreeAction(action: string): action is TreeAction {
  return action.startsWith('tree:');
}
export function treeActionId(action: TreeAction): string {
  return action.slice('tree:'.length);
}

/** Phase 37: a fighting item of BATTLE_ITEMS. */
export function isItemAction(action: string): action is ItemAction {
  return action.startsWith('item:');
}
export function itemActionId(action: ItemAction): string {
  return action.slice('item:'.length);
}

/** Actions that need a loadout slot. Míticas do not. */
export function needsSlot(action: string): boolean {
  return action === 'special' || action.startsWith('skill_') || isTreeAction(action);
}

/** Every learned skill, as combat actions. */
export function learnedActions(p: Owner): string[] {
  if ((p.level ?? 1) < COMBAT_GROUP_UNLOCK.skills) return [];
  const old = SKILL_TREE.filter((n) => n.combatAction && (p.unlockedSkills ?? []).includes(n.id)).map((n) => n.combatAction as string);
  const learned = [...treeOf(p.subclass), ...SCROLL_SKILLS].filter((s) => skillRank(p, s.id) > 0).map((s) => `tree:${s.id}`);
  return ['special', 'skill_race', ...old, ...learned];
}

/**
 * The skills equipped in the Combate menu, without what is no longer learned. A free slot takes what was learned after
 * choosing them. The race skill is not allowed in duels: its slot stays empty there.
 */
export function defaultLoadout(p: Owner, pvp = false): string[] {
  if (pvp) return defaultLoadout(p).filter((a) => a !== 'skill_race');
  const all = learnedActions(p);
  const last = (p.loadout ?? []).filter((a) => all.includes(a));
  const leftOut = last.length > 0 ? (p.loadoutKnown ?? []) : [];
  return [...last, ...all.filter((a) => !last.includes(a) && !leftOut.includes(a))].slice(0, LOADOUT_MAX);
}

/** Phase 48B: learned, not equipped, and never seen in the Combate menu. */
export function newActions(p: Owner): string[] {
  const seen = p.skillsSeen ?? p.loadoutKnown ?? [];
  const on = defaultLoadout(p);
  return learnedActions(p).filter((a) => !seen.includes(a) && !on.includes(a));
}

/** Phase 48B: both builds. The second is a copy of the first until it is used. */
export function buildsOf(p: Pick<PlayerState, 'loadout' | 'loadoutKnown' | 'row' | 'build' | 'otherBuild'>): [CombatBuild, CombatBuild] {
  const now: CombatBuild = { loadout: [...(p.loadout ?? [])], loadoutKnown: p.loadoutKnown, row: p.row };
  const other = p.otherBuild ?? { ...now, loadout: [...now.loadout] };
  return (p.build ?? 0) === 0 ? [now, other] : [other, now];
}
export function buildName(p: Pick<PlayerState, 'buildNames'>, i: BuildIndex): string {
  return p.buildNames?.[i] || String(i + 1);
}

/** Phase 48B: who a skill is for and what it does, from its data. */
export function skillFacts(action: string, p: Owner): SkillFacts {
  if (action === 'special') return PLAYER_CLASSES[p.playerClass].special;
  if (action === 'skill_race') return RACE_SKILL[p.race ?? 'Human'].facts;
  const s = isTreeAction(action) ? TREE_SKILLS_BY_ID[treeActionId(action)] : undefined;
  if (!s) return SKILL_TREE.find((n) => n.combatAction === action)?.facts ?? { target: 'self', kinds: [] };
  const r = s.ranks[Math.max(0, Math.min(s.ranks.length, skillRank(p, s.id)) - 1)];
  const given = s.grant ?? [];
  const does: Record<SkillKind, boolean> = {
    damage: Boolean(r.dmg || r.riposte || r.reflect),
    heal: Boolean(r.heal || r.steal || given.includes('regen')),
    shield: given.includes('shield') || Boolean(s.guard),
    status: Boolean(s.inflict?.length || s.curse?.length || s.cleanse || given.some((k) => k !== 'shield')),
  };
  return { target: s.target, kinds: (Object.keys(does) as SkillKind[]).filter((k) => does[k]) };
}

export function skillActionInfo(action: string, p: Owner): SkillActionInfo {
  const info = actionInfo(action, p);
  return usesMana(p) ? { ...info, mana: manaCost(p, action) } : info;
}

function actionInfo(action: string, p: Owner): SkillActionInfo {
  if (isTreeAction(action)) {
    const skill = TREE_SKILLS_BY_ID[treeActionId(action)];
    if (!skill) return { name: action, icon: '✦', rarity: null, text: '', cooldown: 0 };
    const rank = Math.max(1, skillRank(p, skill.id));
    return { name: skill.name, icon: skill.emoji, rarity: skill.rarity, text: skillText(skill, rank), ...(skill.extra ? { extra: skill.extra } : {}), cooldown: skill.cooldown, ...(skill.once ? { once: true } : {}), rank };
  }
  if (action === 'special') {
    const c = PLAYER_CLASSES[p.playerClass];
    return { name: c.specialName, icon: '✦', rarity: null, text: c.specialDesc, cooldown: SKILL_COOLDOWNS.special };
  }
  if (action === 'skill_race') {
    const race = p.race ?? 'Human';
    return { name: RACE_SKILL[race].name, icon: '★', rarity: null, text: RACES[race].skill.replace(/^[^:]+: /, ''), cooldown: RACE_SKILL[race].cooldown };
  }
  const node = SKILL_TREE.find((n) => n.combatAction === action);
  return {
    name: node?.name ?? action,
    icon: action === 'skill_shield' ? '🛡️' : '✦',
    rarity: null,
    text: node?.description.replace(/^Activa \([^)]*\): /, '') ?? '',
    cooldown: SKILL_COOLDOWNS[action as keyof typeof SKILL_COOLDOWNS] ?? 0,
  };
}

/** Phase 35: spells and shots, that do not touch the fire of Suelo Ardiente. `action` is a combat action. */
export function isRangedAction(action: string, p: { playerClass: PlayerClass; race?: Race | null }): boolean {
  if (isTreeAction(action)) return Boolean(TREE_SKILLS_BY_ID[treeActionId(action)]?.ranged);
  if (action === 'special') return p.playerClass === 'Wizard';
  if (action === 'skill_race') return p.race === 'Elf';
  return action === 'skill_pierce' || action === 'bomb' || isItemAction(action) || action === 'spirit';
}
