// Phase 21B: level reached after some hours of play in Valderroble. Not part of the build.
// Run: npm run build --workspace=shared && npx tsx scripts/xp-sim.ts
import {
  ELITE_CHANCE_BY_TIER,
  QUEST_FIGHTS,
  WORLD_LEVELS,
  XP_REWARD,
  fightXp,
  overlevelMult,
  xpForNextLevel,
} from '../shared/dist/index.js';

const { minLv, maxLv, tier } = WORLD_LEVELS.valderroble;
const ELITE = ELITE_CHANCE_BY_TIER[tier - 1];

/** One player alone, expected values: fights (elites included), events and the HUD mission. */
function simulate(minutes: number, fightEvery: number, eventEvery: number): string {
  let level = 1;
  let xp = 0;
  let fights = 0;
  const gain = (amount: number): void => {
    xp += Math.max(1, Math.round(amount * overlevelMult(level, maxLv)));
    while (xp >= xpForNextLevel(level)) {
      xp -= xpForNextLevel(level);
      level += 1;
    }
  };
  for (let t = 1; t <= minutes * 60; t++) {
    const w = Math.max(minLv, Math.min(maxLv, level));
    if (t % fightEvery === 0) {
      gain(fightXp('normal', w) * (1 - ELITE) + fightXp('elite', w) * ELITE);
      fights += 1;
      if (fights % QUEST_FIGHTS === 0) gain(XP_REWARD.request(w));
    }
    if (eventEvery && t % eventEvery === 0) gain(XP_REWARD.event(w));
  }
  return (level + xp / xpForNextLevel(level)).toFixed(1);
}

console.log('EXP por nivel:', [1, 3, 5, 8, 10, 15, 20, 30, 52].map((l) => `L${l} ${xpForNextLevel(l)}`).join(', '));
console.log('Minutos | normal (combate 75 s, evento 4 min) | farmeo (combate 35 s)');
for (const m of [30, 60, 120, 180, 300, 600]) {
  console.log(`${String(m).padStart(7)} | ${simulate(m, 75, 240).padStart(35)} | ${simulate(m, 35, 0).padStart(21)}`);
}
