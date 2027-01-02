import { hintOnce } from './hints';
import {
  BATTLE_ITEMS,
  ITEMS_BY_ID,
  MATERIAL_LIST,
  materialItemId,
  materialOfItem,
  MAX_INVENTORY_SLOTS,
  RARITY_COLORS,
  RARITY_LABELS,
  curseLiftCost,
  isGear,
  GIFT_GOLD_PRESETS,
  RACE_ICONS,
  type PublicPlayerState,
  type EquipSlot,
  type PublicRoomState,
  SCROLL_ITEMS,
  EQUIP_SLOTS,
  slotLevel,
  wornIds,
  wornIn,
} from '@tbd/shared';
import { characterHtml, itemHtml, materialHtml } from './art';
import { elementHtml, gearBoxHtml, modsHtml } from './itemMods';
import { SLOT_LABELS, amuletTag, escapeHtml, setProgress, slotIcon } from './itemText';
import { starsHtml, statBarsHtml } from './statBars';

export interface InventoryModalCallbacks {
  onEquip: (itemId: string, confirmCursed: boolean) => void;
  onUnequip: (slot: EquipSlot) => void;
  onUse: (itemId: string) => void;
  onDrop: (itemId: string) => void;
  onGive: (itemId: string, targetPlayerId: string, qty: number) => void;
  onGiveGold: (targetPlayerId: string, amount: number) => void;
  onClosed: () => void;
}


export class InventoryModal {
  private overlayEl: HTMLElement | null = null;
  private open = false;
  /** Maldita item waiting for the second click. */
  private confirmingCursed: string | null = null;
  /** Phase 8: gift menu (item id, or '' for gold only). null = closed. */
  private giftItemId: string | null = null;
  private giftQty = 1;
  private giftGold = GIFT_GOLD_PRESETS[0];

  constructor(private readonly callbacks: InventoryModalCallbacks) {}

  public isOpen(): boolean {
    return this.open;
  }

  /** `giftTo`: opened from the frame of a friend: what is given goes to them. */
  public show(room: PublicRoomState, myPlayerId: string | null, giftTo: string | null = null): void {
    this.open = true;
    this.giftTo = giftTo;
    this.confirmingCursed = null;
    this.giftItemId = null;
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

  private giftTo: string | null = null;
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

    const allies = room.players.filter((p) => p.id !== me.id && (!this.giftTo || p.id === this.giftTo));
    const giftName = this.giftTo ? allies[0]?.name : undefined;
    const upgrades = me.itemUpgrades ?? {};
    const lifted = me.cursesLifted ?? [];

    // Phase 52: the slots of amulets that are still closed show in Personaje (Q)
    const equipHtml = EQUIP_SLOTS.filter((slot) => slotLevel(slot) <= (me.level ?? 1) || wornIn(me, slot)).map((slot) => {
      const id = wornIn(me, slot);
      const def = id ? ITEMS_BY_ID[id] : null;
      const color = def ? RARITY_COLORS[def.rarity] : 'var(--muted)';
      const lvl = id ? upgrades[id] ?? 0 : 0;
      const cursedLocked = Boolean(def && id && def.rarity === 'maldita' && !lifted.includes(id));
      return `
        <div class="equip-box${def?.rarity === 'exclusivo' ? ' rarity-exclusivo' : ''}" style="${def ? `border-color:${color}88` : ''}">
          <div class="field-label stat-row-inline">${slotIcon(slot)} ${SLOT_LABELS[slot]}</div>
          <div class="equip-value" style="color:${color}">
            ${def ? `${itemHtml(def.id, 'art-equip')} ${escapeHtml(def.name)}${lvl > 0 ? ` ${starsHtml(lvl)}` : ''}${me.itemMods?.[def.id]?.element ? ` ${elementHtml(me.itemMods[def.id].element!)}` : ''}` : 'Ninguno'}
          </div>
          ${
            def
              ? `<div class="item-rarity-line" style="color:${color}">${RARITY_LABELS[def.rarity]} ${amuletTag(def)}</div>
                 ${statBarsHtml(def, me)}
                 ${def.trait ? `<div class="shop-item-desc">${escapeHtml(def.trait)}</div>` : ''}${modsHtml(def, me.itemMods?.[def.id])}`
              : ''
          }
          ${
            cursedLocked
              ? `<div class="item-curse-warn">Maldita: paga ${curseLiftCost(me.level ?? 1)} monedas en el Taller de Bruno para quitarla.</div>`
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
      const isUsable = itemId === 'potion' || itemId === 'elixir' || (itemId === 'agua_fresca' && (me.heat ?? 0) > 0) || Boolean(BATTLE_ITEMS[itemId]?.heal) || Boolean(SCROLL_ITEMS[itemId]);
      const confirming = this.confirmingCursed === itemId;
      const setName = def?.set ? ` · Set ${def.set === 'igneo' ? 'Ígneo' : def.set === 'glacial' ? 'Glacial' : 'Hermandad'}` : '';

      slotsHtml.push(`
        <div class="inv-slot-card${rarity === 'exclusivo' ? ' rarity-exclusivo' : ''}" style="border-left: 3px solid ${rarityColor}">
          ${gearBoxHtml(itemId, me.itemMods?.[itemId])}
          <div class="inv-slot-info">
            <div class="shop-item-head">
              <strong style="color:${rarityColor}">${escapeHtml(name)}${lvl > 0 ? ` ${starsHtml(lvl)}` : ''}</strong>
              <span class="shop-cat-pill" style="color:${rarityColor}; border-color:${rarityColor}55">${RARITY_LABELS[rarity]}${setName}</span>${def ? amuletTag(def) : ''}
              <span class="shop-owned-pill">×${qty}</span>
            </div>
            ${gear && def ? statBarsHtml(def, me) : ''}
            <div class="shop-item-desc">${escapeHtml(def?.trait ?? def?.description ?? '')}</div>
            ${gear && def ? modsHtml(def, me.itemMods?.[itemId]) : ''}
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
            ${isUsable ? `<button type="button" class="btn btn-sm inv-use-btn" data-item-id="${itemId}">${SCROLL_ITEMS[itemId] ? 'Aprender' : 'Usar'}</button>` : ''}
            ${
              allies.length > 0
                ? `<button type="button" class="btn btn-secondary btn-sm inv-give-btn" data-item-id="${itemId}">🎁 Regalar</button>`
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

        ${giftName ? `<div class="gift-note gift-to">🎁 Elige qué regalar a <strong>${escapeHtml(giftName)}</strong>: pulsa Regalar en un objeto o un material.</div>` : ''}
        ${this.giftItemId !== null ? this.renderGiftMenu(me, allies) : ''}

        <div class="equip-grid equip-grid-3">${equipHtml}</div>
        ${setsHtml}

        ${
          allies.length > 0 && this.giftItemId === null
            ? `<div class="gift-open-row"><button type="button" class="btn btn-secondary btn-sm inv-give-gold-open">🎁 Regalar oro</button></div>`
            : ''
        }
        <div class="shop-items-list">${slotsHtml.join('')}</div>
        ${this.materialsHtml(me, allies.length > 0)}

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
        if (!btn.dataset.itemId) return;
        this.giftItemId = btn.dataset.itemId;
        hintOnce('gift', 'Regalar: elige un aliado y la cantidad. También puedes regalar oro.');
        this.giftQty = 1;
        this.rerender();
      });
    });
    this.overlayEl.querySelector('.inv-give-gold-open')?.addEventListener('click', () => {
      this.giftItemId = '';
      hintOnce('gift', 'Regalar: elige un aliado y la cantidad. También puedes regalar oro.');
      this.rerender();
    });
    this.bindGiftMenu(me);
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

  /** Phase 37: materials do not use bag slots. */
  private materialsHtml(me: PublicPlayerState, canGive: boolean): string {
    const mine = MATERIAL_LIST.filter((m) => (me.materials?.[m.id] ?? 0) > 0);
    const rows = mine
      .map(
        (m) => `
          <div class="mat-row" style="--rar:${RARITY_COLORS[m.rarity]}" title="${escapeHtml(m.where)}">
            ${materialHtml(m.id, 'ws-pic')}
            <span class="mat-name">${escapeHtml(m.name)}</span>
            <strong>×${me.materials?.[m.id] ?? 0}</strong>
            ${canGive ? `<button type="button" class="btn btn-secondary btn-sm inv-give-btn" data-item-id="${materialItemId(m.id)}" aria-label="Regalar ${escapeHtml(m.name)}">🎁</button>` : ''}
          </div>`
      )
      .join('');
    return `<h3 class="mat-title">Materiales</h3>${rows ? `<div class="mat-list">${rows}</div>` : '<div class="shop-item-desc">Aún no tienes. Los sueltan los enemigos, los cofres y los secretos. Bruno los usa en su Taller.</div>'}`;
  }

  /** Phase 8: gift menu, every other player with level, race, free bag slots and what they wear. */
  private renderGiftMenu(me: PublicPlayerState, allies: PublicPlayerState[]): string {
    const itemId = this.giftItemId || null;
    const mat = itemId ? materialOfItem(itemId) : null;
    const owned = mat ? me.materials?.[mat.id] ?? 0 : itemId ? me.inventory?.[itemId] ?? 0 : 0;
    if (itemId && owned <= 0) {
      this.giftItemId = '';
      return this.renderGiftMenu(me, allies);
    }
    const def = itemId ? ITEMS_BY_ID[itemId] : null;
    this.giftQty = Math.max(1, Math.min(owned || 1, this.giftQty));
    const gold = me.gold ?? 0;
    const goldOk = Number.isInteger(this.giftGold) && this.giftGold > 0 && this.giftGold <= gold;

    const rows = allies
      .map((a) => {
        const used = Object.values(a.inventory ?? {}).filter((q) => q > 0).length;
        const free = Math.max(0, MAX_INVENTORY_SLOTS - used);
        const stacks = itemId ? (a.inventory?.[itemId] ?? 0) > 0 : false;
        // Phase 52: with 3 amulets, all of them
        const worn = wornIds(a).map((id) => ITEMS_BY_ID[id]).filter((d) => d?.kind === def?.kind);
        let itemReason = '';
        if (!a.connected) itemReason = 'Desconectado';
        else if (!mat && free <= 0 && !stacks) itemReason = 'Mochila llena';
        const goldReason = !a.connected ? 'Desconectado' : !goldOk ? (gold <= 0 ? 'No tienes oro' : 'Cantidad no válida') : '';
        return `
          <div class="gift-row${a.connected ? '' : ' off'}">
            <div class="gift-who">
              <span class="gift-race" title="${escapeHtml(a.race ?? '')}">${characterHtml(a, RACE_ICONS[a.race ?? 'Human'])}</span>
              <strong>${escapeHtml(a.name)}</strong>
              <span class="badge">Nv. ${a.level ?? 1}</span>
              <span class="gift-meta">Mochila: ${free} libre${free === 1 ? '' : 's'}</span>
              ${isGear(def ?? undefined) ? `<span class="gift-meta">Lleva: ${worn.length ? escapeHtml(worn.map((d) => d.name).join(', ')) : 'nada'}</span>` : ''}
            </div>
            <div class="gift-btns">
              ${
                itemId
                  ? `<button type="button" class="btn btn-sm gift-item-btn" data-target-id="${a.id}" ${itemReason ? 'disabled' : ''} title="${escapeHtml(itemReason || 'Regalar')}">${itemReason ? escapeHtml(itemReason) : `Dar ${this.giftQty > 1 ? `${this.giftQty}x` : ''}`}</button>`
                  : ''
              }
              <button type="button" class="btn btn-sm btn-secondary gift-gold-btn" data-target-id="${a.id}" ${goldReason ? 'disabled' : ''} title="${escapeHtml(goldReason || 'Regalar oro')}">${goldReason && !a.connected ? escapeHtml(goldReason) : `Dar ${goldOk ? this.giftGold : ''} oro`}</button>
            </div>
          </div>`;
      })
      .join('');

    const qtyHtml =
      itemId && owned > 1
        ? `<div class="gift-qty">Cantidad:
             <button type="button" class="btn btn-sm btn-secondary gift-qty-btn" data-d="-1">−</button>
             <strong>${this.giftQty}</strong> / ${owned}
             <button type="button" class="btn btn-sm btn-secondary gift-qty-btn" data-d="1">+</button>
           </div>`
        : '';
    const presets = GIFT_GOLD_PRESETS.map(
      (n) => `<button type="button" class="btn btn-sm ${this.giftGold === n ? '' : 'btn-secondary'} gift-gold-preset" data-n="${n}" ${n > gold ? 'disabled' : ''}>${n}</button>`
    ).join('');
    return `
      <div class="gift-menu">
        <div class="gift-head">
          <strong>${def || mat ? `🎁 Regalar ${itemHtml(itemId!)} ${escapeHtml((def ?? mat)!.name)}` : '🎁 Regalar oro'}</strong>
          <button type="button" class="btn btn-sm btn-secondary gift-close-btn">Cerrar</button>
        </div>
        ${isGear(def ?? undefined) ? `<div class="gift-note">Las mejoras no viajan con el objeto.</div>` : ''}
        ${qtyHtml}
        <div class="gift-gold-row">Regalar oro (tienes ${gold}): ${presets}
          <input type="number" min="1" step="1" class="gift-gold-input" placeholder="Otra" value="${GIFT_GOLD_PRESETS.includes(this.giftGold) ? '' : this.giftGold}" />
        </div>
        <div class="gift-rows">${rows}</div>
      </div>`;
  }

  private bindGiftMenu(me: PublicPlayerState): void {
    const root = this.overlayEl;
    if (!root || this.giftItemId === null) return;
    root.querySelector('.gift-close-btn')?.addEventListener('click', () => {
      this.giftItemId = null;
      this.rerender();
    });
    root.querySelectorAll<HTMLButtonElement>('.gift-qty-btn').forEach((b) =>
      b.addEventListener('click', () => {
        const owned = this.giftItemId ? me.inventory?.[this.giftItemId] ?? 1 : 1;
        this.giftQty = Math.max(1, Math.min(owned, this.giftQty + Number(b.dataset.d)));
        this.rerender();
      })
    );
    root.querySelectorAll<HTMLButtonElement>('.gift-gold-preset').forEach((b) =>
      b.addEventListener('click', () => {
        this.giftGold = Number(b.dataset.n);
        this.rerender();
      })
    );
    root.querySelector<HTMLInputElement>('.gift-gold-input')?.addEventListener('change', (e) => {
      const v = Math.floor(Number((e.target as HTMLInputElement).value));
      this.giftGold = Number.isFinite(v) ? v : 0;
      this.rerender();
    });
    root.querySelectorAll<HTMLButtonElement>('.gift-item-btn').forEach((b) =>
      b.addEventListener('click', () => {
        if (this.giftItemId && b.dataset.targetId) {
          this.callbacks.onGive(this.giftItemId, b.dataset.targetId, this.giftQty);
          this.giftItemId = null;
        }
      })
    );
    root.querySelectorAll<HTMLButtonElement>('.gift-gold-btn').forEach((b) =>
      b.addEventListener('click', () => {
        if (b.dataset.targetId) this.callbacks.onGiveGold(b.dataset.targetId, this.giftGold);
      })
    );
  }

  private rerender(): void {
    this.render(this.lastRoom, this.lastPlayerId);
  }
}
