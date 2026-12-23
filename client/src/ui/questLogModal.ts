import {
  COLLECTIBLE_SETS,
  HUNTS,
  ITEMS_BY_ID,
  STORY,
  STORY_ITEMS,
  VILLAGER_REQUESTS,
  enemyArt,
  itemArt,
  mapLabel,
  requestEnd,
  requestLine,
  requestStatus,
  rewardText,
  storyItems,
  storyNow,
  type PublicRoomState,
} from '@tbd/shared';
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
    const side = room.side ?? { active: {}, done: [], found: [], spots: [], sets: {} };
    const taken = VILLAGER_REQUESTS.filter((q) => ['active', 'ready'].includes(requestStatus(q, room))).map((q) => {
      const { goal } = q;
      const ready = requestStatus(q, room) === 'ready';
      const [now, total] = goal.type === 'kill' ? [side.active[q.id] ?? 0, goal.count] : [ready && goal.type !== 'talk' ? 1 : 0, 1];
      // The text says where the enemies and the item are
      const place = ready || goal.type === 'talk' ? requestEnd(q).map : goal.type === 'find' ? goal.map : null;
      const count = goal.type === 'kill' ? `${now}/${total} · ` : '';
      return this.row(ready ? '❗' : '📜', q.title, `${count}${requestLine(q, room)}`, now / total, `${place ? `📍 ${mapLabel(place)} · ` : ''}🪙 ${rewardText(q.reward)}`);
    });
    // Where somebody still has something to ask
    const asking = new Map<string, number>();
    for (const q of VILLAGER_REQUESTS) if (requestStatus(q, room) === 'new') asking.set(q.map, (asking.get(q.map) ?? 0) + 1);
    if (asking.size) taken.push(`<div class="quest-left">❗ Piden ayuda en: ${[...asking].map(([map, n]) => `${escapeHtml(mapLabel(map))} (${n})`).join(', ')}.</div>`);

    const hunts = HUNTS.filter((h) => side.active[h.id] !== undefined || side.done.includes(h.id)).map((h) => {
      const done = side.done.includes(h.id);
      const icon = artHtml(enemyArt(h.name), h.emoji, 'art-lg');
      return this.row(icon, h.name, done ? '✓ Cazado' : h.poster.replace('SE BUSCA: ', ''), done ? 1 : 0, done ? '' : `🪙 ${rewardText(h.reward)} · 📜 Pergamino`);
    });
    if (!hunts.length) hunts.push('<div class="quest-left">Lee el 📋 Tablón de caza en la plaza de la aldea.</div>');

    const sets = Object.entries(side.sets).map(([map, n]) => {
      const set = COLLECTIBLE_SETS[map];
      const done = side.done.includes(set.id);
      const icon = artHtml(itemArt(set.thing.art), set.thing.emoji, 'art-lg');
      return this.row(icon, `${set.name} ${n.found}/${n.total}`, `${mapLabel(map)}. ${done ? '✓ Colección completa' : set.hint}`, n.found / n.total, done ? '' : `🪙 ${rewardText(set.reward)}`);
    });

    const doneCount = VILLAGER_REQUESTS.filter((q) => side.done.includes(q.id)).length;
    const rows: string[] = [];
    if (room.quest) {
      rows.push(this.row('⚔️', room.quest.title, `${room.quest.progress}/${room.quest.target} combates · 🪙 ${room.quest.rewardGold} oro`, room.quest.progress / room.quest.target));
    }
    for (const t of room.boardTasks ?? []) {
      rows.push(this.row('🪧', `Tablón hacia ${t.destination}`, `${t.progress}/${t.target} ${t.kind === 'event' ? 'eventos' : 'combates'}`, t.progress / t.target));
    }
    const part = (title: string, list: string[]): string => (list.length ? `<h3 class="quest-part">${title}</h3>${list.join('')}` : '');
    return [
      part(`Peticiones (${doneCount}/${VILLAGER_REQUESTS.length} hechas)`, taken),
      part('Cazas', hunts),
      part('Colecciones', sets),
      part('Se repiten', rows),
    ].join('');
  }

  /** `icon` is HTML. */
  private row(icon: string, title: string, sub: string, part: number, extra = ''): string {
    return `
      <div class="quest-side">
        <div class="quest-side-icon">${icon}</div>
        <div class="quest-side-body">
          <strong>${escapeHtml(title)}</strong>
          <div class="quest-meta">${escapeHtml(sub)}</div>
          ${extra ? `<div class="quest-meta">${escapeHtml(extra)}</div>` : ''}
          <div class="quest-bar"><div style="width:${Math.round(Math.max(0, Math.min(1, part)) * 100)}%"></div></div>
        </div>
      </div>`;
  }
}
