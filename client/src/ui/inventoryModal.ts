import {
  ITEMS_BY_ID,
  MAX_INVENTORY_SLOTS,
  RARITY_COLORS,
  RARITY_LABELS,
  curseLiftCost,
  isGear,
  type EquipSlot,
  type PublicRoomState,
} from '@tbd/shared';
import { SLOT_LABELS, equippedIn, escapeHtml, setProgress, slotIcon, statsLine } from './itemText';

export interface InventoryModalCallbacks {
  onEquip: (itemId: string, confirmCursed: boolean) => void;
  onUnequip: (slot: EquipSlot) => void;
  onUse: (itemId: string) => void;
  onDrop: (itemId: string) => void;
  onGive: (itemId: string, targetPlayerId: string) => void;
  onClosed: () => void;
}

const SLOTS: EquipSlot[] = ['weapon', 'armor', 'amulet'];

export class InventoryModal {
  private overlayEl: HTMLElement | null = null;
  private open = false;
  /** Maldita item waiting for the second click. */
  private confirmingCursed: string | null = null;

  constructor(private readonly callbacks: InventoryModalCallbacks) {}

  public isOpen(): boolean {
    return this.open;
  }

  public show(room: PublicRoomState, myPlayerId: string | null): void {
    this.open = true;
    this.confirmingCursed = null;
    this.render(room, myPlayerId);
  }

  public hide(): void {
    this.open = false;
    this.confirmingCursed = null;
    if (this.overlayEl) {
      this.overlayEl.remove();
      this.overlayEl = null;
    }
    this.callbacks.onClosed();
  }

  private lastRoom: PublicRoomState | null = null;
  private lastPlayerId: string | null = null;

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
      el.id = 'inventory-modal-overlay';
      el.className = 'modal-overlay';
      document.body.appendChild(el);
      this.overlayEl = el;
    }

    const allies = room.players.filter((p) => p.id !== me.id);
    const upgrades = me.itemUpgrades ?? {};
    const lifted = me.cursesLifted ?? [];

    const equipHtml = SLOTS.map((slot) => {
      const id = equippedIn(me, slot);
      const def = id ? ITEMS_BY_ID[id] : null;
      const color = def ? RARITY_COLORS[def.rarity] : 'var(--muted)';
      const lvl = id ? upgrades[id] ?? 0 : 0;
      const cursedLocked = Boolean(def && id && def.rarity === 'maldita' && !lifted.includes(id));
      return `
        <div class="equip-box${def?.rarity === 'exclusivo' ? ' rarity-exclusivo' : ''}" style="${def ? `border-color:${color}88` : ''}">
          <div class="field-label stat-row-inline">${slotIcon(slot)} ${SLOT_LABELS[slot]}</div>
          <div class="equip-value" style="color:${color}">
            ${def ? `${escapeHtml(def.name)}${lvl > 0 ? ` +${lvl}` : ''}` : 'Ninguno'}
          </div>
          ${
            def
              ? `<div class="item-rarity-line" style="color:${color}">${RARITY_LABELS[def.rarity]}</div>
                 <div class="item-stats-line">${escapeHtml(statsLine(def, lvl))}</div>
                 ${def.trait ? `<div class="shop-item-desc">${escapeHtml(def.trait)}</div>` : ''}`
              : ''
          }
          ${
            cursedLocked
              ? `<div class="item-curse-warn">Maldita: paga ${curseLiftCost(me.level ?? 1)} monedas en la Forja para quitarla.</div>`
              : def
                ? `<button type="button" class="btn btn-secondary btn-sm inv-unequip-btn" data-slot="${slot}" style="margin-top:6px;">Desequipar</button>`
                : ''
          }
        </div>
      `;
    }).join('');

    const sets = setProgress(me);
    const setsHtml =
      sets.length > 0
        ? `<div class="set-progress-row">${sets
            .map(
              (s) =>
                `<span class="set-pill ${s.count >= 3 ? 'set-active' : ''}" title="${escapeHtml(s.bonus)}">Set ${escapeHtml(s.name)} ${s.count}/3${s.count >= 3 ? ` · ${escapeHtml(s.bonus)}` : ''}</span>`
            )
            .join('')}</div>`
        : '';

    const entries = Object.entries(me.inventory ?? {}).filter(([, qty]) => qty > 0);
    const slotsHtml: string[] = [];
    for (let i = 0; i < MAX_INVENTORY_SLOTS; i++) {
      const entry = entries[i];
      if (!entry) {
        slotsHtml.push(`
          <div class="inv-slot-card empty">
            <span class="inv-empty-label">Espacio ${i + 1} — Vacío</span>
          </div>
        `);
        continue;
      }

      const [itemId, qty] = entry;
      const def = ITEMS_BY_ID[itemId];
      const name = def?.name ?? itemId;
      const rarity = def?.rarity ?? 'comun';
      const rarityColor = RARITY_COLORS[rarity];
      const gear = isGear(def);
      const lvl = upgrades[itemId] ?? 0;
      const isUsable = itemId === 'potion' || itemId === 'elixir';
      const firstAlly = allies[0];
      const confirming = this.confirmingCursed === itemId;
      const setName = def?.set ? ` · Set ${def.set === 'igneo' ? 'Ígneo' : def.set === 'glacial' ? 'Glacial' : 'Hermandad'}` : '';

      slotsHtml.push(`
        <div class="inv-slot-card${rarity === 'exclusivo' ? ' rarity-exclusivo' : ''}" style="border-left: 3px solid ${rarityColor}">
          <div class="inv-slot-info">
            <div class="shop-item-head">
              <strong style="color:${rarityColor}">${escapeHtml(name)}${lvl > 0 ? ` +${lvl}` : ''}</strong>
              <span class="shop-cat-pill" style="color:${rarityColor}; border-color:${rarityColor}55">${RARITY_LABELS[rarity]}${setName}</span>
              <span class="shop-owned-pill">×${qty}</span>
            </div>
            ${gear && def ? `<div class="item-stats-line">${escapeHtml(statsLine(def, lvl))}</div>` : ''}
            <div class="shop-item-desc">${escapeHtml(def?.trait ?? def?.description ?? '')}</div>
            ${
              confirming
                ? `<div class="item-curse-warn">¡Cuidado! ${escapeHtml(name)} está maldita: no podrás quitarla hasta pagar ${curseLiftCost(me.level ?? 1)} monedas.</div>`
                : ''
            }
          </div>
          <div class="inv-slot-actions">
            ${
              gear
                ? confirming
                  ? `<button type="button" class="btn btn-sm inv-equip-btn btn-danger" data-item-id="${itemId}" data-confirm="1">Equipar igualmente</button>
                     <button type="button" class="btn btn-secondary btn-sm inv-cancel-btn">Cancelar</button>`
                  : `<button type="button" class="btn btn-sm inv-equip-btn" data-item-id="${itemId}">Equipar</button>`
                : ''
            }
            ${isUsable ? `<button type="button" class="btn btn-sm inv-use-btn" data-item-id="${itemId}">Usar</button>` : ''}
            ${
              firstAlly
                ? `<button type="button" class="btn btn-secondary btn-sm inv-give-btn" data-item-id="${itemId}" data-target-id="${firstAlly.id}" title="Regalar a ${escapeHtml(firstAlly.name)}">Dar a ${escapeHtml(firstAlly.name)}</button>`
                : ''
            }
            <button type="button" class="btn btn-secondary btn-sm inv-drop-btn" data-item-id="${itemId}">Soltar</button>
          </div>
        </div>
      `);
    }

    this.overlayEl.innerHTML = `
      <div class="modal-card shop-modal-card" role="dialog" aria-modal="true" aria-labelledby="inv-title">
        <div class="modal-header">
          <div>
            <div class="modal-kicker">Equipo y Mochila</div>
            <h2 id="inv-title" class="modal-title">Mochila (${entries.length}/${MAX_INVENTORY_SLOTS})</h2>
          </div>
          <span class="badge">Nivel ${me.level ?? 1}</span>
        </div>

        <div class="equip-grid equip-grid-3">${equipHtml}</div>
        ${setsHtml}

        <div class="shop-items-list">${slotsHtml.join('')}</div>

        <div class="modal-footer" style="justify-content: flex-end;">
          <button type="button" id="inv-close-btn" class="btn">Cerrar mochila</button>
        </div>
      </div>
    `;

    this.overlayEl.querySelectorAll<HTMLButtonElement>('.inv-equip-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.itemId;
        if (!id) return;
        const def = ITEMS_BY_ID[id];
        if (def?.rarity === 'maldita' && btn.dataset.confirm !== '1') {
          this.confirmingCursed = id;
          this.rerender();
          return;
        }
        this.confirmingCursed = null;
        this.callbacks.onEquip(id, def?.rarity === 'maldita');
      });
    });
    this.overlayEl.querySelector('.inv-cancel-btn')?.addEventListener('click', () => {
      this.confirmingCursed = null;
      this.rerender();
    });
    this.overlayEl.querySelectorAll<HTMLButtonElement>('.inv-use-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (btn.dataset.itemId) this.callbacks.onUse(btn.dataset.itemId);
      });
    });
    this.overlayEl.querySelectorAll<HTMLButtonElement>('.inv-drop-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (btn.dataset.itemId) this.callbacks.onDrop(btn.dataset.itemId);
      });
    });
    this.overlayEl.querySelectorAll<HTMLButtonElement>('.inv-give-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (btn.dataset.itemId && btn.dataset.targetId) {
          this.callbacks.onGive(btn.dataset.itemId, btn.dataset.targetId);
        }
      });
    });
    this.overlayEl.querySelectorAll<HTMLButtonElement>('.inv-unequip-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const slot = btn.dataset.slot as EquipSlot | undefined;
        if (slot) this.callbacks.onUnequip(slot);
      });
    });
    this.overlayEl.querySelector('#inv-close-btn')?.addEventListener('click', () => {
      this.hide();
    });
  }

  private rerender(): void {
    this.render(this.lastRoom, this.lastPlayerId);
  }
}
