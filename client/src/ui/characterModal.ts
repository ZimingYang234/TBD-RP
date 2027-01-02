// Phase 40: Q opens "Personaje": who you are, what you wear and every stat as a bar. Phase 56: the hero on a stand.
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
import { artHtml, itemBoxHtml, itemHtml, materialHtml } from './art';
import { heroSprite } from './heroSprite';
import { elementHtml } from './itemMods';
import { SLOT_LABELS, amuletTag, decimal, escapeHtml, setProgress, slotIcon, trophyBonusHtml } from './itemText';
import { closeHtml, menuIcon, menuTabsHtml, showPart } from './menuTabs';
import { STAT_INFO, barHtml, starsHtml, statBarsHtml } from './statBars';

/** Windows that open over this one. */
export type MenuAction = 'skills' | 'talents';

export interface CharacterModalCallbacks {
  onAction: (action: MenuAction) => void;
  onEquip: (itemId: string, confirmCursed: boolean, slot: EquipSlot) => void;
  onUnequip: (slot: EquipSlot) => void;
  onTitle: (title: string) => void;
  onClosed: () => void;
}

/** Picture of a stat: an item everybody knows. */
const statPic = (item: string, emoji: string): string => artHtml({ type: 'items', id: item }, emoji, 'stat-pic');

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
    el.className = 'modal-overlay mn-overlay';
    el.innerHTML = `
      <div class="mn" role="dialog" aria-modal="true" aria-label="Personaje">
        ${menuTabsHtml('character')}
        <div class="frame mn-body cm">${closeHtml('Q')}<div id="cm-main" class="cm-main"></div></div>
      </div>`;
    el.addEventListener('click', (e) => this.onClick(e));
    document.body.appendChild(el);
    window.addEventListener('keydown', this.onKey);
    this.el = el;
    this.render(room, myPlayerId);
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
      <section class="parch cm-stats" aria-label="Estadísticas">${this.statsHtml(me)}</section>
      <section class="cm-stage" aria-label="Equipo">${this.heroHtml(me)}</section>
      <section class="cm-side" aria-label="Trofeos, colección y talentos">${this.trophies ? this.trophiesHtml(me) : this.slot ? this.pickerHtml(me, this.slot) : this.sideHtml(me)}</section>`;
    // The state arrives often: what did not change keeps its scroll and its focus
    if (html === this.html) return;
    this.html = html;
    const top = [...this.el.querySelectorAll('.cm-main > *')].map((c) => c.scrollTop);
    this.el.querySelector('#cm-main')!.innerHTML = html;
    this.el.querySelectorAll('.cm-main > *').forEach((c, i) => (c.scrollTop = top[i] ?? 0));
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
      <h3 class="mn-h">Estadísticas</h3>
      <div class="stat-bars">
        ${barHtml({ ...STAT_INFO.hp, icon: menuIcon('vida'), color: '#c8323a', text: `${me.hp}/${me.maxHp}`, fill: me.hp / me.maxHp })}
        ${barHtml({ icon: statPic('weapon_rusty', '💥'), label: 'Daño', color: '#d1622a', text: `${min}-${max}`, fill: (min + max) / 2 / bestHit })}
        ${barHtml({ ...STAT_INFO.power, icon: statPic('gruk_garrote', '⚔️'), color: '#a8743f', text: decimal(power), fill: power / BEST_STATS.power })}
        ${barHtml({ ...STAT_INFO.atk, icon: statPic('guanteletes_de_forja', '💪'), color: '#c4842a', text: `+${me.attackMod}`, fill: me.attackMod / (BEST_STATS.atk + (me.level ?? 1)) })}
        ${barHtml({ ...STAT_INFO.def, icon: statPic('armor_woodshield', '🛡️'), color: '#3f6fb5', text: `${def} (−${Math.round(cut * 100)}%)`, fill: cut })}
        ${barHtml({ ...STAT_INFO.crit, icon: statPic('weapon_crossbow', '🎯'), color: '#7d4bb5', text: `${crit}%`, fill: crit / 50 })}
        ${barHtml({ ...STAT_INFO.luck, icon: statPic('amulet_clover', '🍀'), color: '#3c8a46', text: decimal(luck), fill: luck / BEST_STATS.luck })}
      </div>
      <p class="cm-note">El Daño es antes de la Defensa del enemigo. Tu Defensa quita ese % de cada golpe.</p>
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
      <i class="torch left"></i><i class="torch right"></i>
      ${this.slotHtml(me, 'weapon')}
      <div class="cm-stand">${heroSprite(me)}<i class="stone"></i></div>
      ${this.slotHtml(me, 'armor')}
      <div class="cm-id">
        <strong class="ribbon cm-name">${escapeHtml(me.name)}</strong>
        ${title ? `<div class="player-title">${escapeHtml(title)}</div>` : ''}
        <div class="cm-level">Nivel ${level} · ${escapeHtml(kind)}</div>
        <div class="bar cm-xp" title="Experiencia"><i style="width:${Math.min(100, Math.round(((me.xp ?? 0) / need) * 100))}%"></i><span>${me.xp ?? 0}/${need} EXP</span></div>
      </div>
      <div class="cm-amulets">${AMULET_SLOTS.map((s) => this.slotHtml(me, s.slot)).join('')}</div>`;
  }

  /** Phase 52: trophies use no slot: they stand on a shelf, dark until they are made. */
  private shelfHtml(me: PublicPlayerState): string {
    return `<button type="button" class="wb cm-wide" data-trophies title="Ver los trofeos">${menuIcon('trofeo')}Trofeos de jefe</button>
      ${(Object.keys(BOSS_SETS) as BossSetId[])
        .map((id) => `<button type="button" class="shelf" data-trophies aria-label="${escapeHtml(BOSS_SETS[id].name)}: ${setPiecesOf(me, id)} de 3">${BOSS_SETS[id].pieces.map((t) => `<span class="${me.trophies?.includes(t) ? '' : 'dark'}">${itemHtml(t, 'art-fill')}</span>`).join('')}</button>`)
        .join('')}`;
  }

  private backHtml(text: string): string {
    return `<div class="cm-back"><h3 class="mn-h">${text}</h3><button type="button" class="wb iron" data-back aria-label="Volver">✕</button></div>`;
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
    return `<div class="parch cm-trophy-list">${this.backHtml('Trofeos de jefe')}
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
      return `<div class="cm-slot cm-locked"><span class="slot">${artHtml({ type: 'items', id: 'camp_key' }, '🔒', 'art-fill')}</span><span class="cm-slot-name">Nivel ${opens}</span></div>`;
    }
    const def = id ? ITEMS_BY_ID[id] : undefined;
    const element = id ? me.itemMods?.[id]?.element : undefined;
    return `<button type="button" class="cm-slot${this.slot === slot ? ' active' : ''}" data-slot="${slot}" style="--rar:${def ? RARITY_COLORS[def.rarity] : 'transparent'}" aria-expanded="${this.slot === slot}" aria-label="${SLOT_LABELS[slot]}: ${def ? escapeHtml(def.name) : 'nada'}" title="${def ? escapeHtml(def.name) : 'Vacío'}">
      <span class="slot">${def ? itemHtml(def.id, 'art-fill') : slotIcon(slot)}${element ? `<em>${elementHtml(element)}</em>` : ''}</span>
      <span class="cm-slot-name">${def && me.itemUpgrades?.[def.id] ? starsHtml(me.itemUpgrades[def.id]) : SLOT_LABELS[slot]}</span>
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
    return `<div class="parch cm-picker">${this.backHtml(SLOT_LABELS[slot])}
      ${worn ? card(worn.id, stuck ? '' : '<button type="button" class="wb" data-unequip>Quitar</button>') : ''}
      ${stuck ? `<div class="item-curse-warn">Maldita: paga ${cost} monedas en el Taller de Bruno para quitarla.</div>` : ''}
      ${options
        .map((def) =>
          card(
            def.id,
            this.confirming === def.id
              ? `<button type="button" class="wb red" data-equip="${def.id}">Está maldita: ¿seguro?</button>`
              : `<button type="button" class="wb gold" data-equip="${def.id}" ${stuck ? 'disabled' : ''}>Equipar</button>`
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
    const skill = me.skillPoints ?? 0;
    const found = new Set(me.discovered ?? []);
    const have = COLLECTION_ITEM_IDS.filter((id) => found.has(id)).length;
    const next = COLLECTION_REWARDS[me.collectionClaimed ?? 0];
    const titles = titlesFor(level);
    const now = titleOf(me);
    return `
      ${this.shelfHtml(me)}
      <div class="parch cm-more">
        <h3 class="mn-h">Colección ${have}/${COLLECTION_ITEM_IDS.length}</h3>
        <p class="cm-note">${next ? `Al ${next.pct}% ganas ${next.gold} monedas.` : '¡Todos los premios conseguidos!'}</p>
        ${titles.length ? `<div class="cm-titles" role="group" aria-label="Título">${titles
          .map((t) => `<button type="button" class="cm-title${t === now ? ' active' : ''}" data-title="${escapeHtml(t)}" aria-pressed="${t === now}">${escapeHtml(t)}</button>`)
          .join('')}</div>` : ''}
        ${titles.length < PLAYER_TITLES.length ? `<p class="cm-note">${titles.length ? 'Próximo' : 'Primer'} título en el nivel ${(titles.length + 1) * MILESTONE_STEP}.</p>` : ''}
      </div>
      <div class="cm-row"><span class="hole cm-gold" title="Monedas">${artHtml({ type: 'items', id: 'slot_moneda' }, '🪙')}${me.gold ?? 0}</span>
        <button type="button" class="wb${points ? ' gold' : ''}" data-act="talents">Talentos${points ? ` · ${points}` : ''}</button></div>
      <button type="button" class="wb${skill ? ' gold' : ''} cm-wide" data-act="skills">Habilidades${skill ? ` · ${skill} ${skill === 1 ? 'punto' : 'puntos'}` : ''}</button>`;
  }

  // ---------------------------------------------------------------- actions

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
    else if (d.trophies !== undefined) {
      this.trophies = !this.trophies;
      this.slot = null;
      this.redraw();
      this.el?.querySelector<HTMLElement>('[data-back]')?.focus({ preventScroll: true });
      showPart(this.el?.querySelector('.cm-side'));
    } else if (d.back !== undefined) {
      this.trophies = false;
      this.slot = this.confirming = null;
      this.redraw();
    } else if (d.slot) {
      this.trophies = false;
      this.slot = this.slot === d.slot ? null : (d.slot as EquipSlot);
      this.confirming = null;
      this.redraw();
      this.el?.querySelector<HTMLElement>(`[data-slot="${d.slot}"]`)?.focus({ preventScroll: true });
      if (this.slot) showPart(this.el?.querySelector('.cm-side'));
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
