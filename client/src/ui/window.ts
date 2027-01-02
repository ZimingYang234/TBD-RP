// Phase 57: a window of its own (not a menu with tabs): a carved beam with its name on a red ribbon. Styles: .win in skin.css.

export interface WindowParts {
  /** Id of the title, for aria-labelledby. */
  id: string;
  /** Trusted HTML, like the rest: the caller escapes it. */
  title: string;
  /** Small line under the ribbon. */
  sub?: string;
  /** Id of the ✕; empty: [data-close]. null: there is no ✕. */
  close?: string | null;
  /** Its body is not a beam: the styles of `cls` draw it. */
  plain?: boolean;
  /** More classes of the window. */
  cls?: string;
  body: string;
  /** Buttons under what scrolls. */
  foot?: string;
}

/** ✕ of a window that listens to its own id. */
export const closeBtn = (id = '', title = 'Cerrar'): string =>
  `<button type="button" class="wb iron mn-close" ${id ? `id="${id}"` : 'data-close'} title="${title}" aria-label="Cerrar">✕</button>`;

export function windowHtml(w: WindowParts): string {
  return `
    <div class="mn mn-small win${w.cls ? ` ${w.cls}` : ''}" role="dialog" aria-modal="true" aria-labelledby="${w.id}">
      <div class="${w.plain ? '' : 'frame '}win-box">
        ${w.close === null ? '' : closeBtn(w.close)}
        <header class="win-head"><h2 id="${w.id}" class="ribbon">${w.title}</h2>${w.sub ? `<div class="win-sub">${w.sub}</div>` : ''}</header>
        <div class="win-body">${w.body}</div>
        ${w.foot ? `<div class="win-foot">${w.foot}</div>` : ''}
      </div>
    </div>`;
}

/** Where the scroll is kept when a window is drawn again. */
const SCROLLS = '.win-body, .win-scroll';

/** How to find again the button that had the focus. */
function focusKey(el: Element | null, box: HTMLElement): string | null {
  if (!(el instanceof HTMLElement) || !box.contains(el)) return null;
  if (el.id) return `#${CSS.escape(el.id)}`;
  const data = [...el.attributes].filter((a) => a.name.startsWith('data-'));
  return data.length ? data.map((a) => `[${a.name}="${CSS.escape(a.value)}"]`).join('') : null;
}

/**
 * Draws a window. From the second time on it does not open again, and what scrolls and the focus stay where they were.
 * `view`: a window that shows something else now is a new one.
 */
export function drawWindow(box: HTMLElement, html: string, view = ''): void {
  const again = box.childElementCount > 0 && box.dataset.view === view;
  box.dataset.view = view;
  const tops = [...box.querySelectorAll(SCROLLS)].map((e) => e.scrollTop);
  const focus = focusKey(document.activeElement, box);
  box.innerHTML = html;
  if (!again) return;
  box.querySelector('.mn')?.classList.add('still');
  box.querySelectorAll(SCROLLS).forEach((e, i) => (e.scrollTop = tops[i] ?? 0));
  if (focus) box.querySelector<HTMLElement>(focus)?.focus({ preventScroll: true });
}

/** A new, empty layer for a window. */
export function windowLayer(id: string): HTMLElement {
  const el = document.createElement('div');
  el.id = id;
  el.className = 'modal-overlay win-overlay';
  document.body.appendChild(el);
  return el;
}
