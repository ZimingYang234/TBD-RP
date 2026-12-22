import { npcArt, type DialogueLine } from '@tbd/shared';
import { artHtml } from './art';
import { escapeHtml } from './itemText';

/** Phase 18: a dialogue box for signs, NPCs and map triggers. One line per tap. */
export class DialogueBox {
  private el: HTMLElement | null = null;
  private lines: DialogueLine[] = [];
  private index = 0;
  private readonly onKey = (e: KeyboardEvent): void => {
    if (!this.isOpen()) return;
    if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      if (e.key === 'Escape') this.hide();
      else this.next();
    }
  };

  constructor(private readonly onClosed: () => void) {}

  public isOpen(): boolean {
    return this.el !== null;
  }

  public show(lines: DialogueLine[]): void {
    if (!lines.length) return;
    this.lines = lines;
    this.index = 0;
    if (!this.el) {
      const el = document.createElement('div');
      el.className = 'dialogue-box';
      el.setAttribute('role', 'dialog');
      el.setAttribute('aria-live', 'polite');
      el.tabIndex = -1;
      el.addEventListener('click', () => this.next());
      document.body.appendChild(el);
      window.addEventListener('keydown', this.onKey, true);
      this.el = el;
    }
    this.render();
  }

  public hide(): void {
    if (!this.el) return;
    this.el.remove();
    this.el = null;
    window.removeEventListener('keydown', this.onKey, true);
    this.onClosed();
  }

  private next(): void {
    this.index += 1;
    if (this.index >= this.lines.length) this.hide();
    else this.render();
  }

  private render(): void {
    if (!this.el) return;
    const line = this.lines[this.index];
    this.el.replaceChildren();
    const emoji = escapeHtml(line.emoji ?? '');
    const faceHtml = line.speaker ? artHtml(npcArt(line.speaker), emoji, 'art-lg') : emoji;
    if (faceHtml) {
      const face = document.createElement('div');
      face.className = 'dialogue-face';
      face.innerHTML = faceHtml;
      this.el.appendChild(face);
    }
    const body = document.createElement('div');
    body.className = 'dialogue-body';
    if (line.speaker) {
      const who = document.createElement('div');
      who.className = 'dialogue-speaker';
      who.textContent = line.speaker;
      body.appendChild(who);
    }
    const text = document.createElement('div');
    text.className = 'dialogue-text';
    text.textContent = line.text;
    body.appendChild(text);
    const more = document.createElement('div');
    more.className = 'dialogue-more';
    more.textContent = this.index < this.lines.length - 1 ? `▼ Toca para seguir (${this.index + 1}/${this.lines.length})` : '✕ Toca para cerrar';
    body.appendChild(more);
    this.el.appendChild(body);
    this.el.focus({ preventScroll: true });
  }
}
