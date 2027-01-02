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
import { elementHtml, modsHtml } from './itemMods';
import { closeHtml, menuTabsHtml, showPart } from './menuTabs';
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

  /** What is read on the parchment: an item of the bag, a slot of what I wear or a material. */
  private sel: { kind: 'item' | 'worn' | 'mat'; id: string } | null = null;
  private html = '';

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
    this.sel = null;
    this.html = '';
    this.render(room, myPlayerId);
  }

  public hide(): void {
    this.open = false;
    this.confirmingCursed = null;
    if (this.overlayEl) {
      window.removeEventListener('keydown', this.onKey);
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
      el.className = 'modal-overlay mn-overlay';
      el.addEventListener('click', this.onClick);
      window.addEventListener('keydown', this.onKey);
      document.body.appendChild(el);
      this.overlayEl = el;
    }

    const allies = room.players.filter((p) => p.id !== me.id && (!this.giftTo || p.id === this.giftTo));
    const giftName = this.giftTo ? allies[0]?.name : undefined;
    const entries = Object.entries(me.inventory ?? {}).filter(([, qty]) => qty > 0);
    const mats = MATERIAL_LIST.filter((m) => (me.materials?.[m.id] ?? 0) > 0);
    // What was being read is gone: the first thing in the bag
    const { sel } = this;
    const there = sel && (sel.kind === 'item' ? entries.some(([id]) => id === sel.id) : sel.kind === 'mat' ? mats.some((m) => m.id === sel.id) : Boolean(wornIn(me, sel.id as EquipSlot)));
    if (!there) {
      this.sel = entries[0] ? { kind: 'item', id: entries[0][0] } : null;
      this.confirmingCursed = null;
    }
    const on = (kind: string, id: string): string => (this.sel?.kind === kind && this.sel.id === id ? ' on' : '');

    const pockets = Array.from({ length: Math.max(MAX_INVENTORY_SLOTS, entries.length) }, (_, i) => {
      const entry = entries[i];
      if (!entry) return '<span class="slot pocket" aria-hidden="true"></span>';
      const [id, qty] = entry;
      const def = ITEMS_BY_ID[id];
      const element = me.itemMods?.[id]?.element;
      return `<button type="button" class="slot pocket${on('item', id)}" data-sel="item" data-id="${escapeHtml(id)}" data-k="item:${escapeHtml(id)}" style="--rar:${RARITY_COLORS[def?.rarity ?? 'comun']}" title="${escapeHtml(def?.name ?? id)}" aria-label="${escapeHtml(def?.name ?? id)}${qty > 1 ? `, ${qty}` : ''}">
        ${itemHtml(id, 'art-fill')}${element ? `<em>${elementHtml(element)}</em>` : ''}${qty > 1 ? `<b>${qty}</b>` : ''}</button>`;
    }).join('');

    // Phase 52: the slots of amulets that are still closed show in Personaje (Q)
    const worn = EQUIP_SLOTS.filter((slot) => slotLevel(slot) <= (me.level ?? 1) || wornIn(me, slot)).map((slot) => {
      const id = wornIn(me, slot);
      const def = id ? ITEMS_BY_ID[id] : undefined;
      const inside = `<span class="slot">${def ? itemHtml(def.id, 'art-fill') : slotIcon(slot)}</span><span>${SLOT_LABELS[slot]}</span>`;
      return def
        ? `<button type="button" class="bg-worn${on('worn', slot)}" data-sel="worn" data-id="${slot}" data-k="worn:${slot}" style="--rar:${RARITY_COLORS[def.rarity]}" title="${escapeHtml(def.name)}" aria-label="${SLOT_LABELS[slot]}: ${escapeHtml(def.name)}">${inside}</button>`
        : `<span class="bg-worn empty">${inside}</span>`;
    }).join('');

    const pouch = mats
      .map((m) => `<button type="button" class="bg-mat${on('mat', m.id)}" data-sel="mat" data-id="${m.id}" data-k="mat:${m.id}" title="${escapeHtml(m.name)}" aria-label="${escapeHtml(m.name)}, ${me.materials?.[m.id] ?? 0}">${materialHtml(m.id, 'ws-pic')}<b>${me.materials?.[m.id] ?? 0}</b></button>`)
      .join('');

    const html = `
      <div class="mn" role="dialog" aria-modal="true" aria-label="Mochila">
        ${menuTabsHtml('bag')}
        <div class="bg mn-body">
          ${closeHtml('I')}
          <section class="leather bg-bag" aria-label="Lo que llevas">
            <div class="bg-flap"><strong class="ribbon">Mochila ${entries.length}/${MAX_INVENTORY_SLOTS}</strong><i class="buckle" aria-hidden="true"></i></div>
            <div class="bg-pockets">${pockets}</div>
            <div class="bg-pouch" aria-label="Materiales">${pouch || '<span>Sin materiales. Los sueltan los enemigos, los cofres y los secretos.</span>'}</div>
          </section>
          <section class="bg-side" aria-label="Lo que has elegido">
            <div class="bg-equip">${worn}</div>
            <div class="parch bg-read">
              ${giftName ? `<div class="gift-note gift-to">Elige qué regalar a <strong>${escapeHtml(giftName)}</strong> y pulsa Regalar.</div>` : ''}
              ${this.giftItemId !== null ? this.renderGiftMenu(me, allies) : this.readHtml(me, allies.length > 0)}
            </div>
          </section>
        </div>
      </div>`;
    // The state arrives often: what did not change keeps its scroll and its focus
    if (html === this.html) return;
    this.html = html;
    const box = this.overlayEl;
    const focused = box.contains(document.activeElement) ? (document.activeElement as HTMLElement).dataset.k : undefined;
    const scrolls = ['.bg-read', '.bg-pouch', '.bg-bag', '.bg'].map((q) => [q, box.querySelector(q)?.scrollTop ?? 0, box.querySelector(q)?.scrollLeft ?? 0] as const);
    const first = !box.firstElementChild;
    box.innerHTML = html;
    if (!first) box.querySelector('.mn')?.classList.add('still');
    for (const [q, top, left] of scrolls) box.querySelector(q)?.scrollTo(left, top);
    if (focused) [...box.querySelectorAll<HTMLElement>('[data-k]')].find((b) => b.dataset.k === focused)?.focus({ preventScroll: true });
    this.bindGiftMenu(me);
  }

  /** The parchment: what it is, what it does and what can be done with it. */
  private readHtml(me: PublicPlayerState, canGive: boolean): string {
    const gold = canGive ? '<button type="button" class="wb" data-act="gold">Dar oro</button>' : '';
    const { sel } = this;
    if (!sel) return `<p class="bg-empty">Tu mochila está vacía. Abre cofres, vence enemigos o visita la tienda.</p>${gold}`;
    const give = (id: string): string => (canGive ? `<button type="button" class="wb" data-act="give" data-item="${escapeHtml(id)}">Regalar</button>` : '');
    if (sel.kind === 'mat') {
      const mat = MATERIAL_LIST.find((m) => m.id === sel.id)!;
      return `<div class="bg-pic hole">${materialHtml(mat.id)}</div>
        <h3>${escapeHtml(mat.name)}</h3>
        <p class="bg-kind" style="--rar:${RARITY_COLORS[mat.rarity]}">Material · ${RARITY_LABELS[mat.rarity]}</p>
        <p>Tienes <b>${me.materials?.[mat.id] ?? 0}</b>. ${escapeHtml(mat.where)}</p>
        <p class="cm-note">Bruno los usa en su Taller, en la Herrería.</p>
        <div class="bg-btns">${give(materialItemId(mat.id))}</div>`;
    }
    const slot = sel.kind === 'worn' ? (sel.id as EquipSlot) : null;
    const id = slot ? wornIn(me, slot)! : sel.id;
    const def = ITEMS_BY_ID[id];
    const rarity = def?.rarity ?? 'comun';
    const gear = isGear(def);
    const lvl = me.itemUpgrades?.[id] ?? 0;
    const setName = def?.set ? ` · Set ${def.set === 'igneo' ? 'Ígneo' : def.set === 'glacial' ? 'Glacial' : 'Hermandad'}` : '';
    const usable = id === 'potion' || id === 'elixir' || (id === 'agua_fresca' && (me.heat ?? 0) > 0) || Boolean(BATTLE_ITEMS[id]?.heal) || Boolean(SCROLL_ITEMS[id]);
    const confirming = this.confirmingCursed === id;
    const cost = curseLiftCost(me.level ?? 1);
    const stuck = slot !== null && rarity === 'maldita' && !(me.cursesLifted ?? []).includes(id);
    const buttons = slot
      ? stuck ? '' : `<button type="button" class="wb" data-act="unequip" data-slot="${slot}">Quitar</button>`
      : [
          gear
            ? confirming
              ? `<button type="button" class="wb red big" data-act="equip" data-confirm="1">Equipar igualmente</button><button type="button" class="wb" data-act="cancel">Cancelar</button>`
              : '<button type="button" class="wb gold big" data-act="equip">Equipar</button>'
            : '',
          usable ? `<button type="button" class="wb gold big" data-act="use">${SCROLL_ITEMS[id] ? 'Aprender' : 'Usar'}</button>` : '',
          confirming ? '' : give(id),
          confirming ? '' : '<button type="button" class="wb" data-act="drop">Soltar</button>',
        ].join('');
    const sets = slot ? setProgress(me).filter((x) => x.id === def?.set) : [];
    return `<div class="bg-pic hole">${itemHtml(id)}</div>
      <h3>${escapeHtml(def?.name ?? id)}${lvl ? ` ${starsHtml(lvl)}` : ''}</h3>
      <p class="bg-kind" style="--rar:${RARITY_COLORS[rarity]}">${slot ? `${SLOT_LABELS[slot]} · ` : ''}${RARITY_LABELS[rarity]}${setName} ${def ? amuletTag(def) : ''}</p>
      ${def?.trait || def?.description ? `<p>${escapeHtml(def.trait ?? def.description ?? '')}</p>` : ''}
      ${gear && def ? statBarsHtml(def, me) + modsHtml(def, me.itemMods?.[id]) : ''}
      ${sets.map((x) => `<p class="cm-note">Set ${escapeHtml(x.name)} ${x.count}/3: ${escapeHtml(x.bonus)}</p>`).join('')}
      ${stuck ? `<p class="bg-warn">Maldita: paga ${cost} monedas en el Taller de Bruno para quitarla.</p>` : ''}
      ${confirming ? `<p class="bg-warn">¡Cuidado! Está maldita: no podrás quitarla hasta pagar ${cost} monedas.</p>` : ''}
      <div class="bg-btns">${buttons}${gold}</div>`;
  }

  private onClick = (e: MouseEvent): void => {
    const target = e.target as HTMLElement;
    if (target === this.overlayEl || target.closest('[data-close]')) return this.hide();
    const btn = target.closest<HTMLButtonElement>('button');
    if (!btn || btn.disabled) return;
    const d = btn.dataset;
    if (d.sel && d.id) {
      this.sel = { kind: d.sel as 'item' | 'worn' | 'mat', id: d.id };
      this.confirmingCursed = null;
      this.giftItemId = null;
      this.rerender();
      showPart(this.overlayEl?.querySelector('.bg-read'));
      return;
    }
    const id = this.sel?.kind === 'item' ? this.sel.id : null;
    if (d.act === 'equip' && id) {
      const cursed = ITEMS_BY_ID[id]?.rarity === 'maldita';
      if (cursed && d.confirm !== '1') {
        this.confirmingCursed = id;
        this.rerender();
        return;
      }
      this.confirmingCursed = null;
      this.callbacks.onEquip(id, cursed);
    } else if (d.act === 'cancel') {
      this.confirmingCursed = null;
      this.rerender();
    } else if (d.act === 'unequip' && d.slot) this.callbacks.onUnequip(d.slot as EquipSlot);
    else if (d.act === 'use' && id) this.callbacks.onUse(id);
    else if (d.act === 'drop' && id) this.callbacks.onDrop(id);
    else if (d.act === 'give' || d.act === 'gold') {
      this.giftItemId = d.item ?? '';
      this.giftQty = 1;
      hintOnce('gift', 'Regalar: elige un aliado y la cantidad. También puedes regalar oro.');
      this.rerender();
    }
  };

  private onKey = (e: KeyboardEvent): void => {
    if (e.key === 'Escape') this.hide();
  };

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
                  ? `<button type="button" class="wb gold gift-item-btn" data-target-id="${a.id}" ${itemReason ? 'disabled' : ''} title="${escapeHtml(itemReason || 'Regalar')}">${itemReason ? escapeHtml(itemReason) : `Dar ${this.giftQty > 1 ? `${this.giftQty}x` : ''}`}</button>`
                  : ''
              }
              <button type="button" class="wb gift-gold-btn" data-target-id="${a.id}" ${goldReason ? 'disabled' : ''} title="${escapeHtml(goldReason || 'Regalar oro')}">${goldReason && !a.connected ? escapeHtml(goldReason) : `Dar ${goldOk ? this.giftGold : ''} oro`}</button>
            </div>
          </div>`;
      })
      .join('');

    const qtyHtml =
      itemId && owned > 1
        ? `<div class="gift-qty">Cantidad:
             <button type="button" class="wb gift-qty-btn" data-d="-1">−</button>
             <strong>${this.giftQty}</strong> / ${owned}
             <button type="button" class="wb gift-qty-btn" data-d="1">+</button>
           </div>`
        : '';
    const presets = GIFT_GOLD_PRESETS.map(
      (n) => `<button type="button" class="wb${this.giftGold === n ? ' gold' : ''} gift-gold-preset" data-n="${n}" ${n > gold ? 'disabled' : ''}>${n}</button>`
    ).join('');
    return `
      <div class="gift-menu">
        <div class="gift-head">
          <strong>${def || mat ? `Regalar ${itemHtml(itemId!)} ${escapeHtml((def ?? mat)!.name)}` : 'Regalar oro'}</strong>
          <button type="button" class="wb iron gift-close-btn">Cerrar</button>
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
