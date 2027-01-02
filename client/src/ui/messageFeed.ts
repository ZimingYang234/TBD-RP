// Phase 43: what just happened, bottom left over the game. The server already left out what is only flavour.
import type { FeedKind } from '@tbd/shared';
import { itemHtml } from './art';
import { menuIcon } from './menuTabs';

const MAX_LINES = 3;
const SHOW_MS = 8000;
const FADE_MS = 500;
/** Messages of one kind this close together share a line. */
const GROUP_MS = 1500;
const TICK_MS = 250;
const PART = ' · ';
/** Trusted HTML. */
const ICONS: Record<FeedKind, () => string> = { loot: () => itemHtml('slot_moneda'), reward: () => itemHtml('slot_estrella'), party: () => menuIcon('personaje'), warn: () => '⚠️' };

interface Line {
  kind: FeedKind;
  parts: string[];
  /** Last message added. */
  at: number;
  /** Time left on screen: it only runs while the feed can be seen. */
  left: number;
  el: HTMLElement;
}

/** "+3 Hierro" and "+2 Hierro" become "+5 Hierro"; the same text is not repeated. */
function addPart(parts: string[], part: string): void {
  const more = /^\+(\d+) (.+)$/.exec(part);
  const at = parts.findIndex((p) => (more ? /^\+(\d+) (.+)$/.exec(p)?.[2] === more[2] : p === part));
  if (at < 0) parts.push(part);
  else if (more) parts[at] = `+${parseInt(parts[at].slice(1), 10) + Number(more[1])} ${more[2]}`;
}

export class MessageFeed {
  private readonly el = document.createElement('div');
  private lines: Line[] = [];

  /** `isFight`: the combat screen has its own log; what was won there is read after it. */
  constructor(private readonly isFight: () => boolean) {
    this.el.className = 'feed';
    this.el.setAttribute('role', 'status');
    document.body.appendChild(this.el);
    window.setInterval(() => this.tick(), TICK_MS);
  }

  public add(kind: FeedKind, message: string): void {
    // A refusal of the fight means nothing once it is over
    if (kind === 'warn' && this.isFight()) return;
    const now = Date.now();
    const parts = message.split(PART);
    const repeated = this.lines.find((l) => l.kind === kind && l.parts.join(PART) === message && kind === 'warn');
    let line = repeated ?? this.lines.find((l) => l.kind === kind && now - l.at < GROUP_MS);
    if (!line) {
      line = { kind, parts: [], at: now, left: SHOW_MS, el: document.createElement('div') };
      line.el.className = `feed-line feed-${kind}`;
      this.lines.push(line);
      this.el.appendChild(line.el);
      while (this.lines.length > MAX_LINES) this.lines.shift()!.el.remove();
    }
    for (const part of parts) if (!repeated) addPart(line.parts, part);
    line.at = now;
    line.left = SHOW_MS;
    line.el.classList.remove('out');
    line.el.innerHTML = `<span class="feed-icon" aria-hidden="true">${ICONS[kind]()}</span>`;
    line.el.append(line.parts.join(PART));
    this.tick(0);
  }

  public clear(): void {
    this.lines = [];
    this.el.replaceChildren();
  }

  private tick(ms = TICK_MS): void {
    this.el.hidden = this.isFight();
    if (this.el.hidden || !this.lines.length) return;
    // The hints use the same corner
    const hint = document.querySelector('.hint-card')?.getBoundingClientRect();
    this.el.style.bottom = hint && hint.left < 40 ? `${Math.round(window.innerHeight - hint.top + 10)}px` : '';
    for (const line of this.lines) {
      line.left -= ms;
      line.el.classList.toggle('out', line.left <= FADE_MS);
      if (line.left <= 0) line.el.remove();
    }
    this.lines = this.lines.filter((l) => l.left > 0);
  }
}
