import { worldLevelLabel, type RiskPassPrompt } from '@tbd/shared';
import { itemHtml } from './art';
import { drawWindow, windowHtml, windowLayer } from './window';

function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c);
}

/** Phase 6: confirm card for entering a world early (Pase de Riesgo). */
export class RiskPassModal {
  private overlayEl: HTMLElement | null = null;
  private open = false;

  constructor(
    private readonly callbacks: {
      onConfirm: (portalX: number, portalY: number) => void;
      onClosed: () => void;
    }
  ) {}

  public isOpen(): boolean {
    return this.open;
  }

  public show(prompt: RiskPassPrompt): void {
    this.open = true;
    this.render(prompt);
  }

  public hide(): void {
    const wasOpen = this.open;
    this.open = false;
    if (this.overlayEl) {
      this.overlayEl.remove();
      this.overlayEl = null;
    }
    if (wasOpen) this.callbacks.onClosed();
  }

  private render(p: RiskPassPrompt): void {
    if (!this.overlayEl) {
      this.overlayEl = windowLayer('risk-pass-overlay');
    }
    const canPay = p.payerGold >= p.price;
    const gold = itemHtml('slot_moneda');
    drawWindow(
      this.overlayEl,
      windowHtml({
        id: 'rp-title',
        title: `Pase de Riesgo: ${escapeHtml(p.targetName)}`,
        sub: '<b class="win-danger">Zona peligrosa</b>',
        close: 'rp-close-x',
        body: `
          <div class="parch win-text">
            <p>Tu grupo aún no tiene el nivel para este mundo. Puedes entrar antes pagando el pase para todo el grupo.</p>
            <dl class="win-facts">
              <div><dt>Precio</dt><dd>${gold}${p.price} monedas</dd></div>
              <div><dt>Nivel recomendado</dt><dd>${p.recommendedLevel}+</dd></div>
              <div><dt>Mundo</dt><dd>${escapeHtml(worldLevelLabel(p.minLv, p.maxLv, p.tier))}</dd></div>
              <div><dt>Tu oro</dt><dd>${gold}${p.payerGold}</dd></div>
            </dl>
            <p>Los enemigos serán más fuertes que vosotros. Se paga una sola vez por mundo; después el portal queda abierto.</p>
            ${canPay ? '' : `<div class="item-curse-warn">Te faltan ${p.price - p.payerGold} monedas.</div>`}
          </div>`,
        foot: `
          <button type="button" id="rp-cancel-btn" class="wb">Cancelar</button>
          <button type="button" id="rp-ok-btn" class="wb gold" ${canPay ? '' : 'disabled'}>Pagar ${p.price} y entrar</button>`,
      })
    );
    this.overlayEl.querySelector('#rp-close-x')?.addEventListener('click', () => this.hide());
    this.overlayEl.querySelector('#rp-cancel-btn')?.addEventListener('click', () => this.hide());
    this.overlayEl.querySelector('#rp-ok-btn')?.addEventListener('click', () => {
      this.callbacks.onConfirm(p.portalX, p.portalY);
      this.hide();
    });
  }
}
