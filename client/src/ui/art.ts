// Phase 25: pictures (pixel art) with the emoji or icon as fallback until the PNG exists.
import {
  ITEMS_BY_ID,
  MATERIALS,
  materialItemId,
  materialOfItem,
  PLAYER_EMOJI,
  STATUS_DEFS,
  TREE_SKILLS_BY_ID,
  characterArt,
  enemyEmoji,
  foeArts,
  itemArt,
  markArt,
  skillArt,
  statusArt,
  type ArtRef,
  type ArtType,
  type FightMark,
  type PublicPlayerState,
  type StatusKind,
  type TreeSkill,
  activeAmulet,
  artExt,
} from '@tbd/shared';
import { ICON_ECLIPSE_KEY, ICON_POTION } from './icons';
import { escapeHtml, slotIcon } from './itemText';

/** "type/id" of every PNG at build time; null in dev (then every picture is tried). */
declare const __ART_FILES__: string[] | null;

const existing = __ART_FILES__ ? new Set(__ART_FILES__) : null;
const broken = new Set<string>();
const preloaded = new Map<string, HTMLImageElement>();

const keyOf = (ref: ArtRef): string => `${ref.type}/${ref.id}`;

export function artUrl(type: ArtType, id: string): string {
  return `/art/${type}/${encodeURIComponent(id)}.${artExt(type)}`;
}

export function hasArt(ref: ArtRef): boolean {
  const key = keyOf(ref);
  return !broken.has(key) && (!existing || existing.has(key));
}

/** This picture did not load: it is not asked for again. */
export function markBroken(ref: ArtRef): void {
  broken.add(keyOf(ref));
}

/**
 * The picture, or `fallback` (trusted HTML: an emoji or an icon) while there is none.
 * By default it is as big as the text around it; `cls` changes that.
 */
export function artHtml(ref: ArtRef, fallback: string, cls = ''): string {
  if (!hasArt(ref)) return fallback;
  return `<img class="art-img${cls ? ` ${cls}` : ''}" src="${artUrl(ref.type, ref.id)}" alt="" decoding="sync" draggable="false" data-art="${escapeHtml(keyOf(ref))}" data-art-fallback="${escapeHtml(fallback)}" />`;
}

/** Icon of Maná, a row or the job of an enemy, as big as the text next to it. */
export function markHtml(mark: FightMark, fallback: string): string {
  return artHtml(markArt(mark), fallback, 'art-mark');
}

// Same as an onerror on each picture (error events do not bubble, so this listens while capturing)
document.addEventListener(
  'error',
  (e) => {
    const img = e.target;
    if (!(img instanceof HTMLImageElement) || !img.dataset.art) return;
    broken.add(img.dataset.art);
    img.outerHTML = img.dataset.artFallback ?? '';
  },
  true
);

/** Loads the pictures one screen is about to need. */
export function preloadArt(refs: ArtRef[]): void {
  for (const ref of refs) {
    const key = keyOf(ref);
    if (!hasArt(ref) || preloaded.has(key)) continue;
    const img = new Image();
    img.onerror = () => broken.add(key);
    img.src = artUrl(ref.type, ref.id);
    preloaded.set(key, img);
  }
}

export function characterHtml(p: Pick<PublicPlayerState, 'playerClass' | 'race'>, fallback = PLAYER_EMOJI[p.playerClass] ?? '🙂', cls = ''): string {
  return artHtml(characterArt(p.playerClass, p.race), fallback, cls);
}

/** Phase 53: an enemy's portrait, or the picture it has on the map, or its emoji. */
export function enemyHtml(name: string, cls = ''): string {
  return foeArts(name, 'fight').reduceRight((fallback, ref) => artHtml(ref, fallback, cls), enemyEmoji(name));
}

export function statusHtml(kind: StatusKind): string {
  return artHtml(statusArt(kind), STATUS_DEFS[kind].emoji);
}

export function skillHtml(s: TreeSkill, cls = ''): string {
  return artHtml(skillArt(s.id), s.emoji, cls);
}

const TROPHY_EMOJI: Record<string, string> = { gruk_corona: '👑', gruk_garrote: '🏏', gruk_cuerno: '📯', dragon_escama: '🐉', dragon_garra: '🦖', dragon_corazon: '❤️‍🔥' };

function itemFallback(itemId: string): string {
  const mat = materialOfItem(itemId);
  if (mat) return mat.emoji;
  const def = ITEMS_BY_ID[itemId];
  const active = activeAmulet(itemId);
  if (active) return active.icon;
  if (def?.kind === 'trophy') return TROPHY_EMOJI[itemId] ?? '🏆';
  if (def?.kind === 'weapon' || def?.kind === 'armor' || def?.kind === 'amulet') return slotIcon(def.kind);
  if (itemId === 'potion' || itemId === 'elixir' || itemId === 'pocion_sanadora') return ICON_POTION;
  if (itemId === 'bomb' || itemId.startsWith('bomba_')) return '💣';
  if (itemId === 'sanctum_key') return ICON_ECLIPSE_KEY;
  return TREE_SKILLS_BY_ID[itemId] ? '📜' : '🎁';
}

/** Small, inside a line of text. */
export function itemHtml(itemId: string, cls = ''): string {
  return artHtml(itemArt(itemId), itemFallback(itemId), cls);
}

/** Phase 37: a material, by its id ("hierro"). */
export function materialHtml(id: string, cls = ''): string {
  return `<span class="mat-pic ${cls}">${artHtml(itemArt(materialItemId(id)), MATERIALS[id]?.emoji ?? '🎁')}</span>`;
}

/** Picture box at the start of a bag, shop or loot card. */
export function itemBoxHtml(itemId: string): string {
  return `<span class="art-box">${itemHtml(itemId, 'art-fill')}</span>`;
}
