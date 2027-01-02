import { itemHtml } from './art';
import { drawWindow, windowHtml, windowLayer } from './window';

export interface SecretPortalReqs {
  hasFinalKey: boolean;
  hasSanctumKey: boolean;
  celestialDefeated: number;
}

export class SecretPortalModal {
  private overlayEl: HTMLElement | null = null;
  private open = false;

  constructor(private readonly onClosed: () => void) {}

  public isOpen(): boolean {
    return this.open;
  }

  public show(reqs: SecretPortalReqs): void {
    this.open = true;
    this.render(reqs);
  }

  public hide(): void {
    this.open = false;
    if (this.overlayEl) {
      this.overlayEl.remove();
      this.overlayEl = null;
    }
    this.onClosed();
  }

  private render(_reqs: SecretPortalReqs): void {
    if (!this.overlayEl) {
      this.overlayEl = windowLayer('secret-portal-overlay');
    }

    drawWindow(
      this.overlayEl,
      windowHtml({
        id: 'sp-title',
        title: 'Sala Secreta (?)',
        sub: 'Portal Sellado',
        close: 'sp-close-x',
        body: `<div class="parch win-text win-center"><span class="win-pic">${itemHtml('sanctum_key')}</span><p>Está sellado.</p></div>`,
        foot: '<button type="button" id="sp-ok-btn" class="wb gold">Entendido</button>',
      })
    );

    this.overlayEl.querySelector('#sp-close-x')?.addEventListener('click', () => this.hide());
    this.overlayEl.querySelector('#sp-ok-btn')?.addEventListener('click', () => this.hide());
  }
}
