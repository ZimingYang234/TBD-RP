import { ITEMS_BY_ID, STORY, STORY_ITEMS, mapLabel, storyItems, storyNow, itemArt, type PublicRoomState } from '@tbd/shared';
import { artHtml } from './art';
import { escapeHtml } from './itemText';

type Tab = 'main' | 'side';

/** Phase 31: "Misiones": the main story and, in the second tab, everything else the group is doing. */
export class QuestLogModal {
  private el: HTMLElement | null = null;
  private tab: Tab = 'main';
  private html = '';

  constructor(private readonly onClosed: () => void) {}

  public isOpen(): boolean {
    return this.el !== null;
  }

  public show(room: PublicRoomState): void {
    if (!this.el) {
      const el = document.createElement('div');
      el.id = 'quest-log-overlay';
      el.className = 'modal-overlay';
      el.addEventListener('click', (e) => {
        const target = e.target as HTMLElement;
        if (target === el || target.closest('[data-close]')) {
          this.hide();
          return;
        }
        const tab = target.closest<HTMLElement>('[data-tab]')?.dataset.tab as Tab | undefined;
        if (tab && this.room) {
          this.tab = tab;
          this.render(this.room);
        }
      });
      document.body.appendChild(el);
      window.addEventListener('keydown', this.onKey);
      this.el = el;
    }
    this.html = '';
    this.render(room);
  }

  public hide(): void {
    if (!this.el) return;
    window.removeEventListener('keydown', this.onKey);
    this.el.remove();
    this.el = null;
    this.onClosed();
  }

  private room: PublicRoomState | null = null;

  private readonly onKey = (e: KeyboardEvent): void => {
    if (e.key === 'Escape') this.hide();
  };

  public render(room: PublicRoomState): void {
    this.room = room;
    if (!this.el) return;
    const tab = (id: Tab, label: string): string =>
      `<button type="button" role="tab" class="quest-tab${this.tab === id ? ' on' : ''}" aria-selected="${this.tab === id}" data-tab="${id}">${label}</button>`;
    const html = `
      <div class="modal-card quest-log" role="dialog" aria-modal="true" aria-label="Misiones">
        <div class="modal-header">
          <h2 class="modal-title">📜 Misiones</h2>
          <button type="button" class="btn btn-secondary" data-close>Cerrar</button>
        </div>
        <div class="quest-tabs" role="tablist">${tab('main', 'Principal')}${tab('side', 'Secundarias')}</div>
        ${this.tab === 'main' ? this.mainHtml(room) : this.sideHtml(room)}
      </div>`;
    // The room changes often: do not lose the scroll for nothing
    if (html === this.html) return;
    this.html = html;
    const scroll = this.el.querySelector('.quest-log')?.scrollTop ?? 0;
    this.el.innerHTML = html;
    const card = this.el.querySelector('.quest-log');
    if (card) card.scrollTop = scroll;
  }

  private mainHtml(room: PublicRoomState): string {
    const now = storyNow(room);
    const done = room.story?.done ?? [];
    const chapter = now?.chapter ?? STORY[STORY.length - 1];
    const past = STORY.filter((c) => c !== chapter && c.steps.every((s) => done.includes(s.id)));
    const reward = now?.step.reward;
    const gives = [
      `⭐ ${room.story?.xp ?? 0} EXP`,
      reward?.gold ? `🪙 ${reward.gold} oro` : '',
      reward?.item ? `${artHtml(itemArt(reward.item), '🎁')} ${escapeHtml(ITEMS_BY_ID[reward.item]?.name ?? reward.item)}` : '',
    ].filter(Boolean);
    const current = now
      ? `
        <div class="quest-now${now.locked ? ' locked' : ''}">
          <div class="quest-now-step">${escapeHtml(now.step.text)}</div>
          <div class="quest-now-next">${now.locked ? '🔒 Próximamente · ' : now.line !== now.step.text ? `⭐ ${escapeHtml(now.line)} · ` : ''}📍 ${escapeHtml(mapLabel(now.map))}</div>
          <div class="quest-now-reward">Recompensa: ${gives.map((g) => `<span>${g}</span>`).join('')}</div>
        </div>`
      : '<div class="quest-now"><div class="quest-now-step">Has completado la historia, por ahora.</div></div>';
    const finished = chapter.steps.filter((s) => done.includes(s.id));
    const left = chapter.steps.length - finished.length - (now ? 1 : 0);
    const items = storyItems(room.story);
    return `
      ${past.map((c) => `<div class="quest-past">✓ Capítulo ${c.number} · ${escapeHtml(c.title)}</div>`).join('')}
      <div class="quest-chapter">Capítulo ${chapter.number} · ${escapeHtml(chapter.title)}</div>
      ${current}
      ${finished.length ? `<ul class="quest-steps">${finished.map((s) => `<li>✓ ${escapeHtml(s.text)}</li>`).join('')}</ul>` : ''}
      ${left > 0 ? `<div class="quest-left">Quedan ${left} paso${left === 1 ? '' : 's'} más en este capítulo.</div>` : ''}
      ${items
        .map((id) => {
          const def = STORY_ITEMS[id];
          return `<div class="quest-item">${artHtml(itemArt(id), def.emoji, 'art-lg')}<div><strong>${escapeHtml(def.name)}</strong><br>${escapeHtml(def.text)}</div></div>`;
        })
        .join('')}`;
  }

  private sideHtml(room: PublicRoomState): string {
    const rows: string[] = [];
    if (room.quest) {
      rows.push(this.row('⚔️', room.quest.title, `${room.quest.progress}/${room.quest.target} combates · 🪙 ${room.quest.rewardGold} oro`, room.quest.progress / room.quest.target));
    }
    for (const t of room.boardTasks ?? []) {
      rows.push(this.row('🪧', `Tablón hacia ${t.destination}`, `${t.progress}/${t.target} ${t.kind === 'event' ? 'eventos' : 'combates'}`, t.progress / t.target));
    }
    return rows.join('') || '<div class="quest-left">No hay misiones secundarias.</div>';
  }

  private row(icon: string, title: string, sub: string, part: number): string {
    return `
      <div class="quest-side">
        <div class="quest-side-icon">${icon}</div>
        <div class="quest-side-body">
          <strong>${escapeHtml(title)}</strong>
          <div class="quest-meta">${escapeHtml(sub)}</div>
          <div class="quest-bar"><div style="width:${Math.round(Math.max(0, Math.min(1, part)) * 100)}%"></div></div>
        </div>
      </div>`;
  }
}
