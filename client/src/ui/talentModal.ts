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
import { skillHtml } from './art';
import { escapeHtml } from './itemText';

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
      const el = document.createElement('div');
      el.id = 'talent-modal-overlay';
      el.className = 'modal-overlay';
      document.body.appendChild(el);
      this.overlayEl = el;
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
          ? `<button type="button" id="talent-respec-btn" class="btn btn-secondary">${this.confirmRespec ? '¿Seguro? Toca otra vez' : 'Reiniciar gratis'}</button>`
          : `<span class="tal-note">Reiniciar: ${cost} monedas en la Tienda o con un Maestro.</span>`;
    }

    const html = `
      <div class="modal-card tutorial-modal-card tal-card" role="dialog" aria-modal="true" aria-labelledby="talent-title">
        <div class="modal-header">
          <div>
            <div class="modal-kicker">${me.subclass ? escapeHtml(SUBCLASSES[me.subclass].name) : 'Sin subclase'} • Nivel ${me.level ?? 1}</div>
            <h2 id="talent-title" class="modal-title">Talentos</h2>
          </div>
          <span class="gold-badge">${points} punto${points === 1 ? '' : 's'}</span>
        </div>
        <div class="tal-scroll">
          ${tree.length > 0 ? this.treeHtml(me, tree) : `<div class="tal-empty">${this.emptyText(me)}</div>`}
          ${
            scrolls.length > 0
              ? `<div class="tal-path-title">📜 Pergaminos</div><div class="tal-scrolls">${scrolls.map((s) => this.nodeHtml(me, s)).join('')}</div>`
              : ''
          }
        </div>
        ${selected ? this.detailHtml(me, selected) : ''}
        <div class="modal-footer tal-footer">
          ${respecHtml || '<span class="tal-note">1 punto cada 2 niveles. Solo un Legendario por árbol.</span>'}
          <button type="button" id="talent-close-btn" class="btn">Cerrar</button>
        </div>
      </div>`;
    // Room updates arrive often: only redraw when something changed
    if (html === this.html) return;
    this.html = html;
    const scroll = this.overlayEl.querySelector('.tal-scroll')?.scrollTop ?? 0;
    this.overlayEl.innerHTML = html;
    const scrollEl = this.overlayEl.querySelector('.tal-scroll');
    if (scrollEl) scrollEl.scrollTop = scroll;

    this.overlayEl.querySelectorAll<HTMLButtonElement>('[data-talent]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.selectedId = btn.dataset.talent ?? null;
        this.confirmRespec = false;
        this.rerender();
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
            .map((s) => this.nodeHtml(me, s))
            .join('<div class="tal-link" aria-hidden="true"></div>')}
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
      ${s.exclusive ? '<span class="tal-excl" title="Exclusivo: solo uno de los dos">⚔️</span>' : ''}
      <span class="tal-emoji">${lock ? '🚫' : rank === 0 && !canLearn ? '🔒' : skillHtml(s, 'art-node')}</span>
      <span class="tal-name">${escapeHtml(s.name)}</span>
      ${pips}
    </button>`;
  }

  private detailHtml(me: PublicPlayerState, s: TreeSkill): string {
    const rank = skillRank(me, s.id);
    const max = s.ranks.length;
    const color = RARITY_COLORS[s.rarity];
    const error = s.subclass ? talentError(me, s) : null;
    const pair = s.exclusive ? treeOf(s.subclass).find((o) => o.exclusive && o.id !== s.id) : null;
    const next = rank > 0 && rank < max ? `<div class="tal-next">Rango ${rank + 1}: ${escapeHtml(skillText(s, rank + 1))}</div>` : '';
    const action = !s.subclass
      ? '<span class="tal-note">Aprendida de un pergamino.</span>'
      : rank >= max
        ? '<span class="tal-note">Rango máximo.</span>'
        : `<button type="button" id="talent-learn-btn" class="btn" ${error ? 'disabled' : ''}>${rank > 0 ? 'Mejorar' : 'Aprender'} (1 pt)</button>
           ${error ? `<span class="tal-note warn">${escapeHtml(error)}</span>` : ''}`;
    return `
      <div class="tal-detail" style="border-left-color:${color}">
        <div class="tal-detail-head">
          <strong>${skillHtml(s)} ${escapeHtml(s.name)}</strong>
          <span class="shop-cat-pill" style="color:${color}; border-color:${color}55">${RARITY_LABELS[s.rarity]}</span>
          <span class="tal-note">${s.subclass ? `Rango ${rank}/${max} · ` : ''}${rechargeText(skillActionInfo(`tree:${s.id}`, me))}</span>
        </div>
        <div>${escapeHtml(skillText(s, Math.max(1, rank)))}</div>
        ${s.extra ? `<div class="tal-extra">✨ ${escapeHtml(s.extra)}</div>` : ''}
        ${next}
        ${pair ? `<div class="tal-note">⚔️ Exclusivo con ${escapeHtml(pair.name)}.</div>` : ''}
        <div class="tal-detail-foot">${action}</div>
      </div>`;
  }
}
