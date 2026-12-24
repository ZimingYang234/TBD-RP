// Phase 38: what elements, gems and upgrade traits do, in words and with their pictures.
import {
  AMULET_GEMS,
  ELEMENTS,
  ENCHANT,
  GEAR_TRAITS_BY_ID,
  MATERIALS,
  STATUS_DEFS,
  armorElements,
  weaponElements,
  type ElementId,
  type GemId,
  type ItemDef,
  type ItemMods,
} from '@tbd/shared';
import { artHtml, itemBoxHtml, materialHtml } from './art';
import { escapeHtml } from './itemText';

const pct = (n: number): string => `${String(Math.round(n * 1000) / 10).replace('.', ',')}%`;

export function elementHtml(id: ElementId, cls = ''): string {
  return artHtml({ type: 'elements', id }, ELEMENTS[id].emoji, cls);
}

/** What the elements of an item do, one line for each. */
function elementLines(kind: string, mods: ItemMods | undefined): Array<{ id: ElementId; text: string }> {
  if (kind === 'weapon') {
    return weaponElements(mods).map((e) => ({
      id: e.element,
      text: [...e.procs.map((p) => `${pct(p.chance)} de ${STATUS_DEFS[p.kind].name}`), ...(e.heal ? [`te cura el ${pct(e.heal)} del daño que haces`] : [])].join(' y '),
    }));
  }
  if (kind !== 'armor') return [];
  return armorElements(mods).map((id) => ({
    id,
    text: `${ELEMENTS[id].resists
      .map((k) => (k === 'stun' || k === 'frozen' ? `${Math.round(ENCHANT.resistLostTurn * 100)}% de evitar ${STATUS_DEFS[k].name}` : `${STATUS_DEFS[k].name} te dura 1 turno menos`))
      .join(' y ')}${id === 'fuego' ? ` y el Calor sube un ${Math.round((1 - ENCHANT.fireHeat) * 100)}% más despacio` : ''}`,
  }));
}

/** What an element would do in this item. */
export function elementText(def: ItemDef, element: ElementId, mods?: ItemMods): string {
  return elementLines(def.kind, { ...mods, element }).find((l) => l.id === element)?.text ?? '';
}

/** What a gem would do in this item, with everything it already has. */
export function gemText(def: ItemDef, gem: GemId, mods?: ItemMods): string {
  if (def.kind === 'amulet') return AMULET_GEMS[gem].text;
  const element = MATERIALS[gem].gem!;
  const line = elementLines(def.kind, { ...mods, gems: [...(mods?.gems ?? []), gem] }).find((l) => l.id === element);
  return line ? `${ELEMENTS[element].name}: ${line.text}` : '';
}

/** The lines under the stats of an item: element, gems and traits (✦). */
export function modsHtml(def: ItemDef, mods: ItemMods | undefined): string {
  if (!mods) return '';
  const lines = [
    ...elementLines(def.kind, mods).map((l) => `<div class="mod-line" style="color:${ELEMENTS[l.id].color}">${elementHtml(l.id)} ${escapeHtml(`${ELEMENTS[l.id].name}: ${l.text}`)}</div>`),
    ...(def.kind === 'amulet' ? (mods.gems ?? []).map((g) => `<div class="mod-line">${materialHtml(g, 'ws-pic-s')} ${escapeHtml(AMULET_GEMS[g].text)}</div>`) : []),
    ...(mods.traits ?? []).map((t) => `<div class="mod-line mod-trait">✦ ${escapeHtml(GEAR_TRAITS_BY_ID[t]?.text ?? '')}</div>`),
  ];
  const gems = def.kind === 'amulet' ? '' : (mods.gems ?? []).map((g) => `<span title="${escapeHtml(MATERIALS[g].name)}">${materialHtml(g, 'ws-pic-s')}</span>`).join('');
  return `${gems ? `<div class="mod-line">${gems}</div>` : ''}${lines.join('')}`;
}

/** Picture box of an item, with its element in a corner. */
export function gearBoxHtml(itemId: string, mods: ItemMods | undefined): string {
  if (!mods?.element) return itemBoxHtml(itemId);
  const e = ELEMENTS[mods.element];
  return `<span class="el-box" title="${escapeHtml(e.name)}">${itemBoxHtml(itemId)}<span class="el-badge" style="--el:${e.color}">${elementHtml(e.id)}</span></span>`;
}
