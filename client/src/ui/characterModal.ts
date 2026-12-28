// Phase 40: Q opens "Personaje": who you are, what you wear, every stat as a bar and the buttons of the game.
import {
  BEST_STATS,
  COLLECTION_ITEM_IDS,
  COLLECTION_REWARDS,
  FORGE_MAX_LEVEL,
  FORGE_WEAPON_DMG_PER_LEVEL,
  ITEMS_BY_ID,
  LOADOUT_MAX,
  MILESTONE_STEP,
  PLAYER_TITLES,
  RACES,
  RARITY_COLORS,
  RARITY_LABELS,
  SUBCLASSES,
  critPct,
  curseLiftCost,
  damageReduction,
  defaultLoadout,
  playerRow,
  ROW_INFO,
  type CombatRow,
  learnedActions,
  skillActionArt,
  heatDefense,
  hitBase,
  hitRange,
  itemStats,
  rechargeText,
  skillActionInfo,
  talentPointsLeft,
  titleOf,
  titlesFor,
  treeOf,
  xpForNextLevel,
  type EquipSlot,
  type PublicPlayerState,
  type PublicRoomState,
} from '@tbd/shared';
import { artHtml, characterHtml, itemBoxHtml } from './art';
import { elementHtml } from './itemMods';
import { SLOT_LABELS, decimal, equippedIn, escapeHtml, setProgress, slotIcon } from './itemText';
import { STAT_INFO, barHtml, starsHtml, statBarsHtml } from './statBars';

export type MenuAction = 'quests' | 'bag' | 'skills' | 'talents';

export interface CharacterModalCallbacks {
  onAction: (action: MenuAction) => void;
  onEquip: (itemId: string, confirmCursed: boolean) => void;
  onUnequip: (slot: EquipSlot) => void;
  /** Phase 45: the skills for the fights, in order. */
  onLoadout: (skills: string[]) => void;
  /** Phase 48: Delante or Detrás. */
  onRow: (row: CombatRow) => void;
  onTitle: (title: string) => void;
  onRedeem: (code: string) => void;
  /** The window was just built: fill in the buttons. */
  onBuilt: () => void;
  onClosed: () => void;
}

const SLOTS: EquipSlot[] = ['weapon', 'armor', 'amulet'];
const WEAPONS = Object.values(ITEMS_BY_ID).filter((d) => d.kind === 'weapon');

export class CharacterModal {
  private el: HTMLElement | null = null;
  private room: PublicRoomState | null = null;
  private myId: string | null = null;
  /** Slot whose items are listed. */
  private slot: EquipSlot | null = null;
  /** Maldita waiting for the second click. */
  private confirming: string | null = null;
  private html = '';
  /** Slot of the loadout being changed. */
  private skillSlot: number | null = null;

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
    this.skillSlot = null;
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
        ${this.slotHtml(me, 'amulet')}
      </div>
      ${this.slot ? this.pickerHtml(me, this.slot) : '<p class="cm-note">Toca un hueco para cambiar lo que llevas.</p>'}`;
  }

  private slotHtml(me: PublicPlayerState, slot: EquipSlot): string {
    const id = equippedIn(me, slot);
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
    const wornId = equippedIn(me, slot);
    const worn = wornId ? ITEMS_BY_ID[wornId] : undefined;
    const stuck = Boolean(worn && worn.rarity === 'maldita' && !(me.cursesLifted ?? []).includes(worn.id));
    const cost = curseLiftCost(me.level ?? 1);
    const options = Object.entries(me.inventory ?? {})
      .filter(([id, n]) => n > 0 && ITEMS_BY_ID[id]?.kind === slot)
      .map(([id]) => ITEMS_BY_ID[id]);
    const card = (id: string, button: string): string => {
      const def = ITEMS_BY_ID[id];
      return `<div class="cm-option" style="--rar:${RARITY_COLORS[def.rarity]}">
        ${itemBoxHtml(id)}
        <div class="cm-option-text"><strong>${escapeHtml(def.name)}</strong> <span class="ws-rarity">${RARITY_LABELS[def.rarity]}</span>${statBarsHtml(def, me)}${def.trait ? `<div class="shop-item-desc">${escapeHtml(def.trait)}</div>` : ''}</div>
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
    const loadout = defaultLoadout(me);
    const skills = Array.from({ length: LOADOUT_MAX }, (_, i) => {
      const action = loadout[i];
      const on = this.skillSlot === i;
      const slot = `data-skill-slot="${i}" aria-expanded="${on}"`;
      if (!action) return `<button type="button" class="cm-skill empty${on ? ' active' : ''}" ${slot}><span>+ Elegir</span></button>`;
      const info = skillActionInfo(action, me);
      return `<button type="button" class="cm-skill${on ? ' active' : ''}" ${slot} style="--rar:${info.rarity ? RARITY_COLORS[info.rarity] : 'var(--border)'}" title="${escapeHtml(`${info.text.replace(/\.$/, '')} · ${rechargeText(info)}`)}"><span class="cm-skill-pic">${this.skillPic(action, me)}</span><span>${escapeHtml(info.name)}</span></button>`;
    }).join('');
    const found = new Set(me.discovered ?? []);
    const have = COLLECTION_ITEM_IDS.filter((id) => found.has(id)).length;
    const next = COLLECTION_REWARDS[me.collectionClaimed ?? 0];
    const titles = titlesFor(level);
    const now = titleOf(me);
    return `
      <h3>Talentos</h3>
      <button type="button" class="btn btn-special-outline cm-wide" data-act="talents">Abrir el árbol${points > 0 ? ` · ${points} ${points === 1 ? 'punto' : 'puntos'}` : ''}</button>
      <h3>Habilidades de combate</h3>
      <div class="cm-skills">${skills}</div>
      ${this.skillSlot === null ? '<p class="cm-note">Toca un hueco para cambiar la habilidad. Cada pelea empieza con estas.</p>' : this.skillPickerHtml(me, loadout, this.skillSlot)}
      <h3>Fila en combate</h3>
      <div class="cm-rows">${(Object.keys(ROW_INFO) as CombatRow[])
        .map((r) => {
          const on = playerRow(me) === r;
          return `<button type="button" class="cm-row${on ? ' active' : ''}" data-row="${r}" aria-pressed="${on}"><strong>${ROW_INFO[r].icon} ${ROW_INFO[r].name}</strong><span>${ROW_INFO[r].desc}</span></button>`;
        })
        .join('')}</div>
      <h3>Colección <small>${have}/${COLLECTION_ITEM_IDS.length}</small></h3>
      <div class="gb-bar"><span style="width:${(have / COLLECTION_ITEM_IDS.length) * 100}%"></span></div>
      <p class="cm-note">${next ? `Próximo premio al ${next.pct}%: ${next.gold} monedas.` : '¡Todos los premios conseguidos!'}</p>
      <h3>Título</h3>
      <div class="cm-titles">${titles
        .map((t) => `<button type="button" class="cm-title${t === now ? ' active' : ''}" data-title="${escapeHtml(t)}" aria-pressed="${t === now}">${escapeHtml(t)}</button>`)
        .join('')}</div>
      ${titles.length < PLAYER_TITLES.length ? `<p class="cm-note">Próximo título: nivel ${(titles.length + 1) * MILESTONE_STEP}.</p>` : ''}`;
  }

  private skillPic(action: string, me: PublicPlayerState): string {
    return artHtml(skillActionArt(action, me), skillActionInfo(action, me).icon, 'art-node');
  }

  /** Phase 45: every learned skill, for one slot. One that is in another slot changes places. */
  private skillPickerHtml(me: PublicPlayerState, loadout: string[], slot: number): string {
    const now = loadout[slot];
    const cards = learnedActions(me).map((action) => {
      const info = skillActionInfo(action, me);
      const at = loadout.indexOf(action);
      const btn = action === now
        ? `<button type="button" class="btn btn-secondary btn-sm" data-skill="" ${loadout.length > 1 ? '' : 'disabled title="Lleva al menos una habilidad."'}>Quitar</button>`
        : `<button type="button" class="btn btn-sm" data-skill="${escapeHtml(action)}">${at >= 0 && now ? 'Cambiar' : at >= 0 ? 'Mover' : 'Elegir'}</button>`;
      return `<div class="cm-option${action === now ? ' worn' : ''}" style="--rar:${info.rarity ? RARITY_COLORS[info.rarity] : 'var(--text)'}">
        <span class="cm-skill-pic">${this.skillPic(action, me)}</span>
        <div class="cm-option-text"><strong>${escapeHtml(info.name)}</strong>${at >= 0 && action !== now ? ' <small>(ya elegida)</small>' : ''}<div>${escapeHtml(info.text.replace(/\.$/, ''))} · ${rechargeText(info)}</div></div>
        ${btn}
      </div>`;
    });
    return `<div class="cm-picker cm-skill-picker">${cards.join('') || '<p class="cm-note">Todavía no has aprendido ninguna habilidad.</p>'}</div>`;
  }

  private pickSkill(me: PublicPlayerState, action: string): void {
    const slot = this.skillSlot;
    if (slot === null) return;
    const list = defaultLoadout(me);
    if (!action) list.splice(slot, 1);
    else {
      const at = list.indexOf(action);
      const old = list[slot];
      if (at >= 0 && old) list[at] = old;
      else if (at >= 0) list.splice(at, 1);
      if (old) list[slot] = action;
      else list.push(action);
    }
    this.skillSlot = null;
    this.cb.onLoadout(list);
    this.redraw();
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
    else if (d.skillSlot) {
      const slot = Number(d.skillSlot);
      this.skillSlot = this.skillSlot === slot ? null : slot;
      this.redraw();
      this.el?.querySelector<HTMLElement>(`[data-skill-slot="${slot}"]`)?.focus({ preventScroll: true });
    } else if (d.skill !== undefined) {
      const me = this.room?.players.find((p) => p.id === this.myId);
      if (me) this.pickSkill(me, d.skill);
    } else if (d.row) this.cb.onRow(d.row as CombatRow);
    else if (d.title) this.cb.onTitle(d.title);
    else if (btn.id === 'hud-code-btn') this.redeem();
    else if (d.slot) {
      this.slot = this.slot === d.slot ? null : (d.slot as EquipSlot);
      this.confirming = null;
      this.redraw();
      this.el?.querySelector<HTMLElement>(`[data-slot="${d.slot}"]`)?.focus({ preventScroll: true });
    } else if (d.unequip !== undefined && this.slot && SLOTS.includes(this.slot)) this.cb.onUnequip(this.slot);
    else if (d.equip) {
      const cursed = ITEMS_BY_ID[d.equip]?.rarity === 'maldita';
      if (cursed && this.confirming !== d.equip) {
        this.confirming = d.equip;
        this.redraw();
        return;
      }
      this.confirming = null;
      this.cb.onEquip(d.equip, cursed);
    }
  }

  private onKey = (e: KeyboardEvent): void => {
    if (e.key === 'Escape' && this.isOnTop()) this.hide();
  };
}
