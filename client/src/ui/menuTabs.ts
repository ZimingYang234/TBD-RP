// Phase 56: the tabs that join the menus (Personaje, Mochila, Misiones, Combate, Grimorio). A click on any [data-menu] opens it (main.ts).
export type MenuId = 'character' | 'bag' | 'quests' | 'combat' | 'guide';

export const MENUS: ReadonlyArray<{ id: MenuId; name: string; icon: string; key: string }> = [
  { id: 'character', name: 'Personaje', icon: 'personaje', key: 'Q' },
  { id: 'bag', name: 'Mochila', icon: 'mochila', key: 'I' },
  { id: 'quests', name: 'Misiones', icon: 'misiones', key: 'J' },
  { id: 'combat', name: 'Combate', icon: 'combate', key: 'C' },
  { id: 'guide', name: 'Grimorio', icon: 'grimorio', key: 'G' },
];

/** Picture of the menus (client/src/skin/i_<name>.png). */
export const menuIcon = (name: string): string => `<i class="mi mi-${name}" aria-hidden="true"></i>`;

let badges: Partial<Record<MenuId, number>> = {};

/** Red number of things to look at: points to spend, new skills. */
export function badgeHtml(id: MenuId): string {
  const n = badges[id] ?? 0;
  return `<b class="mn-badge" data-badge="${id}"${n ? '' : ' hidden'}>${n}</b>`;
}

export function setMenuBadges(next: Partial<Record<MenuId, number>>): void {
  badges = next;
  document.querySelectorAll<HTMLElement>('[data-badge]').forEach((el) => {
    const n = badges[el.dataset.badge as MenuId] ?? 0;
    if (el.textContent !== String(n)) el.textContent = String(n);
    el.hidden = n === 0;
  });
}

export function menuTabsHtml(on: MenuId): string {
  return `<nav class="mn-tabs" aria-label="Menús">${MENUS.map(
    (m) =>
      `<button type="button" class="wb mn-tab${m.id === on ? ' gold' : ''}" data-menu="${m.id}" data-k="menu:${m.id}"${m.id === on ? ' aria-current="page"' : ''} title="${m.name} (${m.key})" aria-label="${m.name}">${menuIcon(m.icon)}<span>${m.name}</span>${badgeHtml(m.id)}</button>`
  ).join('')}</nav>`;
}

export const closeHtml = (key = ''): string => `<button type="button" class="wb iron mn-close" data-close data-k="close" title="Cerrar${key ? ` (${key})` : ''}" aria-label="Cerrar">✕</button>`;

/** On a narrow screen the columns are one under the other: goes to what was just opened. */
export function showPart(el: Element | null | undefined): void {
  if (el && window.matchMedia('(max-width: 900px)').matches) el.scrollIntoView({ block: 'nearest' });
}
