// Phase 22-24: checks the skill trees and scrolls. Not part of the build.
// Run: npm run build --workspace=shared && npx tsx scripts/skills-check.ts
import { RACE_TUNING, SCROLL_SKILLS, TREE_PATHS, TREE_SKILLS, skillText, treeOf, type SubclassId, type TreeRank, type TreeSkill } from '../shared/dist/index.js';

/** Limits in Atacar hits. An area skill counts its damage on 3 enemies. */
const MAX_NORMAL = 2.2;
const MAX_LEGENDARY = 3;
const LEGENDARY_MIN_COOLDOWN = 7;
const AREA_TARGETS = 3;
/** What ignoring the Defense is worth. */
const PIERCE_WORTH = 1.2;

const errors: string[] = [];
const check = (ok: boolean, msg: string): void => {
  if (!ok) errors.push(msg);
};

/** Best result of a rank: gamble won and bonus active. */
const best = (s: TreeSkill, r: TreeRank): number =>
  Math.max(r.dmg ?? 0, r.lose ?? 0) * (1 + (r.bonus ?? 0)) * (s.target === 'enemies' ? AREA_TARGETS : 1) * (s.pierce ? PIERCE_WORTH : 1) * (s.sureWeak ? 1 + RACE_TUNING.elfWeaknessBonus : 1) +
  (r.spirits ?? 0) * RACE_TUNING.summonerPct +
  (r.riposte ?? 0);

for (const s of [...TREE_SKILLS, ...SCROLL_SKILLS]) {
  const legendary = s.rarity === 'legendario';
  s.ranks.forEach((r, i) => {
    const text = skillText(s, i + 1);
    check(text.length <= 70, `${s.id} rango ${i + 1}: texto de ${text.length} letras`);
    check(best(s, r) <= (legendary ? MAX_LEGENDARY : MAX_NORMAL) + 1e-9, `${s.id} rango ${i + 1}: x${best(s, r).toFixed(2)}`);
  });
  check(!legendary || s.cooldown >= LEGENDARY_MIN_COOLDOWN, `${s.id}: recarga corta para un Legendario`);
}
for (const id of Object.keys(TREE_PATHS) as SubclassId[]) {
  const tree = treeOf(id);
  check(tree.length === 9, `${id}: ${tree.length} habilidades`);
  check(tree.every((s) => s.ranks.length === 3), `${id}: faltan rangos`);
  const pair = tree.filter((s) => s.exclusive);
  check(pair.length === 2 && pair.every((s) => s.tier === 2), `${id}: el par exclusivo está mal`);
  for (const path of [0, 1, 2]) {
    const rarities = tree.filter((s) => s.path === path).sort((a, b) => a.tier - b.tier).map((s) => s.rarity);
    check(rarities[0] === 'comun' && ['raro', 'epico'].includes(rarities[1]) && rarities[2] === 'legendario', `${id} camino ${path}: ${rarities.join(', ')}`);
  }
}

console.log(errors.length === 0 ? `OK: ${TREE_SKILLS.length} talentos y ${SCROLL_SKILLS.length} pergaminos` : errors.join('\n'));
process.exit(errors.length === 0 ? 0 : 1);
