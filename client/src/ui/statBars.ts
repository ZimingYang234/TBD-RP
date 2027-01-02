// Phase 40: the stats of an item as bars, compared with what the player wears in that slot.
import {
  BEST_STATS,
  FORGE_MAX_LEVEL,
  ITEMS_BY_ID,
  itemStats,
  type BarStat,
  type ItemDef,
  type ItemStats,
  type PublicPlayerState,
  slotFor,
  wornIn,
  wornSlot,
} from '@tbd/shared';
import { artHtml } from './art';
import { decimal } from './itemText';
import { menuIcon } from './menuTabs';

export const STAT_INFO: Record<BarStat, { icon: string; label: string; color: string; unit?: string }> = {
  power: { icon: '⚔️', label: 'Poder', color: '#ff8a5c' },
  atk: { icon: '💪', label: 'Ataque', color: '#f2b749' },
  def: { icon: '🛡️', label: 'Defensa', color: '#6fb3ff' },
  hp: { icon: '❤️', label: 'Vida', color: '#ff6b7f' },
  luck: { icon: '🍀', label: 'Suerte', color: '#6fdc8c' },
  crit: { icon: '🎯', label: 'Crítico', color: '#c99bff', unit: '%' },
};

const STAT_PICS: Partial<Record<BarStat, string>> = { power: 'gruk_garrote', atk: 'guanteletes_de_forja', def: 'armor_woodshield', luck: 'amulet_clover', crit: 'weapon_crossbow' };

/** Picture of a stat: an item everybody knows. */
export function statIcon(key: BarStat): string {
  const item = STAT_PICS[key];
  return item ? artHtml({ type: 'items', id: item }, STAT_INFO[key].icon) : menuIcon('vida');
}

const STATS = Object.keys(STAT_INFO) as BarStat[];

export interface Bar {
  icon: string;
  label: string;
  color: string;
  /** Number as shown. */
  text: string;
  /** How full it is, 0-1. */
  fill: number;
  /** End of the bright part that an upgrade adds, 0-1. */
  gain?: number;
  /** Difference with the item in use. */
  delta?: number;
}

const width = (n: number): number => Math.round(Math.max(0, Math.min(1, n)) * 100);

export function barHtml(b: Bar): string {
  const delta = b.delta ? `<span class="sb-delta ${b.delta > 0 ? 'up' : 'down'}">${b.delta > 0 ? '▲ +' : '▼ −'}${decimal(Math.abs(b.delta))}</span>` : '';
  return `<div class="sb-row" style="--sb:${b.color}">
    <span class="sb-label"><span aria-hidden="true">${b.icon}</span> ${b.label}</span>
    <span class="sb-bar" aria-hidden="true">${b.gain !== undefined ? `<i class="sb-gain" style="width:${width(b.gain)}%"></i>` : ''}<i style="width:${width(b.fill)}%"></i></span>
    <strong class="sb-num">${b.text}</strong>${delta}
  </div>`;
}

const statText = (key: BarStat, n: number): string => `${decimal(n)}${STAT_INFO[key].unit ?? ''}`;
const penalty = (def: ItemDef): string => (def.hpPenaltyPct ? `<div class="sb-penalty">−${def.hpPenaltyPct}% Vida máx.</div>` : '');

/** Stats of an item of this player (or of a new one: `owned` false), with its upgrades, traits and gems. */
function statsOf(def: ItemDef, me: PublicPlayerState | null | undefined, owned: boolean): ItemStats {
  return itemStats(def, owned ? (me?.itemUpgrades?.[def.id] ?? 0) : 0, me?.subclass, owned ? me?.itemMods?.[def.id] : undefined);
}

/** One bar per stat of the item. With a player, each shows ▲ or ▼ against what they wear in its slot (`against`: that one). */
export function statBarsHtml(def: ItemDef, me?: PublicPlayerState | null, owned = true, against?: string | null): string {
  const mine = statsOf(def, me, owned);
  const wornId = me ? against !== undefined ? against : wornIn(me, wornSlot(me, def.id) ?? slotFor(me, def) ?? 'weapon') : null;
  const worn = wornId && wornId !== def.id ? statsOf(ITEMS_BY_ID[wornId], me, true) : null;
  const compare = Boolean(me) && wornId !== def.id;
  const rows = STATS.filter((k) => mine[k] || worn?.[k]).map((k) =>
    barHtml({
      ...STAT_INFO[k],
      icon: statIcon(k),
      text: statText(k, mine[k]),
      fill: mine[k] / BEST_STATS[k],
      ...(compare ? { delta: Math.round((mine[k] - (worn?.[k] ?? 0)) * 10) / 10 } : {}),
    })
  );
  return `<div class="stat-bars">${rows.join('')}${penalty(def)}</div>`;
}

/** Before → after of the next upgrade, with the gain bright at the end of the bar. */
export function upgradeBarsHtml(def: ItemDef, me: PublicPlayerState, level: number): string {
  const mods = me.itemMods?.[def.id];
  const now = itemStats(def, level, me.subclass, mods);
  const next = itemStats(def, level + 1, me.subclass, mods);
  const rows = STATS.filter((k) => now[k] || next[k]).map((k) => {
    const up = next[k] > now[k];
    return barHtml({
      ...STAT_INFO[k],
      icon: statIcon(k),
      text: up ? `${statText(k, now[k])} <span class="sb-next">→ ${statText(k, next[k])}</span>` : statText(k, now[k]),
      fill: now[k] / BEST_STATS[k],
      ...(up ? { gain: next[k] / BEST_STATS[k] } : {}),
    });
  });
  return `<div class="stat-bars sb-upgrade">${rows.join('')}${penalty(def)}</div>`;
}

/** Level of an item: ★★★☆☆ */
export function starsHtml(level: number): string {
  return `<span class="item-stars" role="img" aria-label="Nivel ${level} de ${FORGE_MAX_LEVEL}">${'★'.repeat(level)}<span>${'☆'.repeat(Math.max(0, FORGE_MAX_LEVEL - level))}</span></span>`;
}
