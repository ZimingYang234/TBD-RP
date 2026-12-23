// Phase 37: the workbench of Bruno. Materials and equipment on the left, the table in the middle, the recipe book on the right.
import {
  CRAFT,
  ELEMENTS,
  ELEMENT_LIST,
  ENCHANT,
  FORGE_MAX_LEVEL,
  ITEMS_BY_ID,
  MATERIALS,
  MATERIAL_LIST,
  RARITY_COLORS,
  RARITY_LABELS,
  RECIPES,
  SALVAGE_COUNT,
  areaHub,
  canCraftRarity,
  canInfuse,
  craftResult,
  curseLiftCost,
  forgeCap,
  forgeCostFor,
  forgeSuccessFor,
  hasMaterials,
  infuseCost,
  isGemId,
  isGear,
  materialEntries,
  materialsText,
  recipeOf,
  sellPrice,
  sumMaterials,
  traitCount,
  upgradeMaterials,
  REGION_INFO,
  type ElementId,
  type EquipSlot,
  type GemId,
  type ItemDef,
  type MaterialId,
  type Materials,
  type PublicPlayerState,
  type PublicRoomState,
  type Recipe,
} from '@tbd/shared';
import { itemBoxHtml, materialHtml } from './art';
import { ICON_COIN } from './icons';
import { elementHtml, elementText, gearBoxHtml, gemText, modsHtml } from './itemMods';
import { fxReduced } from './combatFx';
import { ForgeFx } from './forgeFx';
import { equippedIn, escapeHtml } from './itemText';
import { starsHtml, statBarsHtml, upgradeBarsHtml } from './statBars';

export interface WorkshopCallbacks {
  onCraft: (mats: Materials) => void;
  onUpgrade: (itemId: string, dust: number) => void;
  onSalvage: (itemId: string) => void;
  onBuyRecipe: (recipeId: string) => void;
  onInfuse: (itemId: string, element: ElementId) => void;
  onSocketGem: (itemId: string, gem: GemId) => void;
  onRemoveGem: (itemId: string, index: number) => void;
  onLiftCurse: (slot: EquipSlot) => void;
  onClosed: () => void;
}

const SLOTS: EquipSlot[] = ['weapon', 'armor', 'amulet'];

/** Phase 38: what to do with the item on the table. */
type Tab = 'upgrade' | 'element' | 'gems';

const resultOf = (r: Recipe): string => craftResult(r.id);

export class WorkshopModal {
  private overlayEl: HTMLElement | null = null;
  private open = false;
  private room: PublicRoomState | null = null;
  private playerId: string | null = null;
  /** On the table: materials to craft with, or one item to improve. */
  private mats: Materials = {};
  private itemId: string | null = null;
  private dust = 0;
  private confirmSalvage = false;
  private tab: Tab = 'upgrade';
  /** Chosen in the other tabs, not done yet. */
  private element: ElementId | null = null;
  private gem: GemId | null = null;
  /** Socket whose gem is about to break. */
  private breaking: number | null = null;
  private message: { ok: boolean; text: string } | null = null;
  private dragging = false;
  /** Phase 40: the hammer is working. The window waits for it with the old numbers. */
  private forging: ForgeFx | null = null;
  /** The next answer flashes. */
  private flash = false;

  constructor(private readonly cb: WorkshopCallbacks) {}

  public isOpen(): boolean {
    return this.open;
  }

  public show(room: PublicRoomState, myPlayerId: string | null): void {
    this.open = true;
    this.mats = {};
    this.itemId = null;
    this.dust = 0;
    this.confirmSalvage = false;
    this.message = null;
    this.render(room, myPlayerId);
  }

  public hide(): void {
    if (!this.open) return;
    this.open = false;
    this.dragging = false;
    this.forging?.stop();
    this.forging = null;
    this.overlayEl?.remove();
    this.overlayEl = null;
    this.cb.onClosed();
  }

  /** Answer of the server to the last button. */
  public setResult(result: { ok: boolean; text: string; itemId?: string }): void {
    if (!this.open) return;
    const def = result.itemId ? ITEMS_BY_ID[result.itemId] : undefined;
    const color = def ? RARITY_COLORS[def.rarity] : undefined;
    this.message = result;
    this.breaking = null;
    if (result.ok) {
      this.element = null;
      this.gem = null;
    }
    if (this.forging) {
      this.forging.answer({ ok: result.ok, itemId: result.itemId, color });
      return;
    }
    this.redraw();
    // Without animations: only a short flash
    const table = this.overlayEl?.querySelector<HTMLElement>('.ws-table');
    if (!table || !this.flash) return;
    this.flash = false;
    table.style.setProperty('--glow', result.ok ? (color ?? '#48b878') : '#e05a47');
    table.classList.add('ws-flash');
  }

  /** The hammer hits until the server answers; then the result shows. */
  private startForge(what: { itemId: string } | { mats: MaterialId[] }): void {
    const table = this.overlayEl?.querySelector<HTMLElement>('.ws-table');
    this.flash = fxReduced();
    if (!table || this.flash) return;
    table.scrollIntoView({ block: 'nearest' });
    this.forging = new ForgeFx(table, what, () => {
      this.forging = null;
      this.redraw();
    });
  }

  public render(room: PublicRoomState | null, myPlayerId: string | null): void {
    if (!this.open || !room || !myPlayerId) return;
    this.room = room;
    this.playerId = myPlayerId;
    if (room.phase !== 'playing' || !this.me()) {
      this.hide();
      return;
    }
    this.redraw();
  }

  private me(): PublicPlayerState | undefined {
    return this.room?.players.find((p) => p.id === this.playerId);
  }

  private worn(me: PublicPlayerState, id: string): EquipSlot | null {
    return SLOTS.find((s) => equippedIn(me, s) === id) ?? null;
  }

  private redraw(): void {
    const me = this.me();
    // A new state must not take the thing out of the hand that drags it
    if (!this.room || !me || this.dragging || this.forging) return;
    // What is on the table can be gone by now
    if (!hasMaterials(me.materials, this.mats)) this.mats = {};
    if (this.itemId && !this.worn(me, this.itemId) && (me.inventory?.[this.itemId] ?? 0) <= 0) {
      this.itemId = null;
      this.confirmSalvage = false;
    }
    this.dust = Math.min(this.dust, me.materials?.polvo ?? 0);

    if (!this.overlayEl) {
      this.overlayEl = document.createElement('div');
      this.overlayEl.id = 'workshop-overlay';
      this.overlayEl.className = 'modal-overlay';
      document.body.appendChild(this.overlayEl);
      this.bind(this.overlayEl);
    }
    const scroll = [...this.overlayEl.querySelectorAll('.ws-col, .modal-card')].map((c) => c.scrollTop);
    this.overlayEl.innerHTML = `
      <div class="modal-card ws-card" role="dialog" aria-modal="true" aria-labelledby="ws-title">
        <div class="modal-header">
          <div>
            <div class="modal-kicker">Herrero Bruno</div>
            <h2 id="ws-title" class="modal-title">Taller</h2>
          </div>
          <span class="gold-badge stat-row-inline">${ICON_COIN} ${me.gold ?? 0} monedas</span>
        </div>
        <div class="ws-grid">
          <section class="ws-col ws-bag" aria-label="Materiales y equipo">${this.bagHtml(me)}</section>
          <section class="ws-col ws-table" aria-label="Mesa de trabajo">${this.itemId ? this.itemHtml(me, this.itemId) : this.craftHtml(me)}</section>
          <section class="ws-col ws-book" aria-label="Libro de recetas">${this.bookHtml(me)}</section>
        </div>
        <div class="modal-footer" style="justify-content: flex-end;">
          <button type="button" class="btn" data-do="close">Cerrar taller</button>
        </div>
      </div>`;
    this.overlayEl.querySelectorAll('.ws-col, .modal-card').forEach((c, i) => (c.scrollTop = scroll[i] ?? 0));
  }

  // ---------------------------------------------------------------- left: materials and equipment

  private bagHtml(me: PublicPlayerState): string {
    const mats = MATERIAL_LIST.filter((m) => (me.materials?.[m.id] ?? 0) > 0);
    const cells = mats
      .map((m) => {
        const left = (me.materials?.[m.id] ?? 0) - (this.mats[m.id] ?? 0);
        return `<button type="button" class="ws-cell${left <= 0 ? ' used' : ''}" draggable="${left > 0}" data-mat="${m.id}" style="--rar:${RARITY_COLORS[m.rarity]}" title="${escapeHtml(`${m.name} (${RARITY_LABELS[m.rarity]}). ${m.where}`)}">
          ${materialHtml(m.id, 'ws-pic')}<span class="ws-count">${left}</span><span class="ws-cell-name">${escapeHtml(m.name)}</span>
        </button>`;
      })
      .join('');
    const gear = [
      ...SLOTS.map((s) => ({ id: equippedIn(me, s), worn: true })),
      ...Object.entries(me.inventory ?? {}).filter(([, n]) => n > 0).map(([id]) => ({ id: id as string | null, worn: false })),
    ].filter((g): g is { id: string; worn: boolean } => Boolean(g.id && isGear(ITEMS_BY_ID[g.id])));
    const rows = gear
      .map(({ id, worn }) => {
        const def = ITEMS_BY_ID[id];
        const level = me.itemUpgrades?.[id] ?? 0;
        return `<button type="button" class="ws-item${this.itemId === id ? ' active' : ''}" draggable="true" data-item="${id}" style="--rar:${RARITY_COLORS[def.rarity]}">
          ${gearBoxHtml(id, me.itemMods?.[id])}<span class="ws-item-name">${escapeHtml(def.name)}${level ? ` ${starsHtml(level)}` : ''}</span>${worn ? '<span class="ws-worn">Puesto</span>' : ''}
        </button>`;
      })
      .join('');
    return `
      <h3>Materiales</h3>
      ${cells ? `<div class="ws-cells">${cells}</div>` : '<p class="ws-note">Aún no tienes. Los sueltan los enemigos, los cofres y los secretos.</p>'}
      <h3>Equipo</h3>
      ${rows || '<p class="ws-note">No tienes equipo.</p>'}`;
  }

  // ---------------------------------------------------------------- middle: the table

  private messageHtml(): string {
    return this.message ? `<p class="ws-message ${this.message.ok ? 'ok' : 'bad'}" role="status">${escapeHtml(this.message.text)}</p>` : '';
  }

  private craftHtml(me: PublicPlayerState): string {
    const placed = materialEntries(this.mats);
    const slots = Array.from({ length: CRAFT.slots }, (_, i) => {
      const at = placed[i];
      if (!at) return '<div class="ws-slot empty" data-drop="mat"><span>Material</span></div>';
      const m = MATERIALS[at[0]];
      return `<div class="ws-slot" data-drop="mat" style="--rar:${RARITY_COLORS[m.rarity]}">
        ${materialHtml(m.id, 'ws-pic')}<span class="ws-count">${at[1]}</span><span class="ws-cell-name">${escapeHtml(m.name)}</span>
        <div class="ws-step"><button type="button" class="btn btn-secondary btn-sm" data-less="${m.id}" aria-label="Quitar 1 ${escapeHtml(m.name)}">−</button><button type="button" class="btn btn-secondary btn-sm" data-more="${m.id}" aria-label="Poner 1 ${escapeHtml(m.name)}">+</button></div>
      </div>`;
    }).join('');
    const ready = sumMaterials(this.mats) >= CRAFT.minToTry;
    const recipe = ready ? recipeOf(this.mats) : null;
    const known = recipe && me.recipes?.includes(recipe.id) ? recipe : null;
    const capped = known && !canCraftRarity(ITEMS_BY_ID[known.id].rarity, this.room?.visitedRegions);
    return `
      <div class="ws-item-slot empty" data-drop="item"><span>Arrastra o toca un objeto para mejorarlo o desguazarlo</span></div>
      <div class="ws-slots">${slots}</div>
      ${
        known
          ? this.previewHtml(me, resultOf(known))
          : ready
            ? '<p class="ws-note">Combinación desconocida. Si no es una receta, pierdes la mitad de los materiales.</p>'
            : '<p class="ws-note">Toca materiales para ponerlos aquí, o una receta de tu libro.</p>'
      }
      ${capped ? '<p class="ws-note">Para fabricar algo épico o mejor hay que visitar un mundo más difícil.</p>' : ''}
      ${this.messageHtml()}
      <div class="ws-actions">
        ${ready && !capped ? '<button type="button" class="btn" data-do="craft">⚒️ Fabricar</button>' : ''}
        ${placed.length ? '<button type="button" class="btn btn-secondary" data-do="clear">Vaciar</button>' : ''}
      </div>`;
  }

  /** What comes out, before crafting it. */
  private previewHtml(me: PublicPlayerState, id: string): string {
    const def = ITEMS_BY_ID[id];
    return `<div class="ws-preview" style="--rar:${RARITY_COLORS[def.rarity]}">
      ${itemBoxHtml(id)}
      <div><div class="modal-kicker">Vas a fabricar</div><strong>${escapeHtml(def.name)}</strong> <span class="ws-rarity">${RARITY_LABELS[def.rarity]}</span>
        ${isGear(def) ? statBarsHtml(def, me, false) : ''}
        <div class="shop-item-desc">${escapeHtml(def.trait ?? def.description)}</div></div>
    </div>`;
  }

  private itemHtml(me: PublicPlayerState, id: string): string {
    const def = ITEMS_BY_ID[id];
    const level = me.itemUpgrades?.[id] ?? 0;
    const mods = me.itemMods?.[id];
    const tabs: Array<[Tab, string]> = [['upgrade', '⬆️ Mejorar'], ...(canInfuse(def.kind) ? [['element', '🔥 Infundir'] as [Tab, string]] : []), ['gems', '💠 Engastar']];
    const tab = tabs.some(([t]) => t === this.tab) ? this.tab : 'upgrade';
    const head = `
      <div class="ws-item-slot" data-drop="item" style="--rar:${RARITY_COLORS[def.rarity]}">
        ${gearBoxHtml(id, mods)}
        <div><strong>${escapeHtml(def.name)}</strong> ${starsHtml(level)}<div class="shop-item-desc">${RARITY_LABELS[def.rarity]}${def.trait ? ` · ${escapeHtml(def.trait)}` : ''}</div>${modsHtml(def, mods)}</div>
        <button type="button" class="btn btn-secondary btn-sm" data-do="take" aria-label="Quitar de la mesa">✕</button>
      </div>
      <div class="ws-tabs">${tabs.map(([t, label]) => `<button type="button" class="btn btn-sm ${t === tab ? '' : 'btn-secondary'}" data-tab="${t}" aria-pressed="${t === tab}">${label}</button>`).join('')}</div>`;
    if (tab === 'element') return head + this.elementTab(me, id, def);
    if (tab === 'gems') return head + this.gemTab(me, id, def);
    return head + this.upgradeTab(me, id, def, level);
  }

  /** Six elements: tap one to see the button. */
  private elementTab(me: PublicPlayerState, id: string, def: ItemDef): string {
    const mods = me.itemMods?.[id];
    const cost = infuseCost(this.room?.visitedRegions);
    const rows = ELEMENT_LIST.map((e) => {
      const has = mods?.element === e.id;
      return `<button type="button" class="ws-element${this.element === e.id ? ' active' : ''}${has ? ' has' : ''}" data-element="${e.id}" style="--el:${e.color}" ${has ? 'disabled' : ''}>
        <span class="ws-element-pic">${elementHtml(e.id)}</span>
        <span class="ws-recipe-text"><strong>${escapeHtml(e.name)}${has ? ' · puesto' : ''}</strong><span>${escapeHtml(elementText(def, e.id, mods))}</span></span>
        <span class="ws-needs">${this.needsHtml(me, e.mats)}</span>
      </button>`;
    }).join('');
    const picked = this.element ? ELEMENTS[this.element] : null;
    const missing = !picked ? '' : !hasMaterials(me.materials, picked.mats) ? `Te falta: ${materialsText(picked.mats)}.` : (me.gold ?? 0) < cost ? `Te faltan ${cost - (me.gold ?? 0)} monedas.` : '';
    return `
      <div class="ws-elements">${rows}</div>
      ${picked && mods?.element ? `<p class="ws-note">${picked.name} sustituye a ${ELEMENTS[mods.element].name}.</p>` : ''}
      ${missing ? `<p class="ws-note">${escapeHtml(missing)}</p>` : ''}
      ${picked ? '' : '<p class="ws-note">Elige un elemento. Cada objeto tiene uno.</p>'}
      ${this.messageHtml()}
      <div class="ws-actions">${picked && !missing ? `<button type="button" class="btn" data-do="infuse">${picked.emoji} Infundir ${picked.name} (${cost})</button>` : ''}</div>`;
  }

  /** Its sockets and my gems. A gem that comes out breaks. */
  private gemTab(me: PublicPlayerState, id: string, def: ItemDef): string {
    const mods = me.itemMods?.[id];
    const count = ENCHANT.sockets[def.rarity];
    if (!count) return `<p class="ws-note">Los objetos comunes no tienen huecos para gemas.</p>${this.messageHtml()}`;
    const gems = mods?.gems ?? [];
    const sockets = Array.from({ length: count }, (_, i) => {
      const g = gems[i];
      if (!g) return '<div class="ws-slot empty"><span>Hueco libre</span></div>';
      return `<button type="button" class="ws-slot ws-gem${this.breaking === i ? ' active' : ''}" data-socket="${i}" style="--rar:${ELEMENTS[MATERIALS[g].gem!].color}">${materialHtml(g, 'ws-pic')}<span class="ws-cell-name">${escapeHtml(MATERIALS[g].name)}</span></button>`;
    }).join('');
    const mine = MATERIAL_LIST.filter((m) => m.gem && (me.materials?.[m.id] ?? 0) > 0);
    const gem = this.gem && (me.materials?.[this.gem] ?? 0) > 0 ? this.gem : null;
    const free = gems.length < count;
    const broken = this.breaking !== null ? gems[this.breaking] : undefined;
    return `
      <div class="ws-slots">${sockets}</div>
      ${
        broken
          ? `<p class="item-curse-warn">¿Sacar ${escapeHtml(MATERIALS[broken].name)}? La gema se rompe.</p>`
          : !free
            ? '<p class="ws-note">Sin huecos. Toca una gema para sacarla.</p>'
            : mine.length
              ? `<div class="ws-cells">${mine.map((m) => `<button type="button" class="ws-cell${gem === m.id ? ' active' : ''}" data-gem="${m.id}" style="--rar:${ELEMENTS[m.gem!].color}">${materialHtml(m.id, 'ws-pic')}<span class="ws-count">${me.materials?.[m.id]}</span><span class="ws-cell-name">${escapeHtml(m.name)}</span></button>`).join('')}</div>`
              : '<p class="ws-note">No tienes gemas. Las sueltan jefes y capitanes, y a veces salen al desguazar objetos épicos.</p>'
      }
      ${gem && free && !broken ? `<p class="ws-odds">${escapeHtml(gemText(def, gem, mods))}</p>` : ''}
      ${this.messageHtml()}
      <div class="ws-actions">
        ${broken ? '<button type="button" class="btn btn-danger" data-do="gem-out">Sí, sacarla</button><button type="button" class="btn btn-secondary" data-do="gem-keep">Cancelar</button>' : gem && free ? `<button type="button" class="btn" data-do="gem-in">💠 Engastar ${escapeHtml(MATERIALS[gem].name)}</button>` : ''}
      </div>`;
  }

  private upgradeTab(me: PublicPlayerState, id: string, def: ItemDef, level: number): string {
    const cap = forgeCap(this.room?.visitedRegions);
    const slot = this.worn(me, id);
    const cursed = slot && def.rarity === 'maldita' && !(me.cursesLifted ?? []).includes(id);
    const gold = me.gold ?? 0;
    let upgrade = '';
    let button = '';
    if (level < cap) {
      const need = upgradeMaterials(def.rarity, level + 1);
      const cost = forgeCostFor(def.rarity, level + 1, me.subclass);
      const bruno = me.brunoUpgrades ?? 0;
      const base = forgeSuccessFor(level, me.subclass, bruno);
      const dustOwned = Math.min(CRAFT.dustMax, me.materials?.polvo ?? 0, Math.ceil((100 - base) / CRAFT.dustBonus));
      const dust = Math.min(this.dust, dustOwned);
      const cells = materialEntries(need)
        .map(([m, n]) => {
          const have = me.materials?.[m] ?? 0;
          return `<div class="ws-slot need${have < n ? ' missing' : ''}" style="--rar:${RARITY_COLORS[MATERIALS[m].rarity]}">${materialHtml(m, 'ws-pic')}<span class="ws-count">${have}/${n}</span><span class="ws-cell-name">${escapeHtml(MATERIALS[m].name)}</span></div>`;
        })
        .join('');
      const missing = !hasMaterials(me.materials, need) ? 'Te faltan materiales.' : gold < cost ? `Te faltan ${cost - gold} monedas.` : '';
      upgrade = `
        <div class="ws-next">${starsHtml(level)} → ${starsHtml(level + 1)}</div>
        ${upgradeBarsHtml(def, me, level)}
        ${traitCount(level + 1) > traitCount(level) ? '<p class="ws-note">✦ Este nivel da un rasgo al azar.</p>' : ''}
        <div class="ws-slots">${cells}</div>
        ${
          dustOwned > 0
            ? `<div class="ws-dust">${materialHtml('polvo', 'ws-pic-s')} Polvo de estrella: +${CRAFT.dustBonus}% cada uno
                <span class="ws-step">${Array.from({ length: dustOwned + 1 }, (_, n) => `<button type="button" class="btn btn-sm ${n === dust ? '' : 'btn-secondary'}" data-dust="${n}">${n}</button>`).join('')}</span></div>`
            : ''
        }
        <p class="ws-odds">Éxito <strong>${forgeSuccessFor(level, me.subclass, bruno, dust)}%</strong>${bruno > 0 ? ` · Amistad con Bruno +${Math.min(CRAFT.brunoMax, bruno * CRAFT.brunoBonus)}%` : ''}</p>
        ${missing ? `<p class="ws-note">${missing}</p>` : forgeSuccessFor(level, me.subclass, bruno, dust) < 100 ? '<p class="ws-note">Si falla, pierdes el oro y los materiales. El objeto se queda igual.</p>' : ''}`;
      button = missing ? '' : `<button type="button" class="btn" data-do="upgrade">⬆️ Mejorar (${cost})</button>`;
    } else {
      upgrade = `${statBarsHtml(def, me)}
        <p class="ws-note">${level >= FORGE_MAX_LEVEL ? 'Mejora máxima alcanzada.' : `Límite actual: nivel ${cap} de ${FORGE_MAX_LEVEL}. Visita un mundo más difícil para subir más.`}</p>`;
    }
    const [min, max] = SALVAGE_COUNT[def.rarity];
    const coins = Math.floor(sellPrice(def.rarity) * CRAFT.salvageGold);
    const curse = curseLiftCost(me.level ?? 1);
    return `
      ${upgrade}
      ${
        this.confirmSalvage
          ? `<p class="item-curse-warn">¿Desguazar ${escapeHtml(def.name)}? El objeto desaparece. Te da ${min}-${max} materiales${def.rarity === 'legendario' ? ', 1 Polvo de estrella' : ''} y ${coins} monedas.</p>`
          : ''
      }
      ${this.messageHtml()}
      <div class="ws-actions">
        ${this.confirmSalvage ? '' : button}
        ${
          slot
            ? ''
            : this.confirmSalvage
              ? '<button type="button" class="btn btn-danger" data-do="salvage-yes">Sí, desguazar</button><button type="button" class="btn btn-secondary" data-do="salvage-no">Cancelar</button>'
              : '<button type="button" class="btn btn-secondary" data-do="salvage">🔧 Desguazar</button>'
        }
        ${cursed ? `<button type="button" class="btn btn-secondary" data-do="curse" ${gold < curse ? 'disabled' : ''}>Romper maldición (${curse})</button>` : ''}
      </div>
      ${slot ? '<p class="ws-note">Para desguazarlo, quítatelo antes.</p>' : ''}`;
  }

  // ---------------------------------------------------------------- right: the recipe book

  private bookHtml(me: PublicPlayerState): string {
    const known = new Set(me.recipes ?? []);
    const visited = new Set((this.room?.visitedRegions ?? []).map(areaHub));
    const part = (title: string, list: Recipe[]): string => {
      if (list.length === 0) return '';
      const mine = list.filter((r) => known.has(r.id));
      return `<h3>${escapeHtml(title)} <small>${mine.length}/${list.length}</small></h3>${[...mine, ...list.filter((r) => !known.has(r.id))].map((r) => this.recipeHtml(me, r, known.has(r.id))).join('')}`;
    };
    const worlds = [...new Set(RECIPES.map((r) => r.world))].filter(Boolean);
    const secret = RECIPES.filter((r) => !r.world);
    const found = secret.filter((r) => known.has(r.id));
    return `${worlds
      .map((w) => part(REGION_INFO[w]?.short ?? REGION_INFO[w]?.name ?? w, RECIPES.filter((r) => r.world === w && (visited.has(w) || known.has(r.id)))))
      .join('')}
      <h3>Secretas <small>${found.length}/${secret.length}</small></h3>
      ${found.map((r) => this.recipeHtml(me, r, true)).join('')}
      ${found.length < secret.length ? '<p class="ws-note">Nadie vende estos planos. Prueba combinaciones en la mesa.</p>' : ''}`;
  }

  private recipeHtml(me: PublicPlayerState, r: Recipe, known: boolean): string {
    const id = resultOf(r);
    const def = ITEMS_BY_ID[id];
    const color = RARITY_COLORS[def.rarity];
    if (!known) {
      const price = CRAFT.planPrice[def.rarity];
      return `<div class="ws-recipe locked" style="--rar:${color}">
        ${itemBoxHtml(id)}
        <div class="ws-recipe-text"><strong>${escapeHtml(def.name)}</strong><span>📘 ${escapeHtml(r.where)}</span></div>
        ${r.source.type === 'bruno' ? `<button type="button" class="btn btn-sm" data-buy="${r.id}" ${(me.gold ?? 0) < price ? 'disabled' : ''}>${price} monedas</button>` : ''}
      </div>`;
    }
    const can = hasMaterials(me.materials, r.mats);
    return `<button type="button" class="ws-recipe${can ? ' can' : ''}" data-recipe="${r.id}" style="--rar:${color}" title="${escapeHtml(def.trait ?? def.description)}">
      ${itemBoxHtml(id)}
      <span class="ws-recipe-text"><strong>${escapeHtml(def.name)}</strong><span class="ws-needs">${this.needsHtml(me, r.mats)}</span></span>
    </button>`;
  }

  private needsHtml(me: PublicPlayerState, mats: Materials): string {
    return materialEntries(mats)
      .map(([m, n]) => `<span class="${(me.materials?.[m] ?? 0) < n ? 'missing' : ''}" title="${escapeHtml(MATERIALS[m].name)}">${materialHtml(m, 'ws-pic-s')}${n}</span>`)
      .join('');
  }

  // ---------------------------------------------------------------- actions

  private putMaterial(id: MaterialId): void {
    const me = this.me();
    if (!me) return;
    // Phase 38: a gem goes in the item of the table
    if (isGemId(id)) {
      this.message = this.itemId ? null : { ok: false, text: 'Las gemas se engastan: pon antes un objeto en la mesa.' };
      if (this.itemId) this.pickGem(id);
      else this.redraw();
      return;
    }
    this.itemId = null;
    this.confirmSalvage = false;
    this.message = null;
    const now = this.mats[id] ?? 0;
    if (!now && materialEntries(this.mats).length >= CRAFT.slots) this.message = { ok: false, text: 'La mesa está llena. Quita un material antes.' };
    else if (now < Math.min(CRAFT.maxPerSlot, me.materials?.[id] ?? 0)) this.mats[id] = now + 1;
    this.redraw();
  }

  private pickGem(id: GemId): void {
    this.tab = 'gems';
    this.gem = id;
    this.breaking = null;
    this.message = null;
    this.redraw();
    this.toTable();
  }

  private putItem(id: string): void {
    this.itemId = id;
    this.element = null;
    this.gem = null;
    this.breaking = null;
    this.mats = {};
    this.dust = 0;
    this.confirmSalvage = false;
    this.message = null;
    this.redraw();
    this.toTable();
  }

  /** On a phone the table is above the lists. */
  private toTable(): void {
    this.overlayEl?.querySelector('.ws-card')?.scrollTo({ top: 0 });
  }

  private putRecipe(id: string): void {
    const me = this.me();
    const recipe = RECIPES.find((r) => r.id === id);
    if (!me || !recipe) return;
    this.itemId = null;
    this.confirmSalvage = false;
    const missing = Object.fromEntries(materialEntries(recipe.mats).map(([m, n]) => [m, Math.max(0, n - (me.materials?.[m] ?? 0))])) as Materials;
    if (sumMaterials(missing) > 0) {
      this.mats = {};
      this.message = { ok: false, text: `Para ${ITEMS_BY_ID[recipe.id].name} te falta: ${materialsText(missing)}.` };
    } else {
      this.mats = { ...recipe.mats };
      this.message = null;
    }
    this.redraw();
    this.toTable();
  }

  private act(what: string): void {
    const me = this.me();
    const id = this.itemId;
    if (!me) return;
    this.message = null;
    if (what === 'close') return this.hide();
    if (what === 'craft') {
      // The server takes them: a known recipe stays on the table for one more
      this.startForge({ mats: materialEntries(this.mats).map(([m]) => m) });
      this.cb.onCraft({ ...this.mats });
      return;
    }
    if (what === 'clear') this.mats = {};
    if (what === 'take') this.itemId = null;
    if (what === 'salvage') this.confirmSalvage = true;
    if (what === 'salvage-no') this.confirmSalvage = false;
    if (id && what === 'upgrade') {
      this.startForge({ itemId: id });
      return this.cb.onUpgrade(id, this.dust);
    }
    if (id && what === 'salvage-yes') {
      this.confirmSalvage = false;
      return this.cb.onSalvage(id);
    }
    if (id && what === 'infuse' && this.element) return this.cb.onInfuse(id, this.element);
    if (id && what === 'gem-in' && this.gem) return this.cb.onSocketGem(id, this.gem);
    if (id && what === 'gem-out' && this.breaking !== null) return this.cb.onRemoveGem(id, this.breaking);
    if (what === 'gem-keep') this.breaking = null;
    if (id && what === 'curse') {
      const slot = this.worn(me, id);
      if (slot) this.cb.onLiftCurse(slot);
      return;
    }
    this.redraw();
  }

  /** One listener for the whole window: its content is drawn again after every change. */
  private bind(el: HTMLElement): void {
    el.addEventListener('click', (e) => {
      const btn = e.target instanceof Element ? e.target.closest<HTMLElement>('button') : null;
      if (!btn) return;
      const d = btn.dataset;
      if (this.forging && d.do !== 'close') return;
      if (d.do) this.act(d.do);
      else if (d.mat) this.putMaterial(d.mat as MaterialId);
      else if (d.more) this.putMaterial(d.more as MaterialId);
      else if (d.less) {
        const id = d.less as MaterialId;
        const left = (this.mats[id] ?? 0) - 1;
        if (left > 0) this.mats[id] = left;
        else delete this.mats[id];
        this.message = null;
        this.redraw();
      } else if (d.item) this.putItem(d.item);
      else if (d.recipe) this.putRecipe(d.recipe);
      else if (d.gem) this.pickGem(d.gem as GemId);
      else if (d.tab || d.element || d.socket) {
        if (d.tab) this.tab = d.tab as Tab;
        this.element = (d.element as ElementId | undefined) ?? null;
        this.breaking = d.socket ? Number(d.socket) : null;
        this.confirmSalvage = false;
        this.message = null;
        this.redraw();
      }
      else if (d.buy) this.cb.onBuyRecipe(d.buy);
      else if (d.dust) {
        this.dust = Number(d.dust);
        this.redraw();
      }
    });
    // Drag and drop with the mouse; touch screens tap
    let held: { mat?: string; item?: string } | null = null;
    el.addEventListener('dragstart', (e) => {
      const from = e.target instanceof Element ? e.target.closest<HTMLElement>('[data-mat], [data-item]') : null;
      if (!from || this.forging) return;
      held = { mat: from.dataset.mat, item: from.dataset.item };
      this.dragging = true;
      e.dataTransfer?.setData('text/plain', held.mat ?? held.item ?? '');
      el.querySelector('.ws-table')?.classList.add('dropping');
    });
    el.addEventListener('dragover', (e) => {
      if (held && e.target instanceof Element && e.target.closest('.ws-table')) e.preventDefault();
    });
    el.addEventListener('drop', (e) => {
      const onTable = e.target instanceof Element && e.target.closest('.ws-table');
      const what = held;
      if (!onTable || !what) return;
      e.preventDefault();
      held = null;
      this.dragging = false;
      if (what.mat) this.putMaterial(what.mat as MaterialId);
      else if (what.item) this.putItem(what.item);
    });
    el.addEventListener('dragend', () => {
      held = null;
      this.dragging = false;
      this.redraw();
    });
  }
}
