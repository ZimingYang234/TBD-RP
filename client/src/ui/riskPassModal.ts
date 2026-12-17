import { worldLevelLabel, type RiskPassPrompt } from '@tbd/shared';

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
      const el = document.createElement('div');
      el.id = 'risk-pass-overlay';
      el.className = 'modal-overlay';
      document.body.appendChild(el);
      this.overlayEl = el;
    }
    const canPay = p.payerGold >= p.price;
    this.overlayEl.innerHTML = `
      <div class="modal-card shop-modal-card risk-pass-card" role="dialog" aria-modal="true" aria-labelledby="rp-title">
        <div class="modal-header">
          <div>
            <div class="modal-kicker risk-pass-kicker">Zona peligrosa</div>
            <h2 id="rp-title" class="modal-title">Pase de Riesgo: ${escapeHtml(p.targetName)}</h2>
          </div>
          <button type="button" id="rp-close-x" class="btn btn-secondary">Cerrar</button>
        </div>
        <p class="modal-narration">Tu grupo aún no tiene el nivel para este mundo. Puedes entrar antes pagando el pase para todo el grupo.</p>
        <div class="risk-pass-grid">
          <div><span class="field-label">Precio</span><strong>${p.price} monedas</strong></div>
          <div><span class="field-label">Nivel recomendado</span><strong>${p.recommendedLevel}+</strong></div>
          <div><span class="field-label">Mundo</span><strong>${escapeHtml(worldLevelLabel(p.minLv, p.maxLv, p.tier))}</strong></div>
          <div><span class="field-label">Tu oro</span><strong>${p.payerGold}</strong></div>
        </div>
        <p class="modal-narration risk-pass-warn">Los enemigos serán más fuertes que vosotros. Se paga una sola vez por mundo; después el portal queda abierto.</p>
        ${canPay ? '' : `<div class="item-curse-warn">Te faltan ${p.price - p.payerGold} monedas.</div>`}
        <div class="modal-footer" style="justify-content: flex-end; gap: 8px;">
          <button type="button" id="rp-cancel-btn" class="btn btn-secondary">Cancelar</button>
          <button type="button" id="rp-ok-btn" class="btn" ${canPay ? '' : 'disabled'}>Pagar ${p.price} y entrar</button>
        </div>
      </div>
    `;
    this.overlayEl.querySelector('#rp-close-x')?.addEventListener('click', () => this.hide());
    this.overlayEl.querySelector('#rp-cancel-btn')?.addEventListener('click', () => this.hide());
    this.overlayEl.querySelector('#rp-ok-btn')?.addEventListener('click', () => {
      this.callbacks.onConfirm(p.portalX, p.portalY);
      this.hide();
    });
  }
}
