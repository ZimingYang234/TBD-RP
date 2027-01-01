// Phase 26: the cards of the Grimorio. Every number and name comes from `@tbd/shared`.
import {
  APRENDIZ_DMG_PER_LEVEL,
  APRENDIZ_MIN_GAP,
  AREA_CAPTAINS,
  COLLECTIBLE_SETS,
  HUNTS,
  SURVIVORS,
  VILLAGER_REQUESTS,
  AREA_KEYS,
  ATTACK_CRIT_PCT,
  ATTACK_MISS_PCT,
  BOSS_AREA_BY_HUB,
  BOSS_COOLDOWN_MS,
  BOSS_DMG_MULT_BY_REGION,
  BOSS_HP_MULT_BY_REGION,
  bigMult,
  CAPTAIN_DMG_MULT,
  BOSS_DMG_PARTY_FACTOR,
  BOSS_HP_PARTY_FACTOR,
  BOSS_MECHANICS,
  BOSS_MECHANIC_BY_REGION,
  BOSS_TELL_BY_REGION,
  CATCHUP_XP_MULTS,
  CHEST_RESPAWN_MS,
  COLLECTION_ITEM_IDS,
  COMBAT_GROUP_NAMES,
  COMBAT_GROUP_UNLOCK,
  COMBAT_TILE_COOLDOWN_MS,
  CRIT_MULTIPLIER,
  DAY_CYCLE_MS,
  DEFEAT_HP_PCT,
  DEFEND_DAMAGE_MULT,
  DISABLED_REGIONS,
  CRAFT,
  ELEMENT_LIST,
  ENCHANT,
  MATERIALS,
  NODE_AMOUNT,
  NODE_RESPAWN_MS,
  RECIPES,
  RECIPES_BY_ID,
  DUNGEON_ENTRY,
  DUNGEON_FLOORS,
  HEAT,
  REGION_FIRE_BURN_BONUS,
  STORY,
  DISCOVER_BOSS_PREFIX,
  COMBO_LIST,
  comboHint,
  comboParts,
  comboText,
  DISCOVER_COMBO_PREFIX,
  SKILL_CHAINS,
  TREE_SKILLS_BY_ID,
  DISCOVER_ELITE_PREFIX,
  DMG_PER_ATK,
  NIGHT_STARTS,
  DODGE_MEDIUM_PCT,
  DODGE_PERFECT_PCT,
  DR_CAP,
  healerCost,
  DUO_BAR_MAX,
  DUO_GAIN_HIT,
  DUO_GAIN_PERFECT_DODGE,
  DUO_MULT,
  ELF_DODGE_PCT,
  ELITE_CHANCE_BY_TIER,
  ELITE_TRAITS,
  ENEMY_ROLES,
  enemyRow,
  ENEMY_SPECIAL_LABELS,
  EVENT_REPEAT_REWARD_MS,
  EVENT_TILE_COOLDOWN_MS,
  EXCLUSIVE_BY_REGION,
  FORGE_AMULET_LUCK_PER_LEVEL,
  FORGE_ARMOR_DEF_PER_LEVEL,
  FORGE_MAX_LEVEL,
  FORGE_SUCCESS_PCT,
  FORGE_WEAPON_DMG_PER_LEVEL,
  FORMATION_ROLES,
  ENEMY_ACTS,
  ROW,
  ROW_INFO,
  FREE_POTIONS_PER_FIGHT,
  GIFT_GOLD_PRESETS,
  BOSS_BIG_MOVES,
  BOSS_BIG_MOVE_BY_REGION,
  GRUK_HORN_EVERY,
  GUIDE_REGION_ORDER,
  HEAVY_MULT,
  ITEMS_BY_ID,
  isGear,
  ITEM_SETS,
  LOADOUT_MAX,
  LUCK_CHANCE,
  LUCK_FAIL_HP_PCT,
  LUCK_PER_POINT,
  LUCK_STREAK_MULTS,
  MAX_INVENTORY_SLOTS,
  MAX_PLAYERS,
  MILESTONE_STEP,
  MINIGAMES_ENABLED,
  NORMAL_DMG_PARTY_FACTOR,
  NORMAL_HP_PARTY_FACTOR,
  OVERLEVEL_REWARD_CUT,
  OVERLEVEL_REWARD_MIN,
  PLAYER_CLASSES,
  PLAYER_CLASS_LIST,
  PLAYER_EMOJI,
  PLAYER_TITLES,
  POTION_HEAL_PCT,
  QUEST_FIGHTS,
  RACES,
  RACE_BASE_STATS,
  RACE_EMOJI,
  RACE_LIST,
  RACE_SKILL,
  RACE_TUNING,
  RARITY_COLORS,
  RARITY_LABELS,
  REGION_BOSSES,
  REGION_ENEMIES,
  REGION_INFO,
  REGION_TRAITS,
  RELAY_COOLDOWN,
  RELAY_DMG_BONUS,
  RESCUE_HP_PCT,
  RISK_PASS_GOLD_PER_LEVEL,
  RISK_PASS_MAX_GAP,
  SCROLL_DROP,
  SCROLL_SKILLS,
  SECRET_SPOTS,
  SHOP_ITEMS,
  SKILL_COOLDOWNS,
  SKILL_TREE,
  SLOT_BOTE_SHARE,
  SLOT_BOTE_START,
  SLOT_FEVER_AFTER,
  SLOT_PITY_SPINS,
  SPRING_COOLDOWN_MS,
  SPRING_HEAL_PCT,
  STATUS_DEFS,
  STATUS_DOT_PCT,
  STATUS_TUNING,
  SUBCLASSES,
  SUBCLASS_MIN_LEVEL,
  SUPPORT_ANIMAR_PCT,
  SUPPORT_CUBRIR_PCT,
  SUPPORT_MIN_PLAYERS,
  TALENT,
  TAVERN_JACKPOT_MULT,
  TAVERN_MAX_PLAYS,
  TAVERN_WINDOW_MS,
  TAVERN_WIN_MIN,
  TAVERN_WIN_MULT,
  TEAM_GROUP_EARLY_LEVEL,
  GOAL_SURVIVE_ROUNDS,
  GOAL_VILLAGER_GUARD,
  GOAL_XP_BONUS,
  TELL_INFO,
  TRAP_HP_PCT,
  TREE_PATHS,
  TREE_SKILLS,
  TRIO_MIN_PLAYERS,
  TRIO_MULT,
  WEAKNESS_DMG_BONUS,
  WEAKNESS_LABELS,
  WORLD_LEVELS,
  XP_REWARD,
  areaHub,
  artSlug,
  bossDmg,
  bossHp,
  characterArt,
  curseLiftCost,
  damageReduction,
  PATROL_CHASE_SQUARES,
  PATROL_RESPAWN_MS,
  PATROL_SIGHT,
  enemyArt,
  enemyDefense,
  enemyDiscoverId,
  enemyEmoji,
  forgeCap,
  milestoneChest,
  normalEnemyDmg,
  normalEnemyHp,
  manaFightMults,
  respecCost,
  sellPrice,
  skillArt,
  MANA,
  baseManaCost,
  skillText,
  slotCost,
  traitArt,
  worldLevelLabel,
  worldTierMults,
  type CombatGroup,
  type EliteTrait,
  type BossBigMove,
  type EnemyTellKind,
  type EnemyTemplateDef,
  type ItemDef,
  type ItemRarity,
  type PublicRoomState,
  type SkillCooldownKey,
  type StatusKind,
  type SubclassId,
  type TreeRank,
  type TreeSkill,
  AMULET_SLOTS,
  BOSS_SETS,
  activeAmulet,
  setPiecesOf,
  type BossSetId,
} from '@tbd/shared';
import { artHtml, itemHtml, skillHtml, statusHtml } from './art';
import { escapeHtml } from './itemText';
import { STAT_INFO, barHtml, statBarsHtml } from './statBars';

export type CardType = 'reglas' | 'enemigos' | 'jefes' | 'objetos' | 'habilidades' | 'estados' | 'combos' | 'razas' | 'mapas';

export const CARD_TYPES: Array<{ id: CardType; label: string; icon: string }> = [
  { id: 'reglas', label: 'Reglas', icon: '📜' },
  { id: 'enemigos', label: 'Enemigos', icon: '👺' },
  { id: 'jefes', label: 'Jefes', icon: '👑' },
  { id: 'objetos', label: 'Objetos', icon: '🎒' },
  { id: 'habilidades', label: 'Habilidades', icon: '✨' },
  { id: 'estados', label: 'Estados', icon: '🔥' },
  { id: 'combos', label: 'Combos', icon: '🔗' },
  { id: 'razas', label: 'Razas', icon: '🧝' },
  { id: 'mapas', label: 'Mapas', icon: '🗺️' },
];

export interface GuideChip {
  icon: string;
  text: string;
  /** Tooltip: what the number is. */
  title: string;
}

export interface GuideCard {
  type: CardType;
  /** Anchor, e.g. map:valderroble or boss:valderroble. */
  id: string;
  /** Heading of its block in the grid. */
  group: string;
  name: string;
  /** Trusted HTML: picture or emoji. */
  pic: string;
  color: string;
  rarity?: ItemRarity;
  /** Main maps it belongs to (world filter). */
  worlds: string[];
  /** The one line of the card. */
  line: string;
  /** Detail: at most MAX_LINES short lines. */
  lines: string[];
  chips: GuideChip[];
  /** Phase 40: stat bars of a piece of equipment. Phase 46: profile of an enemy (HTML). */
  bars?: string;
  /** Ids of related cards. */
  links: string[];
  /** Not found yet: silhouette and "???". Its texts say nothing about it. */
  hidden?: boolean;
}

export const RARITY_ORDER: ItemRarity[] = ['comun', 'raro', 'epico', 'legendario', 'maldita', 'exclusivo'];
/** Phase 52: no item is legendario, only skills and scrolls. */
const GEAR_RARITIES = RARITY_ORDER.filter((r) => r !== 'legendario');
export const UNKNOWN = '???';
/** Item group that does not count for the collection. */
export const CONSUMABLES = 'Consumibles';
const MAX_LINES = 4;
const NEUTRAL = '#64748b';
const GOLD = RARITY_COLORS.legendario;
const TIER_COLORS = [RARITY_COLORS.comun, RARITY_COLORS.raro, RARITY_COLORS.epico, RARITY_COLORS.legendario, RARITY_COLORS.maldita];
const KIND_LABEL: Record<string, string> = { trophy: 'Trofeo de jefe', weapon: 'Arma', armor: 'Armadura', amulet: 'Amuleto', consumable: 'Consumible' };
const KIND_ICON: Record<string, string> = { trophy: '🏆', weapon: '🗡️', armor: '🛡️', amulet: '📿', consumable: '🧪' };
const ROLE_LABEL: Record<string, string> = { tank: 'Tanque', glass: 'Frágil', normal: 'Normal' };
const ELITE_EMOJI: Record<EliteTrait, string> = {
  vampirico: '🧛',
  espinoso: '🌵',
  explosivo: '💥',
  veloz: '⚡',
  protector: '🛡️',
  maldito: '💜',
};
const MAP_EMOJI: Record<string, string> = {
  valderroble: '🏡',
  'valderroble-bosque': '🌳',
  'valderroble-mina': '⛏️',
  'valderroble-campamento': '⛺',
  solceniza: '🏜️',
  ventisca: '🏔️',
  'pantano-bruma': '🐸',
  'plano-astral': '🌌',
  'ruinas-olvido': '🏛️',
  'archipielago-coral': '🏝️',
  'abismo-cristal': '💎',
  'camara-final': '👁️',
  'sala-fortuna': '🎰',
};
const BRANCH_EMOJI: Record<string, string> = { Marcial: '⚔️', Baluarte: '🛡️', Arcano: '🔮' };
/** Where each status comes from, in a few words. */
const STATUS_SOURCE: Record<StatusKind, string> = {
  burn: 'Talentos de Fuego, Bola de Fuego, objetos y golpes pesados.',
  poison: 'Talentos de Veneno, Lobo Huargo, objetos y golpes pesados.',
  stun: 'Trasgo Minero, Descarga Certera y algunos talentos.',
  frozen: 'Señor de la Escarcha, Manto Helado y talentos de Hielo.',
  fury: 'El cuerno de Gruk y talentos de Mando.',
  weak: 'Golpe Furtivo, algunos talentos y golpes pesados.',
  slow: 'Tajo Sísmico, algunos talentos y el Yeti.',
  shield: 'Escudo de Grupo, talentos de Escudo y enemigos que se cubren.',
  regen: 'Un Rescate y talentos de curación.',
  chilled: 'Hacha de Hielo.',
  cursed: 'Enemigos de élite malditos.',
  sentenced: 'Sentencia, el Legendario de Sombra del Pícaro.',
  exposed: 'Los combos que lo dejan.',
};

const pct = (n: number): string => `${Math.round(n * 1000) / 10}%`;
const minutes = (ms: number): string => `${Math.round(ms / 60_000)} min`;
const seconds = (ms: number): string => `${Math.round(ms / 1000)} s`;
const chip = (icon: string, text: string | number, title: string): GuideChip => ({ icon, text: String(text), title });
const range = (a: string | number, b: string | number): string => (a === b ? String(a) : `${String(a).replace(/%$/, '')}-${b}`);
/** Phase 46: a full bar of the profile of an enemy. */
const PROFILE_BAR_MAX = 1.6;
const capital = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);
const mapName = (rid: string): string => REGION_INFO[rid]?.short ?? rid;

/** One entry per sentence. */
function sentences(text: string): string[] {
  return text.split(/(?<=\.)\s+(?=[A-ZÁÉÍÓÚÑ+-])/).filter(Boolean);
}

/** Main map of any map: the hub of an area, the parent of a mini world. */
/** Phase 50: the big move of a boss. */
function bigLine(move: BossBigMove): string {
  const { phase, every } = BOSS_BIG_MOVES[move];
  const { icon, name, warn, counter } = TELL_INFO[move];
  return `${icon} ${name} (fase ${phase}, cada ${every} rondas): ${warn}. ${counter}.`;
}

export function rootWorld(rid: string): string {
  return WORLD_LEVELS[rid]?.parent ?? rid;
}

/** World filter: the main maps, in Grimorio order. */
export const GUIDE_WORLDS: Array<{ id: string; label: string }> = GUIDE_REGION_ORDER.filter(
  (rid) => WORLD_LEVELS[rid] && rootWorld(rid) === rid
).map((rid) => ({ id: rid, label: mapName(rid) }));

/** Life, damage and defense in a world (its lowest and highest level, one player). */
function fightChips(rid: string, kind: Pick<EnemyTemplateDef, 'role' | 'hp' | 'dmg' | 'def'> | 'boss'): GuideChip[] {
  const lv = WORLD_LEVELS[rid] ?? WORLD_LEVELS[rootWorld(rid)];
  if (!lv) return [];
  const mults = worldTierMults(lv.tier);
  const at = (level: number): { hp: number; dmg: number; def: number } => {
    const x = level - 1;
    const mana = manaFightMults(level, 1);
    const def = Math.round(damageReduction(Math.round(enemyDefense(level) * (kind === 'boss' ? 1 : kind.def ?? 1))) * 100);
    if (kind === 'boss') {
      const big = (by: 'hp' | 'dmg'): number => bigMult(REGION_BOSSES[rid]?.name ?? '', by, 1);
      return {
        hp: Math.round(bossHp(x, 1) * mana.hp * BOSS_HP_PARTY_FACTOR[0] * mults.bossHp * (BOSS_HP_MULT_BY_REGION[rid] ?? 1) * big('hp')),
        dmg: Math.round(bossDmg(x) * mana.dmg * BOSS_DMG_PARTY_FACTOR[0] * mults.bossDmg * (BOSS_DMG_MULT_BY_REGION[rid] ?? 1) * big('dmg')),
        def,
      };
    }
    const role = ENEMY_ROLES[kind.role];
    return {
      hp: Math.round(normalEnemyHp(x) * mana.hp * role.hp * mults.hp * NORMAL_HP_PARTY_FACTOR[0] * (kind.hp ?? 1)),
      dmg: Math.round(normalEnemyDmg(x) * mana.dmg * role.dmg * mults.dmg * NORMAL_DMG_PARTY_FACTOR[0] * (kind.dmg ?? 1)),
      def,
    };
  };
  const a = at(lv.minLv);
  const b = at(lv.maxLv);
  return [
    chip('❤️', range(a.hp, b.hp), 'Vida con 1 jugador, según el nivel'),
    chip('⚔️', range(a.dmg, b.dmg), 'Daño medio antes de tu Defensa'),
    chip('🛡️', `${range(a.def, b.def)}%`, 'Daño que reduce su Defensa'),
    chip('📈', `Nv. ${range(lv.minLv, lv.maxLv)}`, 'Nivel'),
  ];
}

/** Phase 46: what an enemy is like, next to the average one of its level. */
function profileBarsHtml(e: EnemyTemplateDef): string {
  const role = ENEMY_ROLES[e.role];
  const row = (key: 'hp' | 'power' | 'def', label: string, n: number, [low, mid, high]: string[]): string =>
    barHtml({ ...STAT_INFO[key], label, text: n < 0.85 ? low : n >= 1.15 ? high : mid, fill: n / PROFILE_BAR_MAX });
  const she = ['Baja', 'Media', 'Alta'];
  return `<div class="stat-bars">${row('hp', 'Vida', role.hp * (e.hp ?? 1), she)}${row('power', 'Daño', role.dmg * (e.dmg ?? 1), ['Bajo', 'Medio', 'Alto'])}${row('def', 'Defensa', e.def ?? 1, she)}</div>`;
}

export function buildGuideCards(room: PublicRoomState | null, myId: string | null): GuideCard[] {
  const me = room?.players.find((p) => p.id === myId);
  const found = new Set(me?.discovered ?? []);
  const visited = new Set(room?.visitedRegions ?? []);
  const out: GuideCard[] = [];
  const add = (c: Omit<GuideCard, 'color' | 'worlds' | 'chips' | 'links'> & Partial<GuideCard>): void => {
    out.push({
      ...c,
      color: c.color ?? (c.rarity ? RARITY_COLORS[c.rarity] : NEUTRAL),
      worlds: c.worlds ?? [],
      chips: c.chips ?? [],
      links: c.links ?? [],
      lines: c.lines.slice(0, MAX_LINES),
    });
  };
  /** A card that says nothing until it is found, except how to find it. */
  const addHidden = (c: Pick<GuideCard, 'type' | 'id' | 'group' | 'pic'> & Partial<GuideCard>, how: string): void =>
    add({ ...c, name: UNKNOWN, line: how, lines: [how], chips: c.chips ?? [], links: [], hidden: true });

  addRules(add, room);

  // ---------------- Enemigos
  // An enemy list set in the map editor wins
  const enemiesOf = (rid: string): string[] => {
    const edited = room?.mapEnemies?.[rid];
    if (edited) return edited;
    // The boss of an area world is somewhere else; the first floor of a dungeon still has its own fights
    if (REGION_ENEMIES[rid]) return BOSS_AREA_BY_HUB[rid] && !DUNGEON_FLOORS[rid] ? [] : REGION_ENEMIES[rid].map((e) => e.name);
    const parent = WORLD_LEVELS[rid]?.parent;
    return parent ? (REGION_ENEMIES[parent] ?? []).map((e) => e.name) : [];
  };
  const enemyCardId = enemyDiscoverId;
  const templates = new Map<string, EnemyTemplateDef>();
  const firstMap = new Map<string, string>();
  for (const [rid, list] of Object.entries(REGION_ENEMIES)) {
    for (const e of list) {
      const old = templates.get(e.name);
      templates.set(e.name, { ...e, tell: old?.tell ?? e.tell });
      if (!firstMap.has(e.name)) firstMap.set(e.name, rid);
    }
  }
  for (const [name, e] of templates) {
    const home = firstMap.get(name) ?? 'valderroble';
    const maps = GUIDE_REGION_ORDER.filter((rid) => enemiesOf(rid).includes(name) && !(REGION_INFO[rid].hidden && !visited.has(rid)));
    const worlds = [...new Set([rootWorld(home), ...maps.map(rootWorld)])];
    const base = {
      type: 'enemigos' as const,
      id: enemyCardId(name),
      group: mapName(rootWorld(home)),
      pic: artHtml(enemyArt(name), enemyEmoji(name)),
      worlds,
    };
    if (!found.has(enemyDiscoverId(name))) {
      addHidden(base, `Vive en ${mapName(rootWorld(home))}. Encuéntralo en combate.`);
      continue;
    }
    const heavy = ENEMY_SPECIAL_LABELS[e.special ?? 'plain'];
    const tell = e.tell ? TELL_INFO[e.tell] : null;
    add({
      ...base,
      name,
      line: tell ? `${tell.icon} ${tell.name}: ${tell.counter}.` : `${heavy}.`,
      lines: [
        ...(e.act ? [`${ENEMY_ACTS[e.act].icon} ${ENEMY_ACTS[e.act].name}: ${ENEMY_ACTS[e.act].desc}`] : []),
        ...(tell ? [`${tell.icon} ${tell.warn}. Qué hacer: ${tell.counter}.`] : []),
        `💢 ${heavy}.`,
        ...(e.hitWeak ? ['💔 Cada golpe suyo deja Débil a quien no use Defender.'] : []),
        ...(e.miniBoss ? ['🛡️ Mini-jefe: mucha más vida y mejor botín. Aparece poco.'] : []),
        ...(maps.length > 0 ? [`📍 ${maps.map(mapName).join(', ')}.`] : []),
      ],
      chips: [...fightChips(home, { ...e, hp: (e.hp ?? 1) * bigMult(e.name, 'hp', 1), dmg: (e.dmg ?? 1) * bigMult(e.name, 'dmg', 1) }), chip('🎭', ROLE_LABEL[e.role], 'Tipo'), chip(e.act ? ENEMY_ACTS[e.act].icon : ROW_INFO.front.icon, `${e.act ? `${ENEMY_ACTS[e.act].name} · ` : ''}${ROW_INFO[enemyRow(e)].name}`, 'Rol y fila')],
      bars: profileBarsHtml(e),
    });
  }
  for (const [areaId, cap] of Object.entries(AREA_CAPTAINS)) {
    const base = {
      type: 'enemigos' as const,
      id: `captain:${areaId}`,
      group: 'Capitanes',
      pic: artHtml(enemyArt(cap.name), enemyEmoji(cap.name)),
      color: RARITY_COLORS.epico,
      worlds: [rootWorld(areaId)],
    };
    if (!found.has(enemyDiscoverId(cap.name))) {
      addHidden(base, `Capitán de ${mapName(areaId)}. Encuéntralo en el mapa.`);
      continue;
    }
    const tell = TELL_INFO[cap.tell];
    add({
      ...base,
      name: cap.name,
      line: `Capitán de ${mapName(areaId)}, siempre élite.`,
      lines: [
        `${tell.icon} ${tell.warn}. Qué hacer: ${tell.counter}.`,
        `💢 ${ENEMY_SPECIAL_LABELS[cap.special]}.`,
        `🎁 ${cap.piece ? 'Un fragmento de la llave' : 'La Llave del piso, que abre la bajada,'} y un objeto raro para cada uno.`,
      ],
      chips: [...fightChips(areaId, { role: cap.role, hp: cap.hpMult * bigMult(cap.name, 'hp', 1), dmg: CAPTAIN_DMG_MULT * bigMult(cap.name, 'dmg', 1) }), chip('🎭', ROLE_LABEL[cap.role], 'Tipo')],
      links: [`map:${areaId}`],
    });
  }
  // Phase 32: the monsters of the hunt board
  for (const h of HUNTS) {
    const base = {
      type: 'enemigos' as const,
      id: `hunt:${h.id}`,
      group: 'Cazas',
      pic: artHtml(enemyArt(h.name), enemyEmoji(h.name)),
      color: RARITY_COLORS.epico,
      worlds: [rootWorld(h.map)],
    };
    if (!found.has(enemyDiscoverId(h.name))) {
      addHidden(base, `Lee el Tablón de caza ${h.board === 'valderroble' ? 'de la aldea' : 'del campamento de Solceniza'} para saber dónde ronda.`);
      continue;
    }
    const tell = TELL_INFO[h.tell];
    add({
      ...base,
      name: h.name,
      line: `Monstruo del Tablón de caza en ${mapName(h.map)}, siempre élite.`,
      lines: [
        `${tell.icon} ${tell.warn}. Qué hacer: ${tell.counter}.`,
        `💢 ${ENEMY_SPECIAL_LABELS[h.special]}.`,
        '🎁 Un pergamino de habilidad y oro para cada uno, una sola vez.',
      ],
      chips: [...fightChips(h.map, { role: h.role, hp: h.hpMult * bigMult(h.name, 'hp', 1), dmg: h.dmgMult * bigMult(h.name, 'dmg', 1) }), chip('🎭', ROLE_LABEL[h.role], 'Tipo')],
      links: [`map:${h.map}`],
    });
  }
  for (const k of Object.keys(ELITE_TRAITS) as EliteTrait[]) {
    const base = { type: 'enemigos' as const, id: `elite:${k}`, group: 'Rasgos de élite', pic: ELITE_EMOJI[k], color: GOLD };
    if (!found.has(`${DISCOVER_ELITE_PREFIX}${k}`)) {
      addHidden(base, 'Vence a un élite con este rasgo.');
      continue;
    }
    add({ ...base, name: ELITE_TRAITS[k].name, line: ELITE_TRAITS[k].desc, lines: [ELITE_TRAITS[k].desc], links: ['rule:elites'] });
  }

  // ---------------- Jefes
  for (const [rid, boss] of Object.entries(REGION_BOSSES)) {
    const beaten = found.has(`${DISCOVER_BOSS_PREFIX}${rid}`);
    const map = BOSS_AREA_BY_HUB[rid] ?? rid;
    const base = {
      type: 'jefes' as const,
      id: `boss:${rid}`,
      group: 'Jefes',
      pic: artHtml(enemyArt(boss.name), enemyEmoji(boss.name)),
      color: GOLD,
      worlds: [rid],
    };
    if (!beaten && !found.has(enemyDiscoverId(boss.name))) {
      addHidden(base, `Espera en ${mapName(map)}.`);
      continue;
    }
    const mech = BOSS_MECHANICS[BOSS_MECHANIC_BY_REGION[rid]];
    // Phase 52: its trophies
    const trophies = Object.values(BOSS_SETS).find((s) => s.hub === rid)?.pieces ?? [];
    add({
      ...base,
      name: boss.name,
      line: mech ? `${mech.name}: ${sentences(mech.desc)[0]}` : `Jefe de ${mapName(map)}.`,
      lines: [
        ...(mech ? sentences(mech.desc) : []),
        ...(BOSS_TELL_BY_REGION[rid] === 'horn'
          ? [`📯 Cada ${GRUK_HORN_EVERY} rondas llama a un Trasgo Saqueador y enfurece a sus trasgos.`]
          : []),
        ...(BOSS_BIG_MOVE_BY_REGION[rid] ? [bigLine(BOSS_BIG_MOVE_BY_REGION[rid])] : []),
      ],
      chips: [
        ...fightChips(rid, 'boss'),
        ...(mech ? [chip('🌀', mech.name, 'Mecánica')] : []),
        beaten ? chip('✓', 'Derrotado', 'Ya lo habéis vencido') : chip('○', 'Sin derrotar', 'Aún no lo habéis vencido'),
      ],
      links: [`map:${map}`, ...trophies.map((id) => `item:${id}`)],
    });
  }

  // ---------------- Objetos
  const exclusiveFrom = new Map(Object.entries(EXCLUSIVE_BY_REGION).map(([rid, id]) => [id, rid]));
  const collectible = new Set(COLLECTION_ITEM_IDS);
  const items = Object.values(ITEMS_BY_ID);
  for (const rarity of RARITY_ORDER) {
    const defs = COLLECTION_ITEM_IDS.map((id) => ITEMS_BY_ID[id]).filter((d) => d.rarity === rarity);
    const have = defs.filter((d) => found.has(d.id)).length;
    for (const d of defs) addItem(d, `${RARITY_LABELS[rarity]} (${have}/${defs.length})`);
  }
  for (const [id, set] of Object.entries(BOSS_SETS) as Array<[BossSetId, (typeof BOSS_SETS)[BossSetId]]>) {
    const have = me ? setPiecesOf(me, id) : 0;
    for (const piece of set.pieces) addItem(ITEMS_BY_ID[piece], `${set.name} (${have}/3)`);
  }
  for (const d of items) if (d.kind === 'consumable') addItem(d, CONSUMABLES);

  function addItem(d: ItemDef, group: string): void {
    const from = exclusiveFrom.get(d.id) ?? d.world ?? SCROLL_SKILLS.find((s) => s.id === d.id)?.world;
    const shop = SHOP_ITEMS.find((s) => s.id === d.id);
    const scroll = SCROLL_SKILLS.find((s) => s.id === d.id);
    const where = d.kind === 'trophy'
      ? `${RECIPES_BY_ID[d.id].where} para tener su plano y fabrícalo en la Herrería.`
      : from
        ? `${scroll ? 'Lo sueltan los capitanes de' : 'Solo cae en'} ${mapName(from)}.`
        : shop
          ? 'Se compra en la Tienda.'
          : RECIPES_BY_ID[d.id]?.source.type === 'secret' && d.kind === 'consumable'
            ? 'Se fabrica en el Taller con una receta secreta.'
          : d.id === 'bomba_ignea'
            ? 'Se fabrica en el Taller.'
          : scroll
            ? 'Cae de jefes y capitanes.'
            : 'Cae en combates y cofres.';
    const base = {
      type: 'objetos' as const,
      id: `item:${d.id}`,
      group,
      pic: itemHtml(d.id),
      rarity: d.rarity,
      worlds: from ? [from] : [],
    };
    const kindChip = chip(KIND_ICON[d.kind] ?? '🎁', KIND_LABEL[d.kind] ?? d.kind, 'Tipo');
    const trophy = d.kind === 'trophy' ? Object.values(BOSS_SETS).find((s) => s.pieces.includes(d.id)) : undefined;
    if (trophy && !me?.recipes?.includes(d.id) && !me?.trophies?.includes(d.id)) {
      addHidden({ ...base, chips: [kindChip] }, where);
      return;
    }
    if (collectible.has(d.id) && !found.has(d.id)) {
      addHidden({ ...base, chips: [kindChip] }, where);
      return;
    }
    const text = scroll ? `Enseña ${scroll.name}: ${skillText(scroll)}` : (d.trait ?? d.description);
    const set = d.set ? ITEM_SETS[d.set] : null;
    add({
      ...base,
      ...(isGear(d) ? { bars: statBarsHtml(d, me) } : {}),
      name: d.name,
      line: sentences(text)[0],
      lines: [
        ...(trophy ? [`Con 2 trofeos: ${trophy.two}`, `Con 3 trofeos: ${trophy.three}`, 'No ocupan hueco y cuentan todos a la vez.'] : sentences(text).slice(0, 2)),
        set ? `Set ${set.name} (3 piezas): ${set.bonus}` : d.rarity === 'maldita' ? 'Romper la maldición cuesta oro en el Taller.' : where,
      ],
      chips: [
        kindChip,
        ...(d.kind === 'amulet' ? [activeAmulet(d.id) ? chip('🔘', 'Activo', 'Un botón en el combate, una vez por combate y sin gastar turno') : chip('♾️', 'Pasivo', 'Siempre funciona')] : []),
        ...(shop ? [chip('🪙', `${shop.price} oro`, 'Precio'), chip('🎒', `máx. ${shop.maxOwned}`, 'Cuántos puedes llevar')] : []),
        ...(collectible.has(d.id) ? [chip('💰', `${sellPrice(d.rarity)} oro`, 'Precio al vender')] : []),
        ...(d.rarity === 'maldita' ? [chip('🔓', `${curseLiftCost(1)}+ oro`, 'Romper la maldición')] : []),
      ],
      links: trophy
        ? [`boss:${trophy.hub}`, ...trophy.pieces.filter((id) => id !== d.id).map((id) => `item:${id}`)]
        : d.set
        ? COLLECTION_ITEM_IDS.filter((id) => id !== d.id && ITEMS_BY_ID[id].set === d.set).map((id) => `item:${id}`)
        : scroll
          ? [`skill:${scroll.id}`]
          : from
            ? [`map:${from}`]
            : [],
    });
  }

  // ---------------- Habilidades
  /** Phase 47: Maná from level 5, and the cooldown for what can be used before. */
  const turns = (n: number): GuideChip => chip('⏳', `${n} turnos`, `Recarga antes del nivel ${MANA.fromLevel}`);
  const mana = (action: string): GuideChip => chip('💧', String(baseManaCost(action)), 'Coste de Maná');
  for (const c of PLAYER_CLASS_LIST) {
    const info = PLAYER_CLASSES[c];
    add({
      type: 'habilidades',
      id: `skill:special_${c}`,
      group: 'De clase y raza',
      name: info.specialName,
      pic: artHtml(skillArt(`special_${c}`.toLowerCase()), PLAYER_EMOJI[c]),
      rarity: 'comun',
      line: `${info.specialDesc}.`,
      lines: [`${info.specialDesc}.`, `Especial de ${info.name}.`],
      chips: [mana('special'), turns(SKILL_COOLDOWNS.special)],
    });
  }
  for (const r of RACE_LIST) {
    const text = RACES[r].skill.replace(/^[^:]+:\s*/, '');
    add({
      type: 'habilidades',
      id: `skill:race_${r}`,
      group: 'De clase y raza',
      name: RACE_SKILL[r].name,
      pic: artHtml(skillArt(`race_${r}`.toLowerCase()), RACE_EMOJI[r]),
      rarity: 'comun',
      line: capital(text),
      lines: [capital(text), `Habilidad de ${RACES[r].name}.`],
      chips: [mana('skill_race'), turns(RACE_SKILL[r].cooldown)],
      links: [`race:${r}`],
    });
  }
  for (const n of SKILL_TREE) {
    const parts = sentences(n.description.replace(/^(Activa|Pasiva)[^:]*:\s*/, ''));
    const cooldown = n.combatAction ? SKILL_COOLDOWNS[n.combatAction as SkillCooldownKey] : 0;
    add({
      type: 'habilidades',
      id: `skill:${n.id}`,
      group: 'Árbol de habilidades',
      name: n.name,
      pic: artHtml(skillArt(n.combatAction ?? n.id), BRANCH_EMOJI[n.branch] ?? '✨'),
      rarity: 'comun',
      line: parts[0],
      lines: parts,
      chips: [
        chip(BRANCH_EMOJI[n.branch] ?? '✨', n.branch, 'Rama'),
        chip('⭐', `${n.cost} ${n.cost === 1 ? 'punto' : 'puntos'}`, 'Coste en puntos de habilidad'),
        ...(n.combatAction && cooldown ? [mana(n.combatAction), turns(cooldown)] : [chip('♾️', 'Pasiva', 'Siempre activa')]),
      ],
      links: ['rule:puntos-habilidad'],
    });
  }
  for (const s of TREE_SKILLS) {
    if (!s.subclass) continue;
    add({ ...skillCard(s), group: `Talentos: ${SUBCLASSES[s.subclass].name}`, links: [`subclass:${s.subclass}`] });
  }
  for (const s of SCROLL_SKILLS) add({ ...skillCard(s), group: 'Pergaminos', links: [`item:${s.id}`] });

  function skillCard(s: TreeSkill): Omit<GuideCard, 'group' | 'color' | 'worlds' | 'links'> {
    const first = skillText(s, 1);
    const last = skillText(s, s.ranks.length);
    const span = (key: keyof TreeRank, fmt: (n: number) => string): string | null => {
      const a = s.ranks[0][key];
      const b = s.ranks[s.ranks.length - 1][key];
      return a === undefined || b === undefined || b === 0 ? null : range(fmt(a), fmt(b));
    };
    const nums: Array<[string, string | null, string]> = [
      ['⚔️', span('dmg', (n) => `x${n}`), 'Daño'],
      ['💚', span('heal', pct), 'Cura (de la vida máxima)'],
      ['🛡️', span('shield', pct), 'Escudo (de la vida máxima)'],
      ['🎯', span('chance', pct), 'Probabilidad'],
      ['🩸', span('cost', pct), 'Coste de vida'],
    ];
    return {
      type: 'habilidades',
      id: `skill:${s.id}`,
      name: s.name,
      pic: skillHtml(s),
      rarity: s.rarity,
      line: first,
      lines: [
        first === last ? first : `Rango 1: ${first}`,
        ...(first === last ? [] : [`Rango ${s.ranks.length}: ${last}`]),
        ...(s.extra ? [`✨ ${s.extra}`] : []),
        ...(s.exclusive ? ['⚔️ Exclusiva: solo puedes aprender una de las dos del árbol.'] : []),
      ],
      chips: [
        ...nums.flatMap(([icon, text, title]) => (text ? [chip(icon, text, title)] : [])),
        mana(`tree:${s.id}`),
        ...(s.once ? [chip('1️⃣', '1 vez por combate', 'Usos')] : s.subclass ? [] : [turns(s.cooldown)]),
        ...(s.subclass ? [chip('🌿', TREE_PATHS[s.subclass]?.[s.path] ?? '', 'Camino')] : []),
      ],
    };
  }

  // ---------------- Estados
  for (const d of Object.values(STATUS_DEFS)) {
    const boss = d.id === 'burn' || d.id === 'poison' ? STATUS_DOT_PCT[d.id].boss : d.id === 'regen' ? STATUS_TUNING.regenHp.boss : null;
    add({
      type: 'estados',
      id: `status:${d.id}`,
      group: 'Estados',
      name: d.name,
      pic: statusHtml(d.id),
      color: d.color,
      line: d.text,
      lines: [
        d.text,
        ...(STATUS_SOURCE[d.id] ? [`Lo ponen: ${STATUS_SOURCE[d.id]}`] : []),
        ...(d.stacks ? ['En el Pantano de la Bruma se acumula.'] : []),
      ],
      chips: [
        chip('⏳', d.maxTurns > 1 ? `1-${d.maxTurns} turnos` : '1 turno', 'Duración'),
        ...(boss !== null ? [chip('👑', `${pct(boss)} en jefes`, 'En jefes')] : []),
      ],
    });
  }

  // ---------------- Combos (Phase 49)
  for (const c of COMBO_LIST) {
    const base = { type: 'combos' as const, id: `combo:${c.id}`, group: 'Combos de estados', pic: c.emoji, color: c.color };
    if (!found.has(`${DISCOVER_COMBO_PREFIX}${c.id}`)) {
      addHidden({ ...base, color: NEUTRAL, pic: '❔' }, comboHint(c, STATUS_DEFS));
      continue;
    }
    const parts = comboParts(c, STATUS_DEFS);
    add({ ...base, name: c.name, line: parts, lines: [`${parts} en el mismo objetivo, en cualquier orden.`, comboText(c, STATUS_DEFS), 'También os puede pasar a vosotros.'], links: [...c.parts.flat(), ...c.adds.map((a) => a.kind)].map((k) => `status:${k}`) });
  }
  for (const c of SKILL_CHAINS) {
    const [a, b] = [TREE_SKILLS_BY_ID[c.from], TREE_SKILLS_BY_ID[c.to]];
    add({
      type: 'combos',
      id: `chain:${c.from}`,
      group: 'Cadenas de habilidades',
      name: `${a.name} → ${b.name}`,
      pic: skillHtml(b),
      rarity: b.rarity,
      line: `${b.subclass ? `${SUBCLASSES[b.subclass].name}: ` : ''}${c.text}`,
      lines: [`Usa ${a.name} y, en tu turno siguiente, ${b.name}.`, `Premio: ${c.text}.`],
      links: [`skill:${a.id}`, `skill:${b.id}`],
    });
  }

  // ---------------- Razas y subclases
  for (const r of RACE_LIST) {
    const base = RACE_BASE_STATS[r];
    // The stats are chips: drop them from the text
    const perk = sentences(RACES[r].perk).slice(1).join(' ');
    add({
      type: 'razas',
      id: `race:${r}`,
      group: 'Razas',
      name: RACES[r].name,
      pic: artHtml(characterArt('Fighter', r), RACE_EMOJI[r]),
      color: RACES[r].colorHex,
      line: `${RACES[r].role}. ${sentences(perk)[0] ?? ''}`,
      lines: [perk, RACES[r].passive, RACES[r].skill],
      chips: [
        chip('❤️', base.hp, 'Vida inicial'),
        chip('⚔️', base.atk, 'Ataque inicial'),
        chip('🛡️', base.def, 'Defensa inicial'),
      ],
      links: (Object.keys(SUBCLASSES) as SubclassId[]).filter((id) => SUBCLASSES[id].race === r).map((id) => `subclass:${id}`),
    });
  }
  for (const id of Object.keys(SUBCLASSES) as SubclassId[]) {
    const sub = SUBCLASSES[id];
    add({
      type: 'razas',
      id: `subclass:${id}`,
      group: `Subclases (nivel ${SUBCLASS_MIN_LEVEL})`,
      name: sub.name,
      pic: artHtml(characterArt(sub.archetype, sub.race), PLAYER_EMOJI[sub.archetype]),
      color: RACES[sub.race].colorHex,
      line: sentences(sub.perk)[0],
      lines: [...sentences(sub.perk), `Caminos de talentos: ${(TREE_PATHS[id] ?? []).join(', ')}.`],
      chips: [
        chip(RACE_EMOJI[sub.race], RACES[sub.race].name, 'Raza'),
        chip('📈', `Nv. ${SUBCLASS_MIN_LEVEL}+`, 'Se elige a este nivel'),
      ],
      links: TREE_SKILLS.filter((s) => s.subclass === id).map((s) => `skill:${s.id}`),
    });
  }

  // ---------------- Mapas
  for (const rid of GUIDE_REGION_ORDER) {
    if (DISABLED_REGIONS.has(rid)) continue;
    const info = REGION_INFO[rid];
    const lv = WORLD_LEVELS[rid];
    const root = rootWorld(rid);
    const hub = areaHub(rid);
    const trait = REGION_TRAITS[rid];
    const base = {
      type: 'mapas' as const,
      id: `map:${rid}`,
      group: 'Mapas',
      pic: trait ? artHtml(traitArt(rid), MAP_EMOJI[rid] ?? MAP_EMOJI[root] ?? '🗺️') : (MAP_EMOJI[rid] ?? MAP_EMOJI[root] ?? '🗺️'),
      color: lv ? TIER_COLORS[Math.min(TIER_COLORS.length, lv.tier) - 1] : NEUTRAL,
      worlds: lv ? [root] : [],
    };
    if (info.hidden && !visited.has(rid)) {
      addHidden(base, 'Mapa oculto. Encuéntralo para verlo.');
      continue;
    }
    // A hub's boss is listed only on the map where it fights
    const bossMap = BOSS_AREA_BY_HUB[hub];
    const boss = lv && REGION_BOSSES[root] && (!bossMap || bossMap === rid);
    const isVillage = Boolean(BOSS_AREA_BY_HUB[rid]);
    const enemies = enemiesOf(rid);
    const excl = EXCLUSIVE_BY_REGION[hub];
    add({
      ...base,
      name: info.name,
      line: info.subtitle,
      lines: hub === 'valderroble' && trait
        ? [`${trait.name}: cada ronda una acción lleva 🪤.`, `Usarla funciona, pero cuesta un ${pct(TRAP_HP_PCT)} de tu vida.`]
        : trait ? sentences(`${trait.name}: ${trait.desc}`) : isVillage ? ['Aldea sin combates, con tres portales a las áreas.'] : [info.subtitle],
      chips: [
        ...(lv ? [chip('📈', worldLevelLabel(lv.minLv, lv.maxLv, lv.tier), 'Nivel recomendado')] : []),
        ...(enemies.length > 0 ? [chip('👺', `${enemies.length} enemigos`, 'Enemigos distintos')] : []),
      ],
      links: [
        ...enemies.map(enemyCardId),
        ...(AREA_CAPTAINS[rid] ? [`captain:${rid}`] : []),
        ...HUNTS.filter((h) => h.map === rid).map((h) => `hunt:${h.id}`),
        ...(boss ? [`boss:${root}`] : []),
        ...(excl ? [`item:${excl}`] : []),
      ],
    });
  }

  return out;
}

// ---------------- Reglas: at most 3 lines each
function addRules(
  add: (c: Omit<GuideCard, 'color' | 'worlds' | 'chips' | 'links'> & Partial<GuideCard>) => void,
  room: PublicRoomState | null
): void {
  const rule = (
    group: string,
    icon: string,
    name: string,
    lines: string[],
    chips: GuideChip[] = [],
    more: Partial<GuideCard> = {}
  ): void =>
    add({ type: 'reglas', id: `rule:${artSlug(name).replace(/_/g, '-')}`, group, name, pic: icon, color: '#f2b749', line: lines[0], lines, chips, ...more });

  const C = 'Combate';
  rule(C, '⚔️', 'Atacar', ['Golpe con tu arma. Puede fallar o ser crítico.', 'Daño: Poder del arma + 0,7 por nivel + clase + 5% de tu Vida máxima. Ataque lo sube un 2% por punto.'], [
    chip('💨', `${Math.round(ATTACK_MISS_PCT)}%`, 'Fallar'),
    chip('🎯', `${Math.round(ATTACK_CRIT_PCT)}%`, 'Crítico'),
    chip('💥', `x${CRIT_MULTIPLIER}`, 'Daño del crítico'),
  ]);
  rule(C, '🛡️', 'Defender', ['Recibes menos daño hasta tu próximo turno.'], [
    chip('🛡️', `-${pct(1 - DEFEND_DAMAGE_MULT)}`, 'Daño recibido'),
    chip('🧔', `-${pct(1 - RACE_TUNING.dwarfDefendMult)}`, 'Daño recibido (Enano)'),
  ]);
  rule(C, '🍀', 'Suerte', ['Apuesta: cada acierto seguido pega más fuerte.', 'Si fallas, pierdes la racha y algo de vida.'], [
    chip('🎯', pct(LUCK_CHANCE), 'Acierto'),
    chip('💥', LUCK_STREAK_MULTS.map((m) => `x${m}`).join(' '), 'Daño por racha'),
    chip('💔', `-${pct(LUCK_FAIL_HP_PCT)}`, 'Vida al fallar'),
  ]);
  rule(C, '🔗', COMBO_LIST.length > 0 ? 'Combos y cadenas' : 'Cadenas', [...(COMBO_LIST.length > 0 ? ['Combo: dos estados que reaccionan en el mismo objetivo, los ponga quien los ponga.'] : []), 'Cadena: usa una habilidad y en tu turno siguiente la que encaja con ella. Su botón brilla con 🔗.', 'En el menú de Combate (C) ves cuáles encajan. Están todas en la página Combos.']);
  rule(C, '🧪', 'Poción', ['Cura parte de tu vida. Tienes algunas gratis en cada combate.'], [
    chip('💚', pct(POTION_HEAL_PCT), 'Vida curada'),
    chip('🎁', `${FREE_POTIONS_PER_FIGHT} gratis`, 'Por combate'),
  ]);
  rule(C, '✨', 'Habilidades en combate', [
    `Llevas hasta ${LOADOUT_MAX}. Se eligen en el menú de Combate (C), fuera de las peleas.`,
    'Puedes guardar 2 equipos de habilidades, cada uno con su fila.',
    `Desde el nivel ${MANA.fromLevel} gastan Maná. Antes tienen recarga: turnos tuyos hasta poder repetirlas.`,
  ]);
  rule(C, '💧', 'Maná', [`Desde el nivel ${MANA.fromLevel}, cada habilidad gasta Maná. Las más raras cuestan más.`, 'Atacar lo recarga, aunque falles. No pasa de una pelea a otra.'], [
    chip('▶️', String(MANA.start), 'Al empezar cada pelea'),
    chip('⚔️', `+${MANA.attack}`, 'Por cada Atacar'),
    chip('🔝', String(MANA.max), 'Máximo'),
  ]);
  rule(C, '📊', 'Estadísticas', [
    `Ataque: +${pct(DMG_PER_ATK)} de daño por punto.`,
    `Defensa: reduce el daño recibido, hasta -${pct(DR_CAP)}.`,
    `Suerte: +${pct(LUCK_PER_POINT)} al daño de las rachas por punto.`,
  ]);
  rule(C, '👁️', 'Intención', ['Cada enemigo muestra a quién atacará y si es un golpe pesado.']);
  rule(C, '💢', 'Golpe pesado', ['Golpe más fuerte, avisado antes. Defiende o esquiva.'], [chip('💥', `x${HEAVY_MULT}`, 'Daño')]);
  rule(C, '🎯', 'Punto débil', [`Cada enemigo tiene uno: ${Object.values(WEAKNESS_LABELS).join(', ')}.`], [
    chip('⚔️', `+${pct(WEAKNESS_DMG_BONUS)}`, 'Daño'),
    chip('🧝', `+${pct(RACE_TUNING.elfWeaknessBonus)}`, 'Daño (Elfo)'),
  ]);
  const tellRule = (t: EnemyTellKind, worlds: string[] = []): void =>
    rule(C, TELL_INFO[t].icon, `Aviso: ${TELL_INFO[t].name}`, [
      t === 'aim' ? 'Apunta a un jugador con un disparo muy fuerte.' : `${TELL_INFO[t].warn}.`,
      `Qué hacer: ${TELL_INFO[t].counter}.`,
    ], [], { worlds });
  for (const t of ['steal', 'howl', 'aim', 'cover', 'bomb', 'chant', 'charge', 'web', 'lob', 'bite', 'shadow', 'smash'] as const) tellRule(t);
  if (!DISABLED_REGIONS.has(DUNGEON_ENTRY)) {
    for (const t of ['swell', 'magma', 'blessing', 'burrow', 'smoke', 'strike', 'venom', 'oath', 'kindle', 'gust', 'doom'] as const) tellRule(t, [DUNGEON_ENTRY]);
  }
  rule(C, '🎯', 'Peleas con objetivo', [
    'En Valderroble, 1 de cada 6 peleas pide algo más: proteger a un aldeano o aguantar unas rondas.',
    'Si el aldeano cae, la pelea sigue, pero sin el premio.',
  ], [
    chip('⏱️', GOAL_SURVIVE_ROUNDS, 'Rondas que aguantar'),
    chip('🛡️', `-${pct(GOAL_VILLAGER_GUARD)}`, 'Daño al aldeano si alguien usa Defender'),
    chip('✨', `+${pct(GOAL_XP_BONUS)}`, 'EXP'),
  ]);
  rule(C, '↕️', 'Filas', [
    `${ROW_INFO.front.name}: ${ROW_INFO.front.desc}`,
    `${ROW_INFO.back.name}: ${ROW_INFO.back.desc}`,
    'Eliges la tuya en el menú de Combate (C). En los duelos no cuentan.',
  ], [chip('⚔️', '2 de cada 3', 'Ataques enemigos que van Delante'), chip('🛡️', `-${pct(1 - ROW.backTaken)}`, 'Daño que recibes Detrás')]);
  for (const a of Object.values(ENEMY_ACTS)) rule(C, a.icon, `Rol: ${a.name}`, [a.desc, `Lucha ${ROW_INFO[a.row].name}.`]);
  // The worlds whose enemies have no roles of their own
  if (Object.keys(REGION_ENEMIES).some((rid) => !DISABLED_REGIONS.has(rid) && !REGION_ENEMIES[rid].some((e) => e.act) && !REGION_ENEMIES[rootWorld(rid)]?.some((e) => e.act))) for (const r of Object.values(FORMATION_ROLES)) rule(C, r.icon, `Formación: ${r.name}`, [r.desc]);
  rule(C, '🌟', 'Élites', ['Nombre dorado y un rasgo extra. Dan mejor botín.', 'La probabilidad sube con la dificultad del mundo.'], [
    chip('🎲', `${ELITE_CHANCE_BY_TIER.map((c) => pct(c)).join(' / ')}`, 'Probabilidad por dificultad del mundo'),
  ]);
  rule(C, '🤝', 'Dúo', ['La barra compartida se llena con golpes y esquivas perfectas.', 'Llena: invita a un aliado a un ataque Dúo.'], [
    chip('💥', `x${DUO_MULT}`, 'Daño'),
    chip('⚔️', `+${DUO_GAIN_HIT}`, 'Barra por golpe'),
    chip('💨', `+${DUO_GAIN_PERFECT_DODGE}`, 'Barra por esquiva perfecta'),
    chip('🔋', DUO_BAR_MAX, 'Barra llena'),
  ]);
  rule(C, '🔱', 'Trío', ['Ataque con dos aliados a la vez.'], [
    chip('💥', `x${TRIO_MULT}`, 'Daño'),
    chip('👥', `${TRIO_MIN_PLAYERS}+ jugadores`, 'Hace falta'),
  ]);
  rule(C, '📣', 'Apoyo', ['Fuera de tu turno, una vez por ronda.', 'Animar sube el daño del grupo. Cubrir baja el que recibe.'], [
    chip('⚔️', `+${pct(SUPPORT_ANIMAR_PCT)}`, 'Animar'),
    chip('🛡️', `-${pct(SUPPORT_CUBRIR_PCT)}`, 'Cubrir'),
    chip('👥', `${SUPPORT_MIN_PLAYERS}+ jugadores`, 'Hace falta'),
  ]);
  rule(C, '🔁', 'Relevo', ['Cede tu turno a un aliado: actúa ya y pega más.'], [
    chip('⚔️', `+${pct(RELAY_DMG_BONUS)}`, 'Daño'),
    chip('⏳', `${RELAY_COOLDOWN} turnos`, 'Recarga'),
  ]);
  rule(C, '⛑️', 'Rescate', ['Levanta a un aliado caído, con Regeneración.', `Si cae todo el grupo, volvéis a la entrada con ${pct(DEFEAT_HP_PCT)} de vida.`], [
    chip('❤️', pct(RESCUE_HP_PCT), 'Vida al volver'),
  ]);

  const D = 'Esquiva';
  rule(D, '💨', 'Esquivar', ['Pulsa cuando el marcador esté en el centro.'], [
    chip('🌟', `-${DODGE_PERFECT_PCT}%`, 'Esquiva perfecta'),
    chip('👍', `-${DODGE_MEDIUM_PCT}%`, 'Esquiva media'),
  ]);
  rule(D, '🧝', 'Triple esquiva del Elfo', ['Tres barras seguidas. Cuentan las perfectas; los fallos no reducen nada.', 'Algunos talentos suman perfectas (máximo 3).'], [
    ...[1, 2, 3].map((n) => chip('🌟', `${n}: -${ELF_DODGE_PCT[n]}%`, `Con ${n} perfectas`)),
  ], { links: ['race:Elf'] });

  const S = 'Estados';
  rule(S, '⏳', 'Turnos de un estado', ['Los iconos bajo la vida dicen los turnos que quedan.', 'Tócalos para leer qué hacen.']);
  rule(S, '🩸', 'Daño por turno', ['Quemadura y Veneno quitan vida al empezar el turno.', 'A los jefes les quitan menos.'], [], { links: ['status:burn', 'status:poison'] });
  rule(S, '💫', 'Perder el turno', ['Aturdido y Congelado hacen perder un turno.', 'Nadie pierde dos turnos seguidos.', 'En jefes y rivales funcionan menos.'], [
    chip('👑', `x${TALENT.controlOnBoss}`, 'Probabilidad en jefes y rivales'),
  ], { links: ['status:stun', 'status:frozen'] });

  const T = 'Talentos';
  rule(T, '🌳', 'Puntos de talento', ['Tu subclase tiene 3 caminos de 3 habilidades.', 'Cada habilidad sube hasta el rango 3.'], [
    chip('⭐', `1 cada ${TALENT.levelStep} niveles`, 'Puntos'),
    chip('🔝', `máx. ${TALENT.cap}`, 'Puntos'),
  ]);
  rule(T, '⚔️', 'Talentos exclusivos', ['Solo un Legendario por árbol.', 'Las marcadas con ⚔️ son pareja: aprendes una de las dos.']);
  rule(T, '♻️', 'Reiniciar talentos', [`Gratis antes del nivel ${TALENT.freeRespecBelow}. Después se paga en la Tienda o a un Maestro.`], [
    chip('🪙', `${respecCost(TALENT.freeRespecBelow)}+ oro`, `Desde el nivel ${TALENT.freeRespecBelow}`),
  ]);
  rule(T, '📜', 'Pergaminos', ['Enseñan una habilidad a cualquier clase. Se usan en la Mochila.', 'No gastan puntos de talento.'], [
    chip('👑', pct(SCROLL_DROP.boss), 'De jefes'),
    chip('🎖️', pct(SCROLL_DROP.captain), 'De capitanes'),
  ], { links: SCROLL_SKILLS.map((s) => `item:${s.id}`) });
  rule(T, '🌱', 'Puntos de habilidad', ['Son aparte de los talentos y se gastan en Habilidades.', '1 cada 2 niveles hasta el 10, luego cada 3.'], [], {
    id: 'rule:puntos-habilidad',
    links: SKILL_TREE.map((n) => `skill:${n.id}`),
  });
  rule(T, '🎓', 'Subclase', ['Eliges una de las tres de tu raza. Abre su árbol de talentos.'], [chip('📈', `Nv. ${SUBCLASS_MIN_LEVEL}`, 'Nivel')]);

  const W = 'Mundo';
  rule(W, '🎮', 'Controles', ['Moverse: clic en el mapa, WASD o Flechas.', 'G abre el Grimorio y M el mapa.', 'Si va lento, pon la Calidad en Baja.']);
  rule(W, '💾', 'Guardar', ['Guardar / Reiniciar crea un código TBD2-.', 'Pégalo en otra partida para recuperar tu personaje.']);
  rule(W, '📜', 'Historia y Misiones', ['J abre Misiones: el capítulo, el paso actual y su recompensa.', 'La historia es de todo el grupo. Cada personaje cobra un paso solo una vez.', 'Un aldeano con ❗ tiene algo que contaros.'], STORY.map((c) => chip('📖', `Capítulo ${c.number}`, c.title)));
  rule(W, '❗', 'Misiones secundarias', [
    'Peticiones de aldeanos, cazas de los tablones y colecciones escondidas en cada mapa.',
    'Se ven en la segunda pestaña de Misiones y las comparte todo el grupo.',
    'Con 📌 eliges hasta 4 para verlas sobre el mapa. L las muestra y las oculta.',
    'Lo escondido solo se ve cuando estás cerca.',
  ], [
    chip('📜', `${VILLAGER_REQUESTS.length}`, 'Peticiones'),
    chip('🐺', `${HUNTS.length}`, 'Cazas'),
    chip('🌰', `${Object.keys(COLLECTIBLE_SETS).length}`, 'Colecciones'),
  ]);
  rule(W, '🔒', 'Caminos cerrados', [
    'El Bosque se abre al hablar con el Anciano y ayudar a Pablito y al Granjero Tomás.',
    'En Solceniza cada escalera pide dos cosas: vencer al capitán (o activar los interruptores) y rescatar a un superviviente.',
    'El cartel del camino y las Misiones dicen lo que falta.',
  ], [chip('🆘', `${SURVIVORS.length}`, 'Supervivientes')]);
  rule(W, '⭐', 'Objetivo y mapa', ['La estrella dorada marca tu próximo objetivo.', 'El mapa se descubre al caminar y se comparte con el grupo.']);
  rule(W, '🔓', 'Botones de combate', [
    `Se abren al subir de nivel. ${COMBAT_GROUP_NAMES.team} sale para todos si alguien tiene nivel ${TEAM_GROUP_EARLY_LEVEL}.`,
  ], (Object.keys(COMBAT_GROUP_UNLOCK) as CombatGroup[]).map((g) => chip('📈', `${COMBAT_GROUP_NAMES[g]} Nv. ${COMBAT_GROUP_UNLOCK[g]}`, 'Nivel')));
  const xp = (icon: string, title: string, fn: (n: number) => number): GuideChip => chip(icon, `${fn(0)} + ${fn(1) - fn(0)}/nv.`, title);
  rule(W, '📈', 'Experiencia', ['Cada cosa da una cantidad fija más un extra por nivel del enemigo o del mundo.', `La misión se completa cada ${QUEST_FIGHTS} combates.`], [
    xp('⚔️', 'Combate normal', XP_REWARD.normal),
    chip('🌟', `x${XP_REWARD.eliteMult}`, 'Élite'),
    xp('🎖️', 'Capitán', XP_REWARD.captain),
    xp('👑', 'Jefe', XP_REWARD.boss),
    xp('📖', 'Evento', XP_REWARD.event),
    xp('📜', 'Paso de la historia', XP_REWARD.mainQuest),
    xp('📌', 'Misión', XP_REWARD.request),
    xp('🔍', 'Lugar secreto', XP_REWARD.secret),
  ]);
  rule(W, '📉', 'Nivel de más', ['Si el grupo supera el nivel del mapa, baja toda la EXP y el oro.', `El mismo evento solo da premio cada ${minutes(EVENT_REPEAT_REWARD_MS)}.`], [
    chip('✖️', `x${OVERLEVEL_REWARD_CUT}`, 'Por cada nivel de más'),
    chip('⬇️', `mín. ${pct(OVERLEVEL_REWARD_MIN)}`, 'Mínimo'),
  ]);
  rule(W, '🏅', 'Títulos y cofres de nivel', [`Cada ${MILESTONE_STEP} niveles ganas un título y un cofre mejor.`],
    PLAYER_TITLES.map((title, i) => {
      const level = (i + 1) * MILESTONE_STEP;
      return chip('🏅', `${level} ${title}`, `Cofre ${RARITY_LABELS[milestoneChest(level) ?? 'comun']}`);
    }));
  rule(W, '🌀', 'Portales', ['Llevan a todo el grupo. Se abren con el tablón de cada mapa.', `Pase de Riesgo: entra a un mundo hasta ${RISK_PASS_MAX_GAP} niveles por encima.`], [
    chip('🪙', `${RISK_PASS_GOLD_PER_LEVEL} oro/nivel`, 'Pase de Riesgo'),
  ]);
  rule(W, '🧭', 'Casillas', ['Combates, eventos, cofres y fuentes vuelven tras un rato.', 'En los eventos votáis juntos una de 3 opciones.', ...(MINIGAMES_ENABLED ? ['Los minijuegos son pruebas rápidas con premio.'] : [])], [
    chip('⚔️', seconds(COMBAT_TILE_COOLDOWN_MS), 'Combate'),
    chip('📖', minutes(EVENT_TILE_COOLDOWN_MS), 'Evento'),
    chip('🧰', seconds(CHEST_RESPAWN_MS), 'Cofre'),
    chip('⛲', seconds(SPRING_COOLDOWN_MS), 'Fuente'),
    chip('💚', pct(SPRING_HEAL_PCT), 'Cura de la Fuente'),
    chip('👑', minutes(BOSS_COOLDOWN_MS), 'Jefe vencido'),
  ]);
  rule(W, '🐺', 'Enemigos a la vista', [
    'Siguen su ruta. Si te ven, te persiguen un rato y luego vuelven.',
    'Si te tocan, empieza el combate. Corres más que ellos.',
    'En la hierba alta no te ven. Pasa el ratón o toca uno para saber quién es.',
  ], [
    chip('👁️', `${PATROL_SIGHT} casillas`, 'Te ven a esta distancia'),
    chip('🏃', `${PATROL_CHASE_SQUARES} casillas`, 'Te persiguen'),
    chip('⏳', minutes(PATROL_RESPAWN_MS), 'Vuelven tras el combate'),
  ]);
  rule(W, '🌙', 'Día y noche', ['El día pasa igual para todo el grupo. Dentro de las casas y cuevas no cambia.', 'De noche se encienden las luces y salen eventos que de día no hay.'], [
    chip('☀️', minutes(DAY_CYCLE_MS * NIGHT_STARTS), 'Con luz'),
    chip('🌙', minutes(DAY_CYCLE_MS * (1 - NIGHT_STARTS)), 'De noche'),
  ]);
  rule(W, '🌦️', 'Clima', ['Lluvia, niebla, hojas, nieve o chispas según el mapa. Puede cambiar.', 'Solo es ambiente: no afecta al combate. En calidad Baja no se ve.']);
  rule(W, '🏘️', 'Aldeas y casas', ['Entra por la puerta iluminada: todo el grupo va contigo. Dentro no hay combates.', 'Acércate a un aldeano y pulsa E o espacio, o tócalo, para hablar.'], [
    chip('🔨', 'Herrero', 'Abre el Taller'),
    chip('💚', `Sanador: ${healerCost(1)}+ oro`, 'Cura toda tu Vida (sube con tu nivel)'),
    chip('🍺', 'Tabernero', 'Rumores de la misión y apuestas'),
    chip('♻️', 'Maestro', 'Reinicia tus talentos'),
    chip('🛒', 'Tienda', 'Compra y vende'),
  ]);
  rule(W, '🌳', 'Decorados', ['Árboles, casas, rocas y tiendas cortan el paso.', 'Si pasas por detrás, su parte alta se vuelve transparente.']);
  rule(W, '🏆', 'Trofeos de jefe', [
    'Vencer a un jefe da su material y los planos de sus 3 trofeos. Fabrícalos en la Herrería.',
    'No ocupan hueco y todos cuentan a la vez. Están en Personaje (Q).',
    'Cada jefe da también un objeto y una Ficha Dorada.',
  ], Object.values(BOSS_SETS).flatMap((s) => [chip('2️⃣', s.two, `${s.name}: 2 piezas`), chip('3️⃣', s.three, `${s.name}: 3 piezas`)]));
  rule(W, '📿', 'Amuletos', [
    'Puedes llevar 3 amuletos distintos a la vez.',
    'Pasivos: siempre funcionan. Activos: un botón en el combate, una vez por combate y sin gastar turno.',
  ], AMULET_SLOTS.map((s, i) => chip('📿', `Hueco ${i + 1}`, `Se abre en el nivel ${s.level}`)));
  for (const [hub, key] of Object.entries(AREA_KEYS)) {
    const have = new Set(room?.keyPieces ?? []);
    // Secret spots are placed per map in the editor (the server sends the counts)
    const counts = room?.secretCounts;
    const spots = counts
      ? Object.entries(counts).filter(([rid]) => areaHub(rid) === hub).reduce((sum, [, n]) => sum + n, 0)
      : SECRET_SPOTS.filter((sp) => areaHub(sp.region) === hub && !sp.piece).length;
    rule(W, '🗝️', key.name, key.pieces.map((p) => `${have.has(p.id) ? '✓' : '○'} ${capital(p.step)}.`), [
      chip('🧩', `${key.pieces.filter((p) => have.has(p.id)).length}/${key.pieces.length}`, 'Fragmentos'),
      chip('🪙', `+${key.reward} oro`, 'Premio para cada uno'),
    ], { line: `Junta ${key.pieces.length} fragmentos para abrir el ${mapName(key.gateArea)}.`, worlds: [hub], links: [`map:${key.gateArea}`] });
    rule(W, '🔍', 'Lugares secretos', ['Parecen hierba y brillan si estás al lado.', 'Dan materiales y además oro, un consumible o un fragmento.'], [
      chip('📍', `${spots} en ${mapName(hub)}`, 'Además del que tiene un fragmento'),
    ], { worlds: [hub] });
  }
  rule(W, '🪤', 'Trampas Trasgas', ['Cada ronda una acción lleva 🪤. Usarla funciona, pero cuesta vida.', 'Nunca está en Defender ni en las pociones, y nunca te mata.'], [
    chip('💔', `-${pct(TRAP_HP_PCT)}`, 'Vida máxima'),
  ], { worlds: ['valderroble'] });
  if (!DISABLED_REGIONS.has(DUNGEON_ENTRY)) {
    rule(W, '🌡️', 'Calor', [
      `Sube al caminar por Solceniza. Desde ${HEAT.hotAt} pierdes Defensa, desde ${HEAT.chokeAt} empiezas quemado y a ${HEAT.max} cada paso duele.`,
      'Baja con Agua fresca, al lado de una fuente o en Roca fría.',
    ], [
      chip('🛡️', `-${pct(HEAT.hotDefLoss)}`, `Defensa con ${HEAT.hotAt} o más`),
      chip('💧', `-${HEAT.water}`, 'Calor que quita Agua fresca'),
      chip('💔', `-${pct(HEAT.stepHpPct)}`, `Vida por paso con ${HEAT.max}`),
    ], { worlds: [DUNGEON_ENTRY] });
    rule(W, '🔥', 'Suelo Ardiente', ['Cada ronda arde el sitio de un enemigo. Se avisa una ronda antes.', 'Atacarlo de cerca te quema. A distancia, no.'], [
      chip('🔥', `+${pct(REGION_FIRE_BURN_BONUS)}`, 'Quemadura del enemigo en el fuego'),
    ], { worlds: [DUNGEON_ENTRY] });
  }
  rule(W, '🔨', 'Taller', [
    'Bruno, en la Herrería: fabrica con materiales, mejora tu equipo o desguázalo.',
    'Lo mejor es un objeto caído y mejorado. Uno fabricado (⚒) tiene el 85% de sus números.',
    'Si pruebas una mezcla que no existe, pierdes la mitad. Si falla una mejora, el objeto se queda igual.',
  ], [
    chip('📘', `${RECIPES.length} recetas`, 'Planos de capitanes, cofres, misiones y Bruno. Algunas son secretas'),
    chip('🔝', `+${forgeCap(room?.visitedRegions)} ahora`, `Límite de mejora (máximo +${FORGE_MAX_LEVEL})`),
    chip('🎯', FORGE_SUCCESS_PCT.map((p) => `${p}%`).join(' '), 'Éxito de cada nivel'),
    chip('🌟', `+${CRAFT.dustBonus}%`, `Éxito por Polvo de estrella (máximo ${CRAFT.dustMax})`),
    chip('🤝', `+${CRAFT.brunoBonus}% cada una`, `Tus mejoras con éxito suben la amistad con Bruno (máximo +${CRAFT.brunoMax}%)`),
    chip('🗡️', `+${pct(FORGE_WEAPON_DMG_PER_LEVEL)}`, 'Daño por nivel (arma)'),
    chip('🛡️', `+${String(FORGE_ARMOR_DEF_PER_LEVEL).replace('.', ',')}`, 'Defensa por nivel (armadura)'),
    chip('📿', `+${FORGE_AMULET_LUCK_PER_LEVEL}`, 'Suerte por nivel (amuleto)'),
  ]);
  rule(W, '💠', 'Elementos y gemas', [
    'En el Taller, infunde un elemento en un arma o una armadura. Cada objeto tiene uno; otro nuevo lo sustituye.',
    'Las gemas van en los huecos del objeto. Al sacar una, se rompe.',
    'Con 3 y con 5 estrellas, el objeto gana un rasgo ✦ al azar.',
  ], [
    ...ELEMENT_LIST.map((e) => chip(e.emoji, e.name, `Arma: ${[...e.procs.map((p) => `${pct(p.chance)} de ${STATUS_DEFS[p.kind].name}`), ...(e.heal ? [`te cura el ${pct(e.heal)} del daño`] : [])].join(', ')}. Armadura: lo resiste. Gema: ${MATERIALS[e.gem].name}`)),
    chip('🕳️', GEAR_RARITIES.filter((r) => ENCHANT.sockets[r]).map((r) => `${RARITY_LABELS[r]} ${ENCHANT.sockets[r]}`).join(' · '), 'Huecos para gemas'),
  ]);
  rule(W, '⛏️', 'Recolectar', ['Hay vetas en la Mina y hierbas en el Bosque y la Aldea.', 'Ponte al lado y pulsa E, o tócalas. Lo que sale es para ti.'], [
    chip('🎒', `${NODE_AMOUNT[0]}-${NODE_AMOUNT[1]}`, 'Materiales cada vez'),
    chip('⏱️', `${NODE_RESPAWN_MS / 60_000} min`, 'Lo que tarda en volver a salir'),
  ]);
  rule(W, '💰', 'Vender', ['Vende lo que no uses en la Tienda.'], GEAR_RARITIES.map((r) => chip('🪙', `${RARITY_LABELS[r]} ${sellPrice(r)}`, 'Oro')));
  rule(W, '🧩', 'Sets', ['Lleva las 3 piezas del mismo set para ganar su bonus.'], Object.values(ITEM_SETS).map((s) => chip('🧩', s.name, s.bonus)));
  rule(W, '🎁', 'Regalos', ['Mochila, Regalar: da objetos u oro a un aliado.'], [
    chip('🪙', GIFT_GOLD_PRESETS.join(' / '), 'Oro rápido'),
    chip('🎒', `${MAX_INVENTORY_SLOTS} huecos`, 'Mochila'),
    chip('👥', `${MAX_PLAYERS} jugadores`, 'Máximo por sala'),
  ]);
  rule(W, '🐣', 'Aprendiz', ['Si vas por detrás del grupo, ganas más EXP, pegas más y recibes menos.'], [
    chip('📈', `${APRENDIZ_MIN_GAP}+ niveles`, 'Por detrás para ser Aprendiz'),
    chip('⚔️', `+${pct(APRENDIZ_DMG_PER_LEVEL)}/nivel`, 'Daño por nivel de diferencia'),
    ...CATCHUP_XP_MULTS.map((r) => chip('⭐', `${r.behind}+ nv.: x${r.mult}`, 'EXP')),
  ]);
  rule(W, '🎰', 'Slot machine', ['Retén rodillos y vuelve a girar el resto.', 'El Bote crece con cada tirada y es de todos.', `Tras ${SLOT_PITY_SPINS} tiradas sin premio gordo, el siguiente es seguro.`], [
    chip('🪙', `${slotCost(1)}+ oro`, 'Tirada (sube con tu nivel)'),
    chip('🏦', SLOT_BOTE_START, 'Bote inicial'),
    chip('📈', pct(SLOT_BOTE_SHARE), 'De cada tirada va al Bote'),
    chip('🔥', `${SLOT_FEVER_AFTER} sin premio`, 'Fever: salen más Monedas'),
    chip('🎟️', 'Ficha Dorada', 'Tirada gratis'),
  ]);
  rule(W, '🍺', 'Taberna', ['Apuesta oro y prueba tu suerte.'], [
    chip('🎲', `${TAVERN_WIN_MIN}-11: x${TAVERN_WIN_MULT}`, 'Premio'),
    chip('🎲', `12: x${TAVERN_JACKPOT_MULT}`, 'Premio gordo'),
    chip('⏳', `${TAVERN_MAX_PLAYS} cada ${minutes(TAVERN_WINDOW_MS)}`, 'Tiradas'),
  ]);
}

/** Lower case, no accents: "Dragón" is found with "dragon". */
export function plain(text: string): string {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

export function cardSearchText(c: GuideCard): string {
  // A hidden card only knows what it shows
  return plain([c.name, c.line, ...(c.hidden ? [] : [...c.lines, c.group, ...c.chips.map((x) => x.text)])].join(' '));
}

export const esc = escapeHtml;
