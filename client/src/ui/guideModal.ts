import { COLLECTION_ITEM_IDS, COLLECTION_REWARDS, RARITY_COLORS, RARITY_LABELS, type ItemRarity, type PublicRoomState,
  wornIds,
} from '@tbd/shared';
import {
  CARD_TYPES,
  CONSUMABLES,
  GUIDE_WORLDS,
  RARITY_ORDER,
  buildGuideCards,
  cardSearchText,
  esc,
  plain,
  rootWorld,
  type CardType,
  type GuideCard,
} from './guideCards';
import { artHtml, enemyHtml, itemHtml, statusHtml } from './art';
import { hintsEnabled, setHintsEnabled } from './hints';
import { closeBtn } from './window';
import { menuIcon, menuTabsHtml } from './menuTabs';
import { picText } from './picText';

/**
 * Phase 11: Grimorio (guide book). It never pauses the game.
 * Phase 26: everything is a card (see guideCards.ts); a tap opens its detail.
 * Phase 57: an open book: the cards on the left page, the detail on the right one. Over a fight, only one page at the side.
 */

type TypeFilter = CardType | 'todo';

/** Picture of each ribbon. */
const TYPE_PICS: Record<TypeFilter, () => string> = {
  todo: () => menuIcon('grimorio'),
  reglas: () => itemHtml('scroll_oak'),
  enemigos: () => enemyHtml('Lobo Huargo'),
  jefes: () => itemHtml('amulet_goblin_crown'),
  objetos: () => menuIcon('mochila'),
  habilidades: () => artHtml({ type: 'skills', id: 'skill_safe' }, '✨'),
  estados: () => statusHtml('burn'),
  combos: () => statusHtml('fury'),
  razas: () => menuIcon('personaje'),
  mapas: () => menuIcon('lugar'),
};

/** Types whose cards have to be found: their button shows the count. */
const COUNTED: ReadonlySet<TypeFilter> = new Set<TypeFilter>(['enemigos', 'jefes', 'objetos']);

export class GuideModal {
  private panelEl: HTMLElement | null = null;
  private open = false;
  private type: TypeFilter = 'reglas';
  private rarity: ItemRarity | '' = '';
  private world = '';
  private query = '';
  private detailId: string | null = null;
  private cards: GuideCard[] = [];
  private room: PublicRoomState | null = null;
  private myId: string | null = null;

  constructor(private readonly onToggled: () => void = () => {}) {}

  public isOpen(): boolean {
    return this.open;
  }

  /** Open on a type or a card (map:<id>, boss:<id>, item:<id>). */
  public show(room: PublicRoomState | null, myId: string | null, page?: string): void {
    this.room = room;
    this.myId = myId;
    this.open = true;
    this.cards = buildGuideCards(room, myId);
    this.detailId = null;
    if (page) {
      const [kind, id] = page.split(':');
      const card = this.card(page) ?? (id ? this.card(`${kind}:${rootWorld(id)}`) : undefined);
      const type = card?.type ?? CARD_TYPES.find((t) => t.id === page)?.id;
      if (type) {
        this.clearFilters();
        this.type = type;
      }
      this.detailId = card?.id ?? null;
    }
    this.render();
  }

  public toggle(room: PublicRoomState | null, myId: string | null): void {
    if (this.open) this.hide();
    else this.show(room, myId);
  }

  public hide(): void {
    this.open = false;
    this.detailId = null;
    this.panelEl?.remove();
    this.panelEl = null;
    window.removeEventListener('keydown', this.onEscape, true);
    this.onToggled();
  }

  /** From the map it is a menu that covers it. In a fight, a page at the side. */
  public coversMap(): boolean {
    return this.open && this.room?.phase === 'playing';
  }

  private place(): void {
    const el = this.panelEl;
    if (!el) return;
    const menu = this.coversMap();
    el.classList.toggle('mn-overlay', menu);
    const tabs = el.querySelector('#gb-tabs')!;
    if (Boolean(tabs.childElementCount) !== menu) tabs.innerHTML = menu ? menuTabsHtml('guide') : '';
  }

  /** New room state while open (collection counts can change). */
  public update(room: PublicRoomState | null): void {
    if (!this.open) return;
    const before = this.stateKey();
    this.room = room;
    this.place();
    if (this.stateKey() === before) return;
    this.cards = buildGuideCards(this.room, this.myId);
    this.renderFilters();
    this.renderGrid(true);
    this.renderDetail();
  }

  private stateKey(): string {
    const me = this.room?.players.find((p) => p.id === this.myId);
    return [me?.discovered, this.room?.visitedRegions, this.room?.keyPieces].map((l) => (l ?? []).length).join(':') + `:${me?.collectionClaimed ?? 0}:${me?.equippedWeaponId}:${me?.equippedArmorId}:${me ? wornIds(me) : ''}:${me?.trophies}:${(me?.recipes ?? []).length}:${JSON.stringify(me?.itemUpgrades ?? {})}`;
  }

  private card(id: string): GuideCard | undefined {
    return this.cards.find((c) => c.id === id);
  }

  private clearFilters(): void {
    this.query = '';
    this.rarity = '';
    this.world = '';
    const search = this.panelEl?.querySelector<HTMLInputElement>('#gb-search');
    if (search) search.value = '';
  }

  /** Before the fight screen's own Escape: closes the detail first, then the Grimorio. */
  private onEscape = (e: KeyboardEvent): void => {
    if (e.key !== 'Escape' || !this.open) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (this.detailId && !this.sideBySide()) this.openDetail(null);
    else this.hide();
  };

  private render(): void {
    if (!this.panelEl) {
      const el = document.createElement('aside');
      el.id = 'guide-panel';
      el.className = 'guide-panel';
      el.setAttribute('aria-label', 'Grimorio');
      // Enter on a card must not also confirm an action of the fight behind
      el.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ' || e.target instanceof HTMLSelectElement) e.stopPropagation();
      });
      el.addEventListener('click', (e) => this.onClick(e));
      document.body.appendChild(el);
      window.addEventListener('keydown', this.onEscape, true);
      this.panelEl = el;
    }
    this.panelEl.innerHTML = `
      <div class="mn gb">
        <div id="gb-tabs"></div>
        <div class="gb-book frame">
          ${closeBtn('gb-close', 'Cerrar (G)')}
          <nav class="gb-types" id="gb-types" aria-label="Partes del Grimorio"></nav>
          <section class="gb-page">
            <div class="gb-header">
              <h2>Grimorio</h2>
              <input id="gb-search" class="gb-search hole" type="search" placeholder="Buscar..." aria-label="Buscar en el Grimorio" />
              <label class="gb-hints"><input type="checkbox" id="gb-hints" ${hintsEnabled() ? 'checked' : ''}/> Pistas</label>
            </div>
            <div class="gb-selects" id="gb-selects"></div>
            <div class="gb-body" id="gb-body"></div>
          </section>
          <div class="gb-page gb-right parch" id="gb-detail"></div>
        </div>
      </div>
    `;
    this.place();
    const search = this.panelEl.querySelector<HTMLInputElement>('#gb-search')!;
    search.value = this.query;
    search.addEventListener('input', () => {
      // A new search looks everywhere; the filters can narrow it afterwards
      if (!this.query && search.value) {
        this.type = 'todo';
        this.rarity = '';
        this.world = '';
      }
      this.query = search.value;
      this.detailId = null;
      this.renderFilters();
      this.renderGrid();
    });
    search.addEventListener('keydown', (e) => e.stopPropagation());
    this.panelEl.querySelector<HTMLInputElement>('#gb-hints')?.addEventListener('change', (e) => {
      setHintsEnabled((e.target as HTMLInputElement).checked);
    });
    this.renderFilters();
    this.renderGrid();
    this.renderDetail();
    this.onToggled();
  }

  private onClick(e: MouseEvent): void {
    const target = e.target as HTMLElement;
    if (target.closest('#gb-close')) {
      this.hide();
      return;
    }
    const type = target.closest<HTMLElement>('[data-type]')?.dataset.type;
    if (type) {
      this.type = type as TypeFilter;
      this.rarity = '';
      this.world = '';
      this.detailId = null;
      this.renderFilters();
      this.renderGrid();
      return;
    }
    if (target.closest('#gb-detail-close')) {
      this.openDetail(null);
      return;
    }
    const id = target.closest<HTMLElement>('[data-card]')?.dataset.card;
    if (id) this.openDetail(id);
  }

  /** Over the map on a wide screen the list and the page are side by side: the page is never empty. */
  private sideBySide(): boolean {
    return this.coversMap() && window.matchMedia('(min-width: 761px)').matches;
  }

  private openDetail(id: string | null): void {
    const before = this.detailId;
    this.detailId = id;
    this.renderDetail();
    if (id) this.panelEl?.querySelector<HTMLElement>('#gb-detail-close')?.focus({ preventScroll: true });
    else if (before) {
      this.panelEl?.querySelector<HTMLElement>(`#gb-body [data-card="${CSS.escape(before)}"]`)?.focus({ preventScroll: true });
    }
  }

  private renderFilters(): void {
    const typesEl = this.panelEl?.querySelector<HTMLElement>('#gb-types');
    const selectsEl = this.panelEl?.querySelector<HTMLElement>('#gb-selects');
    if (!typesEl || !selectsEl) return;
    const button = (id: TypeFilter, label: string): string => {
      // Consumables are always known, they are not part of the collection
      const list = this.cards.filter((c) => c.type === id && c.group !== CONSUMABLES);
      const count = COUNTED.has(id) ? ` <small>${list.filter((c) => !c.hidden).length}/${list.length}</small>` : '';
      return `<button type="button" class="wb gb-type ${id === this.type ? 'gold active' : ''}" data-type="${id}" aria-pressed="${id === this.type}">${TYPE_PICS[id]()}<span>${label}${count}</span></button>`;
    };
    typesEl.innerHTML = button('todo', 'Todo') + CARD_TYPES.map((t) => button(t.id, t.label)).join('');

    const inType = this.cards.filter((c) => this.type === 'todo' || c.type === this.type);
    const rarities = RARITY_ORDER.filter((r) => inType.some((c) => c.rarity === r));
    const worlds = GUIDE_WORLDS.filter((w) => inType.some((c) => c.worlds.includes(w.id)));
    const select = (id: string, all: string, value: string, options: Array<{ id: string; label: string }>): string =>
      options.length < 2
        ? ''
        : `<span class="gb-pick"><select class="wb gb-select" id="${id}" aria-label="${all}"><option value="">${all}</option>${options
            .map((o) => `<option value="${o.id}" ${o.id === value ? 'selected' : ''}>${esc(o.label)}</option>`)
            .join('')}</select></span>`;
    selectsEl.innerHTML =
      select('gb-rarity', 'Todas las rarezas', this.rarity, rarities.map((r) => ({ id: r, label: RARITY_LABELS[r] }))) +
      select('gb-world', 'Todos los mundos', this.world, worlds);
    selectsEl.querySelector<HTMLSelectElement>('#gb-rarity')?.addEventListener('change', (e) => {
      this.rarity = (e.target as HTMLSelectElement).value as ItemRarity | '';
      this.renderGrid();
    });
    selectsEl.querySelector<HTMLSelectElement>('#gb-world')?.addEventListener('change', (e) => {
      this.world = (e.target as HTMLSelectElement).value;
      this.renderGrid();
    });
  }

  /** Collection counter and its rewards (25/50/75/100% of the items). */
  private collectionHtml(): string {
    const me = this.room?.players.find((p) => p.id === this.myId);
    const found = new Set(me?.discovered ?? []);
    const have = COLLECTION_ITEM_IDS.filter((id) => found.has(id)).length;
    const total = COLLECTION_ITEM_IDS.length;
    const claimed = me?.collectionClaimed ?? 0;
    return `<div class="gb-collection">
      <div><strong>Colección ${have}/${total}</strong></div>
      <div class="gb-bar"><span style="width:${(have / total) * 100}%"></span></div>
      <div class="gb-rewards">${COLLECTION_REWARDS.map(
        (r, i) =>
          `<span class="${claimed > i ? 'got' : ''}">${claimed > i ? '✓' : `${r.pct}%`} ${itemHtml('slot_moneda')} ${r.gold}${r.goldenTokens > 0 ? ` 🎟️ ${r.goldenTokens}` : ''}</span>`
      ).join('')}</div>
    </div>`;
  }

  private cardHtml(c: GuideCard): string {
    // Pictures load when their card gets near the screen
    const pic = picText(c.pic).replace('<img ', '<img loading="lazy" ');
    return `<button type="button" class="wb gb-card ${c.hidden ? 'is-hidden' : ''}" style="--c:${c.color}" data-card="${esc(c.id)}">
      <span class="gb-pic slot" aria-hidden="true">${pic}</span>
      <span class="gb-card-text"><span class="gb-name">${esc(c.name)}</span><span class="gb-line">${esc(c.line)}</span></span>
    </button>`;
  }

  private renderGrid(keepScroll = false): void {
    const body = this.panelEl?.querySelector<HTMLElement>('#gb-body');
    if (!body) return;
    const words = plain(this.query).split(/\s+/).filter(Boolean);
    const shown = this.cards.filter(
      (c) =>
        (this.type === 'todo' || c.type === this.type) &&
        (!this.rarity || c.rarity === this.rarity) &&
        (!this.world || c.worlds.includes(this.world)) &&
        (words.length === 0 || words.every((w) => cardSearchText(c).includes(w)))
    );
    const groups = new Map<string, GuideCard[]>();
    for (const c of shown) groups.set(c.group, [...(groups.get(c.group) ?? []), c]);
    const scroll = body.scrollTop;
    body.innerHTML =
      (this.type === 'objetos' ? this.collectionHtml() : '') +
      (shown.length === 0
        ? '<div class="gb-note">Nada encontrado.</div>'
        : [...groups]
            .map(([name, list]) => `<h3 class="gb-group">${esc(name)}</h3><div class="gb-grid">${list.map((c) => this.cardHtml(c)).join('')}</div>`)
            .join(''));
    body.scrollTop = keepScroll ? scroll : 0;
    this.renderDetail();
  }

  private renderDetail(): void {
    const el = this.panelEl?.querySelector<HTMLElement>('#gb-detail');
    if (!el) return;
    const picked = this.detailId ? this.card(this.detailId) : undefined;
    const first = this.panelEl?.querySelector<HTMLElement>('#gb-body [data-card]')?.dataset.card;
    const c = picked ?? (first && this.sideBySide() ? this.card(first) : undefined);
    el.classList.toggle('on', Boolean(picked));
    this.panelEl?.querySelectorAll<HTMLElement>('#gb-body [data-card]').forEach((x) => x.classList.toggle('on', x.dataset.card === c?.id));
    if (!c) {
      el.innerHTML = `<div class="gb-blank" aria-hidden="true">${TYPE_PICS[this.type]()}</div>`;
      return;
    }
    const links = c.links.map((id) => this.card(id)).filter((x): x is GuideCard => Boolean(x));
    const tag = c.rarity ? `<span class="gb-tag" style="--rar:${RARITY_COLORS[c.rarity]}">${esc(RARITY_LABELS[c.rarity])}</span>` : '';
    el.innerHTML = `
      <section class="gb-sheet ${c.hidden ? 'is-hidden' : ''}" style="--c:${c.color}" aria-label="${esc(c.name)}">
        <div class="gb-sheet-top">
          <span class="gb-pic gb-pic-lg slot" aria-hidden="true">${picText(c.pic)}</span>
          <div class="gb-sheet-title"><h3>${esc(c.name)}</h3>${tag}</div>
          <button type="button" class="wb iron" id="gb-detail-close" aria-label="Cerrar la carta">✕</button>
        </div>
        ${c.chips.length > 0 ? `<div class="gb-chips">${c.chips.map((x) => `<span class="gb-chip" title="${esc(x.title)}"><small>${esc(x.title)}</small>${picText(x.icon)} ${esc(x.text)}</span>`).join('')}</div>` : ''}
        ${c.bars ?? ''}
        ${c.lines.map((l) => `<p>${esc(l)}</p>`).join('')}
        ${
          links.length > 0
            ? `<div class="gb-links">${links
                .map((x) => `<button type="button" class="gb-link ${x.hidden ? 'is-hidden' : ''}" style="--c:${x.color}" data-card="${esc(x.id)}"><span class="gb-pic gb-pic-sm slot" aria-hidden="true">${picText(x.pic)}</span>${esc(x.name)}</button>`)
                .join('')}</div>`
            : ''
        }
      </section>`;
  }
}
