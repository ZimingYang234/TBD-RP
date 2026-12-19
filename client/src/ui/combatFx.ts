import { FX_FLOAT_MS } from '@tbd/shared';
import { getSavedQuality } from './quality';

/** Phase 12: combat effects. Numbers live in a fixed layer on document.body so renderCombat() can rebuild freely. */

export type FloatKind = 'hit' | 'crit' | 'miss' | 'heal' | 'gold-loss' | 'gold-gain';

const LAYER_ID = 'combat-fx-layer';

/** Low quality or prefers-reduced-motion: numbers only, no shake or flash. */
export function fxReduced(): boolean {
  if (getSavedQuality() === 'low') return true;
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

function layer(): HTMLElement {
  let el = document.getElementById(LAYER_ID);
  if (!el) {
    el = document.createElement('div');
    el.id = LAYER_ID;
    el.setAttribute('aria-hidden', 'true');
    document.body.appendChild(el);
  }
  return el;
}

/** Float a number over `target`. `stack` offsets numbers that land on the same target at once. */
export function floatNumber(target: Element | null, text: string, kind: FloatKind, stack = 0): void {
  if (!target) return;
  const rect = target.getBoundingClientRect();
  if (rect.width === 0 && rect.height === 0) return;
  const el = document.createElement('div');
  el.className = `fx-float fx-${kind}`;
  el.textContent = text;
  el.style.left = `${rect.left + rect.width / 2}px`;
  el.style.top = `${rect.top + Math.min(rect.height / 2, 40) - stack * 26}px`;
  el.style.animationDuration = `${FX_FLOAT_MS}ms`;
  layer().appendChild(el);
  window.setTimeout(() => el.remove(), FX_FLOAT_MS + 100);
}

/** Portrait shake + red flash. Skipped on low quality / reduced motion. */
export function shakePortrait(portrait: Element | null, crit: boolean): void {
  if (!portrait || fxReduced()) return;
  const cls = crit ? 'fx-shake-crit' : 'fx-shake';
  portrait.classList.remove('fx-shake', 'fx-shake-crit');
  void (portrait as HTMLElement).offsetWidth;
  portrait.classList.add(cls);
}

/** Big banner in the middle of the screen. `flash` adds a white screen flash (not on low quality). */
export function showBanner(text: string, kind: 'boss' | 'level', ms: number, flash = false): void {
  const reduced = fxReduced();
  const root = layer();
  if (flash && !reduced) {
    const f = document.createElement('div');
    f.className = 'fx-screen-flash';
    root.appendChild(f);
    window.setTimeout(() => f.remove(), 700);
  }
  const b = document.createElement('div');
  b.className = `fx-banner fx-banner-${kind}${reduced ? ' fx-static' : ''}`;
  b.textContent = text;
  b.style.animationDuration = `${ms}ms`;
  root.appendChild(b);
  window.setTimeout(() => b.remove(), ms);
}
