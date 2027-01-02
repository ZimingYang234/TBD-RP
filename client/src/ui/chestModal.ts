import {
  ITEMS_BY_ID,
  MAX_INVENTORY_SLOTS,
  RARITY_COLORS,
  RARITY_LABELS,
  isGear,
  type CraftGain,
  type ItemRarity,
  type PublicPlayerState,
} from '@tbd/shared';
import { itemHtml, materialHtml } from './art';
import { craftGainHtml } from './itemText';
import { statBarsHtml } from './statBars';
import { drawWindow, windowHtml, windowLayer } from './window';

export interface ChestLootPayload {
  rarity: ItemRarity;
  gold: number;
  xp: number;
  itemId?: string;
  itemName?: string;
  inventoryFull?: boolean;
  craft?: CraftGain;
}

export interface ChestModalCallbacks {
  onEquip: (itemId: string) => void;
  onUse: (itemId: string) => void;
  onClosed: () => void;
}

export class ChestModal {
  private overlayEl: HTMLElement | null = null;
  private open = false;
  private animTimer: number | null = null;

  constructor(private readonly callbacks: ChestModalCallbacks) {}

  public isOpen(): boolean {
    return this.open;
  }

  public show(loot: ChestLootPayload, me?: PublicPlayerState | null): void {
    this.open = true;
    this.render(loot, me);
  }

  public hide(): void {
    this.open = false;
    if (this.animTimer !== null) {
      window.clearTimeout(this.animTimer);
      this.animTimer = null;
    }
    if (this.overlayEl) {
      this.overlayEl.remove();
      this.overlayEl = null;
    }
    this.callbacks.onClosed();
  }

  private render(loot: ChestLootPayload, me?: PublicPlayerState | null): void {
    if (!this.overlayEl) {
      this.overlayEl = windowLayer('chest-modal-overlay');
    }

    const color = RARITY_COLORS[loot.rarity];
    const rarityLabel = RARITY_LABELS[loot.rarity];
    const itemDef = loot.itemId ? ITEMS_BY_ID[loot.itemId] : undefined;
    const isEquip = Boolean(isGear(itemDef) && itemDef?.rarity !== 'maldita' && !loot.inventoryFull);
    const itemColor = itemDef ? RARITY_COLORS[itemDef.rarity] : color;
    const isUsable = Boolean(itemDef && (itemDef.id === 'potion' || itemDef.id === 'elixir') && !loot.inventoryFull);

    const pill = (def: { rarity: ItemRarity }): string => `<span class="rar-ink" style="--rar:${RARITY_COLORS[def.rarity]}">${RARITY_LABELS[def.rarity]}</span>`;
    drawWindow(
      this.overlayEl,
      windowHtml({
        id: 'chest-title',
        title: '¡Tesoro encontrado!',
        sub: `<b style="color:${color}">Cofre ${rarityLabel}</b>`,
        close: null,
        plain: true,
        cls: 'chest',
        body: `
          <div class="chest-stage opening" id="chest-graphic-box" style="--rar:${itemColor}">
            <span class="chest-prize" aria-hidden="true">${itemDef ? itemHtml(itemDef.id) : itemHtml('slot_moneda')}</span>
            <i class="chest-pic"></i>
          </div>
          <div class="parch chest-loot-reveal hidden" id="chest-loot-reveal">
            <div class="chest-gains">
              <span class="effect-pill effect-gold">${itemHtml('slot_moneda')} +${loot.gold} monedas</span>
              <span class="effect-pill effect-xp">+${loot.xp} EXP</span>
              ${craftGainHtml(loot.craft, (id) => materialHtml(id, 'ws-pic-s'))}
            </div>
            ${
              itemDef
                ? `
                  <div class="chest-item-title"><strong>${this.escapeHtml(itemDef.name)}</strong> ${pill(itemDef)}</div>
                  ${isGear(itemDef) ? statBarsHtml(itemDef, me) : ''}
                  <p class="shop-item-desc">${this.escapeHtml(itemDef.trait ?? itemDef.description)}</p>
                  ${
                    loot.inventoryFull
                      ? `<p class="item-curse-warn">Tu mochila (${MAX_INVENTORY_SLOTS}/${MAX_INVENTORY_SLOTS}) está llena: no se pudo guardar este objeto.</p>`
                      : ''
                  }`
                : ''
            }
          </div>`,
        foot: `
          ${isEquip && itemDef ? '<button type="button" id="chest-equip-btn" class="wb">Equipar ahora</button>' : ''}
          ${isUsable && itemDef ? '<button type="button" id="chest-use-btn" class="wb">Usar ahora</button>' : ''}
          <button type="button" id="chest-close-btn" class="wb gold">Recoger y cerrar</button>`,
      })
    );

    const box = this.overlayEl.querySelector('#chest-graphic-box');
    const reveal = this.overlayEl.querySelector('#chest-loot-reveal');
    if (this.animTimer !== null) window.clearTimeout(this.animTimer);
    this.animTimer = window.setTimeout(() => {
      box?.classList.remove('opening');
      box?.classList.add('opened');
      reveal?.classList.remove('hidden');
    }, 420);

    this.overlayEl.querySelector('#chest-equip-btn')?.addEventListener('click', () => {
      if (loot.itemId) this.callbacks.onEquip(loot.itemId);
      this.hide();
    });
    this.overlayEl.querySelector('#chest-use-btn')?.addEventListener('click', () => {
      if (loot.itemId) this.callbacks.onUse(loot.itemId);
      this.hide();
    });
    this.overlayEl.querySelector('#chest-close-btn')?.addEventListener('click', () => {
      this.hide();
    });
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
