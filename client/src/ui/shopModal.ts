import { hintOnce } from './hints';
import {
  FORGE_MAX_LEVEL,
  forgeCap,
  ITEMS_BY_ID,
  RARITY_COLORS,
  RARITY_LABELS,
  SHOP_ITEMS,
  areaHub,
  curseLiftCost,
  damageReduction,
  forgeCostFor,
  forgeSuccessFor,
  isGear,
  npcArt,
  respecCost,
  sellPrice,
  talentPointsSpent,
  type EquipSlot,
  type PublicPlayerState,
  type PublicRoomState,
} from '@tbd/shared';
import { ICON_COIN, ICON_HEART, ICON_LUCK, ICON_SHIELD, ICON_SWORD } from './icons';
import { artHtml, itemBoxHtml } from './art';
import { SLOT_LABELS, equippedIn, escapeHtml, slotIcon, statsLine } from './itemText';

export interface ShopModalCallbacks {
  onBuy: (itemId: string) => void;
  onUseItem: (itemId: string) => void;
  onForge: (slot: EquipSlot) => void;
  onSell: (itemId: string) => void;
  onLiftCurse: (slot: EquipSlot) => void;
  /** Phase 22: resets the talents for gold (level 10+). */
  onRespec: () => void;
  onClosed: () => void;
}

type ShopTab = 'shop' | 'forge' | 'sell';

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
            <h2 id="shop-title" class="modal-title">${this.tab === 'forge' ? 'Forja' : this.tab === 'sell' ? 'Vender equipo' : 'Tienda de Objetos'}</h2>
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
          <button type="button" class="shop-tab ${this.tab === 'forge' ? 'active' : ''}" data-tab="forge">Forja</button>
          <button type="button" class="shop-tab ${this.tab === 'sell' ? 'active' : ''}" data-tab="sell">Vender</button>
        </div>

        <div class="shop-items-list">${
          this.tab === 'forge' ? this.forgeHtml(me, room) : this.tab === 'sell' ? this.sellHtml(me) : itemsHtml + respecHtml
        }</div>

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
        if (this.tab === 'forge') {
          hintOnce('forge', `Forja: mejora un objeto hasta +${forgeCap(this.lastRoom?.visitedRegions)}. Si falla pierdes el oro, no el objeto.`);
        }
        this.render(this.lastRoom, this.lastPlayerId);
      });
    });
    this.overlayEl.querySelectorAll<HTMLButtonElement>('.forge-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const slot = btn.dataset.slot as EquipSlot | undefined;
        if (slot) this.callbacks.onForge(slot);
      });
    });
    this.overlayEl.querySelectorAll<HTMLButtonElement>('.curse-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const slot = btn.dataset.slot as EquipSlot | undefined;
        if (slot) this.callbacks.onLiftCurse(slot);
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

  private forgeHtml(me: PublicPlayerState, room: PublicRoomState): string {
    // Phase 21B: the cap follows the hardest world the group has visited
    const cap = forgeCap(room.visitedRegions);
    const gold = me.gold ?? 0;
    const slots: EquipSlot[] = ['weapon', 'armor', 'amulet'];
    const rows = slots.map((slot) => {
      const id = equippedIn(me, slot);
      const def = id ? ITEMS_BY_ID[id] : null;
      if (!id || !def) {
        return `
          <div class="shop-item-row">
            <div class="shop-item-info">
              <div class="shop-item-head"><strong class="stat-row-inline">${slotIcon(slot)} ${SLOT_LABELS[slot]}</strong></div>
              <div class="shop-item-desc">Nada equipado. Equipa un objeto para mejorarlo.</div>
            </div>
          </div>`;
      }
      const color = RARITY_COLORS[def.rarity];
      const lvl = me.itemUpgrades?.[id] ?? 0;
      const maxed = lvl >= cap;
      // Phase 9: Forjador pays -25%, +15 points of success, bonuses x1.5
      const cost = maxed ? 0 : forgeCostFor(def.rarity, lvl + 1, me.subclass);
      const pct = maxed ? 0 : forgeSuccessFor(lvl, me.subclass);
      const smith = me.subclass === 'forgemaster';
      const per = slot === 'weapon' ? (smith ? '+4.5% daño' : '+3% daño') : slot === 'armor' ? (smith ? '+1.5 DEF' : '+1 DEF') : smith ? '+1.5 Suerte' : '+1 Suerte';
      const cursed = def.rarity === 'maldita' && !(me.cursesLifted ?? []).includes(id);
      const liftCost = curseLiftCost(me.level ?? 1);
      return `
        <div class="shop-item-row" style="border-left: 3px solid ${color}">
          ${itemBoxHtml(id)}
          <div class="shop-item-info">
            <div class="shop-item-head">
              <strong class="stat-row-inline" style="color:${color}">${escapeHtml(def.name)} +${lvl}</strong>
              <span class="shop-cat-pill" style="color:${color}; border-color:${color}55">${RARITY_LABELS[def.rarity]}</span>
            </div>
            <div class="item-stats-line">${escapeHtml(statsLine(def, lvl))}</div>
            <div class="shop-item-desc">${
              maxed ? (lvl >= FORGE_MAX_LEVEL ? 'Mejora máxima alcanzada.' : `Límite actual: +${cap}. Visita mundos más difíciles para subir más.`) : `Siguiente: +${lvl + 1} (${per}). Éxito ${pct}%. Si falla pierdes el oro, nunca el objeto.`
            }</div>
            ${
              cursed
                ? `<div class="item-curse-warn">Maldita: no se puede quitar. Romper la maldición cuesta ${liftCost} monedas.</div>
                   <button type="button" class="btn btn-secondary btn-sm curse-btn" data-slot="${slot}" ${gold < liftCost ? 'disabled' : ''}>Romper maldición (${liftCost})</button>`
                : ''
            }
          </div>
          <button type="button" class="btn forge-btn" data-slot="${slot}" ${maxed || gold < cost ? 'disabled' : ''}>
            ${maxed ? 'Máximo' : `Mejorar (${cost})`}
          </button>
        </div>`;
    });
    const note =
      cap < FORGE_MAX_LEVEL
        ? `La Forja llega a +${cap}. El límite sube al visitar mundos más difíciles (máximo +${FORGE_MAX_LEVEL}).`
        : `La Forja llega a +${FORGE_MAX_LEVEL}.`;
    return `<div class="shop-item-desc forge-cap-note" style="padding:4px 12px 10px;">${note}</div>${rows.join('')}`;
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
            ${itemBoxHtml(id)}
            <div class="shop-item-info">
              <div class="shop-item-head">
                <strong style="color:${color}">${escapeHtml(def.name)}${lvl > 0 ? ` +${lvl}` : ''}</strong>
                <span class="shop-cat-pill" style="color:${color}; border-color:${color}55">${RARITY_LABELS[def.rarity]}</span>
                <span class="shop-owned-pill">×${qty}</span>
              </div>
              <div class="item-stats-line">${escapeHtml(statsLine(def, lvl))}</div>
              <div class="shop-item-desc">${escapeHtml(def.trait ?? '')}</div>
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
