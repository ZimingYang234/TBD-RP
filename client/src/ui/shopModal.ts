import {
  CRAFT,
  RECIPES,
  ITEMS_BY_ID,
  RARITY_COLORS,
  RARITY_LABELS,
  SHOP_ITEMS,
  areaHub,
  damageReduction,
  isGear,
  materialsText,
  npcArt,
  respecCost,
  sellPrice,
  talentPointsSpent,
  type ItemDef,
  type PublicPlayerState,
  type PublicRoomState,
} from '@tbd/shared';
import { artHtml, itemHtml } from './art';
import { elementHtml, modsHtml } from './itemMods';
import { escapeHtml } from './itemText';
import { menuIcon, showPart } from './menuTabs';
import { starsHtml, statBarsHtml, statIcon } from './statBars';
import { drawWindow, windowHtml, windowLayer } from './window';

export interface ShopModalCallbacks {
  onBuy: (itemId: string) => void;
  onUseItem: (itemId: string) => void;
  onBuyRecipe: (recipeId: string) => void;
  onSell: (itemId: string) => void;
  /** Phase 22: resets the talents for gold (level 10+). */
  onRespec: () => void;
  onClosed: () => void;
}

type ShopTab = 'shop' | 'sell';

/** One thing on the shelves, and what the parchment says about it. */
interface Ware {
  key: string;
  name: string;
  pic: string;
  /** On its tag. */
  price: string;
  /** In a corner of its hole. */
  count?: string;
  rarity?: ItemDef['rarity'];
  /** It cannot be bought now. */
  off?: boolean;
  kind: string;
  text: string;
  button: string;
}

const CATEGORY_LABELS: Record<'consumable' | 'gear' | 'charm', string> = {
  consumable: 'Consumible',
  gear: 'Equipo',
  charm: 'Amuleto',
};

export class ShopModal {
  private overlayEl: HTMLElement | null = null;
  private open = false;
  private tab: ShopTab = 'shop';
  private confirmRespec = false;
  /** Key of the ware read on the parchment. */
  private selected = '';
  private lastRoom: PublicRoomState | null = null;
  private lastPlayerId: string | null = null;

  constructor(private readonly callbacks: ShopModalCallbacks) {}

  public isOpen(): boolean {
    return this.open;
  }

  public show(room: PublicRoomState, myPlayerId: string | null, tab: ShopTab = 'shop'): void {
    this.open = true;
    this.tab = tab;
    this.confirmRespec = false;
    this.render(room, myPlayerId);
  }

  public hide(): void {
    this.open = false;
    if (this.overlayEl) {
      this.overlayEl.remove();
      this.overlayEl = null;
    }
    this.callbacks.onClosed();
  }

  public render(room: PublicRoomState | null, myPlayerId: string | null): void {
    if (!this.open || !room || !myPlayerId) return;
    this.lastRoom = room;
    this.lastPlayerId = myPlayerId;
    if (room.phase !== 'playing') {
      this.hide();
      return;
    }

    const me = room.players.find((p) => p.id === myPlayerId);
    if (!me) {
      this.hide();
      return;
    }

    if (!this.overlayEl) {
      this.overlayEl = windowLayer('shop-modal-overlay');
    }

    const myGold = me.gold ?? 0;
    const myInv = me.inventory ?? {};
    const potionsOwned = myInv.potion ?? 0;

    const respec = respecCost(me.level ?? 1);
    const wares = this.tab === 'sell' ? this.sellWares(me) : [...this.itemWares(me, room), ...this.planWares(me, room), ...this.respecWare(me, respec)];
    const on = wares.find((w) => w.key === this.selected) ?? wares[0];
    this.selected = on?.key ?? '';
    const coin = itemHtml('slot_moneda');

    drawWindow(
      this.overlayEl,
      windowHtml({
        id: 'shop-title',
        title: this.tab === 'sell' ? 'Vender equipo' : 'Tienda de Objetos',
        close: 'shop-close-btn',
        cls: 'two shop',
        body: `
          <div class="shop-stall">
            <div class="shop-cloth" aria-hidden="true"></div>
            <div class="shop-bar">
              <span class="shop-who">${artHtml(npcArt('Mercader'), '')} Mercader del Reino</span>
              <div class="shop-tabs">
                <button type="button" class="wb shop-tab${this.tab === 'shop' ? ' gold' : ''}" data-tab="shop" aria-pressed="${this.tab === 'shop'}">Tienda</button>
                <button type="button" class="wb shop-tab${this.tab === 'sell' ? ' gold' : ''}" data-tab="sell" aria-pressed="${this.tab === 'sell'}">Vender</button>
              </div>
              <span class="shop-gold">${coin}${myGold}</span>
            </div>
            <div class="shop-shelves win-scroll">${
              wares.length ? wares.map((w) => this.wareHtml(w, w === on)).join('') : '<p class="shop-none">No tienes equipo en la mochila para vender.</p>'
            }</div>
          </div>
          <section class="parch bg-read win-scroll" aria-live="polite">${
            on
              ? `
                <div class="slot bg-pic"${on.rarity ? ` style="--rar:${RARITY_COLORS[on.rarity]}"` : ''}>${on.pic}</div>
                <h3>${on.name}</h3>
                ${on.kind}
                ${on.text}
                <div class="bg-btns">${on.button}</div>`
              : ''
          }</section>`,
        foot: `
          <span class="shop-stats">
            <span>${menuIcon('vida')} Vida: <strong>${me.hp}/${me.maxHp}</strong></span>
            <span>${statIcon('atk')} Ataque: <strong>+${me.attackMod}</strong></span>
            <span>${statIcon('def')} Defensa: <strong>${me.ac} (-${Math.round(damageReduction(me.ac) * 100)}%)</strong></span>
            <span>${statIcon('luck')} Suerte: <strong>+${me.luckBonus ?? 0}</strong></span>
          </span>
          ${potionsOwned > 0 && me.hp < me.maxHp ? `<button type="button" id="shop-use-potion-btn" class="wb">${itemHtml('potion')}Beber poción (${potionsOwned})</button>` : ''}
          <span class="win-sub">Para fabricar, mejorar o desguazar equipo, habla con Bruno en la Herrería.</span>`,
      })
    );

    this.overlayEl.querySelectorAll<HTMLButtonElement>('[data-ware]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.selected = btn.dataset.ware ?? '';
        this.confirmRespec = false;
        this.render(this.lastRoom, this.lastPlayerId);
        showPart(this.overlayEl?.querySelector('.bg-read'));
      });
    });
    this.overlayEl.querySelectorAll<HTMLButtonElement>('.shop-buy-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const itemId = btn.dataset.itemId;
        if (itemId) this.callbacks.onBuy(itemId);
      });
    });

    this.overlayEl.querySelector('#shop-respec-btn')?.addEventListener('click', () => {
      if (this.confirmRespec) this.callbacks.onRespec();
      this.confirmRespec = !this.confirmRespec;
      this.render(this.lastRoom, this.lastPlayerId);
    });
    this.overlayEl.querySelectorAll<HTMLButtonElement>('.shop-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.tab = (btn.dataset.tab as ShopTab) ?? 'shop';
        this.render(this.lastRoom, this.lastPlayerId);
      });
    });
    this.overlayEl.querySelectorAll<HTMLButtonElement>('.plan-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (btn.dataset.recipeId) this.callbacks.onBuyRecipe(btn.dataset.recipeId);
      });
    });
    this.overlayEl.querySelectorAll<HTMLButtonElement>('.sell-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (btn.dataset.itemId) this.callbacks.onSell(btn.dataset.itemId);
      });
    });

    this.overlayEl.querySelector('#shop-use-potion-btn')?.addEventListener('click', () => {
      this.callbacks.onUseItem('potion');
    });

    this.overlayEl.querySelector('#shop-close-btn')?.addEventListener('click', () => {
      this.hide();
    });
  }

  private wareHtml(w: Ware, on: boolean): string {
    return `<button type="button" class="ware${on ? ' on' : ''}${w.off ? ' off' : ''}" data-ware="${w.key}" aria-pressed="${on}"${w.rarity ? ` style="--rar:${RARITY_COLORS[w.rarity]}"` : ''}>
      <span class="slot">${w.pic}${w.count ? `<b>${w.count}</b>` : ''}</span>
      <span class="ware-name">${w.name}</span>
      <span class="ware-tag">${w.price}</span>
    </button>`;
  }

  private itemWares(me: PublicPlayerState, room: PublicRoomState): Ware[] {
    return SHOP_ITEMS.filter((item) => !item.world || item.world === areaHub(room.regionId)).map((item) => {
      const owned = item.id === 'sanctum_key' ? (room.sanctumKey ? 1 : 0) : (me.inventory?.[item.id] ?? 0);
      const maxed = owned >= item.maxOwned;
      const off = maxed || (me.gold ?? 0) < item.price;
      return {
        key: item.id,
        name: this.escapeHtml(item.name),
        pic: itemHtml(item.id),
        price: maxed ? 'Máximo' : String(item.price),
        count: `${owned}/${item.maxOwned}`,
        off,
        kind: `<div class="tal-kind">${CATEGORY_LABELS[item.category]} • ${owned}/${item.maxOwned}</div>`,
        text: `<p>${this.escapeHtml(item.description)}</p>`,
        button: `<button type="button" class="wb gold big shop-buy-btn" data-item-id="${item.id}" ${off ? 'disabled' : ''}>${maxed ? 'Máximo' : `${item.price} monedas`}</button>`,
      };
    });
  }

  private respecWare(me: PublicPlayerState, cost: number): Ware[] {
    if (cost <= 0 || talentPointsSpent(me) <= 0) return [];
    const off = (me.gold ?? 0) < cost;
    return [
      {
        key: 'respec',
        name: 'Reiniciar talentos',
        pic: itemHtml('scroll_oak'),
        price: String(cost),
        off,
        kind: '',
        text: '<p>Recuperas todos tus puntos de talento. Los pergaminos no se pierden.</p>',
        button: `<button type="button" class="wb gold big" id="shop-respec-btn" ${off ? 'disabled' : ''}>${this.confirmRespec ? '¿Seguro?' : `${cost} monedas`}</button>`,
      },
    ];
  }

  /** Phase 37: blueprints this merchant sells on this map. */
  private planWares(me: PublicPlayerState, room: PublicRoomState): Ware[] {
    return RECIPES.filter((r) => r.source.type === 'shop' && r.source.map === room.regionId && !me.recipes?.includes(r.id)).map((r) => {
      const def = ITEMS_BY_ID[r.id];
      const price = CRAFT.planPrice[def.rarity];
      const off = (me.gold ?? 0) < price;
      return {
        key: `plan:${r.id}`,
        name: `Plano: ${escapeHtml(def.name)}`,
        pic: `${itemHtml(r.id)}<em>${menuIcon('grimorio')}</em>`,
        price: String(price),
        rarity: def.rarity,
        off,
        kind: this.rarityHtml(def),
        text: `<p>Para fabricarlo en el Taller de Bruno con ${escapeHtml(materialsText(r.mats))}.</p>`,
        button: `<button type="button" class="wb gold big plan-btn" data-recipe-id="${r.id}" ${off ? 'disabled' : ''}>${price} monedas</button>`,
      };
    });
  }

  private sellWares(me: PublicPlayerState): Ware[] {
    return Object.entries(me.inventory ?? {})
      .filter(([id, qty]) => qty > 0 && isGear(ITEMS_BY_ID[id]))
      .map(([id, qty]) => {
        const def = ITEMS_BY_ID[id];
        const lvl = me.itemUpgrades?.[id] ?? 0;
        const mods = me.itemMods?.[id];
        const price = sellPrice(def.rarity);
        return {
          key: id,
          name: escapeHtml(def.name),
          pic: `${itemHtml(id)}${mods?.element ? `<em>${elementHtml(mods.element)}</em>` : ''}`,
          price: String(price),
          count: `×${qty}`,
          rarity: def.rarity,
          kind: `${this.rarityHtml(def)}${lvl > 0 ? starsHtml(lvl) : ''}`,
          text: `${statBarsHtml(def, me)}${def.trait ? `<p>${escapeHtml(def.trait)}</p>` : ''}${modsHtml(def, mods)}`,
          button: `<button type="button" class="wb gold big sell-btn" data-item-id="${id}">Vender (${price})</button>`,
        };
      });
  }

  private rarityHtml(def: ItemDef): string {
    return `<div class="bg-kind" style="--rar:${RARITY_COLORS[def.rarity]}">${RARITY_LABELS[def.rarity]}</div>`;
  }

  private escapeHtml(str: string): string {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }
}
