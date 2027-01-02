// Phase 19: secret game master panel (Ctrl+Shift+G or 5 taps on the room code).
// The server checks the password and every action; this is only the form.
import {
  GM_ANNOUNCE_MAX,
  GM_ELITE_PCT_MAX,
  GM_EVENT_MAX_MINUTES,
  GM_EVENT_MIN_MINUTES,
  GM_EVENT_NAMES,
  GM_INVASION_MAX,
  GM_TREASURE_MAX,
  RARITY_LABELS,
  type GmCatalog,
  type GmEventKind,
  type GmStartEventPayload,
  type PublicRoomState,
} from '@tbd/shared';
import { artHtml, itemHtml } from './art';
import { drawWindow, windowHtml } from './window';

export interface GmPanelActions {
  login: (password: string) => void;
  fight: (payload: { enemies?: string[]; elite?: boolean; bossRegion?: string }) => void;
  announce: (text: string) => void;
  startEvent: (payload: GmStartEventPayload) => void;
  stopEvent: (id: string) => void;
  onClose: () => void;
}

type Tab = 'pelea' | 'anuncio' | 'eventos';

const esc = (s: string): string =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c);

export function timeLeft(endsAt: number, now = Date.now()): string {
  const s = Math.max(0, Math.round((endsAt - now) / 1000));
  const m = Math.floor(s / 60);
  return m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m}:${String(s % 60).padStart(2, '0')}`;
}

export class GmPanel {
  private overlayEl: HTMLElement | null = null;
  private catalog: GmCatalog | null = null;
  private tab: Tab = 'pelea';
  private picked: string[] = [];
  private listId = '';
  private eventKind: GmEventKind = 'oro';
  private room: PublicRoomState | null = null;
  private timer: number | null = null;
  private busy = false;

  constructor(private readonly actions: GmPanelActions) {}

  public isOpen(): boolean {
    return this.overlayEl !== null;
  }

  public toggle(room: PublicRoomState | null): void {
    if (this.isOpen()) this.hide();
    else this.show(room);
  }

  public show(room: PublicRoomState | null): void {
    this.room = room;
    if (!this.overlayEl) {
      const el = document.createElement('div');
      el.className = 'modal-overlay win-overlay gm-overlay';
      el.addEventListener('click', (e) => {
        if (e.target === el) this.hide();
      });
      el.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') this.hide();
        e.stopPropagation();
      });
      document.body.appendChild(el);
      this.overlayEl = el;
    }
    this.render();
    if (this.timer === null) this.timer = window.setInterval(() => this.renderRunning(), 1000);
  }

  public hide(): void {
    this.overlayEl?.remove();
    this.overlayEl = null;
    if (this.timer !== null) window.clearInterval(this.timer);
    this.timer = null;
    this.actions.onClose();
  }

  public updateRoom(room: PublicRoomState | null): void {
    this.room = room;
    if (this.isOpen()) this.renderRunning();
  }

  public onAuth(payload: { ok: boolean; error?: string; catalog?: GmCatalog }): void {
    this.busy = false;
    if (payload.ok && payload.catalog) {
      this.catalog = payload.catalog;
      this.listId = this.listId || payload.catalog.enemyLists[0]?.id || '';
      if (this.isOpen()) this.render();
      return;
    }
    this.status(payload.error ?? 'No se pudo entrar.', false);
  }

  public onResult(payload: { ok: boolean; message: string }): void {
    this.status(payload.message, payload.ok);
  }

  private status(msg: string, ok: boolean): void {
    const el = this.overlayEl?.querySelector<HTMLElement>('.gm-status');
    if (!el) return;
    el.textContent = msg;
    el.classList.toggle('ok', ok);
    el.classList.toggle('bad', !ok);
  }

  private render(): void {
    const el = this.overlayEl;
    if (!el) return;
    if (!this.catalog) {
      drawWindow(
        el,
        windowHtml({
          id: 'gm-title',
          title: 'Contraseña',
          sub: 'Máster',
          close: 'gm-close',
          cls: 'gm',
          body: `
            <form class="gm-login win-row">
              <input type="password" class="hole gm-input" autocomplete="off" maxlength="200" placeholder="Contraseña del editor" />
              <button type="submit" class="wb gold">Entrar</button>
            </form>
            <div class="gm-status" role="status"></div>`,
        })
      );
      const input = el.querySelector<HTMLInputElement>('.gm-input');
      el.querySelector('.gm-login')?.addEventListener('submit', (e) => {
        e.preventDefault();
        if (!input?.value || this.busy) return;
        this.busy = true;
        this.actions.login(input.value);
        input.value = '';
      });
      el.querySelector('#gm-close')?.addEventListener('click', () => this.hide());
      window.setTimeout(() => input?.focus(), 30);
      return;
    }
    const tabs: Array<[Tab, string]> = [
      ['pelea', `${itemHtml('weapon_rusty')}Pelea`],
      ['anuncio', `${artHtml({ type: 'tiles', id: 'sign' }, '📢')}Anuncio`],
      ['eventos', `${itemHtml('slot_estrella')}Eventos en vivo`],
    ];
    drawWindow(
      el,
      windowHtml({
        id: 'gm-title',
        title: 'Panel del máster',
        sub: `Solo afecta a tu sala (${esc(this.room?.code ?? '?')}).`,
        close: 'gm-close',
        cls: 'gm',
        body: `
          <div class="gm-tabs">${tabs
            .map(([id, label]) => `<button type="button" data-tab="${id}" class="wb${this.tab === id ? ' gold' : ''}" aria-pressed="${this.tab === id}">${label}</button>`)
            .join('')}</div>
          <div class="parch gm-body">${this.tabHtml()}</div>
          <div class="gm-status" role="status"></div>`,
      })
    );
    el.querySelector('#gm-close')?.addEventListener('click', () => this.hide());
    el.querySelectorAll<HTMLButtonElement>('[data-tab]').forEach((b) =>
      b.addEventListener('click', () => {
        this.tab = b.dataset.tab as Tab;
        this.render();
      })
    );
    this.bindTab(el);
    this.renderRunning();
  }

  private tabHtml(): string {
    const cat = this.catalog!;
    if (this.tab === 'pelea') {
      const list = cat.enemyLists.find((l) => l.id === this.listId) ?? cat.enemyLists[0];
      return `
        <h3 class="mn-h">Enemigos (1-3)</h3>
        <div class="gm-row">
          <select class="hole gm-list">${cat.enemyLists
            .map((l) => `<option value="${esc(l.id)}" ${l.id === list?.id ? 'selected' : ''}>${esc(l.name)}</option>`)
            .join('')}</select>
          <select class="hole gm-enemy">${(list?.enemies ?? []).map((n) => `<option value="${esc(n)}">${esc(n)}</option>`).join('')}</select>
          <button type="button" class="wb gm-add" ${this.picked.length >= 3 ? 'disabled' : ''}>Añadir</button>
        </div>
        <div class="gm-chips">${
          this.picked.length
            ? this.picked.map((n, i) => `<button type="button" class="wb gm-chip" data-rm="${i}">${esc(n)} ✕</button>`).join('')
            : '<span class="gm-note">Ninguno elegido</span>'
        }</div>
        <label class="gm-check"><input type="checkbox" class="gm-elite" /> Élite (uno de ellos)</label>
        <button type="button" class="wb red gm-go" ${this.picked.length ? '' : 'disabled'}>¡Pelea ahora!</button>
        <h3 class="mn-h">Jefe</h3>
        <div class="gm-row">
          <select class="hole gm-boss">${cat.bosses
            .map((b) => `<option value="${esc(b.regionId)}">${esc(b.name)}${b.mechanic ? ` · ${esc(b.mechanic)}` : ''}</option>`)
            .join('')}</select>
          <button type="button" class="wb red gm-boss-go">Lanzar jefe</button>
        </div>`;
    }
    if (this.tab === 'anuncio') {
      return `
        <textarea class="hole gm-text" maxlength="${GM_ANNOUNCE_MAX}" rows="3" placeholder="Mensaje para todos (máx. ${GM_ANNOUNCE_MAX})"></textarea>
        <div class="gm-row"><span class="gm-note gm-count">0/${GM_ANNOUNCE_MAX}</span><span style="flex:1"></span>
        <button type="button" class="wb gold gm-send">Enviar anuncio</button></div>`;
    }
    const k = this.eventKind;
    const kinds: GmEventKind[] = ['oro', 'exp', 'ambos', 'invasion', 'tesoro', 'jefe'];
    const extra =
      k === 'invasion'
        ? `<label>Monstruos <input type="number" class="hole gm-count-n" min="1" max="${GM_INVASION_MAX}" value="4" /></label>
           <label>Élite % <input type="number" class="hole gm-elite-pct" min="0" max="${GM_ELITE_PCT_MAX}" value="20" /></label>`
        : k === 'tesoro'
          ? `<label>Cofres <input type="number" class="hole gm-count-n" min="1" max="${GM_TREASURE_MAX}" value="3" /></label>
             <label>Rareza <select class="hole gm-rarity">${this.catalog!.rarities
               .map((r) => `<option value="${r}">${esc(RARITY_LABELS[r] ?? r)}</option>`)
               .join('')}</select></label>`
          : k === 'jefe'
            ? `<label>Jefe <select class="hole gm-boss">${this.catalog!.bosses
                .map((b) => `<option value="${esc(b.regionId)}">${esc(b.name)}</option>`)
                .join('')}</select></label>`
            : '';
    return `
      <div class="gm-form">
        <label>Tipo <select class="hole gm-kind">${kinds
          .map((id) => `<option value="${id}" ${id === k ? 'selected' : ''}>${GM_EVENT_NAMES[id]}</option>`)
          .join('')}</select></label>
        <label>Minutos <input type="number" class="hole gm-min" min="${GM_EVENT_MIN_MINUTES}" max="${GM_EVENT_MAX_MINUTES}" value="30" /></label>
        ${extra}
      </div>
      <button type="button" class="wb gold gm-start">Empezar evento</button>
      <h3 class="mn-h">En marcha</h3>
      <div class="gm-running"></div>`;
  }

  private bindTab(el: HTMLElement): void {
    const q = <T extends Element>(sel: string) => el.querySelector<T & HTMLElement>(sel) as (T & HTMLElement) | null;
    const num = (sel: string) => Number(q<HTMLInputElement>(sel)?.value ?? NaN);
    if (this.tab === 'pelea') {
      q<HTMLSelectElement>('.gm-list')?.addEventListener('change', (e) => {
        this.listId = (e.target as HTMLSelectElement).value;
        this.render();
      });
      q('.gm-add')?.addEventListener('click', () => {
        const name = q<HTMLSelectElement>('.gm-enemy')?.value;
        if (name && this.picked.length < 3) this.picked.push(name);
        this.render();
      });
      el.querySelectorAll<HTMLButtonElement>('[data-rm]').forEach((b) =>
        b.addEventListener('click', () => {
          this.picked.splice(Number(b.dataset.rm), 1);
          this.render();
        })
      );
      q('.gm-go')?.addEventListener('click', () => {
        this.actions.fight({ enemies: [...this.picked], elite: Boolean(q<HTMLInputElement>('.gm-elite')?.checked) });
      });
      q('.gm-boss-go')?.addEventListener('click', () => {
        const region = q<HTMLSelectElement>('.gm-boss')?.value;
        if (region) this.actions.fight({ bossRegion: region });
      });
    } else if (this.tab === 'anuncio') {
      const text = q<HTMLTextAreaElement>('.gm-text');
      const count = q('.gm-count');
      text?.addEventListener('input', () => {
        if (count) count.textContent = `${text.value.length}/${GM_ANNOUNCE_MAX}`;
      });
      q('.gm-send')?.addEventListener('click', () => {
        const v = text?.value.trim() ?? '';
        if (!v) return;
        this.actions.announce(v);
        if (text) text.value = '';
        if (count) count.textContent = `0/${GM_ANNOUNCE_MAX}`;
      });
    } else {
      q<HTMLSelectElement>('.gm-kind')?.addEventListener('change', (e) => {
        this.eventKind = (e.target as HTMLSelectElement).value as GmEventKind;
        this.render();
      });
      q('.gm-start')?.addEventListener('click', () => {
        const payload: GmStartEventPayload = { kind: this.eventKind, minutes: num('.gm-min') };
        if (this.eventKind === 'invasion') {
          payload.count = num('.gm-count-n');
          payload.elitePct = num('.gm-elite-pct');
        } else if (this.eventKind === 'tesoro') {
          payload.count = num('.gm-count-n');
          payload.rarity = q<HTMLSelectElement>('.gm-rarity')?.value as GmStartEventPayload['rarity'];
        } else if (this.eventKind === 'jefe') {
          payload.bossRegion = q<HTMLSelectElement>('.gm-boss')?.value;
        }
        this.actions.startEvent(payload);
      });
    }
  }

  /** The running list (live and timed) with time left; Stop only for live events. */
  private renderRunning(): void {
    const box = this.overlayEl?.querySelector<HTMLElement>('.gm-running');
    if (!box) return;
    const now = Date.now();
    const events = (this.room?.gmEvents ?? []).filter((e) => e.endsAt > now);
    if (!events.length) {
      box.innerHTML = '<p class="gm-note">Ningún evento activo.</p>';
      return;
    }
    const sig = events.map((e) => e.id).join('|');
    if (box.dataset.sig !== sig) {
      box.dataset.sig = sig;
      box.innerHTML = events
        .map(
          (e) => `<div class="gm-run">
            <span>${esc(e.label)}${e.source === 'timed' ? ' <em>(programado)</em>' : ''}</span>
            <span class="gm-left" data-ends="${e.endsAt}"></span>
            ${e.source === 'live' ? `<button type="button" class="wb" data-stop="${esc(e.id)}">Parar</button>` : ''}
          </div>`
        )
        .join('');
      box.querySelectorAll<HTMLButtonElement>('[data-stop]').forEach((b) =>
        b.addEventListener('click', () => this.actions.stopEvent(b.dataset.stop!))
      );
    }
    box.querySelectorAll<HTMLElement>('.gm-left').forEach((s) => {
      s.textContent = timeLeft(Number(s.dataset.ends), now);
    });
  }
}
