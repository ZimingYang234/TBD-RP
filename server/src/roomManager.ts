import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {
  DUNGEON_ENTRY,
  DUNGEON_FLOORS,
  HEAT,
  dungeonLock,
  heatDefense,
  heatLevel,
  isRangedAction,
  playerRow,
  enemyRow,
  type BuildIndex,
  type CombatBuild,
  type CombatRow,
  monsterKeyRegion,
  ATK_PER_LEVEL,
  DISABLED_REGIONS,
  MINIGAMES_ENABLED,
  DUO_BAR_MAX,
  DUO_GAIN_HIT,
  DUO_GAIN_PERFECT_DODGE,
  DUO_MULT,
  DUO_MULT_FIGHTER_ROGUE,
  DUO_MULT_FIGHTER_WIZARD_ALL,
  DUO_MULT_SAME_CLASS,
  DUO_PROMPT_MS,
  DUO_STATUS_CONSUME_BONUS,
  RELAY_COOLDOWN,
  RELAY_DMG_BONUS,
  RESCUE_HP_PCT,
  ATTACK_CRIT_MIN,
  ATTACK_MISS_MAX,
  BOSS_AREA_MULT,
  BOSS_GOLD_MULT,
  BOSS_PHASE2_AT,
  BOSS_PHASE2_DMG_MULT,
  DRAGON_HEAT,
  TELL_INFO,
  rowIn,
  DRAGON_SPRING_COOL,
  DOOM_CUT,
  DOOM_HP_PCT,
  SMASH_MULT,
  bossPhasesAt,
  bossRage,
  TELL_BLESSING_REGEN_TURNS,
  TELL_BURROW_DEFENDED_MULT,
  TELL_BURROW_MULT,
  TELL_GUST_MULT,
  TELL_GUST_SLOW_TURNS,
  TELL_MAGMA_HEAT,
  TELL_OATH_MULT,
  TELL_SMOKE_MULT,
  TELL_SMOKE_WEAK_TURNS,
  TELL_STRIKE_MULT,
  TELL_SWELL_MULT,
  TELL_VENOM_MULT,
  BOSS_WIN_HEAL_FLOOR,
  CLASS_DAMAGE_MOD,
  CRIT_MULTIPLIER,
  DEFEAT_HP_PCT,
  DEFEND_DAMAGE_MULT,
  DEF_LEVEL_STEP,
  DMG_MAXHP_PCT,
  DMG_PER_ATK,
  DODGE_MEDIUM_PCT,
  ELF_DODGE_PCT,
  ELF_LUCK_BONUS,
  ENEMY_HIT_MAX,
  ENEMY_HIT_MIN,
  FREE_POTIONS_PER_FIGHT,
  NIGHT_EVENT_CHANCE,
  hasSky,
  isTime,
  HEAVY_EVERY,
  HEAVY_MULT,
  BOSS_CHARGE_CANCEL_PCT,
  BOSS_CHARGE_EVERY,
  BOSS_CHARGE_MULT,
  BOSS_FREEZE_EVERY,
  BOSS_GOLD_STEAL_PCT,
  BOSS_MECHANICS,
  BOSS_MIRROR_PCT,
  BOSS_REGROW_PCT,
  BOSS_ARMOR_CUT,
  BOSS_SKILL_BLOCK_TURNS,
  BOSS_WAVE_DEFEND_MULT,
  BOSS_WAVE_EVERY,
  BOSS_WAVE_MULT,
  ELITE_CURSE_TURNS,
  ELITE_EXPLODE_MULT,
  ELITE_PROTECT_PCT,
  ELITE_THORNS_PCT,
  ELITE_TRAITS,
  WEAKNESS_DMG_BONUS,
  WEAKNESS_HP_BONUS,
  ELITE_VAMP_PCT,
  ENEMY_SPECIAL_LABELS,
  HP_PER_LEVEL,
  HUMAN_XP_MULT,
  TEST_BOOST,
  hitBase,
  BOMB_POWER,
  LUCK_CHANCE,
  LUCK_FAIL_HP_PCT,
  LUCK_PER_POINT,
  RACE_BASE_STATS,
  SAVE_CODE_PREFIX,
  COLLECTION_ITEM_IDS,
  SUBCLASS_MIN_LEVEL,
  COLLECTION_REWARDS,
  DISCOVER_BOSS_PREFIX,
  DISCOVER_COMBO_PREFIX,
  DISCOVER_ELITE_PREFIX,
  comboById,
  chainReady,
  chainedRank,
  collectionItemsFound,
  collectionStepsReached,
  SAVE_VERSION,
  SKILL_COOLDOWNS,
  SKILL_PIERCE_MULT,
  SKILL_QTE_BONUS_PER_POINT,
  SKILL_SAFE_MULT,
  SPECIAL_MULT,
  SPRING_COOLDOWN_MS,
  SPRING_HEAL_PCT,
  STATUS_DEFS,
  STATUS_TUNING,
  losesTurn,
  STATUS_TURNS,
  TAVERN_JACKPOT_MULT,
  TAVERN_WIN_MIN,
  TAVERN_WIN_MULT,
  XP_REWARD,
  fightXp,
  chestXp,
  clampSavedXp,
  milestoneChest,
  titleForLevel,
  titlesFor,
  FORMATION_HEAL_EVERY,
  FORMATION_HEAL_PCT,
  FORMATION_ROLES,
  FORMATION_TIRADOR_DMG,
  FORMATION_TIRADOR_HP,
  SUPPORT_MIN_PLAYERS,
  TRIO_MIN_PLAYERS,
  TRIO_MULT,
  TRIO_SPLASH_MULT,
  type FormationRole,
  type GiftReceivedPayload,
  CHEST_LEGENDARY_GOLD,
  dropOddsForTier,
  EXCLUSIVE_BY_REGION,
  EXCLUSIVE_DROP_CHANCE,
  EXCLUSIVE_ELITE_DROP_CHANCE,
  overlevelMult,
  BALANCE_VERSION,
  BOSS_COOLDOWN_MS,
  EVENT_REPEAT_REWARD_MS,
  QUEST_FIGHTS,
  RARO_CAP_MAX_TIER,
  REBALANCE_MAX_FORGE,
  REBALANCE_MAX_LEVEL,
  WORLD_LEVELS,
  countdown,
  healerCost,
  isNextTo,
  npcEmoji,
  NPC_SERVICE_RANGE,
  NPC_STEP_CHANCE,
  NPC_WAIT_NEAR_MS,
  NPC_WAIT_TALK_MS,
  type NpcDialoguePayload,
  type NpcSpot,
  type PatrolSpot,
  PATROL_AUTO_ROUTE,
  PATROL_CALM_MS,
  PATROL_IDLE_MS,
  PATROL_RESPAWN_MS,
  PATROL_SIGHT,
  HIDING_DECOR,
  ELITE_CHANCE_BY_TIER,
  ENEMY_COUNT_BY_PARTY,
  partyFactor,
  forgeCap,
  highestTier,
  RISK_PASS_BLOCKED_REGIONS,
  RISK_PASS_GOLD_PER_LEVEL,
  RISK_PASS_MAX_GAP,
  RISK_PASS_MIN_LEVEL,
  type RiskPassPrompt,
  FORGE_MAX_LEVEL,
  forgeBonusMult,
  forgeCostFor,
  forgeSuccessFor,
  RACE_SKILL,
  RACE_TUNING,
  NORMAL_DROP_CHANCE,
  curseLiftCost,
  forgeCost,
  gearPool,
  BAD_STATUSES,
  ROW_INFO,
  TRAIT,
  BOSS_SETS,
  EQUIP_SLOTS,
  GEAR_BASE,
  OLD_EXCLUSIVO,
  activeAmulet,
  amuletKey,
  attackMana,
  hasBossSet,
  isRetired,
  setPiecesOf,
  slotField,
  slotFor,
  slotKind,
  slotLevel,
  wornIds,
  wornIn,
  wornSlot,
  isHidden,
  isGear,
  sellPrice,
  type EquipSlot,
  type LootDrop,
  type LogEntry,
  damageReduction,
  luckStreakMultiplier,
  normalFightGold,
  potionHeal,
  type SkillCooldownKey,
  BOSS_KEY_BY_REGION,
  AREA_KEYS,
  AREA_CAPTAINS,
  BOSS_AREA_BY_HUB,
  REGION_ENEMIES,
  TELL_AIM_MULT,
  TELL_BOMB_MULT,
  TRAP_HP_PCT,
  TRAP_LABELS,
  areaHub,
  enemyDiscoverId,
  grukAddCap,
  trapOfAction,
  CHEST_RESPAWN_MS,
  COMBAT_TILE_COOLDOWN_MS,
  EVENT_TILE_COOLDOWN_MS,
  ITEMS_BY_ID,
  MYTHICS,
  MYTHICS_ENABLED,
  BATTLE_ITEMS,
  BOMB_MAXHP_PCT,
  CRAFT,
  FORGE_VERSION,
  RECIPES_BY_ID,
  baseItemId,
  canCraftItem,
  cleanMaterials,
  cleanRecipes,
  craftResult,
  ELEMENTS,
  ENCHANT,
  GEAR_TRAITS_BY_ID,
  MATERIALS,
  NODE_RESPAWN_MS,
  armorElements,
  canInfuse,
  cleanItemMods,
  infuseCost,
  isGemId,
  modStats,
  type ElementId,
  type ItemDef,
  type ItemMods,
  type MaterialId,
  forgeStat,
  hasMaterials,
  isItemAction,
  itemActionId,
  materialEntries,
  materialOfItem,
  materialsText,
  recipeOf,
  sumMaterials,
  upgradeMaterials,
  type CraftGain,
  type ItemAction,
  type Materials,
  slotCost,
  SLOT_SYMBOLS,
  SLOT_BOTE_START,
  SLOT_BOTE_SHARE,
  SLOT_PITY_SPINS,
  SLOT_FEVER_AFTER,
  SLOT_HOLD_MS,
  SLOT_BOOST_CODE,
  SLOT_BOOST_JACKPOT_PCT,
  SLOT_PAIR_MULT,
  SLOT_MONEDA3_MULT,
  SLOT_POTION3_HEAL,
  MAX_INVENTORY_SLOTS,
  MAX_PLAYERS,
  MINIGAME_COOLDOWN_MS,
  MOVE_BURST_STEPS,
  MOVE_COOLDOWN_MS,
  PLAYER_CLASSES,
  RACES,
  SUBCLASSES,
  PORTAL_COOLDOWN_MS,
  RARITY_LABELS,
  ROOM_CODE_LENGTH,
  SHOP_ITEMS,
  SKILL_TREE,
  STARTING_GOLD,
  TAVERN_MAX_PLAYS,
  TAVERN_WINDOW_MS,
  skillPointOnLevel,
  COMBAT_GROUP_NAMES,
  COMBAT_GROUP_UNLOCK,
  xpForNextLevel,
  portalKey,
  portalNeedsRoad,
  questBoardSpot,
  roadTaskTarget,
  type ActiveEventState,
  type BoardTaskState,
  type QuestBoardPayload,
  type PortalDef,
  type DialogueLine,
  type RegionMap,
  GROUND_CHARS,
  decorBlocked,
  BRAZIER_LIT,
  LAVA,
  braziersBy,
  isOpenGround,
  isRock,
  isSolid,
  type TileType,
  type BlueCreatureState,
  type CombatEndedPayload,
  type CombatGroup,
  type LevelUpPayload,
  type MilestoneReward,
  type BossBigMove,
  type BossMechanic,
  type CombatEnemy,
  type EliteTrait,
  type CombatState,
  type DuoRequestState,
  type CombatTurnEntry,
  type DiceRollBreakdown,
  type Direction,
  type EventOutcomePayload,
  type EventSource,
  type EventTriggerType,
  type ItemRarity,
  type MythicId,
  type SlotSymbol,
  type SlotPrize,
  type SlotSpinPayload,
  type PlayerClass,
  type PlayerState,
  type Race,
  type SubclassId,
  type PublicPlayerState,
  type PublicRoomState,
  type QuestState,
  type RoamingMonster,
  type RoomPhase,
  type SecretQuestionState,
  type SkillNodeId,
  type TavernResultPayload,
  type DamageReductionInfo,
  LOADOUT_MAX,
  MANA,
  MANA_PER_CD_TURN,
  manaCost,
  manaOf,
  missingMana,
  usesMana,
  BUILD_NAME_MAX,
  buildsOf,
  SCROLL_DROP,
  SCROLL_RARITY_WEIGHTS,
  SCROLL_SKILLS,
  TALENT,
  TREE_SKILLS_BY_ID,
  cleanScrolls,
  cleanTalents,
  CUTSCENES,
  CUTSCENE_MAX_MS,
  defaultLoadout,
  isTreeAction,
  onceKey,
  learnedActions,
  needsSlot,
  respecCost,
  skillActionInfo,
  skillRank,
  talentError,
  talentPointsTotal,
  treeActionId,
  type StatusKind,
  type TreeAction,
} from '@tbd/shared';
import { generateEventForParty, pickNightEvent, type DmEvent } from './aiDm.js';
import { damageSpread, rollD20, rollDie } from './dice.js';
import * as traits from './traits.js';
import * as regionTraits from './regionTraits.js';
import * as guide from './combatGuide.js';
import * as party from './party.js';
import * as roles from './roles.js';
import * as tells from './goblinTells.js';
import * as statuses from './statuses.js';
import * as treeSkills from './treeSkills.js';
import * as crafting from './crafting.js';
import {
  spawnBlueCreatureEnemy,
  spawnBossForRegion,
  spawnCaptainFight,
  spawnHuntFight,
  poolPicker,
  spawnEnemiesForParty,
  spawnFromTemplates,
  spawnGoblinAdd,
  type WorldSpawn,
} from './enemies.js';
import {
  REGIONS,
  enemyRegionFor,
  worldInfo,
  STARTING_REGION_ID,
  findChestAt,
  findPortalAt,
  findWalkableNearby,
  reachableSquare,
  getRegion,
  BIG_MAP_REGIONS,
  BIG_MAP_SCALE,
  isFreeGround,
  isTileWalkable,
  regionHasFights,
  spawnBlueCreature,
  roamingCount,
  getMapContent,
  SECRET_COUNTS,
  MAP_ENEMY_NAMES,
} from './worldMap.js';
import { randomRoute, resetPatrol, tickPatrol, type Patrol, type Prey, type Square } from './patrols.js';
import { ENEMY_TEMPLATES, findEventById, pickWeighted, type MapNpc, type MapTrigger } from './mapContent.js';
import { activeWindow, entryLabel, loadSchedule, nextStart, type TimedEntry } from './gmSchedule.js';
import {
  BOSS_MECHANIC_BY_REGION,
  GM_ELITE_PCT_MAX,
  GM_EVENT_MAX_MINUTES,
  GM_EVENT_MIN_MINUTES,
  GM_EVENT_NAMES,
  GM_INVASION_MAX,
  GM_REWARD_MULT,
  GM_TREASURE_MAX,
  REGION_BOSSES as GM_REGION_BOSSES,
  REGION_ENEMIES as GM_REGION_ENEMIES,
  REGION_INFO as GM_REGION_INFO,
  type GmBossMarker,
  type GmCatalog,
  type GmChest,
  type GmEventKind,
  type GmEventPublic,
  type GmStartEventPayload,
  decodeFog,
  STORY,
  STORY_ITEMS,
  STORY_STEP_IDS,
  storyNow,
  COLLECTIBLE_SETS,
  HUNTS,
  HUNT_PATROL,
  QUEST_RESPAWN_MS,
  npcIsHere,
  skippedSteps,
  survivorOf,
  SURVIVORS,
  CAMP_MAP,
  trappedNpc,
  type Survivor,
  type QuestSpawn,
  SIDE_IDS,
  VILLAGER_REQUESTS,
  GOAL_CHANCE,
  GOAL_SURVIVE_HP,
  GOAL_SURVIVE_ROUNDS,
  GOAL_VILLAGERS,
  GOAL_VILLAGER_AIM,
  GOAL_VILLAGER_GUARD,
  GOAL_VILLAGER_HITS,
  GOAL_VILLAGER_ID,
  GOAL_XP_BONUS,
  TELL_BITE_MULT,
  TELL_BITE_REGEN_TURNS,
  TELL_CHARGE_BREAK,
  TELL_CHARGE_MULT,
  TELL_FURY_TURNS,
  TELL_LOB_MULT,
  TELL_LOB_SELF,
  TELL_SHADOW_MULT,
  TELL_SHADOW_WEAK_TURNS,
  TELL_WEB_MULT,
  TELL_WEB_SLOW_TURNS,
  isGoblin,
  emptySide,
  enemyArt,
  mapLabel,
  requestEnd,
  requestStatus,
  rewardText,
  type CombatGoal,
  type HuntDef,
  type DecorPiece,
  type HeatNews,
  type PublicSide,
  type SideReward,
  type SideSpot,
  type SideState,
  type VillagerRequest,
  storyStepDone,
  type StoryBeat,
  type StoryState,
  type StoryStep,
  encodeFog,
  revealFog,
} from '@tbd/shared';

/** Phase 19: one live or timed event running in a room (memory only, never saved). */
interface GmRun {
  id: string;
  kind: GmEventKind;
  source: 'live' | 'timed';
  label: string;
  endsAt: number;
  /** Invasión / tesoro: how many are left (beaten or opened ones do not come back). */
  remaining: number;
  elitePct?: number;
  rarity?: ItemRarity;
  bossRegion?: string;
  /** Map where its monsters, chests or boss are now. */
  spawnedOn?: string;
  ended?: boolean;
}

interface RoomGm {
  runs: GmRun[];
  invaders: Array<RoamingMonster & { runId: string; regionId: string }>;
  chests: Array<GmChest & { runId: string; regionId: string }>;
  boss: (GmBossMarker & { runId: string; regionId: string }) | null;
}
const CHEST_RARITIES_GM: ItemRarity[] = ['comun', 'raro', 'epico', 'legendario'];

export interface GmTickResult {
  code: string;
  banners: Array<{ text: string; kind: 'start' | 'end' }>;
}

/** Phase 18: tiles a trigger "switch" can turn a square into. */
const SWITCH_CHAR_TILE: Record<string, TileType> = {
  '#': 'wall',
  '.': 'grass',
  ',': 'path',
  '~': 'water',
  X: 'grass',
  ...GROUND_CHARS,
};

/** What an action answers: the room, and what the feed says about it. */
type Answer = { room: InternalRoom; notice?: LogEntry } | { error: string };

/** Phase 37: what the workshop answers. */
interface WorkshopOutcome {
  room: InternalRoom;
  ok: boolean;
  text: string;
  itemId?: string;
}

/** Crafted amulets give tenths of Suerte: no 1.7000000000000002. */
/** Kind and rarity of a piece of equipment, for the marks a save can have. */
const gearById = (id: string): ItemDef | undefined => (Object.hasOwn(ITEMS_BY_ID, id) && isGear(ITEMS_BY_ID[id]) ? ITEMS_BY_ID[id] : undefined);

const roundLuck = (luck: number): number => Math.max(0, Math.round(luck * 100) / 100);

/** Phase 18: what a trigger did when a player stepped on it. */
/** Hash of the code that makes one character strong to try things (TEST_BOOST). */
const TEST_CODE_SHA256 = 'eab577d5421f6de4d3ab38b945764f2a0b28bfca556765cc2fc5fdbb01db5562';

interface TriggerResult {
  dialogue?: DialogueLine[];
  log: LogEntry[];
  bubble?: string;
  fight?: { enemies: string[]; elite?: boolean };
  event?: DmEvent;
  changed: boolean;
}

export interface InternalActiveEvent {
  event: DmEvent;
  votes: Record<string, string>;
  triggeredByName: string;
  triggerType: EventTriggerType;
  source: EventSource;
  startedAt: number;
  tileKey?: string;
}

export interface InternalRoom {
  /** Save format version. Rooms without v: 2 are ignored when loading. */
  v?: number;
  code: string;
  hostId: string;
  phase: RoomPhase;
  regionId: string;
  players: PlayerState[];
  createdAt: number;
  activeInternalEvent: InternalActiveEvent | null;
  combat: CombatState | null;
  quest: QuestState | null;
  bossKeys: string[];
  monsterKeys: Record<string, number>;
  blueCreature?: BlueCreatureState | null;
  secretRoomUnlocked?: boolean;
  sanctumKey?: boolean;
  celestialDefeated?: number;
  visitedRegions: string[];
  unlockedPortals: string[];
  boardTasks: BoardTaskState[];
  /** Phase 6: destination worlds opened early with a Pase de Riesgo (paid once per room). */
  riskPasses?: string[];
  recentEventIds?: string[];
  /** Phase 10: shared slot machine jackpot (starts at 200). */
  slotBote?: number;
  /** Phase 13: area key pieces of the room ("valderroble:bosque"). */
  keyPieces?: string[];
  /** Phase 13: hidden secret spots already found. */
  secretSpotsFound?: string[];
  /** Phase 24B: explored squares of each map (regionId -> bitmask, see shared fog.ts). */
  explored?: Record<string, string>;
  /** Phase 16/17: 2 = Valderroble maps saved on the 40x30 grid, 4 = 80x60 (missing = old 20x15 save). */
  mapScale?: number;
  /** Phase 18: "once" triggers already used ("regionId:triggerId"). */
  triggersFired?: string[];
  /** Phase 18: squares changed by "switch" triggers: regionId -> "x,y" -> tile char. */
  switchedTiles?: Record<string, Record<string, string>>;
  /** Phase 21B: event id -> when it last paid EXP or gold to the room. */
  eventPaidAt?: Record<string, number>;
  /** Phase 21B: boss region -> when the room can fight it again. */
  bossReadyAt?: Record<string, number>;
  /** Phase 21B: boss regions the room has beaten (the first win guarantees the legendary). */
  bossesBeaten?: string[];
  /** Phase 35: floors whose stairs down are open (map ids). */
  openStairs?: string[];
  /** Phase 51: floors whose captain or switches are done (the survivor may still be missing). */
  floorsBeaten?: string[];
  /** Phase 35: switches pressed to open stairs ("map:triggerId"). */
  floorSwitches?: string[];
  /** Phase 42: triggers that lit their braziers ("map:triggerId"). */
  litBraziers?: string[];
  /** Phase 35: floors whose shortcut stone was found (map ids). */
  shortcuts?: string[];
  /** Phase 38: veins and plants already gathered ("map:node") and when they are back. */
  nodesBackAt?: Record<string, number>;
  /** Phase 31: main story progress (missing = not started). */
  story?: StoryState;
  /** Phase 32: villager requests, hunts and collectibles (missing = none yet). */
  side?: SideState;
}

/** Phase 10: a spin waiting for Retener (never saved). */
interface SlotPending {
  roomCode: string;
  reels: SlotSymbol[];
  bet: number;
  ficha: boolean;
  fever: boolean;
  forced: boolean;
  timer: NodeJS.Timeout;
}

/** Phase 6: elites in tiers 4-5 have two traits. */
function hasElite(enemy: CombatEnemy, trait: EliteTrait): boolean {
  return enemy.elite === trait || enemy.elite2 === trait;
}

/** Phase 35: a place where patrols cannot go. */
function inSafeZone(map: RegionMap, x: number, y: number): boolean {
  return Boolean(map.safeZones?.some((z) => x >= z.x && y >= z.y && x < z.x + z.w && y < z.y + z.h));
}

/** Text ids of a saved list. */
function cleanIds(list: unknown): string[] {
  return Array.isArray(list) ? [...new Set(list.filter((x): x is string => typeof x === 'string'))] : [];
}

/** The squares exactly r steps away (up, down, left and right). */
function ringAround(x: number, y: number, r: number): Array<{ x: number; y: number }> {
  if (r === 0) return [{ x, y }];
  const out: Array<{ x: number; y: number }> = [];
  for (let i = 0; i < r; i++) out.push({ x: x + i, y: y - r + i }, { x: x + r - i, y: y + i }, { x: x - i, y: y + r - i }, { x: x - r + i, y: y - i });
  return out;
}

/** Phase 31: only steps that exist. */
function cleanStoryIds(raw: unknown): string[] {
  return Array.isArray(raw) ? [...new Set(raw.filter((x): x is string => typeof x === 'string' && STORY_STEP_IDS.has(x)))] : [];
}

/** Phase 32: only side quests that exist. */
/** Phase 52: pieces of the boss sets. */
function cleanTrophies(raw: unknown): string[] {
  const all = Object.values(BOSS_SETS).flatMap((s) => s.pieces);
  return Array.isArray(raw) ? all.filter((id) => raw.includes(id)) : [];
}

function cleanSideIds(raw: unknown): string[] {
  return Array.isArray(raw) ? [...new Set(raw.filter((x): x is string => typeof x === 'string' && SIDE_IDS.has(x)))] : [];
}

function cleanSide(raw: Partial<SideState>): SideState {
  const active = raw.active && typeof raw.active === 'object' ? raw.active : {};
  return {
    active: Object.fromEntries(Object.entries(active).filter(([id]) => SIDE_IDS.has(id)).map(([id, n]) => [id, Math.max(0, Math.floor(Number(n) || 0))])),
    done: cleanSideIds(raw.done),
    found: Array.isArray(raw.found) ? [...new Set(raw.found.filter((x) => typeof x === 'string'))] : [],
  };
}

const huntOfPatrol = (patrolId: string): HuntDef | undefined =>
  patrolId.startsWith(HUNT_PATROL) ? HUNTS.find((h) => h.id === patrolId.slice(HUNT_PATROL.length)) : undefined;

/** A villager on the map of a room. Phase 51: `way`, the squares left for a survivor that walks away. */
type NpcOnMap = NpcSpot & { waitUntil: number; near: boolean; way?: Array<{ x: number; y: number }> };
/** Squares from every player where a survivor that walks away is no longer drawn. */
const NPC_OUT_OF_SIGHT = 16;

/** Phase 51: the enemies of a request that is open: "req:<id>:<which>". */
const REQUEST_PATROL = 'req:';
const requestOfPatrol = (patrolId: string): VillagerRequest | undefined =>
  patrolId.startsWith(REQUEST_PATROL) ? VILLAGER_REQUESTS.find((q) => q.id === patrolId.split(':')[1]) : undefined;

interface SocketBinding {
  roomCode: string;
  playerId: string;
}

export type MoveOutcome =
  /** Phase 28: a villager stands there; the client is told where the player still is. */
  | { type: 'npc_blocked'; room: InternalRoom; player: PlayerState }
  | {
      type: 'moved';
      room: InternalRoom;
      player: PlayerState;
      steppedOnEventTile: boolean;
      steppedOnCombatTile: boolean;
      isBossCombatTile: boolean;
      steppedOnShopTile: boolean;
      steppedOnMinigameTile: boolean;
      steppedOnSecretQuestionTile: boolean;
      steppedOnSlotTile: boolean;
      questBoard: QuestBoardPayload | null;
      secretPortalPrompt: {
        hasFinalKey: boolean;
        hasSanctumKey: boolean;
        celestialDefeated: number;
      } | null;
      hitBlueCreature: boolean;
      /** Phase 6: confirm card for a level-locked portal. */
      riskPassPrompt?: RiskPassPrompt | null;
      log: LogEntry[];
      /** Phase 43: small text over the square, only for who stepped on it. */
      bubble?: string;
      openedChest: {
        playerId: string;
        playerName: string;
        rarity: ItemRarity;
        gold: number;
        xp: number;
        itemId?: string;
        itemName?: string;
        inventoryFull?: boolean;
      } | null;
      tileX: number;
      tileY: number;
      /** Phase 18: a trigger under the player. */
      dialogue?: DialogueLine[];
      triggerFight?: { enemies: string[]; elite?: boolean };
      triggerEvent?: DmEvent;
      stateChanged?: boolean;
      /** Phase 19: an invasion monster or the boss assault marker under the player. */
      gmFight?: { eliteChance?: number; bossRegion?: string; bossEventId?: string };
      /** Phase 29: a visible enemy under the player. */
      patrolId?: string;
    }
  | {
      type: 'teleported';
      room: InternalRoom;
      /** Phase 28: through the door of a house. */
      entered?: boolean;
      left?: boolean;
      fromRegionName: string;
      toRegionName: string;
      triggeredByName: string;
    }
  | {
      type: 'portal_blocked';
      room: InternalRoom;
      player: PlayerState;
      message: string;
      bubble: string;
      tileX: number;
      tileY: number;
    };

export type VoteOutcome =
  | { type: 'updated'; room: InternalRoom; activeEvent: ActiveEventState }
  | { type: 'resolved'; outcome: EventOutcomePayload };

export type CombatStepOutcome =
  | { type: 'updated'; room: InternalRoom; roll: DiceRollBreakdown }
  | { type: 'ended'; outcome: CombatEndedPayload };

const QUEST_ROTATION: Omit<QuestState, 'progress'>[] = [
  {
    id: 'quest-combat',
    title: 'Cazador de Monstruos',
    type: 'combat',
    target: QUEST_FIGHTS,
    rewardGold: 50,
    rewardXp: 60,
  },
  {
    id: 'quest-portal',
    title: 'Viajero de Reinos',
    type: 'combat',
    target: QUEST_FIGHTS,
    rewardGold: 45,
    rewardXp: 55,
  },
  {
    id: 'quest-event',
    title: 'Explorador Curioso',
    type: 'combat',
    target: QUEST_FIGHTS,
    rewardGold: 45,
    rewardXp: 55,
  },
];

function createQuestByIndex(idx: number): QuestState {
  const tpl = QUEST_ROTATION[idx % QUEST_ROTATION.length];
  return { ...tpl, progress: 0 };
}

/** Phase 21B: skill tree nodes that change stats when learned. */
const SKILL_NODE_STATS: Partial<Record<SkillNodeId, { atk?: number; def?: number; hp?: number; luck?: number }>> = {
  martial_1: { atk: 2 },
  martial_3: { atk: 3 },
  guard_1: { def: 2, hp: 4 },
  guard_3: { def: 3, hp: 6 },
  focus_1: { atk: 1, luck: 3 },
  focus_3: { luck: 4 },
};

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const BOSS_AREA_TOKEN = '__area__';

/** Phase 20: a level-up waiting to be sent to its player. */
export interface LevelUpNotice {
  code: string;
  playerId: string;
  playerName: string;
  payload: LevelUpPayload;
}

interface EnemyAttackPlan {
  enemyId: string;
  targetId: string;
  dodgeReduction: number;
  /** Phase 15: only a full perfect dodge (3/3 for an Elfo) feeds perfect-dodge effects. */
  perfectDodge?: boolean;
  /** Phase 15: Elfo triple dodge result (perfects 0-3), for the damage note. */
  elfPerfects?: number;
  /** Phase 15: the target already sent its dodge for this attack. */
  dodgeSent?: boolean;
  heavy: boolean;
  area: boolean;
  /** First attack of this enemy's turn (statuses tick, Raphael heals). */
  turnStart: boolean;
  /** Phase 4 boss move that replaces this turn's attacks. */
  special?: 'charging' | 'breath' | 'wave' | BossBigMove;
  /** Phase 33: against the villager of the goal. */
  villager?: boolean;
}

/** Phase 48B: lists of combat actions and builds from a save. */
function cleanActions(raw: unknown, max = 100): string[] | undefined {
  return Array.isArray(raw) ? raw.filter((x): x is string => typeof x === 'string').slice(0, max) : undefined;
}
function cleanBuild(raw: unknown): CombatBuild | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const b = raw as Record<string, unknown>;
  return { loadout: cleanActions(b.loadout, LOADOUT_MAX) ?? [], loadoutKnown: cleanActions(b.loadoutKnown), row: b.row === 'front' || b.row === 'back' ? b.row : undefined };
}
function cleanBuildNames(raw: unknown): [string, string] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const name = (x: unknown): string => (typeof x === 'string' ? [...x.replace(/[\p{C}<>]/gu, '').trim()].slice(0, BUILD_NAME_MAX).join('').trim() : '');
  return [name(raw[0]), name(raw[1])];
}

export class RoomManager {
  private rooms = new Map<string, InternalRoom>();
  /** Rooms saved before v: 2. Not loaded, but written back so the file keeps them. */
  private legacyRooms: unknown[] = [];
  private socketToBinding = new Map<string, SocketBinding>();
  private lastMoveAt = new Map<string, number>();
  /** When each player's step allowance is full again (see takeStep). */
  private stepsFullAt = new Map<string, number>();
  private lastPortalAt = new Map<string, number>();
  private eventTileCooldowns = new Map<string, number>();
  private combatTileCooldowns = new Map<string, number>();
  private chestTileCooldowns = new Map<string, number>();
  private minigameCooldowns = new Map<string, number>();
  private springCooldowns = new Map<string, number>();
  private surpriseCooldowns = new Map<string, number>();
  private secretPortalCooldowns = new Map<string, number>();
  private boardCooldowns = new Map<string, number>();
  private pendingEventRooms = new Set<string>();
  private pendingEnemyTarget = new Map<string, EnemyAttackPlan>();
  /** Phase 8: Aprendiz players last seen per room (id -> level), never saved. */
  private aprendizSeen = new Map<string, Map<string, number>>();
  private roomNotices: Array<LogEntry & { code: string }> = [];
  /** Phase 20: level-ups not sent yet (never saved). */
  private levelUps: LevelUpNotice[] = [];
  /** Phase 10: pending slot spins and items waiting for sell/swap, by player id. */
  private slotPending = new Map<string, SlotPending>();
  private slotPendingItem = new Map<string, { roomCode: string; itemId: string }>();
  /** Phase 10: called when a pending spin is paid after 20 s without an answer. */
  public onSlotAutoPaid: ((roomCode: string, playerId: string, payload: SlotSpinPayload) => void) | null = null;
  private saveTimer: NodeJS.Timeout | null = null;
  /** Phase 19: GM events per room (never saved) and the timed events of schedule.json. */
  private gm = new Map<string, RoomGm>();
  private schedule: TimedEntry[] = loadSchedule();
  private readonly storePath: string;
  private readonly secretQuestionPath: string;
  private secretQuestion: SecretQuestionState = {
    question: '¿Cuál es la carta Pokémon que más vale que tiene Ziming?',
    options: ['a) Bulbasaur', 'b) Leafeon', 'c) Mew'],
    correctIndex: 1,
    authorName: 'Ziming',
  };

  constructor(dataDir: string) {
    this.storePath = path.join(dataDir, 'rooms.json');
    this.secretQuestionPath = path.join(dataDir, 'secretQuestion.json');
    this.loadFromDisk();
    this.loadSecretQuestion();
  }

  private loadSecretQuestion(): void {
    try {
      if (!fs.existsSync(this.secretQuestionPath)) return;
      const raw = fs.readFileSync(this.secretQuestionPath, 'utf-8');
      const parsed = JSON.parse(raw) as SecretQuestionState;
      if (
        parsed &&
        typeof parsed.question === 'string' &&
        Array.isArray(parsed.options) &&
        parsed.options.length === 3 &&
        typeof parsed.correctIndex === 'number'
      ) {
        this.secretQuestion = parsed;
      }
    } catch {
      // keep default
    }
  }

  private saveSecretQuestion(): void {
    try {
      fs.mkdirSync(path.dirname(this.secretQuestionPath), { recursive: true });
      fs.writeFileSync(this.secretQuestionPath, JSON.stringify(this.secretQuestion, null, 2), 'utf-8');
    } catch {
      // ignore
    }
  }

  private loadFromDisk(): void {
    try {
      if (!fs.existsSync(this.storePath)) return;
      const raw = fs.readFileSync(this.storePath, 'utf-8');
      const parsed = JSON.parse(raw) as InternalRoom[];
      if (!Array.isArray(parsed)) return;

      let skipped = 0;
      for (const room of parsed) {
        if (!room?.code || !Array.isArray(room.players)) continue;
        if (room.v !== SAVE_VERSION) {
          // Old format: ignored, but kept in the file untouched.
          this.legacyRooms.push(room);
          skipped += 1;
          continue;
        }
        if (!REGIONS[room.regionId] || DISABLED_REGIONS.has(room.regionId)) {
          room.regionId = STARTING_REGION_ID;
        }
        const map = getRegion(room.regionId);
        // On server restart, nobody has an active socket yet
        room.players = room.players.map((p, idx) => {
          const safePos =
            p.regionId === room.regionId && isTileWalkable(map, p.x, p.y)
              ? { x: p.x, y: p.y }
              : findWalkableNearby(map, map.spawn.x, map.spawn.y, idx);
          const cleanInv: Record<string, number> = {};
          const upgrades: Record<string, number> =
            p.shopUpgrades && typeof p.shopUpgrades === 'object' ? { ...p.shopUpgrades } : {};
          if (p.inventory && typeof p.inventory === 'object') {
            for (const [k, v] of Object.entries(p.inventory)) {
              if (k === 'weapon_upgrade' || k === 'armor_upgrade' || k === 'luck_charm') {
                upgrades[k] = Math.max(upgrades[k] ?? 0, Number(v) || 0);
              } else if (typeof v === 'number' && v > 0) {
                cleanInv[k] = v;
              }
            }
          }
          // Phase 40: old saves had weapon dice
          delete (p as { damageDice?: unknown }).damageDice;
          return {
            ...p,
            regionId: room.regionId,
            x: safePos.x,
            y: safePos.y,
            gold: typeof p.gold === 'number' && Number.isFinite(p.gold) ? Math.max(0, p.gold) : STARTING_GOLD,
            xp: typeof p.xp === 'number' && Number.isFinite(p.xp) ? Math.max(0, p.xp) : 0,
            level: typeof p.level === 'number' && Number.isFinite(p.level) ? Math.max(1, p.level) : 1,
            skillPoints: typeof p.skillPoints === 'number' && Number.isFinite(p.skillPoints) ? Math.max(0, p.skillPoints) : 1,
            unlockedSkills: Array.isArray(p.unlockedSkills) ? [...p.unlockedSkills] : [],
            talents: cleanTalents(p, p.talents),
            scrolls: cleanScrolls(p.scrolls),
            row: p.row === 'front' || p.row === 'back' ? p.row : undefined,
            loadoutKnown: cleanActions(p.loadoutKnown),
            loadout: cleanActions(p.loadout, LOADOUT_MAX) ?? [],
            build: p.build === 1 ? 1 : 0,
            otherBuild: cleanBuild(p.otherBuild),
            buildNames: cleanBuildNames(p.buildNames),
            skillsSeen: cleanActions(p.skillsSeen),
            luckBonus: typeof p.luckBonus === 'number' && Number.isFinite(p.luckBonus) ? Math.max(0, p.luckBonus) : 0,
            inventory: cleanInv,
            shopUpgrades: upgrades,
            equippedWeaponId: typeof p.equippedWeaponId === 'string' ? p.equippedWeaponId : null,
            equippedArmorId: typeof p.equippedArmorId === 'string' ? p.equippedArmorId : null,
            equippedAmuletId: typeof p.equippedAmuletId === 'string' ? p.equippedAmuletId : null,
            equippedAmulet2Id: typeof p.equippedAmulet2Id === 'string' ? p.equippedAmulet2Id : null,
            equippedAmulet3Id: typeof p.equippedAmulet3Id === 'string' ? p.equippedAmulet3Id : null,
            trophies: cleanTrophies(p.trophies),
            itemUpgrades: p.itemUpgrades && typeof p.itemUpgrades === 'object' ? { ...p.itemUpgrades } : {},
            cursesLifted: Array.isArray(p.cursesLifted) ? [...p.cursesLifted] : [],
            hpPenalty: typeof p.hpPenalty === 'number' ? p.hpPenalty : 0,
            legendaryClaimed: Array.isArray(p.legendaryClaimed) ? [...p.legendaryClaimed] : [],
            redeemedCodes: Array.isArray(p.redeemedCodes) ? [...p.redeemedCodes] : [],
            storyDone: cleanStoryIds(p.storyDone),
            sideDone: cleanSideIds(p.sideDone),
            heat: Math.max(0, Math.min(HEAT.max, Number(p.heat) || 0)),
            materials: cleanMaterials(p.materials),
            recipes: cleanRecipes(p.recipes),
            brunoUpgrades: Math.max(0, Math.floor(Number(p.brunoUpgrades) || 0)),
            itemMods: cleanItemMods(p.itemMods, gearById),
            tavernPlays: Array.isArray(p.tavernPlays) ? p.tavernPlays.filter((t) => typeof t === 'number') : [],
            connected: false,
          };
        });

        const hasValidActiveEvent = Boolean(
          room.activeInternalEvent?.event?.choices &&
            room.activeInternalEvent.event.choices.length === 3
        );
        room.activeInternalEvent = hasValidActiveEvent ? room.activeInternalEvent : null;
        const hasValidCombat = Boolean(
          room.combat && Array.isArray(room.combat.enemies) && Array.isArray(room.combat.turnOrder)
        );
        room.combat = hasValidCombat ? room.combat : null;
        if (room.combat && !room.combat.mode) {
          room.combat.mode = 'pve';
        }
        if (room.combat) {
          room.combat.cooldownsByPlayer = room.combat.cooldownsByPlayer ?? {};
          room.combat.luckStreakByPlayer = room.combat.luckStreakByPlayer ?? {};
          room.combat.bossQueue = [];
          room.combat.duoRequest = null;
          statuses.cleanSaved(room.combat);
        }

        if (
          room.phase !== 'lobby' &&
          room.phase !== 'playing' &&
          room.phase !== 'event' &&
          room.phase !== 'combat'
        ) {
          room.phase = 'lobby';
        }
        if (room.phase === 'event' && !room.activeInternalEvent) {
          room.phase = 'playing';
        }
        if (room.phase === 'combat' && !room.combat) {
          room.phase = 'playing';
        }
        room.recentEventIds = Array.isArray(room.recentEventIds) ? room.recentEventIds : [];
        room.bossKeys = Array.isArray(room.bossKeys) ? [...room.bossKeys] : [];
        room.monsterKeys =
          room.monsterKeys && typeof room.monsterKeys === 'object' ? { ...room.monsterKeys } : {};
        // Phase 29: roaming monsters are patrols now, and those are never saved
        delete (room as { roamingMonsters?: unknown }).roamingMonsters;
        room.blueCreature = room.blueCreature ?? spawnBlueCreature();
        room.secretRoomUnlocked = Boolean(room.secretRoomUnlocked);
        room.sanctumKey = Boolean(room.sanctumKey);
        room.celestialDefeated = room.celestialDefeated ?? 0;
        room.visitedRegions = Array.isArray(room.visitedRegions) ? room.visitedRegions : ['valderroble'];
        if (!room.visitedRegions.includes('valderroble')) room.visitedRegions.push('valderroble');
        room.unlockedPortals = Array.isArray(room.unlockedPortals) ? room.unlockedPortals : [];
        room.riskPasses = Array.isArray(room.riskPasses) ? room.riskPasses : [];
        for (const key of ['openStairs', 'floorsBeaten', 'floorSwitches', 'shortcuts', 'litBraziers'] as const) room[key] = cleanIds(room[key]);
        room.boardTasks = Array.isArray(room.boardTasks) ? room.boardTasks : [];
        room.nodesBackAt = room.nodesBackAt && typeof room.nodesBackAt === 'object' ? room.nodesBackAt : {};
        if (room.blueCreature) room.blueCreature.tier = room.blueCreature.tier ?? 1;
        this.migrateAreas(room);
        this.migrateBigMaps(room);
        room.explored = room.explored && typeof room.explored === 'object' ? room.explored : {};
        for (const p of room.players) {
          if (!p.race) p.race = 'Human';
          if (p.subclass === undefined) p.subclass = null;
          // Phase 20: the EXP needed per level got much smaller
          p.xp = clampSavedXp(p.xp, p.level);
          // Phase 9: old flat subclass perks become the new effects
          this.migrateForge(p);
          this.migrateSubclass(p);
          this.rebalanceOldSave(p);
          this.giveMissingTraits(p);
          crafting.questGain(p);
          this.refundRetired(p);
        }
        if (!room.quest || room.quest.type !== 'combat' || room.quest.target !== QUEST_FIGHTS) {
          room.quest = createQuestByIndex(Math.max(0, QUEST_ROTATION.findIndex((q) => q.id === room.quest?.id)));
        }
        room.eventPaidAt = room.eventPaidAt && typeof room.eventPaidAt === 'object' ? room.eventPaidAt : {};
        if (room.story) {
          const { started, fights } = room.story;
          room.story = {
            started: Array.isArray(started) ? started.filter((x) => typeof x === 'string') : [],
            done: cleanStoryIds(room.story.done),
            fights: Math.max(0, Math.floor(Number(fights) || 0)),
            seen: Array.isArray(room.story.seen) ? room.story.seen.filter((x) => typeof x === 'string') : [],
          };
        }
        if (room.side) room.side = cleanSide(room.side);
        room.bossReadyAt = room.bossReadyAt && typeof room.bossReadyAt === 'object' ? room.bossReadyAt : {};
        // Rooms from before Phase 21B: a boss key or a claimed legendary means that boss was beaten
        room.bossesBeaten = Array.isArray(room.bossesBeaten)
          ? room.bossesBeaten
          : [
              ...new Set([
                ...Object.keys(BOSS_KEY_BY_REGION).filter((id) => room.bossKeys.includes(BOSS_KEY_BY_REGION[id].id)),
                ...room.players.flatMap((p) => p.legendaryClaimed ?? []),
              ]),
            ];

        this.rooms.set(room.code, room);
      }
      console.log(
        `[RoomManager] Loaded ${this.rooms.size} room(s) from ${this.storePath}` +
          (skipped > 0 ? ` (ignored ${skipped} old room(s) without v: ${SAVE_VERSION})` : '')
      );
    } catch (err) {
      console.error('[RoomManager] Failed to load rooms from disk:', err);
    }
  }

  private scheduleSave(): void {
    if (this.saveTimer) clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(() => {
      void this.saveAsync();
    }, 2500);
  }

  private async saveAsync(): Promise<void> {
    try {
      await fs.promises.mkdir(path.dirname(this.storePath), { recursive: true });
      const data = [...this.legacyRooms, ...Array.from(this.rooms.values())];
      await fs.promises.writeFile(this.storePath, JSON.stringify(data), 'utf-8');
    } catch (err) {
      console.error('[RoomManager] Failed to save rooms to disk:', err);
    }
  }

  public saveNow(): void {
    try {
      fs.mkdirSync(path.dirname(this.storePath), { recursive: true });
      const data = [...this.legacyRooms, ...Array.from(this.rooms.values())];
      fs.writeFileSync(this.storePath, JSON.stringify(data, null, 2), 'utf-8');
    } catch (err) {
      console.error('[RoomManager] Failed to save rooms to disk:', err);
    }
  }

  private generateRoomCode(): string {
    for (let attempt = 0; attempt < 50; attempt++) {
      let code = '';
      for (let i = 0; i < ROOM_CODE_LENGTH; i++) {
        code += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
      }
      if (!this.rooms.has(code)) return code;
    }
    throw new Error('No se pudo generar un código de sala único.');
  }

  private sanitizeName(name: string): string {
    return name.trim().replace(/\s+/g, ' ').slice(0, 16);
  }

  private createPlayer(
    name: string,
    race: Race,
    regionId: string,
    indexInRoom: number
  ): PlayerState {
    const archetype = this.defaultClassForRace(race);
    const base = RACE_BASE_STATS[race] ?? RACE_BASE_STATS.Human;
    const region = getRegion(regionId);
    const pos = findWalkableNearby(region, region.spawn.x, region.spawn.y, indexInRoom);
    const maxHp = base.hp;
    const ac = base.def;

    return {
      id: crypto.randomUUID(),
      token: crypto.randomUUID(),
      name,
      playerClass: archetype,
      race,
      subclass: null,
      x: pos.x,
      y: pos.y,
      regionId: region.id,
      hp: maxHp,
      maxHp,
      ac,
      attackMod: base.atk,
      critBonus: 0,
      gold: STARTING_GOLD,
      xp: 0,
      level: 1,
      skillPoints: race === 'Human' ? 2 : 1,
      unlockedSkills: [],
      talents: {},
      scrolls: [],
      loadout: [],
      unlockedMythics: [],
      luckBonus: race === 'Elf' ? ELF_LUCK_BONUS : 0,
      inventory: {},
      shopUpgrades: {},
      equippedWeaponId: null,
      equippedArmorId: null,
      equippedAmuletId: null,
      equippedAmulet2Id: null,
      equippedAmulet3Id: null,
      trophies: [],
      itemUpgrades: {},
      cursesLifted: [],
      hpPenalty: 0,
      legendaryClaimed: [],
      redeemedCodes: [],
      tavernPlays: [],
      storyDone: [],
      sideDone: [],
      subclassHpBonus: 0,
      subclassV: 2,
      balanceV: BALANCE_VERSION,
      discovered: [],
      collectionClaimed: 0,
      materials: {},
      recipes: [],
      brunoUpgrades: 0,
      forgeV: FORGE_VERSION,
      connected: true,
    };
  }

  private defaultClassForRace(race: Race): PlayerClass {
    return race === 'Elf' ? 'Rogue' : 'Fighter';
  }

  // ---------------------------------------------------------------------------
  // Phase 35: dungeon floors (stairs, shortcut stones, heat)
  // ---------------------------------------------------------------------------

  /** The switches of a map that open its stairs. */
  private floorSwitches(room: InternalRoom, mapId: string): { pressed: number; total: number } {
    const ids = getMapContent(mapId).triggers.filter((t) => t.opensStairs).map((t) => `${mapId}:${t.id}`);
    return { pressed: ids.filter((id) => room.floorSwitches?.includes(id)).length, total: ids.length };
  }

  private openStairs(room: InternalRoom, mapId: string): void {
    room.openStairs = [...new Set([...(room.openStairs ?? []), mapId])];
  }

  /** Phase 51: opens the stairs down once the floor is beaten and its survivor is safe. True when they open now. */
  private tryOpenStairs(room: InternalRoom, mapId: string): boolean {
    const who = survivorOf(mapId);
    if (room.openStairs?.includes(mapId) || !room.floorsBeaten?.includes(mapId) || (who && !room.side?.done.includes(who.id))) return false;
    this.openStairs(room, mapId);
    this.roomNotices.push({ code: room.code, kind: 'loot', message: 'Escaleras de bajada abiertas' });
    return true;
  }

  private beatFloor(room: InternalRoom, mapId: string): boolean {
    room.floorsBeaten = [...new Set([...(room.floorsBeaten ?? []), mapId])];
    return this.tryOpenStairs(room, mapId);
  }

  /** A switch of the floor was pressed: what to say, and the stairs when it was the last one. */
  private pressSwitch(room: InternalRoom, mapId: string, triggerId: string): { log: LogEntry[]; bubble?: string } | null {
    const id = `${mapId}:${triggerId}`;
    if (room.floorSwitches?.includes(id)) return null;
    room.floorSwitches = [...(room.floorSwitches ?? []), id];
    const { pressed, total } = this.floorSwitches(room, mapId);
    if (pressed < total) return { log: [], bubble: `🕹️ Interruptores: ${pressed}/${total}` };
    const open = this.beatFloor(room, mapId);
    // Phase 37: some stairs hide a blueprint for everyone
    const plans = room.players.map((p) => ({ playerId: p.id, message: crafting.gainList(crafting.stairsGain(p, mapId)).join(' · ') }));
    return {
      log: plans.filter((p) => p.message).map((p): LogEntry => ({ kind: 'loot', ...p })),
      bubble: `${open ? '🔓' : '🕹️'} Interruptores: ${pressed}/${total}${open ? '' : '. Aún falta rescatar a alguien'}`,
    };
  }

  /** Roca fría, or close to a spring. */
  private isCool(room: InternalRoom, map: RegionMap, x: number, y: number): boolean {
    if (this.roomTileAt(room, map, x, y) === 'cool_rock') return true;
    const r = HEAT.springReach;
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (this.roomTileAt(room, map, x + dx, y + dy) === 'spring') return true;
    return false;
  }

  /** Players whose Calor changed (or who stepped on lava) since the last message to their room. */
  private readonly heatNews = new Map<string, Map<string, Pick<HeatNews, 'warn' | 'lava'>>>();

  private heatNewsOf(room: InternalRoom, player: PlayerState): Pick<HeatNews, 'warn' | 'lava'> {
    const news = this.heatNews.get(room.code) ?? new Map<string, Pick<HeatNews, 'warn' | 'lava'>>();
    const mine = news.get(player.id) ?? {};
    news.set(player.id, mine);
    this.heatNews.set(room.code, news);
    return mine;
  }

  private setHeat(room: InternalRoom, player: PlayerState, heat: number): void {
    const before = heatLevel(player.heat ?? 0);
    player.heat = Math.max(0, Math.min(HEAT.max, heat));
    const now = heatLevel(player.heat);
    const news = this.heatNewsOf(room, player);
    if (now.at > before.at) news.warn = `${now.icon} ${now.warn}`;
  }

  /** Phase 36: Calor that goes up in a fight. Returns how much it went up. */
  private heatUp(room: InternalRoom, player: PlayerState, amount: number): number {
    if (!DUNGEON_FLOORS[room.regionId]) return 0;
    // Phase 52: the 3 trophies of the Dragón
    if (room.phase === 'combat' && hasBossSet(player, 'dragon')) return 0;
    const before = player.heat ?? 0;
    this.setHeat(room, player, before + Math.ceil(amount * traits.heatRate(player)));
    return (player.heat ?? 0) - before;
  }

  /** One step in the dungeon: it gets hotter every few steps, and at the top it hurts. */
  private heatStep(room: InternalRoom, player: PlayerState, map: RegionMap): void {
    const floor = DUNGEON_FLOORS[map.id];
    if (!floor || this.isCool(room, map, player.x, player.y)) return;
    if ((player.heat ?? 0) >= HEAT.max) {
      player.hp = Math.max(1, player.hp - Math.max(1, Math.round(player.maxHp * HEAT.stepHpPct)));
      this.setHeat(room, player, HEAT.max);
      return;
    }
    player.heatSteps = (player.heatSteps ?? 0) + 1;
    if (player.heatSteps < Math.round(floor.heatSteps / traits.heatRate(player))) return;
    player.heatSteps = 0;
    this.setHeat(room, player, (player.heat ?? 0) + 1);
  }

  /** Phase 41: a step onto lava burns, and in Solceniza it heats up a lot. */
  private lavaStep(room: InternalRoom, player: PlayerState, map: RegionMap): void {
    const { x, y } = player;
    if (this.roomTileAt(room, map, x, y) !== 'lava') return;
    const damage = Math.min(Math.max(0, player.hp - 1), Math.max(1, Math.round(player.maxHp * LAVA.hpPct)));
    player.hp -= damage;
    this.heatNewsOf(room, player).lava = { x, y, damage };
    this.heatUp(room, player, LAVA.heat);
  }

  /** Every second: whoever stands somewhere cool loses Calor. */
  public tickHeat(): void {
    for (const room of this.rooms.values()) {
      if (room.phase !== 'playing' || !DUNGEON_FLOORS[room.regionId]) continue;
      const map = getRegion(room.regionId);
      for (const p of room.players) {
        if (p.connected && (p.heat ?? 0) > 0 && this.isCool(room, map, p.x, p.y)) this.setHeat(room, p, (p.heat ?? 0) - HEAT.coolPerSecond);
      }
    }
  }

  public drainHeat(): Array<{ code: string; players: HeatNews[] }> {
    const out = [...this.heatNews].map(([code, news]) => ({
      code,
      players: (this.rooms.get(code)?.players ?? [])
        .filter((p) => news.has(p.id))
        .map((p) => ({ id: p.id, heat: p.heat ?? 0, hp: p.hp, ...news.get(p.id) })),
    }));
    this.heatNews.clear();
    return out;
  }

  /** Outside the dungeon there is no Calor. */
  private coolOutside(room: InternalRoom): void {
    if (DUNGEON_FLOORS[room.regionId]) return;
    for (const p of room.players) {
      p.heat = 0;
      p.heatSteps = 0;
    }
  }

  /** Sofocado: the fight starts with Quemadura. */
  private startHot(room: InternalRoom, combat: CombatState): void {
    for (const p of room.players) {
      if ((p.heat ?? 0) < HEAT.chokeAt) continue;
      statuses.apply(combat, p.id, { kind: 'burn', turns: HEAT.chokeBurnTurns });
      this.pushLog(combat, `🔥 ${p.name} llega Sofocado: empieza con Quemadura (${HEAT.chokeBurnTurns}).`);
    }
  }

  private toPublicActiveEvent(active: InternalActiveEvent | null): ActiveEventState | null {
    if (!active) return null;
    return {
      id: active.event.id,
      title: active.event.title,
      narration: active.event.narration,
      choices: active.event.choices.map((c) => ({
        id: c.id,
        label: c.label,
      })),
      votes: { ...active.votes },
      triggeredByName: active.triggeredByName,
      triggerType: active.triggerType,
      source: active.source,
      startedAt: active.startedAt,
    };
  }

  public toPublicRoom(room: InternalRoom): PublicRoomState {
    // Phase 11: Grimorio collection (items the group has, shared with everyone)
    this.syncCollection(room);
    this.coolOutside(room);
    for (const p of room.players) this.syncBoost(p);
    // Phase 8: Aprendiz and the catch-up EXP multiplier are computed, never saved
    const publicPlayers: PublicPlayerState[] = room.players.map(({ token: _token, ...rest }) => {
      const p = room.players.find((x) => x.id === rest.id) as PlayerState;
      const mult = party.catchupMult(p, room.players);
      return {
        ...rest,
        ...(mult > 1 ? { catchupMult: mult } : {}),
        ...(party.isAprendiz(p, room.players) ? { aprendiz: true } : {}),
      };
    });
    this.checkCaughtUp(room);
    const npcs = this.npcSpots(room);
    const patrols = this.patrolSpots(room);
    return {
      serverNow: Date.now(),
      code: room.code,
      hostId: room.hostId,
      phase: room.phase,
      regionId: room.regionId,
      players: publicPlayers,
      map: this.publicMap(room),
      activeEvent: this.toPublicActiveEvent(room.activeInternalEvent),
      combat: this.publicCombat(room),
      quest: room.quest ?? null,
      bossKeys: [...(room.bossKeys ?? [])],
      monsterKeys: { ...(room.monsterKeys ?? {}) },
      roamingMonsters: this.invadersHere(room),
      blueCreature: room.blueCreature ?? null,
      secretRoomUnlocked: Boolean(room.secretRoomUnlocked),
      sanctumKey: Boolean(room.sanctumKey),
      celestialDefeated: room.celestialDefeated ?? 0,
      visitedRegions: room.visitedRegions ?? ['valderroble'],
      unlockedPortals: room.unlockedPortals ?? [],
      riskPasses: room.riskPasses ?? [],
      boardTasks: room.boardTasks ?? [],
      slotBote: room.slotBote ?? SLOT_BOTE_START,
      bossReadyAt: room.bossReadyAt?.[enemyRegionFor(room.regionId)] ?? 0,
      keyPieces: [...(room.keyPieces ?? [])],
      secretSpotsFound: [...(room.secretSpotsFound ?? [])],
      openStairs: [...(room.openStairs ?? [])],
      floorsBeaten: [...(room.floorsBeaten ?? [])],
      shortcuts: [...(room.shortcuts ?? [])],
      floorSwitches: this.floorSwitches(room, room.regionId),
      explored: this.exploreAround(room),
      ...(npcs.length ? { npcs } : {}),
      ...(patrols.length ? { patrols } : {}),
      nodesBackAt: this.nodesBackAt(room),
      ...(room.story ? { story: { ...room.story, xp: XP_REWARD.mainQuest(this.worldLevel(room)) } } : {}),
      side: this.publicSide(room),
      secretCounts: SECRET_COUNTS,
      mapEnemies: MAP_ENEMY_NAMES,
      ...this.gmPublic(room),
    };
  }

  /**
   * Phase 13: saves from before the Valderroble rework. New fields default; a group that already beat
   * Gruk gets the full Llave del Campamento; nothing roams or waits in the Aldea (no fights there).
   */
  private migrateAreas(room: InternalRoom): void {
    room.keyPieces = Array.isArray(room.keyPieces) ? room.keyPieces : [];
    room.secretSpotsFound = Array.isArray(room.secretSpotsFound) ? room.secretSpotsFound : [];
    for (const [hub, key] of Object.entries(AREA_KEYS)) {
      const bossKey = BOSS_KEY_BY_REGION[hub]?.id;
      if (bossKey && (room.bossKeys ?? []).includes(bossKey)) {
        for (const piece of key.pieces) if (!room.keyPieces.includes(piece.id)) room.keyPieces.push(piece.id);
      }
    }
    if (room.blueCreature && !regionHasFights(room.blueCreature.regionId)) {
      room.blueCreature = spawnBlueCreature(room.blueCreature.regionId, room.blueCreature.tier ?? 1);
    }
  }

  /**
   * Phase 16/17: the 4 Valderroble maps grew from 20x15 to 40x30 (mapScale 2) and then 80x60
   * (mapScale 4); each step turned one square into 2x2. Old saves get their positions and portal
   * keys in those maps multiplied, then land on a walkable square.
   */
  private migrateBigMaps(room: InternalRoom): void {
    const from = room.mapScale ?? 1;
    if (from >= BIG_MAP_SCALE) return;
    const mult = BIG_MAP_SCALE / from;
    const big = new Set(BIG_MAP_REGIONS);
    const fix = (regionId: string, pos: { x: number; y: number }): void => {
      const map = getRegion(regionId);
      pos.x = Math.min(map.width - 1, pos.x * mult);
      pos.y = Math.min(map.height - 1, pos.y * mult);
      const tile = map.tiles[pos.y]?.[pos.x];
      if (tile === undefined || isSolid(tile)) {
        pos.x = map.spawn.x;
        pos.y = map.spawn.y;
      }
    };
    if (big.has(room.regionId)) {
      for (const p of room.players) fix(room.regionId, p);
    }
    if (room.blueCreature && big.has(room.blueCreature.regionId)) fix(room.blueCreature.regionId, room.blueCreature);
    const scaleKey = (key: string): string => {
      const m = /^([a-z0-9-]+):(\d+),(\d+)$/.exec(key);
      if (!m || !big.has(m[1])) return key;
      return portalKey(m[1], Number(m[2]) * mult, Number(m[3]) * mult);
    };
    room.unlockedPortals = (room.unlockedPortals ?? []).map(scaleKey);
    for (const task of room.boardTasks ?? []) task.portalKey = scaleKey(task.portalKey);
    room.mapScale = BIG_MAP_SCALE;
  }

  /**
   * Phase 24B: opens the fog around every player on the current map. Runs on each step and before
   * each room state, so portals, respawns and late friends count too. Returns the map's bitmask.
   */
  private exploreAround(room: InternalRoom): string {
    const map = getRegion(room.regionId);
    room.explored = room.explored ?? {};
    const mask = decodeFog(room.explored[map.id], map.width, map.height);
    let opened = 0;
    for (const p of room.players) {
      if (p.regionId === map.id) opened += revealFog(mask, map.width, map.height, p.x, p.y).length;
    }
    if (opened > 0 || !room.explored[map.id]) {
      room.explored[map.id] = encodeFog(mask);
      this.scheduleSave();
    }
    return room.explored[map.id];
  }

  /** Phase 13: pieces of a hub's key the room has. */
  private piecesOf(room: InternalRoom, hub: string): number {
    const key = AREA_KEYS[hub];
    if (!key) return 0;
    return key.pieces.filter((p) => (room.keyPieces ?? []).includes(p.id)).length;
  }

  /** Phase 13: gives a key piece to the room. Returns the notice, or null if it already had it. */
  private grantKeyPiece(room: InternalRoom, pieceId: string): string | null {
    const hub = Object.keys(AREA_KEYS).find((h) => AREA_KEYS[h].pieces.some((p) => p.id === pieceId));
    if (!hub) return null;
    room.keyPieces = room.keyPieces ?? [];
    if (room.keyPieces.includes(pieceId)) return null;
    room.keyPieces.push(pieceId);
    const key = AREA_KEYS[hub];
    const have = this.piecesOf(room, hub);
    const total = key.pieces.length;
    if (have < total) return `Fragmento de la ${key.name} (${have}/${total})`;
    const reward = this.cutGold(room, key.reward);
    for (const p of room.players) p.gold = (p.gold ?? 0) + reward;
    return `${key.name} completa · +${reward} oro`;
  }

  /** Phase 13: a hidden secret spot under the player. Returns what to say, or null. */
  private trySecretSpot(room: InternalRoom, player: PlayerState, regionId: string, x: number, y: number): LogEntry[] | null {
    // Phase 18: secret spots come from the map (editor or code)
    const spot = getMapContent(regionId).secrets.find((s) => s.x === x && s.y === y);
    if (!spot) return null;
    room.secretSpotsFound = room.secretSpotsFound ?? [];
    if (room.secretSpotsFound.includes(spot.id)) return null;
    room.secretSpotsFound.push(spot.id);
    const mats = crafting.gainList(crafting.secretGain(player, regionId));
    const xp = `+${this.grantXp(player, XP_REWARD.secret(this.worldLevel(room)), room).gained} EXP`;
    const found = (...gains: string[]): LogEntry[] => [
      { kind: 'loot', message: ['¡Lugar secreto!', ...gains, ...mats, xp].join(' · '), playerId: player.id, others: `${player.name} encuentra un lugar secreto` },
    ];
    if (spot.piece) {
      const piece = this.grantKeyPiece(room, spot.piece);
      return [...found(), ...(piece ? [{ kind: 'loot' as const, message: piece }] : [])];
    }
    if (spot.gold) {
      const gold = this.cutGold(room, spot.gold);
      player.gold = (player.gold ?? 0) + gold;
      return found(`+${gold} oro`);
    }
    if (spot.item) {
      const itemId = this.capItem(room, spot.item);
      const label = itemId === 'potion' ? 'Poción' : itemId === 'bomb' ? 'Bomba' : (ITEMS_BY_ID[itemId]?.name ?? itemId);
      if (!this.addItemToInventory(player, itemId)) {
        const sold = this.cutGold(room, 25);
        player.gold = (player.gold ?? 0) + sold;
        return [...found(`+${sold} oro`), { kind: 'warn', message: `Mochila llena: ${label} se vende por ${sold} oro`, playerId: player.id }];
      }
      return found(`+1 ${label}`);
    }
    return found();
  }

  /** Phase 11: every item any member holds counts as found for the whole group. */
  private syncCollection(room: InternalRoom): void {
    const ids = new Set<string>();
    const collectible = new Set(COLLECTION_ITEM_IDS);
    for (const p of room.players) {
      for (const id of p.discovered ?? []) ids.add(id);
      const held = Object.entries(p.inventory ?? {}).filter(([, n]) => n > 0).map(([id]) => id);
      // Phase 37: a crafted item counts as the one enemies drop
      for (const worn of [...held, ...wornIds(p)]) {
        const id = baseItemId(worn);
        if (collectible.has(id)) ids.add(id);
      }
    }
    this.discover(room, [...ids]);
  }

  /** Phase 11: add Grimorio ids to every player and pay collection rewards (25/50/75/100%). */
  private discover(room: InternalRoom, ids: string[]): void {
    let changed = false;
    for (const p of room.players) {
      p.discovered = Array.isArray(p.discovered) ? p.discovered : [];
      for (const id of ids) {
        if (!p.discovered.includes(id)) {
          p.discovered.push(id);
          changed = true;
        }
      }
      const reached = collectionStepsReached(collectionItemsFound(p.discovered));
      let claimed = Math.max(0, Math.floor(p.collectionClaimed ?? 0));
      while (claimed < reached && claimed < COLLECTION_REWARDS.length) {
        const r = COLLECTION_REWARDS[claimed];
        p.gold = (p.gold ?? 0) + r.gold;
        if (r.goldenTokens > 0) p.goldenTokens = (p.goldenTokens ?? 0) + r.goldenTokens;
        claimed += 1;
        changed = true;
        this.roomNotices.push({
          code: room.code,
          kind: 'reward',
          playerId: p.id,
          message: `Grimorio: ${r.pct}% de los objetos · +${r.gold} oro${r.goldenTokens > 0 ? ` · +${r.goldenTokens} Ficha Dorada` : ''}`,
        });
      }
      p.collectionClaimed = claimed;
    }
    if (changed) this.scheduleSave();
  }

  /** Phase 7: combat state plus enemy intents and the acting player's guide. */
  private publicCombat(room: InternalRoom): CombatState | null {
    const combat = room.combat;
    if (!combat) return null;
    const turn = combat.turnOrder[combat.turnIndex];
    guide.refreshIntents(combat, room.players, turn?.kind === 'enemy' ? turn.id : null);
    tells.refreshTellTexts(combat, room.players);
    roles.refreshHealTexts(combat);
    const reductions: Record<string, DamageReductionInfo> = {};
    for (const p of room.players) reductions[p.id] = this.reductionInfo(room, p);
    return { ...combat, guide: guide.buildGuide(combat, room.players), reductions };
  }

  /** Same factors as resolveIncomingDamage, before the hit (item effects that trigger on the hit are not included). */
  private reductionInfo(room: InternalRoom, player: PlayerState): DamageReductionInfo {
    const combat = room.combat;
    const parts: { label: string; pct: number }[] = [];
    let mult = 1;
    const add = (label: string, m: number): void => {
      if (m === 1) return;
      mult *= m;
      parts.push({ label, pct: Math.round((1 - m) * 100) });
    };
    add('Defensa', 1 - damageReduction(this.playerDef(room, player)));
    if (combat?.defendingIds.includes(player.id)) add('Defendiendo', traits.defendMultFor(player));
    const regionMult = regionTraits.globalDamageMult(combat);
    if (regionMult !== 1) add(regionTraits.globalDamageNote(combat)?.split(' ')[0] ?? 'Mapa', regionMult);
    const p8 = party.incomingMult(combat, room.players, player);
    if (p8.mult !== 1) add(p8.notes.map((n) => n.split(/ [x-]/)[0]).join(' + ') || 'Equipo', p8.mult);
    add(roles.rowLabel(combat, player), roles.playerTakenMult(combat, player));
    if ((combat?.raphaelChargeByPlayer?.[player.id] ?? 0) > 0) add('Raphael', 0.7);
    if (combat?.godlyCurse) add('Maldición', 0.1);
    add('Estados', statuses.takenMult(combat?.playerStatuses?.[player.id]));
    if ((combat?.urielRoundsByPlayer?.[player.id] ?? 0) > 0) add('Uriel', 0);
    return {
      total: Math.round((1 - mult) * 100),
      parts,
      dodgePerfect: traits.perfectDodgePct(player),
      dodgeMedium: DODGE_MEDIUM_PCT,
      ...(player.race === 'Elf' ? { elfDodge: ELF_DODGE_PCT.map((_, n) => ELF_DODGE_PCT[Math.min(ELF_DODGE_PCT.length - 1, n + traits.dodgePlus(combat, player.id))]) } : {}),
    };
  }

  public getBinding(socketId: string): SocketBinding | undefined {
    return this.socketToBinding.get(socketId);
  }

  public getRoom(code: string): InternalRoom | undefined {
    return this.rooms.get(code.trim().toUpperCase());
  }

  public createRoom(
    socketId: string,
    rawName: string,
    race: Race
  ): { room: InternalRoom; player: PlayerState } | { error: string } {
    const name = this.sanitizeName(rawName);
    if (!name) return { error: 'Por favor, escribe un nombre para tu personaje.' };
    if (!RACES[race]) return { error: 'Raza seleccionada no válida.' };

    this.detachSocket(socketId);

    const code = this.generateRoomCode();
    const player = this.createPlayer(name, race, STARTING_REGION_ID, 0);
    const room: InternalRoom = {
      v: SAVE_VERSION,
      mapScale: BIG_MAP_SCALE,
      code,
      hostId: player.id,
      phase: 'lobby',
      regionId: STARTING_REGION_ID,
      players: [player],
      createdAt: Date.now(),
      activeInternalEvent: null,
      combat: null,
      quest: createQuestByIndex(0),
      bossKeys: [],
      monsterKeys: {},
      blueCreature: spawnBlueCreature(undefined, 1),
      secretRoomUnlocked: false,
      sanctumKey: false,
      celestialDefeated: 0,
      visitedRegions: ['valderroble'],
      unlockedPortals: [],
      riskPasses: [],
      boardTasks: [],
      recentEventIds: [],
      eventPaidAt: {},
      bossReadyAt: {},
      bossesBeaten: [],
    };

    this.rooms.set(code, room);
    this.socketToBinding.set(socketId, { roomCode: code, playerId: player.id });
    this.scheduleSave();
    return { room, player };
  }

  public joinRoom(
    socketId: string,
    rawCode: string,
    rawName: string,
    race: Race,
    playerToken?: string
  ): { room: InternalRoom; player: PlayerState; reconnected: boolean } | { error: string } {
    const code = rawCode.trim().toUpperCase();
    if (code.length !== ROOM_CODE_LENGTH) {
      return { error: 'El código de sala debe tener 4 letras.' };
    }

    const room = this.rooms.get(code);
    if (!room) {
      return { error: `No se encontró la sala "${code}".` };
    }

    // 1. Check reconnect by token
    if (playerToken) {
      const existingByToken = room.players.find((p) => p.token === playerToken);
      if (existingByToken) {
        this.detachSocket(socketId);
        existingByToken.connected = true;
        this.socketToBinding.set(socketId, { roomCode: room.code, playerId: existingByToken.id });
        this.scheduleSave();
        return { room, player: existingByToken, reconnected: true };
      }
    }

    const name = this.sanitizeName(rawName);
    if (!name) return { error: 'Por favor, escribe un nombre para tu personaje.' };
    if (!RACES[race]) return { error: 'Raza seleccionada no válida.' };

    // 2. Check reconnect by matching disconnected player name
    const disconnectedMatch = room.players.find(
      (p) => !p.connected && p.name.toLowerCase() === name.toLowerCase()
    );
    if (disconnectedMatch) {
      this.detachSocket(socketId);
      disconnectedMatch.connected = true;
      this.socketToBinding.set(socketId, { roomCode: room.code, playerId: disconnectedMatch.id });
      this.scheduleSave();
      return { room, player: disconnectedMatch, reconnected: true };
    }

    // 3. Otherwise joining as a new player
    if (room.players.length >= MAX_PLAYERS) {
      return { error: `La sala "${code}" está llena (máximo ${MAX_PLAYERS} jugadores).` };
    }

    const duplicateName = room.players.some(
      (p) => p.name.toLowerCase() === name.toLowerCase()
    );
    if (duplicateName) {
      return { error: `El nombre "${name}" ya está en uso en esta sala.` };
    }

    this.detachSocket(socketId);
    const player = this.createPlayer(name, race, room.regionId, room.players.length);
    room.players.push(player);
    this.socketToBinding.set(socketId, { roomCode: room.code, playerId: player.id });
    this.scheduleSave();
    return { room, player, reconnected: false };
  }

  public reconnectRoom(
    socketId: string,
    rawCode: string,
    playerToken: string
  ): { room: InternalRoom; player: PlayerState } | { error: string } {
    const code = rawCode.trim().toUpperCase();
    const room = this.rooms.get(code);
    if (!room) {
      return { error: `La sala "${code}" ya no existe.` };
    }

    const player = room.players.find((p) => p.token === playerToken);
    if (!player) {
      return { error: 'No se encontró tu personaje en esa sala.' };
    }

    this.detachSocket(socketId);
    player.connected = true;
    this.socketToBinding.set(socketId, { roomCode: room.code, playerId: player.id });
    this.scheduleSave();
    return { room, player };
  }

  private detachSocket(socketId: string): void {
    const binding = this.socketToBinding.get(socketId);
    if (!binding) return;
    this.socketToBinding.delete(socketId);

    const room = this.rooms.get(binding.roomCode);
    if (!room) return;
    const player = room.players.find((p) => p.id === binding.playerId);
    if (player) {
      player.connected = false;
      this.ensureConnectedHost(room);
      this.scheduleSave();
    }
  }

  private ensureConnectedHost(room: InternalRoom): void {
    const currentHost = room.players.find((p) => p.id === room.hostId);
    if (currentHost && currentHost.connected) return;
    const nextConnected = room.players.find((p) => p.connected);
    if (nextConnected) {
      room.hostId = nextConnected.id;
    }
  }

  private maybeAutoResolveAfterPlayerExit(room: InternalRoom): EventOutcomePayload | null {
    if (room.phase !== 'event' || !room.activeInternalEvent) return null;
    const connectedPlayers = room.players.filter((p) => p.connected);
    if (connectedPlayers.length === 0) return null;
    const allConnectedVoted = connectedPlayers.every(
      (p) => Boolean(room.activeInternalEvent!.votes[p.id])
    );
    if (!allConnectedVoted) return null;
    return this.resolveActiveEvent(room);
  }

  public disconnectSocket(
    socketId: string
  ): { room: InternalRoom; playerName: string; resolvedOutcome: EventOutcomePayload | null } | null {
    const binding = this.socketToBinding.get(socketId);
    if (!binding) return null;

    this.socketToBinding.delete(socketId);
    const room = this.rooms.get(binding.roomCode);
    if (!room) return null;

    const player = room.players.find((p) => p.id === binding.playerId);
    if (!player) return null;

    player.connected = false;
    // Whoever comes back has no scene on screen: nobody waits for them
    this.cutscenes.get(room.code)?.waiting.delete(player.id);
    this.ensureConnectedHost(room);
    const resolvedOutcome = this.maybeAutoResolveAfterPlayerExit(room);
    this.scheduleSave();
    return { room, playerName: player.name, resolvedOutcome };
  }

  public leaveRoom(socketId: string): {
    room: InternalRoom | null;
    roomCode: string;
    playerName: string;
    resolvedOutcome: EventOutcomePayload | null;
  } | null {
    const binding = this.socketToBinding.get(socketId);
    if (!binding) return null;

    this.socketToBinding.delete(socketId);
    const room = this.rooms.get(binding.roomCode);
    if (!room) return null;

    const idx = room.players.findIndex((p) => p.id === binding.playerId);
    if (idx === -1) return null;

    const [removed] = room.players.splice(idx, 1);
    if (room.players.length === 0) {
      this.rooms.delete(room.code);
      this.pendingEventRooms.delete(room.code);
      this.scheduleSave();
      return { room: null, roomCode: room.code, playerName: removed.name, resolvedOutcome: null };
    }

    if (room.activeInternalEvent) {
      delete room.activeInternalEvent.votes[removed.id];
    }

    if (room.hostId === removed.id) {
      const next = room.players.find((p) => p.connected) ?? room.players[0];
      room.hostId = next.id;
    }

    const resolvedOutcome = this.maybeAutoResolveAfterPlayerExit(room);
    this.scheduleSave();
    return { room, roomCode: room.code, playerName: removed.name, resolvedOutcome };
  }

  public startGame(socketId: string): { room: InternalRoom } | { error: string } {
    const binding = this.socketToBinding.get(socketId);
    if (!binding) return { error: 'No estás en ninguna sala.' };

    const room = this.rooms.get(binding.roomCode);
    if (!room) return { error: 'Sala no encontrada.' };

    if (room.hostId !== binding.playerId) {
      return { error: 'Solo el líder del grupo puede iniciar la aventura.' };
    }

    if (room.phase === 'lobby') {
      room.phase = 'playing';
      this.scheduleSave();
    }
    return { room };
  }

  /** Walks a party member through a portal: keys, level (or Pase de Riesgo), subclass, road tasks. */
  private tryPortal(
    room: InternalRoom,
    player: PlayerState,
    currentMap: RegionMap,
    portal: PortalDef,
    now: number
  ): MoveOutcome | null {
    // Phase 35: stairs down, shortcut stones and the way to Solceniza
    const closed = dungeonLock({ ...room, floorSwitches: this.floorSwitches(room, currentMap.id) }, currentMap.id, portal);
    if (closed) {
      return { type: 'portal_blocked', room, player, message: `${closed}.`, bubble: `🔒 ${closed}`, tileX: portal.x, tileY: portal.y };
    }

    if (portal.requiredKey && !(room.bossKeys ?? []).includes(portal.requiredKey)) {
      const keyLabel = portal.requiredKeyLabel ?? portal.requiredKey;
      return {
        type: 'portal_blocked',
        room,
        player,
        message: `Necesitas la ${keyLabel}.`,
        bubble: `Hace falta la ${keyLabel}.`,
        tileX: portal.x,
        tileY: portal.y,
      };
    }

    // Phase 13: a gate that opens with the full area key (all its pieces)
    if (portal.requiresAreaKey) {
      const key = AREA_KEYS[portal.requiresAreaKey];
      const have = this.piecesOf(room, portal.requiresAreaKey);
      if (key && have < key.pieces.length) {
        return {
          type: 'portal_blocked',
          room,
          player,
          message: `La puerta está cerrada: necesitas la ${key.name} (${have}/${key.pieces.length} fragmentos).`,
          bubble: `Hace falta la ${key.name} (${have}/${key.pieces.length}).`,
          tileX: portal.x,
          tileY: portal.y,
        };
      }
    }

    // Phase 6: the level check can be replaced by a Pase de Riesgo; earlier worlds are always free
    if (portal.minLevel && !this.portalLevelWaived(room, currentMap.id, portal)) {
      // Phase 8: an Aprendiz never blocks a portal
      const missing = party.groupMembers(room.players).filter((p) => (p.level ?? 1) < portal.minLevel!);
      if (missing.length > 0) {
        const names = missing.map((p) => `${p.name} (Nv.${p.level ?? 1})`).join(', ');
        const risk = this.riskPassQuote(room, portal);
        if (risk.ok) {
          return {
            type: 'moved',
            room,
            player,
            log: [],
            steppedOnEventTile: false,
            steppedOnCombatTile: false,
            isBossCombatTile: false,
            steppedOnShopTile: false,
            steppedOnMinigameTile: false,
            steppedOnSecretQuestionTile: false,
            steppedOnSlotTile: false,
            questBoard: null,
            secretPortalPrompt: null,
            riskPassPrompt: this.riskPassPrompt(room, player, portal, risk.price),
            openedChest: null,
            hitBlueCreature: false,
            tileX: portal.x,
            tileY: portal.y,
          };
        }
        return {
          type: 'portal_blocked',
          room,
          player,
          message: `Este portal requiere que todo el grupo sea Nivel ${portal.minLevel}+. Faltan: ${names}.${risk.reason ? ` ${risk.reason}` : ''}`,
          bubble: risk.reason ?? `Hace falta que el grupo sea de nivel ${portal.minLevel}.`,
          tileX: portal.x,
          tileY: portal.y,
        };
      }
    }

    if ((portal.minLevel ?? 0) >= 5) {
      const missingSubclass = party
        .groupMembers(room.players)
        .filter((p) => (p.level ?? 1) >= 5 && !p.subclass);
      if (missingSubclass.length > 0) {
        const names = missingSubclass.map((p) => p.name).join(', ');
        return {
          type: 'portal_blocked',
          room,
          player,
          message: `Antes de salir hace falta una subclase (nivel 5). Faltan: ${names}.`,
          bubble: 'Hace falta elegir una subclase.',
          tileX: portal.x,
          tileY: portal.y,
        };
      }
    }

    if (portal.requiresFinalUnlock && !room.secretRoomUnlocked) {
      const hasFinalKey = (room.bossKeys ?? []).includes('key_final_boss');
      const hasSanctumKey = Boolean(room.sanctumKey);
      const celestialDefeated = room.celestialDefeated ?? 0;
      if (!hasFinalKey || !hasSanctumKey || celestialDefeated < 3) {
        return {
          type: 'moved',
          room,
          player,
          log: [],
          steppedOnEventTile: false,
          steppedOnCombatTile: false,
          isBossCombatTile: false,
          steppedOnShopTile: false,
          steppedOnMinigameTile: false,
          steppedOnSecretQuestionTile: false,
          steppedOnSlotTile: false,
          questBoard: null,
          secretPortalPrompt: {
            hasFinalKey,
            hasSanctumKey,
            celestialDefeated,
          },
          openedChest: null,
          hitBlueCreature: false,
          tileX: portal.x,
          tileY: portal.y,
        };
      }
      room.secretRoomUnlocked = true;
    }

    const key = portalKey(currentMap.id, portal.x, portal.y);
    const roadOpen =
      Boolean(portal.door) ||
      !portalNeedsRoad(portal.targetRegionId, portal.minLevel) ||
      (room.visitedRegions ?? []).includes(portal.targetRegionId) ||
      (room.unlockedPortals ?? []).includes(key);
    if (!roadOpen) {
      const boardCooldownKey = `${room.code}:${player.id}:portal:${key}`;
      const readyAt = this.boardCooldowns.get(boardCooldownKey) ?? 0;
      const questBoard = now >= readyAt ? this.describeBoard(room, currentMap.id, portal) : null;
      if (questBoard) this.boardCooldowns.set(boardCooldownKey, now + 8_000);
      return {
        type: 'moved',
        room,
        player,
        log: [],
        steppedOnEventTile: false,
        steppedOnCombatTile: false,
        isBossCombatTile: false,
        steppedOnShopTile: false,
        steppedOnMinigameTile: false,
        steppedOnSecretQuestionTile: false,
        steppedOnSlotTile: false,
        questBoard,
        secretPortalPrompt: null,
        openedChest: null,
        hitBlueCreature: false,
        tileX: portal.x,
        tileY: portal.y,
      };
    }

    const prevPortal = this.lastPortalAt.get(room.code) ?? 0;
    if (now - prevPortal >= PORTAL_COOLDOWN_MS) {
      this.lastPortalAt.set(room.code, now);
      const targetMap = getRegion(portal.targetRegionId);
      if (portal.shortcut && targetMap.id === DUNGEON_ENTRY) room.shortcuts = [...new Set([...(room.shortcuts ?? []), currentMap.id])];
      room.regionId = targetMap.id;

      room.players.forEach((p, idx) => {
        const pos = findWalkableNearby(targetMap, portal.targetX, portal.targetY, idx);
        p.regionId = targetMap.id;
        p.x = pos.x;
        p.y = pos.y;
      });

      room.visitedRegions = room.visitedRegions ?? ['valderroble'];
      if (!targetMap.interior && !room.visitedRegions.includes(targetMap.id)) room.visitedRegions.push(targetMap.id);
      this.npcs.delete(room.code);
      this.scheduleSave();
      return {
        type: 'teleported',
        room,
        ...(targetMap.interior ? { entered: true } : currentMap.interior ? { left: true } : {}),
        fromRegionName: currentMap.name,
        toRegionName: targetMap.name,
        triggeredByName: player.name,
      };
    }
    return null;
  }

  /** Phase 6: portals back to earlier worlds, and worlds with a Pase de Riesgo, skip the level check. */
  private portalLevelWaived(room: InternalRoom, fromRegionId: string, portal: PortalDef): boolean {
    if ((room.riskPasses ?? []).includes(portal.targetRegionId)) return true;
    const from = worldInfo(fromRegionId);
    const to = worldInfo(portal.targetRegionId);
    return Boolean(from && to && to.tier < from.tier);
  }

  /** Phase 6: Pase de Riesgo price for a level-locked portal, or why it is not allowed. */
  private riskPassQuote(room: InternalRoom, portal: PortalDef): { ok: true; price: number } | { ok: false; reason?: string } {
    const minLevel = portal.minLevel ?? 0;
    if (!minLevel || RISK_PASS_BLOCKED_REGIONS.includes(portal.targetRegionId) || portal.requiresFinalUnlock) {
      return { ok: false };
    }
    if (room.players.length === 0) return { ok: false };
    const lowest = Math.min(...party.groupMembers(room.players).map((p) => p.level ?? 1));
    const gap = minLevel - lowest;
    if (gap <= 0) return { ok: false };
    if (lowest < RISK_PASS_MIN_LEVEL || gap > RISK_PASS_MAX_GAP) {
      const need = Math.max(RISK_PASS_MIN_LEVEL, minLevel - RISK_PASS_MAX_GAP);
      return { ok: false, reason: `Pase de Riesgo: el más bajo del grupo necesita Nivel ${need}+.` };
    }
    return { ok: true, price: RISK_PASS_GOLD_PER_LEVEL * gap };
  }

  private riskPassPrompt(room: InternalRoom, player: PlayerState, portal: PortalDef, price: number): RiskPassPrompt {
    const target = getRegion(portal.targetRegionId);
    const info = worldInfo(portal.targetRegionId);
    return {
      portalX: portal.x,
      portalY: portal.y,
      targetRegionId: target.id,
      targetName: target.name,
      price,
      recommendedLevel: portal.minLevel ?? info?.minLv ?? 1,
      tier: info?.tier ?? 1,
      minLv: info?.minLv ?? portal.minLevel ?? 1,
      maxLv: info?.maxLv ?? portal.minLevel ?? 1,
      payerGold: player.gold ?? 0,
    };
  }

  /**
   * Phase 6: the player standing on a level-locked portal pays the Pase de Riesgo for the whole group.
   * The server recalculates the price and checks gold, position and phase, then walks through the portal.
   */
  public buyRiskPass(
    socketId: string,
    portalX: number,
    portalY: number
  ): { room: InternalRoom; payerName: string; price: number; targetName: string; outcome: MoveOutcome | null } | { error: string } {
    const binding = this.socketToBinding.get(socketId);
    if (!binding) return { error: 'No estás en ninguna sala.' };
    const room = this.rooms.get(binding.roomCode);
    if (!room || room.phase !== 'playing' || room.combat || room.activeInternalEvent) {
      return { error: 'Ahora no se puede usar el Pase de Riesgo.' };
    }
    const player = room.players.find((p) => p.id === binding.playerId);
    if (!player) return { error: 'Jugador no encontrado.' };
    const currentMap = getRegion(room.regionId);
    const portal = findPortalAt(currentMap, portalX, portalY);
    if (!portal || player.x !== portal.x || player.y !== portal.y || player.regionId !== room.regionId) {
      return { error: 'Tienes que estar sobre el portal.' };
    }
    const targetName = getRegion(portal.targetRegionId).name;
    if (this.portalLevelWaived(room, currentMap.id, portal)) {
      return { room, payerName: player.name, price: 0, targetName, outcome: this.tryPortal(room, player, currentMap, portal, Date.now()) };
    }
    const quote = this.riskPassQuote(room, portal);
    if (!quote.ok) return { error: quote.reason ?? 'Este portal no admite Pase de Riesgo.' };
    if ((player.gold ?? 0) < quote.price) {
      return { error: `Necesitas ${quote.price} monedas para el Pase de Riesgo.` };
    }
    player.gold = (player.gold ?? 0) - quote.price;
    room.riskPasses = room.riskPasses ?? [];
    if (!room.riskPasses.includes(portal.targetRegionId)) room.riskPasses.push(portal.targetRegionId);
    this.scheduleSave();
    const outcome = this.tryPortal(room, player, currentMap, portal, Date.now());
    return { room, payerName: player.name, price: quote.price, targetName, outcome };
  }

  /** Where the player of this connection stands. */
  public positionOf(socketId: string): { x: number; y: number; regionId: string } | undefined {
    const binding = this.socketToBinding.get(socketId);
    const player = binding && this.rooms.get(binding.roomCode)?.players.find((p) => p.id === binding.playerId);
    return player ? { x: player.x, y: player.y, regionId: player.regionId } : undefined;
  }

  /**
   * Walking speed limit. A slow connection delivers several steps at once, so what counts is the
   * average speed and not the time between two steps (a refused step makes the player jump back).
   */
  private takeStep(playerId: string, now: number): boolean {
    const stepMs = MOVE_COOLDOWN_MS * 0.8;
    const fullAt = Math.max(now, this.stepsFullAt.get(playerId) ?? 0) + stepMs;
    if (fullAt - now > MOVE_BURST_STEPS * stepMs) return false;
    this.stepsFullAt.set(playerId, fullAt);
    return true;
  }

  public movePlayer(socketId: string, direction: Direction, fromRegionId?: string): MoveOutcome | null {
    const binding = this.socketToBinding.get(socketId);
    if (!binding) return null;

    const room = this.rooms.get(binding.roomCode);
    if (!room || room.phase !== 'playing') return null;

    const player = room.players.find((p) => p.id === binding.playerId);
    if (!player) return null;

    const now = Date.now();
    if (this.inCutscene(room)) return null;
    // A step made on the map the group has just left
    if (fromRegionId && fromRegionId !== room.regionId) return null;

    const delta: Record<Direction, { dx: number; dy: number }> = {
      up: { dx: 0, dy: -1 },
      down: { dx: 0, dy: 1 },
      left: { dx: -1, dy: 0 },
      right: { dx: 1, dy: 0 },
    };
    const d = delta[direction];
    if (!d) return null;

    const currentMap = getRegion(room.regionId);
    const nextX = player.x + d.dx;
    const nextY = player.y + d.dy;

    // Phase 18: doors and bridges opened or closed by triggers count
    if (!this.roomWalkable(room, currentMap, nextX, nextY)) {
      return null;
    }
    // Phase 28: nobody walks through a villager (it may have moved there a moment ago)
    if (this.npcState(room).some((n) => !n.way && n.x === nextX && n.y === nextY)) {
      return { type: 'npc_blocked', room, player };
    }

    if (!this.takeStep(player.id, now)) return null;
    this.lastMoveAt.set(player.id, now);
    player.x = nextX;
    player.y = nextY;
    this.exploreAround(room);
    this.heatStep(room, player, currentMap);
    this.lavaStep(room, player, currentMap);
    this.startCutscene(room);

    const portal = findPortalAt(currentMap, nextX, nextY);
    if (portal) {
      const portalOutcome = this.tryPortal(room, player, currentMap, portal, now);
      if (portalOutcome) return portalOutcome;
    }

    const boardSpot = questBoardSpot(currentMap);
    const boardPortal =
      boardSpot && boardSpot.x === nextX && boardSpot.y === nextY
        ? currentMap.portals.find((candidate) => portalNeedsRoad(candidate.targetRegionId, candidate.minLevel)) ??
          currentMap.portals[0]
        : undefined;
    let questBoard: QuestBoardPayload | null = null;
    if (boardPortal) {
      const boardCooldownKey = `${room.code}:${player.id}:${nextX},${nextY}`;
      const readyAt = this.boardCooldowns.get(boardCooldownKey) ?? 0;
      if (now >= readyAt) {
        this.boardCooldowns.set(boardCooldownKey, now + 8_000);
        questBoard = this.describeBoard(room, currentMap.id, boardPortal);
      }
    }

    const landedTile = this.roomTileAt(room, currentMap, nextX, nextY);
    let openedChest: Extract<MoveOutcome, { type: 'moved' }>['openedChest'] = null;
    if (landedTile === 'chest') {
      const chest = findChestAt(currentMap, nextX, nextY);
      if (chest) {
        openedChest = this.tryOpenChest(room, player, chest.rarity, nextX, nextY, now);
      }
    }

    // Phase 29: walked into a visible enemy
    const patrol = this.patrolState(room).list.find((p) => p.out && p.x === nextX && p.y === nextY);

    // Phase 19: invasion monsters, treasure chests and the boss assault marker
    let gmFight: Extract<MoveOutcome, { type: 'moved' }>['gmFight'];
    let gmTouched = false;
    const g = this.gm.get(room.code);
    if (g && !patrol) {
      const here = (o: { x: number; y: number; regionId: string }) => o.x === nextX && o.y === nextY && o.regionId === room.regionId;
      const invIdx = g.invaders.findIndex(here);
      const chestIdx = g.chests.findIndex(here);
      gmTouched = invIdx !== -1 || chestIdx !== -1;
      if (invIdx !== -1) {
        const inv = g.invaders.splice(invIdx, 1)[0];
        const run = g.runs.find((r) => r.id === inv.runId);
        if (run) run.remaining = Math.max(0, run.remaining - 1);
        gmFight = { eliteChance: (run?.elitePct ?? 0) / 100 };
      } else if (chestIdx !== -1 && !openedChest) {
        const chest = g.chests.splice(chestIdx, 1)[0];
        const run = g.runs.find((r) => r.id === chest.runId);
        if (run) run.remaining = Math.max(0, run.remaining - 1);
        openedChest = this.grantChestReward(room, player, chest.rarity, this.gmMults(room));
      } else if (g.boss && here(g.boss)) {
        const run = g.runs.find((r) => r.id === g.boss!.runId);
        if (run?.bossRegion) gmFight = { bossRegion: run.bossRegion, bossEventId: run.id };
      }
    }

    const log: LogEntry[] = [];
    let bubble: string | undefined;
    const warn = (message: string): void => void log.push({ kind: 'warn', message, playerId: player.id });
    // Phase 13: hidden secret spots (look like grass). Phase 32: lost things and collectibles
    const pickedUp = this.trySidePickUp(room, player, nextX, nextY);
    const secretNotice = this.trySecretSpot(room, player, currentMap.id, nextX, nextY);
    if (pickedUp || secretNotice) {
      if (pickedUp) log.push({ kind: 'loot', message: pickedUp });
      if (secretNotice) log.push(...secretNotice);
    } else if (landedTile === 'spring') {
      const springKey = `${room.code}:${room.regionId}:${nextX},${nextY}`;
      const readyAt = this.springCooldowns.get(springKey) ?? 0;
      if (now >= readyAt) {
        this.springCooldowns.set(springKey, now + SPRING_COOLDOWN_MS);
        let healedTotal = 0;
        for (const member of room.players) {
          const before = member.hp;
          member.hp = Math.min(member.maxHp, member.hp + Math.max(1, Math.round(member.maxHp * SPRING_HEAL_PCT)));
          healedTotal += member.hp - before;
        }
        bubble = healedTotal > 0 ? `💧 El grupo recupera ${Math.round(SPRING_HEAL_PCT * 100)}% de Vida` : '💧 El grupo ya tiene la Vida al máximo';
      }
    } else if (isOpenGround(landedTile) && !patrol && !currentMap.interior) {
      const surpriseReadyAt = this.surpriseCooldowns.get(room.code) ?? 0;
      if (now >= surpriseReadyAt && Math.random() < 0.06) {
        this.surpriseCooldowns.set(room.code, now + 35_000);
        if (Math.random() < 0.6) {
          const found = Math.max(1, this.cutGold(room, 6));
          player.gold = (player.gold ?? 0) + found;
          log.push({ kind: 'loot', message: `+${found} oro`, playerId: player.id });
        } else {
          player.hp = Math.min(player.maxHp, player.hp + 3);
          bubble = '🍎 +3 Vida';
        }
      }
    }

    let hitBlueCreature = false;
    if (
      room.blueCreature &&
      room.blueCreature.regionId === currentMap.id &&
      room.blueCreature.x === nextX &&
      room.blueCreature.y === nextY
    ) {
      hitBlueCreature = true;
    }

    const secretPortalPrompt = null;

    let openBossTile = false;
    if (landedTile === 'boss') {
      room.monsterKeys = room.monsterKeys ?? {};
      const keysOf = monsterKeyRegion(room.regionId);
      const have = room.monsterKeys[keysOf] ?? 0;
      const tileKey = `${room.code}:${room.regionId}:${nextX},${nextY}`;
      const cooling = now < (this.combatTileCooldowns.get(tileKey) ?? 0);
      const bossLeft = this.bossCooldownText(room);
      if (bossLeft) {
        warn(bossLeft);
      } else if (have < 2) {
        warn('Hacen falta 2 llaves de monstruo de este reino.');
      } else if (cooling) {
        warn('El jefe todavía se está recuperando.');
      } else {
        room.monsterKeys[keysOf] = have - 2;
        openBossTile = true;
      }
    }
    // Phase 21B: a fight or event square still resting says so and starts nothing
    let tileResting = false;
    const finalBossTile = currentMap.id === 'camara-final' && landedTile === 'combat';
    if (!patrol && !hitBlueCreature && (landedTile === 'combat' || landedTile === 'captain' || landedTile === 'event')) {
      const tileKey = `${room.code}:${room.regionId}:${nextX},${nextY}`;
      const readyAt = (landedTile === 'event' ? this.eventTileCooldowns : this.combatTileCooldowns).get(tileKey) ?? 0;
      const bossLeft = finalBossTile ? this.bossCooldownText(room) : null;
      tileResting = now < readyAt || Boolean(bossLeft);
      if (bossLeft) warn(bossLeft);
      else if (tileResting) {
        const left = this.timeLeftText(readyAt - now);
        warn(landedTile === 'event' ? `Aquí no pasa nada nuevo. Vuelve en ${left}.` : `Aquí ya no quedan enemigos. Vuelve en ${left}.`);
      }
    }

    // Phase 18: a trigger (sign, NPC, trap, door switch...) under the player
    const trig = this.runTrigger(room, player, currentMap.id, nextX, nextY);
    if (trig) log.push(...trig.log);
    bubble = trig?.bubble ?? bubble;
    const trigTakesOver = Boolean(trig?.fight || trig?.event);

    this.scheduleSave();
    return {
      type: 'moved',
      room,
      player,
      ...(trig?.dialogue ? { dialogue: trig.dialogue } : {}),
      ...(trig?.fight ? { triggerFight: trig.fight } : {}),
      ...(trig?.event ? { triggerEvent: trig.event } : {}),
      ...(trig?.changed || gmTouched || pickedUp ? { stateChanged: true } : {}),
      ...(gmFight && !trigTakesOver ? { gmFight } : {}),
      ...(patrol && !trigTakesOver ? { patrolId: patrol.id } : {}),
      steppedOnEventTile: landedTile === 'event' && !tileResting && !trigTakesOver,
      steppedOnCombatTile:
        !trigTakesOver &&
        !tileResting &&
        (landedTile === 'combat' || landedTile === 'captain' || hitBlueCreature || openBossTile),
      isBossCombatTile: openBossTile || finalBossTile,
      steppedOnShopTile: landedTile === 'shop',
      steppedOnMinigameTile: landedTile === 'minigame',
      steppedOnSecretQuestionTile: landedTile === 'secret_question',
      steppedOnSlotTile: landedTile === 'slot',
      questBoard,
      secretPortalPrompt,
      hitBlueCreature,
      log,
      ...(bubble ? { bubble } : {}),
      openedChest,
      tileX: nextX,
      tileY: nextY,
    };
  }

  /** Phase 18: the tile of a square for this room (trigger switches applied). */
  private roomTileAt(room: InternalRoom, map: RegionMap, x: number, y: number): TileType | undefined {
    const ch = room.switchedTiles?.[map.id]?.[`${x},${y}`];
    if (ch && SWITCH_CHAR_TILE[ch]) return SWITCH_CHAR_TILE[ch];
    return map.tiles[y]?.[x];
  }

  private roomWalkable(room: InternalRoom, map: RegionMap, x: number, y: number): boolean {
    if (x < 0 || y < 0 || x >= map.width || y >= map.height) return false;
    const tile = this.roomTileAt(room, map, x, y);
    return tile !== undefined && !isSolid(tile) && !decorBlocked(map).has(`${x},${y}`);
  }

  /** Phase 18: the map the players see (a copy with switched squares when a trigger changed some). */
  private publicMap(room: InternalRoom): RegionMap {
    const map = getRegion(room.regionId);
    const switched = room.switchedTiles?.[map.id];
    const keys = switched ? Object.keys(switched) : [];
    const lit = this.litBraziers(room, map);
    if (!keys.length && !lit.size) return map;
    const tiles = map.tiles.map((row) => row.slice());
    for (const key of keys) {
      const [x, y] = key.split(',').map(Number);
      const tile = SWITCH_CHAR_TILE[switched![key]];
      if (tile && tiles[y]?.[x] !== undefined) tiles[y][x] = tile;
    }
    const changes = [...keys.sort().map((k) => `${k}=${switched![k]}`), ...[...lit].map((p) => `${p.x},${p.y}=lit`)];
    return {
      ...map,
      tiles,
      ...(lit.size ? { decor: map.decor!.map((p) => (lit.has(p) ? { ...p, id: BRAZIER_LIT } : p)) } : {}),
      switchKey: changes.join(';'),
    };
  }

  /** Phase 42: the unlit braziers of the map that this room has lit. */
  private litBraziers(room: InternalRoom, map: RegionMap): Set<DecorPiece> {
    if (!room.litBraziers?.length) return new Set();
    const lit = getMapContent(map.id).triggers.filter((t) => t.lights && room.litBraziers!.includes(`${map.id}:${t.id}`));
    return new Set(lit.flatMap((t) => braziersBy(map.decor, t.x, t.y)));
  }

  /** Phase 18: runs the actions of the trigger under the player, in order. */
  private runTrigger(room: InternalRoom, player: PlayerState, regionId: string, x: number, y: number): TriggerResult | null {
    const trigger: MapTrigger | undefined = getMapContent(regionId).triggers.find((t) => t.x === x && t.y === y);
    if (!trigger || !isTime(trigger.when, Date.now())) return null;
    const firedKey = `${regionId}:${trigger.id}`;
    const pressed = trigger.opensStairs ? this.pressSwitch(room, regionId, trigger.id) : null;
    const result: TriggerResult = { log: pressed?.log ?? [], ...(pressed?.bubble ? { bubble: pressed.bubble } : {}), changed: trigger.once || pressed !== null };
    if (trigger.once) {
      room.triggersFired = room.triggersFired ?? [];
      if (room.triggersFired.includes(firedKey)) return pressed ? result : null;
      room.triggersFired.push(firedKey);
    }
    if (trigger.lights && !room.litBraziers?.includes(firedKey)) {
      room.litBraziers = [...(room.litBraziers ?? []), firedKey];
      result.changed = true;
    }
    for (const action of trigger.actions) {
      switch (action.type) {
        case 'text':
          result.dialogue = [...(result.dialogue ?? []), ...action.lines];
          break;
        case 'hp': {
          const before = player.hp;
          const delta = Math.round((player.maxHp * action.pct) / 100) || Math.sign(action.pct);
          player.hp = Math.max(1, Math.min(player.maxHp, player.hp + delta));
          const diff = player.hp - before;
          if (diff) result.bubble = diff < 0 ? `💥 -${-diff} Vida` : `💚 +${diff} Vida`;
          result.changed = true;
          break;
        }
        case 'gold': {
          const before = player.gold ?? 0;
          player.gold = Math.max(0, before + (action.amount > 0 ? this.cutGold(room, action.amount) : action.amount));
          const diff = player.gold - before;
          if (diff > 0) result.log.push({ kind: 'loot', message: `+${diff} oro`, playerId: player.id });
          else if (diff < 0) result.log.push({ kind: 'warn', message: `Pierdes ${-diff} oro`, playerId: player.id });
          result.changed = true;
          break;
        }
        case 'item': {
          const itemId = isRetired(action.itemId) ? this.capItem(room, action.itemId) : action.itemId;
          const name = ITEMS_BY_ID[itemId]?.name ?? itemId;
          result.log.push(
            this.addItemToInventory(player, itemId)
              ? { kind: 'loot', message: `+1 ${name}`, playerId: player.id }
              : { kind: 'warn', message: `Mochila llena: no puedes llevar ${name}`, playerId: player.id }
          );
          result.changed = true;
          break;
        }
        case 'switch': {
          room.switchedTiles = room.switchedTiles ?? {};
          const mine = (room.switchedTiles[regionId] = room.switchedTiles[regionId] ?? {});
          for (const [sx, sy] of action.squares) {
            const key = `${sx},${sy}`;
            if (mine[key] !== undefined) delete mine[key];
            else mine[key] = action.to;
          }
          if (!Object.keys(mine).length) delete room.switchedTiles[regionId];
          // nobody stays stuck inside a square that became a wall or water
          const map = getRegion(regionId);
          for (const p of room.players) {
            if (p.regionId === regionId && !this.roomWalkable(room, map, p.x, p.y)) {
              const spot = findWalkableNearby(map, p.x, p.y, 0);
              if (this.roomWalkable(room, map, spot.x, spot.y)) {
                p.x = spot.x;
                p.y = spot.y;
              }
            }
          }
          result.changed = true;
          break;
        }
        case 'fight':
          if (!result.fight && !result.event) result.fight = { enemies: action.enemies, elite: action.elite };
          break;
        case 'event': {
          if (result.fight || result.event) break;
          const ev = action.event ?? (action.eventId ? findEventById(action.eventId) : undefined);
          if (ev) result.event = ev;
          break;
        }
      }
    }
    return result;
  }

  /** Phase 8: "¡X ha alcanzado al grupo!" when an Aprendiz levels out of it. */
  private checkCaughtUp(room: InternalRoom): void {
    const prev = this.aprendizSeen.get(room.code) ?? new Map<string, number>();
    const next = new Map<string, number>();
    for (const p of room.players) {
      if (party.isAprendiz(p, room.players)) next.set(p.id, p.level ?? 1);
    }
    for (const [id, level] of prev) {
      if (next.has(id)) continue;
      const p = room.players.find((x) => x.id === id);
      if (p && p.connected && (p.level ?? 1) > level) {
        this.roomNotices.push({ code: room.code, kind: 'party', message: `¡${p.name} ha alcanzado al grupo!` });
      }
    }
    this.aprendizSeen.set(room.code, next);
  }

  /** Phase 8: room messages waiting to be sent (the server sends them every half second). */
  public drainRoomNotices(): Array<LogEntry & { code: string }> {
    for (const room of this.rooms.values()) this.checkCaughtUp(room);
    const out = this.roomNotices;
    this.roomNotices = [];
    return out;
  }

  /** Phase 8: the room a player is in (for the catch-up EXP multiplier). */
  private roomOfPlayer(player: PlayerState): InternalRoom | null {
    for (const room of this.rooms.values()) {
      if (room.players.includes(player)) return room;
    }
    return null;
  }

  /** Players by level, lowest first. */
  private lowestFirst(room: InternalRoom): PlayerState[] {
    return [...room.players].sort((a, b) => (a.level ?? 1) - (b.level ?? 1));
  }

  /** `cut` and `catchup`: from before a shared reward (default: the ones of the room now). */
  private grantXp(player: PlayerState, amount: number, roomHint?: InternalRoom, cut?: number, catchup?: number): { levels: number; gained: number } {
    if (amount <= 0) return { levels: 0, gained: 0 };
    player.level = player.level ?? 1;
    // Phase 8: players behind the highest one get x2/x3/x4
    const room = roomHint ?? this.roomOfPlayer(player);
    const mult = (catchup ?? (room ? party.catchupMult(player, room.players) : 1)) * (player.race === 'Human' ? HUMAN_XP_MULT : 1) * (1 + traits.gearStat(player, 'xp')) * (player.testBoost ? TEST_BOOST.xp : 1);
    // Phase 21B: the overlevel cut is on all EXP (an Aprendiz ignores it)
    const over = !room || party.isAprendiz(player, room.players) ? 1 : cut ?? this.overlevelFactor(room);
    const gained = Math.max(1, Math.round(amount * over * mult));
    player.xp = (player.xp ?? 0) + gained;
    let levels = 0;
    while (player.xp >= xpForNextLevel(player.level)) {
      this.levelUpOnce(player, room);
      levels += 1;
    }
    return { levels, gained };
  }

  private levelUpOnce(player: PlayerState, room: InternalRoom | null): void {
    const before = { hp: player.maxHp, atk: player.attackMod, def: player.ac, title: titleForLevel(player.level) };
    player.xp -= xpForNextLevel(player.level);
    player.level += 1;
    const unlocks: string[] = [];
    if (skillPointOnLevel(player.level)) {
      player.skillPoints = (player.skillPoints ?? 0) + 1;
      unlocks.push('+1 punto de habilidad');
    }
    if (talentPointsTotal(player.level) > talentPointsTotal(player.level - 1)) unlocks.push('+1 punto de talento');
    player.maxHp += HP_PER_LEVEL;
    player.hp = Math.min(player.maxHp, player.hp + HP_PER_LEVEL);
    player.attackMod += ATK_PER_LEVEL;
    if (player.level % DEF_LEVEL_STEP === 0) player.ac += 1;
    this.syncSubclassHp(player);

    for (const [group, level] of Object.entries(COMBAT_GROUP_UNLOCK)) {
      if (level === player.level) unlocks.push(`Botón ${COMBAT_GROUP_NAMES[group as CombatGroup]} en combate`);
    }
    if (player.level === SUBCLASS_MIN_LEVEL && !player.subclass) unlocks.push('Ya puedes elegir subclase');

    const rarity = milestoneChest(player.level);
    const milestone = rarity ? this.grantMilestoneChest(player, rarity, room) : null;
    if (!room) return;

    // Several levels in one go are shown as one banner
    const title = titleForLevel(player.level);
    let entry = this.levelUps.find((u) => u.playerId === player.id && u.code === room.code);
    if (!entry) {
      entry = {
        code: room.code,
        playerId: player.id,
        playerName: player.name,
        payload: { fromLevel: player.level - 1, toLevel: player.level, gains: { hp: 0, atk: 0, def: 0 }, unlocks: [], milestones: [] },
      };
      this.levelUps.push(entry);
    }
    const up = entry.payload;
    up.toLevel = player.level;
    up.gains.hp += player.maxHp - before.hp;
    up.gains.atk += player.attackMod - before.atk;
    up.gains.def += player.ac - before.def;
    up.unlocks.push(...unlocks);
    if (milestone) up.milestones.push(milestone);
    if (title && title !== before.title) up.title = title;
  }

  /** Phase 20: chest of a milestone level: gold and an item, no EXP. With a full bag the item is sold, never lost. */
  private grantMilestoneChest(player: PlayerState, wanted: ItemRarity, room: InternalRoom | null): MilestoneReward {
    const rarity = this.capRarity(room, wanted);
    const loot = this.rollChestLoot(room, player, rarity);
    const def = loot.itemId ? ITEMS_BY_ID[loot.itemId] : undefined;
    const soldFor = def && loot.inventoryFull ? sellPrice(def.rarity) : undefined;
    if (soldFor) player.gold += soldFor;
    return {
      level: player.level,
      rarity,
      gold: loot.gold,
      itemId: loot.itemId,
      itemName: loot.itemName,
      ...(soldFor ? { soldFor } : {}),
    };
  }

  /** Phase 20: level-ups waiting to be sent (the server sends them every half second). */
  public drainLevelUps(): LevelUpNotice[] {
    const out = this.levelUps;
    this.levelUps = [];
    return out;
  }

  // ---------------------------------------------------------------------------
  // Phase 9: subclasses
  // ---------------------------------------------------------------------------

  /** Guardián (+10% max HP) and 2 trophies of Gruk (+8%), kept in step with level-ups and gear. */
  private syncSubclassHp(player: PlayerState): void {
    const had = (player.subclassHpBonus ?? 0) + (player.trophyHpBonus ?? 0);
    const base = player.maxHp - had - (player.testBoost?.hp ?? 0);
    player.subclassHpBonus = player.subclass === 'guardian' ? Math.round(base * RACE_TUNING.guardianHpPct) : 0;
    player.trophyHpBonus = setPiecesOf(player, 'gruk') >= 2 ? Math.round(base * TRAIT.trophyHp) : 0;
    const want = player.subclassHpBonus + player.trophyHpBonus;
    if (want === had) return;
    player.maxHp = Math.max(1, player.maxHp - had + want);
    player.hp = Math.max(1, Math.min(player.maxHp, player.hp + Math.max(0, want - had)));
  }

  /** Re-applies forged armor/amulet bonuses when the subclass changes. */
  private forgeGearDelta(player: PlayerState, from: SubclassId | null | undefined, to: SubclassId | null | undefined): void {
    for (const id of wornIds(player)) {
      const def = ITEMS_BY_ID[id];
      const level = player.itemUpgrades?.[id] ?? 0;
      if (!def || level <= 0) continue;
      const diff = forgeStat(def.kind, level, to) - forgeStat(def.kind, level, from);
      if (def.kind === 'armor') player.ac += diff;
      if (def.kind === 'amulet') player.luckBonus = Math.max(0, (player.luckBonus ?? 0) + diff);
    }
  }

  /** Saves from before Phase 9 have the old flat subclass perks in their stats: take them out once. */
  private migrateSubclass(player: PlayerState): void {
    if (player.subclassV === 2) return;
    player.subclassV = 2;
    player.subclassHpBonus = player.subclassHpBonus ?? 0;
    const sub = player.subclass;
    if (!sub) return;
    if (sub === 'knight' || sub === 'mage' || sub === 'summoner') player.attackMod -= 1;
    else if (sub === 'rogue') player.luckBonus = Math.max(0, (player.luckBonus ?? 0) - 1);
    else if (sub === 'explorer' || sub === 'dancer') player.luckBonus = Math.max(0, (player.luckBonus ?? 0) - 2);
    else if (sub === 'guardian') {
      player.maxHp = Math.max(1, player.maxHp - 4);
      player.hp = Math.max(1, Math.min(player.maxHp, player.hp));
      player.ac -= 1;
    } else if (sub === 'forgemaster') player.attackMod -= 2;
    else if (sub === 'berserker') {
      player.attackMod -= 3;
      player.ac += 1;
    }
    this.forgeGearDelta(player, null, sub);
    this.syncSubclassHp(player);
  }

  private countInventorySlots(player: PlayerState): number {
    return Object.values(player.inventory ?? {}).filter((qty) => qty > 0).length;
  }

  private addItemToInventory(player: PlayerState, itemId: string): boolean {
    player.inventory = player.inventory ?? {};
    if ((player.inventory[itemId] ?? 0) > 0) {
      player.inventory[itemId] += 1;
      return true;
    }
    if (this.countInventorySlots(player) >= MAX_INVENTORY_SLOTS) {
      return false;
    }
    player.inventory[itemId] = 1;
    return true;
  }

  /** Gold and one item of a chest (no EXP). */
  private rollChestLoot(room: InternalRoom | null, player: PlayerState, rarity: ItemRarity, goldMult = 1) {
    const goldByRarity: Record<ItemRarity, number> = {
      comun: 15,
      raro: 30,
      epico: 55,
      legendario: CHEST_LEGENDARY_GOLD,
      maldita: 55,
      exclusivo: 55,
    };
    // Same item pool as drops; a "legendario" result gives an épico item + gold. Exclusivos never come from chests.
    const poolRarity: ItemRarity = rarity === 'legendario' || rarity === 'exclusivo' ? 'epico' : rarity;
    const gold = Math.round(goldByRarity[rarity] * traits.goldMult(player) * goldMult * (room ? this.overlevelFactor(room) : 1));
    player.gold = (player.gold ?? 0) + gold;

    const pool = gearPool(this.capRarity(room, poolRarity), room ? areaHub(room.regionId) : undefined);
    const pickedId = pool[Math.floor(Math.random() * pool.length)];
    const itemDef = pickedId ? ITEMS_BY_ID[pickedId] : undefined;
    const added = itemDef ? this.addItemToInventory(player, itemDef.id) : false;

    return {
      gold,
      itemId: itemDef?.id,
      itemName: itemDef?.name,
      inventoryFull: itemDef ? !added : false,
    };
  }

  private grantChestReward(room: InternalRoom, player: PlayerState, rarity: ItemRarity, mult: { gold: number; xp: number } = { gold: 1, xp: 1 }) {
    const loot = this.rollChestLoot(room, player, rarity, mult.gold);
    const xp = this.grantXp(player, chestXp(rarity, this.worldLevel(room)) * mult.xp, room).gained;
    const craft = crafting.chestGain(player, room.regionId, rarity);
    return { playerId: player.id, playerName: player.name, rarity, xp, ...loot, craft };
  }

  /** Phase 6: rolls a drop rarity (comun/raro/epico/maldita) for a world tier. */
  private rollDropRarity(tier: number): ItemRarity {
    const odds = dropOddsForTier(tier);
    const order: ItemRarity[] = ['comun', 'raro', 'epico', 'maldita'];
    let roll = Math.random() * 100;
    for (let i = 0; i < order.length; i++) {
      if (roll < odds[i]) return order[i];
      roll -= odds[i];
    }
    return 'comun';
  }

  /** Phase 8: group level = average of the players who are not Aprendiz. */
  private avgPartyLevel(room: InternalRoom): number {
    return party.groupLevel(room.players);
  }

  /** Phase 6: highest world tier the group has visited (the "normal drop table" outside fights). */
  private highestVisitedTier(room: InternalRoom): number {
    return highestTier(room.visitedRegions);
  }

  /** Phase 6: tier of a world (special rooms use the highest visited tier). */
  private tierOf(room: InternalRoom, regionId: string): number {
    return worldInfo(regionId)?.tier ?? this.highestVisitedTier(room);
  }

  /**
   * Phase 6: enemy level L. Average party level clamped to the world's range; while the party is
   * below minLv (Pase de Riesgo) L = average + 1, at most minLv.
   */
  private worldSpawn(room: InternalRoom, regionId: string): WorldSpawn {
    const avg = this.avgPartyLevel(room);
    const info = worldInfo(regionId);
    if (!info) return { tier: this.highestVisitedTier(room), level: avg, map: regionId };
    const level = avg < info.minLv ? Math.min(info.minLv, avg + 1) : Math.min(avg, info.maxLv);
    return { tier: info.tier, level, map: regionId };
  }

  /** Level range of a map; special rooms use the highest world the group has visited. */
  private worldRange(room: InternalRoom, regionId = room.regionId): { minLv: number; maxLv: number } {
    const info = worldInfo(regionId);
    if (info) return info;
    const tier = this.highestVisitedTier(room);
    const id = (room.visitedRegions ?? []).find((r) => worldInfo(r)?.tier === tier);
    return (id && worldInfo(id)) || WORLD_LEVELS.valderroble;
  }

  /** Phase 21B: W = party level clamped to the map's range. All EXP that is not from an enemy uses it. */
  private worldLevel(room: InternalRoom): number {
    const { minLv, maxLv } = this.worldRange(room);
    return Math.max(minLv, Math.min(maxLv, Math.floor(this.avgPartyLevel(room))));
  }

  /** Phase 21B: all EXP and gold x0.6 per party level above the world's maxLv (min 5%). */
  private overlevelFactor(room: InternalRoom, regionId = room.regionId): number {
    return overlevelMult(this.avgPartyLevel(room), this.worldRange(room, regionId).maxLv);
  }

  private cutGold(room: InternalRoom, gold: number): number {
    return Math.round(gold * this.overlevelFactor(room));
  }

  /** Phase 21B: tier-1 worlds give at most raro (exclusive items do not pass through here). */
  private capRarity(room: InternalRoom | null, rarity: ItemRarity): ItemRarity {
    if (!room || rarity === 'comun' || rarity === 'exclusivo') return rarity;
    return this.tierOf(room, room.regionId) <= RARO_CAP_MAX_TIER ? 'raro' : rarity;
  }

  private capItem(room: InternalRoom, itemId: string): string {
    const def = ITEMS_BY_ID[itemId];
    // Phase 52: a map may still name a retired legendario
    const gone = isRetired(itemId);
    if (!def || (!gone && this.capRarity(room, def.rarity) === def.rarity)) return itemId;
    const raros = gearPool(gone ? this.capRarity(room, 'epico') : 'raro');
    const same = raros.filter((id) => ITEMS_BY_ID[id].kind === def.kind);
    const pool = same.length > 0 ? same : raros;
    return pool[Math.floor(Math.random() * pool.length)] ?? itemId;
  }

  private timeLeftText(ms: number): string {
    return ms <= 59_000 ? `${Math.max(1, Math.ceil(ms / 1000))} s` : `${countdown(ms)} min`;
  }

  /** Phase 21B: "the boss comes back in..." while the boss of this map rests, or null. */
  private bossCooldownText(room: InternalRoom): string | null {
    const left = (room.bossReadyAt?.[enemyRegionFor(room.regionId)] ?? 0) - Date.now();
    return left > 0 ? `El jefe se está recuperando. Vuelve en ${this.timeLeftText(left)}.` : null;
  }

  private restBoss(room: InternalRoom): void {
    room.bossReadyAt = { ...(room.bossReadyAt ?? {}), [enemyRegionFor(room.regionId)]: Date.now() + BOSS_COOLDOWN_MS };
  }

  private giveDrop(player: PlayerState, itemId: string): LootDrop | null {
    const def = ITEMS_BY_ID[itemId];
    if (!def) return null;
    const added = this.addItemToInventory(player, itemId);
    return { itemId, itemName: def.name, rarity: def.rarity, lost: !added || undefined };
  }

  /**
   * Item drops after a win, rolled per player. Normal: 35% by level rarity. Elites and bosses: always one, a step better.
   * Phase 52: the prize of a boss are its material and the blueprints of its trophies (crafting.fightGain).
   */
  private rollFightLoot(room: InternalRoom, bossRegionId: string | null, eliteFight = false, celestial = false): Record<string, LootDrop[]> {
    const loot: Record<string, LootDrop[]> = {};
    // Phase 6: drops by world, not player level
    const tier = this.tierOf(room, room.regionId);
    const exclusiveId = !bossRegionId && !celestial ? EXCLUSIVE_BY_REGION[areaHub(room.regionId)] : undefined;
    room.bossesBeaten = room.bossesBeaten ?? [];
    if (bossRegionId && !room.bossesBeaten.includes(bossRegionId)) room.bossesBeaten.push(bossRegionId);
    for (const p of room.players) {
      const drops: LootDrop[] = [];
      if (eliteFight || bossRegionId) {
        // Phase 4: elite = guaranteed drop, one rarity step better (max épico)
        const base = this.rollDropRarity(tier);
        const rarity: ItemRarity = base === 'comun' ? 'raro' : 'epico';
        const pool = gearPool(this.capRarity(room, rarity), areaHub(room.regionId));
        const id = pool[Math.floor(Math.random() * pool.length)];
        const d = id ? this.giveDrop(p, id) : null;
        if (d) drops.push(d);
      } else if (Math.random() < NORMAL_DROP_CHANCE) {
        const pool = gearPool(this.capRarity(room, this.rollDropRarity(tier)), areaHub(room.regionId));
        const id = pool[Math.floor(Math.random() * pool.length)];
        const d = id ? this.giveDrop(p, id) : null;
        if (d) drops.push(d);
      }
      // Phase 6: the world's exclusive item (4% per player, 20% from elites)
      if (exclusiveId && Math.random() < (eliteFight ? EXCLUSIVE_ELITE_DROP_CHANCE : EXCLUSIVE_DROP_CHANCE)) {
        const d = this.giveDrop(p, exclusiveId);
        if (d) drops.push(d);
      }
      if (drops.length > 0) loot[p.id] = drops;
    }
    return loot;
  }

  private tryOpenChest(
    room: InternalRoom,
    player: PlayerState,
    rarity: ItemRarity,
    x: number,
    y: number,
    now: number
  ) {
    const chestKey = `${room.code}:${room.regionId}:${x},${y}`;
    const readyAt = this.chestTileCooldowns.get(chestKey) ?? 0;
    if (now < readyAt) return null;
    this.chestTileCooldowns.set(chestKey, now + CHEST_RESPAWN_MS);

    return this.grantChestReward(room, player, rarity, this.gmMults(room));
  }

  public completeMinigame(
    socketId: string,
    payload: {
      game: 'memory' | 'reflex' | 'chest_guess' | 'riddle' | 'arena';
      difficulty: 'normal' | 'dificil';
      score: number;
    }
  ):
    | {
        room: InternalRoom;
        chest: {
          playerId: string;
          playerName: string;
          rarity: ItemRarity;
          gold: number;
          xp: number;
          itemId?: string;
          itemName?: string;
          inventoryFull?: boolean;
        };
      }
    | { error: string } {
    const binding = this.socketToBinding.get(socketId);
    if (!binding) return { error: 'No estás en ninguna sala.' };

    const room = this.rooms.get(binding.roomCode);
    if (!room || room.phase !== 'playing') {
      return { error: 'Solo puedes completar minijuegos mientras exploras.' };
    }
    if (!MINIGAMES_ENABLED) return { error: 'Los minijuegos están desactivados.' };

    const player = room.players.find((p) => p.id === binding.playerId);
    if (!player) return { error: 'Personaje no encontrado.' };

    const now = Date.now();
    const lastAt = this.minigameCooldowns.get(player.id) ?? 0;
    if (now - lastAt < MINIGAME_COOLDOWN_MS) {
      const waitSec = Math.max(1, Math.ceil((MINIGAME_COOLDOWN_MS - (now - lastAt)) / 1000));
      return { error: `Debes esperar ${waitSec}s antes de jugar otro minijuego.` };
    }
    this.minigameCooldowns.set(player.id, now);

    const score = Math.max(0, Math.floor(Number(payload.score) || 0));
    const isHard = payload.difficulty === 'dificil';
    let rarity: ItemRarity = 'comun';

    if (payload.game === 'memory') {
      if (isHard) {
        if (score >= 3) rarity = 'legendario';
        else if (score === 2) rarity = 'epico';
        else if (score === 1) rarity = 'raro';
      } else {
        if (score >= 3) rarity = 'epico';
        else if (score === 2) rarity = 'raro';
      }
    } else {
      if (isHard) {
        if (score >= 12) rarity = 'legendario';
        else if (score >= 8) rarity = 'epico';
        else if (score >= 5) rarity = 'raro';
      } else {
        if (score >= 12) rarity = 'epico';
        else if (score >= 8) rarity = 'raro';
      }
    }

    const chest = this.grantChestReward(room, player, rarity);
    this.scheduleSave();
    return { room, chest };
  }

  public async triggerEventForRoom(params: {
    roomCode: string;
    triggeredByName: string;
    triggerType: EventTriggerType;
    tileX?: number;
    tileY?: number;
    triggerContext?: string;
    /** Phase 18: a fixed event (from a trigger) instead of a random one. */
    fixedEvent?: DmEvent;
  }): Promise<{ room: InternalRoom } | null> {
    const initialRoom = this.rooms.get(params.roomCode);
    if (!initialRoom || initialRoom.phase !== 'playing' || initialRoom.activeInternalEvent) {
      return null;
    }
    if (this.pendingEventRooms.has(initialRoom.code)) {
      return null;
    }

    const now = Date.now();
    let tileKey: string | undefined;
    if (
      params.triggerType === 'event' &&
      params.tileX !== undefined &&
      params.tileY !== undefined
    ) {
      tileKey = `${initialRoom.code}:${initialRoom.regionId}:${params.tileX},${params.tileY}`;
      const cooldownUntil = this.eventTileCooldowns.get(tileKey) ?? 0;
      if (now < cooldownUntil) {
        return null;
      }
      this.eventTileCooldowns.set(tileKey, now + EVENT_TILE_COOLDOWN_MS);
    }

    const expectedRegionId = initialRoom.regionId;
    let started = false;
    this.pendingEventRooms.add(initialRoom.code);

    try {
      const region = getRegion(expectedRegionId);
      // Phase 18: a ! square with an event from the editor always shows that event
      const tileEvent =
        params.tileX !== undefined && params.tileY !== undefined
          ? getMapContent(region.id).tileEvents[`${params.tileX},${params.tileY}`]
          : undefined;
      // Phase 30: some events only happen at night
      const night = hasSky(region) && isTime('night', now) && Math.random() < NIGHT_EVENT_CHANCE ? pickNightEvent(initialRoom.recentEventIds) : null;
      const fixed = params.fixedEvent ?? (params.triggerType === 'event' ? tileEvent : undefined) ?? night;
      const result = fixed ? { event: fixed, source: 'fallback' as const } : await generateEventForParty({
        regionId: region.id,
        regionName: region.name,
        regionSubtitle: region.subtitle,
        tileX: params.tileX,
        tileY: params.tileY,
        triggerContext: params.triggerContext,
        party: initialRoom.players.map((p) => ({
          name: p.name,
          playerClass: p.playerClass,
          hp: p.hp,
          maxHp: p.maxHp,
        })),
        avoidEventIds: initialRoom.recentEventIds ?? [],
      });

      const currentRoom = this.rooms.get(params.roomCode);
      if (
        !currentRoom ||
        currentRoom.players.length === 0 ||
        currentRoom.phase !== 'playing' ||
        currentRoom.activeInternalEvent
      ) {
        return null;
      }
      if (params.triggerType === 'event' && currentRoom.regionId !== expectedRegionId) {
        return null;
      }

      currentRoom.activeInternalEvent = {
        event: result.event,
        votes: {},
        triggeredByName: params.triggeredByName,
        triggerType: params.triggerType,
        source: result.source,
        startedAt: Date.now(),
        tileKey,
      };
      currentRoom.phase = 'event';
      currentRoom.recentEventIds = [
        result.event.id,
        ...(currentRoom.recentEventIds ?? []).filter((id) => id !== result.event.id),
      ].slice(0, 12);

      started = true;
      this.scheduleSave();
      return { room: currentRoom };
    } finally {
      // An event that never opened does not leave its square resting
      if (!started && tileKey) this.eventTileCooldowns.delete(tileKey);
      this.pendingEventRooms.delete(initialRoom.code);
    }
  }

  public voteEvent(socketId: string, choiceId: string): VoteOutcome | null {
    const binding = this.socketToBinding.get(socketId);
    if (!binding) return null;

    const room = this.rooms.get(binding.roomCode);
    if (!room || room.phase !== 'event' || !room.activeInternalEvent) return null;

    const player = room.players.find((p) => p.id === binding.playerId);
    if (!player) return null;

    const active = room.activeInternalEvent;
    const isValidChoice = active.event.choices.some((c) => c.id === choiceId);
    if (!isValidChoice) return null;

    active.votes[player.id] = choiceId;

    const connectedPlayers = room.players.filter((p) => p.connected);
    const allConnectedVoted =
      connectedPlayers.length > 0 &&
      connectedPlayers.every((p) => Boolean(active.votes[p.id]));

    if (allConnectedVoted) {
      const outcome = this.resolveActiveEvent(room);
      return { type: 'resolved', outcome };
    }

    this.scheduleSave();
    return {
      type: 'updated',
      room,
      activeEvent: this.toPublicActiveEvent(active)!,
    };
  }

  public resolveEventNow(
    socketId: string
  ): { outcome: EventOutcomePayload } | { error: string } {
    const binding = this.socketToBinding.get(socketId);
    if (!binding) return { error: 'No estás en ninguna sala.' };

    const room = this.rooms.get(binding.roomCode);
    if (!room) return { error: 'Sala no encontrada.' };

    if (room.hostId !== binding.playerId) {
      return { error: 'Solo el líder del grupo puede resolver el evento antes de tiempo.' };
    }

    if (room.phase !== 'event' || !room.activeInternalEvent) {
      return { error: 'No hay ningún evento activo para resolver.' };
    }

    const outcome = this.resolveActiveEvent(room);
    return { outcome };
  }

  private resolveActiveEvent(room: InternalRoom): EventOutcomePayload {
    const active = room.activeInternalEvent!;
    const choices = active.event.choices;
    const counts = new Map<string, number>();
    for (const c of choices) {
      counts.set(c.id, 0);
    }

    let totalValidVotes = 0;
    for (const votedChoiceId of Object.values(active.votes)) {
      if (counts.has(votedChoiceId)) {
        counts.set(votedChoiceId, (counts.get(votedChoiceId) ?? 0) + 1);
        totalValidVotes += 1;
      }
    }

    let winningChoice = choices[0];
    if (totalValidVotes > 0) {
      let maxVotes = -1;
      for (const count of counts.values()) {
        if (count > maxVotes) maxVotes = count;
      }
      const tied = choices.filter((c) => (counts.get(c.id) ?? 0) === maxVotes);
      winningChoice = tied[Math.floor(Math.random() * tied.length)];
    }

    const hpDelta = winningChoice.effects.hpDelta ?? 0;
    const xpDelta = winningChoice.effects.xpDelta ?? 0;
    // Phase 21B: the same event pays a room once every 30 min; the overlevel cut is on its EXP and gold
    const now = Date.now();
    const paidAt = Object.fromEntries(
      Object.entries(room.eventPaidAt ?? {}).filter(([, t]) => now - t < EVENT_REPEAT_REWARD_MS)
    );
    const known = paidAt[active.event.id] !== undefined;
    const cut = this.overlevelFactor(room);
    const baseGold = winningChoice.effects.goldDelta ?? 0;
    const goldDelta = baseGold > 0 ? (known ? 0 : Math.round(baseGold * cut)) : baseGold;
    const paysXp = xpDelta > 0 && !known;
    const eventXp = XP_REWARD.event(this.worldLevel(room));
    if (paysXp || goldDelta > 0) paidAt[active.event.id] = now;
    room.eventPaidAt = paidAt;

    const xpByPlayer: Record<string, number> = {};
    // Lowest first, so the catch-up multiplier uses the levels from before the event
    for (const p of this.lowestFirst(room)) {
      if (hpDelta !== 0) {
        p.hp = Math.max(1, Math.min(p.maxHp, p.hp + hpDelta));
      }
      if (paysXp) {
        xpByPlayer[p.id] = this.grantXp(p, eventXp, room, cut).gained;
      }
      if (goldDelta !== 0) {
        p.gold = Math.max(0, (p.gold ?? 0) + goldDelta);
      }
    }

    if (active.tileKey) {
      this.eventTileCooldowns.set(active.tileKey, Date.now() + EVENT_TILE_COOLDOWN_MS);
    }

    room.activeInternalEvent = null;
    room.phase = 'playing';
    this.noteBoardProgress(room, 'event');
    this.scheduleSave();

    // The texts of events.json carry old amounts: say what was really paid
    const signed = (n: number): string => (n > 0 ? `+${n}` : String(n));
    const xpAmounts = [...new Set(Object.values(xpByPlayer))];
    const parts = [
      ...(hpDelta ? [`${signed(hpDelta)} PV`] : []),
      ...(goldDelta ? [`${signed(goldDelta)} oro`] : []),
      ...(xpAmounts.length > 0 ? [xpAmounts.length === 1 ? `+${xpAmounts[0]} EXP` : 'EXP para cada uno'] : []),
    ];
    const noReward = known && (xpDelta > 0 || baseGold > 0);
    const summary = [
      ...(noReward ? ['Ya conocéis esta historia: sin recompensa'] : []),
      ...(parts.length > 0 ? [parts.join(', ')] : noReward ? [] : ['Sin cambios']),
    ].join('. ');

    return {
      eventTitle: active.event.title,
      winningChoiceLabel: winningChoice.label,
      outcomeNarration: winningChoice.outcomeNarration,
      effects: {
        hpDelta: winningChoice.effects.hpDelta,
        ...(paysXp ? { xpByPlayer } : {}),
        goldDelta,
        summary,
      },
      room: this.toPublicRoom(room),
    };
  }

  private describeBoard(room: InternalRoom, regionId: string, portal: PortalDef): QuestBoardPayload {
    const key = portalKey(regionId, portal.x, portal.y);
    const target = roadTaskTarget(portal.minLevel);
    const destination = getRegion(portal.targetRegionId).name;
    const done =
      (room.visitedRegions ?? []).includes(portal.targetRegionId) ||
      (room.unlockedPortals ?? []).includes(key);
    const task = (room.boardTasks ?? []).find((item) => item.portalKey === key);
    if (done) {
      return { portalKey: key, destination, combatTarget: target, eventTarget: target, status: 'done' };
    }
    if (task) {
      return {
        portalKey: key,
        destination,
        combatTarget: target,
        eventTarget: target,
        status: 'active',
        kind: task.kind,
        progress: task.progress,
        target: task.target,
      };
    }
    return { portalKey: key, destination, combatTarget: target, eventTarget: target, status: 'open' };
  }

  public acceptBoardTask(
    socketId: string,
    portalKeyValue: string,
    kind: 'combat' | 'event'
  ): Answer {
    const binding = this.socketToBinding.get(socketId);
    if (!binding) return { error: 'No estás en ninguna sala.' };
    const room = this.rooms.get(binding.roomCode);
    const player = room?.players.find((p) => p.id === binding.playerId);
    if (!room || !player || room.phase !== 'playing') {
      return { error: 'Ahora no puedes aceptar esa tarea.' };
    }
    const map = getRegion(room.regionId);
    const portal = map.portals.find((p) => portalKey(map.id, p.x, p.y) === portalKeyValue);
    if (!portal || !portalNeedsRoad(portal.targetRegionId, portal.minLevel)) {
      return { error: 'Ese tablón no existe.' };
    }
    if (
      (room.visitedRegions ?? []).includes(portal.targetRegionId) ||
      (room.unlockedPortals ?? []).includes(portalKeyValue)
    ) {
      return { error: 'Ese camino ya está abierto.' };
    }
    room.boardTasks = room.boardTasks ?? [];
    if (room.boardTasks.some((task) => task.portalKey === portalKeyValue)) {
      return { error: 'Ya hay una tarea aceptada en este tablón.' };
    }
    const target = roadTaskTarget(portal.minLevel);
    room.boardTasks.push({
      portalKey: portalKeyValue,
      destination: getRegion(portal.targetRegionId).name,
      kind,
      progress: 0,
      target,
    });
    this.scheduleSave();
    return {
      room,
    };
  }

  private noteBoardProgress(room: InternalRoom, kind: 'combat' | 'event'): void {
    const prefix = `${room.regionId}:`;
    let opened = false;
    for (const task of room.boardTasks ?? []) {
      if (task.kind !== kind || !task.portalKey.startsWith(prefix) || task.progress >= task.target) continue;
      task.progress += 1;
      if (task.progress >= task.target) {
        room.unlockedPortals = room.unlockedPortals ?? [];
        if (!room.unlockedPortals.includes(task.portalKey)) room.unlockedPortals.push(task.portalKey);
        this.pushBeat(room, { kind: 'done', text: `Tablón hacia ${task.destination}`, gains: Object.fromEntries(room.players.map((p) => [p.id, 'Portal abierto'])), side: true });
        opened = true;
      }
    }
    if (opened) {
      room.boardTasks = (room.boardTasks ?? []).filter((task) => task.progress < task.target);
    }
  }

  /** Phase 21B: one HUD mission every QUEST_FIGHTS fights won. */
  private advanceQuest(room: InternalRoom): string | null {
    if (!room.quest) return null;
    room.quest.progress += 1;
    if (room.quest.progress < room.quest.target) {
      return null;
    }

    const completed = room.quest;
    const cut = this.overlevelFactor(room);
    const gold = Math.round(completed.rewardGold * cut);
    const xp = XP_REWARD.request(this.worldLevel(room));
    const gains: Record<string, string> = {};
    for (const p of this.lowestFirst(room)) {
      p.gold = (p.gold ?? 0) + gold;
      gains[p.id] = `+${this.grantXp(p, xp, room, cut).gained} EXP · +${gold} oro`;
    }
    this.pushBeat(room, { kind: 'done', text: completed.title, gains, side: true });

    const currentIdx = QUEST_ROTATION.findIndex((q) => q.id === completed.id);
    room.quest = createQuestByIndex((currentIdx + 1) % QUEST_ROTATION.length);
    return `¡Misión completada: "${completed.title}"! (+${gold} monedas y EXP). Nueva misión: "${room.quest.title}".`;
  }

  public startCombatForRoom(
    roomCode: string,
    tileX?: number,
    tileY?: number,
    isBoss = false,
    isBlueCreature = false,
    /** Phase 18: a trigger fight with fixed enemies (Phase 29: or a patrol, which has no square to rest). */
    forced?: { enemies: string[]; elite?: boolean; patrol?: boolean; hunt?: HuntDef; quest?: boolean },
    /** Phase 19: game master fights (any boss, invasion elite chance). */
    gm?: { bossRegion?: string; bossEventId?: string; eliteChance?: number }
  ): InternalRoom | null {
    if (gm?.bossRegion) isBoss = true;
    const room = this.rooms.get(roomCode);
    if (!room || room.phase !== 'playing' || room.combat || room.activeInternalEvent) {
      return null;
    }

    const now = Date.now();
    if (isBoss && !gm && this.bossCooldownText(room)) return null;
    // Phase 21B: only fight squares rest
    const startTile = tileX !== undefined && tileY !== undefined ? this.roomTileAt(room, getRegion(room.regionId), tileX, tileY) : undefined;
    const fightSquare = Boolean(forced && !forced.patrol) || startTile === 'combat' || startTile === 'captain' || startTile === 'boss';
    if (!isBlueCreature && fightSquare) {
      const tileKey = `${room.code}:${room.regionId}:${tileX},${tileY}`;
      const cooldownUntil = this.combatTileCooldowns.get(tileKey) ?? 0;
      if (now < cooldownUntil) return null;
      this.combatTileCooldowns.set(tileKey, now + COMBAT_TILE_COOLDOWN_MS);
    }

    const avgLevel = this.avgPartyLevel(room);
    const partySize = room.players.length;
    // Phase 6: enemies use the world's level L and tier (the Criatura Celeste keeps the party level)
    const world = this.worldSpawn(room, room.regionId);
    const enemyRegion = enemyRegionFor(room.regionId);
    // Phase 13: areas have their own enemy list; a captain tile starts the captain fight
    const poolRegion = REGION_ENEMIES[room.regionId] ? room.regionId : enemyRegion;
    const map = getRegion(room.regionId);
    const mapPool = getMapContent(room.regionId).enemies;
    const captainTile =
      !forced && !isBoss && !isBlueCreature && tileX !== undefined && tileY !== undefined && map.tiles[tileY]?.[tileX] === 'captain';
    const enemies = isBlueCreature
      ? [spawnBlueCreatureEnemy((room.celestialDefeated ?? 0) + 1, partySize, avgLevel)]
      : isBoss
        ? [spawnBossForRegion(gm?.bossRegion ?? enemyRegion, partySize, world)]
        : gm?.eliteChance !== undefined
          ? spawnFromTemplates(
              () =>
                mapPool && mapPool.pool.length > 0
                  ? ENEMY_TEMPLATES.get(pickWeighted(mapPool.pool))!
                  : (() => {
                      const pool = GM_REGION_ENEMIES[poolRegion] ?? GM_REGION_ENEMIES.valderroble;
                      return pool[Math.floor(Math.random() * pool.length)];
                    })(),
              partySize,
              world,
              { eliteChance: gm.eliteChance }
            )
        : forced?.hunt
          ? spawnHuntFight(forced.hunt, partySize, world, (name) => ENEMY_TEMPLATES.get(name)!)
        : forced
          ? spawnFromTemplates((i) => ENEMY_TEMPLATES.get(forced.enemies[i])!, partySize, world, {
              count: forced.enemies.length,
              eliteChance: forced.elite ? 1 : 0,
            })
          : captainTile
            ? spawnCaptainFight(room.regionId, partySize, world)
            : mapPool && mapPool.pool.length > 0
              ? // Phase 18: the map's enemy list from the editor, picked by weight
                spawnFromTemplates(() => ENEMY_TEMPLATES.get(pickWeighted(mapPool.pool))!, partySize, world, {
                  ...(mapPool.eliteChance !== undefined ? { eliteChance: mapPool.eliteChance / 100 } : {}),
                })
              : spawnEnemiesForParty(poolRegion, partySize, world);
    // Phase 48: the front row first, as on the screen
    enemies.sort((a, b) => Number(enemyRow(a) === 'back') - Number(enemyRow(b) === 'back'));
    const turnEntries: CombatTurnEntry[] = [];

    for (const p of room.players) {
      if (p.hp <= 0) p.hp = Math.max(1, Math.ceil(p.maxHp * DEFEAT_HP_PCT));
      const d20 = rollD20();
      const mod = PLAYER_CLASSES[p.playerClass].initiativeMod;
      turnEntries.push({
        id: p.id,
        kind: 'player',
        name: p.name,
        initiativeRoll: d20,
        initiative: d20 + mod,
      });
    }

    for (const enemy of enemies) {
      const d20 = rollD20();
      turnEntries.push({
        id: enemy.id,
        kind: 'enemy',
        name: enemy.name,
        initiativeRoll: d20,
        initiative: d20 + enemy.initiativeMod,
      });
    }

    turnEntries.sort((a, b) => b.initiative - a.initiative || b.initiativeRoll - a.initiativeRoll);
    // Phase 48: a Bruto acts last
    turnEntries.splice(0, turnEntries.length, ...roles.bruisersLast(turnEntries, enemies));
    // Phase 4: a Veloz elite always acts first
    const fast = enemies.find((e) => hasElite(e, 'veloz'));
    if (fast) {
      const idx = turnEntries.findIndex((t) => t.id === fast.id);
      if (idx > 0) turnEntries.unshift(...turnEntries.splice(idx, 1));
    }
    const phase4Log: string[] = [];
    // Phase 33: 1 in 6 normal fights of Valderroble has a goal
    const normalFight = !isBoss && !isBlueCreature && !captainTile && !gm && (!forced || (forced.patrol && !forced.hunt && !forced.quest));
    const goal = normalFight && Math.random() < GOAL_CHANCE ? this.makeGoal(room.regionId, enemies) : null;
    if (goal?.kind === 'survive') {
      for (const e of enemies) e.hp = e.maxHp = Math.round(e.maxHp * GOAL_SURVIVE_HP);
      phase4Log.push(`🎯 Objetivo: aguantad ${goal.rounds} rondas. Si lo lográis: +${Math.round(GOAL_XP_BONUS * 100)}% de EXP.`);
    } else if (goal) {
      phase4Log.push(`🎯 Objetivo: que ${goal.name} siga en pie. Si alguien usa Defender, recibe la mitad de daño. Premio: +${Math.round(GOAL_XP_BONUS * 100)}% de EXP.`);
      for (const e of enemies) e.onVillager = Math.random() < GOAL_VILLAGER_AIM;
    }
    const mini = enemies.find((e) => e.miniBoss);
    if (mini) {
      phase4Log.push(
        mini.hitWeak
          ? `🌑 ${mini.name}: un explorador de Sir Aldric. Cada golpe suyo deja Débil a quien no use Defender.`
          : `⚔️ ${mini.name}: un soldado del viejo ejército real. Aún arde y aún obedece al rey.`
      );
    }
    // Phase 7: each enemy has a weakness (+25% damage) and +10% HP to compensate; intent planned in advance
    for (const e of enemies) {
      e.weakness = guide.rollWeakness(room.players);
      e.maxHp = Math.max(1, Math.round(e.maxHp * (1 + WEAKNESS_HP_BONUS)));
      e.hp = e.maxHp;
      e.intentTargetId = guide.pickIntentTarget(room.players, undefined, e);
    }
    const captain = enemies.find((e) => e.captainOf);
    if (captain?.captainOf) {
      const prize = AREA_CAPTAINS[captain.captainOf]?.piece ? ['un fragmento de la llave', 'fragmento'] : ['la Llave del piso', 'las escaleras abiertas'];
      phase4Log.push(`¡Capitán! ${captain.name} guarda ${prize[0]}. Si lo vencéis: ${prize[1]} y un objeto raro para cada uno.`);
    }
    const hunted = enemies.find((e) => e.huntOf);
    if (hunted) phase4Log.push(`¡Caza! ${hunted.name} es más fuerte de lo normal. Si lo vencéis: un pergamino de habilidad para cada uno.`);
    // Phase 8: Formación, one of 3 enemies gets a role (not with an elite). Phase 48: not where enemies have roles of their own
    const ownRoles = [...(REGION_ENEMIES[poolRegion] ?? []), ...enemies].some((e) => e.act);
    if (!ownRoles && !isBoss && !isBlueCreature && enemies.length === 3 && !enemies.some((e) => e.elite)) {
      const roles: FormationRole[] = ['guardian', 'tirador', 'sanador'];
      const role = roles[Math.floor(Math.random() * roles.length)];
      const e = enemies[Math.floor(Math.random() * enemies.length)];
      e.formation = role;
      if (role === 'tirador') {
        e.maxHp = Math.max(1, Math.round(e.maxHp * FORMATION_TIRADOR_HP));
        e.hp = e.maxHp;
        e.dmg *= FORMATION_TIRADOR_DMG;
      }
      const info = FORMATION_ROLES[role];
      phase4Log.push(`Formación: ${e.name} es ${info.icon} ${info.name}. ${info.desc}`);
    }
    for (const e of enemies) {
      if (e.elite) {
        const info = ELITE_TRAITS[e.elite];
        const info2 = e.elite2 ? ELITE_TRAITS[e.elite2] : null;
        phase4Log.push(
          info2
            ? `¡Élite! ${e.name} es ${info.name} y ${info2.name}: ${info.desc} ${info2.desc} Si ganáis, botín mejorado para todos.`
            : `¡Élite! ${e.name} es ${info.name}: ${info.desc} Si ganáis, botín mejorado para todos.`
        );
      }
      if (e.mechanic === 'shifting') {
        e.mech = { active: null, shiftSteps: 0 };
        const info = BOSS_MECHANICS.shifting;
        phase4Log.push(`${e.name} (${info.name}): ${info.desc}`);
      } else if (e.mechanic) {
        const info = BOSS_MECHANICS[e.mechanic];
        phase4Log.push(`${e.name} (${info.name}): ${info.desc}`);
      }
    }

    const potionsLeftByPlayer: Record<string, number> = {};
    for (const p of room.players) {
      potionsLeftByPlayer[p.id] = FREE_POTIONS_PER_FIGHT;
    }

    const initSummary = turnEntries
      .map((t) => `${t.name} (${t.initiative})`)
      .join(', ');
    const regionState = regionTraits.initRegion(room.regionId);
    const regionIntro = regionTraits.introLine(regionState);

    room.combat = {
      id: crypto.randomUUID(),
      startedAt: Date.now(),
      mode: 'pve',
      isBoss,
      isBlueCreature,
      ...(gm ? { gmFight: true } : {}),
      ...(goal ? { goal } : {}),
      ...(gm?.bossEventId ? { gmBossEventId: gm.bossEventId } : {}),
      round: 1,
      enemies,
      rows: Object.fromEntries(room.players.map((p) => [p.id, playerRow(p)])),
      turnOrder: turnEntries,
      turnIndex: 0,
      defendingIds: [],
      potionsLeftByPlayer,
      cooldownsByPlayer: {},
      luckStreakByPlayer: {},
      bossQueue: [],
      lastRoll: null,
      region: regionState,
      log: [
        isBoss
          ? `¡JEFE DEL REINO! Aparece ${enemies[0].name}. Iniciativa: ${initSummary}.`
          : `¡Combate iniciado! Orden de iniciativa: ${initSummary}.`,
        ...phase4Log,
        ...(regionIntro ? [regionIntro] : []),
      ],
    };
    for (const e of enemies) {
      if (e.mechanic === 'shifting') this.switchEmperor(room.combat, e);
    }
    regionTraits.lightFire(room.combat);
    room.combat.resists = traits.resistsOf(room.players);
    this.startHot(room, room.combat);
    // Phase 26: enemies met appear in the Grimorio
    this.discover(room, enemies.map((e) => enemyDiscoverId(e.name)));
    // Phase 13: telegraphs (first ones are announced now, for round 1)
    tells.initTells(room.combat);
    roles.initRoles(room.combat);
    this.announceTells(room);
    this.refreshAllAlerts(room);
    room.phase = 'combat';
    this.bringSkills(room);
    this.scheduleSave();
    return room;
  }

  /** Phase 33: a villager to protect, or some rounds to survive. */
  private makeGoal(regionId: string, enemies: CombatEnemy[]): CombatGoal | null {
    const villagers = GOAL_VILLAGERS[regionId];
    if (!villagers || enemies.length === 0) return null;
    if (Math.random() < 0.5) return { kind: 'survive', rounds: GOAL_SURVIVE_ROUNDS };
    const hit = enemies.reduce((sum, e) => sum + e.dmg, 0) / enemies.length;
    const maxHp = Math.round(hit * (GOAL_VILLAGER_HITS.base + GOAL_VILLAGER_HITS.perEnemy * enemies.length));
    return { kind: 'protect', ...villagers[Math.floor(Math.random() * villagers.length)], hp: maxHp, maxHp };
  }

  /** The villager to protect, while it stands. */
  private goalVillager(combat: CombatState): Extract<CombatGoal, { kind: 'protect' }> | null {
    return combat.goal?.kind === 'protect' && combat.goal.hp > 0 ? combat.goal : null;
  }

  /** Phase 7: who this enemy attacks next. Phase 33: the player of an announced move, or the villager. */
  private aimNext(room: InternalRoom, enemy: CombatEnemy): void {
    const combat = room.combat as CombatState;
    const aimed = room.players.find((p) => p.hp > 0 && p.id === enemy.tell?.targetId);
    enemy.intentTargetId = aimed?.id ?? guide.pickIntentTarget(room.players, combat, enemy);
    enemy.onVillager = this.goalVillager(combat) !== null && Math.random() < GOAL_VILLAGER_AIM;
  }

  public startPvpDuel(socketId: string): { room: InternalRoom } | { error: string } {
    const binding = this.socketToBinding.get(socketId);
    if (!binding) return { error: 'No estás en ninguna sala.' };

    const room = this.rooms.get(binding.roomCode);
    if (!room) return { error: 'Sala no encontrada.' };

    if (room.phase !== 'playing' || room.combat || room.activeInternalEvent) {
      return { error: 'No se puede iniciar un duelo PvP ahora mismo.' };
    }

    if (room.players.length < 2) {
      return { error: 'Se necesitan al menos 2 jugadores en la sala para un duelo PvP.' };
    }

    const turnEntries: CombatTurnEntry[] = [];
    const potionsLeftByPlayer: Record<string, number> = {};

    for (const p of room.players) {
      p.hp = p.maxHp;
      potionsLeftByPlayer[p.id] = FREE_POTIONS_PER_FIGHT;
      const d20 = rollD20();
      const mod = PLAYER_CLASSES[p.playerClass].initiativeMod;
      turnEntries.push({
        id: p.id,
        kind: 'player',
        name: p.name,
        initiativeRoll: d20,
        initiative: d20 + mod,
      });
    }

    turnEntries.sort((a, b) => b.initiative - a.initiative || b.initiativeRoll - a.initiativeRoll);

    const initSummary = turnEntries
      .map((t) => `${t.name} (${t.initiative})`)
      .join(', ');

    const pvpRegion = regionTraits.initRegion(room.regionId);
    const pvpIntro = regionTraits.introLine(pvpRegion);
    room.combat = {
      id: crypto.randomUUID(),
      startedAt: Date.now(),
      mode: 'pvp',
      round: 1,
      enemies: [],
      turnOrder: turnEntries,
      turnIndex: 0,
      defendingIds: [],
      potionsLeftByPlayer,
      cooldownsByPlayer: {},
      luckStreakByPlayer: {},
      lastRoll: null,
      region: pvpRegion,
      log: [
        `¡Duelo PvP iniciado! Orden de iniciativa: ${initSummary}.`,
        ...(pvpIntro ? [pvpIntro] : []),
      ],
    };
    room.combat.resists = traits.resistsOf(room.players);
    this.startHot(room, room.combat);
    room.phase = 'combat';
    this.bringSkills(room);
    this.scheduleSave();
    return { room };
  }

  public isEnemyTurnActive(roomCode: string): boolean {
    const room = this.rooms.get(roomCode);
    if (!room || room.phase !== 'combat' || !room.combat) return false;
    const entry = room.combat.turnOrder[room.combat.turnIndex];
    return entry?.kind === 'enemy';
  }

  private isCombatantAlive(room: InternalRoom, entry: CombatTurnEntry): boolean {
    if (entry.kind === 'player') {
      const p = room.players.find((pl) => pl.id === entry.id);
      return Boolean(p && p.hp > 0);
    }
    const e = room.combat?.enemies.find((en) => en.id === entry.id);
    return Boolean(e && e.hp > 0);
  }

  /**
   * Phase 21: a combatant's turn starts. Burn, poison and regeneration act now, on their own, then
   * Aturdido/Congelado take the turn away. Returns false when there is no turn to play.
   */
  private beginTurn(room: InternalRoom, entry: CombatTurnEntry): boolean {
    const combat = room.combat as CombatState;
    const world = this.traitWorld(room);
    const enemy = entry.kind === 'enemy' ? combat.enemies.find((e) => e.id === entry.id) : undefined;
    const player = entry.kind === 'player' ? room.players.find((p) => p.id === entry.id) : undefined;
    const unit = enemy ?? player;
    if (!unit) return false;

    let hurt = false;
    let fatal: string | null = null;
    for (const st of statuses.listOf(combat, entry.id)) {
      const fire = st.kind === 'burn' ? regionTraits.burnMult(combat, enemy) : 1;
      const amount = Math.round(statuses.tickAmount(st, unit.maxHp, Boolean(enemy?.isBoss)) * fire * (st.kind === 'regen' ? 1 : statuses.exposedMult(statuses.listOf(combat, entry.id))));
      if (amount <= 0) continue;
      const def = STATUS_DEFS[st.kind];
      const before = unit.hp;
      if (st.kind === 'regen') {
        if (player) traits.onHeal(world, player, amount, false);
        else unit.hp = Math.min(unit.maxHp, unit.hp + amount);
        const gained = unit.hp - before;
        if (gained <= 0) continue;
        statuses.pushEvent(combat, entry.id, st.kind, 'heal', gained);
        this.pushLog(combat, `${def.emoji} ${def.name}: +${gained} (${unit.name})`);
        continue;
      }
      // Never kills a player
      unit.hp = Math.max(player ? 1 : 0, unit.hp - amount);
      const lost = before - unit.hp;
      if (lost > 0) {
        hurt = true;
        statuses.pushEvent(combat, entry.id, st.kind, 'damage', lost);
        this.pushLog(combat, `${def.emoji} ${def.name}: -${lost} (${unit.name})`);
      }
      if (st.kind === 'poison' && st.sourceId && st.sourceId !== entry.id) traits.onPoisonTick(world, [st.sourceId]);
      if (unit.hp <= 0) {
        fatal = def.name;
        break;
      }
    }
    statuses.countDown(combat, entry.id, 'start');

    if (enemy && hurt) {
      if (enemy.hp <= 0) regionTraits.tryRevive(world, enemy, 'dot');
      this.checkBossPhase(combat);
      this.afterEnemyDamage(room);
      traits.onKill(world);
      if (enemy.hp <= 0) {
        const summary = `${enemy.name} cae por ${fatal ?? 'sus heridas'}.`;
        this.pushLog(combat, summary);
        if (!combat.enemies.some((e) => e.hp > 0)) {
          combat.lastRoll = {
            actorId: enemy.id,
            actorName: enemy.name,
            actorKind: 'enemy',
            actionType: 'skip',
            headline: `¡Cae por ${fatal ?? 'sus heridas'}!`,
            summary,
          };
        }
        return false;
      }
    }

    const lostBy = losesTurn(statuses.listOf(combat, entry.id));
    if (!lostBy) {
      combat.lostTurnIds = (combat.lostTurnIds ?? []).filter((id) => id !== entry.id);
      return true;
    }
    statuses.remove(combat, entry.id, 'stun');
    statuses.remove(combat, entry.id, 'frozen');
    combat.lostTurnIds = [...(combat.lostTurnIds ?? []).filter((id) => id !== entry.id), entry.id];
    combat.defendingIds = combat.defendingIds.filter((id) => id !== entry.id);
    statuses.pushEvent(combat, entry.id, lostBy, 'lost-turn');
    this.pushLog(combat, `${STATUS_DEFS[lostBy].emoji} ${STATUS_DEFS[lostBy].name}: ${unit.name} pierde el turno.`);
    statuses.countDown(combat, entry.id, 'end');
    return false;
  }

  /** Ends the current turn and starts the next one. Returns true when no enemy is left (a burn or poison won the fight). */
  private advanceTurnIndex(room: InternalRoom): boolean {
    const combat = room.combat;
    if (!combat || combat.turnOrder.length === 0) return false;
    const won = (): boolean => combat.mode === 'pve' && !combat.enemies.some((e) => e.hp > 0);
    if (won()) return true;

    const ending = combat.turnOrder[combat.turnIndex];
    if (ending) statuses.countDown(combat, ending.id, 'end');

    const pick = (idx: number): boolean => {
      const candidate = combat.turnOrder[idx];
      if (!candidate || !this.isCombatantAlive(room, candidate)) return false;
      combat.turnIndex = idx;
      if (!this.beginTurn(room, candidate)) return false;
      if (candidate.kind === 'enemy') this.refreshAllAlerts(room);
      return true;
    };

    // Rest of the current round
    for (let idx = combat.turnIndex + 1; idx < combat.turnOrder.length; idx++) {
      if (pick(idx)) return false;
      if (won()) return true;
    }
    // Everybody can lose the same round, so look a few rounds ahead
    for (let tries = 0; tries < 3; tries++) {
      this.startRound(room, combat);
      // Phase 46: a Sentencia can take the last enemy
      if (won()) return true;
      // Phase 33: they held on long enough
      if (combat.goal?.kind === 'survive' && combat.round > combat.goal.rounds) return true;
      for (let idx = 0; idx < combat.turnOrder.length; idx++) {
        if (pick(idx)) return false;
        if (won()) return true;
      }
    }
    return false;
  }

  /** Next turn, then the result for the clients: the fight goes on, or a status just ended it. */
  /** Phase 43: who was on the floor the last time we looked, to tell the group who falls and who gets up. */
  private readonly fallen = new WeakMap<CombatState, Set<string>>();

  private noteFalls(room: InternalRoom): void {
    const combat = room.combat;
    if (!combat || combat.mode !== 'pve') return;
    const before = this.fallen.get(combat) ?? new Set<string>();
    const now = new Set(room.players.filter((p) => p.hp <= 0).map((p) => p.id));
    // Phase 46: a Sentencia needs its Pícaro on their feet
    for (const id of now) {
      const free = statuses.cancelSentences(combat, combat.enemies.map((e) => e.id), id);
      if (free.length > 0) this.pushLog(combat, `💀 La Sentencia de ${room.players.find((p) => p.id === id)?.name ?? '?'} se rompe.`);
    }
    for (const p of room.players) {
      if (now.has(p.id) === before.has(p.id)) continue;
      this.roomNotices.push({ code: room.code, kind: 'party', message: now.has(p.id) ? `${p.name} cae en combate` : `${p.name} vuelve a levantarse` });
    }
    this.fallen.set(combat, now);
  }

  private nextTurn(room: InternalRoom, roll: DiceRollBreakdown): CombatStepOutcome {
    this.noteFalls(room);
    if (this.advanceTurnIndex(room)) return { type: 'ended', outcome: this.finishCombat(room, true) };
    this.scheduleSave();
    return { type: 'updated', room, roll };
  }

  /** Phase 46 Sentencia: the 4th round after it is over. A normal enemy falls; the big ones and rivals lose half of their life. */
  private carryOutSentences(room: InternalRoom, combat: CombatState): void {
    const units = [...combat.enemies, ...room.players].filter((u) => u.hp > 0);
    const due = new Map(units.map((u) => [u.id, statuses.listOf(combat, u.id).find((s) => s.kind === 'sentenced')?.sourceId]));
    let hurt = false;
    for (const id of statuses.sentencesDue(combat, units.map((u) => u.id))) {
      if (!room.players.some((p) => p.id === due.get(id) && p.hp > 0)) continue;
      const enemy = combat.enemies.find((e) => e.id === id);
      const unit = enemy ?? room.players.find((p) => p.id === id);
      if (!unit) continue;
      const hard = !enemy || enemy.isBoss || enemy.miniBoss || enemy.captainOf || enemy.huntOf;
      const before = unit.hp;
      unit.hp = hard ? Math.max(1, unit.hp - Math.round(unit.maxHp * STATUS_TUNING.sentenceHardHp)) : 0;
      statuses.pushEvent(combat, id, 'sentenced', 'damage', before - unit.hp);
      const summary = hard ? `💀 Sentencia cumplida: ${unit.name} pierde ${before - unit.hp} de vida.` : `💀 Sentencia cumplida: ${unit.name} cae.`;
      this.pushLog(combat, summary);
      if (!enemy) continue;
      hurt = true;
      if (enemy.hp > 0) continue;
      regionTraits.tryRevive(this.traitWorld(room), enemy, 'dot');
      if (combat.enemies.some((e) => e.hp > 0)) continue;
      combat.lastRoll = { actorId: enemy.id, actorName: enemy.name, actorKind: 'enemy', actionType: 'skip', headline: '¡Sentencia cumplida!', summary };
    }
    if (!hurt) return;
    this.checkBossPhase(combat);
    this.afterEnemyDamage(room);
    traits.onKill(this.traitWorld(room));
  }

  /** Phase 49: the combos of this action do their damage. They never kill a player. Returns a short line for each one. */
  private settleCombos(room: InternalRoom): string[] {
    const combat = room.combat as CombatState;
    const lines: string[] = [];
    // Phase 52: a combo on an enemy belongs to whoever is acting
    const actor = room.players.find((p) => p.id === this.actingPlayerId(combat));
    for (const c of statuses.takeCombos(combat)) {
      const enemy = combat.enemies.find((e) => e.id === c.id);
      const unit = enemy ?? room.players.find((p) => p.id === c.id);
      if (!unit || unit.hp <= 0) continue;
      const def = comboById(c.combo);
      if (!def) continue;
      const fire = regionTraits.burnMult(combat, enemy);
      const amount = Math.round(statuses.comboDamage(c, unit.maxHp, Boolean(enemy?.isBoss), fire) * (enemy ? traits.comboMult(actor) : 1));
      const before = unit.hp;
      unit.hp = Math.max(enemy ? 0 : 1, unit.hp - amount);
      const lost = before - unit.hp;
      statuses.pushEvent(combat, c.id, def.parts[0][0], 'combo', lost, c.combo);
      this.pushLog(combat, `${def.emoji} ¡${def.name}! ${unit.name}${lost > 0 ? ` pierde ${lost} de vida` : def.adds.length > 0 ? ` queda ${def.adds.map((a) => STATUS_DEFS[a.kind].name).join(' y ')}` : ''}.`);
      lines.push(`${def.emoji} ¡${def.name}!${lost > 0 ? ` ${lost} a` : ''} ${unit.name}`);
      if (enemy && enemy.hp <= 0) regionTraits.tryRevive(this.traitWorld(room), enemy, 'dot');
      const id = `${DISCOVER_COMBO_PREFIX}${c.combo}`;
      if (room.players.some((p) => !(p.discovered ?? []).includes(id))) {
        this.discover(room, [id]);
        this.roomNotices.push({ code: room.code, kind: 'party', message: `Grimorio: combo nuevo · ${def.emoji} ${def.name}` });
      }
    }
    return lines;
  }

  private startRound(room: InternalRoom, combat: CombatState): void {
    combat.round += 1;
    combat.support = null;
    this.carryOutSentences(room, combat);
    // Phase 8: Sanador heals the weakest enemy every 2 rounds
    const healer = combat.enemies.find((e) => e.formation === 'sanador' && e.hp > 0);
    if (healer && combat.mode === 'pve' && (combat.round - 1) % FORMATION_HEAL_EVERY === 0) {
      const hurt = combat.enemies
        .filter((e) => e.hp > 0 && e.hp < e.maxHp)
        .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
      if (hurt) {
        const heal = Math.min(hurt.maxHp - hurt.hp, Math.max(1, Math.round(hurt.maxHp * FORMATION_HEAL_PCT)));
        hurt.hp += heal;
        this.pushLog(combat, `✚ ${healer.name} (Sanador) cura ${heal} a ${hurt.name}.`);
      }
    }
    const uriel = combat.urielRoundsByPlayer ?? {};
    for (const id of Object.keys(uriel)) {
      if (uriel[id] > 0) uriel[id] -= 1;
    }
    combat.urielRoundsByPlayer = uriel;
    // Phase 5: map rule at round start (may reverse the turn order)
    statuses.restoreOrder(combat);
    regionTraits.onRoundStart(this.regionWorld(room));
    // Phase 21: Lento acts last
    statuses.sendSlowLast(combat);
    // Phase 36: the last phase of the Dragón de Ceniza. Phase 50: Detrás, the springs cool down instead
    const dragon = combat.enemies.find((e) => e.mechanic === 'dragon' && e.bossPhase === 3 && e.hp > 0);
    if (dragon) {
      const back = (p: PlayerState): boolean => rowIn(combat, p) === 'back';
      const hotter = room.players.filter((p) => p.hp > 0 && !back(p) && this.heatUp(room, p, DRAGON_HEAT) > 0);
      const cooler = room.players.filter((p) => p.hp > 0 && back(p) && (p.heat ?? 0) > 0);
      for (const p of cooler) this.setHeat(room, p, (p.heat ?? 0) - DRAGON_SPRING_COOL);
      if (cooler.length > 0) this.pushLog(combat, `💧 Las fuentes refrescan a quien está Detrás (${cooler.map((p) => `${p.name} ${p.heat}`).join(', ')}).`);
      if (hotter.length > 0) this.pushLog(combat, `🌡️ ${dragon.name} arde: sube el Calor (${hotter.map((p) => `${p.name} ${p.heat}`).join(', ')}).`);
    }
    this.announceTells(room);
  }

  public performCombatAction(
    socketId: string,
    action:
      | 'attack'
      | 'luck'
      | 'special'
      | 'skill_safe'
      | 'skill_shield'
      | 'skill_pierce'
      | 'skill_race'
      | TreeAction
      | 'defend'
      | 'potion'
      | 'bomb'
      | ItemAction
      | 'mythic_uriel'
      | 'mythic_raphael'
      | 'relay'
      | 'rescue',
    targetId?: string,
    qteScore = 0
  ): CombatStepOutcome | { error: string } {
    const binding = this.socketToBinding.get(socketId);
    if (!binding) return { error: 'No estás en ninguna sala.' };

    const room = this.rooms.get(binding.roomCode);
    if (!room || room.phase !== 'combat' || !room.combat) {
      return { error: 'No hay un combate activo.' };
    }
    if (room.combat.duoRequest) {
      return { error: 'Esperando la respuesta al Dúo.' };
    }
    return this.runPlayerAction(room, binding.playerId, action, targetId, qteScore);
  }

  /** The player who may act now: the active turn, or the receiver of a Relevo. */
  private actingPlayerId(combat: CombatState): string | null {
    const activeTurn = combat.turnOrder[combat.turnIndex];
    if (!activeTurn || activeTurn.kind !== 'player') return null;
    if (combat.relay && combat.relay.giverId === activeTurn.id) return combat.relay.receiverId;
    return activeTurn.id;
  }

  private runPlayerAction(
    room: InternalRoom,
    actorId: string,
    action:
      | 'attack'
      | 'luck'
      | 'special'
      | 'skill_safe'
      | 'skill_shield'
      | 'skill_pierce'
      | 'skill_race'
      | TreeAction
      | 'defend'
      | 'potion'
      | 'bomb'
      | ItemAction
      | 'mythic_uriel'
      | 'mythic_raphael'
      | 'relay'
      | 'rescue'
      | 'duo'
      | 'trio',
    targetId?: string,
    qteScore = 0,
    duoPartnerId?: string,
    trioPartnerId?: string
  ): CombatStepOutcome | { error: string } {
    const qte = Math.max(0, Math.min(3, Math.floor(Number(qteScore) || 0)));
    const qteBonus = qte * SKILL_QTE_BONUS_PER_POINT;
    const combat = room.combat as CombatState;
    combat.cooldownsByPlayer = combat.cooldownsByPlayer ?? {};
    combat.luckStreakByPlayer = combat.luckStreakByPlayer ?? {};
    if (this.actingPlayerId(combat) !== actorId) {
      return { error: 'Aún no es tu turno.' };
    }
    // Relevo: the receiver acts now with bonus damage, inside the giver's turn.
    const inRelay = Boolean(combat.relay && combat.relay.receiverId === actorId);
    const relayBonus = inRelay ? RELAY_DMG_BONUS : 0;

    const player = room.players.find((p) => p.id === actorId);
    if (!player || player.hp <= 0) {
      return { error: 'Tu personaje no puede actuar ahora.' };
    }
    const coop = combat.mode === 'pve';
    // Phase 7: buttons appear by level; a hidden button cannot be used
    if (action !== 'duo' && !guide.actionAllowed(action, player, room.players)) {
      return { error: 'Aún no has desbloqueado esa acción.' };
    }
    if ((action === 'relay' || action === 'rescue' || action === 'duo' || action === 'trio' || action === 'skill_race') && !coop) {
      return { error: 'Esa acción solo existe en combates cooperativos.' };
    }
    if (action === 'relay') {
      if (inRelay) return { error: 'No puedes hacer un Relevo durante un Relevo.' };
      const left = combat.cooldownsByPlayer[player.id]?.relay ?? 0;
      if (left > 0) return { error: `Relevo se está recargando (${left} turno${left === 1 ? '' : 's'}).` };
      const ally = room.players.find((p) => p.id === targetId);
      if (!ally || ally.id === player.id || ally.hp <= 0 || !ally.connected) {
        return { error: 'Elige un aliado vivo y conectado para el Relevo.' };
      }
    }
    if (action === 'rescue') {
      const ally = room.players.find((p) => p.id === targetId);
      if (!ally || ally.id === player.id || ally.hp > 0) {
        return { error: 'Elige un aliado caído para rescatarlo.' };
      }
      if ((combat.rescuedIds ?? []).includes(ally.id)) {
        return { error: `${ally.name} ya fue rescatado en este combate.` };
      }
    }

    // Validate cooldowns before anything changes
    const myCooldowns = combat.cooldownsByPlayer[player.id] ?? {};
    const cooldownKey: SkillCooldownKey | TreeAction | null =
      action === 'special' ||
      action === 'skill_safe' ||
      action === 'skill_pierce' ||
      action === 'skill_shield' ||
      action === 'skill_race' ||
      isTreeAction(action)
        ? action
        : null;
    // Phase 22: only the skills chosen for this fight
    const slots = combat.loadouts?.[player.id];
    if (needsSlot(action) && slots && !slots.includes(action)) {
      return { error: 'No elegiste esa habilidad para este combate.' };
    }
    const treeSkill = isTreeAction(action) ? TREE_SKILLS_BY_ID[treeActionId(action)] : undefined;
    const treeRank = treeSkill ? skillRank(player, treeSkill.id) : 0;
    if (isTreeAction(action) && treeRank <= 0) return { error: 'No has aprendido esa habilidad.' };
    if (treeSkill?.once && traits.wasUsed(combat, player.id, onceKey(treeSkill.id))) {
      return { error: `${treeSkill.name} solo se puede usar una vez por combate.` };
    }
    // Phase 47: from level 5 skills cost Maná. Only a boss can still leave one without use for some turns
    const onMana = usesMana(player);
    if (cooldownKey && (myCooldowns[cooldownKey] ?? 0) > 0) {
      const left = myCooldowns[cooldownKey];
      return { error: `Esa habilidad ${onMana ? 'está bloqueada' : 'se está recargando'} (${left} turno${left === 1 ? '' : 's'}).` };
    }
    const short = cooldownKey ? missingMana(combat, player, action) : 0;
    if (short > 0) return { error: `No tienes Maná: te faltan ${short}. Atacar da +${attackMana(player)}.` };
    if (action === 'skill_safe' || action === 'skill_shield' || action === 'skill_pierce') {
      const node = SKILL_TREE.find((n) => n.combatAction === action);
      if (!node || !(player.unlockedSkills ?? []).includes(node.id)) {
        return { error: 'No has desbloqueado esa habilidad en el Árbol de Habilidades.' };
      }
    }

    const world = this.traitWorld(room);
    const traitNotes: string[] = [];
    combat.playerStatuses = combat.playerStatuses ?? {};
    combat.raceFeed = [];

    // Start-of-turn effects only on the player's own turn (not when acting through a Relevo)
    if (!inRelay) {
    // Clear previous defending stance when player's new turn begins
    combat.defendingIds = combat.defendingIds.filter((id) => id !== player.id);
    // Phase 9: Provocar ends, the Invocador counts own turns
    traits.onOwnTurnStart(world, player);
    }

    // Phase 13: Trampas Trasgas, the trapped action still works but costs 10% max HP (never kills)
    const trap = trapOfAction(action);
    if (regionTraits.trappedAction(combat, trap) && trap) {
      const lost = Math.min(Math.max(1, Math.round(player.maxHp * TRAP_HP_PCT)), player.hp - 1);
      if (lost > 0) {
        player.hp -= lost;
        this.pushLog(combat, `🪤 ${player.name} cae en la Trampa Trasga (${TRAP_LABELS[trap]}): -${lost} PV.`);
        traitNotes.push(`🪤 Trampa -${lost} PV`);
        regionTraits.proc(combat, `🪤 ¡Trampa! −${Math.round(TRAP_HP_PCT * 100)}% vida`, player.id);
      }
    }

    // Phase 5: map rules on this player's damage (Ventisca repeat penalty, Sol, Mareas)
    const frostPenalty = regionTraits.repeatPenalty(combat, player.id, action);
    if (frostPenalty > 0) regionTraits.proc(combat, `❄️ ¡Viento Helado! −${Math.round(frostPenalty * 100)}% de daño`, player.id);
    const regionNote = regionTraits.globalDamageNote(combat);
    const hitCtx = {
      weakBonus: 0,
      forceWeak: false,
      notes: traitNotes,
      regionMult: regionTraits.globalDamageMult(combat) * (1 - frostPenalty),
      regionNoted: false,
      /** Enemies hit by this action. */
      touched: new Set<string>(),
      regionNotes: [
        ...(frostPenalty > 0 ? [`Viento Helado -${Math.round(frostPenalty * 100)}%`] : []),
        ...(regionNote ? [regionNote] : []),
      ],
    };

    type ResolvedTarget = {
      id: string;
      name: string;
      def: number;
      defending: boolean;
      defMult?: number;
      info: traits.AttackTarget;
      enemy?: CombatEnemy;
      rival?: PlayerState;
      /** Applies the hit and returns the damage really dealt. */
      applyDamage: (dmg: number) => number;
    };
    const enemyInfo = (e: CombatEnemy): traits.AttackTarget => ({
      id: e.id,
      hp: e.hp,
      maxHp: e.maxHp,
      isBoss: Boolean(e.isBoss),
      elite: Boolean(e.elite || e.miniBoss || e.captainOf),
      burning: (e.statuses ?? []).some((x) => x.kind === 'burn'),
      shielded: statuses.shieldLeft(e.statuses) > 0,
      intentAlly: Boolean(
        e.intent && ((e.intent.targetId && e.intent.targetId !== player.id) || (e.intent.area && room.players.length > 1))
      ),
    });
    const rivalTarget = (target: PlayerState): ResolvedTarget => ({
      id: target.id,
      name: target.name,
      def: this.playerDef(room, target),
      defending: combat.defendingIds.includes(target.id),
      defMult: traits.defendMultFor(target),
      info: {
        id: target.id,
        hp: target.hp,
        maxHp: target.maxHp,
        isBoss: false,
        burning: (combat.playerStatuses?.[target.id] ?? []).some((x) => x.kind === 'burn'),
        shielded: statuses.shieldLeft(combat.playerStatuses?.[target.id]) > 0,
      },
      rival: target,
      applyDamage: (dmg: number) => this.hitRival(room, player, target, dmg * this.regionHitMult(hitCtx), traitNotes),
    });
    const enemyTarget = (target: CombatEnemy): ResolvedTarget => ({
      id: target.id,
      name: target.name,
      def: target.ac,
      defending: false,
      info: enemyInfo(target),
      enemy: target,
      applyDamage: (dmg: number) => this.damageEnemy(room, player, target, dmg, action, hitCtx),
    });
    /** Every enemy (or rival) that can be hit. */
    const allTargets = (): ResolvedTarget[] =>
      coop
        ? tells.reachable(combat).map(enemyTarget)
        : room.players.filter((p) => p.id !== player.id && p.hp > 0).map(rivalTarget);
    const resolveTarget = (): ResolvedTarget | { error: string } => {
      if (combat.mode === 'pvp') {
        const livingRivals = room.players.filter((p) => p.id !== player.id && p.hp > 0);
        const target = livingRivals.find((p) => p.id === targetId) ?? livingRivals[0];
        if (!target) return { error: 'No quedan rivales en pie.' };
        return rivalTarget(target);
      }

      const livingEnemies = tells.reachable(combat);
      const hidden = combat.enemies.find((e) => e.id === targetId && e.hp > 0 && isHidden(combat.enemies, e));
      if (hidden) return { error: `${hidden.name} está bajo tierra: ahora no se le puede golpear.` };
      const target = livingEnemies.find((e) => e.id === targetId) ?? livingEnemies[0];
      if (!target) return { error: 'No quedan enemigos vivos.' };
      return enemyTarget(target);
    };
    const preAttack = (act: traits.DamageAction, info: traits.AttackTarget | null) => {
      const r = traits.onAttack(world, player, act, info);
      traitNotes.push(...r.notes);
      if (relayBonus > 0) traitNotes.push(`Relevo +${Math.round(relayBonus * 100)}%`);
      return { ...r, bonus: r.bonus + relayBonus };
    };
    const landed = (
      act: traits.DamageAction,
      dealt: number,
      enemy: CombatEnemy | null,
      rival: PlayerState | null
    ): void => {
      traitNotes.push(...traits.onAttackLanded(world, player, act, dealt, enemy, rival));
    };
    const hitFor = (raw: number, target: { def: number; defending: boolean; defMult?: number }, ignoreDef = false): number => {
      const dr = ignoreDef ? 0 : damageReduction(target.def);
      return Math.max(1, Math.round(raw * (1 - dr) * (target.defending ? target.defMult ?? DEFEND_DAMAGE_MULT : 1)));
    };

    let roll: DiceRollBreakdown;
    /** Phase 23: extra spirit hits asked by a talent. */
    let spiritCalls = 0;
    /** Phase 40: the Legendario just used gives its Maná back. */
    let refunded = false;
    /** Phase 47: Maná this action gives to who uses it. */
    let manaGain = action === 'attack' ? attackMana(player) : 0;

    if (action === 'attack') {
      const target = resolveTarget();
      if ('error' in target) return target;

      const diceTotal = rollDie(6) + rollDie(6);
      // Phase 9: Explorador, the first Atacar of each fight is a guaranteed crit
      const scoutCrit = traits.explorerCrit(world, player);
      const miss = !scoutCrit && diceTotal <= ATTACK_MISS_MAX;

      if (!miss) {
        let critical = scoutCrit || diceTotal >= ATTACK_CRIT_MIN;
        const critBonus = Math.max(0, player.critBonus ?? 0);
        let bonusCrit = false;
        if (scoutCrit) traitNotes.push('Explorador: crítico seguro');
        if (!critical && critBonus > 0 && Math.random() * 100 < critBonus) {
          critical = true;
          bonusCrit = true;
        }
        // Phase 9: Ojo Certero, +10% crit chance (separate roll)
        const elfCrit = traits.raceCritPct(player);
        if (!critical && elfCrit > 0 && Math.random() * 100 < elfCrit) {
          critical = true;
          bonusCrit = true;
          traitNotes.push('Ojo Certero');
        }
        const tb = preAttack('attack', target.info);
        const dmg = this.rollPlayerDamage(player, tb.bonus);
        const total = target.applyDamage(
          hitFor(dmg.raw * tb.mult * (critical ? CRIT_MULTIPLIER : 1), target)
        );
        landed('attack', total, target.enemy ?? null, target.rival ?? null);
        const headline = critical
          ? `¡Crítico${bonusCrit ? ' extra' : ''} x${CRIT_MULTIPLIER}! ${total} de daño`
          : `¡Golpe certero! ${total} de daño`;
        roll = {
          actorId: player.id,
          actorName: player.name,
          actorKind: 'player',
          targetId: target.id,
          targetName: target.name,
          actionType: 'attack',
          headline,
          targetAc: target.def,
          hit: true,
          critical,
          fumble: false,
          damageTotal: total,
          summary: `${headline} — ${player.name} golpea a ${target.name}.`,
        };
      } else {
        const missChoices = [
          {
            headline: '¡Fallo!',
            summary: `¡Fallo! ${player.name} tropezó con su propia sombra y saludó al suelo.`,
          },
          {
            headline: '¡Desastre total!',
            summary: `¡Desastre total! ${player.name} cerró los ojos para concentrarse y atacó a un árbol.`,
          },
          {
            headline: '¡Ridículo absoluto!',
            summary: `¡Ridículo absoluto! A ${player.name} se le resbaló el arma y le pidió perdón a ${target.name}.`,
          },
        ];
        const chosen = missChoices[Math.floor(Math.random() * missChoices.length)];
        roll = {
          actorId: player.id,
          actorName: player.name,
          actorKind: 'player',
          targetId: target.id,
          targetName: target.name,
          actionType: 'attack',
          headline: chosen.headline,
          targetAc: target.def,
          hit: false,
          critical: false,
          fumble: true,
          summary: `${chosen.summary}`,
        };
      }
    } else if (action === 'luck') {
      const target = resolveTarget();
      if ('error' in target) return target;

      const streak = combat.luckStreakByPlayer[player.id] ?? 0;
      const luck = Math.max(0, player.luckBonus ?? 0);
      if (Math.random() < LUCK_CHANCE) {
        const streakMult = luckStreakMultiplier(streak);
        const mult = streakMult * (1 + LUCK_PER_POINT * luck);
        const tb = preAttack('luck', target.info);
        const dmg = this.rollPlayerDamage(player, tb.bonus);
        const totalDmg = target.applyDamage(hitFor(dmg.raw * mult * tb.mult, target));
        landed('luck', totalDmg, target.enemy ?? null, target.rival ?? null);
        combat.luckStreakByPlayer[player.id] = streak + 1;
        const headline = `¡Racha x${streakMult}! ${totalDmg} de daño`;
        roll = {
          actorId: player.id,
          actorName: player.name,
          actorKind: 'player',
          targetId: target.id,
          targetName: target.name,
          actionType: 'luck',
          luckOutcome: 'jackpot',
          headline,
          targetAc: target.def,
          hit: true,
          critical: streakMult >= 5,
          fumble: false,
          damageTotal: totalDmg,
          summary: `¡Suerte! ${player.name} acierta ${streak + 1} seguida${streak + 1 === 1 ? '' : 's'} y golpea a ${target.name} con ${totalDmg} de daño (x${streakMult}).`,
        };
      } else {
        // Phase 9: Pícaro, a failed Suerte costs no HP and the streak only drops by 1
        const rogue = player.subclass === 'rogue';
        const selfDmg = rogue ? 0 : Math.max(1, Math.round(player.maxHp * LUCK_FAIL_HP_PCT));
        player.hp =
          combat.mode === 'pvp'
            ? Math.max(0, player.hp - selfDmg)
            : Math.max(1, player.hp - selfDmg);
        const kept = traits.keepsStreakOnLuckFail(world, player);
        if (!kept) combat.luckStreakByPlayer[player.id] = rogue ? Math.max(0, streak - 1) : 0;
        if (kept) traitNotes.push('Corona Trasga: la racha sigue');
        if (rogue) traits.feed(world, `Pícaro: la racha baja a ${combat.luckStreakByPlayer[player.id]}`);
        const headline = rogue
          ? `¡Mala suerte! Sin daño (Pícaro)`
          : kept ? `¡Mala suerte! -${selfDmg} PV` : `¡Mala suerte! -${selfDmg} PV y racha perdida`;
        roll = {
          actorId: player.id,
          actorName: player.name,
          actorKind: 'player',
          targetId: target.id,
          targetName: target.name,
          actionType: 'luck',
          luckOutcome: 'backfire',
          headline,
          targetAc: target.def,
          hit: false,
          critical: false,
          fumble: true,
          damageTotal: selfDmg,
          summary: `¡Mala suerte! ${player.name} tropieza, pierde ${selfDmg} PV y su racha vuelve a empezar.`,
        };
      }
    } else if (action === 'special') {
      if (player.playerClass === 'Fighter') {
        if (combat.mode === 'pvp') {
          const target = resolveTarget();
          if ('error' in target) return target;
          const tb = preAttack('special', target.info);
          const dmg = this.rollPlayerDamage(player, qteBonus + tb.bonus);
          const total = target.applyDamage(hitFor(dmg.raw * tb.mult * SPECIAL_MULT.fighterSingle, target));
          landed('special', total, null, target.rival ?? null);
          const headline = `¡Tajo Sísmico! ${total} de daño`;
          roll = {
            actorId: player.id,
            actorName: player.name,
            actorKind: 'player',
            targetId: target.id,
            targetName: target.name,
            actionType: 'special',
            headline,
            hit: true,
            damageTotal: total,
            summary: `${headline} — ${player.name} sacude el suelo bajo ${target.name}.`,
          };
        } else {
          const living = tells.reachable(combat);
          const mult = living.length === 1 ? SPECIAL_MULT.fighterSingle : SPECIAL_MULT.fighterAll;
          const tb = preAttack('special', living.length === 1 ? enemyInfo(living[0]) : null);
          const dmg = this.rollPlayerDamage(player, qteBonus + tb.bonus);
          let sum = 0;
          for (const e of living) {
            const hit = hitFor(dmg.raw * tb.mult * mult, { def: e.ac, defending: false });
            sum += this.damageEnemy(room, player, e, hit, action, hitCtx);
          }
          landed('special', sum, living[0] ?? null, null);
          const headline =
            living.length === 1 ? `¡Tajo Sísmico! ${sum} de daño (x${mult})` : `¡Tajo Sísmico! ${sum} en total a todos`;
          roll = {
            actorId: player.id,
            actorName: player.name,
            actorKind: 'player',
            targetName: `${living.length} enemigo(s)`,
            actionType: 'special',
            headline,
            hit: true,
            damageTotal: sum,
            summary: `${headline} — ${player.name} golpea la tierra e impacta a todos los enemigos.`,
          };
        }
      } else {
        const target = resolveTarget();
        if ('error' in target) return target;
        const isWizard = player.playerClass === 'Wizard';
        const mult = isWizard ? SPECIAL_MULT.wizard : SPECIAL_MULT.rogue;
        const tb = preAttack('special', target.info);
        const dmg = this.rollPlayerDamage(player, qteBonus + tb.bonus);
        const total = target.applyDamage(hitFor(dmg.raw * tb.mult * mult, target));
        landed('special', total, target.enemy ?? null, target.rival ?? null);
        const headline = isWizard ? `¡Bola de Fuego! ${total} de daño` : `¡Golpe Furtivo! ${total} de daño`;
        roll = {
          actorId: player.id,
          actorName: player.name,
          actorKind: 'player',
          targetId: target.id,
          targetName: target.name,
          actionType: 'special',
          headline,
          hit: true,
          critical: true,
          damageTotal: total,
          summary: isWizard
            ? `${headline} — ${player.name} incinera a ${target.name}.`
            : `${headline} — ${player.name} aparece por la espalda de ${target.name}.`,
        };
      }
    } else if (action === 'skill_safe' || action === 'skill_shield' || action === 'skill_pierce') {
      if (action === 'skill_safe') {
        const target = resolveTarget();
        if ('error' in target) return target;
        const tb = preAttack('skill_safe', target.info);
        const dmg = this.rollPlayerDamage(player, qteBonus + tb.bonus);
        const total = target.applyDamage(hitFor(dmg.raw * tb.mult * SKILL_SAFE_MULT, target));
        landed('skill_safe', total, target.enemy ?? null, target.rival ?? null);
        const headline = `¡Golpe Seguro! ${total} de daño`;
        roll = {
          actorId: player.id,
          actorName: player.name,
          actorKind: 'player',
          targetId: target.id,
          targetName: target.name,
          actionType: 'skill_safe',
          headline,
          hit: true,
          damageTotal: total,
          summary: `${headline} — ${player.name} impacta con precisión total a ${target.name}.`,
        };
      } else if (action === 'skill_shield') {
        const healVal = 8 + qte * 2 + Math.round(player.maxHp * 0.2);
        if (combat.mode === 'pvp') {
          traits.onHeal(world, player, healVal);
          combat.defendingIds.push(player.id);
        } else {
          for (const ally of room.players) {
            if (ally.hp > 0) {
              traits.onHeal(world, ally, healVal);
              if (!combat.defendingIds.includes(ally.id)) {
                combat.defendingIds.push(ally.id);
              }
            }
          }
        }
        for (const ally of coop ? room.players.filter((p) => p.hp > 0) : [player]) {
          statuses.apply(combat, ally.id, statuses.shieldStatus(ally.maxHp, STATUS_TUNING.groupShieldHp, STATUS_TUNING.groupShieldTurns));
        }
        const headline = `¡Escudo de Grupo! +${healVal} Vida, Escudo y -20% daño recibido`;
        roll = {
          actorId: player.id,
          actorName: player.name,
          actorKind: 'player',
          actionType: 'skill_shield',
          headline,
          hit: true,
          healAmount: healVal,
          summary: `${headline} — ${player.name} protege y sana al grupo.`,
        };
      } else {
        const target = resolveTarget();
        if ('error' in target) return target;
        const tb = preAttack('skill_pierce', target.info);
        const dmg = this.rollPlayerDamage(player, qteBonus + tb.bonus);
        const total = target.applyDamage(hitFor(dmg.raw * tb.mult * SKILL_PIERCE_MULT, target, true));
        landed('skill_pierce', total, target.enemy ?? null, target.rival ?? null);
        const headline = `¡Descarga Certera! ${total} de daño`;
        roll = {
          actorId: player.id,
          actorName: player.name,
          actorKind: 'player',
          targetId: target.id,
          targetName: target.name,
          actionType: 'skill_pierce',
          headline,
          hit: true,
          critical: true,
          damageTotal: total,
          summary: `${headline} — ${player.name} atraviesa la defensa de ${target.name}.`,
        };
      }
    } else if (action === 'skill_race') {
      // Phase 9: race skills (PvE only)
      const race = player.race ?? 'Human';
      const skillName = RACE_SKILL[race].name;
      if (race === 'Elf') {
        // Disparo Certero: always counts as the weakness, never misses
        const target = resolveTarget();
        if ('error' in target) return target;
        hitCtx.forceWeak = true;
        const tb = preAttack('skill_safe', target.info);
        const dmg = this.rollPlayerDamage(player, tb.bonus);
        const total = target.applyDamage(hitFor(dmg.raw * tb.mult * RACE_TUNING.elfShotMult, target));
        landed('skill_safe', total, target.enemy ?? null, target.rival ?? null);
        const headline = `¡${skillName}! ${total} de daño`;
        roll = {
          actorId: player.id,
          actorName: player.name,
          actorKind: 'player',
          targetId: target.id,
          targetName: target.name,
          actionType: 'skill_race',
          headline,
          hit: true,
          critical: false,
          damageTotal: total,
          summary: `${headline} — ${player.name} apunta al punto débil de ${target.name}.`,
        };
      } else if (race === 'Human') {
        const r = traits.useShout(world, player);
        if (r.duo > 0) this.addDuo(room, r.duo, false);
        const solo = room.players.length <= 1;
        const headline = solo
          ? `¡${skillName}! +20% daño${r.healed > 0 ? ` y +${r.healed} PV` : ''}`
          : `¡${skillName}! El grupo hace +20% de daño`;
        roll = {
          actorId: player.id,
          actorName: player.name,
          actorKind: 'player',
          actionType: 'skill_race',
          headline,
          hit: true,
          ...(r.healed > 0 ? { healAmount: r.healed } : {}),
          summary: solo
            ? `${headline} — ${player.name} grita y se anima hasta el final de la ronda siguiente.`
            : `${headline} — ${player.name} anima al grupo hasta el final de la ronda siguiente (barra Dúo +${r.duo}).`,
        };
      } else {
        traits.useTaunt(world, player);
        guide.refreshIntents(combat, room.players, null);
        const solo = room.players.length <= 1;
        const headline = solo
          ? `¡${skillName}! -30% daño y devuelve 30%`
          : `¡${skillName}! Todos atacan a ${player.name}`;
        roll = {
          actorId: player.id,
          actorName: player.name,
          actorKind: 'player',
          actionType: 'skill_race',
          headline,
          hit: true,
          summary: solo
            ? `${headline} — ${player.name} se planta: recibe -30% y devuelve el 30% del daño hasta su próximo turno.`
            : `${headline} — ${player.name} provoca a los enemigos: le atacan solo a él y recibe -30% hasta su próximo turno.`,
        };
      }
    } else if (treeSkill) {
      // Phase 22: talents and scrolls. Everything comes from the skill's data (shared/src/skills.ts)
      const chain = chainReady(combat, player.id, action);
      const rank = chainedRank(treeSkill.ranks[treeRank - 1], chain);
      if (chain) {
        traitNotes.push(`🔗 ${chain.text}`);
        traits.feed(world, `🔗 Cadena: ${chain.text}`);
      }
      let foes: ResolvedTarget[] = [];
      if (treeSkill.target === 'enemy') {
        const target = resolveTarget();
        if ('error' in target) return target;
        foes = [target];
      } else if (treeSkill.target === 'enemies') {
        foes = allTargets();
      }
      const parts: string[] = [];
      let sum = 0;
      let healSum = 0;
      const user = treeSkills.userState(combat, player, chain);

      if (foes.length > 0) {
        if (treeSkill.sureWeak) hitCtx.forceWeak = true;
        const won = rank.win === undefined || Math.random() < rank.win;
        if (rank.win !== undefined) parts.push(won ? '¡Sale bien!' : 'Sale mal');
        const tb = preAttack('tree', foes.length === 1 ? foes[0].info : null);
        const dmg = this.rollPlayerDamage(player, tb.bonus);
        const inflicted = new Set<StatusKind>();
        for (const t of foes) {
          const mult = (chain?.bonus.crit ? CRIT_MULTIPLIER : 1) * treeSkills.damageMult(
            treeSkill,
            rank,
            { hp: t.info.hp, maxHp: t.info.maxHp, statuses: statuses.listOf(combat, t.id), aimsAlly: Boolean(t.info.intentAlly), ...user },
            won
          );
          if (treeSkill.breakShield) statuses.remove(combat, t.id, 'shield');
          sum += t.applyDamage(hitFor(dmg.raw * tb.mult * mult, t, treeSkill.pierce));
          const alive = (t.enemy ?? t.rival)?.hp ?? 0;
          if (alive <= 0) {
            if (treeSkill.refund === 'kill') refunded = traits.useOnce(world, player, `refund:${treeSkill.id}`);
            continue;
          }
          for (const kind of treeSkill.inflict ?? []) {
            if (kind === 'sentenced') {
              if (statuses.sentence(combat, t.id, player.id)) inflicted.add(kind);
              continue;
            }
            const control = kind === 'stun' || kind === 'frozen';
            if (control && Math.random() >= treeSkills.controlChance(rank, Boolean(t.enemy?.isBoss) || Boolean(t.rival))) continue;
            const status = traits.makeStatus(player, kind);
            if (control) status.turns = 1;
            else if (kind === 'burn') status.turns = Math.max(status.turns, treeSkill.burnTurns ?? 0) + (chain?.bonus.burnTurns ?? 0);
            else if (rank.turns) status.turns = rank.turns;
            if (statuses.apply(combat, t.id, status)) inflicted.add(kind);
          }
        }
        for (const kind of inflicted) parts.push(`+${STATUS_DEFS[kind].name}`);
        landed('tree', sum, foes[0].enemy ?? null, foes[0].rival ?? null);
        if (won && treeSkill.refund === 'win') refunded = traits.useOnce(world, player, `refund:${treeSkill.id}`);
        if (won && treeSkill.streak) combat.luckStreakByPlayer[player.id] = (combat.luckStreakByPlayer[player.id] ?? 0) + 1;
      }

      // Phase 40: signature extra of a Legendario, 1 turn on the enemy hit or on all of them
      if (treeSkill.curse) {
        const cursed = foes.length === 1 && treeSkill.target === 'enemy' ? foes : allTargets();
        for (const kind of treeSkill.curse) {
          const hit = cursed.filter((t) => ((t.enemy ?? t.rival)?.hp ?? 0) > 0 && statuses.apply(combat, t.id, { kind, turns: 1 }));
          if (hit.length > 0) parts.push(`+${STATUS_DEFS[kind].name}`);
        }
      }

      // Phase 24: the user pays with HP, then heals from the damage dealt
      /** Extra lines for the plain feedback of a hit, which only tells the damage. */
      const extras: string[] = [];
      if (rank.cost) {
        const paid = Math.min(player.hp - 1, Math.max(1, Math.round(player.maxHp * rank.cost)));
        player.hp -= paid;
        if (paid > 0) extras.push(`-${paid} Vida`);
      }
      if (rank.steal && sum > 0 && player.hp > 0) {
        const got = traits.onHeal(world, player, Math.max(1, Math.round(sum * rank.steal)));
        if (got > 0) extras.push(`te curas ${got}`);
      }
      parts.push(...extras);

      // Allies (alone or in PvP: only the player)
      const team = coop ? room.players.filter((p) => p.hp > 0) : [player];
      const allies =
        treeSkill.target === 'party'
          ? team
          : treeSkill.target === 'weakest'
            ? [[...team].sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0]]
            : treeSkill.target === 'self' || treeSkill.self
              ? [player]
              : [];
      for (const ally of allies) {
        if (treeSkill.cleanse) {
          for (const st of statuses.listOf(combat, ally.id)) {
            if (treeSkills.isBadStatus(st.kind)) statuses.remove(combat, ally.id, st.kind);
          }
        }
        if (rank.heal) healSum += traits.onHeal(world, ally, Math.max(1, Math.round(ally.maxHp * rank.heal)));
        for (const kind of treeSkill.grant ?? []) {
          statuses.apply(
            combat,
            ally.id,
            kind === 'shield'
              ? statuses.shieldStatus(ally.maxHp, rank.shield ?? 0, TALENT.shieldTurns)
              : { kind, turns: rank.turns ?? 1 }
          );
        }
        if (treeSkill.guard && !combat.defendingIds.includes(ally.id)) combat.defendingIds.push(ally.id);
        if (rank.reflect) traits.readyReflect(world, ally, rank.reflect);
        // Phase 47: Maná for who pays with it, shorter cooldowns for who does not yet
        if (rank.cdCut && usesMana(ally)) {
          const gain = rank.cdCut * MANA_PER_CD_TURN;
          if (ally.id === player.id) manaGain += gain;
          else this.setMana(combat, ally.id, manaOf(combat, ally.id) + gain);
        } else if (rank.cdCut) {
          const cds = ally.id === player.id ? myCooldowns : { ...(combat.cooldownsByPlayer[ally.id] ?? {}) };
          for (const key of Object.keys(cds)) {
            if (key !== 'relay') cds[key] = Math.max(0, cds[key] - rank.cdCut);
          }
          combat.cooldownsByPlayer[ally.id] = cds;
        }
      }
      if (allies.length > 0) {
        if (rank.heal) parts.push(`+${healSum} Vida`);
        if (rank.shield) parts.push(`Escudo ${Math.round(rank.shield * 100)}%`);
        for (const kind of treeSkill.grant ?? []) if (kind !== 'shield') parts.push(STATUS_DEFS[kind].name);
        if (treeSkill.guard) parts.push('en guardia');
        if (rank.cdCut) parts.push(`+${rank.cdCut * MANA_PER_CD_TURN} de Maná`);
        if (rank.reflect) parts.push(`devuelve ${Math.round(rank.reflect * 100)}%`);
        if (treeSkill.self && rank.shield) extras.push(`Escudo ${Math.round(rank.shield * 100)}%`);
        if (treeSkill.self && treeSkill.guard) extras.push('en guardia');
      }
      if (treeSkill.taunt) {
        traits.useTaunt(world, player);
        if (coop) guide.refreshIntents(combat, room.players, null);
        if (coop && room.players.length > 1) parts.push(`todos atacan a ${player.name}`);
      }
      if (refunded) {
        parts.push('recuperas su Maná');
        extras.push(`recuperas el Maná de ${treeSkill.name}`);
      }
      if (foes.length > 0 && extras.length > 0) traits.feed(world, extras.join(' · '));
      if (rank.duo && room.players.length > 1 && coop) {
        this.addDuo(room, rank.duo, false);
        parts.push(`barra Dúo +${rank.duo}`);
      }

      // Phase 23: the user's next triple dodge
      if (rank.dodge || rank.riposte) {
        traits.readyDodge(world, player, rank.dodge ?? 0, rank.riposte ?? 0);
        if (rank.dodge) parts.push(`triple esquiva +${rank.dodge}`);
        if (rank.riposte) parts.push('contragolpe listo');
        // The plain line of a hit only tells the damage
        if (rank.dodge && foes.length > 0) traits.feed(world, `Próxima triple esquiva +${rank.dodge}`);
      }
      spiritCalls = rank.spirits ?? 0;

      const single = foes.length === 1 ? foes[0] : null;
      const helped = treeSkill.target === 'weakest' ? allies[0] : null;
      const dealtText = foes.length > 0 ? `${sum} de daño${foes.length > 1 ? ' en total' : ''}` : '';
      const headline = `¡${treeSkill.name.replace(/[¡!]/g, '')}!${[dealtText, ...parts].filter(Boolean).length > 0 ? ` ${[dealtText, ...parts].filter(Boolean).join(' · ')}` : ''}`;
      roll = {
        actorId: player.id,
        actorName: player.name,
        actorKind: 'player',
        ...(single ? { targetId: single.id, targetName: single.name } : {}),
        ...(helped ? { targetId: helped.id, targetName: helped.name } : {}),
        ...(foes.length > 1 ? { targetName: `${foes.length} enemigos` } : {}),
        actionType: 'tree',
        skillId: treeSkill.id,
        headline,
        hit: true,
        ...(foes.length > 0 ? { damageTotal: sum } : {}),
        ...(chain?.bonus.crit ? { critical: true } : {}),
        ...(healSum > 0 ? { healAmount: healSum } : {}),
        summary: `${headline} — ${player.name} usa ${treeSkill.emoji} ${treeSkill.name}${single ? ` contra ${single.name}` : helped && helped.id !== player.id ? ` en ${helped.name}` : ''}.`,
      };
    } else if (action === 'mythic_uriel' || action === 'mythic_raphael') {
      if (!MYTHICS_ENABLED) return { error: 'Las habilidades míticas están desactivadas.' };
      const mythicId: MythicId = action === 'mythic_uriel' ? 'uriel' : 'raphael';
      const owned = player.unlockedMythics ?? [];
      if (!owned.includes(mythicId)) {
        return { error: 'No tienes esa habilidad mítica.' };
      }
      combat.mythicsUsedByPlayer = combat.mythicsUsedByPlayer ?? {};
      const used = combat.mythicsUsedByPlayer[player.id] ?? [];
      if (used.includes(mythicId)) {
        return { error: 'Esa habilidad ya se usó en este combate.' };
      }
      combat.mythicsUsedByPlayer[player.id] = [...used, mythicId];
      const info = MYTHICS[mythicId];
      if (mythicId === 'uriel') {
        combat.urielRoundsByPlayer = { ...(combat.urielRoundsByPlayer ?? {}), [player.id]: 3 };
        combat.perfectDodgesByPlayer = { ...(combat.perfectDodgesByPlayer ?? {}), [player.id]: 0 };
      } else {
        combat.raphaelChargeByPlayer = { ...(combat.raphaelChargeByPlayer ?? {}), [player.id]: 3 };
      }
      const headline = `${info.name}. ${info.title}.`;
      roll = {
        actorId: player.id,
        actorName: player.name,
        actorKind: 'player',
        actionType: 'special',
        headline,
        hit: true,
        summary: `${player.name} invoca a ${info.name}. ${info.blurb}`,
      };
    } else if (action === 'bomb') {
      const target = resolveTarget();
      if ('error' in target) return target;
      const owned = player.inventory?.bomb ?? 0;
      if (owned <= 0) {
        return { error: 'No tienes bombas arcanas. Cómpralas en la tienda.' };
      }
      player.inventory.bomb = owned - 1;
      if (player.inventory.bomb <= 0) delete player.inventory.bomb;
      const power = BOMB_POWER * damageSpread();
      const lifePart = Math.max(1, Math.round(player.maxHp * BOMB_MAXHP_PCT));
      const bombTotal = target.applyDamage(hitFor(power + lifePart, target));
      const headline = `¡Explosión arcana! ${bombTotal} de daño`;
      roll = {
        actorId: player.id,
        actorName: player.name,
        actorKind: 'player',
        targetId: target.id,
        targetName: target.name,
        actionType: 'bomb',
        headline,
        hit: true,
        critical: false,
        fumble: false,
        damageTotal: bombTotal,
        summary: `¡Explosión arcana! ${player.name} lanza una bomba a ${target.name} e inflige ${bombTotal} de daño.`,
      };
    } else if (isItemAction(action)) {
      // Phase 37: items of the workshop
      const itemId = itemActionId(action);
      const item = Object.hasOwn(BATTLE_ITEMS, itemId) ? BATTLE_ITEMS[itemId] : undefined;
      const owned = player.inventory?.[itemId] ?? 0;
      if (!item || owned <= 0) return { error: 'No tienes ese objeto.' };
      const aim = item.target === 'self' ? null : item.target === 'all' ? allTargets() : resolveTarget();
      if (aim && 'error' in aim) return aim;
      if (owned === 1) delete player.inventory[itemId];
      else player.inventory[itemId] = owned - 1;
      const name = ITEMS_BY_ID[itemId].name;
      const common = { actorId: player.id, actorName: player.name, actorKind: 'player' as const, hit: true };
      if (item.power) {
        const foes = Array.isArray(aim) ? aim : aim ? [aim] : [];
        const power = item.power * damageSpread();
        const lifePart = Math.max(1, Math.round(player.maxHp * BOMB_MAXHP_PCT));
        let total = 0;
        for (const t of foes) {
          total += t.applyDamage(hitFor(power + lifePart, t));
          if (!item.status) continue;
          if (t.enemy && t.enemy.hp > 0) statuses.apply(combat, t.enemy.id, traits.hitStatus(player, item.status, item.turns));
          else if (t.rival && t.rival.hp > 0) statuses.apply(combat, t.rival.id, traits.hitStatus(player, item.status, item.turns));
        }
        const one = foes.length === 1 ? foes[0] : null;
        const extra = item.status ? ` + ${STATUS_DEFS[item.status].name}` : '';
        const headline = `¡${name}! ${total} de daño${one ? '' : ' a todos'}${extra}`;
        roll = {
          ...common,
          ...(one ? { targetId: one.id, targetName: one.name } : { targetName: `${foes.length} enemigos` }),
          actionType: 'bomb',
          headline,
          critical: false,
          fumble: false,
          damageTotal: total,
          summary: `${player.name} lanza ${name}${one ? ` a ${one.name}` : ' contra todos'} e inflige ${total} de daño${extra}.`,
        };
      } else if (item.status && aim) {
        // Phase 38: no damage, only the status
        const foes = Array.isArray(aim) ? aim : [aim];
        for (const t of foes) statuses.apply(combat, t.id, traits.hitStatus(player, item.status, item.turns));
        const what = STATUS_DEFS[item.status].name;
        roll = {
          ...common,
          targetName: `${foes.length} enemigos`,
          actionType: 'bomb',
          headline: `¡${name}! ${what} a todos`,
          summary: `${player.name} lanza ${name}: ${what} a todos.`,
        };
      } else {
        const healed = item.heal ? traits.onHeal(world, player, traits.potionAmount(player, Math.round(player.maxHp * item.heal))) : 0;
        const cured = new Set<StatusKind>();
        for (const p of item.curesGroup && coop ? room.players : [player]) {
          for (const kind of item.cures ?? []) {
            if (!statuses.has(statuses.listOf(combat, p.id), kind)) continue;
            statuses.remove(combat, p.id, kind);
            cured.add(kind);
          }
        }
        const free = [...cured].map((k) => STATUS_DEFS[k].name).join(' y ');
        const what = [item.heal ? `+${healed} PV` : '', item.cures && (free || !item.heal) ? (free ? `Sin ${free}` : 'No había nada que curar') : ''].filter(Boolean).join('. ');
        roll = {
          ...common,
          actionType: 'potion',
          headline: `¡${name}! ${what}`,
          healAmount: healed,
          summary: `${player.name} bebe ${name}. ${what}.`,
        };
      }
    } else if (action === 'duo') {
      const partner = room.players.find((p) => p.id === duoPartnerId);
      if (!partner) return { error: 'Tu compañero de Dúo ya no está.' };
      const target = resolveTarget();
      if ('error' in target) return target;
      const pair = [player.playerClass, partner.playerClass].sort().join('+');
      const sameClass = player.playerClass === partner.playerClass;
      const tb = preAttack('duo', target.info);
      const dmg = this.rollPlayerDamage(player, tb.bonus);
      let headline: string;
      let summary: string;
      let total = 0;
      let critical = false;
      let targetName = target.name;
      let targetIdOut: string | undefined = target.id;
      if (pair === 'Fighter+Wizard') {
        const living = tells.reachable(combat);
        for (const e of living) {
          const hit = hitFor(dmg.raw * tb.mult * DUO_MULT_FIGHTER_WIZARD_ALL, { def: e.ac, defending: false });
          total += this.damageEnemy(room, player, e, hit, action, hitCtx);
          if (e.hp > 0) statuses.apply(combat, e.id, traits.makeStatus(player, 'burn'));
        }
        targetName = `${living.length} enemigo(s)`;
        targetIdOut = undefined;
        headline = `¡DÚO Tormenta de Acero! ${total} a todos + Quemadura`;
        summary = `${headline} — ${player.name} y ${partner.name} arrasan el campo.`;
      } else {
        let mult = DUO_MULT;
        let extra = '';
        if (sameClass) {
          mult = DUO_MULT_SAME_CLASS;
          extra = ' (misma clase x2.8)';
        } else if (pair === 'Fighter+Rogue') {
          mult = DUO_MULT_FIGHTER_ROGUE;
          critical = true;
          extra = ' (¡crítico x3!)';
        } else if (pair === 'Rogue+Wizard' && target.enemy) {
          const before = target.enemy.statuses ?? [];
          const consumed = before.filter((x) => x.kind === 'burn' || x.kind === 'poison').length;
          target.enemy.statuses = before.filter((x) => x.kind !== 'burn' && x.kind !== 'poison');
          if (consumed > 0) {
            mult *= 1 + DUO_STATUS_CONSUME_BONUS * consumed;
            extra = ` (consume ${consumed} estado${consumed === 1 ? '' : 's'}, +${consumed * 40}%)`;
          }
        }
        total = target.applyDamage(hitFor(dmg.raw * tb.mult * mult, target));
        headline = `¡ATAQUE DÚO! ${total} de daño${extra}`;
        summary = `${headline} — ${player.name} y ${partner.name} golpean juntos a ${target.name}.`;
      }
      landed('duo', total, target.enemy ?? null, null);
      combat.duoBar = 0;
      roll = {
        actorId: player.id,
        actorName: player.name,
        actorKind: 'player',
        partnerId: partner.id,
        partnerName: partner.name,
        targetId: targetIdOut,
        targetName,
        actionType: 'duo',
        headline,
        hit: true,
        critical,
        damageTotal: total,
        summary,
      };
    } else if (action === 'trio') {
      // Phase 8: Ataque Trío, x3.5 to the target and x1 to every other enemy
      const p1 = room.players.find((p) => p.id === duoPartnerId);
      const p2 = room.players.find((p) => p.id === trioPartnerId);
      if (!p1 || !p2) return { error: 'Tus compañeros de Trío ya no están.' };
      const target = resolveTarget();
      if ('error' in target) return target;
      const tb = preAttack('duo', target.info);
      const dmg = this.rollPlayerDamage(player, tb.bonus);
      let total = target.applyDamage(hitFor(dmg.raw * tb.mult * TRIO_MULT, target));
      let splash = 0;
      for (const e of tells.reachable(combat).filter((x) => x.id !== target.id)) {
        splash += this.damageEnemy(room, player, e, hitFor(dmg.raw * tb.mult * TRIO_SPLASH_MULT, { def: e.ac, defending: false }), action, hitCtx);
      }
      total += splash;
      landed('duo', total, target.enemy ?? null, null);
      combat.duoBar = 0;
      const headline = `¡ATAQUE TRÍO! ${total} de daño${splash > 0 ? ` (${splash} a los demás)` : ''}`;
      roll = {
        actorId: player.id,
        actorName: player.name,
        actorKind: 'player',
        partnerId: p1.id,
        partnerName: p1.name,
        partner2Id: p2.id,
        partner2Name: p2.name,
        targetId: target.id,
        targetName: target.name,
        actionType: 'trio',
        headline,
        hit: true,
        critical: false,
        damageTotal: total,
        summary: `${headline} — ${player.name}, ${p1.name} y ${p2.name} atacan juntos a ${target.name}.`,
      };
    } else if (action === 'relay') {
      const ally = room.players.find((p) => p.id === targetId) as PlayerState;
      combat.relay = { giverId: player.id, receiverId: ally.id };
      roll = {
        actorId: player.id,
        actorName: player.name,
        actorKind: 'player',
        targetId: ally.id,
        targetName: ally.name,
        actionType: 'relay',
        headline: `¡Relevo! ${ally.name} actúa ahora (+30% daño)`,
        summary: `${player.name} cede su turno a ${ally.name}, que actúa ahora con +30% de daño y conserva su propio turno.`,
      };
    } else if (action === 'rescue') {
      const ally = room.players.find((p) => p.id === targetId) as PlayerState;
      const rescuePct = traits.rescueHpPct(world, player, RESCUE_HP_PCT);
      ally.hp = Math.max(1, Math.round(ally.maxHp * rescuePct));
      combat.playerStatuses[ally.id] = [];
      statuses.apply(combat, ally.id, { kind: 'regen', turns: STATUS_TUNING.rescueRegenTurns });
      combat.rescuedIds = [...(combat.rescuedIds ?? []), ally.id];
      roll = {
        actorId: player.id,
        actorName: player.name,
        actorKind: 'player',
        targetId: ally.id,
        targetName: ally.name,
        actionType: 'rescue',
        headline: `¡Rescate! ${ally.name} vuelve con ${ally.hp} PV`,
        healAmount: ally.hp,
        summary: `${player.name} usa su turno para levantar a ${ally.name}, que vuelve al combate con el ${Math.round(rescuePct * 100)}% de su vida.`,
      };
    } else if (action === 'defend') {
      combat.defendingIds.push(player.id);
      const covered = traits.onDefend(world, player);
      for (const id of covered) {
        if (!combat.defendingIds.includes(id)) combat.defendingIds.push(id);
      }
      if (covered.length > 0) traitNotes.push('Set Glacial: cubres a tus aliados');
      // Phase 36: behind the guard, the smoke clears
      if (statuses.listOf(combat, player.id).some((s) => s.kind === 'weak' && s.smoke)) {
        statuses.remove(combat, player.id, 'weak');
        traitNotes.push('💨 El humo se va: ya no estás Débil');
      }
      roll = {
        actorId: player.id,
        actorName: player.name,
        actorKind: 'player',
        actionType: 'defend',
        headline: `¡Guardia alta! (-${Math.round((1 - traits.defendMultFor(player)) * 100)}% daño)`,
        summary: `${player.name} adopta postura defensiva (recibe un ${Math.round((1 - traits.defendMultFor(player)) * 100)}% menos de daño hasta su próximo turno).`,
      };
    } else {
      const freeLeft = combat.potionsLeftByPlayer[player.id] ?? 0;
      const bagLeft = player.inventory?.potion ?? 0;
      if (freeLeft <= 0 && bagLeft <= 0) {
        return { error: 'No te quedan pociones.' };
      }
      if (freeLeft > 0) {
        combat.potionsLeftByPlayer[player.id] = freeLeft - 1;
      } else {
        player.inventory.potion = bagLeft - 1;
        if (player.inventory.potion <= 0) delete player.inventory.potion;
      }
      const healTotal = traits.potionAmount(player, potionHeal(player.maxHp));
      const healed = traits.onHeal(world, player, healTotal);
      roll = {
        actorId: player.id,
        actorName: player.name,
        actorKind: 'player',
        actionType: 'potion',
        headline: `¡Curación! +${healed} PV`,
        healAmount: healed,
        summary: `¡Curación! ${player.name} bebe una poción y recupera ${healed} PV (30% de su vida).`,
      };
    }

    // Phase 47: the skill is paid first, so what it gives is not lost at the top of the bar
    if (onMana) {
      const paid = cooldownKey && !refunded ? manaCost(player, action) : 0;
      if (paid || manaGain) this.setMana(combat, player.id, manaOf(combat, player.id) - paid + manaGain);
    }

    // Cooldowns: the used skill starts its cooldown, then this own turn counts down every skill.
    // An action taken through a Relevo is not the player's own turn, so nothing counts down.
    const nextCooldowns: Record<string, number> = { ...myCooldowns };
    if (treeSkill?.once) traits.useOnce(world, player, onceKey(treeSkill.id));
    else if (cooldownKey && !onMana && !refunded) {
      const baseCd = treeSkill
        ? treeSkill.cooldown
        : cooldownKey === 'skill_race'
          ? RACE_SKILL[player.race ?? 'Human'].cooldown
          : SKILL_COOLDOWNS[cooldownKey as SkillCooldownKey];
      nextCooldowns[cooldownKey] = traits.cooldownFor(player, baseCd);
    }
    if (action === 'relay') nextCooldowns.relay = RELAY_COOLDOWN;
    regionTraits.recordAction(combat, player.id, action);
    combat.lastActions = { ...combat.lastActions, [player.id]: action };
    combat.cooldownsByPlayer[player.id] = inRelay ? nextCooldowns : this.countDownCooldowns(nextCooldowns);

    // Duo bar: every player hit that deals damage fills it (not solo, not PvP)
    if (
      coop &&
      action !== 'duo' &&
      action !== 'trio' &&
      roll.actorKind === 'player' &&
      roll.hit &&
      (roll.damageTotal ?? 0) > 0 &&
      roll.actionType !== 'skill_shield' &&
      roll.actionType !== 'potion'
    ) {
      this.addDuo(room, DUO_GAIN_HIT * traits.duoBarRate(player));
    }

    // Phase 9: Mago (subclass), the special burns every enemy
    if (coop && roll.hit && player.subclass === 'mage' && roll.actionType === 'special') {
      for (const e of tells.reachable(combat)) {
        statuses.apply(combat, e.id, traits.makeStatus(player, 'burn'));
      }
      traits.feed(world, 'Mago: todos los enemigos arden');
    } else if (coop && roll.hit && roll.targetId && player.playerClass === 'Wizard' && roll.actionType === 'special') {
      // Class statuses on hit: Mago's special burns the target
      const hitEnemy = combat.enemies.find((e) => e.id === roll.targetId);
      if (hitEnemy && hitEnemy.hp > 0) {
        statuses.apply(combat, hitEnemy.id, traits.makeStatus(player, 'burn'));
      }
    }
    // Phase 21: Tajo Sísmico = Lento, Golpe Furtivo = Débil, Descarga Certera = Aturdido (chance)
    if (coop && action === 'special' && player.playerClass === 'Fighter') {
      for (const e of tells.reachable(combat)) statuses.apply(combat, e.id, { kind: 'slow', turns: STATUS_TUNING.slowTurns });
      traitNotes.push('+Lento');
    }
    const struck = coop ? combat.enemies.find((e) => e.id === roll.targetId && e.hp > 0) : undefined;
    if (struck && action === 'special' && player.playerClass === 'Rogue') {
      statuses.apply(combat, struck.id, { kind: 'weak', turns: STATUS_TUNING.weakTurns });
      traitNotes.push('+Débil');
    }
    if (struck && action === 'skill_pierce') {
      const odds = struck.isBoss ? STATUS_TUNING.pierceStunChanceBoss : STATUS_TUNING.pierceStunChance;
      if (Math.random() < odds && statuses.apply(combat, struck.id, { kind: 'stun', turns: 1 })) traitNotes.push('¡Aturdido!');
    }

    // Phase 9: Invocador, the spirit hits a random enemy on every 3rd own turn
    // Phase 23: and as many times as the talent used this turn says
    const spiritHits = spiritCalls + (!inRelay && action !== 'relay' && traits.spiritReady(world, player) ? 1 : 0);
    for (let i = 0; i < spiritHits; i++) {
      const spiritDmg = this.rollPlayerDamage(player, 0).raw * RACE_TUNING.summonerPct;
      if (coop) {
        const pool = tells.reachable(combat);
        const victim = pool[Math.floor(Math.random() * pool.length)];
        if (victim) {
          const spiritCtx = { ...hitCtx, forceWeak: false, weakBonus: 0, notes: [] as string[], regionNoted: true, touched: undefined };
          const dealt = this.damageEnemy(room, player, victim, hitFor(spiritDmg, { def: victim.ac, defending: false }), 'spirit', spiritCtx);
          traits.feed(world, `Espíritu: ${dealt} a ${victim.name}`);
          traitNotes.push(`Espíritu ${dealt}`);
        }
      } else {
        const rival = room.players.find((p) => p.id !== player.id && p.hp > 0);
        if (rival) {
          const raw = hitFor(spiritDmg, { def: rival.ac, defending: combat.defendingIds.includes(rival.id), defMult: traits.defendMultFor(rival) });
          traits.feed(world, `Espíritu: ${this.hitRival(room, player, rival, raw, [])} a ${rival.name}`);
        }
      }
    }

    // Phase 35 Suelo Ardiente: touching the enemy in the fire burns (a miss gets close too)
    if (coop && !isRangedAction(action, player) && combat.enemies.some((e) => (hitCtx.touched.has(e.id) || e.id === roll.targetId) && regionTraits.inFire(combat, e))) {
      if (traits.groundProof(player)) traitNotes.push('Amuleto de Obsidiana: el fuego no te quema');
      else {
        statuses.apply(combat, player.id, { kind: 'burn', turns: STATUS_TURNS });
        this.pushLog(combat, `🔥 ${player.name} ataca dentro del fuego: Quemadura (${STATUS_TURNS}).`);
        traitNotes.push('🔥 Te quemas');
        regionTraits.proc(combat, '🔥 ¡Suelo Ardiente! Quemadura', player.id);
      }
    }

    if (!inRelay && action !== 'relay') traits.forgetDodge(world, player);

    for (const line of this.settleCombos(room)) traits.feed(world, line);
    if (hitCtx.weakBonus > 0) {
      roll.weakBonus = hitCtx.weakBonus;
      traitNotes.push(`¡Punto débil! +${hitCtx.weakBonus}`);
    }
    roll.plain = guide.plainLine(roll);
    const raceLines = traits.takeFeed(combat);
    if (raceLines.length > 0) roll.plain = `${roll.plain} · ${raceLines.join(' · ')}`;
    if (traitNotes.length > 0) {
      roll.summary = `${roll.summary} (${traitNotes.join(', ')})`;
    }
    traits.onKill(world);
    this.checkBossPhase(combat);

    combat.lastRoll = roll;
    combat.log = [...combat.log, roll.summary].slice(-20);
    this.afterEnemyDamage(room);

    if (combat.mode === 'pvp') {
      const livingPlayers = room.players.filter((p) => p.hp > 0);
      if (livingPlayers.length <= 1) {
        return {
          type: 'ended',
          outcome: this.finishPvpCombat(room, livingPlayers[0] ?? null),
        };
      }
    } else {
      const anyEnemyAlive = combat.enemies.some((e) => e.hp > 0);
      if (!anyEnemyAlive) {
        return { type: 'ended', outcome: this.finishCombat(room, true) };
      }
    }

    // Relevo: the receiver acts next, inside the giver's turn. After the receiver acts, the turn moves on.
    if (action !== 'relay') {
      if (inRelay) combat.relay = null;
      return this.nextTurn(room, roll);
    }
    this.scheduleSave();
    return { type: 'updated', room, roll };
  }

  private addDuo(room: InternalRoom, amount: number, inspire = true): void {
    const combat = room.combat;
    if (!combat || combat.mode !== 'pve' || room.players.length < 2) return;
    // Phase 9: Inspiración, +25% fill while a living Human is in the fight
    const rate = inspire ? traits.inspirationRate(this.traitWorld(room)) : 1;
    combat.duoBar = Math.min(DUO_BAR_MAX, Math.round((combat.duoBar ?? 0) + amount * rate));
  }

  /**
   * The acting player asks a living, connected ally to join a Duo attack.
   * Phase 8: with 3+ players it can be a Trío (two allies; with 4 players the active player picks them).
   */
  public requestDuo(
    socketId: string,
    allyId: string,
    targetId?: string,
    trio = false,
    allyIds?: string[]
  ): { room: InternalRoom; request: DuoRequestState } | { error: string } {
    const binding = this.socketToBinding.get(socketId);
    if (!binding) return { error: 'No estás en ninguna sala.' };
    const room = this.rooms.get(binding.roomCode);
    const combat = room?.combat;
    if (!room || room.phase !== 'combat' || !combat) return { error: 'No hay un combate activo.' };
    if (combat.mode !== 'pve') return { error: 'El Dúo solo existe en combates cooperativos.' };
    if (this.actingPlayerId(combat) !== binding.playerId) return { error: 'Aún no es tu turno.' };
    if (combat.duoRequest) return { error: 'Ya hay una invitación de Dúo pendiente.' };
    if ((combat.duoBar ?? 0) < DUO_BAR_MAX) return { error: 'La barra de Dúo aún no está llena.' };
    const me = room.players.find((p) => p.id === binding.playerId);
    if (!me || me.hp <= 0) return { error: 'Tu personaje no puede actuar ahora.' };
    const living = tells.reachable(combat);
    const target = living.find((e) => e.id === targetId) ?? living[0];
    if (!target) return { error: 'No quedan enemigos vivos.' };
    const ready = room.players.filter((p) => p.id !== me.id && p.hp > 0 && p.connected);

    if (trio) {
      if (room.players.length < TRIO_MIN_PLAYERS) return { error: 'El Trío necesita 3 jugadores o más.' };
      let picked: PlayerState[];
      if (ready.length === 2) {
        picked = ready;
      } else {
        const ids = [...new Set(allyIds ?? [])];
        picked = ready.filter((p) => ids.includes(p.id));
        if (picked.length !== 2) return { error: 'Elige dos aliados vivos y conectados para el Trío.' };
      }
      if (picked.length !== 2) return { error: 'Hacen falta dos aliados vivos y conectados para el Trío.' };
      const request: DuoRequestState = {
        id: crypto.randomUUID(),
        fromId: me.id,
        fromName: me.name,
        toId: picked[0].id,
        toName: picked[0].name,
        targetId: target.id,
        expiresAt: Date.now() + DUO_PROMPT_MS,
        trio: true,
        toIds: picked.map((p) => p.id),
        toNames: picked.map((p) => p.name),
        accepted: [],
        declined: [],
      };
      combat.duoRequest = request;
      combat.log = [...combat.log, `${me.name} propone un ataque Trío a ${picked[0].name} y ${picked[1].name}...`].slice(-20);
      return { room, request };
    }

    const ally = ready.find((p) => p.id === allyId);
    if (!ally) return { error: 'Elige un aliado vivo y conectado para el Dúo.' };
    const request: DuoRequestState = {
      id: crypto.randomUUID(),
      fromId: me.id,
      fromName: me.name,
      toId: ally.id,
      toName: ally.name,
      targetId: target.id,
      expiresAt: Date.now() + DUO_PROMPT_MS,
    };
    combat.duoRequest = request;
    combat.log = [...combat.log, `${me.name} propone un ataque Dúo a ${ally.name}...`].slice(-20);
    return { room, request };
  }

  /** The invited ally answers. Accept = combined attack using only the active player's turn. */
  public respondDuo(
    socketId: string,
    accept: boolean
  ): CombatStepOutcome | { room: InternalRoom; declined: true } | { error: string } {
    const binding = this.socketToBinding.get(socketId);
    if (!binding) return { error: 'No estás en ninguna sala.' };
    const room = this.rooms.get(binding.roomCode);
    const combat = room?.combat;
    const request = combat?.duoRequest;
    if (!room || !combat || !request) return { error: 'No hay ninguna invitación de Dúo para ti.' };

    if (request.trio) {
      const ids = request.toIds ?? [];
      const answered = [...(request.accepted ?? []), ...(request.declined ?? [])];
      if (!ids.includes(binding.playerId) || answered.includes(binding.playerId)) {
        return { error: 'No hay ninguna invitación de Trío para ti.' };
      }
      const me = room.players.find((p) => p.id === binding.playerId);
      const ok = accept && Date.now() <= request.expiresAt + 500 && Boolean(me && me.hp > 0);
      if (ok) request.accepted = [...(request.accepted ?? []), binding.playerId];
      else request.declined = [...(request.declined ?? []), binding.playerId];
      const name = me?.name ?? '?';
      combat.log = [...combat.log, ok ? `${name} se une al Trío.` : `${name} no se une al Trío.`].slice(-20);
      if ((request.accepted ?? []).length + (request.declined ?? []).length < ids.length) {
        return { room, declined: true };
      }
      return this.resolveTrio(room, request);
    }

    if (request.toId !== binding.playerId) return { error: 'No hay ninguna invitación de Dúo para ti.' };
    combat.duoRequest = null;
    const ally = room.players.find((p) => p.id === request.toId);
    if (!accept || Date.now() > request.expiresAt + 500 || !ally || ally.hp <= 0) {
      combat.log = [...combat.log, `${request.toName} no se une al Dúo. No se gasta nada.`].slice(-20);
      return { room, declined: true };
    }
    return this.runPlayerAction(room, request.fromId, 'duo', request.targetId, 0, request.toId);
  }

  /** Phase 8: both answered (or time ran out). 2 yes = Trío, 1 yes = Dúo, 0 = nothing spent. */
  private resolveTrio(
    room: InternalRoom,
    request: DuoRequestState
  ): CombatStepOutcome | { room: InternalRoom; declined: true } | { error: string } {
    const combat = room.combat as CombatState;
    combat.duoRequest = null;
    const yes = (request.accepted ?? []).filter((id) => {
      const p = room.players.find((x) => x.id === id);
      return Boolean(p && p.hp > 0);
    });
    if (yes.length >= 2) {
      return this.runPlayerAction(room, request.fromId, 'trio', request.targetId, 0, yes[0], yes[1]);
    }
    if (yes.length === 1) {
      const p = room.players.find((x) => x.id === yes[0]);
      combat.log = [...combat.log, `Solo ${p?.name ?? '?'} se une: se convierte en Dúo.`].slice(-20);
      return this.runPlayerAction(room, request.fromId, 'duo', request.targetId, 0, yes[0]);
    }
    combat.log = [...combat.log, `Nadie se une al Trío. No se gasta nada.`].slice(-20);
    return { room, declined: true };
  }

  /** Called by the server timer: the invitation expires and nothing is spent (a Trío with one yes becomes a Dúo). */
  public expireDuo(
    roomCode: string,
    requestId: string
  ): CombatStepOutcome | { room: InternalRoom; declined: true } | { error: string } | null {
    const room = this.rooms.get(roomCode);
    const combat = room?.combat;
    if (!room || !combat || combat.duoRequest?.id !== requestId) return null;
    const request = combat.duoRequest;
    if (request.trio) return this.resolveTrio(room, request);
    combat.duoRequest = null;
    combat.log = [...combat.log, `Nadie respondió al Dúo. No se gasta nada.`].slice(-20);
    return { room, declined: true };
  }

  /** Phase 8: Apoyo. While it is not your turn, once per round: Animar (+8% damage) or Cubrir (-8% taken). */
  public combatSupport(
    socketId: string,
    kind: 'animar' | 'cubrir'
  ): Answer {
    const binding = this.socketToBinding.get(socketId);
    if (!binding) return { error: 'No estás en ninguna sala.' };
    const room = this.rooms.get(binding.roomCode);
    const combat = room?.combat;
    if (!room || room.phase !== 'combat' || !combat) return { error: 'No hay un combate activo.' };
    if (combat.mode !== 'pve' || room.players.length < SUPPORT_MIN_PLAYERS) {
      return { error: 'Apoyo solo existe en combates de 3 o más jugadores.' };
    }
    const me = room.players.find((p) => p.id === binding.playerId);
    if (!me || me.hp <= 0) return { error: 'Tu personaje no puede apoyar ahora.' };
    if (this.actingPlayerId(combat) === me.id) return { error: 'Apoyo se usa cuando no es tu turno.' };
    if (!combat.support || combat.support.round !== combat.round) {
      combat.support = { round: combat.round, animar: null, cubrir: null, usedIds: [] };
    }
    const sup = combat.support;
    if (sup.usedIds.includes(me.id)) return { error: 'Ya apoyaste en esta ronda.' };
    if (sup[kind]) return { error: `${kind === 'animar' ? 'Animar' : 'Cubrir'} ya está activo esta ronda (no se acumula).` };
    sup[kind] = me.name;
    sup.usedIds = [...sup.usedIds, me.id];
    const notice =
      kind === 'animar'
        ? `📣 ${me.name} anima: todo el grupo hace +8% de daño esta ronda.`
        : `🛡️ ${me.name} cubre: todo el grupo recibe -8% de daño esta ronda.`;
    this.pushLog(combat, notice);
    return { room };
  }

  /** Phase 52: the button of an amulet. In your turn, once per fight, and the turn goes on. */
  public useAmulet(socketId: string, itemId: string): Answer {
    const binding = this.socketToBinding.get(socketId);
    const room = binding && this.rooms.get(binding.roomCode);
    const combat = room?.combat;
    if (!binding || !room || room.phase !== 'combat' || !combat) return { error: 'No hay un combate activo.' };
    const me = room.players.find((p) => p.id === binding.playerId);
    const amulet = activeAmulet(itemId);
    if (!me || me.hp <= 0 || !amulet || !wornSlot(me, itemId)) return { error: 'No llevas ese amuleto.' };
    if (this.actingPlayerId(combat) !== me.id) return { error: 'Aún no es tu turno.' };
    if (combat.duoRequest) return { error: 'Esperando la respuesta al Dúo.' };
    const key = amuletKey(itemId);
    if (traits.wasUsed(combat, me.id, key)) return { error: 'Ese amuleto solo se puede usar una vez por combate.' };
    let done = '';
    if (amulet.power === 'mana') {
      if (!usesMana(me)) return { error: `El Maná empieza en el nivel ${MANA.fromLevel}.` };
      const before = manaOf(combat, me.id);
      if (before >= MANA.max) return { error: 'Ya tienes todo el Maná.' };
      this.setMana(combat, me.id, before + amulet.amount);
      done = `recupera ${manaOf(combat, me.id) - before} de Maná`;
    } else if (amulet.power === 'row') {
      const row = rowIn(combat, me) === 'front' ? 'back' : 'front';
      combat.rows = { ...combat.rows, [me.id]: row };
      done = `pasa a ${ROW_INFO[row].name}`;
    } else if (amulet.power === 'cleanse') {
      const bad = statuses.listOf(combat, me.id).filter((s) => BAD_STATUSES.includes(s.kind));
      if (bad.length === 0) return { error: 'No tienes estados malos.' };
      for (const s of bad) statuses.remove(combat, me.id, s.kind);
      done = `se quita ${[...new Set(bad.map((s) => STATUS_DEFS[s.kind].name))].join(', ')}`;
    } else {
      statuses.apply(combat, me.id, statuses.shieldStatus(me.maxHp, amulet.amount / 100, TRAIT.shieldTurns));
      done = `gana Escudo (${statuses.shieldLeft(statuses.listOf(combat, me.id))})`;
    }
    traits.useOnce(this.traitWorld(room), me, key);
    this.pushLog(combat, `${amulet.icon} ${ITEMS_BY_ID[itemId].name}: ${me.name} ${done}.`);
    return { room };
  }

  /** Phase 8: how many enemies act in a row from the current turn (for faster animations). */
  public enemyRunLength(roomCode: string): number {
    const room = this.rooms.get(roomCode);
    const combat = room?.combat;
    if (!room || !combat) return 0;
    let n = 0;
    const total = combat.turnOrder.length;
    for (let i = 0; i < total; i++) {
      const entry = combat.turnOrder[(combat.turnIndex + i) % total];
      if (!this.isCombatantAlive(room, entry)) continue;
      if (entry.kind !== 'enemy') break;
      n += 1;
    }
    return n;
  }

  /** DEF of a player, including map modifiers. */
  private playerDef(room: InternalRoom, player: PlayerState): number {
    return heatDefense(player.ac, player.heat);
  }

  /** Phase 40: one hit before the target's defense: hitBase (shared, Poder) * (1 + bonuses) * a random ±10%. */
  private rollPlayerDamage(player: PlayerState, bonuses: number): { raw: number } {
    return { raw: Math.max(1, hitBase(player) * Math.max(0, 1 + bonuses) * damageSpread()) };
  }

  private setMana(combat: CombatState, playerId: string, mana: number): void {
    combat.manaByPlayer = { ...combat.manaByPlayer, [playerId]: Math.max(0, Math.min(MANA.max, mana)) };
  }

  private countDownCooldowns(cooldowns: Record<string, number>): Record<string, number> {
    const next: Record<string, number> = {};
    for (const [key, left] of Object.entries(cooldowns)) {
      if (left - 1 > 0) next[key] = left - 1;
    }
    return next;
  }

  /** A player hit lands on a rival (PvP): map rule already in `raw`, then statuses, items and Escudo. */
  private hitRival(room: InternalRoom, player: PlayerState, rival: PlayerState, raw: number, notes: string[]): number {
    const combat = room.combat as CombatState;
    const mine = statuses.listOf(combat, player.id);
    const theirs = statuses.listOf(combat, rival.id);
    notes.push(...statuses.hitNotes(mine, theirs));
    const dmg = Math.max(1, Math.round(raw * statuses.dealtMult(mine) * statuses.takenMult(theirs)));
    statuses.crackIce(combat, rival.id);
    const hit = traits.onHitTaken(this.traitWorld(room), rival, dmg, { player });
    notes.push(...hit.notes);
    const dealt = statuses.absorb(combat, rival.id, hit.damage).damage;
    regionTraits.storeDamage(combat, dealt);
    rival.hp = Math.max(0, rival.hp - dealt);
    return dealt;
  }

  private traitWorld(room: InternalRoom): traits.TraitWorld {
    const combat = room.combat as CombatState;
    return {
      combat,
      players: room.players,
      log: (msg: string) => {
        combat.log = [...combat.log, msg].slice(-20);
      },
    };
  }

  private regionWorld(room: InternalRoom): regionTraits.RegionWorld {
    const world = this.traitWorld(room);
    return { ...world, healPlayer: (p, amount) => traits.onHeal(world, p, amount) };
  }

  private checkBossPhase(combat: CombatState): void {
    if (combat.mode !== 'pve') return;
    for (const e of combat.enemies) {
      if (!e.isBoss || e.hp <= 0) continue;
      const dragon = e.mechanic === 'dragon';
      const phase = (1 + bossPhasesAt(e).filter((at) => e.hp <= e.maxHp * at).length) as 1 | 2 | 3;
      if (phase <= (e.bossPhase ?? 1)) continue;
      e.bossPhase = phase;
      if (!dragon) {
        this.pushLog(combat, `¡FASE 2! ${e.name} se desata (daño x${BOSS_PHASE2_DMG_MULT} y un ataque en área cada ronda).`);
        continue;
      }
      // Phase 36: no more gusts; then the ground, then the heat
      e.tellMove = undefined;
      e.tell = null;
      if (phase === 2) {
        regionTraits.markDragonFire(combat);
        this.pushLog(combat, `¡FASE 2! ${e.name} alza el vuelo y escupe fuego: desde la próxima ronda arden 2 de los 3 sitios.`);
      } else {
        this.pushLog(combat, `¡FASE 3! ${e.name} arde entero: cada ronda sube ${DRAGON_HEAT} el Calor y ataca a todo el grupo (daño x${BOSS_PHASE2_DMG_MULT}). Brotan 2 fuentes: Detrás os refrescáis.`);
      }
    }
  }

  public skipCombatTurn(socketId: string): CombatStepOutcome | { error: string } {
    const binding = this.socketToBinding.get(socketId);
    if (!binding) return { error: 'No estás en ninguna sala.' };

    const room = this.rooms.get(binding.roomCode);
    if (!room || room.phase !== 'combat' || !room.combat) {
      return { error: 'No hay un combate activo.' };
    }

    if (room.hostId !== binding.playerId) {
      return { error: 'Solo el líder del grupo puede saltar un turno.' };
    }

    const combat = room.combat;
    const activeTurn = combat.turnOrder[combat.turnIndex];
    if (!activeTurn || activeTurn.kind !== 'player') {
      return { error: 'Solo se puede saltar el turno de un jugador.' };
    }

    combat.duoRequest = null;
    if (combat.relay) {
      // Skipping during a Relevo skips the receiver's action; the giver's turn is already spent.
      const receiver = room.players.find((p) => p.id === combat.relay?.receiverId);
      combat.relay = null;
      const relayRoll: DiceRollBreakdown = {
        actorId: receiver?.id ?? activeTurn.id,
        actorName: receiver?.name ?? activeTurn.name,
        actorKind: 'player',
        actionType: 'skip',
        summary: `Se saltó el Relevo de ${receiver?.name ?? activeTurn.name}.`,
      };
      combat.lastRoll = relayRoll;
      combat.log = [...combat.log, relayRoll.summary].slice(-20);
      return this.nextTurn(room, relayRoll);
    }
    const roll: DiceRollBreakdown = {
      actorId: activeTurn.id,
      actorName: activeTurn.name,
      actorKind: 'player',
      actionType: 'skip',
      summary: `Se saltó el turno de ${activeTurn.name}.`,
    };
    combat.cooldownsByPlayer = combat.cooldownsByPlayer ?? {};
    combat.cooldownsByPlayer[activeTurn.id] = this.countDownCooldowns(
      combat.cooldownsByPlayer[activeTurn.id] ?? {}
    );
    combat.defendingIds = combat.defendingIds.filter((id) => id !== activeTurn.id);
    // Phase 49: a lost turn breaks the chain
    delete combat.lastActions?.[activeTurn.id];
    combat.lastRoll = roll;
    combat.log = [...combat.log, roll.summary].slice(-20);
    return this.nextTurn(room, roll);
  }

  public prepareEnemyTelegraph(roomCode: string): {
    enemyName: string;
    targetPlayerId: string;
    targetPlayerName: string;
    heavy: boolean;
    area: boolean;
    note?: string;
    elfDodge?: boolean;
  } | null {
    const room = this.rooms.get(roomCode);
    if (!room || room.phase !== 'combat' || !room.combat) return null;
    const plan = this.planEnemyAttack(room);
    if (!plan) return null;
    const enemy = room.combat.enemies.find((e) => e.id === plan.enemyId);
    // Phase 48: nothing to dodge, it heals
    if (enemy && plan.turnStart && roles.healsNow(room.combat, enemy)) return null;
    const target = room.players.find((p) => p.id === plan.targetId);
    const note = enemy ? this.telegraphNote(room, plan, enemy) : undefined;
    return {
      enemyName: enemy?.name ?? 'Enemigo',
      targetPlayerId: plan.area || plan.villager ? '' : plan.targetId,
      targetPlayerName: plan.special === 'smash' ? 'la primera fila' : plan.area ? 'todo el grupo' : plan.villager ? this.goalVillager(room.combat)?.name ?? '' : target?.name ?? '',
      heavy: plan.heavy && enemy?.special !== 'shield',
      area: plan.area,
      ...(note ? { note } : {}),
      ...(!plan.area && !plan.villager && target?.race === 'Elf' ? { elfDodge: true } : {}),
    };
  }

  /**
   * Decide who the active enemy hits next. Bosses attack once per living player each round;
   * in phase 2 one of those attacks is replaced by an area attack. Every 3rd attack is heavy.
   */
  private planEnemyAttack(room: InternalRoom): EnemyAttackPlan | null {
    const combat = room.combat;
    if (!combat) return null;
    const activeTurn = combat.turnOrder[combat.turnIndex];
    if (!activeTurn || activeTurn.kind !== 'enemy') return null;
    const enemy = combat.enemies.find((e) => e.id === activeTurn.id && e.hp > 0);
    const livingPlayers = room.players.filter((p) => p.hp > 0);
    if (!enemy || livingPlayers.length === 0) return null;

    const existing = this.pendingEnemyTarget.get(room.code);
    if (existing && existing.enemyId === enemy.id) return existing;

    let turnStart = true;
    let area = false;
    let special: EnemyAttackPlan['special'] | null = null;
    // Phase 7: the target was planned in advance (shown on the enemy card); plan again if it fell
    const looksAgain = enemy.act === 'archer' && !enemy.tell?.targetId;
    if (!enemy.intentTargetId || looksAgain || !livingPlayers.some((p) => p.id === enemy.intentTargetId)) {
      enemy.intentTargetId = guide.pickIntentTarget(room.players, combat, enemy);
    }
    // Phase 9: Provocar, every enemy attacks only the dwarf
    const taunter = combat.mode === 'pve' ? traits.tauntOf({ combat, players: room.players }) : null;
    if (taunter) enemy.intentTargetId = taunter.id;
    let targetId = enemy.intentTargetId ?? livingPlayers[Math.floor(Math.random() * livingPlayers.length)].id;
    // Phase 33: after the villager, unless an announced move is due now
    const villager = !taunter && !enemy.isBoss && Boolean(enemy.onVillager) && this.goalVillager(combat) !== null && !tells.dueTell(combat, enemy);

    if (enemy.isBoss && (combat.bossQueue ?? []).length === 0) {
      special = tells.dueBig(combat, enemy)?.kind as BossBigMove | undefined ?? this.bossPlanSpecial(room, enemy);
    }
    if (special) {
      // The special move replaces every attack of this turn
      combat.bossQueue = [];
      area = true;
    } else if (enemy.isBoss) {
      let queue = combat.bossQueue ?? [];
      turnStart = queue.length === 0;
      if (turnStart) {
        queue = [...livingPlayers.map((p) => p.id)].sort(() => Math.random() - 0.5);
        if (taunter) queue = queue.map(() => taunter.id);
        // Phase 7: the planned target goes first
        const planned = queue.indexOf(targetId);
        if (planned > 0) queue.unshift(...queue.splice(planned, 1));
        if ((enemy.bossPhase ?? 1) >= (enemy.mechanic === 'dragon' ? 3 : 2) && queue.length > 0) {
          const areaAt = queue.length > 1 ? 1 + Math.floor(Math.random() * (queue.length - 1)) : 0;
          queue[areaAt] = BOSS_AREA_TOKEN;
        }
      }
      // Skip players that fell since the queue was built
      while (
        queue.length > 0 &&
        queue[0] !== BOSS_AREA_TOKEN &&
        !livingPlayers.some((p) => p.id === queue[0])
      ) {
        queue.shift();
      }
      const next = queue.shift();
      combat.bossQueue = queue;
      if (next === BOSS_AREA_TOKEN) {
        area = true;
      } else if (next) {
        targetId = taunter ? taunter.id : next;
      }
    }

    const heavyEvery = enemy.heavyEvery ?? HEAVY_EVERY;
    const heavy = !special && ((enemy.attacksMade ?? 0) + 1) % heavyEvery === 0;
    // Phase 6: tier 3+ enemies alternate their two heavy-attack effects
    if (heavy && enemy.specials && enemy.specials.length > 1) {
      const heavyIndex = Math.floor(((enemy.attacksMade ?? 0) + 1) / heavyEvery) - 1;
      enemy.special = enemy.specials[heavyIndex % enemy.specials.length];
    }
    const plan: EnemyAttackPlan = {
      enemyId: enemy.id,
      targetId,
      dodgeReduction: 0,
      heavy,
      area,
      turnStart,
      ...(special ? { special } : {}),
      ...(villager ? { villager } : {}),
    };
    this.pendingEnemyTarget.set(room.code, plan);
    return plan;
  }

  /**
   * Phase 15: an Elfo target sends perfects (0-3) from the triple dodge, everyone else a quality.
   * Only a perfect dodge (3/3 for an Elfo) counts for Duo, Bailarín, Alas de Gárgola and Uriel.
   */
  public markPlayerDodged(
    socketId: string,
    dodge: { quality: 'perfect' | 'medium' | 'bad' } | { perfects: number }
  ): boolean {
    const binding = this.socketToBinding.get(socketId);
    if (!binding) return false;
    const pending = this.pendingEnemyTarget.get(binding.roomCode);
    if (!pending || pending.area || pending.villager || pending.targetId !== binding.playerId || pending.dodgeSent) return false;
    const room = this.rooms.get(binding.roomCode);
    const dodger = room?.players.find((p) => p.id === binding.playerId);
    if (!room || !dodger) return false;
    const isElf = dodger.race === 'Elf';
    let perfect: boolean;
    if ('perfects' in dodge) {
      if (!isElf) return false;
      const made = dodge.perfects;
      if (!Number.isInteger(made) || made < 0 || made > 3) return false;
      // Phase 23: talents can add perfects
      const n = room.combat ? traits.countTripleDodge(this.traitWorld(room), dodger, made) : made;
      pending.dodgeReduction = ELF_DODGE_PCT[n] ?? 0;
      pending.elfPerfects = n;
      perfect = n === 3;
    } else {
      // An Elfo must use the triple dodge
      if (isElf) return false;
      const quality = dodge.quality;
      pending.dodgeReduction =
        quality === 'perfect' ? traits.perfectDodgePct(dodger) : quality === 'medium' ? DODGE_MEDIUM_PCT : 0;
      perfect = quality === 'perfect';
    }
    pending.dodgeSent = true;
    pending.perfectDodge = perfect;
    if (perfect) {
      const combat = room.combat;
      this.addDuo(room, DUO_GAIN_PERFECT_DODGE * traits.duoBarRate(dodger));
      // Phase 9: Bailarín
      if (combat) {
        const gain = traits.onPerfectDodge(this.traitWorld(room), dodger);
        if (gain > 0) this.addDuo(room, gain, false);
      }
      const rounds = combat?.urielRoundsByPlayer?.[binding.playerId] ?? 0;
      if (combat && rounds > 0) {
        combat.perfectDodgesByPlayer = combat.perfectDodgesByPlayer ?? {};
        combat.perfectDodgesByPlayer[binding.playerId] =
          (combat.perfectDodgesByPlayer[binding.playerId] ?? 0) + 1;
      }
    }
    return true;
  }

  public executeEnemyTurn(roomCode: string): CombatStepOutcome | null {
    const room = this.rooms.get(roomCode);
    if (!room || room.phase !== 'combat' || !room.combat) return null;

    const combat = room.combat;
    const activeTurn = combat.turnOrder[combat.turnIndex];
    if (!activeTurn || activeTurn.kind !== 'enemy') return null;

    const enemy = combat.enemies.find((e) => e.id === activeTurn.id && e.hp > 0);
    if (!enemy) {
      this.pendingEnemyTarget.delete(roomCode);
      combat.bossQueue = [];
      return this.nextTurn(room, {
        actorId: activeTurn.id,
        actorName: activeTurn.name,
        actorKind: 'enemy',
        actionType: 'skip',
        summary: `${activeTurn.name} ya no puede actuar.`,
      });
    }

    const livingAtStart = room.players.filter((p) => p.hp > 0);
    if (livingAtStart.length === 0) {
      return { type: 'ended', outcome: this.finishCombat(room, false) };
    }

    const plan = this.planEnemyAttack(room);
    this.pendingEnemyTarget.delete(roomCode);
    if (!plan) return null;

    const endEnemyTurn = (done: DiceRollBreakdown): CombatStepOutcome => {
      if (!enemy.isBoss || (combat.bossQueue ?? []).length === 0) {
        combat.bossQueue = [];
        return this.nextTurn(room, done);
      }
      this.scheduleSave();
      return { type: 'updated', room, roll: done };
    };

    const world = this.traitWorld(room);
    // Burn, poison and lost turns already happened when this turn started (beginTurn)
    if (plan.turnStart) this.healRaphaelCharges(room);
    if (plan.turnStart && enemy.isBoss) this.bossTurnStart(room, enemy);

    const livingPlayers = room.players.filter((p) => p.hp > 0);
    if (livingPlayers.length === 0) {
      return { type: 'ended', outcome: this.finishCombat(room, false) };
    }

    // Phase 13: a telegraphed move happens now
    let tellMult = 1;
    let tellNoMiss = false;
    let tellNote = '';
    const due = combat.mode === 'pve' && plan.turnStart ? tells.dueTell(combat, enemy) : null;
    const endCustom = (custom: DiceRollBreakdown): CombatStepOutcome => {
      custom.plain = [custom.plain ?? custom.summary, ...this.settleCombos(room)].join(' · ');
      this.aimNext(room, enemy);
      combat.lastRoll = custom;
      combat.log = [...combat.log, custom.summary].slice(-20);
      this.afterEnemyDamage(room);
      this.refreshAllAlerts(room);
      if (!room.players.some((p) => p.hp > 0)) {
        return { type: 'ended', outcome: this.finishCombat(room, false) };
      }
      return endEnemyTurn(custom);
    };
    /** The enemy does its move instead of an attack. */
    const act = (headline: string, summary: string, extra: Partial<DiceRollBreakdown> = {}): CombatStepOutcome =>
      endCustom({ actorId: enemy.id, actorName: enemy.name, actorKind: 'enemy', actionType: 'skip', headline, summary, ...extra });
    /** Every living player takes a hit of this size; `after` runs for whoever is still standing. */
    const hitAll = (mult: number, after: (p: PlayerState) => void, who = livingPlayers): { total: number; blocked: number } => {
      const sum = { total: 0, blocked: 0 };
      const notes: string[] = [];
      for (const lp of who) {
        const raw = enemy.dmg * mult * (ENEMY_HIT_MIN + Math.random() * (ENEMY_HIT_MAX - ENEMY_HIT_MIN));
        const hit = this.resolveIncomingDamage(room, lp, raw, 0, enemy);
        sum.blocked += hit.blocked;
        lp.hp = Math.max(0, lp.hp - hit.damage);
        sum.total += hit.damage;
        this.reflectUriel(room, hit.reflected);
        this.onEnemyHitPlayer(room, enemy, lp, hit.damage, notes);
        if (lp.hp > 0) after(lp);
      }
      traits.onKill(world);
      return sum;
    };
    const defends = (p: PlayerState): boolean => combat.defendingIds.includes(p.id);
    // Phase 50: the big move takes the place of the whole turn
    if (plan.special === 'smash' || plan.special === 'doom') {
      tells.finishBig(combat, enemy);
      combat.bossQueue = [];
      const say = (name: string, reached: string, total: number, blocked: number, after: string): CombatStepOutcome => {
        const { icon } = TELL_INFO[plan.special as BossBigMove];
        return act(`¡${name}! ${total} en total`, `${icon} ${enemy.name}: ¡${name}! ${reached} (${total} de daño en total).${after}`, {
          targetName: plan.special === 'smash' ? 'la primera fila' : 'todo el grupo',
          actionType: 'attack',
          hit: true,
          critical: true,
          damageTotal: total,
          big: plan.special as BossBigMove,
          plain: `${blocked > 0 ? `Defender paró ${blocked} de daño · ` : ''}${icon} ¡${name}! ${total} daño.${after}`,
        });
      };
      if (plan.special === 'smash') {
        const front = livingPlayers.filter((p) => rowIn(combat, p) === 'front');
        if (front.length === 0) {
          return act('¡Garrotazo al suelo!', `🏏 ${enemy.name} aplasta la primera fila, pero no hay nadie: todos están Detrás.`, { big: 'smash' });
        }
        const dazed: string[] = [];
        const { total, blocked } = hitAll(
          SMASH_MULT * bossRage(enemy),
          (p) => {
            if (statuses.apply(combat, p.id, { kind: 'stun', turns: 1 })) dazed.push(p.name);
          },
          front
        );
        return say('Garrotazo', 'Aplasta a la primera fila', total, blocked, dazed.length > 0 ? ` 💫 Aturdido: ${dazed.join(', ')}.` : '');
      }
      const sum = { total: 0, blocked: 0 };
      const notes: string[] = [];
      for (const lp of livingPlayers) {
        const cut = rowIn(combat, lp) === 'back' ? DOOM_CUT : 1;
        const hit = this.resolveIncomingDamage(room, lp, lp.maxHp * DOOM_HP_PCT * cut, 0, enemy, { fixed: true, defendMult: DOOM_CUT });
        sum.blocked += hit.blocked;
        sum.total += hit.damage;
        lp.hp = Math.max(0, lp.hp - hit.damage);
        this.reflectUriel(room, hit.reflected);
        this.onEnemyHitPlayer(room, enemy, lp, hit.damage, notes);
      }
      traits.onKill(world);
      return say('Aliento del Fin', 'Arrasa a todo el grupo', sum.total, sum.blocked, '');
    }
    if (enemy.tell?.kind === 'burrow' && !due) {
      return act('¡Bajo tierra!', `🪱 ${enemy.name} se mueve bajo el suelo.`);
    }
    if (due) {
      if (enemy.healRound !== undefined && enemy.healRound <= combat.round) enemy.healRound = combat.round + 1;
      tells.finishTell(combat, enemy);
      if (due.kind === 'horn') {
        this.blowHorn(room, enemy);
      } else if (due.kind === 'howl') {
        plan.heavy = true;
        plan.area = false;
        tellNoMiss = true;
        tellNote = '🐺 Aullido: ';
        if (due.targetId && livingPlayers.some((p) => p.id === due.targetId)) plan.targetId = due.targetId;
      } else if (due.kind === 'aim') {
        const target = livingPlayers.find((p) => p.id === due.targetId);
        if (target && combat.defendingIds.includes(target.id)) {
          return endCustom({
            actorId: enemy.id,
            actorName: enemy.name,
            actorKind: 'enemy',
            targetId: target.id,
            targetName: target.name,
            actionType: 'skip',
            headline: '¡Flecha bloqueada!',
            summary: `🏹 ${enemy.name} dispara a ${target.name}, pero se defiende y para la flecha por completo.`,
          });
        }
        if (target) {
          plan.targetId = target.id;
          plan.area = false;
          tellMult = TELL_AIM_MULT;
          tellNoMiss = true;
          tellNote = '🏹 Flecha certera: ';
        }
      } else if (due.kind === 'steal') {
        if (due.hit) {
          return endCustom({
            actorId: enemy.id,
            actorName: enemy.name,
            actorKind: 'enemy',
            actionType: 'skip',
            headline: '¡Robo frustrado!',
            summary: `👝 ${enemy.name} iba a robar una poción, pero le golpeasteis a tiempo y huye con las manos vacías.`,
          });
        }
        const pots = (p: PlayerState): number => (combat.potionsLeftByPlayer[p.id] ?? 0) + (p.inventory?.potion ?? 0);
        const victim =
          livingPlayers.find((p) => p.id === due.targetId && pots(p) > 0) ?? livingPlayers.find((p) => pots(p) > 0) ?? null;
        if (victim) {
          if ((combat.potionsLeftByPlayer[victim.id] ?? 0) > 0) combat.potionsLeftByPlayer[victim.id] -= 1;
          else if (victim.inventory) victim.inventory = { ...victim.inventory, potion: Math.max(0, (victim.inventory.potion ?? 0) - 1) };
        }
        return endCustom({
          actorId: enemy.id,
          actorName: enemy.name,
          actorKind: 'enemy',
          ...(victim ? { targetId: victim.id, targetName: victim.name } : {}),
          actionType: 'skip',
          headline: victim ? '¡Poción robada!' : '¡Bolsillos vacíos!',
          summary: victim
            ? `👝 ${enemy.name} roba una poción a ${victim.name}. (Golpéalo cuando avise para impedirlo.)`
            : `👝 ${enemy.name} intenta robar una poción, pero nadie tiene ninguna.`,
        });
      } else if (due.kind === 'chant') {
        const goblins = combat.enemies.filter((e) => e.id !== enemy.id && e.hp > 0 && isGoblin(e.name));
        const fury = goblins.length > 0 ? goblins : [enemy];
        for (const g of fury) statuses.apply(combat, g.id, { kind: 'fury', turns: TELL_FURY_TURNS });
        return act('¡Cántico de Furia!', `🔮 ${enemy.name} termina su cántico. 😡 Furia: ${fury.map((g) => g.name).join(', ')}.`);
      } else if (due.kind === 'charge') {
        if (statuses.shieldLeft(enemy.statuses) <= 0) {
          return act('¡Embestida frenada!', `🐗 Sin su Escudo, ${enemy.name} tropieza y pierde el turno.`);
        }
        statuses.remove(combat, enemy.id, 'shield');
        const target = livingPlayers.find((p) => p.id === due.targetId);
        if (target) plan.targetId = target.id;
        plan.area = false;
        tellMult = TELL_CHARGE_MULT;
        tellNoMiss = true;
        tellNote = '🐗 Embestida: ';
      } else if (due.kind === 'web') {
        const caught: string[] = [];
        const { total, blocked } = hitAll(TELL_WEB_MULT, (p) => {
          if (!defends(p) && statuses.apply(combat, p.id, { kind: 'slow', turns: TELL_WEB_SLOW_TURNS })) caught.push(p.name);
        });
        const slow = caught.length > 0 ? ` 🐌 Lento: ${caught.join(', ')}.` : ' Nadie queda atrapado.';
        return act(`¡Telaraña! ${total} en total`, `🕸️ ${enemy.name} lanza su telaraña a todo el grupo (${total} de daño en total).${slow}`, {
          targetName: 'todo el grupo',
          actionType: 'attack',
          hit: true,
          damageTotal: total,
          plain: `${blocked > 0 ? `Defender paró ${blocked} de daño · ` : ''}🕸️ Telaraña: ${total} daño.${slow}`,
        });
      } else if (due.kind === 'lob' && (due.damage ?? 0) >= tells.lobNeed(enemy)) {
        const hurt = combat.enemies.filter((e) => e.hp > 0);
        for (const e of hurt) e.hp = Math.max(0, e.hp - Math.max(1, Math.round(e.maxHp * TELL_LOB_SELF)));
        this.checkBossPhase(combat);
        traits.onKill(world);
        return act('¡Se le cae la bomba!', `💣 A ${enemy.name} se le cae la bomba. ¡BUM! Los enemigos pierden un ${Math.round(TELL_LOB_SELF * 100)}% de su vida.`);
      } else if (due.kind === 'bite') {
        const target = livingPlayers.find((p) => p.id === due.targetId);
        if (target) plan.targetId = target.id;
        plan.area = false;
        tellMult = TELL_BITE_MULT;
        tellNoMiss = true;
        tellNote = '🦇 Mordisco: ';
      } else if (due.kind === 'shadow') {
        const target = livingPlayers.find((p) => p.id === due.targetId);
        if (target) plan.targetId = target.id;
        plan.area = false;
        tellMult = TELL_SHADOW_MULT;
        tellNoMiss = true;
        tellNote = '🌑 Tajo Sombrío: ';
        const weak = livingPlayers.filter((p) => !defends(p) && statuses.apply(combat, p.id, { kind: 'weak', turns: TELL_SHADOW_WEAK_TURNS }));
        if (weak.length > 0) this.pushLog(combat, `💔 Débil: ${weak.map((p) => p.name).join(', ')}.`);
      } else if (due.kind === 'swell') {
        const { total, blocked } = hitAll(TELL_SWELL_MULT, (p) => void statuses.apply(combat, p.id, { kind: 'burn', turns: STATUS_TURNS }));
        return act(`¡Explosión de brasas! ${total} en total`, `🎈 ${enemy.name} explota en una nube de brasas (${total} de daño en total) y deja a todos con Quemadura (${STATUS_TURNS}).`, {
          targetName: 'todo el grupo',
          actionType: 'attack',
          hit: true,
          critical: true,
          damageTotal: total,
          plain: `${blocked > 0 ? `Defender paró ${blocked} de daño · ` : ''}🎈 Explosión: ${total} daño y Quemadura`,
        });
      } else if (due.kind === 'blessing') {
        const ally = combat.enemies.find((e) => e.id === due.targetId && e.hp > 0);
        if (!ally) return act('¡Bendición perdida!', `🕯️ ${enemy.name} reza por un aliado que ya ha caído: no pasa nada.`);
        statuses.apply(combat, ally.id, { kind: 'regen', turns: TELL_BLESSING_REGEN_TURNS });
        return act('¡Bendición de la Llama!', `🕯️ ${enemy.name} da Regeneración (${TELL_BLESSING_REGEN_TURNS}) a ${ally === enemy ? 'sí misma' : ally.name}.`);
      } else if (due.kind === 'venom') {
        if (statuses.shieldLeft(enemy.statuses) <= 0) {
          return act('¡Aguijón frenado!', `🦂 Con la coraza rota, ${enemy.name} no puede levantar el aguijón y pierde el turno.`);
        }
        statuses.remove(combat, enemy.id, 'shield');
        const { total, blocked } = hitAll(TELL_VENOM_MULT, (p) => void statuses.apply(combat, p.id, { kind: 'poison', turns: STATUS_TURNS }));
        return act(`¡Aguijón real! ${total} en total`, `🦂 ${enemy.name} barre a todo el grupo con su aguijón (${total} de daño en total): Veneno (${STATUS_TURNS}) para todos.`, {
          targetName: 'todo el grupo',
          actionType: 'attack',
          hit: true,
          damageTotal: total,
          plain: `${blocked > 0 ? `Defender paró ${blocked} de daño · ` : ''}🦂 Aguijón real: ${total} daño y Veneno`,
        });
      } else if (due.kind === 'gust') {
        // It takes the place of every attack of this turn
        combat.bossQueue = [];
        const caught: string[] = [];
        const { total, blocked } = hitAll(TELL_GUST_MULT, (p) => {
          if (!defends(p) && statuses.apply(combat, p.id, { kind: 'slow', turns: TELL_GUST_SLOW_TURNS })) caught.push(p.name);
        });
        const slow = caught.length > 0 ? ` 🐌 Lento: ${caught.join(', ')}.` : ' Nadie pierde el equilibrio.';
        return act(`¡Ráfaga de alas! ${total} en total`, `🌬️ ${enemy.name} bate las alas contra todo el grupo (${total} de daño en total).${slow}`, {
          targetName: 'todo el grupo',
          actionType: 'attack',
          hit: true,
          damageTotal: total,
          plain: `${blocked > 0 ? `Defender paró ${blocked} de daño · ` : ''}🌬️ Ráfaga: ${total} daño.${slow}`,
        });
      } else if (due.kind === 'kindle') {
        // The ground burns, then she attacks as always
        const target = livingPlayers.find((p) => p.id === due.targetId);
        if (target) {
          const safe = traits.groundProof(target) ? 'su Amuleto de Obsidiana lo protege' : defends(target) ? 'se cubre a tiempo' : null;
          if (!safe) statuses.apply(combat, target.id, { kind: 'burn', turns: STATUS_TURNS });
          this.pushLog(combat, `☄️ El suelo arde bajo ${target.name}${safe ? `, pero ${safe}` : `: Quemadura (${STATUS_TURNS})`}.`);
        }
        this.pushLog(combat, tells.markNextFire(combat, enemy, guide.pickIntentTarget(room.players, combat, enemy), room.players));
      } else if (due.kind === 'burrow' || due.kind === 'smoke' || due.kind === 'strike' || due.kind === 'oath') {
        const target = livingPlayers.find((p) => p.id === due.targetId);
        if (target) plan.targetId = target.id;
        plan.area = false;
        tellNoMiss = true;
        tellNote = { burrow: '🪱 Sale de la tierra: ', smoke: '💨 Humo espeso: ', strike: '⚔️ Carga calcinada: ', oath: '🔥 Tajo Calcinado: ' }[due.kind];
        const guarded = Boolean(target && defends(target));
        tellMult = { burrow: guarded ? TELL_BURROW_DEFENDED_MULT : TELL_BURROW_MULT, smoke: TELL_SMOKE_MULT, strike: TELL_STRIKE_MULT, oath: TELL_OATH_MULT }[due.kind];
      } else if (due.kind === 'bomb' || due.kind === 'lob') {
        const stunned: string[] = [];
        const { total, blocked } = hitAll(due.kind === 'bomb' ? TELL_BOMB_MULT : TELL_LOB_MULT, (p) => {
          if (statuses.apply(combat, p.id, { kind: 'stun', turns: STATUS_TUNING.bombStunTurns })) stunned.push(p.name);
        });
        return endCustom({
          actorId: enemy.id,
          actorName: enemy.name,
          actorKind: 'enemy',
          targetName: 'todo el grupo',
          actionType: 'attack',
          headline: `¡Explosivo! ${total} en total`,
          hit: true,
          critical: true,
          damageTotal: total,
          summary: `🧨 ¡BUM! El explosivo de ${enemy.name} alcanza a todo el grupo (${total} de daño en total).${stunned.length > 0 ? ` 💫 Aturdidos: ${stunned.join(', ')}.` : ''}`,
          plain: `${blocked > 0 ? `Defender paró ${blocked} de daño · ` : ''}🧨 ${enemy.name} explota contra todos: ${total} daño${stunned.length > 0 ? ' y Aturdido' : ''}`,
        });
      }
      this.refreshAllAlerts(room);
    }

    // Phase 48: a Sanador heals instead of attacking (after a move of its own, it waits one more round)
    const heal = plan.turnStart && !due ? roles.takeHeal(combat, enemy) : null;
    if (heal) {
      return act(`¡Cura ${heal.amount} a ${heal.target.name}!`, `✚ ${enemy.name} cura ${heal.amount} de vida a ${heal.target.name}.`);
    }

    // Phase 33: the villager takes the hit
    const villager = plan.villager ? this.goalVillager(combat) : null;
    if (villager) {
      enemy.attacksMade = (enemy.attacksMade ?? 0) + 1;
      const guarded = livingPlayers.some(defends);
      const spread = ENEMY_HIT_MIN + Math.random() * (ENEMY_HIT_MAX - ENEMY_HIT_MIN);
      const dmg = Math.max(1, Math.round(enemy.dmg * spread * statuses.dealtMult(enemy.statuses) * (plan.heavy ? HEAVY_MULT : 1) * (guarded ? 1 - GOAL_VILLAGER_GUARD : 1)));
      villager.hp = Math.max(0, villager.hp - dmg);
      const fell = villager.hp <= 0 ? ` ${villager.name} sale huyendo: ya no hay EXP extra.` : '';
      return act(`${villager.name}: -${dmg}`, `${enemy.name} ataca a ${villager.name}: ${dmg} de daño${guarded ? ' (la defensa del grupo paró la mitad)' : ''}.${fell}`, {
        targetId: GOAL_VILLAGER_ID,
        targetName: villager.name,
        actionType: 'attack',
        hit: true,
        damageTotal: dmg,
      });
    }

    if (plan.special === 'charging') {
      const need = Math.ceil(enemy.maxHp * BOSS_CHARGE_CANCEL_PCT);
      const chargeRoll: DiceRollBreakdown = {
        actorId: enemy.id,
        actorName: enemy.name,
        actorKind: 'enemy',
        targetName: 'todo el grupo',
        actionType: 'skip',
        headline: '¡Carga su aliento!',
        summary: `${enemy.name} carga su aliento de ceniza. ¡Hacedle ${need} de daño (12% de su vida) antes de su próximo turno para cancelarlo!`,
      };
      this.refreshBossAlert(combat, enemy, room);
      combat.lastRoll = chargeRoll;
      combat.log = [...combat.log, chargeRoll.summary].slice(-20);
      combat.bossQueue = [];
      return this.nextTurn(room, chargeRoll);
    }

    enemy.attacksMade = (enemy.attacksMade ?? 0) + 1;
    const phaseMult = bossRage(enemy);
    // Shield types do not hit harder: they shield themselves instead
    const shieldMove = plan.heavy && enemy.special === 'shield';
    const heavyMult = plan.heavy && !shieldMove ? HEAVY_MULT : 1;
    const heavyNote = plan.heavy && !shieldMove ? ' ¡Golpe pesado!' : '';
    const diceTotal = rollDie(6) + rollDie(6);
    // Breath and wave are signature moves: they never miss
    const miss = !plan.special && !tellNoMiss && diceTotal <= ATTACK_MISS_MAX;
    const spread = (): number => ENEMY_HIT_MIN + Math.random() * (ENEMY_HIT_MAX - ENEMY_HIT_MIN);
    const hitNotes: string[] = [];
    let blockedByDefend = 0;

    if (shieldMove) {
      const guard = statuses.shieldStatus(enemy.maxHp, STATUS_TUNING.enemyShieldHp, STATUS_TUNING.enemyShieldTurns);
      statuses.apply(combat, enemy.id, guard);
      hitNotes.push(`${enemy.name} gana Escudo (${guard.amount})`);
    }

    let roll: DiceRollBreakdown;

    if (plan.area) {
      let totalDealt = 0;
      const areaMult =
        plan.special === 'breath' ? BOSS_CHARGE_MULT : plan.special === 'wave' ? BOSS_WAVE_MULT : BOSS_AREA_MULT;
      const areaOpts = plan.special === 'wave' ? { ignoreDef: true, defendMult: BOSS_WAVE_DEFEND_MULT } : {};
      if (!miss) {
        for (const lp of livingPlayers) {
          const raw = enemy.dmg * areaMult * spread() * heavyMult * phaseMult;
          const hit = this.resolveIncomingDamage(room, lp, raw, 0, enemy, areaOpts);
          blockedByDefend += hit.blocked;
          lp.hp = Math.max(0, lp.hp - hit.damage);
          totalDealt += hit.damage;
          this.reflectUriel(room, hit.reflected);
          this.onEnemyHitPlayer(room, enemy, lp, hit.damage, hitNotes);
          if (plan.special !== 'wave') {
            statuses.apply(combat, lp.id, { kind: 'burn', turns: STATUS_TURNS });
          }
        }
      }
      const moveName =
        plan.special === 'breath' ? '¡Aliento de Ceniza!' : plan.special === 'wave' ? '¡Ola del Leviatán!' : '¡Furia del Jefe!';
      const extraNote = hitNotes.length > 0 ? ` (${hitNotes.join(', ')})` : '';
      const headline = miss
        ? '¡Furia del Jefe fallida!'
        : plan.special === 'wave'
          ? `${moveName} ${totalDealt} en total`
          : `${moveName}${heavyNote} ${totalDealt} en total + Quemadura`;
      roll = {
        actorId: enemy.id,
        actorName: enemy.name,
        actorKind: 'enemy',
        targetName: 'todo el grupo',
        actionType: 'attack',
        headline,
        hit: !miss,
        critical: plan.heavy,
        fumble: miss,
        damageTotal: totalDealt,
        summary: miss
          ? `${enemy.name} desata su furia contra todo el grupo, pero falla.`
          : `${moveName} ${enemy.name} golpea a todo el grupo (${totalDealt} de daño en total${plan.special === 'wave' ? '' : ' y Quemadura'}).${extraNote}`,
      };
    } else {
      const target =
        livingPlayers.find((p) => p.id === plan.targetId) ??
        livingPlayers[Math.floor(Math.random() * livingPlayers.length)];
      const ownDodge = plan.targetId === target.id;
      const dodge = {
        pct: ownDodge ? plan.dodgeReduction : 0,
        perfect: ownDodge && Boolean(plan.perfectDodge),
        ...(ownDodge && plan.elfPerfects !== undefined ? { elfPerfects: plan.elfPerfects } : {}),
      };
      const targetDef = this.playerDef(room, target);

      if (!miss) {
        const raw = enemy.dmg * spread() * heavyMult * phaseMult * tellMult;
        const resolved = this.resolveIncomingDamage(room, target, raw, dodge, enemy);
        blockedByDefend = resolved.blocked;
        const finalDmg = resolved.damage;
        target.hp = Math.max(0, target.hp - finalDmg);
        this.reflectUriel(room, resolved.reflected);
        if (plan.heavy && target.hp > 0) {
          if (enemy.special === 'poison' || enemy.special === 'burn') {
            statuses.apply(combat, target.id, { kind: enemy.special, turns: STATUS_TURNS });
            hitNotes.push(enemy.special === 'poison' ? 'Veneno' : 'Quemadura');
          } else if (enemy.special === 'weaken') {
            statuses.apply(combat, target.id, { kind: 'weak', turns: STATUS_TUNING.weakTurns });
            hitNotes.push('Débil');
          } else if (enemy.special === 'slow') {
            statuses.apply(combat, target.id, { kind: 'slow', turns: STATUS_TUNING.slowTurns });
            hitNotes.push('Lento');
          }
        }
        this.onEnemyHitPlayer(room, enemy, target, finalDmg, hitNotes);
        if (due?.kind === 'bite' && enemy.hp > 0) {
          if (dodge.perfect) hitNotes.push('Esquivado: no se cura');
          else {
            statuses.apply(combat, enemy.id, { kind: 'regen', turns: TELL_BITE_REGEN_TURNS });
            hitNotes.push(`${enemy.name} gana Regeneración`);
          }
        }
        if (target.hp > 0 && !combat.defendingIds.includes(target.id)) {
          if (due?.kind === 'smoke') {
            statuses.apply(combat, target.id, { kind: 'weak', turns: TELL_SMOKE_WEAK_TURNS, smoke: true });
            hitNotes.push('Débil: Defender lo quita');
          } else if (due?.kind === 'strike' && statuses.apply(combat, target.id, { kind: 'stun', turns: 1 })) {
            hitNotes.push('¡Aturdido!');
          } else if (due?.kind === 'oath') {
            statuses.apply(combat, target.id, { kind: 'burn', turns: STATUS_TURNS });
            hitNotes.push('Quemadura');
          }
        } else if (target.hp > 0 && enemy.hp > 0 && due?.kind === 'oath' && statuses.apply(combat, enemy.id, { kind: 'stun', turns: 1 })) {
          // Blocking the big swing is worth the turn it costs
          hitNotes.push(`¡${enemy.name} pierde el equilibrio! Aturdido`);
        }
        if (dodge.perfect && target.hp > 0 && enemy.hp > 0) this.riposte(room, target, enemy, hitNotes);
        let statusNote = '';
        if (Math.random() < 0.25) {
          const applied = Math.random() < 0.5 ? ('poison' as const) : ('burn' as const);
          statuses.apply(combat, target.id, { kind: applied, turns: STATUS_TURNS });
          statusNote = applied === 'poison' ? ' (+Veneno)' : ' (+Quemadura)';
        }
        if (hitNotes.length > 0) statusNote += ` (${hitNotes.join(', ')})`;
        const dodgeNote = resolved.notes ? ` (${resolved.notes})` : '';
        const headline = `${tellNote}${plan.heavy && !shieldMove
          ? `¡Golpe pesado! ${finalDmg} de daño${dodgeNote}${statusNote}`
          : `¡Impacto enemigo! ${finalDmg} de daño${dodgeNote}${statusNote}`}`;
        roll = {
          actorId: enemy.id,
          actorName: enemy.name,
          actorKind: 'enemy',
          targetId: target.id,
          targetName: target.name,
          actionType: 'attack',
          headline,
          targetAc: targetDef,
          hit: true,
          critical: plan.heavy,
          fumble: false,
          damageTotal: finalDmg,
          summary: `${headline} — ${enemy.name} hiere a ${target.name}.`,
        };
      } else {
        const enemyMisses = [
          {
            headline: '¡Esquivado con estilo!',
            summary: `¡Esquivado! ${target.name} bostezó, dio un pasito al lado y ${enemy.name} golpeó la nada.`,
          },
          {
            headline: '¡Aire fresco!',
            summary: `¡Jajaja! ${enemy.name} se mareó dando vueltas y le pegó al viento.`,
          },
          {
            headline: '¡Ni lo tocó!',
            summary: `¡Fallo cómico! ${enemy.name} apuntó tan mal que asustó a una ardilla.`,
          },
        ];
        const chosen = enemyMisses[Math.floor(Math.random() * enemyMisses.length)];
        roll = {
          actorId: enemy.id,
          actorName: enemy.name,
          actorKind: 'enemy',
          targetId: target.id,
          targetName: target.name,
          actionType: 'attack',
          headline: chosen.headline,
          targetAc: targetDef,
          hit: false,
          critical: false,
          fumble: true,
          summary: `${chosen.summary}${hitNotes.length > 0 ? ` (${hitNotes.join(', ')})` : ''}`,
        };
      }
    }

    for (const line of this.settleCombos(room)) traits.feed(world, line);
    traits.onKill(world);
    this.checkBossPhase(combat);
    roll.plain = (shieldMove ? `${enemy.name} gana Escudo (${statuses.shieldLeft(enemy.statuses)}) · ` : '') + (plan.area && roll.hit
        ? `${blockedByDefend > 0 ? `Defender paró ${blockedByDefend} de daño · ` : ''}${enemy.name} golpea a todos: ${roll.damageTotal ?? 0} daño`
        : guide.plainLine(roll, blockedByDefend));
    // Phase 9: Muralla / Provocar / Bailarín lines
    const raceLinesE = traits.takeFeed(combat);
    if (raceLinesE.length > 0) roll.plain = `${roll.plain} · ${raceLinesE.join(' · ')}`;
    // Phase 7: plan this enemy's next target now, so it shows on its card
    if (!enemy.isBoss || (combat.bossQueue ?? []).length === 0) this.aimNext(room, enemy);
    combat.lastRoll = roll;
    combat.log = [...combat.log, roll.summary].slice(-20);
    this.afterEnemyDamage(room);

    const anyPlayerAlive = room.players.some((p) => p.hp > 0);
    if (!anyPlayerAlive) {
      return { type: 'ended', outcome: this.finishCombat(room, false) };
    }

    const turnOver = !enemy.isBoss || (combat.bossQueue ?? []).length === 0;
    if (turnOver && this.tickRaphaelCharges(room)) {
      const finalRoll = combat.lastRoll;
      const outcome = this.finishCombat(room, true);
      outcome.lastRoll = finalRoll;
      return { type: 'ended', outcome };
    }
    if (!combat.enemies.some((e) => e.hp > 0)) {
      const finalRoll = combat.lastRoll;
      const outcome = this.finishCombat(room, true);
      outcome.lastRoll = finalRoll;
      return { type: 'ended', outcome };
    }

    return endEnemyTurn(roll);
  }

  // ---------------------------------------------------------------------------
  // Phase 4: enemies and bosses
  // ---------------------------------------------------------------------------

  private pushLog(combat: CombatState, msg: string): void {
    combat.log = [...combat.log, msg].slice(-20);
  }

  /** Non-lethal damage to a player (reflections, explosions). */
  private hurtPlayerSoft(player: PlayerState, amount: number): number {
    const before = player.hp;
    player.hp = Math.max(Math.min(1, player.hp), player.hp - Math.max(0, Math.round(amount)));
    return before - player.hp;
  }

  /** The boss mechanic in use (the Emperador switches). */
  private activeMechanic(enemy: CombatEnemy): Exclude<BossMechanic, 'shifting'> | null {
    if (!enemy.mechanic) return null;
    if (enemy.mechanic !== 'shifting') return enemy.mechanic;
    return enemy.mech?.active ?? null;
  }

  private mirrorActive(combat: CombatState): boolean {
    return combat.round % 2 === 0;
  }

  /** Refreshes the warning line on a boss card. */
  private refreshBossAlert(combat: CombatState, enemy: CombatEnemy, room: InternalRoom): void {
    const mech = this.activeMechanic(enemy);
    const st = enemy.mech;
    if (!mech || !st) {
      enemy.alert = null;
      return;
    }
    const prefix = enemy.mechanic === 'shifting' ? `${BOSS_MECHANICS[mech].name}: ` : '';
    let alert: string | null = null;
    if (mech === 'charge') {
      if (st.charging) {
        const need = Math.ceil(enemy.maxHp * BOSS_CHARGE_CANCEL_PCT);
        alert = `¡Cargando aliento! ${st.chargeDamage ?? 0}/${need} para cancelarlo`;
      } else {
        const next = (BOSS_CHARGE_EVERY - (combat.round % BOSS_CHARGE_EVERY)) % BOSS_CHARGE_EVERY;
        alert = next === 0 ? 'Carga el aliento esta ronda' : `Carga el aliento en ${next} ronda(s)`;
      }
    } else if (mech === 'freeze') {
      const target = room.players.find((p) => p.id === st.freezeTargetId);
      if (target) alert = st.freezeCancelled ? `Congelación de ${target.name} cancelada` : `Va a congelar a ${target.name}`;
    } else if (mech === 'swap') {
      if (st.swap === 'pending') alert = 'Prepara el Vacío para su próximo turno';
    } else if (mech === 'regrow') {
      const stopped = (enemy.statuses ?? []).some((s) => s.kind === 'burn' || s.kind === 'poison');
      alert = stopped ? 'Regeneración detenida (quemado/envenenado)' : 'Regenera 5% por ronda';
    } else if (mech === 'armor') {
      alert = st.brokenRound === combat.round ? 'Coraza rota esta ronda' : 'Coraza: -50% de daño';
    } else if (mech === 'wave') {
      const next = combat.round % BOSS_WAVE_EVERY === 0 ? 0 : BOSS_WAVE_EVERY - (combat.round % BOSS_WAVE_EVERY);
      alert = next === 0 ? '¡Ola esta ronda! Defended' : `Ola en ${next} ronda(s)`;
    } else if (mech === 'mirror') {
      alert = this.mirrorActive(combat) ? 'Espejo activo: refleja Suerte y habilidades' : 'Espejo inactivo esta ronda';
    } else if (mech === 'dragon') {
      const phase = enemy.bossPhase ?? 1;
      alert = phase === 1 ? 'Ráfagas de alas' : phase === 2 ? 'En el aire: arden 2 de los 3 sitios' : `Calor cada ronda: Delante +${DRAGON_HEAT}, Detrás −${DRAGON_SPRING_COOL}`;
    } else if (mech === 'gold_thief') {
      alert = 'Roba oro con cada golpe';
    }
    enemy.alert = alert ? `${prefix}${alert}` : null;
  }

  /** Phase 13: telegraphs announced at the start of a round (one round before they happen). */
  private announceTells(room: InternalRoom): void {
    const combat = room.combat;
    if (!combat) return;
    const lines = tells.onRoundStart(combat, room.players, (e) => guide.pickIntentTarget(room.players, combat, e));
    lines.push(...roles.announceHeals(combat));
    for (const line of lines) this.pushLog(combat, line);
  }

  /** Phase 13: Gruk's horn calls a Trasgo Saqueador (40% HP, no drops) while there is room for one. */
  private blowHorn(room: InternalRoom, enemy: CombatEnemy): void {
    const combat = room.combat as CombatState;
    if (tells.addsAlive(combat) >= grukAddCap(room.players.length)) {
      this.pushLog(combat, `📯 ${enemy.name} toca el cuerno, pero no acude nadie más.`);
      this.hornFury(combat, enemy);
      return;
    }
    const index = combat.enemies.filter((e) => e.summoned).length;
    const add = spawnGoblinAdd(room.players.length, this.worldSpawn(room, room.regionId), index);
    add.weakness = guide.rollWeakness(room.players);
    add.intentTargetId = guide.pickIntentTarget(room.players, combat, add);
    add.nextTellRound = combat.round + 1;
    combat.enemies.push(add);
    this.discover(room, [enemyDiscoverId(add.name)]);
    // Acts at the end of the round
    combat.turnOrder.push({ id: add.id, kind: 'enemy', name: add.name, initiative: 0, initiativeRoll: 0 });
    this.pushLog(combat, `📯 ¡${enemy.name} toca el cuerno! Llega ${add.name} (${add.hp} PV).`);
    this.hornFury(combat, enemy);
  }

  /** Phase 21: the horn puts Gruk's goblins (not Gruk) in Furia. */
  private hornFury(combat: CombatState, blower: CombatEnemy): void {
    const goblins = combat.enemies.filter((e) => e.id !== blower.id && e.hp > 0 && isGoblin(e.name));
    for (const g of goblins) statuses.apply(combat, g.id, { kind: 'fury', turns: STATUS_TUNING.hornFuryTurns });
    if (goblins.length > 0) this.pushLog(combat, `😡 Furia: ${goblins.map((g) => g.name).join(', ')}.`);
  }

  private refreshAllAlerts(room: InternalRoom): void {
    const combat = room.combat;
    if (!combat || combat.mode !== 'pve') return;
    for (const e of combat.enemies) if (e.mechanic) this.refreshBossAlert(combat, e, room);
  }

  /**
   * A player hit lands on an enemy: applies statuses, Protector, Coloso armor,
   * the crystal mirror and Espinoso. Returns the damage really dealt.
   */
  private damageEnemy(
    room: InternalRoom,
    player: PlayerState,
    enemy: CombatEnemy,
    dmg: number,
    actionType: string,
    ctx: { weakBonus?: number; forceWeak?: boolean; notes: string[]; regionMult: number; regionNoted: boolean; regionNotes: string[]; touched?: Set<string> }
  ): number {
    const combat = room.combat as CombatState;
    ctx.touched?.add(enemy.id);
    let d = dmg * this.regionHitMult(ctx);
    // Phase 8: Aprendiz damage, Animar, Guardián
    const p8 = party.outgoingMult(combat, room.players, player, enemy);
    if (p8.mult !== 1) {
      d *= p8.mult;
      for (const n of p8.notes) if (!ctx.notes.includes(n)) ctx.notes.push(n);
    }
    // Phase 48: Delante and Detrás
    const row = roles.outgoing(combat, player, enemy, actionType);
    d *= row.mult;
    for (const n of row.notes) if (!ctx.notes.includes(n)) ctx.notes.push(n);
    // Phase 7: hitting the weakness = +25%, then the weakness changes (never the same twice)
    // Phase 9: Ojo Certero (+35%), Disparo Certero always counts as the weakness
    if (combat.mode === 'pve' && (ctx.forceWeak || guide.hitsWeakness(enemy, actionType))) {
      const before = d;
      d *= 1 + traits.weaknessBonus(player);
      ctx.weakBonus = (ctx.weakBonus ?? 0) + Math.max(1, Math.round(d - before));
      enemy.weakness = guide.rollWeakness(room.players, enemy.weakness);
    }
    // Phase 21: Furia, Débil, Congelado
    const mine = combat.playerStatuses?.[player.id];
    for (const n of statuses.hitNotes(mine, enemy.statuses)) if (!ctx.notes.includes(n)) ctx.notes.push(n);
    d *= statuses.dealtMult(mine) * statuses.takenMult(enemy.statuses);
    statuses.crackIce(combat, enemy.id);
    // Phase 13: a covered Bandido takes -50%; a Saqueador that is hit drops its theft
    const cover = tells.damageTakenMult(combat, enemy);
    if (cover !== 1) {
      d *= cover;
      ctx.notes.push(`${enemy.name} se cubre, -${Math.round((1 - cover) * 100)}%`);
    }
    tells.onEnemyHit(enemy);
    const protector = combat.enemies.some((e) => e.id !== enemy.id && e.hp > 0 && hasElite(e, 'protector'));
    if (protector) {
      d *= 1 - ELITE_PROTECT_PCT;
      ctx.notes.push('Protector -20%');
    }
    const mech = this.activeMechanic(enemy);
    const st = enemy.mech;
    if (mech === 'armor' && st) {
      const solo = room.players.filter((p) => p.hp > 0).length <= 1;
      if (st.brokenRound !== combat.round) {
        if (st.lastHitType && st.lastHitType !== actionType && (st.lastHitRound === combat.round || solo)) {
          st.brokenRound = combat.round;
          this.pushLog(combat, `¡La coraza de ${enemy.name} se rompe esta ronda!`);
        } else {
          d *= 1 - BOSS_ARMOR_CUT;
          ctx.notes.push('Coraza -50%');
        }
      }
      st.lastHitType = actionType;
      st.lastHitRound = combat.round;
    }
    const strong = actionType === 'luck' || actionType === 'special' || actionType === 'skill_safe' || actionType === 'skill_pierce' || isTreeAction(actionType);
    // Phase 33: strong actions break the Escudo of some moves twice as fast
    const bite = strong && tells.weakShield(enemy) ? TELL_CHARGE_BREAK : 1;
    // Phase 36: magma heats whoever hits it (a counter or a spirit does not get close)
    if (enemy.tell?.kind === 'magma' && ctx.touched && statuses.shieldLeft(enemy.statuses) > 0) {
      const heat = this.heatUp(room, player, TELL_MAGMA_HEAT);
      if (heat > 0) ctx.notes.push(`🌋 Calor +${heat}`);
    }
    // Phase 48: a Guardia takes half of it
    if (row.guard) {
      const share = d * roles.GUARD_SHARE;
      d -= share;
      this.hitGuard(room, row.guard, enemy, share, actionType, ctx.notes);
    }
    const guarded = statuses.absorb(combat, enemy.id, Math.max(1, Math.round(d * bite)));
    if (guarded.absorbed > 0) ctx.notes.push(`Escudo de ${enemy.name} absorbe ${guarded.absorbed}`);
    const dealt = Math.round(guarded.damage / bite);
    const before = enemy.hp;
    enemy.hp = Math.max(0, enemy.hp - dealt);
    const real = before - enemy.hp;
    regionTraits.storeDamage(combat, real);
    tells.onEnemyHurt(enemy, real);
    if (enemy.hp <= 0) regionTraits.tryRevive(this.traitWorld(room), enemy, actionType);

    if (mech === 'mirror' && strong && this.mirrorActive(combat) && real > 0) {
      const back = this.hurtPlayerSoft(player, real * BOSS_MIRROR_PCT);
      if (back > 0) ctx.notes.push(`Espejo: te devuelve ${back}`);
    }
    if (hasElite(enemy, 'espinoso') && real > 0) {
      const back = this.hurtPlayerSoft(player, real * ELITE_THORNS_PCT);
      if (back > 0) ctx.notes.push(`Espinoso: te devuelve ${back}`);
    }
    if (mech === 'charge' && st?.charging) {
      st.chargeDamage = (st.chargeDamage ?? 0) + real;
    }
    if (mech === 'freeze' && st?.freezeTargetId && !st.freezeCancelled && st.freezeTargetId !== player.id && real > 0) {
      st.freezeCancelled = true;
      this.pushLog(combat, `${player.name} golpea a ${enemy.name} a tiempo: ¡la congelación se cancela!`);
    }
    return real;
  }

  /** Phase 48: the part of a hit that a Guardia takes for an ally. */
  private hitGuard(room: InternalRoom, guard: CombatEnemy, ally: CombatEnemy, share: number, actionType: string, notes: string[]): void {
    const combat = room.combat as CombatState;
    const before = guard.hp;
    guard.hp = Math.max(0, guard.hp - statuses.absorb(combat, guard.id, Math.max(1, Math.round(share))).damage);
    const real = before - guard.hp;
    regionTraits.storeDamage(combat, real);
    tells.onEnemyHurt(guard, real);
    notes.push(`🛡️ ${guard.name} recibe ${real} por ${ally.name}`);
    if (guard.hp <= 0) regionTraits.tryRevive(this.traitWorld(room), guard, actionType);
  }

  /** Phase 5: map damage multiplier of one player action; notes it once. */
  private regionHitMult(ctx: { regionMult: number; regionNoted: boolean; regionNotes: string[]; notes: string[] }): number {
    if (!ctx.regionNoted && ctx.regionNotes.length > 0) ctx.notes.push(...ctx.regionNotes);
    ctx.regionNoted = true;
    return ctx.regionMult;
  }

  /** Phase 23: Contragolpe and Danza Perfecta, a perfect dodge hits the attacker back. */
  private riposte(room: InternalRoom, player: PlayerState, enemy: CombatEnemy, notes: string[]): void {
    const combat = room.combat as CombatState;
    const world = this.traitWorld(room);
    const mult = traits.takeRiposte(world, player);
    if (mult <= 0) return;
    const raw = this.rollPlayerDamage(player, 0).raw * mult * (1 - damageReduction(enemy.ac));
    const regionNote = regionTraits.globalDamageNote(combat);
    const dealt = this.damageEnemy(room, player, enemy, Math.max(1, Math.round(raw)), 'riposte', {
      notes,
      regionMult: regionTraits.globalDamageMult(combat),
      regionNoted: false,
      regionNotes: regionNote ? [regionNote] : [],
    });
    notes.push(`Contragolpe ${dealt}`);
    traits.feed(world, `Contragolpe: ${player.name} devuelve ${dealt}`);
  }

  /** An enemy hit a player: Vampírico, Maldito and the Rey Trasgo's gold theft. */
  private onEnemyHitPlayer(
    room: InternalRoom,
    enemy: CombatEnemy,
    target: PlayerState,
    dealt: number,
    notes: string[]
  ): void {
    const combat = room.combat as CombatState;
    if (dealt <= 0) return;
    if (enemy.hitWeak && target.hp > 0 && !combat.defendingIds.includes(target.id) && !statuses.has(statuses.listOf(combat, target.id), 'weak')) {
      statuses.apply(combat, target.id, { kind: 'weak', turns: STATUS_TUNING.weakTurns });
      notes.push('Débil');
    }
    if (hasElite(enemy, 'vampirico') && enemy.hp > 0) {
      const heal = Math.min(enemy.maxHp - enemy.hp, Math.max(1, Math.round(dealt * ELITE_VAMP_PCT)));
      if (heal > 0) {
        enemy.hp += heal;
        notes.push(`${enemy.name} se cura ${heal}`);
      }
    }
    if (hasElite(enemy, 'maldito') && target.hp > 0) {
      statuses.apply(combat, target.id, { kind: 'cursed', turns: ELITE_CURSE_TURNS });
      if (!notes.includes('Maldición: curación a la mitad')) notes.push('Maldición: curación a la mitad');
    }
    if (this.activeMechanic(enemy) === 'gold_thief') {
      const stolen = Math.floor((target.gold ?? 0) * BOSS_GOLD_STEAL_PCT);
      if (stolen > 0) {
        target.gold = (target.gold ?? 0) - stolen;
        combat.stolenGold = combat.stolenGold ?? {};
        combat.stolenGold[target.id] = (combat.stolenGold[target.id] ?? 0) + stolen;
        notes.push(`roba ${stolen} de oro a ${target.name}`);
      }
    }
  }

  /** After any damage: Explosivo elites blow up, the Emperador shifts mechanic. */
  private afterEnemyDamage(room: InternalRoom): void {
    const combat = room.combat;
    if (!combat || combat.mode !== 'pve') return;
    for (const e of combat.enemies) {
      if (e.hp <= 0 && hasElite(e, 'explosivo') && !e.exploded) {
        e.exploded = true;
        let total = 0;
        for (const p of room.players.filter((pl) => pl.hp > 0)) {
          const raw = e.dmg * ELITE_EXPLODE_MULT * (ENEMY_HIT_MIN + Math.random() * (ENEMY_HIT_MAX - ENEMY_HIT_MIN));
          const hit = this.resolveIncomingDamage(room, p, raw, 0, e);
          total += this.hurtPlayerSoft(p, hit.damage);
        }
        this.pushLog(combat, `¡${e.name} explota al morir! ${total} de daño en total al grupo.`);
      }
      if (e.mechanic === 'shifting' && e.hp > 0 && e.mech) {
        const lostSteps = Math.min(3, Math.floor((1 - e.hp / e.maxHp) / 0.25));
        if (lostSteps > (e.mech.shiftSteps ?? 0)) {
          e.mech.shiftSteps = lostSteps;
          this.switchEmperor(combat, e);
        }
      }
    }
    this.refreshAllAlerts(room);
  }

  private switchEmperor(combat: CombatState, e: CombatEnemy): void {
    const options = (Object.keys(BOSS_MECHANICS) as BossMechanic[]).filter(
      (m): m is Exclude<BossMechanic, 'shifting'> => m !== 'shifting' && m !== 'dragon' && m !== e.mech?.active
    );
    const next = options[Math.floor(Math.random() * options.length)];
    e.mech = { active: next, shiftSteps: e.mech?.shiftSteps ?? 0 };
    this.pushLog(combat, `¡${e.name} cambia de poder! Ahora usa ${BOSS_MECHANICS[next].name}: ${BOSS_MECHANICS[next].desc}`);
  }

  /**
   * Boss turn start, before its attacks are planned: decides charge/breath/wave turns.
   * Returns a special move that replaces this turn's attacks, or null.
   */
  private bossPlanSpecial(room: InternalRoom, enemy: CombatEnemy): EnemyAttackPlan['special'] | null {
    const combat = room.combat as CombatState;
    const mech = this.activeMechanic(enemy);
    const st = enemy.mech;
    if (!st) return null;
    if (mech === 'charge') {
      if (st.charging) {
        st.charging = false;
        const need = Math.ceil(enemy.maxHp * BOSS_CHARGE_CANCEL_PCT);
        if ((st.chargeDamage ?? 0) >= need) {
          this.pushLog(combat, `¡Aliento cancelado! El grupo hizo ${st.chargeDamage} de daño a ${enemy.name}.`);
          return null;
        }
        return 'breath';
      }
      if (combat.round % BOSS_CHARGE_EVERY === 0) {
        st.charging = true;
        st.chargeDamage = 0;
        return 'charging';
      }
    }
    if (mech === 'wave' && combat.round % BOSS_WAVE_EVERY === 0) return 'wave';
    return null;
  }

  /** Boss turn start: warnings one turn before, Hidra regrowth, freeze, Vacío. */
  private bossTurnStart(room: InternalRoom, enemy: CombatEnemy): void {
    const combat = room.combat as CombatState;
    const mech = this.activeMechanic(enemy);
    const st = enemy.mech;
    if (!mech || !st) return;
    const living = room.players.filter((p) => p.hp > 0);
    const nextRound = combat.round + 1;

    if (mech === 'charge' && !st.charging && nextRound % BOSS_CHARGE_EVERY === 0) {
      this.pushLog(combat, `Aviso: ${enemy.name} cargará su aliento la próxima ronda. Hacedle un 12% de su vida para cancelarlo.`);
    }
    if (mech === 'wave' && nextRound % BOSS_WAVE_EVERY === 0) {
      this.pushLog(combat, `Aviso: ${enemy.name} lanzará una ola la próxima ronda. ¡Defended para reducirla a la mitad!`);
    }
    if (mech === 'mirror') {
      this.pushLog(
        combat,
        nextRound % 2 === 0
          ? `Aviso: las escamas de ${enemy.name} brillarán la próxima ronda (refleja 20% de Suerte y habilidades).`
          : `Las escamas de ${enemy.name} se apagan la próxima ronda.`
      );
    }
    if (mech === 'regrow') {
      const stopped = (enemy.statuses ?? []).some((s) => s.kind === 'burn' || s.kind === 'poison');
      if (stopped) {
        this.pushLog(combat, `${enemy.name} no puede regenerarse: está quemado o envenenado.`);
      } else if (enemy.hp < enemy.maxHp) {
        const heal = Math.min(enemy.maxHp - enemy.hp, Math.max(1, Math.round(enemy.maxHp * BOSS_REGROW_PCT)));
        enemy.hp += heal;
        this.pushLog(combat, `${enemy.name} regenera ${heal} de vida. ¡Quemadlo o envenenadlo para detenerlo!`);
      }
    }
    if (mech === 'freeze') {
      if (st.freezeTargetId) {
        const target = room.players.find((p) => p.id === st.freezeTargetId);
        const others = room.players.filter((p) => p.hp > 0 && p.connected && p.id !== st.freezeTargetId);
        const defended = others.length === 0 && Boolean(target && combat.defendingIds.includes(target.id));
        if (target && target.hp > 0 && !st.freezeCancelled && !defended) {
          const stuck = statuses.apply(combat, target.id, { kind: 'frozen', turns: 1 });
          this.pushLog(
            combat,
            stuck
              ? `❄️ ¡${enemy.name} congela a ${target.name}! Pierde su próximo turno.`
              : `${target.name} acaba de perder un turno y resiste la congelación.`
          );
        } else if (target && defended) {
          this.pushLog(combat, `${target.name} se defiende y evita la congelación.`);
        }
        st.freezeTargetId = null;
        st.freezeCancelled = false;
      } else if (combat.round % BOSS_FREEZE_EVERY === BOSS_FREEZE_EVERY - 1 && living.length > 0) {
        const target = living[Math.floor(Math.random() * living.length)];
        st.freezeTargetId = target.id;
        st.freezeCancelled = false;
        const solo = room.players.filter((p) => p.hp > 0 && p.connected && p.id !== target.id).length === 0;
        this.pushLog(
          combat,
          solo
            ? `Aviso: ${enemy.name} congelará a ${target.name} en su próximo turno. ¡Defiéndete para evitarlo!`
            : `Aviso: ${enemy.name} congelará a ${target.name} en su próximo turno, salvo que un aliado lo golpee antes.`
        );
      }
    }
    if (mech === 'swap' && st.swap !== 'done') {
      if (st.swap === 'pending') {
        st.swap = 'done';
        if (living.length >= 2) {
          const byPct = [...living].sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp);
          const weak = byPct[0];
          const strong = byPct[byPct.length - 1];
          const weakPct = weak.hp / weak.maxHp;
          const strongPct = strong.hp / strong.maxHp;
          weak.hp = Math.max(1, Math.round(strongPct * weak.maxHp));
          strong.hp = Math.max(1, Math.round(weakPct * strong.maxHp));
          this.pushLog(
            combat,
            `¡Vacío! ${enemy.name} intercambia la vida de ${strong.name} y ${weak.name} (${Math.round(strongPct * 100)}% ↔ ${Math.round(weakPct * 100)}%).`
          );
        } else if (living.length === 1) {
          const p = living[0];
          // Phase 22: one of the skills brought to this fight
          const brought = combat.loadouts?.[p.id] ?? [];
          const skills = brought.length > 0 ? brought : ['special'];
          const pick = skills[Math.floor(Math.random() * skills.length)];
          combat.cooldownsByPlayer = combat.cooldownsByPlayer ?? {};
          const cds = { ...(combat.cooldownsByPlayer[p.id] ?? {}) };
          cds[pick] = Math.max(cds[pick] ?? 0, BOSS_SKILL_BLOCK_TURNS);
          combat.cooldownsByPlayer[p.id] = cds;
          this.pushLog(combat, `¡Vacío! ${enemy.name} bloquea ${skillActionInfo(pick, p).name} de ${p.name} durante 2 turnos.`);
        }
      } else if (enemy.bossPhase === 2 || enemy.hp <= enemy.maxHp * BOSS_PHASE2_AT) {
        st.swap = 'pending';
        this.pushLog(
          combat,
          living.length >= 2
            ? `Aviso: ${enemy.name} intercambiará la vida del más sano y el más herido en su próximo turno.`
            : `Aviso: ${enemy.name} bloqueará una de tus habilidades en su próximo turno.`
        );
      }
    }
    this.refreshBossAlert(combat, enemy, room);
  }

  /** Telegraph text for the planned enemy move. */
  private telegraphNote(room: InternalRoom, plan: EnemyAttackPlan, enemy: CombatEnemy): string | undefined {
    if (plan.special === 'charging') return `${enemy.name} empieza a cargar su aliento. ¡Hacedle un 12% de su vida para cancelarlo!`;
    if (plan.special === 'breath') return '¡ALIENTO DE CENIZA! x1.5 a todo el grupo';
    if (plan.special === 'smash') return '¡GARROTAZO! Aplasta a la primera fila';
    if (plan.special === 'doom') return '¡ALIENTO DEL FIN! 90% de la vida de todos';
    if (plan.special === 'wave') return '¡OLA! Ignora la Defensa; Defender la reduce a la mitad';
    const notes: string[] = [];
    if (plan.heavy && !enemy.isBoss) notes.push(ENEMY_SPECIAL_LABELS[enemy.special ?? 'plain']);
    if (enemy.elite) notes.push(`Élite ${ELITE_TRAITS[enemy.elite].name}${enemy.elite2 ? ` + ${ELITE_TRAITS[enemy.elite2].name}` : ''}`);
    if (this.activeMechanic(enemy) === 'gold_thief') notes.push('Roba 5% de oro');
    return notes.length > 0 ? notes.join(' · ') : undefined;
  }

  private resolveIncomingDamage(
    room: InternalRoom,
    player: PlayerState,
    raw: number,
    dodgeIn: number | { pct: number; perfect: boolean; elfPerfects?: number },
    attacker?: CombatEnemy,
    /** `fixed`: only Defender changes it (and what absorbs or stops a hit). */
    opts: { ignoreDef?: boolean; defendMult?: number; fixed?: boolean } = {}
  ): { damage: number; notes: string; reflected: number; blocked: number } {
    const combat = room.combat;
    const dr = opts.ignoreDef ? 0 : damageReduction(this.playerDef(room, player));
    const defending = Boolean(combat?.defendingIds.includes(player.id));
    const defendMult = opts.defendMult ?? traits.defendMultFor(player);
    const regionMult = regionTraits.globalDamageMult(combat);
    // Phase 8: Aprendiz takes less, Cubrir
    const p8 = party.incomingMult(combat, room.players, player);
    let damage = raw * (defending ? defendMult : 1);
    if (!opts.fixed) damage *= (1 - dr) * regionMult * p8.mult * roles.incomingMult(combat, player, attacker);
    // Phase 21: Furia, Débil, Congelado
    const mine = combat?.playerStatuses?.[player.id];
    if (!opts.fixed) damage *= statuses.dealtMult(attacker?.statuses) * statuses.takenMult(mine);
    const notes: string[] = opts.fixed ? [] : [...p8.notes, ...statuses.hitNotes(attacker?.statuses, mine)];
    const regionNote = opts.fixed ? '' : regionTraits.globalDamageNote(combat);
    if (regionNote) notes.push(regionNote);
    if (defending) notes.push(`Defendiendo, -${Math.round((1 - defendMult) * 100)}%`);
    const dodge = typeof dodgeIn === 'number' ? { pct: dodgeIn, perfect: false } : dodgeIn;
    const perfectDodge = dodge.perfect;
    if (dodge.pct > 0) {
      damage *= 1 - dodge.pct / 100;
      notes.push(
        dodge.elfPerfects !== undefined
          ? `Triple esquiva ${dodge.elfPerfects}/3, -${dodge.pct}%`
          : perfectDodge
            ? `Esquiva perfecta, -${dodge.pct}%`
            : `Esquiva media, -${dodge.pct}%`
      );
    }
    damage = Math.max(1, Math.round(damage));

    if ((combat?.raphaelChargeByPlayer?.[player.id] ?? 0) > 0) {
      damage = Math.max(1, Math.round(damage * 0.7));
      notes.push('Raphael, -30%');
    }
    if (combat?.godlyCurse) {
      damage = Math.max(1, Math.round(damage * 0.1));
      notes.push('Maldición, -90%');
    }

    let reflected = 0;
    if ((combat?.urielRoundsByPlayer?.[player.id] ?? 0) > 0) {
      if (perfectDodge && (combat?.perfectDodgesByPlayer?.[player.id] ?? 0) >= 3) {
        reflected = Math.max(1, Math.round(raw));
        notes.push('Uriel devuelve el golpe');
      }
      damage = 0;
      notes.push('Uriel bloquea');
    }
    if (combat && damage > 0) {
      const hit = traits.onHitTaken(
        this.traitWorld(room),
        player,
        damage,
        { enemy: attacker },
        perfectDodge
      );
      damage = hit.damage;
      notes.push(...hit.notes);
    }
    // Phase 7: damage that Defender stopped (for the feedback line)
    const blocked = defending && damage > 0 ? Math.max(0, Math.round(damage / defendMult - damage)) : 0;
    if (combat && damage > 0) {
      statuses.crackIce(combat, player.id);
      const guarded = statuses.absorb(combat, player.id, damage);
      damage = guarded.damage;
      if (guarded.absorbed > 0) notes.push(`Escudo absorbe ${guarded.absorbed}`);
    }
    regionTraits.storeDamage(combat, damage);
    return { damage, notes: notes.join('. '), reflected, blocked };
  }

  private reflectUriel(room: InternalRoom, amount: number): void {
    if (amount <= 0 || !room.combat || room.combat.mode !== 'pve') return;
    const victims = tells.reachable(room.combat).slice(0, 2);
    for (const enemy of victims) {
      enemy.hp = Math.max(0, enemy.hp - amount);
      if (enemy.hp <= 0) regionTraits.tryRevive(this.traitWorld(room), enemy, 'uriel');
    }
    if (victims.length > 0) {
      room.combat.log = [
        ...room.combat.log,
        `Uriel devuelve ${amount} de daño a ${victims.map((enemy) => enemy.name).join(' y ')}.`,
      ].slice(-20);
    }
  }

  private healRaphaelCharges(room: InternalRoom): void {
    const combat = room.combat;
    if (!combat) return;
    const charges = combat.raphaelChargeByPlayer ?? {};
    for (const player of room.players) {
      if ((charges[player.id] ?? 0) <= 0 || player.hp <= 0) continue;
      const heal = Math.max(1, Math.round(player.maxHp * 0.15));
      const gained = traits.onHeal(this.traitWorld(room), player, heal, false);
      if (gained > 0) {
        combat.log = [...combat.log, `Raphael cura a ${player.name}: +${gained} de vida.`].slice(-20);
      }
    }
  }

  private tickRaphaelCharges(room: InternalRoom): boolean {
    const combat = room.combat;
    if (!combat) return false;
    const charges = { ...(combat.raphaelChargeByPlayer ?? {}) };
    let fired = false;
    for (const id of Object.keys(charges)) {
      if (charges[id] > 0) {
        charges[id] -= 1;
        if (charges[id] === 0) fired = true;
      }
    }
    combat.raphaelChargeByPlayer = charges;
    if (!fired) return false;
    for (const enemy of combat.enemies) {
      if (enemy.hp > 0) {
        const damage = Math.max(1, Math.round(enemy.hp * 0.95));
        enemy.hp = Math.max(0, enemy.hp - damage);
      }
    }
    combat.godlyCurse = true;
    combat.log = [
      ...combat.log,
      'El haz de Raphael inflige el 95% de la vida de cada enemigo. Maldición: hacen un 90% menos de daño.',
    ].slice(-20);
    return !combat.enemies.some((enemy) => enemy.hp > 0);
  }

  /**
   * Per-player fight rewards. EXP by fight kind and enemy level (XP_REWARD), gold 20 + 4*level.
   * Boss: 5x gold, and everyone below 50% HP is raised to 50%. No heal after normal wins.
   */
  private grantFightRewards(
    room: InternalRoom,
    bossFight: boolean,
    bossRegionId: string | null = null,
    eliteFight = false,
    celestial = false,
    fight: { captain?: boolean; enemyLevel?: number; xpMult?: number } = {}
  ): {
    xpByPlayer: Record<string, number>;
    goldByPlayer: Record<string, number>;
    lootByPlayer: Record<string, LootDrop[]>;
    xpGained: number;
    goldGained: number;
  } {
    const xpByPlayer: Record<string, number> = {};
    const goldByPlayer: Record<string, number> = {};
    // Phase 6: normal fight gold uses the enemy level L; over the world's maxLv rewards drop
    const fightRegion = bossRegionId ?? room.regionId;
    const worldLevel = Math.max(1, Math.round(this.worldSpawn(room, fightRegion).level));
    const cut = this.overlevelFactor(room, fightRegion);
    // Phase 8: lowest first, so the catch-up multiplier uses the levels from before this fight
    const byLevel = this.lowestFirst(room);
    // Phase 20: fixed EXP from the kind of fight and the enemy level
    const kind = bossFight ? 'boss' : fight.captain ? 'captain' : eliteFight ? 'elite' : 'normal';
    const baseXp = fightXp(kind, fight.enemyLevel ?? worldLevel);
    // Phase 19: Doble oro / Doble EXP (x2, never stacks)
    const gmMult = this.gmMults(room);
    for (const p of byLevel) {
      const gold = Math.round(
        (bossFight ? normalFightGold(p.level ?? 1) * BOSS_GOLD_MULT : normalFightGold(worldLevel)) *
          traits.goldMult(p) *
          cut *
          gmMult.gold
      );
      xpByPlayer[p.id] = this.grantXp(p, baseXp * gmMult.xp * (fight.xpMult ?? 1), room, cut).gained;
      goldByPlayer[p.id] = gold;
      p.gold = (p.gold ?? 0) + gold;
      if (bossFight) {
        const floor = Math.ceil(p.maxHp * BOSS_WIN_HEAL_FLOOR);
        if (p.hp < floor) p.hp = floor;
      }
      if (p.hp <= 0) p.hp = 1;
    }
    const n = Math.max(1, room.players.length);
    const xpGained = Math.round(Object.values(xpByPlayer).reduce((a, b) => a + b, 0) / n);
    const goldGained = Math.round(Object.values(goldByPlayer).reduce((a, b) => a + b, 0) / n);
    const lootByPlayer = this.rollFightLoot(room, bossRegionId, eliteFight, celestial);
    return { xpByPlayer, goldByPlayer, lootByPlayer, xpGained, goldGained };
  }

  /** Phase 43: the line of the feed with what a player takes from a fight or a chest. */
  private logGains(room: InternalRoom, player: PlayerState, gold: number, drops: LootDrop[], craft?: CraftGain): void {
    const kept = drops.filter((d) => !d.lost && !d.learned).map((d) => `+1 ${d.itemName}`);
    const gains = [...(gold > 0 ? [`+${gold} oro`] : []), ...kept, ...(craft ? crafting.gainList(craft) : [])];
    const say = (kind: LogEntry['kind'], message: string): void => void this.roomNotices.push({ code: room.code, kind, message, playerId: player.id });
    if (gains.length) say('loot', gains.join(' · '));
    for (const d of drops) {
      if (d.lost) say('warn', `Mochila llena: se pierde ${d.itemName}`);
      else if (d.learned) say('reward', `Aprendes ${d.itemName}`);
    }
  }

  private finishCombat(room: InternalRoom, victory: boolean): CombatEndedPayload {
    this.noteFalls(room);
    const combat = room.combat;
    let xpGained = 0;
    let goldGained = 0;
    const xpByPlayer: Record<string, number> = {};
    const goldByPlayer: Record<string, number> = {};
    const lootByPlayer: Record<string, LootDrop[]> = {};
    const craftByPlayer: Record<string, CraftGain> = {};
    let earnedBossKeyLabel: string | null = null;
    const bossFight = Boolean(combat?.isBoss || combat?.isBlueCreature);

    let stolenPart = '';
    let captainPart = '';
    let goalPart = '';
    if (victory && combat) {
      const captain = combat.enemies.find((e) => e.captainOf);
      // Phase 13: a captain gives a guaranteed raro item instead of the elite roll
      const eliteFight = !captain && combat.enemies.some((e) => Boolean(e.elite || e.miniBoss));
      const goalMet = Boolean(combat.goal && (combat.goal.kind === 'survive' || combat.goal.hp > 0));
      if (combat.goal) {
        goalPart = goalMet ? ` 🎯 ¡Objetivo cumplido! +${Math.round(GOAL_XP_BONUS * 100)}% de EXP.` : ' 🎯 El aldeano no aguantó: sin EXP extra.';
      }
      // Whoever ran away when the time was up was not beaten
      const beatenFoes = combat.goal?.kind === 'survive' ? combat.enemies.filter((e) => e.hp <= 0) : combat.enemies;
      const rewards = this.grantFightRewards(
        room,
        bossFight,
        combat.isBoss ? areaHub(room.regionId) : null,
        eliteFight,
        Boolean(combat.isBlueCreature),
        { captain: Boolean(captain), enemyLevel: Math.max(1, ...combat.enemies.map((e) => e.level ?? 1)), ...(goalMet ? { xpMult: 1 + GOAL_XP_BONUS } : {}) }
      );
      // Phase 22: skill scrolls (the monsters of the hunt board always give one: see finishHunt)
      const source = combat.isBlueCreature ? 'hunt' : combat.isBoss ? 'boss' : captain ? 'captain' : null;
      if (source) {
        for (const p of room.players) {
          const d = Math.random() < SCROLL_DROP[source] ? this.giveScroll(room, p, captain ? areaHub(room.regionId) : undefined) : null;
          if (d) rewards.lootByPlayer[p.id] = [...(rewards.lootByPlayer[p.id] ?? []), d];
        }
      }
      if (captain?.captainOf) {
        const raros = gearPool('raro', areaHub(captain.captainOf));
        for (const p of room.players) {
          const id = raros[Math.floor(Math.random() * raros.length)];
          const d = id ? this.giveDrop(p, id) : null;
          if (d) rewards.lootByPlayer[p.id] = [...(rewards.lootByPlayer[p.id] ?? []), d];
        }
        const piece = AREA_CAPTAINS[captain.captainOf]?.piece;
        const floor = captain.captainOf;
        const first = DUNGEON_FLOORS[floor]?.opens === 'captain' && !room.openStairs?.includes(floor) && !room.floorsBeaten?.includes(floor);
        const opens = first && this.beatFloor(room, floor);
        const pieceNotice = piece ? this.grantKeyPiece(room, piece) : first ? `Llave del piso${opens ? '' : ': aún falta rescatar a alguien'}` : null;
        if (pieceNotice) this.roomNotices.push({ code: room.code, kind: 'loot', message: pieceNotice });
        captainPart = ` ¡${captain.name} derrotado! Objeto raro para cada uno.${pieceNotice ? ` 🗝️ ${pieceNotice}.` : ''}`;
      }
      for (const p of room.players) {
        const gain = crafting.fightGain(p, { enemies: beatenFoes, region: room.regionId, captainOf: captain?.captainOf, boss: Boolean(combat.isBoss) });
        if (crafting.hasGain(gain)) craftByPlayer[p.id] = gain;
      }
      // Phase 4: the Rey Trasgo returns stolen gold twice over
      for (const [pid, amount] of Object.entries(combat.stolenGold ?? {})) {
        const p = room.players.find((pl) => pl.id === pid);
        if (!p || amount <= 0) continue;
        p.gold = (p.gold ?? 0) + amount * 2;
        rewards.goldByPlayer[pid] = (rewards.goldByPlayer[pid] ?? 0) + amount;
      }
      if (Object.values(combat.stolenGold ?? {}).some((v) => v > 0)) {
        stolenPart = ' El oro robado vuelve doble.';
      }
      if (eliteFight) stolenPart += ' Élite derrotado: botín mejorado para todos.';
      // Phase 11: beaten bosses and elite traits appear in the Grimorio
      const beaten: string[] = [];
      if (combat.isBoss) beaten.push(`${DISCOVER_BOSS_PREFIX}${areaHub(room.regionId)}`);
      for (const e of combat.enemies) {
        if (e.elite) beaten.push(`${DISCOVER_ELITE_PREFIX}${e.elite}`);
        if (e.elite2) beaten.push(`${DISCOVER_ELITE_PREFIX}${e.elite2}`);
      }
      if (beaten.length > 0) this.discover(room, beaten);
      Object.assign(xpByPlayer, rewards.xpByPlayer);
      Object.assign(goldByPlayer, rewards.goldByPlayer);
      Object.assign(lootByPlayer, rewards.lootByPlayer);
      xpGained = rewards.xpGained;
      goldGained = rewards.goldGained;
      if (!combat.isBoss && !combat.isBlueCreature) {
        const slain = beatenFoes.filter((enemy) => !enemy.isBoss && !enemy.summoned).length;
        if (slain > 0) {
          room.monsterKeys = room.monsterKeys ?? {};
          const keysOf = monsterKeyRegion(room.regionId);
          room.monsterKeys[keysOf] = (room.monsterKeys[keysOf] ?? 0) + slain;
          earnedBossKeyLabel = `+${slain} de monstruo`;
        }
      }
      if (combat.isBlueCreature) {
        room.celestialDefeated = Math.min(3, (room.celestialDefeated ?? 0) + 1);
        earnedBossKeyLabel = null;
        if (room.celestialDefeated < 3) {
          const nextTier = (room.celestialDefeated + 1) as 1 | 2 | 3;
          room.blueCreature = spawnBlueCreature(room.regionId, nextTier);
        } else {
          room.blueCreature = null;
        }
      } else if (combat.isBoss) {
        // Phase 10: every boss win gives a Ficha Dorada to each player
        for (const p of room.players) p.goldenTokens = (p.goldenTokens ?? 0) + 1;
        stolenPart += ' +1 Ficha Dorada para cada jugador.';
        if (!combat.gmFight) this.restBoss(room);
        // Phase 36: the story knows the dragon of the dungeon is beaten
        if (!combat.gmFight && DUNGEON_FLOORS[room.regionId]) this.openStairs(room, room.regionId);
        if (combat.gmFight) {
          // Phase 19: a game master boss gives no boss key (and does not rest); the boss assault ends
          if (combat.gmBossEventId) this.gmEndBossRun(room, combat.gmBossEventId);
        } else if (room.regionId === 'camara-final') {
          room.bossKeys = room.bossKeys ?? [];
          if (!room.bossKeys.includes('key_final_boss')) {
            room.bossKeys.push('key_final_boss');
            earnedBossKeyLabel = 'Llave del Emperador';
          }
        } else {
          const keyDef = BOSS_KEY_BY_REGION[areaHub(room.regionId)];
          if (keyDef) {
            room.bossKeys = room.bossKeys ?? [];
            if (!room.bossKeys.includes(keyDef.id)) {
              room.bossKeys.push(keyDef.id);
              earnedBossKeyLabel = keyDef.label;
            }
          }
        }
      }
      this.advanceQuest(room);
      this.noteBoardProgress(room, 'combat');
      this.noteStoryFight(room);
      this.noteSideFight(room, beatenFoes);
    } else {
      const map = getRegion(room.regionId);
      room.players.forEach((p, idx) => {
        const pos = findWalkableNearby(map, map.spawn.x, map.spawn.y, idx);
        p.x = pos.x;
        p.y = pos.y;
        p.hp = Math.max(1, Math.ceil(p.maxHp * DEFEAT_HP_PCT));
      });
    }

    const finalRoll = combat?.lastRoll ?? null;
    room.combat = null;
    room.phase = 'playing';
    this.scheduleSave();

    for (const p of room.players) this.logGains(room, p, goldByPlayer[p.id] ?? 0, lootByPlayer[p.id] ?? [], craftByPlayer[p.id]);
    if (earnedBossKeyLabel) this.roomNotices.push({ code: room.code, kind: 'loot', message: `Llave: ${earnedBossKeyLabel}` });
    if (!victory) this.roomNotices.push({ code: room.code, kind: 'party', message: 'El grupo cayó y despierta en la entrada con la mitad de la Vida' });
    const keyPart = earnedBossKeyLabel ? ` Llave obtenida: ${earnedBossKeyLabel}.` : '';
    const healPart = victory && bossFight ? ' Quien estaba por debajo del 50% de Vida sube al 50%.' : '';
    return {
      victory,
      xpGained,
      goldGained,
      xpByPlayer,
      goldByPlayer,
      lootByPlayer,
      craftByPlayer,
      lastRoll: finalRoll,
      statusEvents: combat?.statusEvents ?? [],
      summary: victory
        ? `¡Victoria! El grupo derrotó a los enemigos (EXP y oro para cada uno; quien va por detrás gana EXP x2-x4).${keyPart}${healPart}${stolenPart}${captainPart}${goalPart}`
        : 'El grupo cayó en combate y despertó a salvo en la entrada del reino con 50% de PV.',
      room: this.toPublicRoom(room),
    };
  }

  private finishPvpCombat(room: InternalRoom, winner: PlayerState | null): CombatEndedPayload {
    const goldGained = winner ? this.cutGold(room, 25) : 0;
    const xpGained = winner ? this.grantXp(winner, 30, room).gained : 0;

    if (winner) {
      winner.gold = (winner.gold ?? 0) + goldGained;
    }

    for (const p of room.players) {
      p.hp = p.maxHp;
    }

    room.combat = null;
    room.phase = 'playing';
    this.roomNotices.push({ code: room.code, kind: 'party', message: winner ? `${winner.name} gana el duelo · +${goldGained} oro · +${xpGained} EXP` : 'El duelo termina en empate' });
    this.scheduleSave();

    return {
      victory: true,
      xpGained,
      goldGained,
      summary: winner
        ? `¡${winner.name} ganó el duelo PvP! (+${xpGained} EXP, +${goldGained} monedas). Todos recuperan sus PV.`
        : 'El duelo PvP terminó en empate. Todos recuperan sus PV.',
      room: this.toPublicRoom(room),
    };
  }

  public buyItem(
    socketId: string,
    itemId: string
  ): Answer {
    const binding = this.socketToBinding.get(socketId);
    if (!binding) return { error: 'No estás en ninguna sala.' };

    const room = this.rooms.get(binding.roomCode);
    if (!room) return { error: 'Sala no encontrada.' };
    if (room.phase !== 'playing') {
      return { error: 'Solo puedes comprar cuando no estás en combate o en un evento.' };
    }

    const player = room.players.find((p) => p.id === binding.playerId);
    if (!player) return { error: 'Personaje no encontrado.' };

    const item = SHOP_ITEMS.find((i) => i.id === itemId);
    if (!item || (item.world && item.world !== areaHub(room.regionId))) return { error: 'Objeto no encontrado en la tienda.' };

    if (item.id === 'sanctum_key') {
      if (room.sanctumKey) return { error: 'El grupo ya tiene la Llave del Eclipse.' };
      if ((player.gold ?? 0) < item.price) {
        return { error: `No tienes suficientes monedas (cuesta ${item.price}).` };
      }
      player.gold -= item.price;
      room.sanctumKey = true;
      this.scheduleSave();
      return {
        room,
        notice: { kind: 'loot', message: `${player.name} compra la Llave del Eclipse` },
      };
    }

    if ((player.gold ?? 0) < item.price) {
      return { error: `No tienes suficientes monedas (cuesta ${item.price}).` };
    }

    player.inventory = player.inventory ?? {};
    if (item.category === 'consumable') {
      const owned = player.inventory[item.id] ?? 0;
      if (owned >= item.maxOwned) {
        return { error: `Ya alcanzaste el límite máximo de "${item.name}" (${item.maxOwned}).` };
      }
      if (owned === 0 && this.countInventorySlots(player) >= MAX_INVENTORY_SLOTS) {
        return { error: `Tu mochila (${MAX_INVENTORY_SLOTS}/${MAX_INVENTORY_SLOTS}) está llena. Usa o suelta algo antes.` };
      }
      player.gold -= item.price;
      player.inventory[item.id] = owned + 1;
    }

    this.scheduleSave();
    return {
      room,
      notice: { kind: 'loot', message: `+1 ${item.name} · -${item.price} oro`, playerId: player.id },
    };
  }

  public chooseSubclass(
    socketId: string,
    subclassId: SubclassId
  ): Answer {
    const binding = this.socketToBinding.get(socketId);
    if (!binding) return { error: 'No estás en ninguna sala.' };
    const room = this.rooms.get(binding.roomCode);
    const player = room?.players.find((p) => p.id === binding.playerId);
    if (!room || !player) return { error: 'Personaje no encontrado.' };
    if ((player.level ?? 1) < SUBCLASS_MIN_LEVEL) return { error: `La subclase se elige al llegar a nivel ${SUBCLASS_MIN_LEVEL}.` };
    if (player.subclass) return { error: 'Ya elegiste una subclase.' };
    const def = SUBCLASSES[subclassId];
    if (!def || def.race !== (player.race ?? 'Human')) {
      return { error: 'Esa subclase no pertenece a tu raza.' };
    }
    // Phase 9: subclass effects live in traits.ts; only Guardián (HP) and Forjador (forge x1.5) touch stats
    this.forgeGearDelta(player, null, subclassId);
    player.subclass = subclassId;
    player.subclassV = 2;
    player.playerClass = def.archetype;
    this.syncSubclassHp(player);
    this.scheduleSave();
    return { room, notice: { kind: 'reward', message: `${player.name} es ahora ${def.name}` } };
  }

  // ---------------------------------------------------------------- Phase 10: slot machine

  private rollSlotSymbol(fever: boolean): SlotSymbol {
    const weights = SLOT_SYMBOLS.map((s) => (fever && s.id === 'moneda' ? s.weight * 2 : s.weight));
    let roll = Math.random() * weights.reduce((a, b) => a + b, 0);
    for (let i = 0; i < SLOT_SYMBOLS.length; i++) {
      if (roll < weights[i]) return SLOT_SYMBOLS[i].id;
      roll -= weights[i];
    }
    return 'moneda';
  }

  private slotLabel(id: SlotSymbol): string {
    return SLOT_SYMBOLS.find((s) => s.id === id)?.label ?? id;
  }

  /** Start a spin: pays the cost (or a Ficha Dorada) and stops the reels for Retener. */
  public spinSlot(socketId: string, useFicha = false): SlotSpinPayload | { error: string } {
    const binding = this.socketToBinding.get(socketId);
    if (!binding) return { error: 'No estás en ninguna sala.' };
    const room = this.rooms.get(binding.roomCode);
    const player = room?.players.find((p) => p.id === binding.playerId);
    if (!room || !player || room.phase !== 'playing') {
      return { error: 'Ahora no puedes tirar de la slot machine.' };
    }
    if (this.slotPending.has(player.id)) return { error: 'Primero termina la tirada actual.' };
    if (this.slotPendingItem.has(player.id)) return { error: 'Primero decide qué hacer con el objeto ganado.' };

    const cost = slotCost(player.level ?? 1);
    if (useFicha) {
      if ((player.goldenTokens ?? 0) <= 0) return { error: 'No tienes Fichas Doradas.' };
      player.goldenTokens = (player.goldenTokens ?? 0) - 1;
    } else {
      if ((player.gold ?? 0) < cost) return { error: `Necesitas ${cost} monedas.` };
      player.gold -= cost;
      room.slotBote = (room.slotBote ?? SLOT_BOTE_START) + Math.max(1, Math.round(cost * SLOT_BOTE_SHARE));
    }

    const fever = (player.slotDry ?? 0) >= SLOT_FEVER_AFTER;
    const pity = (player.slotPity ?? 0) >= SLOT_PITY_SPINS;
    const boost =
      !useFicha &&
      (player.redeemedCodes ?? []).includes(SLOT_BOOST_CODE) &&
      Math.random() * 100 < SLOT_BOOST_JACKPOT_PCT;
    const forced = pity || boost;
    const reels: SlotSymbol[] = forced
      ? ['estrella', 'estrella', 'estrella']
      : [this.rollSlotSymbol(fever), this.rollSlotSymbol(fever), this.rollSlotSymbol(fever)];

    const pending: SlotPending = {
      roomCode: room.code,
      reels,
      bet: cost,
      ficha: useFicha,
      fever,
      forced,
      timer: setTimeout(() => this.autoPaySlot(player.id), SLOT_HOLD_MS),
    };
    this.slotPending.set(player.id, pending);
    this.scheduleSave();
    return {
      stage: 'hold',
      reels: [...reels],
      bet: cost,
      ficha: useFicha,
      fever,
      holdMs: SLOT_HOLD_MS,
      prize: 'none',
      jackpot: false,
      gold: 0,
      summary: 'Retén los rodillos que quieras y vuelve a girar el resto gratis, o quédate con el resultado.',
      room: this.toPublicRoom(room),
    };
  }

  /** Retener: re-spin the marked reels once (free), then pay. Nothing marked = keep. */
  public finishSlot(socketId: string, reroll: boolean[]): SlotSpinPayload | { error: string } {
    const binding = this.socketToBinding.get(socketId);
    if (!binding) return { error: 'No estás en ninguna sala.' };
    const pending = this.slotPending.get(binding.playerId);
    if (!pending) return { error: 'No hay ninguna tirada pendiente.' };
    const respun = [0, 1, 2].map((i) => Boolean(reroll?.[i]));
    for (let i = 0; i < 3; i++) {
      if (!respun[i]) continue;
      // A sure jackpot stays a jackpot even if re-spun
      pending.reels[i] = pending.forced ? 'estrella' : this.rollSlotSymbol(pending.fever);
    }
    return this.paySlot(binding.playerId, respun.some(Boolean) ? respun : undefined);
  }

  private autoPaySlot(playerId: string): void {
    const pending = this.slotPending.get(playerId);
    if (!pending) return;
    const result = this.paySlot(playerId);
    if ('error' in result) return;
    this.onSlotAutoPaid?.(pending.roomCode, playerId, result);
  }

  /** Close / leave / disconnect: pay the pending spin and sell a waiting item. */
  public flushSlot(socketId: string): { roomCode: string; playerId: string; spin?: SlotSpinPayload; itemSummary?: string } | null {
    const binding = this.socketToBinding.get(socketId);
    if (!binding) return null;
    const out: { roomCode: string; playerId: string; spin?: SlotSpinPayload; itemSummary?: string } = {
      roomCode: binding.roomCode,
      playerId: binding.playerId,
    };
    if (this.slotPending.has(binding.playerId)) {
      const r = this.paySlot(binding.playerId);
      if (!('error' in r)) out.spin = r;
    }
    if (this.slotPendingItem.has(binding.playerId)) {
      const r = this.resolveSlotItem(binding.playerId, 'sell');
      if (!('error' in r)) out.itemSummary = r.summary;
    }
    return out.spin || out.itemSummary ? out : null;
  }

  private paySlot(playerId: string, respun?: boolean[]): SlotSpinPayload | { error: string } {
    const pending = this.slotPending.get(playerId);
    if (!pending) return { error: 'No hay ninguna tirada pendiente.' };
    clearTimeout(pending.timer);
    this.slotPending.delete(playerId);
    const room = this.rooms.get(pending.roomCode);
    const player = room?.players.find((p) => p.id === playerId);
    if (!room || !player) return { error: 'Personaje no encontrado.' };

    const reels = pending.reels;
    const bet = pending.bet;
    const counts = new Map<SlotSymbol, number>();
    for (const r of reels) counts.set(r, (counts.get(r) ?? 0) + 1);
    let triple: SlotSymbol | null = null;
    let pair: SlotSymbol | null = null;
    for (const [sym, n] of counts) {
      if (n === 3) triple = sym;
      else if (n === 2) pair = sym;
    }

    let prize: SlotPrize = 'none';
    let gold = 0;
    let mythicId: MythicId | undefined;
    let itemId: string | undefined;
    let summary = '';
    const tier = this.highestVisitedTier(room);
    const dropItem = (): string | undefined => {
      const pool = gearPool(this.capRarity(room, this.rollDropRarity(tier)));
      return pool[Math.floor(Math.random() * pool.length)];
    };

    if (triple === 'estrella') {
      prize = 'jackpot';
      const owned = player.unlockedMythics ?? [];
      const pool = MYTHICS_ENABLED ? (['uriel', 'raphael'] as MythicId[]).filter((id) => !owned.includes(id)) : [];
      const bote = room.slotBote ?? SLOT_BOTE_START;
      gold = bote;
      room.slotBote = SLOT_BOTE_START;
      if (pool.length > 0) {
        mythicId = pool[Math.floor(Math.random() * pool.length)];
        player.unlockedMythics = [...owned, mythicId];
        summary = `¡JACKPOT! ${MYTHICS[mythicId].name}, ${MYTHICS[mythicId].title}, y todo el Bote: +${bote} monedas.`;
      } else {
        summary = `¡JACKPOT! ${crafting.gainText(crafting.jackpotGain(player, this.highestVisitedHub(room)))} y todo el Bote: +${bote} monedas.`;
      }
    } else if (triple === 'moneda') {
      prize = 'moneda3';
      gold = bet * SLOT_MONEDA3_MULT;
      summary = `3 Monedas: +${gold} monedas (x${SLOT_MONEDA3_MULT}).`;
    } else if (triple === 'espada') {
      prize = 'espada3';
      itemId = dropItem();
      summary = '3 Espadas: un objeto del botín.';
    } else if (triple === 'gema') {
      prize = 'gema3';
      const rarity = this.capRarity(room, 'epico');
      const pool = gearPool(rarity);
      itemId = pool[Math.floor(Math.random() * pool.length)];
      summary = `3 Gemas: un objeto ${RARITY_LABELS[rarity].toLowerCase()}.`;
    } else if (triple === 'pocion') {
      prize = 'pocion3';
      for (const p of room.players) {
        if (p.hp > 0) p.hp = Math.min(p.maxHp, p.hp + Math.round(p.maxHp * SLOT_POTION3_HEAL));
        this.addItemToInventory(p, 'potion');
      }
      summary = '3 Pociones: todo el grupo cura un 50% y recibe 1 poción.';
    } else if (pair) {
      prize = 'pair';
      if (pending.ficha) {
        itemId = dropItem();
        summary = `Pareja de ${this.slotLabel(pair)}. La Ficha Dorada la cambia por un objeto del botín.`;
      } else {
        gold = Math.round(bet * SLOT_PAIR_MULT[pair]);
        summary = `Pareja de ${this.slotLabel(pair)}: +${gold} monedas.`;
      }
    } else if (pending.ficha) {
      itemId = dropItem();
      summary = 'Sin premio. La Ficha Dorada te da un objeto del botín.';
    } else {
      summary = 'Sin premio esta vez.';
    }

    if (gold > 0) player.gold = (player.gold ?? 0) + gold;

    let itemName: string | undefined;
    let pendingItem: SlotSpinPayload['pendingItem'];
    if (itemId) {
      const def = ITEMS_BY_ID[itemId];
      itemName = def?.name;
      if (def) {
        if (this.addItemToInventory(player, itemId)) {
          summary += ` Recibes ${def.name}.`;
        } else {
          this.slotPendingItem.set(player.id, { roomCode: room.code, itemId });
          pendingItem = { itemId, itemName: def.name, sellPrice: sellPrice(def.rarity) };
          summary += ` Mochila llena: vende ${def.name} o cámbialo por algo.`;
        }
      }
    }

    // Counters: jackpot guarantee and Fever
    player.slotPity = prize === 'jackpot' ? 0 : Math.min(SLOT_PITY_SPINS, (player.slotPity ?? 0) + 1);
    player.slotDry = prize === 'none' && !pending.ficha ? (player.slotDry ?? 0) + 1 : 0;

    if (prize === 'jackpot') {
      this.roomNotices.push({ code: room.code, kind: 'reward', message: `¡JACKPOT! ${player.name} saca 3 Estrellas y se lleva el Bote.` });
    }

    this.scheduleSave();
    return {
      stage: 'done',
      reels: [...reels],
      respun,
      bet,
      ficha: pending.ficha,
      fever: pending.fever,
      prize,
      jackpot: prize === 'jackpot',
      gold,
      mythicId,
      itemName,
      pendingItem,
      summary,
      room: this.toPublicRoom(room),
    };
  }

  /** Bag full after a prize: sell the new item, or drop a bag stack to keep it. */
  public slotItemChoice(
    socketId: string,
    action: 'sell' | 'swap',
    dropItemId?: string
  ): { summary: string; room: InternalRoom } | { error: string } {
    const binding = this.socketToBinding.get(socketId);
    if (!binding) return { error: 'No estás en ninguna sala.' };
    return this.resolveSlotItem(binding.playerId, action, dropItemId);
  }

  private resolveSlotItem(
    playerId: string,
    action: 'sell' | 'swap',
    dropItemId?: string
  ): { summary: string; room: InternalRoom } | { error: string } {
    const waiting = this.slotPendingItem.get(playerId);
    if (!waiting) return { error: 'No hay ningún objeto pendiente.' };
    const room = this.rooms.get(waiting.roomCode);
    const player = room?.players.find((p) => p.id === playerId);
    const def = ITEMS_BY_ID[waiting.itemId];
    if (!room || !player || !def) {
      this.slotPendingItem.delete(playerId);
      return { error: 'Personaje no encontrado.' };
    }
    if (action === 'swap') {
      const owned = dropItemId ? player.inventory?.[dropItemId] ?? 0 : 0;
      if (!dropItemId || owned <= 0) return { error: 'No tienes ese objeto en tu mochila.' };
      const dropName = ITEMS_BY_ID[dropItemId]?.name ?? dropItemId;
      delete player.inventory[dropItemId];
      if (!this.addItemToInventory(player, waiting.itemId)) {
        player.inventory[dropItemId] = owned;
        return { error: 'No cabe en la mochila.' };
      }
      this.slotPendingItem.delete(playerId);
      this.scheduleSave();
      return { summary: `Cambias ${dropName} por ${def.name}.`, room };
    }
    const price = sellPrice(def.rarity);
    player.gold = (player.gold ?? 0) + price;
    this.slotPendingItem.delete(playerId);
    this.scheduleSave();
    return { summary: `Vendes ${def.name} por ${price} monedas.`, room };
  }

  public useItem(
    socketId: string,
    itemId: string
  ): Answer {
    const binding = this.socketToBinding.get(socketId);
    if (!binding) return { error: 'No estás en ninguna sala.' };

    const room = this.rooms.get(binding.roomCode);
    if (!room || room.phase !== 'playing') {
      return { error: 'Solo puedes usar objetos fuera de combate desde aquí.' };
    }

    const player = room.players.find((p) => p.id === binding.playerId);
    if (!player) return { error: 'Personaje no encontrado.' };

    if (itemId === 'elixir') {
      const owned = player.inventory?.elixir ?? 0;
      if (owned <= 0) return { error: 'No tienes Elixir Dorado en tu mochila.' };
      player.inventory.elixir = owned - 1;
      if (player.inventory.elixir <= 0) delete player.inventory.elixir;
      player.hp = player.maxHp;
      const { gained } = this.grantXp(player, 30, room);
      this.scheduleSave();
      return {
        room,
        notice: { kind: 'reward', message: `+${gained} EXP`, playerId: player.id },
      };
    }

    if (itemId === 'agua_fresca') {
      const owned = player.inventory?.agua_fresca ?? 0;
      if (owned <= 0) return { error: 'No tienes Agua fresca en tu mochila.' };
      if ((player.heat ?? 0) <= 0) return { error: 'Ahora no tienes Calor.' };
      player.inventory.agua_fresca = owned - 1;
      if (player.inventory.agua_fresca <= 0) delete player.inventory.agua_fresca;
      this.setHeat(room, player, (player.heat ?? 0) - HEAT.water);
      this.scheduleSave();
      return { room };
    }

    const scroll = SCROLL_SKILLS.find((s) => s.id === itemId);
    if (scroll) {
      const have = player.inventory?.[itemId] ?? 0;
      if (have <= 0) return { error: 'No tienes ese pergamino en tu mochila.' };
      if (skillRank(player, scroll.id) > 0) return { error: `Ya sabes ${scroll.name}. Regálalo a un aliado.` };
      player.inventory[itemId] = have - 1;
      if (player.inventory[itemId] <= 0) delete player.inventory[itemId];
      player.scrolls = [...(player.scrolls ?? []), scroll.id];
      this.scheduleSave();
      return { room, notice: { kind: 'reward', message: `Aprendes ${scroll.name}`, playerId: player.id } };
    }

    const brew = BATTLE_ITEMS[itemId];
    if (brew?.heal) {
      const have = player.inventory?.[itemId] ?? 0;
      if (have <= 0) return { error: 'No tienes ese objeto en tu mochila.' };
      if (player.hp >= player.maxHp) return { error: 'Ya tienes toda tu Vida al máximo.' };
      if (have === 1) delete player.inventory[itemId];
      else player.inventory[itemId] = have - 1;
      player.hp = Math.min(player.maxHp, player.hp + Math.round(traits.potionAmount(player, Math.round(player.maxHp * brew.heal)) * traits.healMult(player)));
      this.scheduleSave();
      return { room };
    }

    if (itemId !== 'potion') {
      return { error: 'Ese objeto se equipa o se usa en combate.' };
    }

    const owned = player.inventory?.potion ?? 0;
    if (owned <= 0) {
      return { error: 'No tienes pociones en tu mochila.' };
    }
    if (player.hp >= player.maxHp) {
      return { error: 'Ya tienes toda tu Vida al máximo.' };
    }

    player.inventory.potion = owned - 1;
    if (player.inventory.potion <= 0) delete player.inventory.potion;
    const healTotal = Math.round(traits.potionAmount(player, potionHeal(player.maxHp)) * traits.healMult(player));
    player.hp = Math.min(player.maxHp, player.hp + healTotal);

    this.scheduleSave();
    return { room };
  }

  private setEquipped(player: PlayerState, slot: EquipSlot, itemId: string | null): void {
    player[slotField(slot)] = itemId;
  }

  /** A maldita item in this slot whose curse was not paid off. */
  private curseLockError(player: PlayerState, slot: EquipSlot): string | null {
    const id = wornIn(player, slot);
    const def = id ? ITEMS_BY_ID[id] : undefined;
    if (!id || !def || def.rarity !== 'maldita') return null;
    if ((player.cursesLifted ?? []).includes(id)) return null;
    return `${def.name} está maldita: no se puede quitar hasta pagar ${curseLiftCost(player.level ?? 1)} monedas en el Taller de Bruno.`;
  }

  /** Adds (sign 1) or removes (sign -1) an item's stats, Forge levels included. */
  private applyItemStats(player: PlayerState, itemId: string, sign: 1 | -1): void {
    const def = ITEMS_BY_ID[itemId];
    if (!def) return;
    const level = player.itemUpgrades?.[itemId] ?? 0;
    const def2 = (def.defenseBonus ?? 0) + (def.kind === 'armor' ? forgeStat('armor', level, player.subclass) : 0);
    const luck = (def.luckBonus ?? 0) + (def.kind === 'amulet' ? forgeStat('amulet', level, player.subclass) : 0);
    if (def.attackBonus) player.attackMod += sign * def.attackBonus;
    if (def2) player.ac += sign * def2;
    if (luck) player.luckBonus = roundLuck((player.luckBonus ?? 0) + sign * luck);
    if (def.critBonus) player.critBonus = Math.max(0, (player.critBonus ?? 0) + sign * def.critBonus);
    if (def.hpPenaltyPct && sign < 0) {
      player.maxHp += player.hpPenalty ?? 0;
      player.hpPenalty = 0;
    }
    if (def.hpBonus) {
      player.maxHp = Math.max(1, player.maxHp + sign * def.hpBonus);
      player.hp = Math.min(player.maxHp, Math.max(1, player.hp + (sign > 0 ? def.hpBonus : 0)));
    }
    this.applyMods(player, def.kind, player.itemMods?.[itemId], sign);
    if (def.hpPenaltyPct && sign > 0) {
      const penalty = Math.round((player.maxHp * def.hpPenaltyPct) / 100);
      player.hpPenalty = penalty;
      player.maxHp = Math.max(1, player.maxHp - penalty);
    }
    player.hp = Math.max(1, Math.min(player.maxHp, player.hp));
    this.syncSubclassHp(player);
  }

  /** Phase 38: the part of the traits and gems of an item that goes into the stats of the player. */
  private applyMods(player: PlayerState, kind: string, mods: ItemMods | undefined, sign: 1 | -1): void {
    const s = modStats(kind, mods);
    if (s.crit) player.critBonus = Math.max(0, (player.critBonus ?? 0) + sign * s.crit);
    if (s.def) player.ac += sign * s.def;
    if (s.luck) player.luckBonus = roundLuck((player.luckBonus ?? 0) + sign * s.luck);
    if (s.hp) player.maxHp = Math.max(1, player.maxHp + sign * s.hp);
  }

  /** Changes the traits, element or gems of an item, and the stats of who wears it. */
  private changeMods(player: PlayerState, itemId: string, change: () => void): void {
    const kind = ITEMS_BY_ID[itemId]?.kind ?? '';
    const worn = wornSlot(player, itemId) !== null;
    if (worn) this.applyMods(player, kind, player.itemMods?.[itemId], -1);
    change();
    if (!worn) return;
    this.applyMods(player, kind, player.itemMods?.[itemId], 1);
    this.syncSubclassHp(player);
    player.hp = Math.max(1, Math.min(player.maxHp, player.hp));
  }

  /** Phase 38: items that were already at +3 or more get their traits. */
  private giveMissingTraits(player: PlayerState): void {
    for (const id of Object.keys(player.itemUpgrades ?? {})) this.changeMods(player, id, () => void crafting.rollTraits(player, id));
  }

  private bindPlaying(
    socketId: string,
    what: string
  ): { room: InternalRoom; player: PlayerState } | { error: string } {
    const binding = this.socketToBinding.get(socketId);
    if (!binding) return { error: 'No estás en ninguna sala.' };
    const room = this.rooms.get(binding.roomCode);
    if (!room || room.phase !== 'playing') return { error: `Solo puedes ${what} fuera de combate.` };
    const player = room.players.find((p) => p.id === binding.playerId);
    if (!player) return { error: 'Personaje no encontrado.' };
    return { room, player };
  }

  public equipItem(
    socketId: string,
    itemId: string,
    confirmCursed = false,
    wanted?: EquipSlot
  ): Answer {
    const bound = this.bindPlaying(socketId, 'cambiar de equipo');
    if ('error' in bound) return bound;
    const { room, player } = bound;

    const def = ITEMS_BY_ID[itemId];
    const fallback = def ? slotFor(player, def) : null;
    if (!def || !fallback) return { error: 'Ese objeto no se puede equipar.' };
    // Phase 52: 3 amulets, each slot from its own level, and never the same one twice
    const slot = wanted && slotKind(wanted) === def.kind ? wanted : fallback;
    if ((player.level ?? 1) < slotLevel(slot)) return { error: `Ese hueco se abre en el nivel ${slotLevel(slot)}.` };
    if (EQUIP_SLOTS.some((s) => s !== slot && baseItemId(wornIn(player, s) ?? '') === baseItemId(itemId))) return { error: `Ya llevas ${def.name} en otro hueco.` };

    const owned = player.inventory?.[itemId] ?? 0;
    if (owned <= 0) return { error: 'No tienes ese objeto en tu mochila.' };

    const locked = this.curseLockError(player, slot);
    if (locked) return { error: locked };
    if (def.rarity === 'maldita' && !confirmCursed) {
      return { error: `${def.name} está maldita. Confirma antes de equiparla.` };
    }

    const current = wornIn(player, slot);
    // The old item goes back to the bag: make sure it fits
    if (current && current !== itemId && (player.inventory[current] ?? 0) <= 0) {
      const freesSlot = owned === 1;
      if (!freesSlot && this.countInventorySlots(player) >= MAX_INVENTORY_SLOTS) {
        return { error: `Tu mochila (${MAX_INVENTORY_SLOTS}/${MAX_INVENTORY_SLOTS}) está llena. Suelta algo antes.` };
      }
    }

    player.inventory[itemId] = owned - 1;
    if (player.inventory[itemId] <= 0) delete player.inventory[itemId];

    if (current) {
      this.applyItemStats(player, current, -1);
      this.addItemToInventory(player, current);
      player.cursesLifted = (player.cursesLifted ?? []).filter((id) => id !== current);
    }
    this.setEquipped(player, slot, itemId);
    this.applyItemStats(player, itemId, 1);
    this.scheduleSave();
    const lvl = player.itemUpgrades?.[itemId] ?? 0;
    return {
      room,
    };
  }

  public unequipItem(
    socketId: string,
    slot: EquipSlot
  ): Answer {
    const bound = this.bindPlaying(socketId, 'desequipar');
    if ('error' in bound) return bound;
    const { room, player } = bound;

    const itemId = wornIn(player, slot);
    if (!itemId) return { error: 'No llevas nada equipado en ese espacio.' };
    const locked = this.curseLockError(player, slot);
    if (locked) return { error: locked };

    if (!this.addItemToInventory(player, itemId)) {
      return { error: `Tu mochila (${MAX_INVENTORY_SLOTS}/${MAX_INVENTORY_SLOTS}) está llena. Suelta algo antes.` };
    }

    this.applyItemStats(player, itemId, -1);
    this.setEquipped(player, slot, null);
    player.cursesLifted = (player.cursesLifted ?? []).filter((id) => id !== itemId);

    this.scheduleSave();
    const def = ITEMS_BY_ID[itemId];
    return {
      room,
    };
  }

  // ---------------------------------------------------------------- Phase 37: Bruno's workshop

  /** Only next to Bruno (or any other smith), and out of fights. */
  private bindWorkshop(socketId: string): { room: InternalRoom; player: PlayerState } | { error: string } {
    const bound = this.bindPlaying(socketId, 'usar el Taller');
    if ('error' in bound) return bound;
    const smith = getMapContent(bound.room.regionId).npcs.find((n) => n.role === 'herrero');
    if (!smith) return { error: 'El Taller está en la Herrería de la Aldea. Habla con Bruno.' };
    const near = this.npcFor(socketId, smith.id, NPC_SERVICE_RANGE);
    return 'error' in near ? near : bound;
  }

  /** Makes the recipe of exactly these materials. Without one, half of them are lost. */
  public craftItem(socketId: string, rawMats: unknown): WorkshopOutcome | { error: string } {
    const bound = this.bindWorkshop(socketId);
    if ('error' in bound) return bound;
    const { room, player } = bound;
    const mats = cleanMaterials(rawMats, CRAFT.maxPerSlot);
    if (materialEntries(mats).length > CRAFT.slots || sumMaterials(mats) < CRAFT.minToTry) {
      return { error: `Pon entre ${CRAFT.minToTry} materiales y ${CRAFT.slots} tipos distintos en la mesa.` };
    }
    if (!hasMaterials(player.materials, mats)) return { error: 'No tienes esos materiales.' };
    if (Object.keys(mats).some(isGemId)) return { error: 'Las gemas no se mezclan: se engastan en un objeto.' };

    const recipe = recipeOf(mats);
    if (!recipe) {
      const lost = Object.fromEntries(materialEntries(mats).map(([id, n]) => [id, Math.floor(n / 2)])) as Materials;
      crafting.take(player, lost);
      this.scheduleSave();
      const text = materialsText(lost);
      return { room, ok: false, text: `La mezcla no sirve. ${text ? `Pierdes ${text}.` : 'No pierdes nada.'}` };
    }
    const base = ITEMS_BY_ID[recipe.id];
    // Phase 52: a trophy is never in the bag, and one of each is enough
    const trophy = base.kind === 'trophy';
    if (trophy && player.trophies?.includes(recipe.id)) return { error: `Ya tienes ${base.name}.` };
    if (!canCraftItem(base, room.visitedRegions)) {
      return { error: `Aquí el Taller solo hace objetos hasta raro. Visita un mundo más difícil para hacer algo ${RARITY_LABELS[base.rarity].toLowerCase()}.` };
    }
    const itemId = craftResult(recipe.id);
    if (trophy) {
      player.trophies = [...(player.trophies ?? []), itemId];
      this.syncSubclassHp(player);
    } else if (!this.addItemToInventory(player, itemId)) {
      return { error: `Tu mochila (${MAX_INVENTORY_SLOTS}/${MAX_INVENTORY_SLOTS}) está llena. Usa o suelta algo antes.` };
    }
    crafting.take(player, mats);
    const isNew = crafting.learn(player, crafting.emptyGain(), recipe);
    this.scheduleSave();
    const name = ITEMS_BY_ID[itemId].name;
    return {
      room,
      ok: true,
      itemId,
      text: `Fabricas ${name}.${trophy ? ' Está en Personaje (Q), en Trofeos de jefe.' : ''}${isNew ? ' ¡Receta nueva en tu libro!' : ''}`,
    };
  }

  /** +1 to an item, worn or in the bag. A fail loses the gold and the materials, never the item. */
  public upgradeItem(socketId: string, itemId: string, rawDust = 0): WorkshopOutcome | { error: string } {
    const bound = this.bindWorkshop(socketId);
    if ('error' in bound) return bound;
    const { room, player } = bound;
    const def = ITEMS_BY_ID[itemId];
    const worn = wornSlot(player, itemId) !== null;
    if (!def || !isGear(def) || (!worn && (player.inventory?.[itemId] ?? 0) <= 0)) return { error: 'No tienes ese objeto.' };

    player.itemUpgrades = player.itemUpgrades ?? {};
    const level = player.itemUpgrades[itemId] ?? 0;
    if (level >= FORGE_MAX_LEVEL) return { error: `${def.name} ya está al nivel máximo.` };
    const cap = forgeCap(room.visitedRegions);
    if (level >= cap) return { error: `Aquí el Taller llega al nivel ${cap}. Visita mundos más difíciles para mejorar más.` };
    const next = level + 1;
    const cost = forgeCostFor(def.rarity, next, player.subclass);
    const bruno = player.brunoUpgrades ?? 0;
    // No more dust than it takes to reach 100%
    let dust = Math.max(0, Math.min(CRAFT.dustMax, Math.floor(Number(rawDust)) || 0));
    while (dust > 0 && forgeSuccessFor(level, player.subclass, bruno, dust - 1) >= 100) dust -= 1;
    const mats: Materials = { ...upgradeMaterials(def.rarity, next), ...(dust ? { polvo: dust } : {}) };
    if ((player.gold ?? 0) < cost) return { error: `No tienes suficientes monedas (cuesta ${cost}).` };
    if (!hasMaterials(player.materials, mats)) return { error: `Te faltan materiales: ${materialsText(mats)}.` };

    player.gold -= cost;
    crafting.take(player, mats);
    const pct = forgeSuccessFor(level, player.subclass, bruno, dust);
    this.scheduleSave();
    if (Math.random() * 100 >= pct) {
      return { room, ok: false, itemId, text: `La mejora falla (${pct}%). Pierdes ${cost} monedas y los materiales. ${def.name} se queda igual.` };
    }
    player.itemUpgrades[itemId] = next;
    player.brunoUpgrades = bruno + 1;
    if (worn) {
      const gain = forgeStat(def.kind, next, player.subclass) - forgeStat(def.kind, level, player.subclass);
      if (def.kind === 'armor') player.ac += gain;
      if (def.kind === 'amulet') player.luckBonus = roundLuck((player.luckBonus ?? 0) + gain);
    }
    let added: string[] = [];
    this.changeMods(player, itemId, () => (added = crafting.rollTraits(player, itemId)));
    const gift = added.map((t) => ` ✦ ${GEAR_TRAITS_BY_ID[t].text.replace(/\.$/, '')}.`).join('');
    return { room, ok: true, itemId, text: `¡${def.name} sube a nivel ${next}!${gift}` };
  }

  /** Phase 38: an item of the player at the workshop, worn or in the bag. */
  private workshopItem(socketId: string, itemId: string): { room: InternalRoom; player: PlayerState; def: ItemDef } | { error: string } {
    const bound = this.bindWorkshop(socketId);
    if ('error' in bound) return bound;
    const def = Object.hasOwn(ITEMS_BY_ID, itemId) ? ITEMS_BY_ID[itemId] : undefined;
    if (!def || !isGear(def) || (!wornSlot(bound.player, itemId) && (bound.player.inventory?.[itemId] ?? 0) <= 0)) return { error: 'No tienes ese objeto.' };
    return { ...bound, def };
  }

  /** Phase 38: puts an element in a weapon or an armor (it takes the place of the one before). */
  public infuseItem(socketId: string, itemId: string, elementId: string): WorkshopOutcome | { error: string } {
    const found = this.workshopItem(socketId, itemId);
    if ('error' in found) return found;
    const { room, player, def } = found;
    const element = Object.hasOwn(ELEMENTS, elementId) ? ELEMENTS[elementId as ElementId] : undefined;
    if (!element || !canInfuse(def.kind)) return { error: 'Solo se puede infundir un arma o una armadura.' };
    if (player.itemMods?.[itemId]?.element === element.id) return { error: `${def.name} ya tiene ${element.name}.` };
    const cost = infuseCost(room.visitedRegions);
    if ((player.gold ?? 0) < cost) return { error: `No tienes suficientes monedas (cuesta ${cost}).` };
    if (!hasMaterials(player.materials, element.mats)) return { error: `Te faltan materiales: ${materialsText(element.mats)}.` };
    player.gold -= cost;
    crafting.take(player, element.mats);
    player.itemMods = { ...player.itemMods, [itemId]: { ...player.itemMods?.[itemId], element: element.id } };
    this.scheduleSave();
    return { room, ok: true, itemId, text: `${element.emoji} ${def.name} tiene ahora ${element.name}.` };
  }

  /** Phase 38: puts a gem in a free socket. */
  public socketGem(socketId: string, itemId: string, gem: string): WorkshopOutcome | { error: string } {
    const found = this.workshopItem(socketId, itemId);
    if ('error' in found) return found;
    const { room, player, def } = found;
    if (!Object.hasOwn(MATERIALS, gem) || !isGemId(gem)) return { error: 'Eso no es una gema.' };
    if (!hasMaterials(player.materials, { [gem]: 1 })) return { error: 'No tienes esa gema.' };
    const gems = player.itemMods?.[itemId]?.gems ?? [];
    const sockets = ENCHANT.sockets[def.rarity];
    if (gems.length >= sockets) return { error: sockets ? `${def.name} no tiene más huecos.` : 'Los objetos comunes no tienen huecos para gemas.' };
    if (def.kind === 'armor' && armorElements(player.itemMods?.[itemId]).includes(MATERIALS[gem].gem!)) return { error: `${def.name} ya resiste ese elemento.` };
    crafting.take(player, { [gem]: 1 });
    this.changeMods(player, itemId, () => {
      player.itemMods = { ...player.itemMods, [itemId]: { ...player.itemMods?.[itemId], gems: [...gems, gem] } };
    });
    this.scheduleSave();
    return { room, ok: true, itemId, text: `Engastas ${MATERIALS[gem].name} en ${def.name}.` };
  }

  /** Phase 38: a gem that comes out breaks. */
  public removeGem(socketId: string, itemId: string, index: number): WorkshopOutcome | { error: string } {
    const found = this.workshopItem(socketId, itemId);
    if ('error' in found) return found;
    const { room, player, def } = found;
    const gems = player.itemMods?.[itemId]?.gems ?? [];
    const gem = Number.isInteger(index) ? gems[index] : undefined;
    if (!gem) return { error: 'Ese hueco está vacío.' };
    this.changeMods(player, itemId, () => {
      player.itemMods = { ...player.itemMods, [itemId]: { ...player.itemMods?.[itemId], gems: gems.filter((_, i) => i !== index) } };
    });
    this.scheduleSave();
    return { room, ok: true, itemId, text: `${MATERIALS[gem].name} se rompe al sacarla de ${def.name}. Queda un hueco libre.` };
  }

  /** Phase 38: gathered nodes of this map that are not back yet. */
  private nodesBackAt(room: InternalRoom): Record<string, number> {
    const now = Date.now();
    const prefix = `${room.regionId}:`;
    return Object.fromEntries(
      Object.entries(room.nodesBackAt ?? {}).flatMap(([key, at]) => (at > now && key.startsWith(prefix) ? [[key.slice(prefix.length), at] as const] : []))
    );
  }

  /** Phase 38: a vein or a plant next to the player. The materials are only for who gathers. */
  public gatherNode(socketId: string, nodeId: string): { room: InternalRoom; playerId: string; material: MaterialId; amount: number } | { error: string } {
    const bound = this.bindPlaying(socketId, 'recolectar');
    if ('error' in bound) return bound;
    const { room, player } = bound;
    const node = getMapContent(room.regionId).nodes.find((n) => n.id === nodeId);
    if (!node) return { error: 'Aquí no hay nada que recoger.' };
    if (Math.max(Math.abs(node.x - player.x), Math.abs(node.y - player.y)) > 1) return { error: 'Acércate un poco más.' };
    const key = `${room.regionId}:${node.id}`;
    const now = Date.now();
    if ((room.nodesBackAt?.[key] ?? 0) > now) return { error: 'Está vacío. Vuelve en unos minutos.' };
    room.nodesBackAt = { ...Object.fromEntries(Object.entries(room.nodesBackAt ?? {}).filter(([, at]) => at > now)), [key]: now + NODE_RESPAWN_MS };
    const amount = crafting.gather(player, node.kind);
    this.scheduleSave();
    return { room, playerId: player.id, material: node.kind, amount };
  }

  /** Takes one item of the bag apart: materials and a bit of gold. */
  public salvageItem(socketId: string, itemId: string): WorkshopOutcome | { error: string } {
    const bound = this.bindWorkshop(socketId);
    if ('error' in bound) return bound;
    const { room, player } = bound;
    const def = ITEMS_BY_ID[itemId];
    const owned = player.inventory?.[itemId] ?? 0;
    if (!def || !isGear(def) || owned <= 0) return { error: 'Solo se puede desguazar equipo de la mochila, no lo que llevas puesto.' };
    if (owned === 1) delete player.inventory[itemId];
    else player.inventory[itemId] = owned - 1;
    const gold = Math.floor(sellPrice(def.rarity) * CRAFT.salvageGold);
    player.gold = (player.gold ?? 0) + gold;
    const gain = crafting.salvage(player, itemId, this.highestVisitedHub(room));
    this.scheduleSave();
    return { room, ok: true, text: `Desguazas ${def.name}: ${crafting.gainText(gain)} y ${gold} monedas.` };
  }

  /** A blueprint for sale: Bruno's at the workshop, the others from the merchant of their map. */
  public buyRecipe(socketId: string, recipeId: string): WorkshopOutcome | { error: string } {
    const recipe = Object.hasOwn(RECIPES_BY_ID, recipeId) ? RECIPES_BY_ID[recipeId] : undefined;
    const source = recipe?.source;
    if (!recipe || !source || (source.type !== 'bruno' && source.type !== 'shop')) return { error: 'Ese plano no está a la venta.' };
    const bound = source.type === 'bruno' ? this.bindWorkshop(socketId) : this.bindPlaying(socketId, 'comprar');
    if ('error' in bound) return bound;
    const { room, player } = bound;
    if (source.type === 'shop' && room.regionId !== source.map) return { error: 'Ese plano no está a la venta aquí.' };
    if (player.recipes?.includes(recipe.id)) return { error: 'Ya conoces esa receta.' };
    const def = ITEMS_BY_ID[recipe.id];
    const price = CRAFT.planPrice[def.rarity];
    if ((player.gold ?? 0) < price) return { error: `No tienes suficientes monedas (cuesta ${price}).` };
    player.gold -= price;
    crafting.learn(player, crafting.emptyGain(), recipe);
    this.scheduleSave();
    return { room, ok: true, text: `Aprendes a fabricar ${def.name}.` };
  }

  /** Hub of the hardest world the group has visited. */
  private highestVisitedHub(room: InternalRoom): string {
    const tier = this.highestVisitedTier(room);
    return areaHub((room.visitedRegions ?? []).find((r) => worldInfo(r)?.tier === tier) ?? 'valderroble');
  }

  /** Worn items whose numbers changed give their owner the difference, once. */
  private migrateForge(player: PlayerState): void {
    const from = player.forgeV ?? 0;
    if (from >= FORGE_VERSION) return;
    player.forgeV = FORGE_VERSION;
    // Phase 52: exclusivos have the stats the legendarios had
    for (const id of wornIds(player)) {
      const def = ITEMS_BY_ID[id];
      if (def?.rarity !== 'exclusivo') continue;
      const now = GEAR_BASE.exclusivo;
      if (def.kind === 'weapon') player.attackMod += now.weaponAtk - OLD_EXCLUSIVO.weaponAtk;
      else if (def.kind === 'amulet') player.luckBonus = roundLuck((player.luckBonus ?? 0) + now.amuletLuck - OLD_EXCLUSIVO.amuletLuck);
      else {
        player.ac += now.armorDef - OLD_EXCLUSIVO.armorDef;
        player.maxHp += now.armorHp - OLD_EXCLUSIVO.armorHp;
      }
    }
    if (player.subclassV === 2) this.syncSubclassHp(player);
    if (from >= 2) return;
    // Phase 37: armor upgrades went from 1 to 1.5 Defensa per level
    const id = player.equippedArmorId;
    const level = id ? player.itemUpgrades?.[id] ?? 0 : 0;
    // Saves from before Phase 9 do not have the Forjador bonus yet (migrateSubclass adds it after this)
    const sub = player.subclassV === 2 ? player.subclass : null;
    if (level > 0) player.ac += forgeStat('armor', level, sub) - Math.round(level * forgeBonusMult(sub));
  }

  /** Sell one gear item from the bag for half of its Forge base cost. */
  public sellItem(
    socketId: string,
    itemId: string
  ): Answer {
    const bound = this.bindPlaying(socketId, 'vender');
    if ('error' in bound) return bound;
    const { room, player } = bound;

    const def = ITEMS_BY_ID[itemId];
    if (!def || !isGear(def)) return { error: 'Solo se puede vender equipo.' };
    const owned = player.inventory?.[itemId] ?? 0;
    if (owned <= 0) return { error: 'No tienes ese objeto en tu mochila.' };

    const price = sellPrice(def.rarity);
    player.inventory[itemId] = owned - 1;
    if (player.inventory[itemId] <= 0) delete player.inventory[itemId];
    player.gold = (player.gold ?? 0) + price;
    this.scheduleSave();
    return { room, notice: { kind: 'loot', message: `+${price} oro`, playerId: player.id } };
  }

  /** Pay off the curse of an equipped maldita item so it can be removed. */
  public liftCurse(
    socketId: string,
    slot: EquipSlot
  ): Answer {
    const bound = this.bindWorkshop(socketId);
    if ('error' in bound) return bound;
    const { room, player } = bound;

    const itemId = wornIn(player, slot);
    const def = itemId ? ITEMS_BY_ID[itemId] : undefined;
    if (!itemId || !def || def.rarity !== 'maldita') return { error: 'Ese objeto no está maldito.' };
    if ((player.cursesLifted ?? []).includes(itemId)) return { error: 'Esa maldición ya está rota.' };
    const cost = curseLiftCost(player.level ?? 1);
    if ((player.gold ?? 0) < cost) return { error: `No tienes suficientes monedas (cuesta ${cost}).` };

    player.gold -= cost;
    player.cursesLifted = [...(player.cursesLifted ?? []), itemId];
    this.scheduleSave();
    return { room };
  }

  public dropItem(
    socketId: string,
    itemId: string
  ): Answer {
    const binding = this.socketToBinding.get(socketId);
    if (!binding) return { error: 'No estás en ninguna sala.' };

    const room = this.rooms.get(binding.roomCode);
    if (!room || room.phase !== 'playing') {
      return { error: 'Solo puedes soltar objetos fuera de combate.' };
    }

    const player = room.players.find((p) => p.id === binding.playerId);
    if (!player) return { error: 'Personaje no encontrado.' };

    const owned = player.inventory?.[itemId] ?? 0;
    if (owned <= 0) return { error: 'No tienes ese objeto en tu mochila.' };

    delete player.inventory[itemId];
    this.scheduleSave();
    const def = ITEMS_BY_ID[itemId];
    return {
      room,
    };
  }

  // ---------------------------------------------------------------------------
  // Phase 19: game master panel, live and timed events (memory only, never saved)
  // ---------------------------------------------------------------------------
  private gmOf(room: InternalRoom): RoomGm {
    let g = this.gm.get(room.code);
    if (!g) {
      g = { runs: [], invaders: [], chests: [], boss: null };
      this.gm.set(room.code, g);
    }
    return g;
  }

  /** Doble oro / Doble EXP of the room (live or timed): x2 at most, never stacks. */
  private gmMults(room: InternalRoom): { gold: number; xp: number } {
    const runs = this.gm.get(room.code)?.runs ?? [];
    const now = Date.now();
    const on = (kinds: GmEventKind[]) => runs.some((r) => !r.ended && r.endsAt > now && kinds.includes(r.kind));
    return {
      gold: on(['oro', 'ambos']) ? GM_REWARD_MULT : 1,
      xp: on(['exp', 'ambos']) ? GM_REWARD_MULT : 1,
    };
  }

  private invadersHere(room: InternalRoom): RoamingMonster[] {
    return (this.gm.get(room.code)?.invaders ?? [])
      .filter((m) => m.regionId === room.regionId)
      .map(({ id, name, x, y }) => ({ id, name, x, y, invader: true }));
  }

  private gmPublic(room: InternalRoom): Pick<PublicRoomState, 'gmEvents' | 'gmUpcoming' | 'gmChests' | 'gmBoss'> {
    const g = this.gm.get(room.code);
    const now = Date.now();
    const events: GmEventPublic[] = (g?.runs ?? [])
      .filter((r) => !r.ended && r.endsAt > now)
      .map((r) => ({ id: r.id, kind: r.kind, source: r.source, label: r.label, endsAt: r.endsAt }));
    const upcoming = this.schedule
      .map((e) => ({ label: entryLabel(e), startsAt: nextStart(e, now) ?? 0 }))
      .filter((u) => u.startsAt > now)
      .sort((a, b) => a.startsAt - b.startsAt)
      .slice(0, 3);
    const boss = g?.boss && g.boss.regionId === room.regionId ? g.boss : null;
    return {
      gmEvents: events,
      gmUpcoming: upcoming,
      gmChests: (g?.chests ?? [])
        .filter((c) => c.regionId === room.regionId)
        .map(({ id, x, y, rarity }) => ({ id, x, y, rarity })),
      gmBoss: boss ? { id: boss.id, x: boss.x, y: boss.y, name: boss.name } : null,
    };
  }

  public gmCatalog(): GmCatalog {
    return {
      enemyLists: Object.entries(GM_REGION_ENEMIES)
        .map(([id, list]) => ({
          id,
          name: GM_REGION_INFO[id]?.name ?? id,
          enemies: [...new Set(list.map((e) => e.name))].filter((n) => ENEMY_TEMPLATES.has(n)),
        }))
        .filter((l) => l.enemies.length > 0),
      bosses: Object.entries(GM_REGION_BOSSES).map(([regionId, b]) => {
        const mech = BOSS_MECHANIC_BY_REGION[regionId];
        return { regionId, name: b.name, mechanic: mech ? BOSS_MECHANICS[mech]?.name ?? null : null };
      }),
      rarities: [...CHEST_RARITIES_GM],
    };
  }

  /** GM "Pelea": 1-3 chosen enemies (elite on/off) or a boss from any region, for the GM's room. */
  public gmStartFight(
    roomCode: string,
    payload: { enemies?: string[]; elite?: boolean; bossRegion?: string }
  ): { room: InternalRoom } | { error: string } {
    const room = this.rooms.get(roomCode);
    if (!room) return { error: 'Sala no encontrada.' };
    if (room.phase !== 'playing' || room.combat || room.activeInternalEvent) {
      return { error: 'El grupo está ocupado (combate o evento). Espera a que termine.' };
    }
    let started: InternalRoom | null = null;
    if (payload.bossRegion !== undefined) {
      if (typeof payload.bossRegion !== 'string' || !GM_REGION_BOSSES[payload.bossRegion]) return { error: 'Jefe desconocido.' };
      started = this.startCombatForRoom(room.code, undefined, undefined, true, false, undefined, { bossRegion: payload.bossRegion });
    } else {
      const names = Array.isArray(payload.enemies) ? payload.enemies : [];
      if (names.length < 1 || names.length > 3) return { error: 'Elige de 1 a 3 enemigos.' };
      if (!names.every((n) => typeof n === 'string' && ENEMY_TEMPLATES.has(n))) return { error: 'Enemigo desconocido.' };
      started = this.startCombatForRoom(
        room.code,
        undefined,
        undefined,
        false,
        false,
        { enemies: names, elite: Boolean(payload.elite) },
        {}
      );
    }
    if (!started) return { error: 'No se pudo iniciar la pelea.' };
    return { room: started };
  }

  /** GM "Eventos en vivo": starts one in the GM's room. Returns the banner text. */
  public gmStartLive(roomCode: string, p: GmStartEventPayload): { banner: string } | { error: string } {
    const room = this.rooms.get(roomCode);
    if (!room || room.phase === 'lobby') return { error: 'La partida no ha empezado.' };
    const kinds: GmEventKind[] = ['oro', 'exp', 'ambos', 'invasion', 'tesoro', 'jefe'];
    if (!p || !kinds.includes(p.kind)) return { error: 'Evento desconocido.' };
    const isInt = (n: unknown, min: number, max: number): n is number =>
      typeof n === 'number' && Number.isInteger(n) && n >= min && n <= max;
    if (!isInt(p.minutes, GM_EVENT_MIN_MINUTES, GM_EVENT_MAX_MINUTES)) {
      return { error: `Duración: de ${GM_EVENT_MIN_MINUTES} a ${GM_EVENT_MAX_MINUTES} minutos.` };
    }
    const g = this.gmOf(room);
    const run: GmRun = {
      id: `live:${crypto.randomUUID().slice(0, 8)}`,
      kind: p.kind,
      source: 'live',
      label: GM_EVENT_NAMES[p.kind],
      endsAt: Date.now() + p.minutes * 60_000,
      remaining: 0,
    };
    if (p.kind === 'invasion') {
      if (!isInt(p.count, 1, GM_INVASION_MAX)) return { error: `Monstruos: de 1 a ${GM_INVASION_MAX}.` };
      if (!isInt(p.elitePct, 0, GM_ELITE_PCT_MAX)) return { error: `Élite: de 0 a ${GM_ELITE_PCT_MAX}%.` };
      run.remaining = p.count;
      run.elitePct = p.elitePct;
      run.label = entryLabel({ type: 'invasion', count: p.count, elitePct: p.elitePct });
    } else if (p.kind === 'tesoro') {
      if (!isInt(p.count, 1, GM_TREASURE_MAX)) return { error: `Cofres: de 1 a ${GM_TREASURE_MAX}.` };
      if (!CHEST_RARITIES_GM.includes(p.rarity as ItemRarity)) return { error: 'Rareza desconocida.' };
      run.remaining = p.count;
      run.rarity = p.rarity;
      run.label = entryLabel({ type: 'tesoro', count: p.count, rarity: p.rarity });
    } else if (p.kind === 'jefe') {
      if (typeof p.bossRegion !== 'string' || !GM_REGION_BOSSES[p.bossRegion]) return { error: 'Jefe desconocido.' };
      if (g.runs.some((r) => r.kind === 'jefe' && !r.ended)) return { error: 'Ya hay un asalto de jefe en marcha.' };
      run.remaining = 1;
      run.bossRegion = p.bossRegion;
      run.label = `${GM_EVENT_NAMES.jefe}: ${GM_REGION_BOSSES[p.bossRegion].name}`;
    }
    g.runs.push(run);
    this.gmPlace(room, g, run);
    return { banner: `¡${run.label}! Durante ${p.minutes} min.` };
  }

  /** GM Stop button (live events only). Returns the banner text. */
  public gmStopLive(roomCode: string, id: string): { banner: string } | { error: string } {
    const room = this.rooms.get(roomCode);
    const g = room ? this.gm.get(room.code) : undefined;
    const run = g?.runs.find((r) => r.id === id && r.source === 'live' && !r.ended);
    if (!room || !g || !run) return { error: 'Ese evento ya no está activo.' };
    this.gmFinishRun(g, run);
    return { banner: `Terminó el evento: ${run.label}.` };
  }

  /** Boss assault beaten: the marker goes and the event ends at the next tick. */
  private gmEndBossRun(room: InternalRoom, runId: string): void {
    const g = this.gm.get(room.code);
    const run = g?.runs.find((r) => r.id === runId);
    if (!g || !run) return;
    run.remaining = 0;
    run.endsAt = Math.min(run.endsAt, Date.now());
    if (g.boss?.runId === runId) g.boss = null;
  }

  private gmFinishRun(g: RoomGm, run: GmRun): void {
    run.ended = true;
    g.runs = g.runs.filter((r) => r !== run);
    this.gmClearObjects(g, run.id);
  }

  private gmClearObjects(g: RoomGm, runId: string): void {
    g.invaders = g.invaders.filter((m) => m.runId !== runId);
    g.chests = g.chests.filter((c) => c.runId !== runId);
    if (g.boss?.runId === runId) g.boss = null;
  }

  /** Free walkable grass/path squares of the room's map, away from the players. */
  private gmFreeSquares(room: InternalRoom, g: RoomGm, n: number): Array<{ x: number; y: number }> {
    const map = getRegion(room.regionId);
    const taken = new Set<string>([
      ...room.players.map((p) => `${p.x},${p.y}`),
      ...this.patrolSpots(room).map((p) => `${p.x},${p.y}`),
      ...g.invaders.filter((m) => m.regionId === map.id).map((m) => `${m.x},${m.y}`),
      ...g.chests.filter((c) => c.regionId === map.id).map((c) => `${c.x},${c.y}`),
      ...this.npcSpots(room).map((n) => `${n.x},${n.y}`),
      ...(g.boss && g.boss.regionId === map.id ? [`${g.boss.x},${g.boss.y}`] : []),
    ]);
    const near: Array<{ x: number; y: number }> = [];
    const far: Array<{ x: number; y: number }> = [];
    for (let y = 1; y < map.height - 1; y++) {
      for (let x = 1; x < map.width - 1; x++) {
        const t = this.roomTileAt(room, map, x, y);
        if (!isFreeGround(map, x, y, t) || taken.has(`${x},${y}`) || findPortalAt(map, x, y)) continue;
        const d = Math.min(...room.players.map((p) => Math.abs(p.x - x) + Math.abs(p.y - y)), 99);
        (d >= 4 ? far : near).push({ x, y });
      }
    }
    const pool = far.length >= n ? far : [...far, ...near];
    const out: Array<{ x: number; y: number }> = [];
    while (out.length < n && pool.length > 0) out.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
    return out;
  }

  /** Puts an event's monsters, chests or boss on the room's current map. */
  private gmPlace(room: InternalRoom, g: RoomGm, run: GmRun): void {
    if (run.kind !== 'invasion' && run.kind !== 'tesoro' && run.kind !== 'jefe') return;
    // Phase 28: they wait outside the houses
    if (getRegion(room.regionId).interior) return;
    this.gmClearObjects(g, run.id);
    run.spawnedOn = room.regionId;
    const spots = this.gmFreeSquares(room, g, run.remaining);
    for (const pos of spots) {
      if (run.kind === 'invasion') {
        g.invaders.push({ id: crypto.randomUUID(), name: 'Invasor', ...pos, regionId: room.regionId, runId: run.id });
      } else if (run.kind === 'tesoro') {
        g.chests.push({ id: crypto.randomUUID(), ...pos, rarity: run.rarity ?? 'comun', regionId: room.regionId, runId: run.id });
      } else if (run.bossRegion) {
        g.boss = { id: run.id, ...pos, name: GM_REGION_BOSSES[run.bossRegion]?.name ?? 'Jefe', regionId: room.regionId, runId: run.id };
      }
    }
  }

  private gmTimeLabel(t: number): string {
    return new Intl.DateTimeFormat('es-ES', { timeZone: 'Europe/Madrid', hour: '2-digit', minute: '2-digit' }).format(new Date(t));
  }

  /** Every second: starts and ends timed events, ends live ones, follows the group to a new map. */
  public tickGm(now = Date.now()): Array<GmTickResult & { changed: boolean }> {
    const out: Array<GmTickResult & { changed: boolean }> = [];
    for (const room of this.rooms.values()) {
      if (room.phase === 'lobby') continue;
      const connected = room.players.some((p) => p.connected);
      let g = this.gm.get(room.code);
      if (!g && (!connected || this.schedule.length === 0)) continue;
      const banners: GmTickResult['banners'] = [];
      let changed = false;
      if (connected) {
        for (const e of this.schedule) {
          const win = activeWindow(e, now);
          if (!win) continue;
          const id = `timed:${e.id}:${win.start}`;
          g = g ?? this.gmOf(room);
          if (g.runs.some((r) => r.id === id)) continue;
          const run: GmRun = {
            id,
            kind: e.type,
            source: 'timed',
            label: entryLabel(e),
            endsAt: win.end,
            remaining: e.count ?? 0,
            ...(e.elitePct !== undefined ? { elitePct: e.elitePct } : {}),
            ...(e.rarity ? { rarity: e.rarity } : {}),
          };
          g.runs.push(run);
          banners.push({ text: `¡Evento programado: ${run.label}! Hasta las ${this.gmTimeLabel(win.end)}.`, kind: 'start' });
          changed = true;
        }
      }
      if (!g) continue;
      for (const run of [...g.runs]) {
        if (now >= run.endsAt) {
          this.gmFinishRun(g, run);
          banners.push({
            text: run.kind === 'jefe' && run.remaining === 0 ? `¡Asalto de jefe superado! ${run.label.split(': ')[1] ?? ''} ha caído.` : `Terminó el evento: ${run.label}.`,
            kind: 'end',
          });
          changed = true;
        } else if (
          (run.kind === 'invasion' || run.kind === 'tesoro' || run.kind === 'jefe') &&
          run.spawnedOn !== room.regionId &&
          run.remaining > 0 &&
          !getRegion(room.regionId).interior
        ) {
          this.gmPlace(room, g, run);
          changed = true;
        }
      }
      if (g.runs.length === 0) this.gm.delete(room.code);
      if (banners.length || changed) out.push({ code: room.code, banners, changed });
    }
    return out;
  }

  /** Phase 19: the monsters of an Invasión walk around at random. */
  public tickRoamingMonsters(): Array<{ code: string; monsters: RoamingMonster[] }> {
    const updated: Array<{ code: string; monsters: RoamingMonster[] }> = [];
    const dirs = [
      { dx: 0, dy: -1 },
      { dx: 0, dy: 1 },
      { dx: -1, dy: 0 },
      { dx: 1, dy: 0 },
    ];

    for (const room of this.rooms.values()) {
      if (room.phase !== 'playing') continue;
      const connectedCount = room.players.filter((p) => p.connected).length;
      if (connectedCount === 0) continue;

      const map = getRegion(room.regionId);
      const invaders = (this.gm.get(room.code)?.invaders ?? []).filter((m) => m.regionId === room.regionId);
      let moved = false;
      for (const m of invaders) {
        const d = dirs[Math.floor(Math.random() * dirs.length)];
        const nx = m.x + d.dx;
        const ny = m.y + d.dy;
        if (
          isFreeGround(map, nx, ny) &&
          !room.players.some((p) => p.x === nx && p.y === ny)
        ) {
          m.x = nx;
          m.y = ny;
          moved = true;
        }
      }
      if (moved) updated.push({ code: room.code, monsters: this.invadersHere(room) });
    }
    return updated;
  }

  // ---------------------------------------------------------------------------
  // Phase 29: visible enemies that patrol and chase
  // ---------------------------------------------------------------------------
  /** The patrols of the map each room is on (never saved). */
  private readonly patrols = new Map<string, { regionId: string; list: Patrol[]; calmUntil: number; fighting: string | null }>();
  /** When each beaten patrol comes back, "map:id" per room (also after leaving the map and returning). */
  private readonly patrolRest = new Map<string, Map<string, number>>();

  private patrolSpot(room: InternalRoom, p: Patrol): PatrolSpot {
    const enemies = p.auto || huntOfPatrol(p.id) || requestOfPatrol(p.id) ? p.enemies.slice(0, partyFactor(ENEMY_COUNT_BY_PARTY, room.players.length)) : p.enemies;
    return { id: p.id, x: p.x, y: p.y, enemies, ...(p.elite ? { elite: true } : {}), ...(p.mode === 'chase' ? { chasing: true } : {}) };
  }

  private patrolSpots(room: InternalRoom): PatrolSpot[] {
    return this.patrolState(room).list.filter((p) => p.out).map((p) => this.patrolSpot(room, p));
  }

  private patrolState(room: InternalRoom): { regionId: string; list: Patrol[]; calmUntil: number; fighting: string | null } {
    const had = this.patrols.get(room.code);
    if (had?.regionId === room.regionId) return had;
    const now = Date.now();
    const list: Patrol[] = [];
    const state = { regionId: room.regionId, list, calmUntil: now + PATROL_CALM_MS, fighting: null };
    this.patrols.set(room.code, state);
    this.syncRequestPatrols(room, state);
    if (!regionHasFights(room.regionId)) return state;
    const add = (id: string, route: Square[], enemies: string[], elite: boolean, auto: boolean): void => {
      const p: Patrol = { id, enemies, elite, auto, route, ...route[0], at: 0, dir: 1, mode: 'route', target: null, chased: 0, stuck: 0, nextAt: 0, blindUntil: 0, out: false };
      resetPatrol(p, now);
      list.push(p);
      p.out = this.patrolCanAppear(room, p, now, 0);
    };
    for (const def of getMapContent(room.regionId).patrols) {
      add(def.id, def.route.map(([x, y]) => ({ x, y })), def.enemies, Boolean(def.elite), false);
    }
    // Phase 32: the monsters of the hunts taken
    for (const h of HUNTS) {
      if (h.map !== room.regionId || room.side?.active[h.id] === undefined) continue;
      const map = getRegion(h.map);
      const start = this.closestStand(room, map, h.x, h.y);
      if (start) add(`${HUNT_PATROL}${h.id}`, randomRoute(start, PATROL_AUTO_ROUTE, (x, y) => this.patrolCanStand(room, map, x, y)), [h.name, ...h.friends], true, false);
    }
    for (let i = 0; i < roamingCount(room.regionId); i++) {
      const route = this.autoRoute(room);
      if (route) add(`auto:${i}`, route, ...this.autoGroup(room), true);
    }
    return state;
  }

  /** Phase 51: puts on the map the enemies of the requests that are open, and takes away those that are over. */
  private syncRequestPatrols(room: InternalRoom, state = this.patrolState(room)): void {
    const wanted = new Map<string, QuestSpawn>();
    for (const q of VILLAGER_REQUESTS) {
      if (q.map === room.regionId && requestStatus(q, room) === 'active') q.spawn?.forEach((s, i) => wanted.set(`${REQUEST_PATROL}${q.id}:${i}`, s));
    }
    const over = state.list.filter((p) => requestOfPatrol(p.id) && !wanted.has(p.id));
    if (over.length) state.list.splice(0, state.list.length, ...state.list.filter((p) => !over.includes(p)));
    const now = Date.now();
    for (const [id, s] of wanted) {
      if (state.list.some((p) => p.id === id)) continue;
      const at = this.closestStand(room, getRegion(room.regionId), s.x, s.y);
      if (!at) continue;
      const p: Patrol = { id, enemies: s.enemies, elite: false, auto: false, route: [at], ...at, at: 0, dir: 1, mode: 'route', target: null, chased: 0, stuck: 0, nextAt: 0, blindUntil: 0, out: false };
      resetPatrol(p, now);
      state.list.push(p);
      p.out = this.patrolCanAppear(room, p, now, 0);
      // Time to read what the villager says
      state.calmUntil = Math.max(state.calmUntil, now + PATROL_CALM_MS);
    }
  }

  /** The 3 enemies of a roaming group (as many as the party needs will fight) and if one is an elite. */
  private autoGroup(room: InternalRoom): [enemies: string[], elite: boolean] {
    const own = getMapContent(room.regionId).enemies;
    const tier = Math.max(1, Math.min(ELITE_CHANCE_BY_TIER.length, worldInfo(room.regionId)?.tier ?? 1));
    const elitePct = own?.pool.length && own.eliteChance !== undefined ? own.eliteChance / 100 : ELITE_CHANCE_BY_TIER[tier - 1];
    const elite = Math.random() < elitePct;
    if (own?.pool.length) return [[pickWeighted(own.pool), pickWeighted(own.pool), pickWeighted(own.pool)], elite];
    const pick = poolPicker(REGION_ENEMIES[room.regionId] ?? REGION_ENEMIES[enemyRegionFor(room.regionId)] ?? REGION_ENEMIES.valderroble);
    // A mini-boss leads its patrol
    const group = [pick(), pick(), pick()].sort((a, b) => Number(b.miniBoss ?? false) - Number(a.miniBoss ?? false));
    return [group.map((e) => e.name), elite];
  }

  /** The closest square to (x, y) where a creature can stand. */
  private closestStand(room: InternalRoom, map: RegionMap, x: number, y: number): Square | null {
    for (let r = 0; r <= 12; r++) {
      const at = ringAround(x, y, r).find((s) => this.patrolCanStand(room, map, s.x, s.y));
      if (at) return at;
    }
    return null;
  }

  /** A short route away from the players, the start of the map and the other patrols. */
  private autoRoute(room: InternalRoom): Square[] | null {
    const map = getRegion(room.regionId);
    const near = [map.spawn, ...room.players, ...(this.patrols.get(room.code)?.list ?? [])];
    const clear = PATROL_SIGHT * 2;
    const starts: Square[] = [];
    for (let y = 1; y < map.height - 1; y++) {
      for (let x = 1; x < map.width - 1; x++) {
        if (near.every((o) => Math.abs(o.x - x) + Math.abs(o.y - y) >= clear) && this.patrolCanStand(room, map, x, y)) starts.push({ x, y });
      }
    }
    const start = starts[Math.floor(Math.random() * starts.length)];
    return start ? randomRoute(start, PATROL_AUTO_ROUTE, (x, y) => this.patrolCanStand(room, map, x, y)) : null;
  }

  /** Its rest is over, its place is free and no player is within `gap` squares of it. */
  private patrolCanAppear(room: InternalRoom, p: Patrol, now: number, gap: number): boolean {
    const [start] = p.route;
    const hunt = huntOfPatrol(p.id);
    if (hunt && room.side?.active[hunt.id] === undefined) return false;
    if (now < (this.patrolRest.get(room.code)?.get(`${room.regionId}:${p.id}`) ?? 0)) return false;
    return (
      this.patrolCanStand(room, getRegion(room.regionId), start.x, start.y) &&
      !room.players.some((o) => Math.max(Math.abs(o.x - start.x), Math.abs(o.y - start.y)) <= gap)
    );
  }

  private restPatrol(room: InternalRoom, id: string, until: number): void {
    const rest = this.patrolRest.get(room.code) ?? new Map<string, number>();
    rest.set(`${room.regionId}:${id}`, until);
    this.patrolRest.set(room.code, rest);
  }

  /** Every PATROL_TICK_MS: what moved in each room, and who was caught. */
  public tickPatrols(now = Date.now()): Array<{ code: string; regionId: string; patrols: PatrolSpot[]; caught?: { patrolId: string; playerName: string } }> {
    const out: ReturnType<RoomManager['tickPatrols']> = [];
    for (const memory of [this.patrols, this.patrolRest]) for (const code of memory.keys()) if (!this.rooms.has(code)) memory.delete(code);
    for (const room of this.rooms.values()) {
      if (room.phase === 'lobby') continue;
      const state = this.patrolState(room);
      if (state.list.length === 0) continue;
      if (room.phase !== 'playing' || room.activeInternalEvent || !room.players.some((p) => p.connected)) {
        state.calmUntil = now + PATROL_CALM_MS;
        // The 3 minutes count from the end of the fight
        if (state.fighting) this.restPatrol(room, state.fighting, now + (requestOfPatrol(state.fighting) ? QUEST_RESPAWN_MS : PATROL_RESPAWN_MS));
        continue;
      }
      state.fighting = null;

      const map = getRegion(room.regionId);
      const calm = now < state.calmUntil;
      const prey: Prey[] = [];
      const taken = new Set(this.npcSpots(room).map((n) => `${n.x},${n.y}`));
      for (const p of room.players) {
        if (!p.connected) continue;
        if (calm || now - (this.lastMoveAt.get(p.id) ?? 0) > PATROL_IDLE_MS) taken.add(`${p.x},${p.y}`);
        else if (!inSafeZone(map, p.x, p.y)) prey.push({ id: p.id, x: p.x, y: p.y, hidden: this.inTallGrass(map, p.x, p.y) });
      }
      const blocksSight = (x: number, y: number): boolean => isRock(this.roomTileAt(room, map, x, y)) || decorBlocked(map).has(`${x},${y}`);
      const moved: PatrolSpot[] = [];
      let caught: { patrolId: string; playerName: string } | undefined;
      for (const p of state.list) {
        if (!p.out) {
          if (!this.patrolCanAppear(room, p, now, PATROL_SIGHT)) continue;
          if (p.auto) {
            p.route = this.autoRoute(room) ?? p.route;
            [p.enemies, p.elite] = this.autoGroup(room);
          }
          resetPatrol(p, now);
          p.out = true;
          moved.push(this.patrolSpot(room, p));
          continue;
        }
        const free = (x: number, y: number): boolean =>
          this.patrolCanStand(room, map, x, y) && !taken.has(`${x},${y}`) && !state.list.some((o) => o !== p && o.out && o.x === x && o.y === y);
        const step = tickPatrol(p, { now, free, blocksSight, prey });
        if (step.changed) moved.push(this.patrolSpot(room, p));
        if (step.touched) {
          caught = { patrolId: p.id, playerName: room.players.find((o) => o.id === step.touched)?.name ?? '' };
          break;
        }
      }
      if (moved.length) out.push({ code: room.code, regionId: map.id, patrols: moved, ...(caught ? { caught } : {}) });
    }
    return out;
  }

  private inTallGrass(map: RegionMap, x: number, y: number): boolean {
    return Boolean(map.decor?.some((d) => d.id === HIDING_DECOR && d.x === x && d.y === y));
  }

  /** A patrol and a player are on the same square. */
  public startPatrolFight(roomCode: string, patrolId: string): { room: InternalRoom; leader: string } | null {
    const before = this.rooms.get(roomCode);
    const state = before && this.patrolState(before);
    const patrol = state?.list.find((p) => p.id === patrolId && p.out);
    if (!before || !state || !patrol) return null;
    const { enemies, elite } = this.patrolSpot(before, patrol);
    const room = this.startCombatForRoom(roomCode, undefined, undefined, false, false, { enemies, elite, patrol: true, hunt: huntOfPatrol(patrol.id), quest: Boolean(requestOfPatrol(patrol.id)) });
    if (!room) return null;
    patrol.out = false;
    state.fighting = patrol.id;
    this.restPatrol(room, patrol.id, Date.now() + PATROL_RESPAWN_MS);
    return { room, leader: enemies[0] };
  }

  // ---------------------------------------------------------------------------
  // Phase 28: villagers
  // ---------------------------------------------------------------------------
  /** Where the villagers of a room are (never saved: they start again at their place). */
  private readonly npcs = new Map<string, { regionId: string; spots: NpcOnMap[] }>();

  private npcSpots(room: InternalRoom): NpcSpot[] {
    return this.npcState(room).map(({ id, x, y }) => ({ id, x, y }));
  }

  private npcState(room: InternalRoom): NpcOnMap[] {
    const had = this.npcs.get(room.code);
    if (had?.regionId === room.regionId) return had.spots;
    const spots: NpcOnMap[] = [];
    this.npcs.set(room.code, { regionId: room.regionId, spots });
    this.placeNpcs(room, spots);
    return spots;
  }

  /** Every villager that has to be on the map and is not there yet. */
  private placeNpcs(room: InternalRoom, spots: NpcOnMap[]): void {
    const map = getRegion(room.regionId);
    const taken = new Set([...room.players, ...spots].map((p) => `${p.x},${p.y}`));
    for (const def of getMapContent(map.id).npcs) {
      if (spots.some((s) => s.id === def.id) || !npcIsHere(def.id, room.side?.done ?? [])) continue;
      // The group may have arrived on its place: the closest free square, or it comes back later
      for (let r = 0; r <= 4; r++) {
        const at = ringAround(def.x, def.y, r).find((s) => !taken.has(`${s.x},${s.y}`) && (r === 0 ? this.roomWalkable(room, map, s.x, s.y) && this.roomTileAt(room, map, s.x, s.y) !== 'lava' : this.npcCanStand(room, map, s.x, s.y)));
        if (!at) continue;
        taken.add(`${at.x},${at.y}`);
        spots.push({ id: def.id, ...at, waitUntil: 0, near: false });
        break;
      }
    }
  }

  /** Phase 51: a survivor that is free walks to the camp, or to the way it came in by. */
  private sendHome(room: InternalRoom, who: Survivor): void {
    const map = getRegion(room.regionId);
    const spot = who.floor === map.id ? this.npcState(room).find((n) => n.id === trappedNpc(who)) : undefined;
    if (!spot) return;
    const to = map.id === CAMP_MAP ? who.camp : map.spawn;
    const from = new Map<string, { x: number; y: number } | null>([[`${spot.x},${spot.y}`, null]]);
    const queue: Array<{ x: number; y: number }> = [{ x: spot.x, y: spot.y }];
    let end = queue[0];
    for (let i = 0; i < queue.length; i++) {
      const at = queue[i];
      const far = Math.abs(at.x - to.x) + Math.abs(at.y - to.y);
      if (far < Math.abs(end.x - to.x) + Math.abs(end.y - to.y)) end = at;
      if (far === 0) break;
      for (const s of ringAround(at.x, at.y, 1)) {
        const key = `${s.x},${s.y}`;
        if (from.has(key) || !this.roomWalkable(room, map, s.x, s.y) || findPortalAt(map, s.x, s.y)) continue;
        from.set(key, at);
        queue.push(s);
      }
    }
    const way: Array<{ x: number; y: number }> = [];
    for (let at: { x: number; y: number } | null | undefined = end; at; at = from.get(`${at.x},${at.y}`)) way.unshift(at);
    spot.way = way.slice(1);
  }

  /** Plain ground without a trigger: villagers never stand on doors, fights, events or signs. */
  private npcCanStand(room: InternalRoom, map: RegionMap, x: number, y: number): boolean {
    return (
      this.roomWalkable(room, map, x, y) &&
      isOpenGround(this.roomTileAt(room, map, x, y)) &&
      !findPortalAt(map, x, y) &&
      !getMapContent(map.id).triggers.some((t) => t.x === x && t.y === y)
    );
  }

  /** Phase 35: patrols stay out of the safe zones of the map. */
  private patrolCanStand(room: InternalRoom, map: RegionMap, x: number, y: number): boolean {
    return !inSafeZone(map, x, y) && this.npcCanStand(room, map, x, y);
  }

  /** Slow walk inside their area, around players and each other; they wait a moment for whoever stops next to them. */
  public tickNpcs(now = Date.now()): Array<{ code: string; regionId: string; npcs: NpcSpot[]; changed?: InternalRoom }> {
    const out: Array<{ code: string; regionId: string; npcs: NpcSpot[]; changed?: InternalRoom }> = [];
    for (const code of this.npcs.keys()) if (!this.rooms.has(code)) this.npcs.delete(code);
    for (const room of this.rooms.values()) {
      if (room.phase !== 'playing' || !room.players.some((p) => p.connected)) continue;
      const map = getRegion(room.regionId);
      if (!map.npcs?.length) continue;
      const spots = this.npcState(room);
      let moved = false;
      // Phase 51: the freed survivors: gone when they arrive or nobody sees them any more
      const gone = spots.filter((n) => n.way && (n.way.length === 0 || !room.players.some((p) => Math.max(Math.abs(p.x - n.x), Math.abs(p.y - n.y)) <= NPC_OUT_OF_SIGHT)));
      if (gone.length) {
        spots.splice(0, spots.length, ...spots.filter((n) => !gone.includes(n)));
        this.placeNpcs(room, spots);
      }
      for (const n of spots) {
        if (n.way) {
          Object.assign(n, n.way.shift());
          moved = true;
          continue;
        }
        const def = map.npcs.find((d) => d.id === n.id);
        if (!def) continue;
        const near = room.players.some((p) => p.connected && isNextTo(p, n));
        if (near && !n.near) n.waitUntil = Math.max(n.waitUntil, now + NPC_WAIT_NEAR_MS);
        n.near = near;
        if (near && now < n.waitUntil) continue;
        const free = (x: number, y: number): boolean =>
          !room.players.some((p) => p.x === x && p.y === y) && !spots.some((o) => o !== n && o.x === x && o.y === y) && !this.patrolSpots(room).some((o) => o.x === x && o.y === y);
        const area = def.area ?? { x: def.x, y: def.y, w: 1, h: 1 };
        const inside = (x: number, y: number): boolean => x >= area.x && y >= area.y && x < area.x + area.w && y < area.y + area.h;
        if (!inside(n.x, n.y)) {
          // It had to start next to its place: goes back as soon as that is free
          if (!free(def.x, def.y)) continue;
          n.x = def.x;
          n.y = def.y;
          moved = true;
          continue;
        }
        if (!def.area || Math.random() >= NPC_STEP_CHANCE) continue;
        const options = ringAround(n.x, n.y, 1).filter((s) => inside(s.x, s.y) && this.npcCanStand(room, map, s.x, s.y) && free(s.x, s.y));
        const to = options[Math.floor(Math.random() * options.length)];
        if (!to) continue;
        n.x = to.x;
        n.y = to.y;
        moved = true;
      }
      if (moved || gone.length) out.push({ code: room.code, regionId: map.id, npcs: this.npcSpots(room), ...(gone.length ? { changed: room } : {}) });
    }
    return out;
  }

  /** The villager and the player who talks to it, when they are close enough. */
  private npcFor(
    socketId: string,
    npcId: string,
    range: number
  ): { room: InternalRoom; player: PlayerState; npc: MapNpc; spot: { x: number; y: number; waitUntil: number } } | { error: string } {
    const bound = this.bindPlaying(socketId, 'hablar');
    if ('error' in bound) return bound;
    const spot = this.npcState(bound.room).find((n) => n.id === npcId);
    const npc = getMapContent(bound.room.regionId).npcs.find((n) => n.id === npcId);
    if (!spot || !npc) return { error: 'Aquí no hay nadie con quien hablar.' };
    if (Math.max(Math.abs(spot.x - bound.player.x), Math.abs(spot.y - bound.player.y)) > range) return { error: `Acércate a ${npc.name}.` };
    return { ...bound, npc, spot };
  }

  public talkToNpc(socketId: string, npcId: string): { payload: NpcDialoguePayload; changed?: InternalRoom } | { story: true } | { error: string } {
    const found = this.npcFor(socketId, npcId, 1);
    if ('error' in found) return found;
    const { room, player, npc, spot } = found;
    if (this.inCutscene(room)) return { error: 'Espera a que termine la escena.' };
    spot.waitUntil = Date.now() + NPC_WAIT_TALK_MS;
    const emoji = npcEmoji(npc);
    const now = storyNow(room);
    const o = now?.step.objective;
    // Phase 31: the current step of the main story is this conversation: its scene is for the whole group
    if (now && o?.type === 'talk' && o.npc === npc.id && o.map === room.regionId) {
      this.finishStoryStep(room, now.step);
      this.advanceStory(room);
      return { story: true };
    }
    // Phase 32: a request, the hunt board... or, if not, the guide of the chapter says what comes next
    const side = npc.role === 'caza' ? this.readHuntBoard(room) : this.talkRequest(room, player, npc.id);
    // The guide of the chapter also says it while its own request waits
    if (side && !side.changed && now?.chapter.guide === npc.id) side.lines.push({ text: now.step.guide });
    const said = side?.lines ?? (now && now.chapter.guide === npc.id && room.story?.done.length ? [{ text: now.step.guide }] : npc.lines);
    const lines: DialogueLine[] = said.map((l) => ({ ...l, speaker: l.speaker ?? npc.name, emoji: l.emoji ?? emoji }));
    const payload: NpcDialoguePayload = { npcId, name: npc.name, pic: npc.pic, lines, ...(npc.role ? { role: npc.role } : {}) };
    if (npc.role === 'tabernero') {
      lines.push({ speaker: npc.name, emoji, text: this.rumour(room) });
    } else if (npc.role === 'sanador') {
      payload.cost = healerCost(player.level ?? 1);
      if (player.hp >= player.maxHp) payload.unavailable = 'Ya tienes la Vida al máximo.';
    } else if (npc.role === 'maestro') {
      payload.cost = respecCost(player.level ?? 1);
      if (Object.keys(player.talents ?? {}).length === 0) payload.unavailable = 'No has gastado puntos de talento.';
    }
    if (payload.cost && !payload.unavailable && (player.gold ?? 0) < payload.cost) payload.unavailable = `Te faltan ${payload.cost - (player.gold ?? 0)} monedas.`;
    return { payload, ...(side?.changed ? { changed: room } : {}) };
  }

  /** Tabernero: where the main quest goes next. */
  private rumour(room: InternalRoom): string {
    const story = storyNow(room);
    if (story) return story.locked ? `Dicen que el camino a ${REGIONS[story.map]?.name ?? 'otro reino'} aún está cerrado.` : `Yo que vosotros... ${story.line}. Mirad en: ${REGIONS[story.map]?.name ?? ''}.`;
    const hub = areaHub(room.regionId);
    const key = AREA_KEYS[hub];
    const bossKey = BOSS_KEY_BY_REGION[hub];
    const beaten = Boolean(bossKey && (room.bossKeys ?? []).includes(bossKey.id));
    if (key && !beaten) {
      const next = key.pieces.find((p) => !(room.keyPieces ?? []).includes(p.id));
      return next
        ? `Dicen que la ${key.name} se partió en ${key.pieces.length}. Para el siguiente trozo: ${next.step}.`
        : `Ya tienes la ${key.name}. El jefe os espera en el ${getRegion(key.gateArea).name}.`;
    }
    if (bossKey && !beaten) return 'Dicen que con 2 llaves de monstruo se puede retar al jefe de este reino.';
    return bossKey ? `Dicen que la ${bossKey.label} abre un lugar escondido.` : 'Hoy no hay rumores nuevos.';
  }

  // Phase 31: main story -----------------------------------------------------

  /** Beats waiting to be sent to each room. */
  private readonly storyBeats = new Map<string, StoryBeat[]>();

  private pushBeat(room: InternalRoom, beat: StoryBeat): void {
    this.storyBeats.set(room.code, [...(this.storyBeats.get(room.code) ?? []), beat]);
  }

  /** Title card and first scene of a chapter, once per room. */
  private startChapter(room: InternalRoom): void {
    room.story = room.story ?? { started: [], done: [], fights: 0 };
    const chapter = storyNow(room)?.chapter;
    if (!chapter || room.story.started.includes(chapter.id)) return;
    room.story.started.push(chapter.id);
    this.pushBeat(room, { kind: 'chapter', number: chapter.number, title: chapter.title, teaser: chapter.teaser });
    this.pushBeat(room, { kind: 'scene', lines: chapter.intro });
    this.scheduleSave();
  }

  /**
   * EXP, gold and an item for each player that was not paid `id` yet (in this room or another): what each one got.
   * `extra` gives something more and says what.
   */
  private payQuest(
    room: InternalRoom,
    id: string,
    list: 'storyDone' | 'sideDone',
    xp: number,
    reward: Partial<SideReward> = {},
    extra?: (p: PlayerState) => { text?: string; gold?: number }
  ): Record<string, string> {
    const cut = this.overlevelFactor(room);
    const gains: Record<string, string> = {};
    // It can be several levels: nobody is behind just because a friend was paid first
    const catchup = new Map(room.players.map((p) => [p.id, party.catchupMult(p, room.players)]));
    for (const p of room.players) {
      const paid = (p[list] = p[list] ?? []);
      if (paid.includes(id)) continue;
      paid.push(id);
      const got = [`+${this.grantXp(p, xp, room, cut, catchup.get(p.id)).gained} EXP`];
      let gold = reward.gold ? this.cutGold(room, reward.gold) : 0;
      if (reward.item) {
        const name = ITEMS_BY_ID[reward.item]?.name ?? reward.item;
        if (this.addItemToInventory(p, reward.item)) got.push(name);
        else gold += this.cutGold(room, 25);
      }
      if (reward.mats) {
        const gain = crafting.emptyGain();
        for (const [mat, n] of materialEntries(reward.mats)) crafting.give(p, gain, mat, n);
        got.push(crafting.gainText(gain));
      }
      const more = extra?.(p);
      if (more?.text) got.push(more.text);
      // Phase 37: some quests teach a recipe
      const plan = crafting.gainText(crafting.questGain(p));
      if (plan) got.push(plan);
      gold += more?.gold ?? 0;
      if (gold > 0) {
        p.gold = (p.gold ?? 0) + gold;
        got.push(`+${gold} oro`);
      }
      gains[p.id] = got.join(' · ');
    }
    return gains;
  }

  // Phase 32: side quests ----------------------------------------------------

  /** Where the lost things are: the map may have changed since the code was written. */
  private readonly lostSpots = new Map(
    VILLAGER_REQUESTS.flatMap((q) => (q.goal.type === 'find' ? [[q.id, { map: q.goal.map, ...reachableSquare(q.goal.map, q.goal.x, q.goal.y) }] as const] : []))
  );

  private sideSpots(room: InternalRoom): SideSpot[] {
    const side = room.side ?? emptySide();
    const out: SideSpot[] = [];
    for (const [id, at] of this.lostSpots) if (at.map === room.regionId && side.active[id] === 0) out.push({ id, kind: 'lost', x: at.x, y: at.y });
    for (const c of getMapContent(room.regionId).collectibles) {
      if (!side.found.includes(`${room.regionId}:${c.id}`)) out.push({ id: c.id, kind: 'collectible', x: c.x, y: c.y });
    }
    return out;
  }

  private publicSide(room: InternalRoom): PublicSide {
    const side = room.side ?? emptySide();
    const sets: PublicSide['sets'] = {};
    for (const map of Object.keys(COLLECTIBLE_SETS)) {
      const all = getMapContent(map).collectibles;
      if (all.length) sets[map] = { found: all.filter((c) => side.found.includes(`${map}:${c.id}`)).length, total: all.length };
    }
    return { ...side, spots: this.sideSpots(room), sets };
  }

  /** The end of a request, a hunt or a set: everybody is paid and sees it. */
  private finishSide(room: InternalRoom, id: string, title: string, xp: number, reward: SideReward, extra?: (p: PlayerState) => { text?: string; gold?: number }): void {
    const side = (room.side = room.side ?? emptySide());
    if (side.done.includes(id)) return;
    side.done.push(id);
    delete side.active[id];
    const gains = this.payQuest(room, id, 'sideDone', xp, reward, extra);
    this.pushBeat(room, { kind: 'done', text: title, gains, side: true });
    this.roomNotices.push({ code: room.code, kind: 'reward', message: `Misión completada: ${title}` });
    // Phase 51: who was trapped walks away, and the stairs may open
    const who = SURVIVORS.find((s) => s.id === id);
    if (who) {
      this.sendHome(room, who);
      this.tryOpenStairs(room, who.floor);
    }
    this.scheduleSave();
  }

  /** What a villager says about its request, if it has one to give, to wait for or to end. */
  private talkRequest(room: InternalRoom, player: PlayerState, npcId: string): { lines: DialogueLine[]; changed: boolean } | null {
    const side = (room.side = room.side ?? emptySide());
    const say = (texts: string[], changed: boolean) => ({ lines: texts.map((text) => ({ text })), changed });
    let waiting: VillagerRequest | null = null;
    for (const q of VILLAGER_REQUESTS) {
      const status = requestStatus(q, room);
      const end = requestEnd(q);
      if (status === 'ready' && end.npc === npcId && end.map === room.regionId) {
        if (q.goal.type === 'bring') {
          const { item } = q.goal;
          const have = player.inventory?.[item] ?? 0;
          // A friend carries it
          if (have <= 0) {
            waiting = q;
            continue;
          }
          if (have === 1) delete player.inventory[item];
          else player.inventory[item] = have - 1;
        }
        this.finishSide(room, q.id, q.title, XP_REWARD.request(this.worldLevel(room)), q.reward);
        return say(q.thanks, true);
      }
      if (q.giver !== npcId || q.map !== room.regionId) continue;
      if (status === 'new') {
        side.active[q.id] = 0;
        this.syncRequestPatrols(room);
        this.scheduleSave();
        return say(q.ask, true);
      }
      if (status !== 'done' && status !== 'locked') waiting = q;
    }
    return waiting && say([waiting.waiting], false);
  }

  /** The hunt board: reading it takes every hunt of that board. */
  private readHuntBoard(room: InternalRoom): { lines: DialogueLine[]; changed: boolean } {
    const side = (room.side = room.side ?? emptySide());
    let changed = false;
    const lines = HUNTS.filter((h) => h.board === room.regionId).map((h): DialogueLine => {
      const look = { speaker: h.name, emoji: h.emoji, art: enemyArt(h.name) };
      if (side.done.includes(h.id)) return { ...look, text: `${h.name}: ¡CAZADO! Todos os dan las gracias.` };
      if (side.active[h.id] === undefined) {
        side.active[h.id] = 0;
        changed = true;
      }
      return { ...look, text: `${h.poster} Recompensa para cada uno: ${rewardText(h.reward)} y un pergamino.` };
    });
    if (changed) {
      this.scheduleSave();
    }
    return { lines, changed };
  }

  /** A won fight: enemies of the requests taken, and hunts. */
  private noteSideFight(room: InternalRoom, enemies: CombatEnemy[]): void {
    const side = room.side;
    if (!side) return;
    const beaten = enemies.filter((e) => !e.summoned);
    for (const q of VILLAGER_REQUESTS) {
      const had = side.active[q.id];
      if (q.goal.type !== 'kill' || had === undefined || had >= q.goal.count) continue;
      const { enemy, count } = q.goal;
      const now = Math.min(count, had + beaten.filter((e) => enemyArt(e.name).id === enemyArt(enemy).id).length);
      side.active[q.id] = now;
    }
    // Phase 51: the group that kept a survivor from leaving
    const guarded = requestOfPatrol(this.patrolState(room).fighting ?? '');
    if (guarded?.goal.type === 'guards' && side.active[guarded.id] !== undefined) {
      const who = SURVIVORS.find((s) => s.id === guarded.id);
      if (who) this.pushBeat(room, { kind: 'scene', lines: guarded.thanks.map((text) => ({ speaker: who.name, emoji: who.emoji, art: { type: 'npcs', id: who.pic }, text })) });
      this.finishSide(room, guarded.id, guarded.title, XP_REWARD.request(this.worldLevel(room)), guarded.reward);
    }
    this.syncRequestPatrols(room);
    const hunt = HUNTS.find((h) => beaten.some((e) => e.huntOf === h.id));
    if (!hunt) return;
    // Its own drop: a skill scroll, or gold for who knows them all
    this.finishSide(room, hunt.id, `Caza: ${hunt.name}`, XP_REWARD.hunt(this.worldLevel(room)), hunt.reward, (p) => {
      const scroll = this.giveScroll(room, p);
      return scroll ? { text: scroll.itemName } : { gold: this.cutGold(room, hunt.reward.gold) };
    });
  }

  /** A lost thing or a collectible under the player. */
  private trySidePickUp(room: InternalRoom, player: PlayerState, x: number, y: number): string | null {
    const map = room.regionId;
    const spot = this.sideSpots(room).find((s) => s.x === x && s.y === y);
    if (!spot) return null;
    const side = (room.side = room.side ?? emptySide());
    if (spot.kind === 'lost') {
      side.active[spot.id] = 1;
      const q = VILLAGER_REQUESTS.find((r) => r.id === spot.id)!;
      return q.goal.type === 'find' ? `${player.name} encuentra: ${q.goal.thing.name}` : null;
    }
    const set = COLLECTIBLE_SETS[map];
    side.found.push(`${map}:${spot.id}`);
    const { found, total } = this.publicSide(room).sets[map];
    if (found >= total) this.finishSide(room, set.id, `Colección: ${set.name}`, XP_REWARD.collectibleSet(this.worldLevel(room)), set.reward);
    return `${player.name} encuentra: ${set.thing.name} (${found}/${total})`;
  }

  /** Pays a step to every player (each character only once, even in another room) and queues its scene. */
  private finishStoryStep(room: InternalRoom, step: StoryStep): void {
    const story = room.story ?? { started: [], done: [], fights: 0 };
    room.story = story;
    if (story.done.includes(step.id)) return;
    const gains = step.quiet ? {} : this.payQuest(room, step.id, 'storyDone', XP_REWARD.mainQuest(this.worldLevel(room)), step.reward);
    story.done.push(step.id);
    story.fights = 0;
    const seal = step.gives ? STORY_ITEMS[step.gives] : undefined;
    if (step.scene) this.pushBeat(room, { kind: 'scene', lines: step.scene });
    this.scheduleSave();
    if (step.quiet) return;
    this.pushBeat(room, { kind: 'done', text: `${step.text}${seal ? `. Conseguís: ${seal.name}` : ''}`, gains });
    this.roomNotices.push({ code: room.code, kind: 'reward', message: `Misión principal: ${step.text}. ¡Hecho!` });
    this.scheduleSave();
  }

  /** Closes the steps that are already done (captains and pieces count in any order) and opens the next chapter. */
  private advanceStory(room: InternalRoom): void {
    this.startChapter(room);
    const story = room.story!;
    story.done.push(...skippedSteps(story.done));
    for (let now = storyNow(room); now; now = storyNow(room)) {
      const done = storyStepDone(now.step, {
        story,
        keyPieces: room.keyPieces ?? [],
        bossKeys: room.bossKeys ?? [],
        openStairs: room.openStairs ?? [],
        floorsBeaten: room.floorsBeaten ?? [],
        sideDone: room.side?.done ?? [],
        secretSpotsFound: room.secretSpotsFound ?? [],
        visitedRegions: room.visitedRegions ?? [],
        hasItem: (id) => room.players.some((p) => (p.inventory?.[id] ?? 0) > 0),
      });
      if (!done) break;
      this.finishStoryStep(room, now.step);
      this.startChapter(room);
    }
  }

  /** Phase 45: rooms watching a cutscene: until when at most, and who has not finished it. */
  private readonly cutscenes = new Map<string, { until: number; waiting: Set<string> }>();

  /** Somebody of the group steps on the zone of a cutscene of the current step. */
  private startCutscene(room: InternalRoom): void {
    const story = room.story;
    const step = storyNow(room)?.step.id;
    const scene = CUTSCENES.find((s) => s.step === step && s.map === room.regionId && !story?.seen?.includes(s.id));
    if (!scene || !story) return;
    const { x, y, w, h } = scene.zone;
    if (!room.players.some((p) => p.connected && p.x >= x && p.x < x + w && p.y >= y && p.y < y + h)) return;
    story.seen = [...(story.seen ?? []), scene.id];
    this.cutscenes.set(room.code, { until: Date.now() + CUTSCENE_MAX_MS, waiting: new Set(room.players.filter((p) => p.connected).map((p) => p.id)) });
    this.pushBeat(room, { kind: 'cutscene', id: scene.id });
    this.scheduleSave();
  }

  /** Nobody moves while someone of the group still watches. */
  private inCutscene(room: InternalRoom): boolean {
    const scene = this.cutscenes.get(room.code);
    return Boolean(scene && Date.now() < scene.until && room.players.some((p) => p.connected && scene.waiting.has(p.id)));
  }

  /** True when the player can move again right away: nobody is left watching. */
  public cutsceneSeen(socketId: string): boolean {
    const bound = this.playerOf(socketId);
    if ('error' in bound) return true;
    this.cutscenes.get(bound.room.code)?.waiting.delete(bound.player.id);
    return !this.inCutscene(bound.room);
  }

  /** Rooms whose cutscene has just ended for everybody. */
  public drainCutscenes(): string[] {
    const over = [...this.cutscenes.keys()].filter((code) => {
      const room = this.rooms.get(code);
      return !room || !this.inCutscene(room);
    });
    for (const code of over) this.cutscenes.delete(code);
    return over;
  }

  /** A won fight for a step that asks for some of them. */
  private noteStoryFight(room: InternalRoom): void {
    const o = storyNow(room)?.step.objective;
    if (room.story && o?.type === 'fight' && o.map === room.regionId) room.story.fights += 1;
  }

  /** Checks the story of every room that is exploring. Returns what has to be shown now. */
  public tickStory(): Array<{ code: string; beats: StoryBeat[] }> {
    for (const room of this.rooms.values()) {
      if (room.phase === 'playing' && room.players.some((p) => p.connected)) {
        this.advanceStory(room);
        this.startCutscene(room);
      }
    }
    const out = [...this.storyBeats].map(([code, beats]) => ({ code, beats }));
    this.storyBeats.clear();
    return out;
  }

  /** Sanador: full heal for gold, only for who pays. */
  public healAtNpc(socketId: string, npcId: string): Answer {
    const found = this.npcFor(socketId, npcId, NPC_SERVICE_RANGE);
    if ('error' in found) return found;
    const { room, player, npc } = found;
    if (npc.role !== 'sanador') return { error: `${npc.name} no sabe curar.` };
    if (player.hp >= player.maxHp) return { error: 'Ya tienes la Vida al máximo.' };
    const cost = healerCost(player.level ?? 1);
    if ((player.gold ?? 0) < cost) return { error: `Curarte cuesta ${cost} monedas.` };
    player.gold = (player.gold ?? 0) - cost;
    player.hp = player.maxHp;
    this.scheduleSave();
    return { room };
  }

  /** Phase 8: give items to any player in the room (quantity, full bag and disconnected checks). */
  public giveItem(
    socketId: string,
    itemId: string,
    targetPlayerId: string,
    rawQty = 1
  ): { room: InternalRoom; notice: LogEntry; receiverId: string; gift: GiftReceivedPayload } | { error: string } {
    const binding = this.socketToBinding.get(socketId);
    if (!binding) return { error: 'No estás en ninguna sala.' };

    const room = this.rooms.get(binding.roomCode);
    if (!room || room.phase !== 'playing') {
      return { error: 'Solo puedes regalar objetos fuera de combate.' };
    }

    const sender = room.players.find((p) => p.id === binding.playerId);
    const receiver = room.players.find((p) => p.id === targetPlayerId && p.id !== binding.playerId);
    if (!sender || !receiver) return { error: 'Jugador destino no encontrado.' };
    if (!receiver.connected) return { error: `${receiver.name} está desconectado.` };

    // Phase 37: materials take no bag slots
    const mat = materialOfItem(itemId);
    if (mat) {
      const have = sender.materials?.[mat.id] ?? 0;
      const n = Math.floor(Number(rawQty));
      if (!Number.isFinite(n) || n < 1) return { error: 'Cantidad no válida.' };
      if (n > have) return { error: `Solo tienes ${have}.` };
      crafting.take(sender, { [mat.id]: n });
      crafting.give(receiver, crafting.emptyGain(), mat.id, n);
      this.scheduleSave();
      return {
        room,
        notice: { kind: 'party', message: `${sender.name} regala ${n} ${mat.name} a ${receiver.name}` },
        receiverId: receiver.id,
        gift: { fromName: sender.name, itemId, itemName: mat.name, qty: n },
      };
    }

    const def = ITEMS_BY_ID[itemId];
    const owned = sender.inventory?.[itemId] ?? 0;
    if (owned <= 0) return { error: 'No tienes ese objeto en tu mochila.' };
    const qty = Math.floor(Number(rawQty));
    if (!Number.isFinite(qty) || qty < 1) return { error: 'Cantidad no válida.' };
    if (qty > owned) return { error: `Solo tienes ${owned}.` };

    if (!this.addItemToInventory(receiver, itemId)) {
      return { error: `La mochila de ${receiver.name} (${MAX_INVENTORY_SLOTS}/${MAX_INVENTORY_SLOTS}) está llena.` };
    }
    // Same stack from here on: the rest always fits
    receiver.inventory[itemId] += qty - 1;

    // Forge levels do not travel with the item
    sender.inventory[itemId] = owned - qty;
    if (sender.inventory[itemId] <= 0) delete sender.inventory[itemId];

    this.scheduleSave();
    const name = def?.name ?? itemId;
    const label = qty > 1 ? `${qty}x ${name}` : name;
    return {
      room,
      notice: { kind: 'party', message: `${sender.name} regala ${label} a ${receiver.name}` },
      receiverId: receiver.id,
      gift: { fromName: sender.name, itemId, itemName: name, qty },
    };
  }

  /** Phase 8: give gold (whole number, above 0, not more than owned). */
  public giveGold(
    socketId: string,
    targetPlayerId: string,
    rawAmount: number
  ): { room: InternalRoom; notice: LogEntry; receiverId: string; gift: GiftReceivedPayload } | { error: string } {
    const binding = this.socketToBinding.get(socketId);
    if (!binding) return { error: 'No estás en ninguna sala.' };
    const room = this.rooms.get(binding.roomCode);
    if (!room || room.phase !== 'playing') return { error: 'Solo puedes regalar oro fuera de combate.' };
    const sender = room.players.find((p) => p.id === binding.playerId);
    const receiver = room.players.find((p) => p.id === targetPlayerId && p.id !== binding.playerId);
    if (!sender || !receiver) return { error: 'Jugador destino no encontrado.' };
    if (!receiver.connected) return { error: `${receiver.name} está desconectado.` };
    const amount = Number(rawAmount);
    if (!Number.isInteger(amount) || amount <= 0) return { error: 'Escribe una cantidad entera mayor que 0.' };
    if (amount > (sender.gold ?? 0)) return { error: `Solo tienes ${sender.gold ?? 0} de oro.` };
    sender.gold = (sender.gold ?? 0) - amount;
    receiver.gold = (receiver.gold ?? 0) + amount;
    this.scheduleSave();
    return {
      room,
      notice: { kind: 'party', message: `${sender.name} regala ${amount} oro a ${receiver.name}` },
      receiverId: receiver.id,
      gift: { fromName: sender.name, gold: amount },
    };
  }

  // ---------------------------------------------------------------------------
  // Phase 22: talents, scrolls and loadout
  // ---------------------------------------------------------------------------

  private playerOf(socketId: string): { room: InternalRoom; player: PlayerState } | { error: string } {
    const binding = this.socketToBinding.get(socketId);
    const room = binding ? this.rooms.get(binding.roomCode) : undefined;
    const player = room?.players.find((p) => p.id === binding?.playerId);
    return room && player ? { room, player } : { error: 'Personaje no encontrado.' };
  }

  private cleanTitle(level: number, title: unknown): string | undefined {
    return typeof title === 'string' && titlesFor(level).includes(title) ? title : undefined;
  }

  /** Phase 40: the title shown under the name, one of those already earned. */
  public setTitle(socketId: string, title: string): { room: InternalRoom } | { error: string } {
    const bound = this.playerOf(socketId);
    if ('error' in bound) return bound;
    const chosen = this.cleanTitle(bound.player.level ?? 1, title);
    if (!chosen) return { error: 'Todavía no tienes ese título.' };
    bound.player.title = chosen;
    this.scheduleSave();
    return { room: bound.room };
  }

  /** Phase 48: Delante or Detrás, from the Combate menu. A fight keeps the rows it started with. */
  public setRow(socketId: string, row: CombatRow): { room: InternalRoom } | { error: string } {
    const bound = this.playerOf(socketId);
    if ('error' in bound) return bound;
    if (bound.room.phase === 'combat') return { error: 'La fila se cambia fuera de combate.' };
    bound.player.row = row;
    this.scheduleSave();
    return { room: bound.room };
  }

  public learnTalent(socketId: string, skillId: string): Answer {
    const bound = this.playerOf(socketId);
    if ('error' in bound) return bound;
    const { room, player } = bound;
    if (room.phase !== 'playing') return { error: 'Los talentos se aprenden fuera de combate.' };
    const skill = TREE_SKILLS_BY_ID[skillId];
    if (!skill) return { error: 'Talento no encontrado.' };
    const error = talentError(player, skill);
    if (error) return { error };
    const rank = (player.talents?.[skill.id] ?? 0) + 1;
    player.talents = { ...(player.talents ?? {}), [skill.id]: rank };
    this.scheduleSave();
    return { room };
  }

  /** Free below level 10, then gold. Scrolls stay learned. */
  public respecTalents(socketId: string): Answer {
    const bound = this.playerOf(socketId);
    if ('error' in bound) return bound;
    const { room, player } = bound;
    if (room.phase !== 'playing') return { error: 'Los talentos se reinician fuera de combate.' };
    if (Object.keys(player.talents ?? {}).length === 0) return { error: 'No has gastado puntos de talento.' };
    const cost = respecCost(player.level ?? 1);
    if ((player.gold ?? 0) < cost) return { error: `Reiniciar los talentos cuesta ${cost} monedas.` };
    player.gold = (player.gold ?? 0) - cost;
    player.talents = {};
    this.forgetSkills(player);
    this.scheduleSave();
    return { room };
  }

  /** A scroll the player does not have yet; `world`: a captain gives first the ones of its world. With a full bag it is learned on the spot, never lost. */
  private giveScroll(room: InternalRoom, player: PlayerState, world?: string): LootDrop | null {
    const all = SCROLL_SKILLS.filter((s) => (!s.world || s.world === world) && this.capRarity(room, s.rarity) === s.rarity && skillRank(player, s.id) === 0 && !(player.inventory?.[s.id] ?? 0));
    const own = all.filter((s) => s.world);
    const fresh = own.length > 0 ? own : all;
    const weights = SCROLL_RARITY_WEIGHTS.filter(([rarity]) => fresh.some((s) => s.rarity === rarity));
    let roll = Math.random() * weights.reduce((a, [, w]) => a + w, 0);
    const rarity = weights.find(([, w]) => (roll -= w) < 0)?.[0];
    const pool = fresh.filter((s) => s.rarity === rarity);
    const skill = pool[Math.floor(Math.random() * pool.length)];
    if (!skill) return null;
    const drop: LootDrop = { itemId: skill.id, itemName: ITEMS_BY_ID[skill.id].name, rarity: skill.rarity };
    if (this.addItemToInventory(player, skill.id)) return drop;
    player.scrolls = [...(player.scrolls ?? []), skill.id];
    return { ...drop, learned: true };
  }

  /** A fight starts: everybody brings the skills equipped in the Combate menu. */
  private bringSkills(room: InternalRoom): void {
    const combat = room.combat;
    if (!combat) return;
    combat.loadouts = Object.fromEntries(room.players.map((p) => [p.id, defaultLoadout(p, combat.mode === 'pvp')]));
  }

  public setLoadout(socketId: string, skills: string[]): { room: InternalRoom } | { error: string } {
    const bound = this.playerOf(socketId);
    if ('error' in bound) return bound;
    const { room, player } = bound;
    if (room.phase === 'combat') return { error: 'Las habilidades se cambian fuera de combate.' };
    const known = learnedActions(player);
    const picked = [...new Set(skills)].filter((a) => known.includes(a)).slice(0, LOADOUT_MAX);
    if (picked.length === 0) return { error: 'Lleva al menos una habilidad.' };
    player.loadout = picked;
    player.loadoutKnown = known;
    this.scheduleSave();
    return { room };
  }

  /** Phase 48B: puts on the skills and the row of the other build. */
  public setBuild(socketId: string, build: BuildIndex): { room: InternalRoom } | { error: string } {
    const bound = this.playerOf(socketId);
    if ('error' in bound) return bound;
    const { room, player } = bound;
    if (room.phase === 'combat') return { error: 'Tus equipos de habilidades se cambian fuera de combate.' };
    if ((player.build ?? 0) === build) return { room };
    const builds = buildsOf(player);
    player.otherBuild = builds[build === 0 ? 1 : 0];
    Object.assign(player, { row: undefined, loadoutKnown: undefined }, builds[build], { build });
    this.scheduleSave();
    return { room };
  }

  public renameBuild(socketId: string, build: BuildIndex, name: string): { room: InternalRoom } | { error: string } {
    const bound = this.playerOf(socketId);
    if ('error' in bound) return bound;
    if (bound.room.phase === 'combat') return { error: 'El nombre se cambia fuera de combate.' };
    const names: [string, string] = [...(bound.player.buildNames ?? ['', ''])];
    names[build] = name;
    bound.player.buildNames = cleanBuildNames(names);
    this.scheduleSave();
    return { room: bound.room };
  }

  /** Phase 48B: the Combate menu was opened, so no skill is new any more. */
  public skillsSeen(socketId: string): { room: InternalRoom } | { error: string } {
    const bound = this.playerOf(socketId);
    if ('error' in bound) return bound;
    bound.player.skillsSeen = learnedActions(bound.player);
    this.scheduleSave();
    return { room: bound.room };
  }

  /** Phase 48B: skills no longer learned leave both builds (and are new if they come back). */
  private forgetSkills(player: PlayerState): void {
    const known = learnedActions(player);
    const keep = (list: string[]): string[] => list.filter((a) => known.includes(a));
    for (const b of [player, player.otherBuild]) {
      if (!b) continue;
      b.loadout = keep(b.loadout ?? []);
      if (b.loadoutKnown) b.loadoutKnown = keep(b.loadoutKnown);
    }
    if (player.skillsSeen) player.skillsSeen = keep(player.skillsSeen);
  }

  public unlockSkill(
    socketId: string,
    skillId: SkillNodeId
  ): Answer {
    const binding = this.socketToBinding.get(socketId);
    if (!binding) return { error: 'No estás en ninguna sala.' };

    const room = this.rooms.get(binding.roomCode);
    if (!room) return { error: 'Sala no encontrada.' };

    const player = room.players.find((p) => p.id === binding.playerId);
    if (!player) return { error: 'Personaje no encontrado.' };

    const node = SKILL_TREE.find((n) => n.id === skillId);
    if (!node) return { error: 'Habilidad no encontrada.' };

    player.unlockedSkills = player.unlockedSkills ?? [];
    if (player.unlockedSkills.includes(node.id)) {
      return { error: `Ya desbloqueaste "${node.name}".` };
    }

    if (node.requires && !player.unlockedSkills.includes(node.requires)) {
      const reqNode = SKILL_TREE.find((n) => n.id === node.requires);
      return { error: `Primero debes desbloquear "${reqNode?.name ?? node.requires}".` };
    }

    if ((player.skillPoints ?? 0) < node.cost) {
      return { error: 'No tienes suficientes puntos de habilidad (sube de nivel para ganar más).' };
    }

    player.skillPoints -= node.cost;
    player.unlockedSkills.push(node.id);

    this.applySkillNodeStats(player, node.id, 1);

    this.scheduleSave();
    return {
      room,
    };
  }

  private applySkillNodeStats(player: PlayerState, id: SkillNodeId, sign: 1 | -1): void {
    const st = SKILL_NODE_STATS[id];
    if (!st) return;
    player.attackMod += sign * (st.atk ?? 0);
    player.ac += sign * (st.def ?? 0);
    player.luckBonus = Math.max(0, (player.luckBonus ?? 0) + sign * (st.luck ?? 0));
    if (st.hp) {
      player.maxHp = Math.max(1, player.maxHp + sign * st.hp);
      player.hp = Math.max(1, Math.min(player.maxHp, player.hp + (sign > 0 ? st.hp : 0)));
    }
  }

  /** Phase 21B: saves from before the pacing fix go down to level 15 and forge +2, once. Items stay. */
  private rebalanceOldSave(player: PlayerState): void {
    if ((player.balanceV ?? 0) >= BALANCE_VERSION) return;
    player.balanceV = BALANCE_VERSION;
    const from = player.level ?? 1;
    const lowered = from > REBALANCE_MAX_LEVEL;
    if (lowered) {
      const base = RACE_BASE_STATS[player.race ?? 'Human'] ?? RACE_BASE_STATS.Human;
      const lost = from - REBALANCE_MAX_LEVEL;
      let points = 0;
      for (let l = REBALANCE_MAX_LEVEL + 1; l <= from; l++) {
        if (skillPointOnLevel(l)) points += 1;
        if (l % DEF_LEVEL_STEP === 0) player.ac -= 1;
      }
      // Never under a plain level 15 (a code can set the level without its stats)
      const minHp = base.hp + HP_PER_LEVEL * (REBALANCE_MAX_LEVEL - 1) - (player.hpPenalty ?? 0);
      player.maxHp = Math.max(1, minHp, player.maxHp - HP_PER_LEVEL * lost);
      player.attackMod = Math.max(base.atk, player.attackMod - ATK_PER_LEVEL * lost);
      player.level = REBALANCE_MAX_LEVEL;
      player.xp = 0;
      // Points already spent come back from the last nodes learned
      const nodes = [...(player.unlockedSkills ?? [])];
      let free = player.skillPoints ?? 0;
      while (free < points && nodes.length > 0) {
        const id = nodes.pop() as SkillNodeId;
        this.applySkillNodeStats(player, id, -1);
        free += SKILL_TREE.find((n) => n.id === id)?.cost ?? 0;
      }
      player.unlockedSkills = nodes;
      player.skillPoints = Math.max(0, free - points);
      player.talents = cleanTalents(player, player.talents);
    }
    let forged = false;
    const upgrades = { ...(player.itemUpgrades ?? {}) };
    for (const [id, level] of Object.entries(upgrades)) {
      if (level <= REBALANCE_MAX_FORGE) continue;
      forged = true;
      const kind = ITEMS_BY_ID[id]?.kind ?? '';
      const diff = forgeStat(kind, level, player.subclass) - forgeStat(kind, REBALANCE_MAX_FORGE, player.subclass);
      if (id === player.equippedArmorId) player.ac -= diff;
      if (kind === 'amulet' && wornSlot(player, id)) player.luckBonus = Math.max(0, (player.luckBonus ?? 0) - diff);
      upgrades[id] = REBALANCE_MAX_FORGE;
    }
    player.itemUpgrades = upgrades;
    this.syncSubclassHp(player);
    player.hp = Math.max(1, Math.min(player.maxHp, player.hp));
    if (!lowered && !forged) return;
    const what = [
      `Tu personaje ${lowered ? 'queda' : 'sigue'} en nivel ${player.level ?? 1}`,
      ...(forged ? [`tus mejoras ${lowered ? '' : 'quedan '}en +${REBALANCE_MAX_FORGE}`] : []),
    ].join(' y ');
    player.rebalanceNotice = `El juego se ha equilibrado. ${what}. Conservas tus objetos.`;
  }

  /** Phase 52: legendarios leave the game. The ones a save still has, worn or in the bag, are paid back with a message. */
  private refundRetired(player: PlayerState): void {
    const gain = crafting.emptyGain();
    const names: string[] = [];
    let gold = 0;
    const pay = (id: string, n: number): void => {
      for (let i = 0; i < n; i++) gold += crafting.refund(player, gain, id);
      names.push(`${ITEMS_BY_ID[id].name}${n > 1 ? ` x${n}` : ''}`);
    };
    for (const slot of EQUIP_SLOTS) {
      const id = wornIn(player, slot);
      if (!id || !isRetired(id)) continue;
      this.applyItemStats(player, id, -1);
      this.setEquipped(player, slot, null);
      pay(id, 1);
    }
    for (const [id, n] of Object.entries(player.inventory ?? {})) {
      if (!isRetired(id)) continue;
      delete player.inventory[id];
      pay(id, n);
    }
    for (const list of [player.itemUpgrades, player.itemMods]) for (const id of Object.keys(list ?? {})) if (isRetired(id)) delete list![id];
    if (names.length === 0) return;
    const text = `Los objetos legendarios ya no existen. Te devolvemos ${gold} de oro y materiales por ${names.join(', ')}: ${crafting.gainText(gain)}.`;
    player.rebalanceNotice = [player.rebalanceNotice, text].filter(Boolean).join(' ');
  }

  /** Phase 21B: rebalance messages to show now, each only once (players connected and exploring). */
  public drainRebalanceNotices(): Array<{ code: string; playerId: string; text: string }> {
    const out: Array<{ code: string; playerId: string; text: string }> = [];
    for (const room of this.rooms.values()) {
      if (room.phase !== 'playing') continue;
      for (const p of room.players) {
        if (!p.connected || !p.rebalanceNotice) continue;
        out.push({ code: room.code, playerId: p.id, text: p.rebalanceNotice });
        delete p.rebalanceNotice;
      }
    }
    if (out.length > 0) this.scheduleSave();
    return out;
  }

  private signSavePayload(encoded: string): string {
    const secret = process.env.SAVE_SECRET || 'tbd_rpg_save_v1_salt';
    return crypto.createHmac('sha256', secret).update(encoded).digest('hex').slice(0, 10);
  }

  public exportSaveCode(socketId: string): { saveCode: string } | { error: string } {
    const binding = this.socketToBinding.get(socketId);
    if (!binding) return { error: 'No estás en ninguna sala.' };

    const room = this.rooms.get(binding.roomCode);
    const player = room?.players.find((p) => p.id === binding.playerId);
    if (!player) return { error: 'Personaje no encontrado.' };

    // The test code stays in this room: it never travels in a save
    const boost = player.testBoost;
    const payload = {
      v: SAVE_VERSION,
      r: player.race ?? 'Human',
      sc: player.subclass ?? null,
      c: player.playerClass,
      my: player.unlockedMythics ?? [],
      lv: player.level ?? 1,
      xp: player.xp ?? 0,
      g: player.gold ?? 0,
      sp: player.skillPoints ?? 0,
      sk: player.unlockedSkills ?? [],
      tl: player.talents ?? {},
      scr: player.scrolls ?? [],
      ld: player.loadout ?? [],
      ...(player.loadoutKnown ? { ldk: player.loadoutKnown } : {}),
      ...(player.row ? { rw: player.row } : {}),
      ...(player.build ? { bd: player.build } : {}),
      ...(player.otherBuild ? { ob: player.otherBuild } : {}),
      ...(player.buildNames ? { bn: player.buildNames } : {}),
      ...(player.skillsSeen ? { sks: player.skillsSeen } : {}),
      ti: player.title ?? '',
      lk: roundLuck((player.luckBonus ?? 0) - (boost?.luck ?? 0)),
      cb: player.critBonus ?? 0,
      inv: player.inventory ?? {},
      up: player.shopUpgrades ?? {},
      ew: player.equippedWeaponId ?? null,
      ea: player.equippedArmorId ?? null,
      am: player.equippedAmuletId ?? null,
      am2: player.equippedAmulet2Id ?? null,
      am3: player.equippedAmulet3Id ?? null,
      tr: player.trophies ?? [],
      thb: player.trophyHpBonus ?? 0,
      iu: player.itemUpgrades ?? {},
      cl: player.cursesLifted ?? [],
      hpp: player.hpPenalty ?? 0,
      lc: player.legendaryClaimed ?? [],
      hp: Math.min(player.hp, player.maxHp - (boost?.hp ?? 0)),
      mhp: player.maxHp - (boost?.hp ?? 0),
      ac: player.ac - (boost?.def ?? 0),
      atk: player.attackMod - (boost?.atk ?? 0),
      rc: player.redeemedCodes ?? [],
      scv: player.subclassV ?? 2,
      bv: player.balanceV ?? 0,
      shb: player.subclassHpBonus ?? 0,
      sjp: player.slotPity ?? 0,
      sfd: player.goldenTokens ?? 0,
      dc: player.discovered ?? [],
      ccl: player.collectionClaimed ?? 0,
      sd: player.storyDone ?? [],
      qd: player.sideDone ?? [],
      mt: player.materials ?? {},
      rcp: player.recipes ?? [],
      bu: player.brunoUpgrades ?? 0,
      im: player.itemMods ?? {},
      fv: player.forgeV ?? 0,
    };
    const encoded = Buffer.from(JSON.stringify(payload), 'utf-8').toString('base64url');
    const sig = this.signSavePayload(encoded);
    return { saveCode: `${SAVE_CODE_PREFIX}${encoded}.${sig}` };
  }

  public loadSaveCode(
    socketId: string,
    rawCode: string
  ): Answer {
    const binding = this.socketToBinding.get(socketId);
    if (!binding) return { error: 'No estás en ninguna sala.' };

    const room = this.rooms.get(binding.roomCode);
    if (!room || room.phase !== 'playing') {
      return { error: 'Solo puedes cargar progreso mientras exploras (fuera de combate).' };
    }

    const player = room.players.find((p) => p.id === binding.playerId);
    if (!player) return { error: 'Personaje no encontrado.' };

    const trimmed = rawCode.trim();
    if (trimmed.startsWith('TBD1-')) {
      return { error: 'Los códigos TBD1- son de la versión anterior y ya no sirven. Empieza de nuevo.' };
    }
    if (!trimmed.startsWith(SAVE_CODE_PREFIX)) {
      return { error: `Código de guardado inválido (debe empezar por ${SAVE_CODE_PREFIX}).` };
    }

    const body = trimmed.slice(SAVE_CODE_PREFIX.length);
    const dotIdx = body.lastIndexOf('.');
    if (dotIdx <= 0) {
      return { error: 'Formato de código de guardado incorrecto.' };
    }

    const encoded = body.slice(0, dotIdx);
    const sig = body.slice(dotIdx + 1);
    if (sig !== this.signSavePayload(encoded)) {
      return { error: 'El código de guardado está dañado o no es válido.' };
    }

    try {
      const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf-8')) as Record<string, unknown>;
      if (parsed.v !== SAVE_VERSION) return { error: 'Versión de guardado incompatible.' };

      if (player.testBoost) player.testBoost = { hp: 0, atk: 0, def: 0, luck: 0 };
      const race = parsed.r as Race;
      if (RACES[race]) player.race = race;
      const raceNow = player.race ?? 'Human';
      const sub = parsed.sc as SubclassId | null;
      if (sub && SUBCLASSES[sub] && SUBCLASSES[sub].race === raceNow) {
        player.subclass = sub;
        player.playerClass = SUBCLASSES[sub].archetype;
      } else {
        player.subclass = null;
        player.playerClass = this.defaultClassForRace(raceNow);
      }
      player.unlockedMythics = Array.isArray(parsed.my)
        ? (parsed.my as MythicId[]).filter((id) => Boolean(MYTHICS[id]))
        : [];
      player.level = Math.max(1, Number(parsed.lv) || 1);
      player.xp = clampSavedXp(Number(parsed.xp) || 0, player.level);
      player.gold = Math.max(0, Number(parsed.g) || 0);
      player.skillPoints = Math.max(0, Number(parsed.sp) || 0);
      player.unlockedSkills = Array.isArray(parsed.sk) ? (parsed.sk as SkillNodeId[]) : [];
      // Phase 22: talents, scrolls and last loadout (older codes: none learned, all points free)
      player.talents = cleanTalents(player, parsed.tl);
      player.scrolls = cleanScrolls(parsed.scr);
      player.loadout = cleanActions(parsed.ld, LOADOUT_MAX) ?? [];
      player.loadoutKnown = cleanActions(parsed.ldk);
      player.row = parsed.rw === 'front' || parsed.rw === 'back' ? parsed.rw : undefined;
      // Phase 48B: the 2 builds (older codes: what they had is build 1)
      player.build = parsed.bd === 1 ? 1 : 0;
      player.otherBuild = cleanBuild(parsed.ob);
      player.buildNames = cleanBuildNames(parsed.bn);
      player.skillsSeen = cleanActions(parsed.sks);
      // Phase 40: the title chosen (old codes: the newest one)
      player.title = this.cleanTitle(player.level, parsed.ti);
      player.luckBonus = Math.max(0, Number(parsed.lk) || 0);
      player.critBonus = Math.max(0, Number(parsed.cb) || 0);
      player.inventory = {};
      if (parsed.inv && typeof parsed.inv === 'object') {
        for (const [k, v] of Object.entries(parsed.inv as Record<string, unknown>)) {
          const n = Math.floor(Number(v));
          if (ITEMS_BY_ID[k] && n > 0) player.inventory[k] = n;
        }
      }
      player.shopUpgrades =
        parsed.up && typeof parsed.up === 'object' ? { ...(parsed.up as Record<string, number>) } : {};
      player.equippedWeaponId = typeof parsed.ew === 'string' ? parsed.ew : null;
      player.equippedArmorId = typeof parsed.ea === 'string' ? parsed.ea : null;
      const gearId = (v: unknown, kind: string): string | null =>
        typeof v === 'string' && ITEMS_BY_ID[v]?.kind === kind ? v : null;
      player.equippedWeaponId = gearId(parsed.ew, 'weapon');
      player.equippedArmorId = gearId(parsed.ea, 'armor');
      player.equippedAmuletId = gearId(parsed.am, 'amulet');
      // Phase 52 (old codes: none)
      player.equippedAmulet2Id = gearId(parsed.am2, 'amulet');
      player.equippedAmulet3Id = gearId(parsed.am3, 'amulet');
      player.trophies = cleanTrophies(parsed.tr);
      player.trophyHpBonus = Math.max(0, Number(parsed.thb) || 0);
      const upgrades: Record<string, number> = {};
      if (parsed.iu && typeof parsed.iu === 'object') {
        for (const [k, v] of Object.entries(parsed.iu as Record<string, unknown>)) {
          const n = Math.floor(Number(v));
          if (ITEMS_BY_ID[k] && n > 0) upgrades[k] = Math.min(FORGE_MAX_LEVEL, n);
        }
      }
      player.itemUpgrades = upgrades;
      // Phase 38 (old codes: none)
      player.itemMods = cleanItemMods(parsed.im, gearById);
      player.cursesLifted = Array.isArray(parsed.cl) ? (parsed.cl as unknown[]).filter((x): x is string => typeof x === 'string') : [];
      player.hpPenalty = Math.max(0, Number(parsed.hpp) || 0);
      player.legendaryClaimed = Array.isArray(parsed.lc)
        ? (parsed.lc as unknown[]).filter((x): x is string => typeof x === 'string')
        : [];
      player.maxHp = Math.max(1, Number(parsed.mhp) || player.maxHp);
      player.hp = Math.max(1, Math.min(player.maxHp, Number(parsed.hp) || player.maxHp));
      player.ac = Number.isFinite(Number(parsed.ac)) ? Number(parsed.ac) : player.ac;
      player.attackMod = Number.isFinite(Number(parsed.atk)) ? Number(parsed.atk) : player.attackMod;
      player.redeemedCodes = Array.isArray(parsed.rc) ? (parsed.rc as string[]) : [];
      // Phase 9: codes without scv still carry the old flat subclass perks
      player.subclassHpBonus = Math.max(0, Number(parsed.shb) || 0);
      player.subclassV = Number(parsed.scv) === 2 ? 2 : undefined;
      // Phase 10: jackpot counter and Fichas Doradas (old codes default to 0)
      player.slotPity = Math.max(0, Math.min(SLOT_PITY_SPINS, Math.floor(Number(parsed.sjp) || 0)));
      player.goldenTokens = Math.max(0, Math.floor(Number(parsed.sfd) || 0));
      // Phase 11: Grimorio (old codes: empty, rebuilt from the bag)
      player.discovered = Array.isArray(parsed.dc)
        ? (parsed.dc as unknown[]).filter((x): x is string => typeof x === 'string').slice(0, 500)
        : [];
      player.collectionClaimed = Math.max(0, Math.min(COLLECTION_REWARDS.length, Math.floor(Number(parsed.ccl) || 0)));
      // Phase 31: story steps this character was already paid for (old codes: none)
      player.storyDone = cleanStoryIds(parsed.sd);
      player.sideDone = cleanSideIds(parsed.qd);
      // Phase 37 (old codes: no materials, and the blueprints of the quests already done)
      player.materials = cleanMaterials(parsed.mt);
      player.recipes = cleanRecipes(parsed.rcp);
      player.brunoUpgrades = Math.max(0, Math.floor(Number(parsed.bu) || 0));
      player.forgeV = Math.max(0, Math.floor(Number(parsed.fv) || 0));
      crafting.questGain(player);
      this.migrateForge(player);
      this.migrateSubclass(player);
      this.syncSubclassHp(player);
      // Phase 21B: codes without bv are from before the pacing fix
      player.balanceV = Math.max(0, Math.floor(Number(parsed.bv) || 0));
      delete player.rebalanceNotice;
      this.rebalanceOldSave(player);
      this.giveMissingTraits(player);
      this.refundRetired(player);
      this.forgetSkills(player);

      this.scheduleSave();
      return {
        room,
        notice: { kind: 'party', message: `${player.name} carga su progreso guardado (Nivel ${player.level})` },
      };
    } catch {
      return { error: 'No se pudo leer el código de guardado.' };
    }
  }

  public resetProgress(socketId: string): Answer {
    const binding = this.socketToBinding.get(socketId);
    if (!binding) return { error: 'No estás en ninguna sala.' };

    const room = this.rooms.get(binding.roomCode);
    if (!room || room.phase !== 'playing') {
      return { error: 'Solo puedes reiniciar tu progreso fuera de combate.' };
    }

    const player = room.players.find((p) => p.id === binding.playerId);
    if (!player) return { error: 'Personaje no encontrado.' };

    const race = player.race ?? 'Human';
    const base = RACE_BASE_STATS[race] ?? RACE_BASE_STATS.Human;
    delete player.testBoost;
    player.playerClass = this.defaultClassForRace(race);
    player.subclass = null;
    player.maxHp = base.hp;
    player.hp = base.hp;
    player.ac = base.def;
    player.attackMod = base.atk;
    player.critBonus = 0;
    player.level = 1;
    player.xp = 0;
    player.gold = STARTING_GOLD;
    player.skillPoints = race === 'Human' ? 2 : 1;
    player.unlockedSkills = [];
    player.talents = {};
    player.title = undefined;
    player.scrolls = [];
    player.loadout = [];
    player.loadoutKnown = undefined;
    player.row = undefined;
    player.build = 0;
    player.otherBuild = undefined;
    player.buildNames = undefined;
    player.skillsSeen = undefined;
    player.luckBonus = race === 'Elf' ? ELF_LUCK_BONUS : 0;
    player.inventory = {};
    player.shopUpgrades = {};
    player.equippedWeaponId = null;
    player.equippedArmorId = null;
    player.equippedAmuletId = null;
    player.equippedAmulet2Id = null;
    player.equippedAmulet3Id = null;
    player.trophies = [];
    player.trophyHpBonus = 0;
    player.itemUpgrades = {};
    player.itemMods = {};
    player.materials = {};
    player.recipes = [];
    player.brunoUpgrades = 0;
    player.forgeV = FORGE_VERSION;
    player.cursesLifted = [];
    player.hpPenalty = 0;
    player.legendaryClaimed = [];
    player.redeemedCodes = [];
    player.tavernPlays = [];
    player.storyDone = [];
    player.sideDone = [];
    player.subclassHpBonus = 0;
    player.subclassV = 2;
    player.balanceV = BALANCE_VERSION;

    this.scheduleSave();
    return {
      room,
      notice: { kind: 'party', message: `${player.name} vuelve a empezar en Nivel 1` },
    };
  }

  /** Takes off what the test code adds. */
  private removeBoost(player: PlayerState): void {
    const b = player.testBoost;
    if (!b) return;
    player.maxHp = Math.max(1, player.maxHp - b.hp);
    player.hp = Math.min(player.hp, player.maxHp);
    player.attackMod -= b.atk;
    player.ac -= b.def;
    player.luckBonus = roundLuck(player.luckBonus - b.luck);
    delete player.testBoost;
  }

  /** Keeps the bonus of the test code equal to the stats without it (they change with levels and gear). */
  private syncBoost(player: PlayerState): void {
    const b = player.testBoost;
    if (!b) return;
    const more = TEST_BOOST.stats - 1;
    const want = {
      hp: Math.round((player.maxHp - b.hp) * more),
      atk: Math.max(0, Math.round((player.attackMod - b.atk) * more)),
      def: Math.max(0, Math.round((player.ac - b.def) * more)),
      luck: Math.max(0, roundLuck((player.luckBonus - b.luck) * more)),
    };
    player.maxHp += want.hp - b.hp;
    player.hp = Math.min(player.maxHp, player.hp > 0 ? player.hp + Math.max(0, want.hp - b.hp) : 0);
    player.attackMod += want.atk - b.atk;
    player.ac += want.def - b.def;
    player.luckBonus = roundLuck(player.luckBonus + want.luck - b.luck);
    player.testBoost = want;
  }

  public redeemCode(
    socketId: string,
    rawCode: string
  ): Answer {
    const binding = this.socketToBinding.get(socketId);
    if (!binding) return { error: 'No estás en ninguna sala.' };

    const room = this.rooms.get(binding.roomCode);
    if (!room) return { error: 'Sala no encontrada.' };

    const player = room.players.find((p) => p.id === binding.playerId);
    if (!player) return { error: 'Personaje no encontrado.' };

    const code = rawCode.replace(/\s+/g, '').toUpperCase();
    if (!code) return { error: 'Escribe un código para canjear.' };

    player.redeemedCodes = player.redeemedCodes ?? [];
    if (code !== 'N7QK-4MVR-X2LP' && player.redeemedCodes.includes(code)) {
      return { error: `Ya canjeaste el código "${code}".` };
    }

    if (code === 'ASTRA9') {
      player.luckBonus = (player.luckBonus ?? 0) + 100;
      player.redeemedCodes.push(code);
      this.scheduleSave();
      return {
        room,
        notice: { kind: 'reward', message: 'Código canjeado: +100 de Suerte', playerId: player.id },
      };
    }

    if (code === 'N7QK-4MVR-X2LP') {
      if (player.testBoost) player.testBoost = { hp: 0, atk: 0, def: 0, luck: 0 };
      player.gold = 100000;
      player.maxHp = 200;
      player.hp = 200;
      player.ac = 100;
      player.attackMod = 100;
      player.level = 100;
      player.xp = 0;
      const kept = (room.bossKeys ?? []).filter((id) => id !== 'key_valderroble');
      room.bossKeys = [...kept, ...Array.from({ length: 1000 }, () => 'key_valderroble')];
      if (!player.redeemedCodes.includes(code)) player.redeemedCodes.push(code);
      this.scheduleSave();
      return {
        room,
        notice: { kind: 'reward', message: 'Código canjeado: nivel 100, 100000 oro y 1000 llaves de jefe', playerId: player.id },
      };
    }

    if (code === 'BRUMA3') {
      player.ac -= 100;
      player.redeemedCodes.push(code);
      this.scheduleSave();
      return {
        room,
        notice: { kind: 'reward', message: `Código canjeado: Defensa -100 (ahora ${player.ac})`, playerId: player.id },
      };
    }

    // Test code: only its hash is here, because everybody can read this file. Redeemed again, it goes off
    if (crypto.createHash('sha256').update(code).digest('hex') === TEST_CODE_SHA256) {
      const on = !player.testBoost;
      if (on) player.testBoost = { hp: 0, atk: 0, def: 0, luck: 0 };
      else this.removeBoost(player);
      this.syncBoost(player);
      this.scheduleSave();
      return {
        room,
        notice: { kind: 'reward', message: on ? 'Código de prueba activado: estadísticas x2 y EXP x3' : 'Código de prueba desactivado', playerId: player.id },
      };
    }

    return { error: `Código "${code}" no válido.` };
  }

  public playTavernDice(
    socketId: string,
    rawBet: number
  ): { payload: TavernResultPayload } | { error: string } {
    const binding = this.socketToBinding.get(socketId);
    if (!binding) return { error: 'No estás en ninguna sala.' };

    const room = this.rooms.get(binding.roomCode);
    if (!room || room.phase !== 'playing') {
      return { error: 'Solo puedes jugar en la taberna mientras exploras.' };
    }

    const player = room.players.find((p) => p.id === binding.playerId);
    if (!player) return { error: 'Personaje no encontrado.' };

    const bet = Math.floor(Number(rawBet));
    if (![5, 10, 20, 50].includes(bet)) {
      return { error: 'Apuesta no válida (elige 5, 10, 20 o 50 monedas).' };
    }
    if ((player.gold ?? 0) < bet) {
      return { error: `No tienes suficientes monedas para apostar ${bet}.` };
    }

    const now = Date.now();
    const recentPlays = (player.tavernPlays ?? []).filter((ts) => now - ts < TAVERN_WINDOW_MS);
    if (recentPlays.length >= TAVERN_MAX_PLAYS) {
      const oldest = Math.min(...recentPlays);
      const waitMin = Math.max(1, Math.ceil((oldest + TAVERN_WINDOW_MS - now) / 60_000));
      return {
        error: `Has agotado tus ${TAVERN_MAX_PLAYS} tiradas de Taberna. Vuelve en ${waitMin} min.`,
      };
    }

    recentPlays.push(now);
    player.tavernPlays = recentPlays;

    const die1 = rollDie(6);
    const die2 = rollDie(6);
    const total = die1 + die2;

    let payout = 0;
    let headline = '';
    if (total === 12) {
      payout = bet * TAVERN_JACKPOT_MULT;
      headline = `¡BOTE REAL! +${payout - bet} monedas`;
    } else if (total >= TAVERN_WIN_MIN) {
      payout = bet * TAVERN_WIN_MULT;
      headline = `¡Ganaste! +${payout - bet} monedas`;
    } else {
      payout = 0;
      headline = `¡La taberna gana! -${bet} monedas`;
    }

    const net = payout - bet;
    player.gold = Math.max(0, (player.gold ?? 0) + net);
    this.scheduleSave();

    const summary = `${player.name} apostó ${bet} monedas en la Taberna (sacó ${die1}+${die2}=${total}) → ${headline}.`;
    return {
      payload: {
        die1,
        die2,
        total,
        bet,
        payout,
        net,
        headline,
        summary,
        room: this.toPublicRoom(room),
      },
    };
  }

  private blueCreatureTicks = 0;

  public tickBlueCreature(): Array<{ code: string; creature: BlueCreatureState }> {
    this.blueCreatureTicks += 1;
    const updated: Array<{ code: string; creature: BlueCreatureState }> = [];
    const dirs = [
      { dx: 0, dy: -1 },
      { dx: 0, dy: 1 },
      { dx: -1, dy: 0 },
      { dx: 1, dy: 0 },
    ];

    for (const room of this.rooms.values()) {
      if (room.phase !== 'playing') continue;
      if (!room.players.some((p) => p.connected)) continue;
      if ((room.celestialDefeated ?? 0) >= 3) continue;

      const tier = (room.blueCreature?.tier ?? ((room.celestialDefeated ?? 0) + 1)) as 1 | 2 | 3;
      const jumpEvery = tier === 1 ? 3 : 2;
      // Phase 16: ticks come twice as often; odd ticks are only an extra small step,
      // so jumps and hiding keep the old pace.
      const slowTick = Math.floor(this.blueCreatureTicks / 2);
      const halfTick = this.blueCreatureTicks % 2 === 1;
      const hideThisTick = slowTick % (tier + 2) !== 0;

      if (!room.blueCreature || (!halfTick && slowTick % jumpEvery === 0)) {
        room.blueCreature = spawnBlueCreature(room.blueCreature?.regionId, tier);
        updated.push({ code: room.code, creature: room.blueCreature });
        continue;
      }
      if (hideThisTick) continue;

      const map = getRegion(room.blueCreature.regionId);
      if (!halfTick && tier >= 2 && Math.random() < (tier === 3 ? 0.7 : 0.4)) {
        room.blueCreature = spawnBlueCreature(room.blueCreature.regionId, tier);
        updated.push({ code: room.code, creature: room.blueCreature });
        continue;
      }
      const d = dirs[Math.floor(Math.random() * dirs.length)];
      const nx = room.blueCreature.x + d.dx * tier;
      const ny = room.blueCreature.y + d.dy * tier;
      if (isFreeGround(map, nx, ny)) {
        room.blueCreature.x = nx;
        room.blueCreature.y = ny;
        updated.push({ code: room.code, creature: room.blueCreature });
      }
    }
    return updated;
  }

  public getSecretQuestion(): SecretQuestionState {
    return this.secretQuestion;
  }

  public answerSecretQuestion(
    socketId: string,
    choiceIndex: number
  ):
    | {
        room: InternalRoom;
        correct: boolean;
        message: string;
        teleported?: {
          fromRegionName: string;
          toRegionName: string;
          triggeredByName: string;
        };
      }
    | { error: string } {
    const binding = this.socketToBinding.get(socketId);
    if (!binding) return { error: 'No estás en ninguna sala.' };

    const room = this.rooms.get(binding.roomCode);
    const player = room?.players.find((p) => p.id === binding.playerId);
    if (!room || !player) return { error: 'Sala o personaje no encontrado.' };

    const correct = choiceIndex === this.secretQuestion.correctIndex;
    if (correct) {
      const gold = this.cutGold(room, 500);
      player.gold = (player.gold ?? 0) + gold;
      const { gained } = this.grantXp(player, 300, room);

      const fromMap = getRegion(room.regionId);
      const shipMap = getRegion('nave-rota');
      room.regionId = shipMap.id;
      room.players.forEach((p, idx) => {
        const pos = findWalkableNearby(shipMap, shipMap.spawn.x, shipMap.spawn.y, idx);
        p.regionId = shipMap.id;
        p.x = pos.x;
        p.y = pos.y;
      });
      this.scheduleSave();

      return {
        room,
        correct: true,
        message:
          `¡Correcto! +${gold} monedas y +${gained} EXP. Habéis encontrado los restos de una nave rota... soon...`,
        teleported: {
          fromRegionName: fromMap.name,
          toRegionName: shipMap.name,
          triggeredByName: player.name,
        },
      };
    }

    return {
      room,
      correct: false,
      message: '¡Respuesta incorrecta! Vuelve a intentarlo.',
    };
  }

  public setSecretQuestion(
    socketId: string,
    payload: { question: string; options: [string, string, string]; correctIndex: number }
  ): { notice: LogEntry } | { error: string } {
    const binding = this.socketToBinding.get(socketId);
    if (!binding) return { error: 'No estás en ninguna sala.' };

    const room = this.rooms.get(binding.roomCode);
    const player = room?.players.find((p) => p.id === binding.playerId);
    if (!room || !player) return { error: 'Sala o personaje no encontrado.' };

    const q = payload.question.trim().slice(0, 140);
    const opts = payload.options.map((o) => o.trim().slice(0, 60)) as [string, string, string];
    if (!q || opts.some((o) => !o)) {
      return { error: 'Escribe la pregunta y las 3 opciones.' };
    }
    const idx = Math.max(0, Math.min(2, Math.floor(payload.correctIndex)));
    this.secretQuestion = {
      question: q,
      options: opts,
      correctIndex: idx,
      authorName: player.name,
    };
    this.saveSecretQuestion();
    return {
      notice: { kind: 'party', message: `${player.name} deja una nueva pregunta secreta` },
    };
  }
}
