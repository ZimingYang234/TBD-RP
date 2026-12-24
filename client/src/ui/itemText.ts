import {
  ITEMS_BY_ID,
  ITEM_SETS,
  MATERIAL_LIST,
  type CraftGain,
  type EquipSlot,
  type ItemSetId,
  type PublicPlayerState,
} from '@tbd/shared';
import { ICON_LUCK, ICON_SHIELD, ICON_SWORD } from './icons';

export const SLOT_LABELS: Record<EquipSlot, string> = {
  weapon: 'Arma',
  armor: 'Armadura',
  amulet: 'Amuleto',
};

export function slotIcon(slot: EquipSlot): string {
  return slot === 'weapon' ? ICON_SWORD : slot === 'armor' ? ICON_SHIELD : ICON_LUCK;
}

export function equippedIn(p: PublicPlayerState, slot: EquipSlot): string | null {
  if (slot === 'weapon') return p.equippedWeaponId ?? null;
  if (slot === 'armor') return p.equippedArmorId ?? null;
  return p.equippedAmuletId ?? null;
}

/** "1,7": crafted amulets give tenths of Suerte. */
export const decimal = (n: number): string => String(Math.round(n * 10) / 10).replace('.', ',');

/** Phase 37: materials and blueprints won, as pills. */
export function craftGainHtml(gain: CraftGain | undefined, pic: (id: string) => string): string {
  if (!gain) return '';
  return [
    ...MATERIAL_LIST.filter((m) => gain.mats[m.id]).map((m) => `<span class="effect-pill mat-pill">${pic(m.id)} ${gain.mats[m.id]} ${escapeHtml(m.name)}</span>`),
    ...gain.recipes.map((id) => `<span class="effect-pill plan-pill">📘 Plano: ${escapeHtml(ITEMS_BY_ID[id]?.name ?? id)}</span>`),
  ].join('');
}

/** Sets with at least one piece equipped: "Ígneo 2/3". */
export function setProgress(p: PublicPlayerState): Array<{ id: ItemSetId; name: string; count: number; bonus: string }> {
  const ids = [p.equippedWeaponId, p.equippedArmorId, p.equippedAmuletId];
  const out: Array<{ id: ItemSetId; name: string; count: number; bonus: string }> = [];
  for (const [id, info] of Object.entries(ITEM_SETS) as Array<[ItemSetId, { name: string; bonus: string }]>) {
    const count = ids.filter((x) => x && ITEMS_BY_ID[x]?.set === id).length;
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
