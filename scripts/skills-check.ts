// Phase 22-24 and 40: checks the skill trees and scrolls, and prints what each talent is worth. Not part of the build.
// Run: npm run build --workspace=shared && npx tsx scripts/skills-check.ts [tabla]
import { MANA, RACE_TUNING, SCROLL_SKILLS, STATUS_TUNING, TREE_PATHS, TREE_SKILLS, SUBCLASSES, skillText, baseManaCost, treeOf, type StatusKind, type SubclassId, type TreeRank, type TreeSkill } from '../shared/dist/index.js';

const MAX_TEXT = 70;
/** Phase 47: a Legendario gives at least this many times what the skill before it gives, per turn (its own and the Atacar that pay for it). */
const LEGENDARY_MIN = 1.15;

// What everything is worth, in normal hits on one enemy. A guess good enough to compare skills of one path:
// in a duo fight one hit moves the fight as much as 20% of a player's life.
const HP_PER_HIT = 0.2;
const ENEMIES = 3;
const ALLIES = 2;
const STATUS_WORTH: Record<StatusKind, number> = {
  burn: 0.12, poison: 0.09, weak: 0.25, slow: 0.05, fury: 0.25, stun: 1.1, frozen: 1.3,
  regen: STATUS_TUNING.regenHp.normal / HP_PER_HIT, shield: 0, chilled: 0, cursed: 0,
  // Phase 46: half the life of a big enemy, once per fight
  sentenced: 5,
  // Phase 49: only from a combo
  exposed: 0,
};
const WORTH = { pierce: 1.2, bonusActive: 0.5, guard: 0.2, taunt: 0.2, cleanse: 0.25, dodge: 0.25, ripostePct: 0.5, reflect: 0.6, cdCut: 0.35, duo: 0.02, breakShield: 0.05, streak: 0.1, stealPerHit: 1.5, refund: 0.5, killChance: 0.4 };

/** One use of a skill at one rank, in normal hits. */
function worth(s: TreeSkill, r: TreeRank): number {
  const foes = s.target === 'enemies' ? ENEMIES : s.target === 'enemy' ? 1 : 0;
  const friends = s.target === 'party' ? ALLIES : 1;
  const win = r.win ?? 1;
  const one = ((r.dmg ?? 0) * win + (r.lose ?? 0) * (1 - win)) * (1 + (r.bonus ?? 0) * WORTH.bonusActive);
  const dmg = one * foes * (s.pierce ? WORTH.pierce : 1) * (s.sureWeak ? 1 + RACE_TUNING.elfWeaknessBonus : 1) + (r.spirits ?? 0) * RACE_TUNING.summonerPct;
  const put = (s.inflict ?? []).reduce((sum, k) => {
    const once = k === 'stun' || k === 'frozen';
    const turns = once ? (r.chance ?? 1) : k === 'burn' ? (s.burnTurns ?? 2) : (r.turns ?? 1);
    return sum + STATUS_WORTH[k] * turns;
  }, 0) * foes;
  const curse = (s.curse ?? []).reduce((sum, k) => sum + STATUS_WORTH[k], 0) * (foes || ENEMIES);
  const given = (s.grant ?? []).reduce((sum, k) => sum + STATUS_WORTH[k] * (r.turns ?? 1), 0);
  const help = ((r.heal ?? 0) + (r.shield ?? 0)) / HP_PER_HIT + given + (s.guard ? WORTH.guard : 0) + (s.cleanse ? WORTH.cleanse : 0) + (r.reflect ?? 0) * WORTH.reflect + (r.cdCut ?? 0) * WORTH.cdCut;
  const mine =
    (s.taunt ? WORTH.taunt : 0) + (r.dodge ?? 0) * WORTH.dodge + (r.riposte ?? 0) * WORTH.ripostePct + (r.duo ?? 0) * WORTH.duo +
    (r.steal ?? 0) * dmg * WORTH.stealPerHit + (s.breakShield ? WORTH.breakShield : 0) + (s.streak ? WORTH.streak * win : 0) - (r.cost ?? 0) / HP_PER_HIT;
  const total = dmg + put + curse + help * friends + mine;
  return total * (1 + (s.refund ? WORTH.refund * (s.refund === 'win' ? win : WORTH.killChance) : 0));
}

/** Phase 47: the turns of Atacar that pay for one use. */
const paying = (s: TreeSkill): number => baseManaCost(`tree:${s.id}`) / MANA.attack;
/** What each turn is worth when a player pays for this skill, uses it, and starts again (1 = only Atacar). */
const perTurn = (s: TreeSkill, r: TreeRank): number => (worth(s, r) + paying(s)) / (1 + paying(s));

/** Attacks are compared with attacks and help with help: an attack always "does" something, a heal costs you that attack. */
const isAttack = (s: TreeSkill): boolean => s.target === 'enemy' || s.target === 'enemies';

const errors: string[] = [];
const check = (ok: boolean, msg: string): void => {
  if (!ok) errors.push(msg);
};

for (const s of [...TREE_SKILLS, ...SCROLL_SKILLS]) {
  s.ranks.forEach((_, i) => {
    const text = skillText(s, i + 1);
    check(text.length <= MAX_TEXT, `${s.id} rango ${i + 1}: texto de ${text.length} letras`);
  });
  check((s.extra ?? '').length <= MAX_TEXT, `${s.id}: extra de ${s.extra?.length} letras`);
  if (!s.subclass || s.rarity !== 'legendario') continue;
  check(Boolean(s.extra), `${s.id}: le falta su efecto propio`);
}
const rows: string[] = [];
for (const id of Object.keys(TREE_PATHS) as SubclassId[]) {
  const tree = treeOf(id);
  check(tree.length === 9, `${id}: ${tree.length} habilidades`);
  check(tree.every((s) => s.ranks.length === 3), `${id}: faltan rangos`);
  const pair = tree.filter((s) => s.exclusive);
  check(pair.length === 2 && pair.every((s) => s.tier === 2), `${id}: el par exclusivo está mal`);
  for (const path of [0, 1, 2]) {
    const line = tree.filter((s) => s.path === path).sort((a, b) => a.tier - b.tier);
    const rarities = line.map((s) => s.rarity);
    check(rarities[0] === 'comun' && ['raro', 'epico'].includes(rarities[1]) && rarities[2] === 'legendario', `${id} camino ${path}: ${rarities.join(', ')}`);
    // Phase 40: Común < Raro/Épico < Legendario, rank by rank
    const per = line.map((s) => s.ranks.map((r) => perTurn(s, r)));
    const before = [1, 0].find((k) => isAttack(line[k]) === isAttack(line[2])) ?? 1;
    const same = isAttack(line[0]) === isAttack(line[1]);
    [0, 1, 2].forEach((i) => {
      check(!same || per[0][i] < per[1][i], `${line[1].name} rango ${i + 1}: ${per[1][i].toFixed(2)} por turno, menos que ${line[0].name} (${per[0][i].toFixed(2)})`);
      check(per[2][i] >= per[before][i] * LEGENDARY_MIN, `${line[2].name} rango ${i + 1}: solo ${(per[2][i] / per[before][i]).toFixed(2)} veces ${line[before].name}`);
    });
    const cell = (k: number): string => `${line[k].name} (${baseManaCost(`tree:${line[k].id}`)}) ${per[k].map((n) => n.toFixed(2)).join(' / ')}`;
    rows.push(`| ${SUBCLASSES[id].name} · ${TREE_PATHS[id]![path]} | ${cell(0)} | ${cell(1)}${same ? '' : ' *'} | ${cell(2)} | x${[0, 1, 2].map((i) => (per[2][i] / per[before][i]).toFixed(2)).join(' / x')}${before === 1 ? '' : ' (común)'} |`);
  }
}
if (process.argv[2] === 'tabla') {
  console.log('Valor por turno en golpes normales (1 = solo Atacar), rangos 1 / 2 / 3, contando los turnos de Atacar que lo pagan. Entre paréntesis, el Maná.\n');
  console.log('| Camino | Común | Raro o Épico | Legendario | Legendario contra el anterior |\n|---|---|---|---|---|');
  console.log(`${rows.join('\n')}\n\n* Uno ataca y el otro ayuda: no se comparan. "(común)": el Legendario se compara con el Común, que es de su mismo tipo.\n`);
}
console.log(errors.length === 0 ? `OK: ${TREE_SKILLS.length} talentos y ${SCROLL_SKILLS.length} pergaminos` : errors.join('\n'));
process.exit(errors.length === 0 ? 0 : 1);
