import {
  BOSS_SETS,
  ITEMS_BY_ID,
  ITEM_SETS,
  MATERIAL_LIST,
  activeAmulet,
  setPiecesOf,
  wornIds,
  type BossSetId,
  type CraftGain,
  type EquipSlot,
  type ItemDef,
  type ItemSetId,
  type PublicPlayerState,
} from '@tbd/shared';
import { ICON_LUCK, ICON_SHIELD, ICON_SWORD } from './icons';
import { menuIcon } from './menuTabs';

export const SLOT_LABELS: Record<EquipSlot, string> = {
  weapon: 'Arma',
  armor: 'Armadura',
  amulet: 'Amuleto',
  amulet2: 'Amuleto 2',
  amulet3: 'Amuleto 3',
};

export function slotIcon(slot: EquipSlot): string {
  return slot === 'weapon' ? ICON_SWORD : slot === 'armor' ? ICON_SHIELD : ICON_LUCK;
}

/** Phase 52: "Activo" (a button in the fight) or "Pasivo", for amulets. */
export function amuletTag(def: ItemDef): string {
  if (def.kind !== 'amulet') return '';
  return activeAmulet(def.id) ? '<span class="amulet-tag active">Activo</span>' : '<span class="amulet-tag">Pasivo</span>';
}

/** Phase 52: what the trophies of a boss give, as 2 lines that light up. */
export function trophyBonusHtml(me: PublicPlayerState | null | undefined, id: BossSetId): string {
  const n = me ? setPiecesOf(me, id) : 0;
  return ([[2, BOSS_SETS[id].two], [3, BOSS_SETS[id].three]] as const).map(([need, text]) => `<div class="trophy-bonus${n >= need ? ' on' : ''}"><b>${need}/3</b> ${escapeHtml(text)}</div>`).join('');
}

/** "1,7": crafted amulets give tenths of Suerte. */
export const decimal = (n: number): string => String(Math.round(n * 10) / 10).replace('.', ',');

/** Phase 37: materials and blueprints won, as pills. */
export function craftGainHtml(gain: CraftGain | undefined, pic: (id: string) => string): string {
  if (!gain) return '';
  return [
    ...MATERIAL_LIST.filter((m) => gain.mats[m.id]).map((m) => `<span class="effect-pill mat-pill">${pic(m.id)} ${gain.mats[m.id]} ${escapeHtml(m.name)}</span>`),
    ...gain.recipes.map((id) => `<span class="effect-pill plan-pill">${menuIcon('grimorio')} Plano: ${escapeHtml(ITEMS_BY_ID[id]?.name ?? id)}</span>`),
  ].join('');
}

/** Sets with at least one piece equipped: "Ígneo 2/3". */
export function setProgress(p: PublicPlayerState): Array<{ id: ItemSetId; name: string; count: number; bonus: string }> {
  const ids = wornIds(p);
  const out: Array<{ id: ItemSetId; name: string; count: number; bonus: string }> = [];
  for (const [id, info] of Object.entries(ITEM_SETS) as Array<[ItemSetId, { name: string; bonus: string }]>) {
    const count = ids.filter((x) => ITEMS_BY_ID[x]?.set === id).length;
    if (count > 0) out.push({ id, name: info.name, count, bonus: info.bonus });
  }
  return out;
}

export function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
