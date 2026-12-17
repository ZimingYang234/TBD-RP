import crypto from 'node:crypto';
import {
  BOSS_DMG_PARTY_FACTOR,
  BOSS_HP_PARTY_FACTOR,
  ENEMY_COUNT_BY_PARTY,
  NORMAL_HP_PARTY_FACTOR,
  BOSS_MECHANIC_BY_REGION,
  DUAL_EFFECT_TIER,
  ELITE_CHANCE_BY_TIER,
  ELITE_DOUBLE_TRAIT_TIER,
  ELITE_TRAITS,
  HEAVY_EVERY_BY_TIER,
  worldTierMults,
  CELESTIAL_HP_MULT,
  ENEMY_ROLES,
  NORMAL_DMG_PARTY_FACTOR,
  bossDmg,
  bossHp,
  enemyDefense,
  normalEnemyDmg,
  normalEnemyHp,
  partyFactor,
  type BossMechanic,
  type CombatEnemy,
  type EliteTrait,
  type EnemyRole,
  type EnemySpecial,
} from '@tbd/shared';

/** Region templates keep only name, initiative and role. Stats come from the CORE formulas. */
interface EnemyTemplate {
  name: string;
  initiativeMod: number;
  role: EnemyRole;
  /** Phase 4: what the every-3rd heavy attack does. */
  special?: EnemySpecial;
}

const REGION_ENEMIES: Record<string, EnemyTemplate[]> = {
  valderroble: [
    { name: 'Trasgo Saqueador', initiativeMod: 2, role: 'glass', special: 'plain' },
    { name: 'Lobo Huargo', initiativeMod: 3, role: 'normal', special: 'poison' },
    { name: 'Bandido del Robledal', initiativeMod: 2, role: 'tank', special: 'plain' },
  ],
  solceniza: [
    { name: 'Escorpión de Ceniza', initiativeMod: 2, role: 'glass', special: 'poison' },
    { name: 'Salamandra Ígnea', initiativeMod: 3, role: 'tank', special: 'burn' },
  ],
  ventisca: [
    { name: 'Espectro de Escarcha', initiativeMod: 3, role: 'glass', special: 'weaken' },
    { name: 'Yeti de las Cumbres', initiativeMod: 2, role: 'tank', special: 'weaken' },
  ],
  'plano-astral': [
    { name: 'Centinela Astral', initiativeMod: 3, role: 'glass', special: 'plain' },
    { name: 'Devorador de Éter', initiativeMod: 3, role: 'tank', special: 'plain' },
  ],
  'pantano-bruma': [
    { name: 'Saposaurio', initiativeMod: 2, role: 'tank', special: 'poison' },
    { name: 'Bruja del Lodo', initiativeMod: 3, role: 'glass', special: 'weaken' },
  ],
  'ruinas-olvido': [
    { name: 'Esqueleto Guardián', initiativeMod: 2, role: 'glass', special: 'shield' },
    { name: 'Gárgola Antigua', initiativeMod: 2, role: 'tank', special: 'shield' },
  ],
  'archipielago-coral': [
    { name: 'Sirena Abisal', initiativeMod: 4, role: 'glass', special: 'weaken' },
    { name: 'Cangrejo Gigante', initiativeMod: 1, role: 'tank', special: 'shield' },
  ],
  'abismo-cristal': [
    { name: 'Gólem de Cuarzo', initiativeMod: 2, role: 'tank', special: 'shield' },
    { name: 'Murciélago Sombrío', initiativeMod: 4, role: 'glass', special: 'poison' },
  ],
};

function partyX(avgLevel: number): number {
  return Math.max(0, avgLevel - 1);
}

/** Phase 6: the world an enemy is spawned in. `level` is the enemy level L. */
export interface WorldSpawn {
  tier: number;
  level: number;
}

function tierIdx(tier: number): number {
  return Math.max(0, Math.min(4, Math.round(tier) - 1));
}

const EFFECT_GROUPS: EnemySpecial[][] = [['poison', 'burn'], ['weaken'], ['shield']];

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
  const players = Math.max(1, partySize);
  // Phase 8: 3 enemies max; 3-4 players get more HP and damage per enemy
  const count = partyFactor(ENEMY_COUNT_BY_PARTY, players);
  const x = partyX(world.level);
  const level = Math.max(1, Math.round(world.level));
  const factor = partyFactor(NORMAL_DMG_PARTY_FACTOR, players);
  const hpFactor = partyFactor(NORMAL_HP_PARTY_FACTOR, players);
  const mults = worldTierMults(world.tier);
  const numerals = ['I', 'II', 'III', 'IV'];
  const enemies: CombatEnemy[] = [];
  // Phase 6: elite chance by world tier (one elite per fight)
  const eliteIndex = Math.random() < ELITE_CHANCE_BY_TIER[tierIdx(world.tier)] ? Math.floor(Math.random() * count) : -1;
  const heavyEvery = HEAVY_EVERY_BY_TIER[tierIdx(world.tier)];

  for (let i = 0; i < count; i++) {
    const tpl = pool[Math.floor(Math.random() * pool.length)];
    const role = ENEMY_ROLES[tpl.role];
    const suffix = count > 1 ? ` ${numerals[i] ?? String(i + 1)}` : '';
    const maxHp = Math.max(1, Math.round(normalEnemyHp(x) * role.hp * mults.hp * hpFactor));
    const special = tpl.special ?? 'plain';
    enemies.push({
      id: crypto.randomUUID(),
      name: `${tpl.name}${suffix}`,
      hp: maxHp,
      maxHp,
      ac: enemyDefense(level),
      level,
      dmg: normalEnemyDmg(x) * factor * role.dmg * mults.dmg,
      initiativeMod: tpl.initiativeMod,
      role: tpl.role,
      attacksMade: 0,
      special,
      heavyEvery,
      ...(world.tier >= DUAL_EFFECT_TIER ? { specials: dualSpecials(special) } : {}),
      ...(i === eliteIndex ? pickElites(world.tier) : {}),
    });
  }

  return enemies;
}

const REGION_BOSSES: Record<string, EnemyTemplate> = {
  valderroble: { name: 'Rey Trasgo Gruk', initiativeMod: 2, role: 'normal' },
  solceniza: { name: 'Dragón Menor de Ceniza', initiativeMod: 3, role: 'normal' },
  ventisca: { name: 'Señor de la Escarcha', initiativeMod: 2, role: 'normal' },
  'plano-astral': { name: 'Titán del Vacío', initiativeMod: 3, role: 'normal' },
  'pantano-bruma': { name: 'Hidra del Pantano', initiativeMod: 2, role: 'normal' },
  'ruinas-olvido': { name: 'Coloso de Piedra', initiativeMod: 1, role: 'normal' },
  'archipielago-coral': { name: 'Leviatán de Coral', initiativeMod: 3, role: 'normal' },
  'abismo-cristal': { name: 'Dragón de Cristal', initiativeMod: 3, role: 'normal' },
  'camara-final': { name: 'Emperador del Abismo', initiativeMod: 4, role: 'normal' },
};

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
  const maxHp = Math.max(1, Math.round(bossHp(x, players) * partyFactor(BOSS_HP_PARTY_FACTOR, players) * hpMult));
  return {
    id: crypto.randomUUID(),
    name,
    isBoss: true,
    bossPhase: 1,
    hp: maxHp,
    maxHp,
    ac: enemyDefense(level),
    level,
    dmg: bossDmg(x) * partyFactor(BOSS_DMG_PARTY_FACTOR, players) * dmgMult,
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
  return makeBoss(
    tpl.name,
    tpl.initiativeMod,
    partySize,
    world.level,
    mults.bossHp,
    BOSS_MECHANIC_BY_REGION[key],
    mults.bossDmg,
    HEAVY_EVERY_BY_TIER[tierIdx(world.tier)]
  );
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
