// Phase 22: "Talentos", the tree of the subclass (3 paths x 3 skills) and the scrolls already learned.
import {
  RARITY_COLORS,
  RARITY_LABELS,
  SUBCLASSES,
  SUBCLASS_MIN_LEVEL,
  TREE_PATHS,
  TREE_SKILLS_BY_ID,
  lockedBy,
  rechargeText,
  skillActionInfo,
  respecCost,
  skillRank,
  skillText,
  talentError,
  talentPointsLeft,
  talentPointsSpent,
  treeOf,
  type PublicPlayerState,
  type PublicRoomState,
  type TreeSkill,
} from '@tbd/shared';
import { itemHtml, skillHtml } from './art';
import { escapeHtml } from './itemText';
import { menuIcon, showPart } from './menuTabs';
import { picText } from './picText';
import { drawWindow, windowHtml, windowLayer } from './window';

export interface TalentModalCallbacks {
  onLearn: (skillId: string) => void;
  onRespec: () => void;
  onClosed: () => void;
}

export class TalentModal {
  private overlayEl: HTMLElement | null = null;
  private open = false;
  private selectedId: string | null = null;
  private confirmRespec = false;
  private last: { room: PublicRoomState; id: string } | null = null;
  private html = '';

  constructor(private readonly callbacks: TalentModalCallbacks) {}

  public isOpen(): boolean {
    return this.open;
  }

  public show(room: PublicRoomState, myPlayerId: string | null): void {
    this.open = true;
    this.confirmRespec = false;
    this.render(room, myPlayerId);
  }

  public hide(): void {
    this.open = false;
    this.html = '';
    this.overlayEl?.remove();
    this.overlayEl = null;
    this.callbacks.onClosed();
  }

  public render(room: PublicRoomState | null, myPlayerId: string | null): void {
    if (!this.open || !room || !myPlayerId) return;
    const me = room.players.find((p) => p.id === myPlayerId);
    if (room.phase !== 'playing' || !me) {
      this.hide();
      return;
    }
    this.last = { room, id: myPlayerId };
    if (!this.overlayEl) {
      this.overlayEl = windowLayer('talent-modal-overlay');
    }

    const tree = treeOf(me.subclass);
    const scrolls = (me.scrolls ?? []).map((id) => TREE_SKILLS_BY_ID[id]).filter(Boolean);
    const known = [...tree, ...scrolls];
    if (!known.some((s) => s.id === this.selectedId)) this.selectedId = known[0]?.id ?? null;
    const selected = known.find((s) => s.id === this.selectedId);
    const points = tree.length > 0 ? talentPointsLeft(me) : 0;
    const spent = talentPointsSpent(me);
    const cost = respecCost(me.level ?? 1);

    let respecHtml = '';
    if (spent > 0) {
      respecHtml =
        cost === 0
          ? `<button type="button" id="talent-respec-btn" class="wb">${this.confirmRespec ? '¿Seguro? Toca otra vez' : 'Reiniciar gratis'}</button>`
          : `<span class="win-sub">Reiniciar: ${cost} monedas en la Tienda o con un Maestro.</span>`;
    }

    const html = windowHtml({
      id: 'talent-title',
      title: 'Talentos',
      sub: `${me.subclass ? escapeHtml(SUBCLASSES[me.subclass].name) : 'Sin subclase'} • Nivel ${me.level ?? 1} • <b class="win-gold">${points} punto${points === 1 ? '' : 's'}</b>`,
      close: 'talent-close-btn',
      cls: 'two tal',
      body: `
        <div class="tal-board win-scroll">
          ${tree.length > 0 ? this.treeHtml(me, tree) : `<div class="tal-empty">${this.emptyText(me)}</div>`}
          ${
            scrolls.length > 0
              ? `<div class="tal-path-title">${itemHtml('scroll_oak')} Pergaminos</div><div class="tal-scrolls">${scrolls.map((s) => this.nodeHtml(me, s)).join('')}</div>`
              : ''
          }
        </div>
        <section class="parch bg-read win-scroll" aria-live="polite">${selected ? this.detailHtml(me, selected) : ''}</section>`,
      foot: respecHtml || '<span class="win-sub">1 punto cada 2 niveles. Solo un Legendario por árbol.</span>',
    });
    // Room updates arrive often: only redraw when something changed
    if (html === this.html) return;
    this.html = html;
    drawWindow(this.overlayEl, html);

    this.overlayEl.querySelectorAll<HTMLButtonElement>('[data-talent]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.selectedId = btn.dataset.talent ?? null;
        this.confirmRespec = false;
        this.rerender();
        showPart(this.overlayEl?.querySelector('.bg-read'));
      });
    });
    this.overlayEl.querySelector('#talent-learn-btn')?.addEventListener('click', () => {
      if (this.selectedId) this.callbacks.onLearn(this.selectedId);
    });
    this.overlayEl.querySelector('#talent-respec-btn')?.addEventListener('click', () => {
      if (this.confirmRespec) this.callbacks.onRespec();
      this.confirmRespec = !this.confirmRespec;
      this.rerender();
    });
    this.overlayEl.querySelector('#talent-close-btn')?.addEventListener('click', () => this.hide());
  }

  private rerender(): void {
    if (this.last) this.render(this.last.room, this.last.id);
  }

  private emptyText(me: PublicPlayerState): string {
    if (!me.subclass) return `Elige tu subclase al nivel ${SUBCLASS_MIN_LEVEL} para abrir su árbol. Tus puntos te esperan.`;
    return `El árbol de ${escapeHtml(SUBCLASSES[me.subclass].name)} llega pronto. Tus puntos te esperan.`;
  }

  private treeHtml(me: PublicPlayerState, tree: TreeSkill[]): string {
    const paths = (me.subclass && TREE_PATHS[me.subclass]) || ['', '', ''];
    return `<div class="tal-grid">${paths
      .map(
        (name, path) => `
        <div class="tal-path">
          <div class="tal-path-title">${escapeHtml(name)}</div>
          ${tree
            .filter((s) => s.path === path)
            .sort((a, b) => a.tier - b.tier)
            .map((s, i, list) => `${i ? `<i class="tal-link${skillRank(me, list[i - 1].id) > 0 ? ' lit' : ''}"></i>` : ''}${this.nodeHtml(me, s)}`)
            .join('')}
        </div>`
      )
      .join('')}</div>`;
  }

  private nodeHtml(me: PublicPlayerState, s: TreeSkill): string {
    const rank = skillRank(me, s.id);
    const lock = s.subclass ? lockedBy(me, s) : null;
    const canLearn = Boolean(s.subclass) && !talentError(me, s);
    const state = rank > 0 ? 'learned' : lock ? 'blocked' : canLearn ? 'open' : 'closed';
    const cls = ['tal-node', state, canLearn ? 'can' : '', s.id === this.selectedId ? 'selected' : ''].filter(Boolean).join(' ');
    const pips = s.subclass ? `<span class="tal-pips">${s.ranks.map((_, i) => (i < rank ? '●' : '○')).join('')}</span>` : '';
    return `<button type="button" class="${cls}" data-talent="${s.id}" style="--rar:${RARITY_COLORS[s.rarity]}">
      ${s.exclusive ? `<span class="tal-excl" title="Exclusivo: solo uno de los dos">${menuIcon('combate')}</span>` : ''}
      <span class="slot">${skillHtml(s)}${lock ? '<em>🚫</em>' : rank === 0 && !canLearn ? '<em>🔒</em>' : ''}</span>
      <span class="tal-name">${escapeHtml(s.name)}</span>
      ${pips}
    </button>`;
  }

  private detailHtml(me: PublicPlayerState, s: TreeSkill): string {
    const rank = skillRank(me, s.id);
    const max = s.ranks.length;
    const error = s.subclass ? talentError(me, s) : null;
    const pair = s.exclusive ? treeOf(s.subclass).find((o) => o.exclusive && o.id !== s.id) : null;
    const next = rank > 0 && rank < max ? `<p class="tal-next">Rango ${rank + 1}: ${escapeHtml(skillText(s, rank + 1))}</p>` : '';
    const action = !s.subclass
      ? '<span class="tal-note">Aprendida de un pergamino.</span>'
      : rank >= max
        ? '<span class="tal-note">Rango máximo.</span>'
        : `<button type="button" id="talent-learn-btn" class="wb gold big" ${error ? 'disabled' : ''}>${rank > 0 ? 'Mejorar' : 'Aprender'} (1 pt)</button>
           ${error ? `<span class="tal-note warn">${escapeHtml(error)}</span>` : ''}`;
    return `
      <div class="slot bg-pic" style="--rar:${RARITY_COLORS[s.rarity]}">${skillHtml(s)}</div>
      <h3>${escapeHtml(s.name)}</h3>
      <div class="bg-kind" style="--rar:${RARITY_COLORS[s.rarity]}">${RARITY_LABELS[s.rarity]}</div>
      <p class="tal-note">${s.subclass ? `Rango ${rank}/${max} · ` : ''}${picText(rechargeText(skillActionInfo(`tree:${s.id}`, me)))}</p>
      <p>${escapeHtml(skillText(s, Math.max(1, rank)))}</p>
      ${s.extra ? `<p class="tal-extra">${itemHtml('slot_estrella')} ${escapeHtml(s.extra)}</p>` : ''}
      ${next}
      ${pair ? `<p class="tal-note">${menuIcon('combate')} Exclusivo con ${escapeHtml(pair.name)}.</p>` : ''}
      <div class="bg-btns">${action}</div>`;
  }
}
