import { FX_EFFECT_MS, FX_FLOAT_MS, FX_FLY_MS, FX_LUNGE_MS } from '@tbd/shared';
import { getSavedQuality } from './quality';

/** Phase 12: combat effects. Numbers live in a fixed layer on document.body so renderCombat() can rebuild freely. */

export type FloatKind = 'hit' | 'crit' | 'miss' | 'heal' | 'gold-loss' | 'gold-gain' | 'status' | 'rule' | 'combo';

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
export function floatNumber(target: Element | null, text: string, kind: FloatKind, stack = 0, color = ''): void {
  if (!target) return;
  const rect = target.getBoundingClientRect();
  if (rect.width === 0 && rect.height === 0) return;
  const el = document.createElement('div');
  el.className = `fx-float fx-${kind}`;
  el.textContent = text;
  if (color) el.style.color = color;
  el.style.left = `${rect.left + rect.width / 2}px`;
  el.style.top = `${rect.top + Math.min(rect.height / 2, 40) - stack * 26}px`;
  // The name of a combo stays longer
  const ms = kind === 'combo' ? FX_FLOAT_MS * 1.8 : FX_FLOAT_MS;
  el.style.animationDuration = `${ms}ms`;
  layer().appendChild(el);
  // A long text stays inside the screen
  const half = el.offsetWidth / 2 + 8;
  el.style.left = `${Math.max(half, Math.min(window.innerWidth - half, rect.left + rect.width / 2))}px`;
  window.setTimeout(() => el.remove(), ms + 100);
}

/** Portrait shake + red flash. Skipped on low quality / reduced motion. */
export function shakePortrait(portrait: Element | null, crit: boolean): void {
  if (!portrait || fxReduced()) return;
  const cls = crit ? 'fx-shake-crit' : 'fx-shake';
  portrait.classList.remove('fx-shake', 'fx-shake-crit');
  void (portrait as HTMLElement).offsetWidth;
  portrait.classList.add(cls);
}

/** Phase 49: the whole fight shakes for a moment (a combo). */
export function shakeScreen(el: HTMLElement | null): void {
  if (!el || fxReduced()) return;
  el.animate([0, -7, 6, -4, 3, 0].map((x, i) => ({ transform: `translate(${x}px, ${i % 2 ? 3 : -2}px)` })), { duration: 300, easing: 'ease-out' });
}

/** Phase 21: stars or ice over a portrait that just lost its turn. */
export function lostTurnEffect(portrait: Element | null, kind: 'stun' | 'frozen', ms: number): void {
  const c = portrait ? centerOf(portrait) : null;
  if (!portrait || !c) return;
  const size = Math.max(48, portrait.getBoundingClientRect().width * 1.15);
  const el = document.createElement('div');
  el.className = `fx-lost fx-lost-${kind}${fxReduced() ? ' fx-static' : ''}`;
  el.style.left = `${c.x}px`;
  el.style.top = `${c.y}px`;
  el.style.width = `${size}px`;
  el.style.height = `${size}px`;
  el.style.fontSize = `${size * 0.34}px`;
  el.innerHTML = dazeInner(kind);
  layer().appendChild(el);
  window.setTimeout(() => el.remove(), ms);
}

/** Stars turning over the head, or ice over the face. */
export function dazeInner(kind: 'stun' | 'frozen'): string {
  return kind === 'stun' ? '<span class="daze-ring"><i>⭐</i><i>⭐</i><i>⭐</i></span>' : '<span class="daze-ice">❄️</span>';
}

/** Big banner in the middle of the screen. `flash` adds a white screen flash (not on low quality). */
export function showBanner(text: string, kind: 'boss' | 'level' | 'turn' | 'phase', ms: number, flash = false): void {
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

/** Phase 50: the name and the title of a boss slam in at the start of the fight. */
export function bossIntro(name: string, title: string, ms: number): void {
  const reduced = fxReduced();
  const el = document.createElement('div');
  el.className = `fx-boss-intro${reduced ? ' fx-static' : ''}`;
  el.style.animationDuration = `${ms}ms`;
  const big = document.createElement('strong');
  big.textContent = name;
  const small = document.createElement('span');
  small.textContent = title;
  el.append(big, small);
  layer().appendChild(el);
  // When the name lands
  if (!reduced) window.setTimeout(() => shakeScreen(document.querySelector<HTMLElement>('.bt-screen')), 200);
  window.setTimeout(() => el.remove(), ms);
}

/** Phase 50: seen from above, an attack flies from one side to the other. Returns the ms it takes. */
export function flyTo(from: Element | null, to: Element | null, kind: ActionFx | 'boss'): number {
  if (!from || !to || fxReduced()) return 0;
  const a = centerOf(from);
  const b = centerOf(to);
  if (!a || !b) return 0;
  const el = document.createElement('div');
  el.className = `fx-fly fx-fly-${kind}`;
  layer().appendChild(el);
  const turn = `rotate(${Math.round((Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI) + 90}deg)`;
  el.animate(
    [
      { transform: `translate(${a.x}px, ${a.y}px) translate(-50%, -50%) ${turn} scale(0.6)` },
      { transform: `translate(${b.x}px, ${b.y}px) translate(-50%, -50%) ${turn} scale(1.1)` },
    ],
    { duration: FX_FLY_MS, easing: 'ease-in', fill: 'forwards' }
  );
  window.setTimeout(() => el.remove(), FX_FLY_MS + 20);
  return FX_FLY_MS;
}

/** Phase 14: effect kinds, one per action. */
export type ActionFx = 'slash' | 'shield' | 'sparkle' | 'coin' | 'flash';

function centerOf(el: Element): { x: number; y: number } | null {
  const r = el.getBoundingClientRect();
  if (r.width === 0 && r.height === 0) return null;
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}

/** Attacker steps toward the target and back (~300 ms). No movement on low quality / reduced motion. */
export function lunge(el: HTMLElement | null, toward: Element | null): void {
  if (!el || !toward || fxReduced()) return;
  const a = centerOf(el);
  const b = centerOf(toward);
  if (!a || !b) return;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dist = Math.hypot(dx, dy) || 1;
  const step = Math.min(70, dist * 0.35);
  el.style.setProperty('--lunge-x', `${Math.round((dx / dist) * step)}px`);
  el.style.setProperty('--lunge-y', `${Math.round((dy / dist) * step)}px`);
  el.style.animationDuration = `${FX_LUNGE_MS}ms`;
  el.classList.remove('fx-lunge');
  void el.offsetWidth;
  el.classList.add('fx-lunge');
  window.setTimeout(() => el.classList.remove('fx-lunge'), FX_LUNGE_MS + 50);
}

const FX_GLYPH: Record<ActionFx, string> = { slash: '', shield: '🛡️', sparkle: '✨', coin: '🪙', flash: '' };

/** One effect over a portrait. Low quality / reduced motion: a short colour flash only. */
export function actionEffect(target: Element | null, kind: ActionFx): void {
  if (!target) return;
  const c = centerOf(target);
  if (!c) return;
  const r = target.getBoundingClientRect();
  const size = Math.max(56, Math.min(140, Math.max(r.width, r.height) * 1.5));
  const el = document.createElement('div');
  el.className = `fx-act fx-act-${kind}${fxReduced() ? ' fx-act-reduced' : ''}`;
  el.style.left = `${c.x}px`;
  el.style.top = `${c.y}px`;
  el.style.width = `${size}px`;
  el.style.height = `${size}px`;
  el.style.animationDuration = `${fxReduced() ? 300 : FX_EFFECT_MS}ms`;
  if (!fxReduced() && FX_GLYPH[kind]) {
    const g = document.createElement('span');
    g.className = 'fx-act-glyph';
    g.textContent = FX_GLYPH[kind];
    el.appendChild(g);
  }
  layer().appendChild(el);
  window.setTimeout(() => el.remove(), FX_EFFECT_MS + 100);
}
