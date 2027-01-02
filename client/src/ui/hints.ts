/**
 * Phase 11: one-time hints. A small card that never blocks the game.
 * Max 1 visible at a time (the rest wait in a queue), max 20 words, seen ids in localStorage.
 */

const SEEN_KEY = 'tbd_hints_seen';
const OFF_KEY = 'tbd_hints_off';
const SHOW_MS = 9000;

interface QueuedHint {
  id: string;
  text: string;
  target?: string;
}

let seen: Set<string> | null = null;
const queue: QueuedHint[] = [];
let cardEl: HTMLElement | null = null;
let hideTimer: number | null = null;
let highlighted: Element | null = null;
let onDisableCb: (() => void) | null = null;

function loadSeen(): Set<string> {
  if (seen) return seen;
  try {
    const raw = localStorage.getItem(SEEN_KEY);
    const arr = raw ? (JSON.parse(raw) as unknown) : [];
    seen = new Set(Array.isArray(arr) ? arr.filter((x): x is string => typeof x === 'string') : []);
  } catch {
    seen = new Set();
  }
  return seen;
}

function saveSeen(): void {
  try {
    localStorage.setItem(SEEN_KEY, JSON.stringify([...loadSeen()]));
  } catch {
    // storage blocked: hints just show again next session
  }
}

export function hintsEnabled(): boolean {
  try {
    return localStorage.getItem(OFF_KEY) !== '1';
  } catch {
    return true;
  }
}

export function setHintsEnabled(on: boolean): void {
  try {
    if (on) localStorage.removeItem(OFF_KEY);
    else localStorage.setItem(OFF_KEY, '1');
  } catch {
    // ignore
  }
  if (!on) {
    queue.length = 0;
    closeCard();
  }
  onDisableCb?.();
}

/** Called when the "Desactivar pistas" option changes (to refresh a checkbox somewhere). */
export function onHintsToggle(cb: () => void): void {
  onDisableCb = cb;
}

function clampWords(text: string): string {
  const words = text.trim().split(/\s+/);
  return words.length <= 20 ? text.trim() : `${words.slice(0, 20).join(' ')}…`;
}

function clearHighlight(): void {
  highlighted?.classList.remove('hint-target');
  highlighted = null;
}

function closeCard(): void {
  if (hideTimer !== null) {
    window.clearTimeout(hideTimer);
    hideTimer = null;
  }
  clearHighlight();
  cardEl?.remove();
  cardEl = null;
}

function showNext(): void {
  if (cardEl || queue.length === 0 || !hintsEnabled()) return;
  const next = queue.shift() as QueuedHint;
  const el = document.createElement('div');
  el.className = 'hint-card parch';
  el.setAttribute('role', 'status');
  const text = document.createElement('div');
  text.className = 'hint-text';
  text.textContent = `💡 ${clampWords(next.text)}`;
  const actions = document.createElement('div');
  actions.className = 'hint-actions';
  const ok = document.createElement('button');
  ok.type = 'button';
  ok.className = 'wb gold';
  ok.textContent = 'OK';
  const off = document.createElement('button');
  off.type = 'button';
  off.className = 'hint-off';
  off.textContent = 'Desactivar pistas';
  actions.append(off, ok);
  el.append(text, actions);
  document.body.appendChild(el);
  cardEl = el;
  if (next.target) {
    const t = document.querySelector(next.target);
    if (t) {
      t.classList.add('hint-target');
      highlighted = t;
    }
  }
  const done = () => {
    closeCard();
    window.setTimeout(showNext, 400);
  };
  ok.addEventListener('click', done);
  off.addEventListener('click', () => setHintsEnabled(false));
  // Phase 56: under a menu it can not be read: its time starts again
  const timeUp = (): void => {
    if (document.querySelector('.mn-overlay')) hideTimer = window.setTimeout(timeUp, SHOW_MS);
    else done();
  };
  hideTimer = window.setTimeout(timeUp, SHOW_MS);
}

/** Show a hint the first time `id` happens. Does nothing if already seen or hints are off. */
export function hintOnce(id: string, text: string, targetSelector?: string): void {
  if (!hintsEnabled()) return;
  const s = loadSeen();
  if (s.has(id)) return;
  s.add(id);
  saveSeen();
  queue.push({ id, text, target: targetSelector });
  showNext();
}

/** Forget every seen hint (they show again). */
export function resetHints(): void {
  seen = new Set();
  saveSeen();
}
