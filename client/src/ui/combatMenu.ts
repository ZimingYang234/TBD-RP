// Phase 48B: C opens "Combate": the 4 skills, the row and the 2 saved builds a player takes to every fight.
import {
  BUILD_NAME_MAX,
  COMBAT_GROUP_UNLOCK,
  LOADOUT_MAX,
  RACES,
  RARITY_COLORS,
  REGION_ENEMIES,
  ROW,
  ROW_INFO,
  SUBCLASSES,
  buildName,
  chainBetween,
  chainPartners,
  combosWith,
  comboText,
  STATUS_DEFS,
  defaultLoadout,
  isRangedAction,
  learnedActions,
  mapFightScene,
  newActions,
  playerRow,
  rechargeText,
  skillActionArt,
  skillActionInfo,
  skillFacts,
  type BuildIndex,
  type CombatRow,
  type PublicPlayerState,
  type PublicRoomState,
  type SkillFacts,
  type SkillKind,
} from '@tbd/shared';
import { serverNow } from '../clock';
import { artHtml, artUrl, enemyHtml, hasArt, markHtml } from './art';
import { fxReduced } from './combatFx';
import { heroSprite } from './heroSprite';
import { closeHtml, menuTabsHtml } from './menuTabs';
import { escapeHtml } from './itemText';

export interface CombatMenuCallbacks {
  onLoadout: (skills: string[]) => void;
  onRow: (row: CombatRow) => void;
  onBuild: (build: BuildIndex) => void;
  onRename: (build: BuildIndex, name: string) => void;
  /** The menu shows skills that were new. */
  onSeen: () => void;
  onClosed: () => void;
}

type Filter = 'all' | SkillKind;
const FILTERS: Array<[Filter, string]> = [['all', 'Todas'], ['damage', 'Daño'], ['heal', 'Curar'], ['shield', 'Escudo'], ['status', 'Estados']];
const TARGETS: Record<SkillFacts['target'], string> = { enemy: '1 enemigo', enemies: 'Todos', self: 'Tú', weakest: '1 aliado', party: 'Grupo' };
const FULL = 'Quita una primero o arrástrala a un hueco';
const LAST_ONE = 'Lleva al menos una habilidad';
/** A mouse drags after moving this far; a finger on the list holds first, so the list can still scroll. */
const DRAG_PX = 7;
const HOLD_MS = 280;

interface Drag {
  action: string;
  /** Slot it comes from, or -1 from the list. */
  from: number;
  pointerId: number;
  x: number;
  y: number;
  el: HTMLElement;
  ghost: HTMLElement | null;
  hold: number | null;
}

export class CombatMenu {
  private el: HTMLElement | null = null;
  private room: PublicRoomState | null = null;
  private myId: string | null = null;
  private filter: Filter = 'all';
  /** Friend whose skills are open, and the one being read. */
  private friendId: string | null = null;
  private reading: string | null = null;
  private renaming = false;
  /** Skills that were new when the menu was opened. */
  private fresh = new Set<string>();
  private painted = new Map<string, string>();
  private drag: Drag | null = null;
  /** The click that ends a drag is not a tap. */
  private skipClick = false;
  private msgTimer: number | null = null;
  /** Skill under the mouse or the finger: the ones that chain with it light up. */
  private hot: string | null = null;

  constructor(private readonly cb: CombatMenuCallbacks) {}

  public isOpen(): boolean {
    return this.el !== null;
  }

  public show(room: PublicRoomState, myPlayerId: string | null): void {
    if (this.el) return;
    this.filter = 'all';
    this.friendId = this.reading = this.hot = null;
    this.renaming = false;
    this.fresh.clear();
    this.painted.clear();
    const el = document.createElement('div');
    el.id = 'combat-menu-overlay';
    el.className = 'modal-overlay mn-overlay cb-overlay';
    el.innerHTML = `
      <div class="mn cb-screen" role="dialog" aria-modal="true" aria-label="Combate">
        ${menuTabsHtml('combat')}
        ${closeHtml('C')}
        <section class="parch cb-map" aria-label="Tu sitio"><div class="cb-field" data-part="field"></div></section>
        <section class="frame cb-skills" aria-label="Tus habilidades">
          <h2 class="ribbon">Habilidades</h2>
          <div class="cb-filters" data-part="filters"></div>
          <div class="cb-list" data-part="list"></div>
        </section>
        <section class="frame cb-worn" aria-label="Llevas">
          <div class="cb-worn-title"><strong>Llevas</strong><div class="cb-tabs" data-part="tabs"></div></div>
          <div class="cb-slots" data-part="slots"></div>
          <p class="cb-msg" role="status"></p>
        </section>
      </div>`;
    el.addEventListener('click', this.onClick);
    el.addEventListener('pointerdown', this.onDown);
    el.addEventListener('pointerover', (e) => this.light((e.target as HTMLElement).closest<HTMLElement>('[data-tap]')?.dataset.tap ?? null));
    el.addEventListener('pointerleave', (e) => {
      if (e.pointerType === 'mouse') this.light(null);
    });
    el.addEventListener('focusin', (e) => this.light((e.target as HTMLElement).closest<HTMLElement>('[data-tap]')?.dataset.tap ?? null));
    el.addEventListener('contextmenu', (e) => {
      if ((e.target as HTMLElement).closest('[data-drag]')) e.preventDefault();
    });
    el.addEventListener('submit', (e) => {
      e.preventDefault();
      this.saveName();
    });
    el.addEventListener('focusout', (e) => {
      if ((e.target as HTMLElement).matches('.cb-rename input')) this.saveName();
    });
    document.body.appendChild(el);
    window.addEventListener('keydown', this.onKey);
    window.addEventListener('pointermove', this.onMove);
    window.addEventListener('pointerup', this.onUp);
    window.addEventListener('pointercancel', this.onCancel);
    // While dragging with a finger the list must not scroll
    window.addEventListener('touchmove', this.onTouchMove, { passive: false });
    this.el = el;
    this.render(room, myPlayerId);
    el.querySelector<HTMLElement>('[data-close]')?.focus({ preventScroll: true });
  }

  public hide(): void {
    if (!this.el) return;
    if (this.renaming) this.saveName();
    this.endDrag();
    if (this.msgTimer !== null) window.clearTimeout(this.msgTimer);
    this.msgTimer = null;
    window.removeEventListener('keydown', this.onKey);
    window.removeEventListener('pointermove', this.onMove);
    window.removeEventListener('pointerup', this.onUp);
    window.removeEventListener('pointercancel', this.onCancel);
    window.removeEventListener('touchmove', this.onTouchMove);
    this.el.remove();
    this.el = null;
    this.cb.onClosed();
  }

  public render(room: PublicRoomState, myPlayerId: string | null): void {
    if (!this.el) return;
    this.room = room;
    this.myId = myPlayerId;
    const me = this.me();
    if (room.phase !== 'playing' || !me) {
      this.hide();
      return;
    }
    const all = learnedActions(me);
    for (const a of newActions(me)) this.fresh.add(a);
    if (all.some((a) => !me.skillsSeen?.includes(a))) {
      // Marked here too, so it is sent once
      me.skillsSeen = all;
      this.cb.onSeen();
    }
    // A picture being dragged stays under the finger: the screen catches up when it is dropped
    if (this.drag?.ghost) return;
    const worn = defaultLoadout(me);
    this.paint('tabs', this.tabsHtml(me));
    this.paint('slots', this.slotsHtml(me, worn));
    this.paint('filters', this.filtersHtml(me, all));
    this.paint('list', this.listHtml(me, all, worn, room.players));
    this.light(this.hot);
    this.paintField(this.fieldHtml(me, room.players));
  }

  private light(action: string | null): void {
    this.hot = action;
    const linked = action ? chainPartners(action) : [];
    this.el?.querySelectorAll<HTMLElement>('[data-tap]').forEach((b) => b.classList.toggle('linked', linked.includes(b.dataset.tap ?? '')));
  }

  private me(): PublicPlayerState | undefined {
    return this.room?.players.find((p) => p.id === this.myId);
  }

  private redraw(): void {
    if (this.room) this.render(this.room, this.myId);
  }

  /** The state arrives often: what did not change keeps its scroll and its focus. */
  private paint(part: string, html: string): void {
    const box = this.el?.querySelector<HTMLElement>(`[data-part="${part}"]`);
    if (!box || this.painted.get(part) === html) return;
    this.painted.set(part, html);
    const focused = box.contains(document.activeElement) ? (document.activeElement as HTMLElement).dataset.k : undefined;
    const top = box.scrollTop;
    box.innerHTML = html;
    box.scrollTop = top;
    if (focused) [...box.querySelectorAll<HTMLElement>('[data-k]')].find((b) => b.dataset.k === focused)?.focus({ preventScroll: true });
  }

  /** Portraits that changed place walk there. */
  private paintField(html: string): void {
    const at = (): Map<string, DOMRect> => new Map([...(this.el?.querySelectorAll<HTMLElement>('[data-unit]') ?? [])].map((u) => [u.dataset.unit ?? '', u.getBoundingClientRect()]));
    const before = at();
    this.paint('field', html);
    if (fxReduced()) return;
    const after = at();
    this.el?.querySelectorAll<HTMLElement>('[data-unit]').forEach((u) => {
      const a = before.get(u.dataset.unit ?? '');
      const b = after.get(u.dataset.unit ?? '');
      if (!a || !b || (Math.abs(a.x - b.x) < 2 && Math.abs(a.y - b.y) < 2)) return;
      u.animate([{ transform: `translate(${a.x - b.x}px, ${a.y - b.y}px)` }, { transform: 'none' }], { duration: 420, easing: 'ease-in-out' });
    });
  }

  // ---------------------------------------------------------------- html

  private tabsHtml(me: PublicPlayerState): string {
    const now = me.build ?? 0;
    return ([0, 1] as BuildIndex[])
      .map((i) => {
        const name = escapeHtml(buildName(me, i));
        if (i !== now) return `<button type="button" class="wb cb-tab" data-build="${i}" data-k="build${i}" aria-pressed="false" title="Usar este equipo">${name}</button>`;
        if (this.renaming) {
          return `<form class="cb-rename"><input class="hole" maxlength="${BUILD_NAME_MAX}" value="${escapeHtml(me.buildNames?.[i] ?? '')}" placeholder="${i + 1}" aria-label="Nombre del equipo" /></form>`;
        }
        return `<span class="wb gold cb-tab active"><button type="button" data-build="${i}" data-k="build${i}" aria-pressed="true">${name}</button><button type="button" class="cb-pen" data-rename data-k="pen" title="Cambiar el nombre" aria-label="Cambiar el nombre">✏️</button></span>`;
      })
      .join('');
  }

  private pic(action: string, p: PublicPlayerState): string {
    return `<span class="cb-pic hole">${artHtml(skillActionArt(action, p), skillActionInfo(action, p).icon, 'art-node')}</span>`;
  }

  private rarity(action: string, p: PublicPlayerState): string {
    const { rarity } = skillActionInfo(action, p);
    return `style="--rar:${rarity ? RARITY_COLORS[rarity] : '#64748b'}"`;
  }

  /** "💧 45" or "Recarga 5". */
  private cost(action: string, p: PublicPlayerState): string {
    return rechargeText(skillActionInfo(action, p)).replace(' de Maná', '').replace(', 1 vez por combate', ' · 1 vez');
  }

  private slotsHtml(me: PublicPlayerState, worn: string[]): string {
    const slots = Array.from({ length: LOADOUT_MAX }, (_, i) => {
      const action = worn[i];
      if (!action) return `<div class="cb-slot empty" data-slot="${i}"><span class="cb-pic hole"></span>Hueco libre</div>`;
      const name = escapeHtml(skillActionInfo(action, me).name);
      return `<div class="cb-slot" data-slot="${i}" ${this.rarity(action, me)}>
        <button type="button" data-tap="${action}" data-drag="${action}" data-from="${i}" data-k="slot:${action}" title="Quitar ${name}">
          ${this.pic(action, me)}<span class="cb-slot-text"><strong>${name}</strong><span class="cb-cost">${this.cost(action, me)}</span></span>
        </button>
        ${action === 'skill_race' ? '<small>No en duelos</small>' : ''}
      </div>`;
    }).join('');
    return slots + this.chainsHtml(worn, me);
  }

  /** Phase 49: a line that joins the slots of two skills that chain, with the bonus under it. */
  private chainsHtml(worn: string[], me: PublicPlayerState): string {
    return worn
      .flatMap((from, a) => worn.flatMap((to, b) => {
        const chain = chainBetween(from, to);
        if (!chain) return [];
        const [left, right] = [Math.min(a, b), Math.max(a, b)];
        const names = `${skillActionInfo(from, me).name} → ${skillActionInfo(to, me).name}`;
        return [`<div class="cb-chain${worn.slice(left, right + 1).includes('skill_race') ? ' low' : ''}" style="grid-column: ${left + 1} / ${right + 2}; --n: ${right - left + 1}"><i aria-hidden="true"><b>🔗</b></i><span>${escapeHtml(names)}: <strong>${escapeHtml(chain.text)}</strong></span></div>`];
      }))
      .join('');
  }

  /** Phase 49: combos this skill helps to make with the ones equipped by me or by a friend. */
  private combosHtml(action: string, me: PublicPlayerState, players: PublicPlayerState[]): string {
    const others = [me, ...players.filter((p) => p.id !== me.id)].flatMap((owner) => defaultLoadout(owner).map((a) => ({ action: a, owner }))).filter((o) => o.owner.id !== me.id || o.action !== action);
    return combosWith(action, me, others)
      .map(({ combo, partner }) => {
        const how = partner ? `con ${skillActionInfo(partner.action, partner.owner).name}${partner.owner.id === me.id ? '' : ` de ${partner.owner.name}`}` : 'ella sola';
        const say = `${combo.emoji} ${combo.name} (${how}): ${comboText(combo, STATUS_DEFS)}`;
        return `<span class="cb-combo" role="button" style="--c:${combo.color}" data-combo="${escapeHtml(say)}" title="${escapeHtml(say)}" aria-label="Combo ${escapeHtml(combo.name)}, ${escapeHtml(how)}">${combo.emoji}</span>`;
      })
      .join('');
  }

  private filtersHtml(me: PublicPlayerState, all: string[]): string {
    return FILTERS.map(([id, name]) => {
      const n = id === 'all' ? all.length : all.filter((a) => skillFacts(a, me).kinds.includes(id)).length;
      return `<button type="button" class="wb cb-filter${this.filter === id ? ' gold' : ''}" data-filter="${id}" data-k="f:${id}" aria-pressed="${this.filter === id}">${name} <small>${n}</small></button>`;
    }).join('');
  }

  private listHtml(me: PublicPlayerState, all: string[], worn: string[], players: PublicPlayerState[]): string {
    if (all.length === 0) return `<p class="cb-none">Tus primeras habilidades llegan al nivel ${COMBAT_GROUP_UNLOCK.skills}.</p>`;
    const { filter } = this;
    const shown = filter === 'all' ? all : all.filter((a) => skillFacts(a, me).kinds.includes(filter));
    if (shown.length === 0) return '<p class="cb-none">Todavía no tienes habilidades de este tipo.</p>';
    return shown
      .map((action) => {
        const info = skillActionInfo(action, me);
        const facts = skillFacts(action, me);
        const on = worn.includes(action);
        const ranged = isRangedAction(action, me);
        const weaker = playerRow(me) === 'back' && !ranged && facts.kinds.includes('damage');
        return `<button type="button" class="wb cb-card${on ? ' on' : ''}" ${this.rarity(action, me)} data-tap="${action}" data-drag="${action}" data-from="-1" data-k="card:${action}" aria-pressed="${on}">
          ${this.pic(action, me)}
          <span class="cb-card-main">
            <span class="cb-card-top"><strong>${escapeHtml(info.name)}</strong>${on ? '<em class="cb-on">✓ Equipada</em>' : this.fresh.has(action) ? '<em class="cb-new">NUEVA</em>' : ''}</span>
            <span class="cb-text">${escapeHtml(info.text.replace(/\.$/, '').replace(/^\p{L}(?!\d)/u, (c) => c.toUpperCase()))}${info.extra ? `. ${escapeHtml(info.extra.replace(/\.$/, ''))}` : ''}</span>
            <span class="cb-tags"><b class="cb-cost">${this.cost(action, me)}</b><i>${TARGETS[facts.target]}</i>${ranged ? '<i>A distancia</i>' : ''}${weaker ? `<i class="cb-weak">−${Math.round((1 - ROW.backMelee) * 100)}% desde atrás</i>` : ''}${this.combosHtml(action, me, players)}</span>
          </span>
        </button>`;
      })
      .join('');
  }

  private fieldHtml(me: PublicPlayerState, players: PublicPlayerState[]): string {
    const line = (row: CombatRow): string => {
      const mine = playerRow(me) === row;
      const units = players
        .filter((p) => playerRow(p) === row)
        .map((p) => {
          const inside = `${heroSprite(p, 'back')}<span>${p.id === me.id ? 'Tú' : escapeHtml(p.name)}</span>`;
          return p.id === me.id
            ? `<span class="cb-unit me" data-unit="${p.id}">${inside}</span>`
            : `<button type="button" class="cb-unit${p.connected ? '' : ' off'}" data-unit="${p.id}" data-friend="${p.id}" data-k="u:${p.id}" title="Ver las habilidades de ${escapeHtml(p.name)}">${inside}</button>`;
        })
        .join('');
      return `<div class="cb-line${mine ? ' mine' : ''}">
        <button type="button" class="cb-line-btn" data-row="${row}" data-k="row:${row}" aria-pressed="${mine}" aria-label="${ROW_INFO[row].name}. ${ROW_INFO[row].desc}"></button>
        <span class="cb-line-text"><strong>${markHtml(`row_${row}`, ROW_INFO[row].icon)} ${ROW_INFO[row].name}</strong><span>${ROW_INFO[row].desc}</span></span>
        <span class="cb-units">${units}</span>
      </div>`;
    };
    const friend = players.find((p) => p.id === this.friendId && p.id !== me.id);
    return `
      ${this.sceneHtml()}
      <div class="cb-foes" aria-hidden="true">${this.foesHtml()}</div>
      ${line('front')}
      ${line('back')}
      ${friend ? this.friendHtml(friend) : `<p class="cb-tip">Toca una línea para ponerte ahí.${players.length > 1 ? ' Toca a un amigo para ver lo que lleva.' : ''}</p>`}`;
  }

  /** Where the fights of this map happen, behind the two lines. */
  private sceneHtml(): string {
    const scene = this.room ? mapFightScene(this.room.regionId, serverNow()) : null;
    return scene && hasArt(scene.art) ? `<img class="cb-scene" src="${artUrl(scene.art.type, scene.art.id)}" alt="" draggable="false" />` : '';
  }

  /** Three enemies of this map. */
  private foesHtml(): string {
    const names = (REGION_ENEMIES[this.room?.regionId ?? ''] ?? REGION_ENEMIES.valderroble).map((e) => e.name);
    return [0, 1, 2].map((i) => `<i>${enemyHtml(names[i % names.length])}</i>`).join('');
  }

  private friendHtml(p: PublicPlayerState): string {
    const worn = defaultLoadout(p);
    const read = this.reading && worn.includes(this.reading) ? skillActionInfo(this.reading, p) : null;
    return `<div class="parch cb-friend">
      <div class="cb-friend-head"><strong>${escapeHtml(p.name)}</strong><span>${escapeHtml(p.subclass ? SUBCLASSES[p.subclass].name : RACES[p.race ?? 'Human'].name)} · Nivel ${p.level ?? 1}</span><button type="button" class="wb iron" data-friend-close data-k="fc" aria-label="Cerrar">✕</button></div>
      <div class="cb-friend-skills">${worn
        .map((a) => `<button type="button" ${this.rarity(a, p)} data-read="${a}" data-k="r:${a}" aria-pressed="${this.reading === a}">${this.pic(a, p)}<span>${escapeHtml(skillActionInfo(a, p).name)}</span></button>`)
        .join('')}</div>
      <p>${read && this.reading ? `${escapeHtml(read.text)} <b class="cb-cost">${this.cost(this.reading, p)}</b>` : worn.length ? 'Toca una habilidad para leerla.' : 'Todavía no tiene habilidades.'}</p>
    </div>`;
  }

  // ---------------------------------------------------------------- changes

  /** Shows the change at once; the server's answer brings the same. */
  private change(patch: Partial<PublicPlayerState>): void {
    if (!this.room) return;
    this.render({ ...this.room, players: this.room.players.map((p) => (p.id === this.myId ? { ...p, ...patch } : p)) }, this.myId);
  }

  private wear(list: string[]): void {
    const me = this.me();
    if (!me) return;
    this.say('');
    this.cb.onLoadout(list);
    this.change({ loadout: list, loadoutKnown: learnedActions(me) });
  }

  private tap(action: string): void {
    const me = this.me();
    if (!me) return;
    const worn = defaultLoadout(me);
    if (worn.includes(action)) {
      if (worn.length === 1) this.refuse(LAST_ONE);
      else this.wear(worn.filter((a) => a !== action));
    } else if (worn.length >= LOADOUT_MAX) this.refuse(FULL);
    else this.wear([...worn, action]);
  }

  /** A card or a slot dropped on a slot: they change places, or it takes the place. */
  private drop(action: string, slot: number): void {
    const me = this.me();
    if (!me) return;
    const list = defaultLoadout(me);
    const from = list.indexOf(action);
    const old = list[slot];
    if (old === action) return;
    if (from >= 0 && old) list[from] = old;
    else if (from >= 0) list.splice(from, 1);
    if (old) list[slot] = action;
    else list.push(action);
    this.wear(list);
  }

  private say(text: string, info = false): void {
    const box = this.el?.querySelector('.cb-msg');
    if (box) box.textContent = text;
    box?.classList.toggle('info', info);
    if (this.msgTimer !== null) window.clearTimeout(this.msgTimer);
    this.msgTimer = text ? window.setTimeout(() => this.say(''), info ? 7000 : 3500) : null;
  }

  private refuse(text: string): void {
    this.say(text);
    const slots = this.el?.querySelector('.cb-slots');
    if (!fxReduced()) slots?.animate([0, -7, 7, -5, 5, 0].map((x) => ({ transform: `translateX(${x}px)` })), { duration: 320 });
  }

  private saveName(): void {
    const input = this.el?.querySelector<HTMLInputElement>('.cb-rename input');
    const me = this.me();
    if (!this.renaming || !input || !me) return;
    this.renaming = false;
    const build = me.build ?? 0;
    const name = input.value.trim();
    const names: [string, string] = [...(me.buildNames ?? ['', ''])];
    if (names[build] === name) return this.redraw();
    names[build] = name;
    this.cb.onRename(build, name);
    this.change({ buildNames: names });
  }

  private onClick = (e: MouseEvent): void => {
    if (this.skipClick) {
      this.skipClick = false;
      return;
    }
    // The icon sits inside the card: reading it does not equip the skill
    const combo = (e.target as HTMLElement).closest<HTMLElement>('[data-combo]')?.dataset.combo;
    if (combo) return this.say(combo, true);
    const btn = (e.target as HTMLElement).closest<HTMLElement>('button');
    if (!btn) return;
    const d = btn.dataset;
    const me = this.me();
    if (d.close !== undefined) this.hide();
    else if (d.tap) this.tap(d.tap);
    else if (d.filter) {
      this.filter = d.filter as Filter;
      this.redraw();
      this.el?.querySelector('.cb-list')?.scrollTo(0, 0);
    } else if (d.row) {
      if (me && playerRow(me) !== d.row) {
        this.cb.onRow(d.row as CombatRow);
        this.change({ row: d.row as CombatRow });
      }
    } else if (d.build) {
      const build = Number(d.build) as BuildIndex;
      if (me && (me.build ?? 0) !== build) this.cb.onBuild(build);
    } else if (d.rename !== undefined) {
      this.renaming = true;
      this.redraw();
      this.el?.querySelector<HTMLInputElement>('.cb-rename input')?.select();
    } else if (d.friend) {
      this.friendId = this.friendId === d.friend ? null : d.friend;
      this.reading = null;
      this.redraw();
    } else if (d.friendClose !== undefined) {
      this.friendId = null;
      this.redraw();
    } else if (d.read) {
      this.reading = this.reading === d.read ? null : d.read;
      this.redraw();
    }
  };

  private onKey = (e: KeyboardEvent): void => {
    if (e.key !== 'Escape') return;
    if (this.renaming) {
      this.renaming = false;
      this.redraw();
    } else if (this.drag?.ghost) this.onCancel();
    else this.hide();
  };

  // ---------------------------------------------------------------- dragging

  private onDown = (e: PointerEvent): void => {
    this.skipClick = false;
    const el = (e.target as HTMLElement).closest<HTMLElement>('[data-drag]');
    if (!el || e.button !== 0 || this.drag) return;
    const from = Number(el.dataset.from);
    this.drag = { action: el.dataset.drag ?? '', from, pointerId: e.pointerId, x: e.clientX, y: e.clientY, el, ghost: null, hold: null };
    if (e.pointerType !== 'mouse' && from < 0) this.drag.hold = window.setTimeout(() => this.lift(), HOLD_MS);
  };

  private lift(): void {
    const { drag } = this;
    if (!drag || drag.ghost) return;
    if (drag.hold !== null) window.clearTimeout(drag.hold);
    drag.hold = null;
    const ghost = document.createElement('div');
    ghost.className = 'cb-ghost';
    ghost.innerHTML = drag.el.querySelector('.cb-pic')?.outerHTML ?? '';
    document.body.appendChild(ghost);
    drag.ghost = ghost;
    drag.el.classList.add('lifted');
    this.moveGhost(drag.x, drag.y);
  }

  private slotAt(x: number, y: number): HTMLElement | null {
    return document.elementFromPoint(x, y)?.closest<HTMLElement>('.cb-slot') ?? null;
  }

  private moveGhost(x: number, y: number): void {
    if (this.drag?.ghost) this.drag.ghost.style.transform = `translate(${x}px, ${y}px)`;
    const over = this.slotAt(x, y);
    this.el?.querySelectorAll('.cb-slot').forEach((s) => s.classList.toggle('over', s === over));
  }

  private onMove = (e: PointerEvent): void => {
    const { drag } = this;
    if (!drag || e.pointerId !== drag.pointerId) return;
    if (!drag.ghost) {
      if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < DRAG_PX) return;
      // A finger that moves before the hold is scrolling the list
      if (drag.hold !== null) return this.endDrag();
      this.lift();
    }
    this.moveGhost(e.clientX, e.clientY);
  };

  private onUp = (e: PointerEvent): void => {
    const { drag } = this;
    if (!drag || e.pointerId !== drag.pointerId) return;
    const lifted = drag.ghost !== null;
    const slot = lifted ? this.slotAt(e.clientX, e.clientY) : null;
    this.endDrag();
    if (!lifted) return;
    this.skipClick = true;
    // No click comes when it is dropped on something else
    window.setTimeout(() => (this.skipClick = false), 60);
    if (slot) this.drop(drag.action, Number(slot.dataset.slot));
    this.redraw();
  };

  private onCancel = (e?: PointerEvent): void => {
    if (e && e.pointerId !== this.drag?.pointerId) return;
    this.endDrag();
    this.redraw();
  };

  private endDrag(): void {
    const { drag } = this;
    if (!drag) return;
    if (drag.hold !== null) window.clearTimeout(drag.hold);
    drag.ghost?.remove();
    drag.el.classList.remove('lifted');
    this.el?.querySelectorAll('.cb-slot.over').forEach((s) => s.classList.remove('over'));
    this.drag = null;
  }

  private onTouchMove = (e: TouchEvent): void => {
    if (this.drag?.ghost && e.cancelable) e.preventDefault();
  };
}
