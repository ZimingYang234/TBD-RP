// Phase 39: the quests over the game, top right. It only shows what the server says.
import { mapLabel, type PublicRoomState } from '@tbd/shared';
import { StepMap, wayTo, type Point } from '../questTargets';
import { escapeHtml } from './itemText';
import { objectiveDone, trackedQuests, type QuestObjective, type TrackedQuest } from './questList';

const HIDDEN_KEY = 'tbd_tracker_hidden';
const TICK_MS = 250;
/** A finished objective stays this long with its check, and then fades out. */
const DONE_MS = 2000;
const FADE_MS = 400;

export interface QuestTrackerOptions {
  getRoom: () => PublicRoomState | null;
  getMyId: () => string | null;
  /** A fight, the big map or a full-screen window is open. */
  isBlocked: () => boolean;
  /** Where the players are on the screen. */
  playerSpots: () => Point[];
  /** A quest was pressed. */
  onOpen: (questId: string) => void;
  /** An objective whose end has no notice of its own (a request is ready, a key piece...). */
  onObjectiveDone: (text: string) => void;
}

interface Row {
  quest: TrackedQuest;
  el: HTMLElement;
  /** Finished: when it leaves. */
  until?: number;
}

export class QuestTracker {
  private el: HTMLElement | null = null;
  private timer: number | null = null;
  private hidden = this.loadHidden();
  private readonly rows = new Map<string, Row>();
  private roomCode = '';
  private readonly walk = new StepMap();

  constructor(private readonly opts: QuestTrackerOptions) {}

  public mount(host: HTMLElement): void {
    this.unmount();
    const el = document.createElement('div');
    el.className = 'tracker';
    el.setAttribute('aria-label', 'Misiones en curso');
    el.addEventListener('click', (e) => {
      const id = (e.target as HTMLElement).closest<HTMLElement>('[data-quest]')?.dataset.quest;
      if (id) this.opts.onOpen(id);
    });
    host.appendChild(el);
    this.el = el;
    this.timer = window.setInterval(() => this.tick(), TICK_MS);
    this.tick();
  }

  public unmount(): void {
    if (this.timer !== null) window.clearInterval(this.timer);
    this.timer = null;
    this.el?.remove();
    this.el = null;
    this.rows.clear();
    this.roomCode = '';
  }

  public isHidden(): boolean {
    return this.hidden;
  }

  public toggle(): void {
    this.hidden = !this.hidden;
    try {
      localStorage.setItem(HIDDEN_KEY, this.hidden ? '1' : '0');
    } catch {
      // storage blocked: only for this session
    }
    this.tick();
  }

  private loadHidden(): boolean {
    try {
      return localStorage.getItem(HIDDEN_KEY) === '1';
    } catch {
      return false;
    }
  }

  private tick(): void {
    const room = this.opts.getRoom();
    if (!this.el || !room || document.hidden) return;
    const blocked = this.opts.isBlocked();
    this.el.hidden = blocked || this.hidden;
    // What changed during a fight is shown after it
    if (blocked) return;
    if (this.roomCode !== room.code) {
      this.roomCode = room.code;
      this.rows.clear();
      this.el.replaceChildren();
    }
    this.sync(room);
    this.places(room);
    this.fade();
  }

  private sync(room: PublicRoomState): void {
    const now = Date.now();
    const quests = trackedQuests(room);
    const wanted = new Set(quests.map((q) => q.objective.key));
    for (const [key, row] of this.rows) {
      if (row.until !== undefined) {
        if (now < row.until) continue;
      } else if (wanted.has(key)) continue;
      else if (objectiveDone(key, room)) {
        this.finish(row, now);
        continue;
      }
      row.el.remove();
      this.rows.delete(key);
    }
    let at: Element | null = this.el!.firstElementChild;
    for (const quest of quests) {
      const { key } = quest.objective;
      let row = this.rows.get(key);
      // The finished objective of this quest first: the next one comes when it has gone
      const old = [...this.rows.values()].find((r) => r.until !== undefined && r.quest.id === quest.id);
      if (old) row = old;
      else if (!row) {
        row = { quest, el: this.create(quest) };
        this.rows.set(key, row);
      } else this.count(row, quest);
      if (row.el === at) at = at.nextElementSibling;
      else this.el!.insertBefore(row.el, at);
    }
  }

  private create({ id, icon, name, objective: o }: TrackedQuest): HTMLElement {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'tracker-quest';
    el.dataset.quest = id;
    el.innerHTML = `
      <span class="tracker-name">${icon === '❗' ? '❗ ' : ''}${escapeHtml(name)}</span>
      <span class="tracker-line"><span class="tracker-box">☐</span><span>${escapeHtml(o.text)}${o.total !== undefined ? ` <span class="tracker-count">${o.now ?? 0}/${o.total}</span>` : ''}</span></span>
      <span class="tracker-place"></span>`;
    return el;
  }

  /** A counter that goes up flashes. */
  private count(row: Row, quest: TrackedQuest): void {
    const before = row.quest.objective.now ?? 0;
    row.quest = quest;
    const { now = 0, total } = quest.objective;
    if (now === before) return;
    this.setCount(row.el, now, total, now > before);
  }

  private setCount(el: HTMLElement, now: number, total: number | undefined, up: boolean): void {
    const old = el.querySelector('.tracker-count');
    if (!old || total === undefined) return;
    // A new element starts the animation again
    const next = old.cloneNode() as HTMLElement;
    next.textContent = `${now}/${total}`;
    next.classList.toggle('up', up);
    old.replaceWith(next);
  }

  private finish(row: Row, now: number): void {
    const { name, objective } = row.quest;
    const { key, text, total } = objective;
    row.until = now + DONE_MS + FADE_MS;
    if (total !== undefined && !key.startsWith('piece:')) this.setCount(row.el, total, total, true);
    row.el.querySelector('.tracker-box')!.textContent = '☑';
    row.el.querySelector('.tracker-place')!.textContent = '';
    row.el.classList.add('done');
    // The rest finish the whole quest or a step of the story, and the server sends a notice
    const request = key.startsWith('goal:') && !objectiveDone(`back:${key.slice('goal:'.length)}`, this.opts.getRoom()!) && !/^goal:(hud|board):/.test(key);
    if (key.startsWith('piece:')) this.opts.onObjectiveDone(text.replace(/\. Fragmentos$/, ''));
    else if (request) this.opts.onObjectiveDone(`${name} · ${text}${total === undefined ? '' : ` ${total}/${total}`}`);
  }

  /** "Aquí · 12 casillas", or the other map and how far the way to it is. */
  private places(room: PublicRoomState): void {
    const me = room.players.find((p) => p.id === this.opts.getMyId());
    for (const { quest, el, until } of this.rows.values()) {
      if (until !== undefined) continue;
      const text = me ? this.place(room, quest.objective, me) : '';
      const line = el.querySelector('.tracker-place')!;
      if (line.textContent !== text) line.textContent = text;
    }
  }

  private place(room: PublicRoomState, o: QuestObjective, me: Point): string {
    if (!o.map) return '';
    const here = o.map === room.regionId;
    const way = here ? null : wayTo(room.map, o.map);
    const steps = this.walk.steps(room.map, here ? (o.at ?? []) : way ? [way] : [], me);
    const name = here ? 'Aquí' : mapLabel(o.map);
    return steps === null || (here && steps <= 1) ? name : `${name} · ${steps} casilla${steps === 1 ? '' : 's'}`;
  }

  /** Somebody walks under the text: let them be seen. */
  private fade(): void {
    if (this.hidden || !this.el) return;
    const { left, right, top, bottom } = this.el.getBoundingClientRect();
    const under = this.opts.playerSpots().some((p) => p.x >= left && p.x <= right && p.y >= top && p.y <= bottom);
    this.el.classList.toggle('under', under);
    // The name and the rule of a new map need the room for a moment
    this.el.classList.toggle('away', document.querySelector('.map-banner-dom') !== null);
  }
}
