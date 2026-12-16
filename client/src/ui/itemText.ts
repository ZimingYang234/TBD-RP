import {
  ITEMS_BY_ID,
  ITEM_SETS,
  FORGE_WEAPON_DMG_PER_LEVEL,
  type EquipSlot,
  type ItemDef,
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

/** Base stats line, Forge level included. */
export function statsLine(def: ItemDef, level = 0): string {
  const parts: string[] = [];
  if (def.kind === 'weapon') {
    if (def.dice) parts.push(def.dice);
    if (def.attackBonus) parts.push(`+${def.attackBonus} ATQ`);
    if (level > 0) parts.push(`+${Math.round(level * FORGE_WEAPON_DMG_PER_LEVEL * 100)}% daño`);
  } else if (def.kind === 'armor') {
    const d = (def.defenseBonus ?? 0) + level;
    parts.push(`${d >= 0 ? '+' : ''}${d} DEF`);
    if (def.hpBonus) parts.push(`+${def.hpBonus} Vida`);
  } else if (def.kind === 'amulet') {
    parts.push(`+${(def.luckBonus ?? 0) + level} Suerte`);
  }
  if (def.critBonus) parts.push(`+${def.critBonus}% crítico`);
  if (def.hpPenaltyPct) parts.push(`-${def.hpPenaltyPct}% Vida máx`);
  return parts.join(' · ');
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
