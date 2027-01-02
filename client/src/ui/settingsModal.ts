// Phase 56: the gear: quality, sounds, the room, saving, the tutorial, the help and leaving. In the lobby, only what makes sense there.
import { closeHtml, menuIcon } from './menuTabs';
import { getSavedQuality, renderQualityControl, type GraphicsQuality } from './quality';
import { setUiSound, uiSound, uiSoundOn } from './uiSound';

export interface SettingsOptions {
  onQuality: (quality: GraphicsQuality) => void;
  onTutorial: () => void;
  onHelp: () => void;
  onProgress: () => void;
  onCopyCode: () => void;
  onLeave: () => void;
  onClosed: () => void;
}

export class SettingsModal {
  private el: HTMLElement | null = null;

  constructor(private readonly opts: SettingsOptions) {}

  public isOpen(): boolean {
    return this.el !== null;
  }

  /** `room`: its code; null in the lobby. */
  public show(room: string | null, net: string): void {
    if (this.el) return;
    const el = document.createElement('div');
    el.id = 'settings-overlay';
    el.className = 'modal-overlay mn-overlay';
    const btn = (act: string, text: string): string => `<button type="button" class="wb" data-act="${act}">${text}</button>`;
    el.innerHTML = `
      <div class="mn mn-small" role="dialog" aria-modal="true" aria-labelledby="settings-title">
        <div class="frame st-box">
          ${closeHtml()}
          <h2 id="settings-title" class="ribbon">Ajustes</h2>
          ${room ? `<div class="st-row"><span>Sala</span><button type="button" class="wb st-code" data-act="code" title="Copiar el código">${room}</button></div>` : ''}
          <div class="st-row"><span>Calidad</span><div id="settings-quality"></div></div>
          <div class="st-row"><span>Sonidos del menú</span><button type="button" class="wb" data-act="sound" aria-pressed="${uiSoundOn()}">${uiSoundOn() ? 'Sí' : 'No'}</button></div>
          ${room ? `<div class="st-row"><span>Conexión</span><em id="hud-net-status">${net}</em></div>` : ''}
          <div class="st-btns">
            ${btn('tutorial', room ? 'Tutorial' : 'Cómo jugar')}
            ${room ? btn('help', 'Ayuda (H)') + btn('progress', 'Guardar / Reiniciar') : ''}
            ${room ? btn('leave', `${menuIcon('salir')}Salir de la sala`) : ''}
          </div>
        </div>
      </div>`;
    el.addEventListener('click', (e) => this.onClick(e));
    document.body.appendChild(el);
    window.addEventListener('keydown', this.onKey);
    this.el = el;
    renderQualityControl(el.querySelector<HTMLElement>('#settings-quality')!, getSavedQuality(), this.opts.onQuality);
    el.querySelector<HTMLElement>('[data-close]')?.focus({ preventScroll: true });
  }

  public hide(): void {
    if (!this.el) return;
    window.removeEventListener('keydown', this.onKey);
    this.el.remove();
    this.el = null;
    this.opts.onClosed();
  }

  private onClick(e: MouseEvent): void {
    const target = e.target as HTMLElement;
    if (target === this.el || target.closest('[data-close]')) return this.hide();
    const btn = target.closest<HTMLElement>('[data-act]');
    const act = btn?.dataset.act;
    if (!btn || !act) return;
    if (act === 'sound') {
      setUiSound(!uiSoundOn());
      btn.textContent = uiSoundOn() ? 'Sí' : 'No';
      btn.setAttribute('aria-pressed', String(uiSoundOn()));
      uiSound('wood');
      return;
    }
    if (act === 'code') {
      this.opts.onCopyCode();
      return;
    }
    this.hide();
    if (act === 'tutorial') this.opts.onTutorial();
    else if (act === 'help') this.opts.onHelp();
    else if (act === 'progress') this.opts.onProgress();
    else if (act === 'leave') this.opts.onLeave();
  }

  private readonly onKey = (e: KeyboardEvent): void => {
    if (e.key === 'Escape') this.hide();
  };
}
