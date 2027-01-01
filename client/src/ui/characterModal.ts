// Phase 40: Q opens "Personaje": who you are, what you wear, every stat as a bar and the buttons of the game.
import {
  BEST_STATS,
  COLLECTION_ITEM_IDS,
  COLLECTION_REWARDS,
  FORGE_MAX_LEVEL,
  FORGE_WEAPON_DMG_PER_LEVEL,
  AMULET_SLOTS,
  BOSS_SETS,
  ITEMS_BY_ID,
  RECIPES_BY_ID,
  MILESTONE_STEP,
  PLAYER_TITLES,
  RACES,
  RARITY_COLORS,
  RARITY_LABELS,
  SUBCLASSES,
  critPct,
  baseItemId,
  curseLiftCost,
  materialEntries,
  MATERIALS,
  damageReduction,
  heatDefense,
  hitBase,
  hitRange,
  itemStats,
  setPiecesOf,
  slotKind,
  slotLevel,
  wornIds,
  wornIn,
  type BossSetId,
  talentPointsLeft,
  titleOf,
  titlesFor,
  treeOf,
  xpForNextLevel,
  type EquipSlot,
  type PublicPlayerState,
  type PublicRoomState,
} from '@tbd/shared';
import { artHtml, characterHtml, itemBoxHtml, materialHtml } from './art';
import { elementHtml } from './itemMods';
import { SLOT_LABELS, amuletTag, decimal, escapeHtml, setProgress, slotIcon, trophyBonusHtml } from './itemText';
import { STAT_INFO, barHtml, starsHtml, statBarsHtml } from './statBars';

export type MenuAction = 'quests' | 'bag' | 'skills' | 'talents' | 'combat';

export interface CharacterModalCallbacks {
  onAction: (action: MenuAction) => void;
  onEquip: (itemId: string, confirmCursed: boolean, slot: EquipSlot) => void;
  onUnequip: (slot: EquipSlot) => void;
  onTitle: (title: string) => void;
  onRedeem: (code: string) => void;
  /** The window was just built: fill in the buttons. */
  onBuilt: () => void;
  onClosed: () => void;
}

const WEAPONS = Object.values(ITEMS_BY_ID).filter((d) => d.kind === 'weapon');

export class CharacterModal {
  private el: HTMLElement | null = null;
  private room: PublicRoomState | null = null;
  private myId: string | null = null;
  /** Slot whose items are listed. */
  private slot: EquipSlot | null = null;
  /** Phase 52: "Trofeos de jefe" is open instead. */
  private trophies = false;
  /** Maldita waiting for the second click. */
  private confirming: string | null = null;
  private html = '';

  constructor(private readonly cb: CharacterModalCallbacks) {}

  public isOpen(): boolean {
    return this.el !== null;
  }

  /** Nothing is open over it. */
  public isOnTop(): boolean {
    return this.el !== null && [...document.querySelectorAll('.modal-overlay')].pop() === this.el;
  }

  public show(room: PublicRoomState, myPlayerId: string | null): void {
    if (this.el) return;
    this.slot = null;
    this.trophies = false;
    this.confirming = null;
    this.html = '';
    const el = document.createElement('div');
    el.id = 'character-overlay';
    el.className = 'modal-overlay';
    el.innerHTML = `
      <div class="modal-card cm-card" role="dialog" aria-modal="true" aria-labelledby="cm-title">
        <div class="modal-header">
          <h2 id="cm-title" class="modal-title">Personaje</h2>
          <button type="button" class="btn btn-secondary btn-sm" data-close>Cerrar (Q)</button>
        </div>
        <div class="cm-actions">
          <button type="button" id="hud-quests-btn" class="btn btn-secondary" data-act="quests" title="Misiones (J)">📜 Misiones</button>
          <button type="button" id="hud-bag-btn" class="btn btn-secondary" data-act="bag">Mochila</button>
          <button type="button" id="hud-skills-btn" class="btn btn-special-outline" data-act="skills">Habilidades</button>
          <button type="button" id="hud-talents-btn" class="btn btn-special-outline" data-act="talents">Talentos</button>
          <button type="button" id="hud-combat-btn" class="btn btn-special-outline" data-act="combat" title="Combate (C)">⚔️ Combate (C)</button>
        </div>
        <div id="cm-main" class="cm-main"></div>
        <section class="cm-box cm-code">
          <h3>Código de premio</h3>
          <div class="redeem-box">
            <input id="hud-code-input" class="input redeem-input" type="text" maxlength="20" placeholder="Código de premio..." aria-label="Código de premio" />
            <button type="button" id="hud-code-btn" class="btn btn-secondary">Canjear</button>
          </div>
        </section>
      </div>`;
    el.addEventListener('click', (e) => this.onClick(e));
    el.querySelector('#hud-code-input')?.addEventListener('keydown', (e) => {
      if ((e as KeyboardEvent).key === 'Enter') this.redeem();
    });
    document.body.appendChild(el);
    window.addEventListener('keydown', this.onKey);
    this.el = el;
    this.render(room, myPlayerId);
    this.cb.onBuilt();
  }

  public hide(): void {
    if (!this.el) return;
    window.removeEventListener('keydown', this.onKey);
    this.el.remove();
    this.el = null;
    this.cb.onClosed();
  }

  public render(room: PublicRoomState, myPlayerId: string | null): void {
    if (!this.el) return;
    this.room = room;
    this.myId = myPlayerId;
    const me = room.players.find((p) => p.id === myPlayerId);
    if (room.phase !== 'playing' || !me) {
      this.hide();
      return;
    }
    const html = `
      <section class="cm-box cm-stats" aria-label="Estadísticas">${this.statsHtml(me)}</section>
      <section class="cm-box cm-hero" aria-label="Equipo">${this.heroHtml(me)}</section>
      <section class="cm-box cm-side" aria-label="Talentos y colección">${this.sideHtml(me)}</section>`;
    // The state arrives often: what did not change keeps its scroll and its focus
    if (html === this.html) return;
    this.html = html;
    this.el.querySelector('#cm-main')!.innerHTML = html;
  }

  // ---------------------------------------------------------------- left: stats

  private statsHtml(me: PublicPlayerState): string {
    const weapon = me.equippedWeaponId ? ITEMS_BY_ID[me.equippedWeaponId] : undefined;
    const power = weapon ? itemStats(weapon, me.itemUpgrades?.[weapon.id] ?? 0, me.subclass, me.itemMods?.[weapon.id]).power : 0;
    const [min, max] = hitRange(me);
    // Full: this same character with the best weapon of the game
    const bestHit = Math.max(...WEAPONS.map((w) => hitBase({ ...me, equippedWeaponId: w.id }))) * (1 + FORGE_MAX_LEVEL * FORGE_WEAPON_DMG_PER_LEVEL);
    const def = heatDefense(me.ac, me.heat);
    const cut = damageReduction(def);
    const crit = critPct(me);
    const luck = me.luckBonus ?? 0;
    return `
      <h3>Estadísticas</h3>
      <div class="stat-bars">
        ${barHtml({ ...STAT_INFO.hp, text: `${me.hp}/${me.maxHp}`, fill: me.hp / me.maxHp })}
        ${barHtml({ icon: '💥', label: 'Daño por golpe', color: '#ff6f4d', text: `${min}-${max}`, fill: (min + max) / 2 / bestHit })}
        ${barHtml({ ...STAT_INFO.power, text: decimal(power), fill: power / BEST_STATS.power })}
        ${barHtml({ ...STAT_INFO.atk, text: `+${me.attackMod}`, fill: me.attackMod / (BEST_STATS.atk + (me.level ?? 1)) })}
        ${barHtml({ ...STAT_INFO.def, text: `${def} (−${Math.round(cut * 100)}%)`, fill: cut })}
        ${barHtml({ ...STAT_INFO.crit, text: `${crit}%`, fill: crit / 50 })}
        ${barHtml({ ...STAT_INFO.luck, text: decimal(luck), fill: luck / BEST_STATS.luck })}
      </div>
      <p class="cm-note">Daño por golpe: antes de la Defensa del enemigo. Defensa: el daño que te quita de cada golpe.</p>
      <div class="cm-sets">${setProgress(me)
        .map((s) => `<span class="set-pill ${s.count >= 3 ? 'set-active' : ''}" title="${escapeHtml(s.bonus)}">Set ${escapeHtml(s.name)} ${s.count}/3</span>`)
        .join('')}</div>`;
  }

  // ---------------------------------------------------------------- middle: the character

  private heroHtml(me: PublicPlayerState): string {
    const level = me.level ?? 1;
    const need = xpForNextLevel(level);
    const title = titleOf(me);
    const kind = me.subclass ? SUBCLASSES[me.subclass].name : RACES[me.race ?? 'Human'].name;
    return `
      <div class="cm-doll">
        ${this.slotHtml(me, 'weapon')}
        <div class="cm-portrait">${characterHtml(me, undefined, 'art-lg')}</div>
        ${this.slotHtml(me, 'armor')}
        <div class="cm-id">
          <strong class="cm-name">${escapeHtml(me.name)}</strong>
          ${title ? `<div class="player-title">${escapeHtml(title)}</div>` : ''}
          <div class="cm-level">Nivel ${level} · ${escapeHtml(kind)} · 🪙 ${me.gold ?? 0}</div>
          <div class="cm-xp" title="Experiencia"><i style="width:${Math.min(100, Math.round(((me.xp ?? 0) / need) * 100))}%"></i><span>${me.xp ?? 0}/${need} EXP</span></div>
        </div>
        ${this.trophiesButton(me)}
        <div class="cm-amulets">${AMULET_SLOTS.map((s) => this.slotHtml(me, s.slot)).join('')}</div>
      </div>
      ${this.trophies ? this.trophiesHtml(me) : this.slot ? this.pickerHtml(me, this.slot) : '<p class="cm-note">Toca un hueco para cambiar lo que llevas.</p>'}`;
  }

  // Phase 52: trophies use no slot, so they have their own panel
  private trophiesButton(me: PublicPlayerState): string {
    const all = Object.keys(BOSS_SETS) as BossSetId[];
    const have = all.reduce((n, id) => n + setPiecesOf(me, id), 0);
    return `<button type="button" class="cm-slot cm-trophies${this.trophies ? ' active' : ''}" data-trophies aria-expanded="${this.trophies}" style="--rar:${have ? '#f2c14e' : 'var(--border)'}">
      <span class="art-box">🏆</span><span class="cm-slot-name">Trofeos de jefe</span><span class="cm-slot-kind">${have}/${all.length * 3}</span>
    </button>`;
  }

  private trophiesHtml(me: PublicPlayerState): string {
    const piece = (id: string): string => {
      const have = Boolean(me.trophies?.includes(id));
      const known = me.recipes?.includes(id);
      const need = materialEntries(RECIPES_BY_ID[id].mats)
        .map(([m, n]) => `<span class="${(me.materials?.[m] ?? 0) < n ? 'missing' : ''}" title="${escapeHtml(MATERIALS[m].name)}">${materialHtml(m, 'ws-pic-s')}${n}</span>`)
        .join('');
      return `<div class="trophy-piece${have ? ' have' : ''}">${itemBoxHtml(id)}<strong>${escapeHtml(ITEMS_BY_ID[id].name)}</strong>${have ? '<span class="trophy-ok">✓ Conseguido</span>' : known ? `<span class="ws-needs">${need}</span>` : '<span class="cm-note">🔒 Sin plano</span>'}</div>`;
    };
    return `<div class="cm-trophy-list">
      <p class="cm-note">No ocupan hueco y todos cuentan a la vez. Vence al jefe para tener sus planos y fabrícalos en la Herrería.</p>
      ${(Object.keys(BOSS_SETS) as BossSetId[])
        .map((id) => `<div class="trophy-set"><h4>${escapeHtml(BOSS_SETS[id].name)} <small>${setPiecesOf(me, id)}/3</small></h4><div class="trophy-pieces">${BOSS_SETS[id].pieces.map(piece).join('')}</div>${trophyBonusHtml(me, id)}</div>`)
        .join('')}
    </div>`;
  }

  private slotHtml(me: PublicPlayerState, slot: EquipSlot): string {
    const id = wornIn(me, slot);
    const opens = slotLevel(slot);
    if (!id && (me.level ?? 1) < opens) {
      return `<div class="cm-slot cm-locked" style="--rar:var(--border)"><span class="cm-slot-kind">${SLOT_LABELS[slot]}</span><span class="art-box">🔒</span><span class="cm-slot-name">Nivel ${opens}</span></div>`;
    }
    const def = id ? ITEMS_BY_ID[id] : undefined;
    const element = id ? me.itemMods?.[id]?.element : undefined;
    return `<button type="button" class="cm-slot cm-${slot}${this.slot === slot ? ' active' : ''}" data-slot="${slot}" style="--rar:${def ? RARITY_COLORS[def.rarity] : 'var(--border)'}" aria-expanded="${this.slot === slot}" aria-label="${SLOT_LABELS[slot]}: ${def ? escapeHtml(def.name) : 'nada'}">
      <span class="cm-slot-kind">${SLOT_LABELS[slot]}</span>
      ${def ? itemBoxHtml(def.id) : `<span class="art-box">${slotIcon(slot)}</span>`}
      <span class="cm-slot-name">${def ? escapeHtml(def.name) : 'Vacío'}${element ? ` ${elementHtml(element)}` : ''}</span>
      ${def ? starsHtml(me.itemUpgrades?.[def.id] ?? 0) : ''}
    </button>`;
  }

  /** What can go in the slot, compared with what is there. */
  private pickerHtml(me: PublicPlayerState, slot: EquipSlot): string {
    const wornId = wornIn(me, slot);
    const worn = wornId ? ITEMS_BY_ID[wornId] : undefined;
    const stuck = Boolean(worn && worn.rarity === 'maldita' && !(me.cursesLifted ?? []).includes(worn.id));
    const cost = curseLiftCost(me.level ?? 1);
    const options = Object.entries(me.inventory ?? {})
      // The same amulet can not go in 2 slots
      .filter(([id, n]) => n > 0 && ITEMS_BY_ID[id]?.kind === slotKind(slot) && !wornIds(me).some((w) => w !== wornId && baseItemId(w) === baseItemId(id)))
      .map(([id]) => ITEMS_BY_ID[id]);
    const card = (id: string, button: string): string => {
      const def = ITEMS_BY_ID[id];
      return `<div class="cm-option" style="--rar:${RARITY_COLORS[def.rarity]}">
        ${itemBoxHtml(id)}
        <div class="cm-option-text"><strong>${escapeHtml(def.name)}</strong> <span class="ws-rarity">${RARITY_LABELS[def.rarity]}</span> ${amuletTag(def)}${statBarsHtml(def, me, true, wornId)}${def.trait ? `<div class="shop-item-desc">${escapeHtml(def.trait)}</div>` : ''}</div>
        ${button}
      </div>`;
    };
    return `<div class="cm-picker">
      ${worn ? card(worn.id, stuck ? '' : '<button type="button" class="btn btn-secondary btn-sm" data-unequip>Quitar</button>') : ''}
      ${stuck ? `<div class="item-curse-warn">Maldita: paga ${cost} monedas en el Taller de Bruno para quitarla.</div>` : ''}
      ${options
        .map((def) =>
          card(
            def.id,
            this.confirming === def.id
              ? `<button type="button" class="btn btn-danger btn-sm" data-equip="${def.id}">Está maldita: ¿seguro?</button>`
              : `<button type="button" class="btn btn-sm" data-equip="${def.id}" ${stuck ? 'disabled' : ''}>Equipar</button>`
          )
        )
        .join('')}
      ${options.length ? '' : `<p class="cm-note">No llevas otro objeto de este tipo en la Mochila.</p>`}
    </div>`;
  }

  // ---------------------------------------------------------------- right: talents, collection, titles

  private sideHtml(me: PublicPlayerState): string {
    const level = me.level ?? 1;
    const points = treeOf(me.subclass).length > 0 ? talentPointsLeft(me) : 0;
    const found = new Set(me.discovered ?? []);
    const have = COLLECTION_ITEM_IDS.filter((id) => found.has(id)).length;
    const next = COLLECTION_REWARDS[me.collectionClaimed ?? 0];
    const titles = titlesFor(level);
    const now = titleOf(me);
    return `
      <h3>Talentos</h3>
      <button type="button" class="btn btn-special-outline cm-wide" data-act="talents">Abrir el árbol${points > 0 ? ` · ${points} ${points === 1 ? 'punto' : 'puntos'}` : ''}</button>
      <h3>Colección <small>${have}/${COLLECTION_ITEM_IDS.length}</small></h3>
      <div class="gb-bar"><span style="width:${(have / COLLECTION_ITEM_IDS.length) * 100}%"></span></div>
      <p class="cm-note">${next ? `Próximo premio al ${next.pct}%: ${next.gold} monedas.` : '¡Todos los premios conseguidos!'}</p>
      <h3>Título</h3>
      <div class="cm-titles">${titles
        .map((t) => `<button type="button" class="cm-title${t === now ? ' active' : ''}" data-title="${escapeHtml(t)}" aria-pressed="${t === now}">${escapeHtml(t)}</button>`)
        .join('')}</div>
      ${titles.length < PLAYER_TITLES.length ? `<p class="cm-note">Próximo título: nivel ${(titles.length + 1) * MILESTONE_STEP}.</p>` : ''}`;
  }

  // ---------------------------------------------------------------- actions

  private redeem(): void {
    const input = this.el?.querySelector<HTMLInputElement>('#hud-code-input');
    const code = input?.value.trim();
    if (!input || !code) return;
    this.cb.onRedeem(code);
    input.value = '';
  }

  private redraw(): void {
    if (this.room) this.render(this.room, this.myId);
  }

  private onClick(e: MouseEvent): void {
    const target = e.target as HTMLElement;
    if (target === this.el || target.closest('[data-close]')) return this.hide();
    const btn = target.closest<HTMLButtonElement>('button');
    if (!btn || btn.disabled) return;
    const d = btn.dataset;
    if (d.act) this.cb.onAction(d.act as MenuAction);
    else if (d.title) this.cb.onTitle(d.title);
    else if (btn.id === 'hud-code-btn') this.redeem();
    else if (d.trophies !== undefined) {
      this.trophies = !this.trophies;
      this.slot = null;
      this.redraw();
      this.el?.querySelector<HTMLElement>('[data-trophies]')?.focus({ preventScroll: true });
    } else if (d.slot) {
      this.trophies = false;
      this.slot = this.slot === d.slot ? null : (d.slot as EquipSlot);
      this.confirming = null;
      this.redraw();
      this.el?.querySelector<HTMLElement>(`[data-slot="${d.slot}"]`)?.focus({ preventScroll: true });
    } else if (d.unequip !== undefined && this.slot) this.cb.onUnequip(this.slot);
    else if (d.equip) {
      const cursed = ITEMS_BY_ID[d.equip]?.rarity === 'maldita';
      if (cursed && this.confirming !== d.equip) {
        this.confirming = d.equip;
        this.redraw();
        return;
      }
      this.confirming = null;
      if (this.slot) this.cb.onEquip(d.equip, cursed, this.slot);
    }
  }

  private onKey = (e: KeyboardEvent): void => {
    if (e.key === 'Escape' && this.isOnTop()) this.hide();
  };
}
