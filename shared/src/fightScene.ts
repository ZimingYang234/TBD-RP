// Phase 54: the picture behind each fight (client/public/art/scenes/<id>.webp) and the light of its fire.
import type { ArtRef } from './art.js';
import { REGION_BOSSES, areaHub } from './constants.js';
import { dayPhase } from './living.js';
import type { CombatState } from './types.js';

/** A soft orange light over lava or fire: x, y (its middle), width and height, all in % of the picture. */
export type FightGlow = [x: number, y: number, w: number, h: number];

interface FightPicture {
  id: string;
  glow?: FightGlow[];
}

interface FightPlace extends FightPicture {
  /** Maps whose fights use it. The inside of a house uses the one of the map outside. */
  maps?: string[];
  /** Name of the boss whose fight uses it, on any map. */
  boss?: string;
  /** Every fight between players. */
  pvp?: boolean;
  night?: FightPicture;
  /** Under the sky: orange light at dawn and dusk. */
  sky?: boolean;
}

const FIGHT_PLACES: FightPlace[] = [
  { id: 'fight_aldea', maps: ['valderroble'], sky: true, night: { id: 'fight_aldea_noche' } },
  { id: 'fight_bosque', maps: ['valderroble-bosque'], sky: true, night: { id: 'fight_bosque_noche' } },
  { id: 'fight_mina', maps: ['valderroble-mina'], glow: [[10.4, 29, 22, 40], [45.3, 18, 22, 40], [89.8, 35, 22, 40]] },
  { id: 'fight_campamento', maps: ['valderroble-campamento'], sky: true, night: { id: 'fight_campamento_noche', glow: [[57.7, 32, 46, 52]] } },
  { id: 'fight_claro', maps: ['santuario-roble'], sky: true, night: { id: 'fight_claro_noche' } },
  { id: 'fight_solceniza_1', maps: ['solceniza'], glow: [[28, 40, 44, 40], [72, 40, 44, 40], [50, 30, 20, 50]] },
  { id: 'fight_solceniza_2', maps: ['solceniza-2'], glow: [[51, 42, 40, 62], [12, 56, 20, 44], [88.5, 39, 20, 44]] },
  { id: 'fight_solceniza_3', maps: ['solceniza-3'], glow: [[34, 20, 20, 44], [67, 20, 20, 44]] },
  { id: 'fight_solceniza_4', maps: ['solceniza-4'], glow: [[50, 29, 34, 56], [22, 42, 40, 36], [76, 42, 40, 36]] },
  { id: 'fight_solceniza_5', maps: ['solceniza-5', 'solceniza-dragon'], glow: [[49, 44, 74, 46], [28, 32, 20, 50], [72, 32, 24, 50]] },
  { id: 'fight_duelo', pvp: true, sky: true },
  { id: 'fight_gruk_arriba', boss: REGION_BOSSES.valderroble.name, sky: true, glow: [[27.3, 13, 20, 36], [73, 13, 20, 36]] },
  { id: 'fight_dragon_arriba', boss: REGION_BOSSES.solceniza.name, glow: [[3, 60, 30, 110], [97, 60, 30, 110], [50, 3, 100, 34]] },
];

export interface FightScene {
  art: ArtRef;
  glow: FightGlow[];
  /** Dawn or dusk. */
  tint: boolean;
}

function sceneOf(place: FightPlace | undefined, at: number): FightScene | null {
  if (!place) return null;
  const phase = dayPhase(at);
  const pic = (phase === 'night' && place.night) || place;
  return { art: { type: 'scenes', id: pic.id }, glow: pic.glow ?? [], tint: Boolean(place.sky) && (phase === 'dawn' || phase === 'dusk') };
}

const placeOfMap = (mapId: string): FightPlace | undefined =>
  FIGHT_PLACES.find((p) => p.maps?.includes(mapId)) ?? FIGHT_PLACES.find((p) => p.maps?.includes(areaHub(mapId)));

/** Picture of the normal fights of a map at a moment. Null: that place has none, so it keeps the gradient. */
export function mapFightScene(mapId: string, at: number): FightScene | null {
  return sceneOf(placeOfMap(mapId), at);
}

/** Picture of a fight. `at`: when it started, so it does not change in the middle. */
export function fightScene(combat: Pick<CombatState, 'mode' | 'enemies'>, mapId: string, at: number): FightScene | null {
  if (combat.mode === 'pvp') return sceneOf(FIGHT_PLACES.find((p) => p.pvp), at);
  const boss = combat.enemies.find((e) => e.isBoss);
  // A boss without a picture from above keeps its floor
  return boss ? sceneOf(FIGHT_PLACES.find((p) => p.boss === boss.name), at) : mapFightScene(mapId, at);
}
