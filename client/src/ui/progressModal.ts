import type { PublicRoomState } from '@tbd/shared';
import { drawWindow, windowHtml, windowLayer } from './window';

const LOCAL_SAVE_KEY = 'tbd_rpg_saved_progress_v1';

export interface ProgressModalCallbacks {
  onRequestSaveCode: () => void;
  onLoadSaveCode: (saveCode: string) => void;
  onResetProgress: () => void;
  onClosed: () => void;
}

export class ProgressModal {
  private overlayEl: HTMLElement | null = null;
  private open = false;
  private generatedCode = '';
  private statusMsg: string | null = null;
  private confirmReset = false;

  constructor(private readonly callbacks: ProgressModalCallbacks) {}

  public isOpen(): boolean {
    return this.open;
  }

  public show(room: PublicRoomState, myPlayerId: string | null): void {
    this.open = true;
    this.statusMsg = null;
    this.confirmReset = false;
    this.render(room, myPlayerId);
  }

  public setGeneratedCode(code: string, room: PublicRoomState | null, myPlayerId: string | null): void {
    this.generatedCode = code;
    try {
      window.localStorage.setItem(LOCAL_SAVE_KEY, code);
      this.statusMsg = 'Progreso guardado en este navegador y código generado.';
    } catch {
      this.statusMsg = 'Código de guardado generado. ¡Cópialo para no perderlo!';
    }
    if (this.open && room) {
      this.render(room, myPlayerId);
    }
  }

  public hide(): void {
    this.open = false;
    this.confirmReset = false;
    if (this.overlayEl) {
      this.overlayEl.remove();
      this.overlayEl = null;
    }
    this.callbacks.onClosed();
  }

  private getLocalSavedCode(): string {
    try {
      return window.localStorage.getItem(LOCAL_SAVE_KEY) ?? '';
    } catch {
      return '';
    }
  }

  public render(room: PublicRoomState | null, myPlayerId: string | null): void {
    if (!this.open || !room || !myPlayerId) return;
    if (room.phase !== 'playing') {
      this.hide();
      return;
    }

    const me = room.players.find((p) => p.id === myPlayerId);
    if (!me) {
      this.hide();
      return;
    }

    if (!this.overlayEl) {
      this.overlayEl = windowLayer('progress-modal-overlay');
    }

    const localSaved = this.getLocalSavedCode();

    drawWindow(
      this.overlayEl,
      windowHtml({
        id: 'prog-title',
        title: 'Guardar y Reiniciar Progreso',
        sub: `Personaje • Nivel ${me.level ?? 1}`,
        close: 'prog-close-x',
        body: `
          ${this.statusMsg ? `<p class="win-msg ok">${this.escapeHtml(this.statusMsg)}</p>` : ''}
          <section class="parch win-form">
            <h3 class="mn-h">1. Guardar Progreso (Código portátil)</h3>
            <p>Guarda tu nivel, monedas, mochila, armas y habilidades. Puedes usar este código otro día o en otro Chromebook.</p>
            <div class="win-row">
              <button type="button" id="prog-gen-btn" class="wb gold">Guardar progreso</button>
              ${this.generatedCode ? '<button type="button" id="prog-copy-btn" class="wb">Copiar código</button>' : ''}
            </div>
            ${this.generatedCode ? `<input id="prog-code-out" class="hole" type="text" readonly value="${this.escapeHtml(this.generatedCode)}" aria-label="Código" />` : ''}
          </section>
          <section class="parch win-form">
            <h3 class="mn-h">2. Cargar Progreso</h3>
            <div class="win-row">
              <input id="prog-code-in" class="hole" type="text" placeholder="Pega tu código TBD2-..." aria-label="Código" />
              <button type="button" id="prog-load-btn" class="wb">Cargar</button>
            </div>
            ${localSaved ? '<button type="button" id="prog-load-local-btn" class="wb">Cargar último guardado de este navegador</button>' : ''}
          </section>
          <section class="parch win-form">
            <h3 class="mn-h">3. Reiniciar Progreso</h3>
            <p>Vuelve tu personaje a Nivel 1, 20 monedas y mochila vacía.</p>
            <button type="button" id="prog-reset-btn" class="wb red">${this.confirmReset ? '¿Seguro? Pulsa otra vez para reiniciar' : 'Reiniciar progreso'}</button>
          </section>`,
      })
    );

    this.overlayEl.querySelector('#prog-close-x')?.addEventListener('click', () => this.hide());
    this.overlayEl.querySelector('#prog-gen-btn')?.addEventListener('click', () => {
      this.callbacks.onRequestSaveCode();
    });
    this.overlayEl.querySelector('#prog-copy-btn')?.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(this.generatedCode);
        const btn = this.overlayEl?.querySelector('#prog-copy-btn');
        if (btn) btn.textContent = '¡Copiado!';
      } catch {
        // ignore
      }
    });
    this.overlayEl.querySelector('#prog-load-btn')?.addEventListener('click', () => {
      const input = this.overlayEl?.querySelector<HTMLInputElement>('#prog-code-in');
      const code = input?.value.trim() ?? '';
      if (!code) return;
      this.callbacks.onLoadSaveCode(code);
      this.hide();
    });
    this.overlayEl.querySelector('#prog-load-local-btn')?.addEventListener('click', () => {
      if (!localSaved) return;
      this.callbacks.onLoadSaveCode(localSaved);
      this.hide();
    });
    this.overlayEl.querySelector('#prog-reset-btn')?.addEventListener('click', () => {
      if (!this.confirmReset) {
        this.confirmReset = true;
        this.render(room, myPlayerId);
        return;
      }
      this.callbacks.onResetProgress();
      this.hide();
    });
  }

  private escapeHtml(str: string): string {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }
}
