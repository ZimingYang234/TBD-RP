import { CHAPTER_CARD_MS } from '@tbd/shared';
import { fxReduced } from './combatFx';

/** Phase 31: full-screen title card of a chapter. It closes by itself; a tap closes it sooner. */
export class ChapterCard {
  private el: HTMLElement | null = null;
  private timer: number | null = null;

  constructor(private readonly onClosed: () => void) {}

  public isOpen(): boolean {
    return this.el !== null;
  }

  public show(chapter: { number: number; title: string; teaser: string }): void {
    this.hide();
    const el = document.createElement('div');
    el.className = `chapter-card${fxReduced() ? ' chapter-card-static' : ''}`;
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-label', `Capítulo ${chapter.number}: ${chapter.title}`);
    for (const [cls, text] of [
      ['chapter-number', `Capítulo ${chapter.number}`],
      ['chapter-title', chapter.title],
      ['chapter-teaser', chapter.teaser],
    ]) {
      const line = document.createElement('div');
      line.className = cls;
      line.textContent = text;
      el.appendChild(line);
    }
    el.addEventListener('click', () => this.hide());
    document.body.appendChild(el);
    this.el = el;
    this.timer = window.setTimeout(() => this.hide(), CHAPTER_CARD_MS);
  }

  public hide(): void {
    if (!this.el) return;
    if (this.timer !== null) window.clearTimeout(this.timer);
    this.timer = null;
    this.el.remove();
    this.el = null;
    this.onClosed();
  }
}
