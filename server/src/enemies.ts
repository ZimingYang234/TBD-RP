import crypto from 'node:crypto';
import {
  ACT_BRUISER_HEAVY_EVERY,
  BOSS_DMG_PARTY_FACTOR,
  BOSS_HP_PARTY_FACTOR,
  ENEMY_COUNT_BY_PARTY,
  NORMAL_HP_PARTY_FACTOR,
  NORMAL_DMG_TUNING,
  ELITE_TUNING,
  areaHub,
  BOSS_MECHANIC_BY_REGION,
  BOSS_HP_MULT_BY_REGION,
  BOSS_DMG_MULT_BY_REGION,
  CAPTAIN_DMG_MULT,
  BOSS_BIG_MOVE_BY_REGION,
  BOSS_TELL_BY_REGION,
  AREA_CAPTAINS,
  GRUK_ADD,
  bigMult,
  DUAL_EFFECT_TIER,
  ELITE_CHANCE_BY_TIER,
  ELITE_DOUBLE_TRAIT_TIER,
  ELITE_TRAITS,
  HEAVY_EVERY_BY_TIER,
  worldTierMults,
  CELESTIAL_HP_MULT,
  ENEMY_ROLES,
  REGION_BOSSES,
  REGION_ENEMIES,
  NORMAL_DMG_PARTY_FACTOR,
  bossDmg,
  bossHp,
  enemyDefense,
  normalEnemyDmg,
  normalEnemyHp,
  manaFightMults,
  partyFactor,
  type BossMechanic,
  type CombatEnemy,
  type EliteTrait,
  type EnemySpecial,
  type EnemyTemplateDef,
  type HuntDef,
} from '@tbd/shared';

function partyX(avgLevel: number): number {
  return Math.max(0, avgLevel - 1);
}

/** Phase 6: the world an enemy is spawned in. `level` is the enemy level L. */
export interface WorldSpawn {
  tier: number;
  level: number;
  /** Where the fight is: some maps are tuned on their own. */
  map?: string;
}

/** The row of a map in a tuning table, or the one of its world. */
function tuningOf<T>(table: Record<string, T>, map: string | undefined): T | undefined {
  return map === undefined ? undefined : table[map] ?? table[areaHub(map)];
}

function tierIdx(tier: number): number {
  return Math.max(0, Math.min(4, Math.round(tier) - 1));
}

const EFFECT_GROUPS: EnemySpecial[][] = [['poison', 'burn'], ['weaken', 'slow'], ['shield']];

/** Phase 6: from tier 3 an enemy alternates its effect with one from another group. */
function dualSpecials(primary: EnemySpecial): EnemySpecial[] {
  const own = EFFECT_GROUPS.find((g) => g.includes(primary));
  const options = EFFECT_GROUPS.filter((g) => g !== own).flat();
  const second = options[Math.floor(Math.random() * options.length)] ?? 'weaken';
  return [primary, second];
}

function pickElites(tier: number): { elite: EliteTrait; elite2?: EliteTrait } {
  const keys = Object.keys(ELITE_TRAITS) as EliteTrait[];
  const elite = keys[Math.floor(Math.random() * keys.length)];
  if (tier < ELITE_DOUBLE_TRAIT_TIER) return { elite };
  const rest = keys.filter((k) => k !== elite);
  return { elite, elite2: rest[Math.floor(Math.random() * rest.length)] };
}

export function spawnEnemiesForParty(regionId: string, partySize: number, world: WorldSpawn): CombatEnemy[] {
  const pool = REGION_ENEMIES[regionId] ?? REGION_ENEMIES.valderroble;
  const pick = poolPicker(pool);
  return spawnFromTemplates(pick, partySize, world);
}

/** Phase 33: picks by weight, with one mini-boss at most in the same fight. */
export function poolPicker(pool: EnemyTemplateDef[]): () => EnemyTemplateDef {
  let left = pool;
  return () => {
    let roll = Math.random() * left.reduce((sum, e) => sum + (e.weight ?? 1), 0);
    const tpl = left.find((e) => (roll -= e.weight ?? 1) < 0) ?? left[left.length - 1];
    if (tpl.miniBoss) left = left.filter((e) => !e.miniBoss);
    return tpl;
  };
}

/**
 * Phase 18: enemies picked by `pick` (the editor's weighted pool or a trigger's fixed list).
 * `eliteChance` (0-1) replaces the tier chance; `count` replaces the party-size count.
 */
export function spawnFromTemplates(
  pick: (i: number) => EnemyTemplateDef,
  partySize: number,
  world: WorldSpawn,
  opts: { eliteChance?: number; count?: number } = {}
): CombatEnemy[] {
  const players = Math.max(1, partySize);
  // Phase 8: 3 enemies max; 3-4 players get more HP and damage per enemy
  const count = opts.count ?? partyFactor(ENEMY_COUNT_BY_PARTY, players);
  const x = partyX(world.level);
  const level = Math.max(1, Math.round(world.level));
  const factor = partyFactor(NORMAL_DMG_PARTY_FACTOR, players) * partyFactor(tuningOf(NORMAL_DMG_TUNING, world.map) ?? [1], players);
  const hpFactor = partyFactor(NORMAL_HP_PARTY_FACTOR, players);
  const mults = worldTierMults(world.tier);
  const numerals = ['I', 'II', 'III', 'IV'];
  const enemies: CombatEnemy[] = [];
  // Phase 6: elite chance by world tier (one elite per fight)
  const eliteChance = opts.eliteChance ?? ELITE_CHANCE_BY_TIER[tierIdx(world.tier)];
  const eliteIndex = Math.random() < eliteChance ? Math.floor(Math.random() * count) : -1;
  const heavyEvery = HEAVY_EVERY_BY_TIER[tierIdx(world.tier)];

  for (let i = 0; i < count; i++) {
    const tpl = pick(i);
    const role = ENEMY_ROLES[tpl.role];
    const suffix = count > 1 && !tpl.miniBoss ? ` ${numerals[i] ?? String(i + 1)}` : '';
    const elite = i === eliteIndex && !tpl.miniBoss ? tuningOf(ELITE_TUNING, world.map) : undefined;
    const maxHp = Math.max(1, Math.round(normalEnemyHp(x) * manaFightMults(level, players).hp * role.hp * mults.hp * hpFactor * partyFactor(elite?.hp ?? [1], players) * (tpl.hp ?? 1) * bigMult(tpl.name, 'hp', players)));
    const special = tpl.special ?? 'plain';
    enemies.push({
      id: crypto.randomUUID(),
      name: `${tpl.name}${suffix}`,
      hp: maxHp,
      maxHp,
      ac: Math.round(enemyDefense(level) * (tpl.def ?? 1)),
      level,
      dmg: normalEnemyDmg(x) * manaFightMults(level, players).dmg * factor * role.dmg * mults.dmg * (tpl.dmg ?? 1) * bigMult(tpl.name, 'dmg', players) * partyFactor(elite?.dmg ?? [1], players),
      initiativeMod: tpl.initiativeMod,
      role: tpl.role,
      attacksMade: 0,
      special,
      heavyEvery: tpl.act === 'bruiser' ? Math.min(ACT_BRUISER_HEAVY_EVERY, heavyEvery) : heavyEvery,
      ...(tpl.act ? { act: tpl.act } : {}),
      ...(tpl.tell ? { tellMove: tpl.tell } : {}),
      ...(tpl.miniBoss ? { miniBoss: true } : {}),
      ...(tpl.hitWeak ? { hitWeak: true } : {}),
      ...(world.tier >= DUAL_EFFECT_TIER ? { specials: dualSpecials(special) } : {}),
      ...(i === eliteIndex ? pickElites(world.tier) : {}),
    });
  }

  return enemies;
}

/**
 * Phase 13: an area captain fight. The captain (always elite, more HP) replaces the first enemy;
 * the rest are normal enemies of the area.
 */
export function spawnCaptainFight(areaId: string, partySize: number, world: WorldSpawn): CombatEnemy[] {
  const cap = AREA_CAPTAINS[areaId];
  const enemies = spawnEnemiesForParty(areaId, partySize, world);
  return cap ? withLeader({ ...cap, dmgMult: CAPTAIN_DMG_MULT }, { captainOf: areaId }, enemies, partySize, world) : enemies;
}

/** Phase 32: the monster of a hunt with its friends (alone against one player). */
export function spawnHuntFight(hunt: HuntDef, partySize: number, world: WorldSpawn, friend: (name: string) => EnemyTemplateDef): CombatEnemy[] {
  // The first one becomes the leader
  const group = spawnFromTemplates((i) => friend(hunt.friends[Math.max(0, i - 1)]), partySize, world);
  return withLeader(hunt, { huntOf: hunt.id }, group, partySize, world);
}

type Leader = Pick<HuntDef, 'name' | 'role' | 'hpMult' | 'dmgMult' | 'initiativeMod' | 'special' | 'tell'>;

/** An always elite leader with more HP takes the place of the first enemy. */
function withLeader(cap: Leader, mark: Pick<CombatEnemy, 'captainOf' | 'huntOf'>, enemies: CombatEnemy[], partySize: number, world: WorldSpawn): CombatEnemy[] {
  const players = Math.max(1, partySize);
  const x = partyX(world.level);
  const level = Math.max(1, Math.round(world.level));
  const role = ENEMY_ROLES[cap.role];
  const mults = worldTierMults(world.tier);
  const maxHp = Math.max(
    1,
    Math.round(normalEnemyHp(x) * manaFightMults(level, players).hp * role.hp * mults.hp * partyFactor(NORMAL_HP_PARTY_FACTOR, players) * cap.hpMult * bigMult(cap.name, 'hp', players))
  );
  const captain: CombatEnemy = {
    id: crypto.randomUUID(),
    name: cap.name,
    hp: maxHp,
    maxHp,
    ac: enemyDefense(level),
    level,
    dmg: normalEnemyDmg(x) * manaFightMults(level, players).dmg * partyFactor(NORMAL_DMG_PARTY_FACTOR, players) * role.dmg * mults.dmg * cap.dmgMult * bigMult(cap.name, 'dmg', players),
    initiativeMod: cap.initiativeMod,
    role: cap.role,
    attacksMade: 0,
    special: cap.special,
    heavyEvery: HEAVY_EVERY_BY_TIER[tierIdx(world.tier)],
    tellMove: cap.tell,
    ...mark,
    ...pickElites(world.tier),
  };
  // Nobody else is elite in this fight
  const rest = enemies.slice(1).map((e) => {
    const { elite: _e, elite2: _e2, ...plain } = e;
    return plain as CombatEnemy;
  });
  const numerals = ['I', 'II', 'III', 'IV'];
  rest.forEach((e, i) => {
    e.name = e.name.replace(/ (I|II|III|IV)$/, rest.length > 1 ? ` ${numerals[i]}` : '');
  });
  return [captain, ...rest];
}

/** Phase 13: a goblin called by Gruk's horn (a weaker Trasgo Saqueador, no drops or keys). */
export function spawnGoblinAdd(partySize: number, world: WorldSpawn, index: number): CombatEnemy {
  const players = Math.max(1, partySize);
  const x = partyX(world.level);
  const level = Math.max(1, Math.round(world.level));
  const role = ENEMY_ROLES.glass;
  const mults = worldTierMults(world.tier);
  const maxHp = Math.max(
    1,
    Math.round(normalEnemyHp(x) * manaFightMults(level, players).hp * role.hp * mults.hp * partyFactor(NORMAL_HP_PARTY_FACTOR, players) * GRUK_ADD.hp)
  );
  const numerals = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'];
  return {
    id: crypto.randomUUID(),
    name: `Trasgo Saqueador ${numerals[index] ?? String(index + 1)}`,
    hp: maxHp,
    maxHp,
    ac: enemyDefense(level),
    level,
    dmg: normalEnemyDmg(x) * manaFightMults(level, players).dmg * partyFactor(NORMAL_DMG_PARTY_FACTOR, players) * role.dmg * mults.dmg * GRUK_ADD.dmg,
    initiativeMod: 2,
    role: 'glass',
    attacksMade: 0,
    special: 'plain',
    heavyEvery: HEAVY_EVERY_BY_TIER[tierIdx(world.tier)],
    tellMove: 'steal',
    summoned: true,
  };
}

function makeBoss(
  name: string,
  initiativeMod: number,
  partySize: number,
  avgLevel: number,
  hpMult = 1,
  mechanic?: BossMechanic,
  dmgMult = 1,
  heavyEvery?: number
): CombatEnemy {
  const players = Math.max(1, partySize);
  const x = partyX(avgLevel);
  const level = Math.max(1, Math.round(avgLevel));
  const maxHp = Math.max(1, Math.round(bossHp(x, players) * manaFightMults(level, players).hp * partyFactor(BOSS_HP_PARTY_FACTOR, players) * hpMult));
  return {
    id: crypto.randomUUID(),
    name,
    isBoss: true,
    bossPhase: 1,
    hp: maxHp,
    maxHp,
    ac: enemyDefense(level),
    level,
    dmg: bossDmg(x) * manaFightMults(level, players).dmg * partyFactor(BOSS_DMG_PARTY_FACTOR, players) * dmgMult,
    initiativeMod,
    role: 'normal',
    attacksMade: 0,
    special: 'plain',
    ...(heavyEvery ? { heavyEvery } : {}),
    ...(mechanic ? { mechanic, mech: { active: null } } : {}),
  };
}

export function spawnBossForRegion(regionId: string, partySize: number, world: WorldSpawn): CombatEnemy {
  const tpl = REGION_BOSSES[regionId] ?? REGION_BOSSES.valderroble;
  const key = REGION_BOSSES[regionId] ? regionId : 'valderroble';
  const mults = worldTierMults(world.tier);
  const boss = makeBoss(
    tpl.name,
    tpl.initiativeMod,
    partySize,
    world.level,
    mults.bossHp * (BOSS_HP_MULT_BY_REGION[key] ?? 1) * bigMult(tpl.name, 'hp', partySize),
    BOSS_MECHANIC_BY_REGION[key],
    mults.bossDmg * (BOSS_DMG_MULT_BY_REGION[key] ?? 1) * bigMult(tpl.name, 'dmg', partySize),
    HEAVY_EVERY_BY_TIER[tierIdx(world.tier)]
  );
  // Phase 13: Gruk blows his horn
  if (BOSS_TELL_BY_REGION[key]) boss.tellMove = BOSS_TELL_BY_REGION[key];
  if (BOSS_BIG_MOVE_BY_REGION[key]) boss.bigMove = BOSS_BIG_MOVE_BY_REGION[key];
  return boss;
}

export function spawnBlueCreatureEnemy(tier = 1, partySize = 1, avgLevel = 1): CombatEnemy {
  const step = Math.max(1, Math.min(3, tier));
  return makeBoss(
    `? (Criatura Celeste ${step}/3)`,
    7 + step,
    partySize,
    avgLevel,
    CELESTIAL_HP_MULT[step - 1]
  );
}
