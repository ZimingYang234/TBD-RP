// Phase 20: fights needed per level, 1-60. Not part of the build.
// Run: npm run build --workspace=shared && npx tsx scripts/xp-sim.ts
import { ELITE_CHANCE_BY_TIER, XP_REWARD, fightXp, xpForNextLevel } from '../shared/dist/index.js';

const MAX = 60;
const ELITE_CHANCE = ELITE_CHANCE_BY_TIER[0];

/** Fights to go from level 1 to 60 with enemies of the player's level, carrying the leftover EXP over. */
function simulate(xpPerFight: (level: number) => number): number[] {
  const fights: number[] = [];
  let xp = 0;
  for (let level = 1; level <= MAX; level++) {
    let n = 0;
    while (xp < xpForNextLevel(level)) {
      xp += xpPerFight(level);
      n += 1;
    }
    xp -= xpForNextLevel(level);
    fights.push(n);
  }
  return fights;
}

const normal = simulate((l) => fightXp('normal', l));
// Typical play: some elites, one event every 3 fights, one "Misión" every 6 (2 of each type)
const mixed = simulate(
  (l) =>
    fightXp('normal', l) * (1 - ELITE_CHANCE) + fightXp('elite', l) * ELITE_CHANCE + XP_REWARD.event(l) / 3 + XP_REWARD.request(l) / 6
);

console.log('Nivel | EXP nec. | por combate | combates (exacto) | combates (sim) | con élites, eventos y misiones');
for (let l = 1; l <= MAX; l++) {
  const need = xpForNextLevel(l);
  const per = fightXp('normal', l);
  console.log(
    [String(l).padStart(5), String(need).padStart(8), String(per).padStart(11), (need / per).toFixed(2).padStart(17), String(normal[l - 1]).padStart(14), String(mixed[l - 1]).padStart(10)].join(' | ')
  );
}
const sum = (a: number[]): number => a.reduce((x, y) => x + y, 0);
console.log(`Total 1-${MAX}: ${sum(normal)} combates solo peleando, ${sum(mixed)} con élites, eventos y misiones.`);
