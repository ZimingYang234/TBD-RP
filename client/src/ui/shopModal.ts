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
  type PublicPlayerState,
  type PublicRoomState,
} from '@tbd/shared';
import { ICON_COIN, ICON_HEART, ICON_LUCK, ICON_SHIELD, ICON_SWORD } from './icons';
import { artHtml, itemBoxHtml } from './art';
import { gearBoxHtml, modsHtml } from './itemMods';
import { escapeHtml } from './itemText';
import { starsHtml, statBarsHtml } from './statBars';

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
      const el = document.createElement('div');
      el.id = 'shop-modal-overlay';
      el.className = 'modal-overlay';
      document.body.appendChild(el);
      this.overlayEl = el;
    }

    const myGold = me.gold ?? 0;
    const myInv = me.inventory ?? {};
    const potionsOwned = myInv.potion ?? 0;

    const itemsHtml = SHOP_ITEMS.filter((item) => !item.world || item.world === areaHub(room.regionId)).map((item) => {
      const owned =
        item.id === 'sanctum_key'
          ? room.sanctumKey
            ? 1
            : 0
          : (myInv[item.id] ?? 0);
      const maxed = owned >= item.maxOwned;
      const canAfford = myGold >= item.price;
      const disabled = maxed || !canAfford;
      const relic = item.id === 'sanctum_key';

      return `
        <div class="shop-item-row ${relic ? 'shop-relic' : ''}">
          ${itemBoxHtml(item.id)}
          <div class="shop-item-info">
            <div class="shop-item-head">
              <strong>${this.escapeHtml(item.name)}</strong>
              <span class="shop-cat-pill">${CATEGORY_LABELS[item.category]}</span>
              <span class="shop-owned-pill">${owned}/${item.maxOwned}</span>
            </div>
            <div class="shop-item-desc">${this.escapeHtml(item.description)}</div>
          </div>
          <button
            type="button"
            class="btn shop-buy-btn"
            data-item-id="${item.id}"
            ${disabled ? 'disabled' : ''}
          >
            ${maxed ? 'Máximo' : `${item.price} monedas`}
          </button>
        </div>
      `;
    }).join('');

    const respec = respecCost(me.level ?? 1);
    const respecHtml =
      respec > 0 && talentPointsSpent(me) > 0
        ? `
        <div class="shop-item-row">
          <div class="shop-item-info">
            <div class="shop-item-head"><strong>🔄 Reiniciar talentos</strong></div>
            <div class="shop-item-desc">Recuperas todos tus puntos de talento. Los pergaminos no se pierden.</div>
          </div>
          <button type="button" class="btn" id="shop-respec-btn" ${myGold < respec ? 'disabled' : ''}>${this.confirmRespec ? '¿Seguro?' : `${respec} monedas`}</button>
        </div>`
        : '';

    this.overlayEl.innerHTML = `
      <div class="modal-card shop-modal-card" role="dialog" aria-modal="true" aria-labelledby="shop-title">
        <div class="modal-header">
          <div>
            <div class="modal-kicker">${artHtml(npcArt('Mercader'), '')} Mercader del Reino</div>
            <h2 id="shop-title" class="modal-title">${this.tab === 'sell' ? 'Vender equipo' : 'Tienda de Objetos'}</h2>
          </div>
          <span class="gold-badge stat-row-inline">${ICON_COIN} ${myGold} monedas</span>
        </div>

        <div class="shop-stats-bar">
          <span class="stat-row-inline">${ICON_HEART} Vida: <strong>${me.hp}/${me.maxHp}</strong></span>
          <span class="stat-row-inline">${ICON_SWORD} Ataque: <strong>+${me.attackMod}</strong></span>
          <span class="stat-row-inline">${ICON_SHIELD} Defensa: <strong>${me.ac} (-${Math.round(damageReduction(me.ac) * 100)}%)</strong></span>
          <span class="stat-row-inline">${ICON_LUCK} Suerte: <strong>+${me.luckBonus ?? 0}</strong></span>
        </div>

        <div class="shop-tabs">
          <button type="button" class="shop-tab ${this.tab === 'shop' ? 'active' : ''}" data-tab="shop">Tienda</button>
          <button type="button" class="shop-tab ${this.tab === 'sell' ? 'active' : ''}" data-tab="sell">Vender</button>
        </div>

        <div class="shop-items-list">${
          this.tab === 'sell' ? this.sellHtml(me) : itemsHtml + this.plansHtml(me, room) + respecHtml
        }</div>

        <div class="shop-item-desc">🔨 Para fabricar, mejorar o desguazar equipo, habla con Bruno en la Herrería.</div>

        <div class="modal-footer" style="justify-content: space-between; flex-wrap: wrap;">
          ${
            potionsOwned > 0 && me.hp < me.maxHp
              ? `<button type="button" id="shop-use-potion-btn" class="btn btn-secondary">Beber poción (${potionsOwned})</button>`
              : '<span></span>'
          }
          <button type="button" id="shop-close-btn" class="btn">Cerrar tienda</button>
        </div>
      </div>
    `;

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

  /** Phase 37: blueprints this merchant sells on this map. */
  private plansHtml(me: PublicPlayerState, room: PublicRoomState): string {
    return RECIPES.filter((r) => r.source.type === 'shop' && r.source.map === room.regionId && !me.recipes?.includes(r.id))
      .map((r) => {
        const def = ITEMS_BY_ID[r.id];
        const price = CRAFT.planPrice[def.rarity];
        return `
        <div class="shop-item-row">
          ${itemBoxHtml(r.id)}
          <div class="shop-item-info">
            <div class="shop-item-head"><strong>📘 Plano: ${escapeHtml(def.name)}</strong></div>
            <div class="shop-item-desc">Para fabricarlo en el Taller de Bruno con ${escapeHtml(materialsText(r.mats))}.</div>
          </div>
          <button type="button" class="btn plan-btn" data-recipe-id="${r.id}" ${(me.gold ?? 0) < price ? 'disabled' : ''}>${price} monedas</button>
        </div>`;
      })
      .join('');
  }

  private sellHtml(me: PublicPlayerState): string {
    const entries = Object.entries(me.inventory ?? {}).filter(([id, qty]) => qty > 0 && isGear(ITEMS_BY_ID[id]));
    if (entries.length === 0) {
      return `<div class="shop-item-desc" style="padding:12px;">No tienes equipo en la mochila para vender.</div>`;
    }
    return entries
      .map(([id, qty]) => {
        const def = ITEMS_BY_ID[id];
        const color = RARITY_COLORS[def.rarity];
        const lvl = me.itemUpgrades?.[id] ?? 0;
        return `
          <div class="shop-item-row" style="border-left: 3px solid ${color}">
            ${gearBoxHtml(id, me.itemMods?.[id])}
            <div class="shop-item-info">
              <div class="shop-item-head">
                <strong style="color:${color}">${escapeHtml(def.name)}${lvl > 0 ? ` ${starsHtml(lvl)}` : ''}</strong>
                <span class="shop-cat-pill" style="color:${color}; border-color:${color}55">${RARITY_LABELS[def.rarity]}</span>
                <span class="shop-owned-pill">×${qty}</span>
              </div>
              ${statBarsHtml(def, me)}
              <div class="shop-item-desc">${escapeHtml(def.trait ?? '')}</div>
              ${modsHtml(def, me.itemMods?.[id])}
            </div>
            <button type="button" class="btn sell-btn" data-item-id="${id}">Vender (${sellPrice(def.rarity)})</button>
          </div>`;
      })
      .join('');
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
