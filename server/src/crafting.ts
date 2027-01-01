/**
 * Phase 37: what the workshop of Bruno and the drops of materials do to one player.
 * roomManager checks who can do it and where; the numbers are in shared/src/crafting.ts.
 */
import {
  BOSS_GEM,
  DISCOVER_BOSS_PREFIX,
  RETIRED_REFUND,
  sellPrice,
  BOSS_MATERIAL,
  CAPTAIN_GEM,
  CAPTAIN_MATERIAL,
  CRAFT,
  ENCHANT,
  ENEMY_GEM,
  ENEMY_MATERIALS,
  GEAR_TRAITS,
  EXCLUSIVE_BY_REGION,
  ITEMS_BY_ID,
  LEGENDARY_BY_REGION,
  MATERIALS,
  MATERIAL_LIST,
  OTHER_ENEMY_MATERIAL,
  RECIPES,
  RECIPES_BY_ID,
  NODE_AMOUNT,
  SALVAGE_BASIC,
  SALVAGE_COUNT,
  areaHub,
  baseItemId,
  enemyArt,
  materialEntries,
  traitCount,
  worldMaterials,
  type CombatEnemy,
  type CraftGain,
  type GemId,
  type ItemRarity,
  type MaterialId,
  type Materials,
  type PlayerState,
  type Recipe,
  type RecipeSource,
} from '@tbd/shared';
import { gearStat } from './traits.js';

const pick = <T>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)];
const between = ([min, max]: readonly number[]): number => min + Math.floor(Math.random() * (max - min + 1));
const RARE: ItemRarity[] = ['raro', 'epico'];

export const emptyGain = (): CraftGain => ({ mats: {}, recipes: [] });
export const hasGain = (g: CraftGain): boolean => materialEntries(g.mats).length > 0 || g.recipes.length > 0;

/** Gives materials to a player and writes them in `gain`. */
export function give(p: PlayerState, gain: CraftGain, id: MaterialId, n = 1): void {
  if (n <= 0) return;
  p.materials = p.materials ?? {};
  p.materials[id] = Math.min(CRAFT.maxStack, (p.materials[id] ?? 0) + n);
  gain.mats[id] = (gain.mats[id] ?? 0) + n;
}

export function take(p: PlayerState, mats: Materials): void {
  p.materials = p.materials ?? {};
  for (const [id, n] of materialEntries(mats)) {
    const left = (p.materials[id] ?? 0) - n;
    if (left > 0) p.materials[id] = left;
    else delete p.materials[id];
  }
}

/** The player learns a recipe. False if it was known. */
export function learn(p: PlayerState, gain: CraftGain, recipe: Recipe): boolean {
  p.recipes = p.recipes ?? [];
  if (p.recipes.includes(recipe.id)) return false;
  p.recipes.push(recipe.id);
  gain.recipes.push(recipe.id);
  return true;
}

const unknown = (p: PlayerState, from: (s: RecipeSource) => boolean): Recipe[] => RECIPES.filter((r) => from(r.source) && !p.recipes?.includes(r.id));

/** Learns one unknown blueprint of a source, if there is one. */
function learnFrom(p: PlayerState, gain: CraftGain, from: (s: RecipeSource) => boolean): boolean {
  const left = unknown(p, from);
  return left.length > 0 && learn(p, gain, pick(left));
}

/** Materials of a world; worlds without their own use the ones of Valderroble. */
function ofWorld(hub: string, rarities?: ItemRarity[]): MaterialId[] {
  const all = worldMaterials(hub);
  const mine = all.length ? all : worldMaterials('valderroble');
  const good = rarities ? mine.filter((id) => rarities.includes(MATERIALS[id].rarity)) : mine;
  return good.length ? good : mine;
}

const GEMS = MATERIAL_LIST.flatMap((m) => (m.gem ? [m.id as GemId] : []));

function maybeGem(p: PlayerState, gain: CraftGain, gem: GemId, chance: number): void {
  if (Math.random() < chance) give(p, gain, gem);
}

/** Materials and blueprints of a won fight, for one player. */
export function fightGain(p: PlayerState, fight: { enemies: CombatEnemy[]; region: string; captainOf?: string; boss?: boolean }): CraftGain {
  const gain = emptyGain();
  const hub = areaHub(fight.region);
  const luck = 1 + gearStat(p, 'mats');
  for (const e of fight.enemies) {
    if (e.summoned || e.captainOf || e.isBoss) continue;
    const id = enemyArt(e.name).id;
    const own = ENEMY_MATERIALS[id] ?? [OTHER_ENEMY_MATERIAL];
    let got: MaterialId | null = null;
    for (const [mat, chance] of own) {
      if (Math.random() >= chance * luck) continue;
      give(p, gain, mat);
      got = mat;
    }
    if (e.elite || e.miniBoss) give(p, gain, got ?? own[0][0]);
    const gem = ENEMY_GEM[id];
    if (gem) maybeGem(p, gain, gem[0], gem[1] * luck);
    if (Math.random() < CRAFT.enemyPlan) learnFrom(p, gain, (s) => s.type === 'enemy' && s.enemy === id);
  }
  if (fight.captainOf) {
    const map = fight.captainOf;
    const n = between(CRAFT.captainMats);
    const own = CAPTAIN_MATERIAL[map];
    if (own) give(p, gain, own);
    for (let i = own ? 1 : 0; i < n; i++) give(p, gain, pick(ofWorld(hub)));
    give(p, gain, 'esencia', between(CRAFT.captainEssence));
    maybeGem(p, gain, CAPTAIN_GEM[map] ?? pick(GEMS), CAPTAIN_GEM[map] ? ENCHANT.captainGem : ENCHANT.otherCaptainGem);
    // Every blueprint of this captain is known: one more material
    if (!learnFrom(p, gain, (s) => s.type === 'captain' && s.map === map)) give(p, gain, pick(ofWorld(hub)));
  }
  if (fight.boss) {
    const own = BOSS_MATERIAL[hub];
    if (own) give(p, gain, own);
    for (let i = own ? 1 : 0; i < CRAFT.bossMats; i++) give(p, gain, pick(ofWorld(hub, RARE)));
    give(p, gain, 'polvo', CRAFT.bossDust);
    for (const r of unknown(p, (s) => s.type === 'boss' && s.hub === hub)) learn(p, gain, r);
    const [gem, chance] = BOSS_GEM[hub] ?? [pick(GEMS), ENCHANT.captainGem];
    maybeGem(p, gain, gem, chance);
  }
  return gain;
}

export function chestGain(p: PlayerState, map: string, rarity: ItemRarity): CraftGain {
  const gain = emptyGain();
  const hub = areaHub(map);
  for (let i = 0; i < CRAFT.chestMats[rarity]; i++) give(p, gain, pick(ofWorld(hub, i === 0 && rarity !== 'comun' ? RARE : undefined)));
  if (rarity === 'epico' || rarity === 'legendario') give(p, gain, 'esencia', CRAFT.chestEssence);
  if (Math.random() < CRAFT.chestPlan) learnFrom(p, gain, (s) => s.type === 'chest' && s.map === map);
  return gain;
}

export function secretGain(p: PlayerState, map: string): CraftGain {
  const gain = emptyGain();
  for (let i = 0; i < CRAFT.secretMats; i++) give(p, gain, pick(ofWorld(areaHub(map))));
  maybeGem(p, gain, 'gem_perla', ENCHANT.secretGem);
  return gain;
}

/** Slot machine, 3 Estrellas: rare materials of the hardest world visited. */
export function jackpotGain(p: PlayerState, hub: string): CraftGain {
  const gain = emptyGain();
  for (let i = 0; i < CRAFT.jackpotMats; i++) give(p, gain, pick(ofWorld(hub, ['raro'])));
  give(p, gain, 'polvo', CRAFT.jackpotDust);
  maybeGem(p, gain, 'gem_perla', ENCHANT.jackpotGem);
  return gain;
}

/** The blueprints of the stairs of a floor. */
export function stairsGain(p: PlayerState, map: string): CraftGain {
  const gain = emptyGain();
  for (const r of unknown(p, (s) => s.type === 'stairs' && s.map === map)) learn(p, gain, r);
  return gain;
}

/** Blueprints of the requests, hunts and story steps this player has already been paid for, and of the bosses already beaten (also in old saves). */
export function questGain(p: PlayerState): CraftGain {
  const gain = emptyGain();
  const done = new Set([...(p.sideDone ?? []), ...(p.storyDone ?? [])]);
  for (const r of unknown(p, (s) => (s.type === 'quest' && done.has(s.id)) || (s.type === 'boss' && Boolean(p.discovered?.includes(`${DISCOVER_BOSS_PREFIX}${s.hub}`))))) learn(p, gain, r);
  return gain;
}

const LEGENDARY_WORLD = new Map([...Object.entries(LEGENDARY_BY_REGION), ...Object.entries(EXCLUSIVE_BY_REGION)].map(([hub, id]) => [id, hub]));

/** Phase 52: pays one retired legendario. Returns the gold. */
export function refund(p: PlayerState, gain: CraftGain, itemId: string): number {
  const gold = sellPrice(ITEMS_BY_ID[itemId].rarity) * RETIRED_REFUND.gold;
  p.gold = (p.gold ?? 0) + gold;
  for (let i = 0; i < RETIRED_REFUND.mats; i++) give(p, gain, pick(ofWorld(LEGENDARY_WORLD.get(baseItemId(itemId)) ?? '')));
  return gold;
}

/** What an item turns into. `hub` is the world for items that belong to none. */
export function salvage(p: PlayerState, itemId: string, hub: string): CraftGain {
  const gain = emptyGain();
  const def = ITEMS_BY_ID[itemId];
  if (!def) return gain;
  const base = baseItemId(itemId);
  const world = def.world || LEGENDARY_WORLD.get(base) || RECIPES_BY_ID[base]?.world || hub;
  let n = between(SALVAGE_COUNT[def.rarity]);
  if (def.rarity !== 'comun') {
    give(p, gain, pick(ofWorld(world, def.rarity === 'raro' ? undefined : RARE)));
    n -= 1;
  }
  for (; n > 0; n--) give(p, gain, pick(SALVAGE_BASIC[def.kind] ?? ['hierro']));
  maybeGem(p, gain, pick(GEMS), ENCHANT.salvageGem[def.rarity] ?? 0);
  return gain;
}

/** Phase 38: one vein or plant. */
export function gather(p: PlayerState, kind: MaterialId): number {
  const n = between(NODE_AMOUNT);
  give(p, emptyGain(), kind, n);
  return n;
}

/** Phase 38: gives an item the traits (✦) its upgrade level must have. Returns the new ones. */
export function rollTraits(p: PlayerState, itemId: string): string[] {
  const def = ITEMS_BY_ID[itemId];
  const mine = p.itemMods?.[itemId]?.traits ?? [];
  const added: string[] = [];
  while (def && mine.length + added.length < traitCount(p.itemUpgrades?.[itemId] ?? 0)) {
    const left = GEAR_TRAITS.filter((t) => t.kind === def.kind && !mine.includes(t.id) && !added.includes(t.id));
    if (left.length === 0) break;
    added.push(pick(left).id);
  }
  if (added.length) {
    p.itemMods = p.itemMods ?? {};
    p.itemMods[itemId] = { ...p.itemMods[itemId], traits: [...mine, ...added] };
  }
  return added;
}

/** "⛏️ 2 Mineral de hierro, 📘 Plano: Garrote" for a line of text. */
/** The same for the message feed: "+3 Hierro". */
export function gainList(gain: CraftGain): string[] {
  const mats = MATERIAL_LIST.filter((m) => gain.mats[m.id]).map((m) => `+${gain.mats[m.id]} ${m.name}`);
  return [...mats, ...gain.recipes.map((id) => `Plano: ${ITEMS_BY_ID[id]?.name ?? id}`)];
}

export function gainText(gain: CraftGain): string {
  const mats = MATERIAL_LIST.filter((m) => gain.mats[m.id]).map((m) => `${m.emoji} ${gain.mats[m.id]} ${m.name}`);
  return [...mats, ...gain.recipes.map((id) => `📘 Plano: ${ITEMS_BY_ID[id]?.name ?? id}`)].join(', ');
}
