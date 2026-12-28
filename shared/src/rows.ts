// Phase 48: rows (Delante / Detrás) and enemies that act by their role.
import type { CombatEnemy, CombatRow, CombatState, EnemyAct, PlayerClass, Race } from './types.js';

export const ROW = {
  /** Front row: more damage dealt and taken. */
  frontDealt: 1.15,
  frontTaken: 1.15,
  /** Back row: less taken, and melee hits less. Spells and ranged skills do full damage. */
  backMelee: 0.85,
  backTaken: 0.75,
  /** How often an enemy aims at the front row, when somebody is in it. */
  aimFront: 2 / 3,
};
export const ROW_INFO: Record<CombatRow, { name: string; icon: string; desc: string }> = {
  front: { name: 'Delante', icon: '⚔️', desc: 'Haces +15% de daño y recibes +15%. Los enemigos te apuntan más.' },
  back: { name: 'Detrás', icon: '🏹', desc: 'Recibes -25% de daño. Tus golpes de cerca hacen -15%; hechizos y disparos pegan completo.' },
};

/** Enemies with a job in the fight. The rest stand in front and just attack. */
export const ENEMY_ACTS: Record<EnemyAct, { name: string; icon: string; row: CombatRow; short: string; desc: string }> = {
  healer: { name: 'Sanador', icon: '✚', row: 'back', short: 'Cura al más herido cada 2 rondas', desc: 'Cada 2 rondas cura un 15% al aliado más herido (jefes 5%) en vez de atacar. Avisa antes.' },
  guard: { name: 'Guardia', icon: '🛡️', row: 'front', short: 'Recibe la mitad del daño del más herido', desc: 'Mientras vive, recibe la mitad del daño que va al aliado más herido.' },
  archer: { name: 'Tirador', icon: '🏹', row: 'back', short: 'Ataca siempre a quien tiene menos vida', desc: 'Siempre ataca a quien tiene menos vida, esté delante o detrás.' },
  bruiser: { name: 'Bruto', icon: '🔨', row: 'front', short: 'Actúa el último, golpe pesado cada 3 ataques', desc: 'Actúa el último, pero da un golpe pesado cada 3 ataques.' },
};
export const ACT_HEAL_PCT = 0.15;
export const ACT_HEAL_PCT_BOSS = 0.05;
export const ACT_HEAL_EVERY = 2;
export const ACT_GUARD_SHARE = 0.5;
export const ACT_BRUISER_HEAVY_EVERY = 3;

/** Enanos in front; Elfos and Magos behind; everybody else in front. */
export function defaultRow(p: { playerClass: PlayerClass; race?: Race | null }): CombatRow {
  if (p.race === 'Dwarf') return 'front';
  return p.race === 'Elf' || p.playerClass === 'Wizard' ? 'back' : 'front';
}
/** The row chosen in the Q menu. */
export function playerRow(p: { playerClass: PlayerClass; race?: Race | null; row?: CombatRow }): CombatRow {
  return p.row ?? defaultRow(p);
}
/** The row of a player in this fight (fixed when it starts). */
export function rowIn(combat: Pick<CombatState, 'rows'> | null | undefined, p: { id: string; playerClass: PlayerClass; race?: Race | null; row?: CombatRow }): CombatRow {
  return combat?.rows?.[p.id] ?? playerRow(p);
}
export function enemyRow(e: Pick<CombatEnemy, 'act'>): CombatRow {
  return e.act ? ENEMY_ACTS[e.act].row : 'front';
}

export function rowDealtMult(row: CombatRow, ranged: boolean): number {
  return row === 'front' ? ROW.frontDealt : ranged ? 1 : ROW.backMelee;
}
export function rowTakenMult(row: CombatRow): number {
  return row === 'front' ? ROW.frontTaken : ROW.backTaken;
}

/** The living enemy with the least life of these (only hurt ones). */
function mostHurt(list: CombatEnemy[]): CombatEnemy | null {
  return list.filter((e) => e.hp > 0 && e.hp < e.maxHp).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0] ?? null;
}
/** Who a Sanador would heal now. */
export function healTarget(enemies: CombatEnemy[], healer: CombatEnemy): CombatEnemy | null {
  return mostHurt(enemies.filter((e) => e.id !== healer.id));
}
/** The Guardia that takes half of what hits this enemy, if there is one. */
export function guardOf(enemies: CombatEnemy[], enemy: CombatEnemy): CombatEnemy | null {
  return enemies.find((g) => g.act === 'guard' && g.hp > 0 && g.id !== enemy.id && mostHurt(enemies.filter((e) => e.id !== g.id))?.id === enemy.id) ?? null;
}
