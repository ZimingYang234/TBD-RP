// Phase 40: the hammer of the workbench. Pure decoration over the table: it never decides anything.
import { itemBoxHtml, itemHtml, materialHtml } from './art';
import type { MaterialId } from '@tbd/shared';

/** From the first hit to the result, and how long the result shows before its text. */
const WORK_MS = 750;
const END_MS = 450;
/** The server did not answer. */
const GIVE_UP_MS = 4000;

export interface ForgeResult {
  ok: boolean;
  /** What comes out (or stays) on the anvil. */
  itemId?: string;
  color?: string;
}

const SPARKS = Array.from({ length: 10 }, (_, i) => {
  const angle = Math.PI * (1.08 + (0.84 * i) / 9);
  const far = 46 + (i % 3) * 16;
  return `<i class="fx-spark" style="--x:${Math.round(Math.cos(angle) * far)}px;--y:${Math.round(Math.sin(angle) * far)}px"></i>`;
}).join('');

/** One run: hits, waits for the answer, shows it, and calls `done`. */
export class ForgeFx {
  private el: HTMLElement;
  private readonly startedAt = Date.now();
  private timers: number[] = [];
  private answered = false;

  constructor(host: HTMLElement, what: { itemId: string } | { mats: MaterialId[] }, private readonly done: () => void) {
    this.el = document.createElement('div');
    this.el.className = 'forge-fx';
    this.el.setAttribute('aria-hidden', 'true');
    const mats = 'mats' in what ? what.mats : [];
    const flying = mats.map((id, i) => `<span class="fx-mat" style="--from:${Math.round((i - (mats.length - 1) / 2) * 90)}px;--late:${i * 70}ms">${materialHtml(id, 'ws-pic')}</span>`).join('');
    this.el.innerHTML = `
      <div class="fx-stage${'mats' in what ? ' crafting' : ''}">
        ${flying}
        <div class="fx-item">${'itemId' in what ? itemBoxHtml(what.itemId) : ''}</div>
        <div class="fx-anvil"></div>
        <div class="fx-hammer">${itemHtml('lost_hammer')}</div>
        <div class="fx-sparks">${SPARKS}</div>
      </div>`;
    // Over the part of the table that can be seen
    this.el.style.top = `${host.scrollTop}px`;
    host.appendChild(this.el);
    this.timers.push(window.setTimeout(() => this.finish(), GIVE_UP_MS));
  }

  public answer(result: ForgeResult): void {
    if (this.answered) return;
    this.answered = true;
    this.timers.push(
      window.setTimeout(() => {
        const stage = this.el.querySelector<HTMLElement>('.fx-stage');
        if (!stage) return;
        if (result.color) stage.style.setProperty('--glow', result.color);
        const item = stage.querySelector('.fx-item');
        if (item && result.ok && result.itemId) item.innerHTML = itemBoxHtml(result.itemId);
        stage.classList.add(result.ok ? 'ok' : 'bad');
        if (!result.ok) stage.insertAdjacentHTML('beforeend', '<div class="fx-crack"></div><i class="fx-smoke"></i><i class="fx-smoke"></i><i class="fx-smoke"></i>');
      }, Math.max(0, WORK_MS - (Date.now() - this.startedAt))),
      window.setTimeout(() => this.finish(), Math.max(0, WORK_MS - (Date.now() - this.startedAt)) + END_MS)
    );
  }

  /** Without calling `done`: the window closes. */
  public stop(): void {
    this.timers.forEach((t) => window.clearTimeout(t));
    this.timers = [];
    this.el.remove();
  }

  private finish(): void {
    this.stop();
    this.done();
  }
}
