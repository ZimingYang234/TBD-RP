import { npcArt, type ArtRef, type DialogueLine } from '@tbd/shared';
import { artHtml } from './art';
import { escapeHtml } from './itemText';

/** Phase 28: a service button on the last line of a villager. */
export interface DialogueAction {
  label: string;
  /** Trusted HTML: the picture before it. */
  icon?: string;
  /** It costs gold: Enter does not pick it by itself. */
  paid?: boolean;
  /** Why it cannot be used now (shown instead of the button). */
  unavailable?: string;
  onPick: () => void;
}

export interface DialogueOptions {
  /** Picture id of one of the speakers. */
  picture?: { speaker: string; pic: string };
  action?: DialogueAction;
}

/** Phase 18: a dialogue box for signs, NPCs and map triggers. One line per tap. */
export class DialogueBox {
  private el: HTMLElement | null = null;
  private lines: DialogueLine[] = [];
  private index = 0;
  private opts: DialogueOptions = {};
  private readonly onKey = (e: KeyboardEvent): void => {
    if (!this.isOpen()) return;
    const buttons = [...(this.el?.querySelectorAll<HTMLButtonElement>('.dialogue-actions button') ?? [])];
    // Phase 28: E closes what E opened
    if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape' || e.key.toLowerCase() === 'e') {
      e.preventDefault();
      e.stopPropagation();
      if (e.repeat) return;
      if (e.key === 'Escape') this.hide();
      else if (buttons.length > 0) (buttons.find((b) => b === document.activeElement) ?? buttons.at(-1)!).click();
      else this.next();
    } else if (buttons.length > 1 && (e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === 'Tab')) {
      e.preventDefault();
      e.stopPropagation();
      buttons[(buttons.indexOf(document.activeElement as HTMLButtonElement) + 1) % buttons.length].focus();
    }
  };

  constructor(private readonly onClosed: () => void) {}

  public isOpen(): boolean {
    return this.el !== null;
  }

  public show(lines: DialogueLine[], opts: DialogueOptions = {}): void {
    if (!lines.length) return;
    this.opts = opts;
    this.lines = lines;
    this.index = 0;
    if (!this.el) {
      const el = document.createElement('div');
      el.className = 'dialogue-box parch';
      el.setAttribute('role', 'dialog');
      el.setAttribute('aria-live', 'polite');
      el.tabIndex = -1;
      el.addEventListener('click', () => {
        // With buttons on the box a tap has to choose one
        if (!el.querySelector('.dialogue-actions')) this.next();
      });
      document.body.appendChild(el);
      window.addEventListener('keydown', this.onKey, true);
      this.el = el;
    }
    this.render();
  }

  /** The lines not read yet, with the one on screen. */
  public rest(): DialogueLine[] {
    return this.isOpen() ? this.lines.slice(this.index) : [];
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

  private faceOf(speaker: string): ArtRef {
    const { picture } = this.opts;
    return picture?.speaker === speaker ? { type: 'npcs', id: picture.pic } : npcArt(speaker);
  }

  /** The service and "Adiós"; a service that cannot be used says why. */
  private actionRow(action: DialogueAction): HTMLElement {
    const row = document.createElement('div');
    row.className = 'dialogue-actions';
    if (action.unavailable) {
      const note = document.createElement('span');
      note.className = 'dialogue-note';
      note.textContent = action.unavailable;
      row.appendChild(note);
    } else {
      const go = document.createElement('button');
      go.type = 'button';
      go.className = 'wb gold';
      go.innerHTML = action.icon ?? '';
      go.append(action.label);
      go.addEventListener('click', () => {
        this.hide();
        action.onPick();
      });
      row.appendChild(go);
    }
    const bye = document.createElement('button');
    bye.type = 'button';
    bye.className = 'wb';
    bye.textContent = 'Adiós';
    bye.addEventListener('click', () => this.hide());
    row.appendChild(bye);
    return row;
  }

  private render(): void {
    if (!this.el) return;
    const line = this.lines[this.index];
    this.el.replaceChildren();
    const emoji = escapeHtml(line.emoji ?? '');
    const faceHtml = line.speaker ? artHtml(line.art ?? this.faceOf(line.speaker), emoji, 'art-lg') : emoji;
    if (faceHtml) {
      const face = document.createElement('div');
      face.className = 'dialogue-face hole';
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
    const last = this.index === this.lines.length - 1;
    if (last && this.opts.action) {
      body.appendChild(this.actionRow(this.opts.action));
      this.el.appendChild(body);
      const buttons = this.el.querySelectorAll<HTMLButtonElement>('.dialogue-actions button');
      buttons[this.opts.action.paid ? buttons.length - 1 : 0].focus({ preventScroll: true });
      return;
    }
    const more = document.createElement('div');
    more.className = 'dialogue-more';
    more.textContent = !last ? `▼ Toca para seguir (${this.index + 1}/${this.lines.length})` : '✕ Toca para cerrar';
    body.appendChild(more);
    this.el.appendChild(body);
    this.el.focus({ preventScroll: true });
  }
}
