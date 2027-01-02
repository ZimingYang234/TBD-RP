import type { ComboDef } from './comboRules.js';
import type { ArtRef } from './art.js';
import type { CraftGain, ElementId, GemId, ItemMods, MapNodeDef, MaterialId, Materials } from './crafting.js';
import type { PublicSide } from './sidequests.js';
import type { StoryBeat, StoryState } from './story.js';
import type { DayHalf, WeatherId } from './living.js';

export type PlayerClass = 'Fighter' | 'Wizard' | 'Rogue';

export type Race = 'Human' | 'Elf' | 'Dwarf';

export type SubclassId =
  | 'knight'
  | 'rogue'
  | 'mage'
  | 'explorer'
  | 'summoner'
  | 'dancer'
  | 'guardian'
  | 'forgemaster'
  | 'berserker';

export type Direction = 'up' | 'down' | 'left' | 'right';

export type TileType =
  | 'grass'
  | 'path'
  | 'wall'
  | 'water'
  | 'portal'
  | 'event'
  | 'combat'
  | 'shop'
  | 'chest'
  | 'minigame'
  | 'spring'
  | 'trap'
  | 'secret_question'
  | 'slot'
  | 'boss'
  | 'captain'
  // Phase 27: more ground types
  | 'grass_light'
  | 'grass_dark'
  | 'grass_dry'
  | 'dirt'
  | 'sand'
  | 'stone_floor'
  | 'wood_floor'
  | 'bridge'
  | 'stairs'
  // Phase 35: cools down in Solceniza
  | 'cool_rock'
  // Phase 41: volcanic ground
  | 'basalt'
  | 'cracked_glow'
  | 'ash'
  | 'volcanic_wall'
  | 'lava';

export type RegionTheme =
  | 'verdant'
  | 'desert'
  | 'frost'
  | 'astral'
  | 'boss'
  | 'swamp'
  | 'ruins'
  | 'ocean'
  | 'cavern'
  | 'spaceship'
  | 'interior';

export type ItemRarity = 'comun' | 'raro' | 'epico' | 'legendario' | 'maldita' | 'exclusivo';

export type MythicId = 'uriel' | 'raphael';

/** Phase 10: slot machine reel symbols. */
export type SlotSymbol = 'moneda' | 'espada' | 'pocion' | 'gema' | 'estrella';
export type SlotPrize = 'none' | 'pair' | 'moneda3' | 'espada3' | 'pocion3' | 'gema3' | 'jackpot';

/** Phase 52: a trophy is a piece of a boss set: it is not worn and it is never in the bag. */
export type ItemKind = 'consumable' | 'weapon' | 'armor' | 'amulet' | 'upgrade' | 'trophy';

/** Phase 52: 3 amulets (see equip.ts). */
export type EquipSlot = 'weapon' | 'armor' | 'amulet' | 'amulet2' | 'amulet3';

export type ItemSetId = 'igneo' | 'glacial' | 'hermandad';
/** Phase 52: the sets of trophies. */
export type BossSetId = 'gruk' | 'dragon';

/** One item dropped for one player after a win. */
export interface LootDrop {
  itemId: string;
  itemName: string;
  rarity: ItemRarity;
  /** True when the bag was full and the item was lost. */
  lost?: boolean;
  /** Phase 22: scroll learned on the spot because the bag was full. */
  learned?: boolean;
}

export interface ItemDef {
  id: string;
  name: string;
  kind: ItemKind;
  rarity: ItemRarity;
  description: string;
  attackBonus?: number;
  defenseBonus?: number;
  hpBonus?: number;
  luckBonus?: number;
  /** Phase 40: Poder of a weapon. Without a weapon it is DEFAULT_WEAPON_POWER. */
  power?: number;
  /** Extra crit chance in percent, rolled only when the 2d6 was not a crit. */
  critBonus?: number;
  /** Épico set (bonus needs all 3 pieces). */
  set?: ItemSetId;
  /** Trait text shown in the UI (the effect lives in server/src/traits.ts). */
  trait?: string;
  /** Max HP lost in percent while equipped (Pacto de Sangre). */
  hpPenaltyPct?: number;
  /** Phase 36: only drops in this world (hub id). */
  world?: string;
  /** Phase 37: made at the workshop (⚒): 85% of the item enemies drop. */
  crafted?: boolean;
}

export interface ChestDef {
  x: number;
  y: number;
  rarity: ItemRarity;
}

/** Phase 18: a hidden secret spot (placed in the map editor). Found once per room. */
export interface MapSecretDef {
  id: string;
  x: number;
  y: number;
  gold?: number;
  /** Item id (ITEMS_BY_ID). */
  item?: string;
  /** Quest key piece id (e.g. "valderroble:aldea"). */
  piece?: string;
}

/** Phase 32: a hidden thing of the set of its map (placed in the map editor). Its id is unique in the map. */
export interface MapCollectibleDef {
  id: string;
  x: number;
  y: number;
}

/** Phase 18: a trigger shown on the map (sign 🪧 or an NPC emoji). */
export interface MapSignDef {
  id: string;
  x: number;
  y: number;
  icon: string;
  /** Phase 30: only there by day or by night. */
  when?: DayHalf;
}

/** Phase 18: one line of a trigger dialogue box. */
export interface DialogueLine {
  speaker?: string;
  emoji?: string;
  /** Phase 31: picture of who speaks, when it is not the one of its name. */
  art?: ArtRef;
  text: string;
}

export interface PortalDef {
  x: number;
  y: number;
  label: string;
  targetRegionId: string;
  targetX: number;
  targetY: number;
  minLevel?: number;
  requiredKey?: string;
  requiredKeyLabel?: string;
  requiresFinalUnlock?: boolean;
  /** Phase 13: opens only with the full area key of this hub (all its pieces). */
  requiresAreaKey?: string;
  /** Phase 35: stairs of a dungeon. The ones down stay locked until the floor is cleared. */
  stairs?: 'down' | 'up';
  /** Phase 35: Volver a la entrada, a stone that goes to the first floor (and back from there once found). */
  shortcut?: boolean;
  /** Phase 35: opens when the first chapter of the story is finished. */
  requiresChapter1?: boolean;
  /** Phase 6: destination world info (filled by worldMap.ts). */
  targetTier?: number;
  targetMinLv?: number;
  targetMaxLv?: number;
  /** Phase 28: the door of a house, from outside or inside (filled by worldMap.ts). */
  door?: boolean;
  /** Phase 34: kinds of decoration of the next map, to load its pictures before the trip (filled by worldMap.ts). */
  targetDecor?: string[];
}

/** Phase 28: what a villager does besides talking. */
export type NpcRole = 'herrero' | 'sanador' | 'tabernero' | 'maestro' | 'tienda' | 'caza';

/** Rectangle of squares of a map. */
export interface MapArea {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Phase 28: a villager placed in the editor. What it says stays on the server. */
export interface MapNpcDef {
  id: string;
  name: string;
  /** Picture id (art type "npcs"). */
  pic: string;
  emoji?: string;
  x: number;
  y: number;
  /** It walks inside this rectangle; missing = it stays on its square. */
  area?: MapArea;
  role?: NpcRole;
}

/** Phase 28: where a villager is now. */
export interface NpcSpot {
  id: string;
  x: number;
  y: number;
}

/** Phase 28: a villager talks to the player who asked. */
export interface NpcDialoguePayload {
  npcId: string;
  name: string;
  pic: string;
  lines: DialogueLine[];
  role?: NpcRole;
  /** Gold of the service for this player (0 = free). */
  cost?: number;
  /** Why the service cannot be used now. */
  unavailable?: string;
}

/** Phase 29: where a visible enemy is now. */
export interface PatrolSpot {
  id: string;
  x: number;
  y: number;
  /** Who fights when it touches a player, the leader first. */
  enemies: string[];
  elite?: boolean;
  /** It is running after a player. */
  chasing?: boolean;
}

export interface BlueCreatureState {
  regionId: string;
  x: number;
  y: number;
  tier?: 1 | 2 | 3;
}

export interface SecretQuestionState {
  question: string;
  options: [string, string, string];
  correctIndex: number;
  authorName: string;
}

/** Phase 29: only the monsters of an Invasión; the rest are PatrolSpot. */
export interface RoamingMonster {
  id: string;
  name: string;
  x: number;
  y: number;
  /** Phase 19: a monster of an Invasión event (drawn in purple). */
  invader?: boolean;
}

/** Phase 19: kinds of game master events (live from the GM panel or timed from the editor). */
export type GmEventKind = 'oro' | 'exp' | 'ambos' | 'invasion' | 'tesoro' | 'jefe';

/** Phase 19: an event running in a room (never saved). */
export interface GmEventPublic {
  id: string;
  kind: GmEventKind;
  source: 'live' | 'timed';
  /** Short Spanish label ("Doble oro", "Invasión (3)..."). */
  label: string;
  endsAt: number;
}

/** Phase 19: a timed event that starts later (HUD tooltip). */
export interface GmUpcomingEvent {
  label: string;
  startsAt: number;
}

/** Phase 19: a Búsqueda del tesoro chest on the map. */
export interface GmChest {
  id: string;
  x: number;
  y: number;
  rarity: ItemRarity;
}

/** Phase 19: an Asalto de jefe marker on the map. */
export interface GmBossMarker {
  id: string;
  x: number;
  y: number;
  name: string;
}

/** Phase 19: what the GM panel can pick from. */
export interface GmCatalog {
  enemyLists: Array<{ id: string; name: string; enemies: string[] }>;
  bosses: Array<{ regionId: string; name: string; mechanic: string | null }>;
  rarities: ItemRarity[];
}

export interface GmStartEventPayload {
  kind: GmEventKind;
  minutes: number;
  /** Invasión: 1-10 monsters; Búsqueda del tesoro: 1-8 chests. */
  count?: number;
  /** Invasión: 0-50. */
  elitePct?: number;
  /** Búsqueda del tesoro. */
  rarity?: ItemRarity;
  /** Asalto de jefe: region whose boss appears. */
  bossRegion?: string;
}

/** Phase 27: a decoration placed on a map; x,y is its bottom-left square. */
export interface DecorPiece {
  /** A DECOR_DEFS id. */
  id: string;
  x: number;
  y: number;
  /** Only when it differs from the piece's default. */
  blocks?: boolean;
  /** Turns of 90 degrees clockwise (pieces that can turn). */
  rot?: 1 | 2 | 3;
}

export interface RegionMap {
  id: string;
  name: string;
  subtitle: string;
  modifierLabel?: string;
  theme: RegionTheme;
  width: number;
  height: number;
  tiles: TileType[][];
  spawn: { x: number; y: number };
  portals: PortalDef[];
  chests: ChestDef[];
  /** Phase 18: hidden secret spots of this map (from the map file or the code). */
  secrets?: MapSecretDef[];
  /** Phase 18: visible triggers (signs and NPCs) drawn on the map. */
  signs?: MapSignDef[];
  /** Phase 27: decorations on top of the ground. */
  decor?: DecorPiece[];
  /** Phase 28: villagers of this map. */
  npcs?: MapNpcDef[];
  /** Phase 38: veins and plants to gather. */
  nodes?: MapNodeDef[];
  /** Phase 30: the weather changes between these (none: always clear). */
  weather?: WeatherId[];
  /** Phase 35: patrols cannot enter these rectangles. */
  safeZones?: MapArea[];
  /** Phase 28: inside a house (no fights, inside lighting). */
  interior?: boolean;
  /** Phase 18: changes when trigger switches change squares of this map (the client redraws). */
  switchKey?: string;
  /** Phase 6: world tier (1-5) and enemy level range. */
  tier?: number;
  minLv?: number;
  maxLv?: number;
  /** Phase 6: mini worlds use the enemies and boss of this region. */
  parentRegionId?: string;
}

/** Phase 35: Calor of a player in Solceniza. */
export interface HeatNews {
  id: string;
  heat: number;
  hp: number;
  warn?: string;
  /** Phase 41: stepped on lava here: the HP lost. */
  lava?: { x: number; y: number; damage: number };
}

/** Phase 6: confirm card for entering a world early (Pase de Riesgo). */
export interface RiskPassPrompt {
  portalX: number;
  portalY: number;
  targetRegionId: string;
  targetName: string;
  price: number;
  recommendedLevel: number;
  tier: number;
  minLv: number;
  maxLv: number;
  payerGold: number;
}

/** Phase 22: combat action of a skill tree or scroll skill ("tree:" + skill id, see skills.ts). */
export type TreeAction = `tree:${string}`;
/** Phase 37: one of BATTLE_ITEMS, e.g. "item:bomba_ignea". */
export type ItemAction = `item:${string}`;

export type SkillNodeId =
  | 'martial_1'
  | 'martial_2'
  | 'martial_3'
  | 'guard_1'
  | 'guard_2'
  | 'guard_3'
  | 'focus_1'
  | 'focus_2'
  | 'focus_3';

export interface SkillNodeDef {
  id: SkillNodeId;
  branch: 'Marcial' | 'Baluarte' | 'Arcano';
  tier: 1 | 2 | 3;
  name: string;
  kind: 'passive' | 'active';
  cost: number;
  requires?: SkillNodeId;
  description: string;
  combatAction?: 'skill_safe' | 'skill_shield' | 'skill_pierce';
  facts?: SkillFacts;
}

export type BuildIndex = 0 | 1;
/** Phase 48B: what a build keeps. */
export interface CombatBuild {
  loadout: string[];
  loadoutKnown?: string[];
  row?: CombatRow;
}

/** Phase 48B: what a skill does, for the filters of the Combate menu. */
export type SkillKind = 'damage' | 'heal' | 'shield' | 'status';
/** Phase 48B: the same facts a tree skill has in its data, for the skills that are not from a tree. */
export interface SkillFacts {
  target: 'enemy' | 'enemies' | 'self' | 'weakest' | 'party';
  kinds: SkillKind[];
}

export interface PlayerState {
  id: string;
  token: string;
  name: string;
  playerClass: PlayerClass;
  race?: Race;
  subclass?: SubclassId | null;
  x: number;
  y: number;
  regionId: string;
  hp: number;
  maxHp: number;
  /** DEF stat (damage reduction = min(0.5, DEF/(DEF+60))). Field name kept from the old CA. */
  ac: number;
  /** ATK stat (+2% damage per point). */
  attackMod: number;
  /** Extra crit chance in percent (separate roll when the 2d6 was not a crit). */
  critBonus?: number;
  gold: number;
  xp: number;
  level: number;
  skillPoints: number;
  unlockedSkills: SkillNodeId[];
  unlockedMythics?: MythicId[];
  luckBonus: number;
  inventory: Record<string, number>;
  shopUpgrades?: Record<string, number>;
  equippedWeaponId: string | null;
  equippedArmorId: string | null;
  equippedAmuletId: string | null;
  /** Phase 52: amulets of level 10 and 20 (missing = empty). */
  equippedAmulet2Id?: string | null;
  equippedAmulet3Id?: string | null;
  /** Phase 52: pieces of the boss sets made so far. All of them count at once. */
  trophies?: string[];
  /** Phase 52: max HP added by 2 trophies of Gruk. */
  trophyHpBonus?: number;
  /** Forge level (+1..+5) per item id. */
  itemUpgrades?: Record<string, number>;
  /** Phase 38: element, gems and traits per item id. */
  itemMods?: Record<string, ItemMods>;
  /** Equipped maldita items whose curse was paid off. */
  cursesLifted?: string[];
  /** Max HP currently removed by Pacto de Sangre. */
  hpPenalty?: number;
  /** Regions whose boss legendary this player already got. */
  legendaryClaimed?: string[];
  redeemedCodes: string[];
  /** Test code: what it adds now to each stat (missing = off). */
  testBoost?: { hp: number; atk: number; def: number; luck: number };
  tavernPlays?: number[];
  /** Phase 31: main story steps already paid to this player (another room does not pay them again). */
  storyDone?: string[];
  /** Phase 32: side quests already paid to this player. */
  sideDone?: string[];
  /** Phase 10: spins since the last jackpot (60 = next one is a jackpot). */
  slotPity?: number;
  /** Phase 10: spins in a row without a prize (Fever after 3). */
  slotDry?: number;
  /** Phase 10: Fichas Doradas (free spins from boss wins). */
  goldenTokens?: number;
  /** Phase 35: Calor in Solceniza (0-100), and steps since it last went up. */
  heat?: number;
  heatSteps?: number;
  /** Phase 9: max HP added by Guardián (+10%). */
  subclassHpBonus?: number;
  /** Phase 9: 2 = subclass already uses the Phase 9 effects (old flat perks removed). */
  subclassV?: number;
  /** Phase 21B: 1 = this save already went through the pacing rebalance. */
  balanceV?: number;
  /** Phase 21B: rebalance message the player has not seen yet. */
  rebalanceNotice?: string;
  /** Phase 11: Grimorio ids found, met or beaten by the group (item ids, enemy:<id>, boss:<region>, elite:<trait>). */
  discovered?: string[];
  /** Phase 22: rank (1-3) of each learned skill of the subclass tree. */
  talents?: Record<string, number>;
  /** Phase 22: skills learned from scrolls. */
  scrolls?: string[];
  /** Phase 22: skills equipped (combat actions, max 4). */
  loadout?: string[];
  /** Phase 45: skills learned when the loadout was chosen. Only newer ones fill an empty slot by themselves. */
  loadoutKnown?: string[];
  /** Phase 48: row chosen in the Combate menu (none = the one of the race and class). */
  row?: CombatRow;
  /** Phase 48B: which of the 2 builds is in use. Its skills and row are `loadout`, `loadoutKnown` and `row`. */
  build?: BuildIndex;
  /** Phase 48B: the build that is not in use (none = still a copy of the one in use). */
  otherBuild?: CombatBuild;
  /** Phase 48B: names of the 2 builds ('' = its number). */
  buildNames?: [string, string];
  /** Phase 48B: skills seen in the Combate menu. The others are new. */
  skillsSeen?: string[];
  /** Phase 40: title chosen (none = the newest one). */
  title?: string;
  /** Phase 11: collection reward steps already paid (0-4). */
  collectionClaimed?: number;
  /** Phase 37: materials, known recipes (ids of RECIPES) and upgrades that went well with Bruno. */
  materials?: Materials;
  recipes?: string[];
  brunoUpgrades?: number;
  /** Phase 37: FORGE_VERSION of the armor stats of this save. */
  forgeV?: number;
  connected: boolean;
}

export type PublicPlayerState = Omit<PlayerState, 'token'> & {
  /** Phase 8: computed, never saved. EXP multiplier for being behind the highest player (2, 3 or 4). */
  catchupMult?: number;
  /** Phase 8: computed, never saved. 4+ levels behind the highest connected player. */
  aprendiz?: boolean;
};

export type RoomPhase = 'lobby' | 'playing' | 'event' | 'combat';

/** Phase 21: every status. Players and enemies can have any of them. Names, texts and limits in STATUS_DEFS. */
export type StatusKind =
  | 'burn'
  | 'poison'
  | 'stun'
  | 'frozen'
  | 'fury'
  | 'weak'
  | 'slow'
  | 'shield'
  | 'regen'
  | 'chilled'
  | 'cursed'
  | 'sentenced'
  | 'exposed';
/** Phase 49: two statuses that react (see combos.ts). */
/** Id of a combo made in the editor. */
export type ComboId = string;

export interface StatusDef {
  id: StatusKind;
  name: string;
  emoji: string;
  color: string;
  /** One line for the tap/hover text and the Grimorio. */
  text: string;
  /** Can stack (Veneno in Pantano de Bruma). */
  stacks?: boolean;
  maxTurns: number;
  /** When a turn is counted: at the start or at the end of the owner's turn, or at the end of the round (Sentenciado). */
  counts: 'start' | 'end' | 'round';
  /** The portrait glows with the colour of the highest one. */
  strength: number;
}

/** Phase 21: something a status did, so the screen can show it on its own (never mixed into a hit). */
export interface StatusEvent {
  seq: number;
  /** Player or enemy id. */
  targetId: string;
  kind: StatusKind;
  type: 'damage' | 'heal' | 'absorb' | 'lost-turn' | 'combo';
  amount: number;
  /** Phase 49: which one, when `type` is combo. `amount` is the life it took. */
  combo?: ComboId;
}

/** Phase 4: effect of an enemy's every-3rd heavy attack. */
export type EnemySpecial = 'poison' | 'burn' | 'weaken' | 'slow' | 'shield' | 'plain';
/** Phase 8: Formación role of one of 3 enemies. */
export type FormationRole = 'guardian' | 'tirador' | 'sanador';
export type EliteTrait = 'vampirico' | 'espinoso' | 'explosivo' | 'veloz' | 'protector' | 'maldito';
export type BossMechanic =
  | 'gold_thief'
  | 'charge'
  | 'freeze'
  | 'swap'
  | 'regrow'
  | 'armor'
  | 'wave'
  | 'mirror'
  | 'dragon'
  | 'shifting';

/** Per-boss mechanic state (server bookkeeping, also read by the UI). */
export interface BossMechState {
  /** Mechanic in use now (the Emperador switches it). */
  active: Exclude<BossMechanic, 'shifting'> | null;
  charging?: boolean;
  chargeDamage?: number;
  freezeTargetId?: string | null;
  freezeCancelled?: boolean;
  swap?: 'pending' | 'done';
  lastHitType?: string;
  lastHitRound?: number;
  brokenRound?: number;
  /** Emperador: 25% steps already used (1..3). */
  shiftSteps?: number;
}

export interface CombatStatus {
  kind: StatusKind;
  turns: number;
  /** Player who applied it (item traits). */
  sourceId?: string;
  /** Damage multiplier for burn/poison (Corazón de Ceniza). */
  mult?: number;
  /** Phase 5: poison stacks (Pantano de Bruma, max 3). */
  stacks?: number;
  /** Phase 21: Escudo points left. */
  amount?: number;
  /** Phase 21: Congelado already gave its extra damage to one hit. */
  cracked?: boolean;
  /** Phase 36: Débil from the Espíritu de Humo: Defender takes it off. */
  smoke?: boolean;
  /** Phase 46 Sentenciado: it happens at the end of this round. */
  dueRound?: number;
  /** Phase 21: put on during the owner's own turn, so the end of that turn does not count. */
  fresh?: boolean;
}

/** Phase 48: where a fighter stands. */
export type CombatRow = 'front' | 'back';
/** Phase 48: what an enemy does in a fight, besides attacking (ENEMY_ACTS). */
export type EnemyAct = 'healer' | 'guard' | 'archer' | 'bruiser';

export interface CombatEnemy {
  id: string;
  name: string;
  isBoss?: boolean;
  /** 3 only for the bosses with three phases (Dragón de Ceniza). */
  bossPhase?: 1 | 2 | 3;
  statuses?: CombatStatus[];
  hp: number;
  maxHp: number;
  /** DEF stat. */
  ac: number;
  level: number;
  /** Base damage per hit before the 0.7-1.3 spread. */
  dmg: number;
  initiativeMod: number;
  role?: 'normal' | 'tank' | 'glass';
  /** Attacks made so far; every 3rd one is heavy. */
  attacksMade?: number;
  /** Phase 4: what the heavy attack does. */
  special?: EnemySpecial;
  /** Phase 4: elite trait (gold name). */
  elite?: EliteTrait;
  /** Phase 6: second elite trait (tiers 4-5). */
  elite2?: EliteTrait;
  /** Phase 6: two heavy-attack effects that alternate (tier 3+). */
  specials?: EnemySpecial[];
  /** Phase 6: heavy attack every N attacks (by world tier). */
  heavyEvery?: number;
  /** Phase 4: boss mechanic. */
  mechanic?: BossMechanic;
  mech?: BossMechState;
  /** Short warning shown on the card (next boss move). */
  alert?: string | null;
  /** Explosivo already went off. */
  exploded?: boolean;
  /** Phase 5: already came back once (Ruinas del Olvido). */
  revived?: boolean;
  /** Phase 7: action type that deals +25% to this enemy (PvE only). */
  weakness?: WeaknessKind;
  /** Phase 7: player this enemy will attack next (planned in advance). */
  intentTargetId?: string | null;
  /** Phase 7: what this enemy will do next (sent to clients, recomputed each update). */
  intent?: EnemyIntent | null;
  /** Phase 8: Formación role (3-enemy fights without an elite). */
  formation?: FormationRole;
  /** Phase 48: its job in the fight. It also says its row. */
  act?: EnemyAct;
  /** Phase 48: round of the next heal of a Sanador. */
  healRound?: number;
  /** Phase 48: card line of that heal. Recomputed each update. */
  healText?: string | null;
  /** Phase 13: move this enemy telegraphs one round ahead (Valderroble goblins). */
  tellMove?: EnemyTellKind;
  /** Phase 13: telegraphed move in progress. */
  tell?: EnemyTell | null;
  /** Phase 13: round of its next telegraph. */
  nextTellRound?: number;
  /** Phase 13: card line for the telegraph ("Va a robar una poción: golpéalo esta ronda"). Recomputed each update. */
  tellText?: string | null;
  /** Phase 50: big move of a boss in its last phase. It has its own warning, so it does not wait for the others. */
  bigMove?: BossBigMove;
  /** Phase 50: the big move announced now. */
  bigTell?: EnemyTell | null;
  /** Phase 50: first round in which the next big move can be announced. */
  nextBigRound?: number;
  /** Phase 50: card line of the big move. Recomputed each update. */
  bigText?: string | null;
  /** Phase 13: summoned by a boss (no monster keys). */
  summoned?: boolean;
  /** Phase 13: area captain (area id) that gives a key piece. */
  captainOf?: string;
  /** Phase 32: the monster of a hunt (its id). */
  huntOf?: string;
  /** Phase 33: stronger than the rest of its area. */
  miniBoss?: boolean;
  /** Phase 33: every hit leaves the target Débil, unless it defends. */
  hitWeak?: boolean;
  /** Phase 33: its next attack goes to the villager of the goal. */
  onVillager?: boolean;
}

/** Phase 33: some fights ask for something more, for extra EXP. */
export type CombatGoal =
  /** The villager is still standing at the end. */
  | { kind: 'protect'; name: string; pic: string; emoji: string; hp: number; maxHp: number }
  /** The fight is won when these rounds are over. */
  | { kind: 'survive'; rounds: number };

/** Phase 13: telegraphed enemy moves. */
export type EnemyTellKind =
  | 'steal' | 'howl' | 'aim' | 'cover' | 'bomb' | 'horn' | 'chant' | 'charge' | 'web' | 'lob' | 'bite' | 'shadow'
  // Phase 36: Solceniza
  | 'swell' | 'magma' | 'blessing' | 'burrow' | 'smoke' | 'strike' | 'venom' | 'oath' | 'kindle' | 'gust'
  // Phase 50: the big moves of the bosses
  | BossBigMove;

/** Phase 50: Garrotazo (Gruk) and Aliento del Fin (Dragón de Ceniza). */
export type BossBigMove = 'smash' | 'doom';

export interface EnemyTell {
  kind: EnemyTellKind;
  announcedRound: number;
  /** Round in which it happens (on the enemy's turn; cover lasts that whole round). */
  dueRound: number;
  /** A player, or the ally of a Bendición. */
  targetId?: string | null;
  /** Steal: a player hit it after the warning. */
  hit?: boolean;
  /** Lob: damage it took after the warning. */
  damage?: number;
}

/** Phase 13: action groups a Trampa Trasga can catch. */
export type TrapKind = 'attack' | 'skill' | 'luck' | 'special';

/** Phase 7: the 4 big + 2 small combat buttons. */
export type CombatGroup = 'attack' | 'skills' | 'luck' | 'defend' | 'items' | 'team';
/** Phase 7: enemy weakness = which button hits harder. */
export type WeaknessKind = 'attack' | 'skill' | 'luck';

export interface EnemyIntent {
  targetId: string | null;
  targetName: string;
  heavy: boolean;
  area: boolean;
  /** Estimated damage to the target (after its Defense). */
  dmg: number;
  /** Phase 50: the big move comes in its next turn. */
  big?: BossBigMove;
  /** Short effect text (Veneno, Quemadura, Escudo...). */
  effect?: string;
  /** Boss: next mechanic. */
  mechanic?: string;
}

/** Phase 7: what one action would do, computed on the server with the real formulas. */
export interface ActionPreview {
  /** Max 4 words: "~34 daño", "¡Lo mata!", "Cura ~28". */
  short: string;
  /** Full explanation for the tooltip. */
  detail: string;
  kills?: boolean;
  weak?: boolean;
}

export interface CombatAdvice {
  group: CombatGroup;
  /** Exact action inside the group, when there is one. */
  action?: string;
  targetId?: string;
  /** Max 6 words. */
  reason: string;
}

/** Phase 7: guide for the player who acts now (computed per update, never saved). */
export interface CombatGuide {
  playerId: string;
  /** previews[action][targetId or "_"] */
  previews: Record<string, Record<string, ActionPreview>>;
  advice: CombatAdvice | null;
}

export interface CombatTurnEntry {
  id: string;
  kind: 'player' | 'enemy';
  name: string;
  initiative: number;
  initiativeRoll: number;
}

export interface DiceRollBreakdown {
  actorId: string;
  actorName: string;
  actorKind: 'player' | 'enemy';
  targetId?: string;
  targetName?: string;
  actionType:
    | 'attack'
    | 'luck'
    | 'special'
    | 'skill_safe'
    | 'skill_shield'
    | 'skill_pierce'
    | 'skill_race'
    | 'tree'
    | 'spirit'
    | 'defend'
    | 'potion'
    | 'bomb'
    | 'duo'
    | 'trio'
    | 'support'
    | 'relay'
    | 'rescue'
    | 'skip';
  /** Phase 22: skill used by a 'tree' action. */
  skillId?: string;
  /** Duo attack: the ally who joined it. */
  partnerId?: string;
  partnerName?: string;
  /** Phase 8: Ataque Trío second ally. */
  partner2Id?: string;
  partner2Name?: string;
  luckOutcome?: 'jackpot' | 'backfire';
  /** Phase 50: big move of a boss, to show who it reaches. */
  big?: BossBigMove;
  headline?: string;
  d20?: number;
  targetAc?: number;
  hit?: boolean;
  critical?: boolean;
  fumble?: boolean;
  damageTotal?: number;
  healAmount?: number;
  summary: string;
  /** Phase 7: one plain line for the big feedback text. */
  plain?: string;
  /** Phase 7: extra damage from hitting a weakness. */
  weakBonus?: number;
}

export interface DuoRequestState {
  id: string;
  fromId: string;
  fromName: string;
  toId: string;
  toName: string;
  targetId: string;
  expiresAt: number;
  /** Phase 8: Ataque Trío asks two allies (toIds). */
  trio?: boolean;
  toIds?: string[];
  toNames?: string[];
  accepted?: string[];
  declined?: string[];
}

/** Phase 8: Apoyo of the current round (Animar / Cubrir). */
export interface SupportState {
  round: number;
  /** Name of who used it this round. */
  animar?: string | null;
  cubrir?: string | null;
  usedIds: string[];
}

export interface CombatState {
  /** Phase 38: statuses that last 1 turn less on each player (armor elements). Set when the fight starts. */
  resists?: Record<string, StatusKind[]>;
  id: string;
  /** Phase 54: server time at the start. The background keeps the day or night of that moment. */
  startedAt?: number;
  mode: 'pve' | 'pvp';
  isBoss?: boolean;
  isBlueCreature?: boolean;
  round: number;
  enemies: CombatEnemy[];
  turnOrder: CombatTurnEntry[];
  turnIndex: number;
  defendingIds: string[];
  potionsLeftByPlayer: Record<string, number>;
  /** Turns left before each skill is ready again, per player. Key: special | skill_safe | skill_pierce | skill_shield. */
  cooldownsByPlayer: Record<string, Record<string, number>>;
  /** Phase 47: Maná of each player (level 5+). Who is missing here still has what the fight started with. */
  manaByPlayer?: Record<string, number>;
  /** Phase 48: row of each player in this fight (PvE). */
  rows?: Record<string, CombatRow>;
  /** Suerte wins in a row, per player. Ends with the fight. */
  luckStreakByPlayer: Record<string, number>;
  /** Boss: players still to be attacked this round. */
  bossQueue?: string[];
  mythicsUsedByPlayer?: Record<string, MythicId[]>;
  urielRoundsByPlayer?: Record<string, number>;
  raphaelChargeByPlayer?: Record<string, number>;
  perfectDodgesByPlayer?: Record<string, number>;
  godlyCurse?: boolean;
  playerStatuses?: Record<string, CombatStatus[]>;
  /** Phase 21: last things the statuses did, oldest first. */
  statusEvents?: StatusEvent[];
  /** Phase 21: who lost their last turn (nobody loses two in a row). */
  lostTurnIds?: string[];
  /** Phase 21: ids in normal turn order while someone is Lento. */
  slowBaseOrder?: string[];
  /** Per-player item trait state for this fight (see server/src/traits.ts). */
  traitState?: Record<string, Record<string, number>>;
  /** Phase 3: shared Duo bar (0-100). Resets each fight. */
  duoBar?: number;
  /** Pending Duo invitation, waiting for the ally's answer. */
  duoRequest?: DuoRequestState | null;
  /** Active Relevo: the receiver acts now in the giver's turn. */
  relay?: { giverId: string; receiverId: string } | null;
  /** Phase 8: Apoyo of this round. */
  support?: SupportState | null;
  /** Allies already revived with Rescate this fight. */
  rescuedIds?: string[];
  /** Phase 4: gold stolen by the Rey Trasgo, per player (returned x2 on victory). */
  stolenGold?: Record<string, number>;
  /** Phase 5: the map rule of this fight (see server/src/regionTraits.ts). */
  region?: RegionCombatState | null;
  lastRoll: DiceRollBreakdown | null;
  log: string[];
  /** Phase 7: previews and advice for the acting player (only in public state). */
  guide?: CombatGuide | null;
  /** Phase 22: skills each player brought to this fight (combat actions). */
  loadouts?: Record<string, string[]>;
  /** Phase 49: last action of each player, for the skill chains. */
  lastActions?: Record<string, string>;
  /** Phase 9: short race/subclass lines for the plain feedback of the current action. */
  raceFeed?: string[];
  /** Damage reduction of each player right now (only in public state). */
  reductions?: Record<string, DamageReductionInfo>;
  /** Phase 33: goal of this fight, if it has one. */
  goal?: CombatGoal;
  /** Phase 19: fight started by the game master (a boss gives no boss key). */
  gmFight?: boolean;
  /** Phase 19: Asalto de jefe event this boss belongs to (ends it when beaten). */
  gmBossEventId?: string;
}

/** What cuts the damage a player takes right now. pct > 0 = less damage, pct < 0 = more damage. */
export interface DamageReductionInfo {
  /** Total of all parts, in percent (can be negative). */
  total: number;
  parts: { label: string; pct: number }[];
  /** Extra cut from a perfect / medium dodge, applied on top of total. */
  dodgePerfect: number;
  dodgeMedium: number;
  /** Phase 15: Elfo triple dodge ladder (index = perfects), set only for an Elfo. */
  elfDodge?: number[];
}

/** Phase 35: where an enemy stands in a fight. */
export type FireSpot = 'left' | 'centre' | 'right';

export interface RegionCombatState {
  id: string;
  name: string;
  desc: string;
  /** Phase 13 Trampas Trasgas: action trapped this round. */
  trap?: TrapKind | null;
  /** Phase 35 Suelo Ardiente: spot on fire this round and the next one. */
  fire?: FireSpot | null;
  fireNext?: FireSpot | null;
  /** Phase 36: the second spot, when the Dragón de Ceniza burns two. */
  fire2?: FireSpot | null;
  fireNext2?: FireSpot | null;
  /** Abismo de Cristal: damage stored in the crystals. */
  crystal?: number;
  /** Plano Astral: turn order is currently reversed. */
  reversed?: boolean;
  /** Phase 45: times the rule triggered: the client shows the ones after the last `n` it saw. `id`: on whom. */
  procs?: Array<{ n: number; text: string; id?: string }>;
  /** Ventisca: last action of each player. */
  lastAction?: Record<string, string>;
}

export interface BoardTaskState {
  portalKey: string;
  destination: string;
  kind: 'combat' | 'event';
  progress: number;
  target: number;
}

export interface QuestBoardPayload {
  portalKey: string;
  destination: string;
  combatTarget: number;
  eventTarget: number;
  status: 'open' | 'active' | 'done';
  kind?: 'combat' | 'event';
  progress?: number;
  target?: number;
}

export interface QuestState {
  id: string;
  title: string;
  type: 'combat' | 'portal' | 'event';
  progress: number;
  target: number;
  rewardGold: number;
  rewardXp: number;
}

export interface TavernResultPayload {
  die1: number;
  die2: number;
  total: number;
  bet: number;
  payout: number;
  net: number;
  headline: string;
  summary: string;
  room: PublicRoomState;
}

/** Phase 43: the messages over the map, by colour. */
export type FeedKind = 'loot' | 'reward' | 'party' | 'warn';

/** An entry of the server log. `info` is only flavour and is never sent. */
export interface LogEntry {
  kind: FeedKind | 'info';
  message: string;
  /** Only this player reads `message`; the rest read `others`, if there is one. */
  playerId?: string;
  others?: string;
}

export interface CombatEndedPayload {
  victory: boolean;
  summary: string;
  xpGained: number;
  goldGained: number;
  /** Per-player rewards (EXP and gold depend on each player's level). */
  xpByPlayer?: Record<string, number>;
  goldByPlayer?: Record<string, number>;
  /** Items dropped per player after a win. */
  lootByPlayer?: Record<string, LootDrop[]>;
  /** Phase 37: materials and blueprints per player. */
  craftByPlayer?: Record<string, CraftGain>;
  lastRoll?: DiceRollBreakdown | null;
  /** Phase 21: last status events of the fight (a burn can win it). */
  statusEvents?: StatusEvent[];
  room: PublicRoomState;
}

export interface SlotSpinPayload {
  /** hold = first stop, the player may hold reels and re-spin the rest once; done = paid. */
  stage: 'hold' | 'done';
  reels: SlotSymbol[];
  /** Reels that were re-spun (done stage after Retener). */
  respun?: boolean[];
  bet: number;
  ficha: boolean;
  fever: boolean;
  /** ms left to answer in the hold stage. */
  holdMs?: number;
  prize: SlotPrize;
  jackpot: boolean;
  gold: number;
  mythicId?: MythicId;
  itemName?: string;
  /** Bag full: the player chooses to sell or swap this item. */
  pendingItem?: { itemId: string; itemName: string; sellPrice: number };
  summary: string;
  room: PublicRoomState;
}

export interface PublicEventChoice {
  id: string;
  label: string;
}

export type EventTriggerType = 'event' | 'portal';
export type EventSource = 'ai' | 'cache' | 'fallback';

export interface ActiveEventState {
  id: string;
  title: string;
  narration: string;
  choices: PublicEventChoice[];
  votes: Record<string, string>;
  triggeredByName: string;
  triggerType: EventTriggerType;
  source: EventSource;
  startedAt: number;
}

export interface EventEffectsSummary {
  hpDelta?: number;
  xpDelta?: number;
  /** Phase 20: EXP each player really got (depends on their level). */
  xpByPlayer?: Record<string, number>;
  goldDelta?: number;
  summary: string;
}

export interface EventOutcomePayload {
  eventTitle: string;
  winningChoiceLabel: string;
  outcomeNarration: string;
  effects: EventEffectsSummary;
  room: PublicRoomState;
}

export interface PublicRoomState {
  /** Phase 30: clock of the server (day, night and weather are the same for the whole room). */
  serverNow?: number;
  code: string;
  hostId: string;
  phase: RoomPhase;
  regionId: string;
  players: PublicPlayerState[];
  map: RegionMap;
  activeEvent: ActiveEventState | null;
  combat: CombatState | null;
  quest: QuestState | null;
  bossKeys: string[];
  monsterKeys?: Record<string, number>;
  roamingMonsters?: RoamingMonster[];
  blueCreature?: BlueCreatureState | null;
  secretRoomUnlocked?: boolean;
  sanctumKey?: boolean;
  celestialDefeated?: number;
  visitedRegions?: string[];
  unlockedPortals?: string[];
  boardTasks?: BoardTaskState[];
  /** Phase 6: destination worlds opened early with a Pase de Riesgo. */
  riskPasses?: string[];
  /** Phase 10: shared slot machine jackpot. */
  slotBote?: number;
  /** Phase 21B: when this map's boss can be fought again (ms timestamp, 0 = now). */
  bossReadyAt?: number;
  /** Phase 13: key pieces found by the room (e.g. "valderroble:aldea"). */
  keyPieces?: string[];
  /** Phase 13: hidden secret spots already found (ids). */
  secretSpotsFound?: string[];
  /** Phase 35: floors whose stairs down are open, and shortcut stones found (map ids). */
  openStairs?: string[];
  /** Phase 51: floors whose captain or switches are done. */
  floorsBeaten?: string[];
  shortcuts?: string[];
  /** Phase 35: switches of the current floor that open its stairs. */
  floorSwitches?: { pressed: number; total: number };
  /** Phase 24B: explored squares of the current map (see fog.ts). */
  explored?: string;
  /** Phase 18: how many secret spots (without key pieces) each map has, for the Grimorio. */
  secretCounts?: Record<string, number>;
  /** Phase 18: enemy names of maps whose enemy list was set in the editor, for the Grimorio. */
  mapEnemies?: Record<string, string[]>;
  /** Phase 19: live and timed events running in this room. */
  gmEvents?: GmEventPublic[];
  /** Phase 19: next timed events (HUD tooltip). */
  gmUpcoming?: GmUpcomingEvent[];
  /** Phase 19: Búsqueda del tesoro chests on the current map. */
  gmChests?: GmChest[];
  /** Phase 19: Asalto de jefe marker on the current map. */
  gmBoss?: GmBossMarker | null;
  /** Phase 28: where the villagers of the current map are. */
  npcs?: NpcSpot[];
  /** Phase 38: nodes of this map already gathered, and when each one is back (server time). */
  nodesBackAt?: Record<string, number>;
  /** Phase 29: visible enemies of the current map. */
  patrols?: PatrolSpot[];
  /** Phase 31: main story progress. `xp` = EXP of the current step, before each player's multipliers. */
  story?: StoryState & { xp: number };
  /** Phase 32: side quests of the room. */
  side?: PublicSide;
}

/** Phase 20: sent to a player who levelled up (several levels at once come together). */
export interface LevelUpPayload {
  fromLevel: number;
  toLevel: number;
  gains: { hp: number; atk: number; def: number };
  /** What the new levels unlocked, ready to show. */
  unlocks: string[];
  milestones: MilestoneReward[];
  /** New title, if it changed. */
  title?: string;
}

export interface MilestoneReward {
  level: number;
  rarity: ItemRarity;
  gold: number;
  itemId?: string;
  itemName?: string;
  /** Bag full: the item was sold for this much gold. */
  soldFor?: number;
}

export interface GiftReceivedPayload {
  fromName: string;
  itemId?: string;
  itemName?: string;
  qty?: number;
  gold?: number;
}

export interface JoinSuccessPayload {
  room: PublicRoomState;
  playerId: string;
  playerToken: string;
}

export interface CreateRoomPayload {
  playerName: string;
  race: Race;
}

export interface JoinRoomPayload {
  roomCode: string;
  playerName: string;
  race: Race;
  playerToken?: string;
}

export interface ReconnectRoomPayload {
  roomCode: string;
  playerToken: string;
}

export interface MovePayload {
  direction: Direction;
  /** Number of the step, sent back in move_ack. */
  seq?: number;
  /** Map the step was made on: a step that arrives after the group travelled does not count. */
  regionId?: string;
}

/** The answer to every step, done or refused: where my player really is. */
export interface MoveAckPayload {
  seq: number;
  /** Missing when I am not in a room. */
  at?: { x: number; y: number; regionId: string };
}

export interface PartyTeleportedPayload {
  room: PublicRoomState;
  fromRegionName: string;
  toRegionName: string;
  triggeredByName: string;
}

export interface ServerToClientEvents {
  room_joined: (payload: JoinSuccessPayload) => void;
  room_state: (room: PublicRoomState) => void;
  player_moved: (payload: { playerId: string; x: number; y: number; regionId: string }) => void;
  /** Sent for every numbered player_move, before anything that the step causes. */
  move_ack: (payload: MoveAckPayload) => void;
  roaming_moved: (monsters: RoamingMonster[]) => void;
  /** Phase 28 */
  /** Phase 29: only the enemies that moved or came back. */
  patrols_moved: (payload: { regionId: string; patrols: PatrolSpot[] }) => void;
  npcs_moved: (payload: { regionId: string; npcs: NpcSpot[] }) => void;
  npc_dialogue: (payload: NpcDialoguePayload) => void;
  /** Phase 31: chapter cards, scenes and finished steps, to show in order. */
  story_beats: (payload: { beats: StoryBeat[] }) => void;
  /** Phase 45: everybody finished the cutscene: the group can move again. */
  scene_over: () => void;
  blue_creature_moved: (creature: BlueCreatureState | null) => void;
  party_teleported: (payload: PartyTeleportedPayload) => void;
  event_started: (payload: { room: PublicRoomState }) => void;
  event_updated: (payload: { activeEvent: ActiveEventState }) => void;
  event_resolved: (payload: EventOutcomePayload) => void;
  combat_started: (payload: { room: PublicRoomState }) => void;
  combat_updated: (payload: { room: PublicRoomState; roll: DiceRollBreakdown }) => void;
  enemy_telegraph: (payload: {
    enemyName: string;
    targetPlayerId: string;
    targetPlayerName: string;
    windowMs: number;
    heavy?: boolean;
    area?: boolean;
    /** Phase 4: what this attack does (special move, boss mechanic). */
    note?: string;
    /** Phase 8: animation speed (1.5 when 2+ enemies act in a row). */
    speed?: number;
    /** Phase 15: the target is an Elfo and gets the triple dodge. */
    elfDodge?: boolean;
  }) => void;
  /** Phase 8: a friend gave you something. */
  gift_received: (payload: GiftReceivedPayload) => void;
  /** Phase 37: what happened at the workshop, only for who used it. */
  workshop_result: (payload: { ok: boolean; text: string; itemId?: string }) => void;
  /** Phase 38: somebody gathered a vein or a plant (for the animation). */
  node_gathered: (payload: { regionId: string; nodeId: string; playerId: string; material: MaterialId; amount: number }) => void;
  combat_ended: (payload: CombatEndedPayload) => void;
  /** Phase 20: only to the player who levelled up. */
  level_up: (payload: LevelUpPayload) => void;
  tavern_result: (payload: TavernResultPayload) => void;
  chest_opened: (payload: {
    playerId: string;
    playerName: string;
    rarity: ItemRarity;
    gold: number;
    xp: number;
    itemId?: string;
    itemName?: string;
    inventoryFull?: boolean;
    /** Phase 37: materials and blueprints. */
    craft?: CraftGain;
    room: PublicRoomState;
  }) => void;
  open_shop: () => void;
  open_minigame: (payload: { game: 'memory' | 'reflex' | 'chest_guess' | 'riddle' | 'arena' }) => void;
  open_secret_question: (payload: SecretQuestionState) => void;
  secret_question_result: (payload: { correct: boolean; message: string; canCustomize: boolean }) => void;
  open_quest_board: (payload: QuestBoardPayload) => void;
  /** Phase 35: the Calor of some players changed (hp too: at 100 each step hurts). `warn` = a new threshold. */
  heat_changed: (players: HeatNews[]) => void;
  portal_hint: (payload: { x: number; y: number; message: string }) => void;
  open_slot: () => void;
  /** Phase 49: the combos made in the editor, on connect and when they change. */
  combos: (list: ComboDef[]) => void;
  open_risk_pass: (payload: RiskPassPrompt) => void;
  slot_result: (payload: SlotSpinPayload) => void;
  slot_item_result: (payload: { summary: string; room: PublicRoomState }) => void;
  open_secret_portal_reqs: (payload: {
    hasFinalKey: boolean;
    hasSanctumKey: boolean;
    celestialDefeated: number;
  }) => void;
  save_code_generated: (payload: { saveCode: string }) => void;
  room_error: (payload: { message: string; code?: string }) => void;
  system_notice: (payload: { message: string; kind: FeedKind }) => void;
  /** Phase 18: a sign, NPC or trigger talks to the player who stepped on it. */
  map_dialogue: (payload: { x: number; y: number; lines: DialogueLine[] }) => void;
  /** Phase 19: big banner on every screen of the room (announcements, events starting and ending). */
  gm_banner: (payload: { text: string; kind: 'announce' | 'start' | 'end' }) => void;
  /** Phase 19: answer to the GM password. */
  gm_auth: (payload: { ok: boolean; error?: string; catalog?: GmCatalog }) => void;
  /** Phase 19: result of a GM action (only to the GM). */
  gm_result: (payload: { ok: boolean; message: string }) => void;
}

export interface ClientToServerEvents {
  create_room: (payload: CreateRoomPayload) => void;
  join_room: (payload: JoinRoomPayload) => void;
  reconnect_room: (payload: ReconnectRoomPayload) => void;
  leave_room: () => void;
  start_game: () => void;
  player_move: (payload: MovePayload) => void;
  /** Phase 28: talk to the villager next to me; the Sanador heals for gold. */
  talk_npc: (payload: { npcId: string }) => void;
  npc_heal: (payload: { npcId: string }) => void;
  vote_event: (payload: { choiceId: string }) => void;
  resolve_event_now: () => void;
  start_pvp_duel: () => void;
  combat_action: (payload: {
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
      | 'rescue';
    targetId?: string;
    qteScore?: number;
  }) => void;
  duo_request: (payload: { allyId: string; targetId?: string; trio?: boolean; allyIds?: string[] }) => void;
  combat_support: (payload: { kind: 'animar' | 'cubrir' }) => void;
  /** Phase 52: the button of an amulet, once per fight. */
  use_amulet: (payload: { itemId: string }) => void;
  duo_respond: (payload: { accept: boolean }) => void;
  /** quality for everyone; perfects (0-3) for an Elfo target (Phase 15). */
  combat_dodge: (payload: { quality?: 'perfect' | 'medium' | 'bad'; perfects?: number }) => void;
  skip_combat_turn: () => void;
  play_tavern_dice: (payload: { bet: number }) => void;
  buy_item: (payload: { itemId: string }) => void;
  use_item: (payload: { itemId: string }) => void;
  equip_item: (payload: { itemId: string; confirmCursed?: boolean; slot?: EquipSlot }) => void;
  unequip_item: (payload: { slot: EquipSlot }) => void;
  /** Phase 37: Bruno's workshop. */
  craft_item: (payload: { mats: Materials }) => void;
  upgrade_item: (payload: { itemId: string; dust?: number }) => void;
  salvage_item: (payload: { itemId: string }) => void;
  /** Phase 38 */
  infuse_item: (payload: { itemId: string; element: ElementId }) => void;
  socket_gem: (payload: { itemId: string; gem: GemId }) => void;
  remove_gem: (payload: { itemId: string; index: number }) => void;
  gather_node: (payload: { nodeId: string }) => void;
  buy_recipe: (payload: { recipeId: string }) => void;
  sell_item: (payload: { itemId: string }) => void;
  lift_curse: (payload: { slot: EquipSlot }) => void;
  drop_item: (payload: { itemId: string }) => void;
  give_item: (payload: { itemId: string; targetPlayerId: string; qty?: number }) => void;
  give_gold: (payload: { targetPlayerId: string; amount: number }) => void;
  unlock_skill: (payload: { skillId: SkillNodeId }) => void;
  /** Phase 22: one more rank of a talent, respec, and the skills for the fights. */
  learn_talent: (payload: { skillId: string }) => void;
  /** Phase 40: the title shown under the name. */
  set_title: (payload: { title: string }) => void;
  respec_talents: () => void;
  set_loadout: (payload: { skills: string[] }) => void;
  /** Phase 48 */
  set_row: (payload: { row: CombatRow }) => void;
  /** Phase 48B: use the other build, name a build, and the Combate menu was opened (no skill is new any more). */
  set_build: (payload: { build: BuildIndex }) => void;
  rename_build: (payload: { build: BuildIndex; name: string }) => void;
  skills_seen: () => void;
  /** Phase 45: my player saw the whole cutscene. */
  scene_done: () => void;
  choose_subclass: (payload: { subclassId: SubclassId }) => void;
  accept_board_task: (payload: { portalKey: string; kind: 'combat' | 'event' }) => void;
  buy_risk_pass: (payload: { portalX: number; portalY: number }) => void;
  redeem_code: (payload: { code: string }) => void;
  export_save_code: () => void;
  load_save_code: (payload: { saveCode: string }) => void;
  reset_progress: () => void;
  answer_secret_question: (payload: { choiceIndex: number }) => void;
  set_secret_question: (payload: {
    question: string;
    options: [string, string, string];
    correctIndex: number;
  }) => void;
  spin_slot: (payload?: { ficha?: boolean }) => void;
  /** Phase 10: Retener. reroll[i] = true re-spins reel i once; none = keep the result. */
  slot_finish: (payload: { reroll: boolean[] }) => void;
  slot_item_choice: (payload: { action: 'sell' | 'swap'; dropItemId?: string }) => void;
  close_slot: () => void;
  complete_minigame: (payload: {
    game: 'memory' | 'reflex' | 'chest_guess' | 'riddle' | 'arena';
    difficulty: 'normal' | 'dificil';
    score: number;
  }) => void;
  /** Phase 19: game master panel (every action is checked on the server). */
  gm_login: (payload: { password: string }) => void;
  gm_fight: (payload: { enemies?: string[]; elite?: boolean; bossRegion?: string }) => void;
  gm_announce: (payload: { text: string }) => void;
  gm_start_event: (payload: GmStartEventPayload) => void;
  gm_stop_event: (payload: { id: string }) => void;
}
