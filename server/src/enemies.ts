import crypto from 'node:crypto';
import {
  BOSS_DMG_PARTY_FACTOR,
  CELESTIAL_HP_MULT,
  ENEMY_ROLES,
  NORMAL_DMG_PARTY_FACTOR,
  bossDmg,
  bossHp,
  enemyDefense,
  normalEnemyDmg,
  normalEnemyHp,
  partyFactor,
  type CombatEnemy,
  type EnemyRole,
} from '@tbd/shared';

/** Region templates keep only name, initiative and role. Stats come from the CORE formulas. */
interface EnemyTemplate {
  name: string;
  initiativeMod: number;
  role: EnemyRole;
}

const REGION_ENEMIES: Record<string, EnemyTemplate[]> = {
  valderroble: [
    { name: 'Trasgo Saqueador', initiativeMod: 2, role: 'glass' },
    { name: 'Lobo Huargo', initiativeMod: 3, role: 'normal' },
    { name: 'Bandido del Robledal', initiativeMod: 2, role: 'tank' },
  ],
  solceniza: [
    { name: 'Escorpión de Ceniza', initiativeMod: 2, role: 'glass' },
    { name: 'Salamandra Ígnea', initiativeMod: 3, role: 'tank' },
  ],
  ventisca: [
    { name: 'Espectro de Escarcha', initiativeMod: 3, role: 'glass' },
    { name: 'Yeti de las Cumbres', initiativeMod: 2, role: 'tank' },
  ],
  'plano-astral': [
    { name: 'Centinela Astral', initiativeMod: 3, role: 'glass' },
    { name: 'Devorador de Éter', initiativeMod: 3, role: 'tank' },
  ],
  'pantano-bruma': [
    { name: 'Saposaurio', initiativeMod: 2, role: 'tank' },
    { name: 'Bruja del Lodo', initiativeMod: 3, role: 'glass' },
  ],
  'ruinas-olvido': [
    { name: 'Esqueleto Guardián', initiativeMod: 2, role: 'glass' },
    { name: 'Gárgola Antigua', initiativeMod: 2, role: 'tank' },
  ],
  'archipielago-coral': [
    { name: 'Sirena Abisal', initiativeMod: 4, role: 'glass' },
    { name: 'Cangrejo Gigante', initiativeMod: 1, role: 'tank' },
  ],
  'abismo-cristal': [
    { name: 'Gólem de Cuarzo', initiativeMod: 2, role: 'tank' },
    { name: 'Murciélago Sombrío', initiativeMod: 4, role: 'glass' },
  ],
};

function partyX(avgLevel: number): number {
  return Math.max(0, avgLevel - 1);
}

export function spawnEnemiesForParty(
  regionId: string,
  partySize: number,
  avgLevel = 1
): CombatEnemy[] {
  const pool = REGION_ENEMIES[regionId] ?? REGION_ENEMIES.valderroble;
  const players = Math.max(1, partySize);
  const count = players;
  const x = partyX(avgLevel);
  const level = Math.max(1, Math.round(avgLevel));
  const factor = partyFactor(NORMAL_DMG_PARTY_FACTOR, players);
  const numerals = ['I', 'II', 'III'];
  const enemies: CombatEnemy[] = [];

  for (let i = 0; i < count; i++) {
    const tpl = pool[Math.floor(Math.random() * pool.length)];
    const role = ENEMY_ROLES[tpl.role];
    const suffix = count > 1 ? ` ${numerals[i] ?? String(i + 1)}` : '';
    const maxHp = Math.max(1, Math.round(normalEnemyHp(x) * role.hp));
    enemies.push({
      id: crypto.randomUUID(),
      name: `${tpl.name}${suffix}`,
      hp: maxHp,
      maxHp,
      ac: enemyDefense(level),
      level,
      dmg: normalEnemyDmg(x) * factor * role.dmg,
      initiativeMod: tpl.initiativeMod,
      role: tpl.role,
      attacksMade: 0,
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

function makeBoss(name: string, initiativeMod: number, partySize: number, avgLevel: number, hpMult = 1): CombatEnemy {
  const players = Math.max(1, partySize);
  const x = partyX(avgLevel);
  const level = Math.max(1, Math.round(avgLevel));
  const maxHp = Math.max(1, Math.round(bossHp(x, players) * hpMult));
  return {
    id: crypto.randomUUID(),
    name,
    isBoss: true,
    bossPhase: 1,
    hp: maxHp,
    maxHp,
    ac: enemyDefense(level),
    level,
    dmg: bossDmg(x) * partyFactor(BOSS_DMG_PARTY_FACTOR, players),
    initiativeMod,
    role: 'normal',
    attacksMade: 0,
  };
}

export function spawnBossForRegion(
  regionId: string,
  partySize: number,
  avgLevel = 1
): CombatEnemy {
  const tpl = REGION_BOSSES[regionId] ?? REGION_BOSSES.valderroble;
  return makeBoss(tpl.name, tpl.initiativeMod, partySize, avgLevel);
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
