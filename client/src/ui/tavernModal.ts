import {
  TAVERN_MAX_PLAYS,
  TAVERN_WINDOW_MS,
  type PublicRoomState,
  type TavernResultPayload,
} from '@tbd/shared';
import { itemHtml } from './art';
import { drawWindow, windowHtml, windowLayer } from './window';

export interface TavernModalCallbacks {
  onPlay: (bet: number) => void;
  onClosed: () => void;
}

const BET_OPTIONS = [5, 10, 20, 50];

export class TavernModal {
  private overlayEl: HTMLElement | null = null;
  private open = false;
  private lastResult: TavernResultPayload | null = null;

  constructor(private readonly callbacks: TavernModalCallbacks) {}

  public isOpen(): boolean {
    return this.open;
  }

  public show(room: PublicRoomState, myPlayerId: string | null): void {
    this.open = true;
    this.lastResult = null;
    this.render(room, myPlayerId);
  }

  public setResult(result: TavernResultPayload, myPlayerId: string | null): void {
    this.lastResult = result;
    if (this.open) {
      this.render(result.room, myPlayerId);
    }
  }

  public hide(): void {
    this.open = false;
    this.lastResult = null;
    if (this.overlayEl) {
      this.overlayEl.remove();
      this.overlayEl = null;
    }
    this.callbacks.onClosed();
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
      this.overlayEl = windowLayer('tavern-modal-overlay');
    }

    const myGold = me.gold ?? 0;
    const now = Date.now();
    const recentPlays = (me.tavernPlays ?? []).filter((ts) => now - ts < TAVERN_WINDOW_MS);
    const playsLeft = Math.max(0, TAVERN_MAX_PLAYS - recentPlays.length);
    const waitMin =
      playsLeft === 0 && recentPlays.length > 0
        ? Math.max(1, Math.ceil((Math.min(...recentPlays) + TAVERN_WINDOW_MS - now) / 60_000))
        : 0;

    const betButtonsHtml = BET_OPTIONS.map((bet) => {
      const disabled = myGold < bet || playsLeft <= 0;
      return `
        <button type="button" class="wb gold tavern-bet-btn" data-bet="${bet}" ${disabled ? 'disabled' : ''}>
          ${itemHtml('slot_moneda')}Apostar ${bet}
        </button>
      `;
    }).join('');

    const r = this.lastResult;
    const mood = r?.total === 12 ? 'crit' : r && r.net > 0 ? 'hit' : 'miss';
    const resultHtml = r
      ? `
        <div class="tv-dice ${mood}"><span class="die-box">${r.die1}</span><span class="die-box">${r.die2}</span></div>
        <div class="parch tv-note" role="status">
          <strong class="tv-${mood}">${r.total === 12 ? '¡BOTE x4!' : r.net > 0 ? '¡GANASTE x2!' : 'PERDISTE'}</strong>
          <p>${this.escapeHtml(r.headline)}</p>
          <p>Total: ${r.total} (apostaste ${r.bet} monedas)</p>
        </div>`
      : `
        <div class="tv-dice"><span class="die-box">?</span><span class="die-box">?</span></div>
        <div class="parch tv-note">
          <p>Salen 2 números del 1 al 6: <strong>8–11</strong> paga <strong>2x</strong> • <strong>12</strong> paga <strong>4x</strong> • <strong>2–7</strong> gana la taberna.</p>
        </div>`;

    drawWindow(
      this.overlayEl,
      windowHtml({
        id: 'tavern-title',
        title: 'Números de la Fortuna',
        sub: 'Minijuego de Taberna',
        close: null,
        cls: 'tavern',
        body: `
          <div class="tv-bar"><span>Tiradas: ${playsLeft}/${TAVERN_MAX_PLAYS}</span><span class="cm-gold">${itemHtml('slot_moneda')}${myGold} monedas</span></div>
          ${playsLeft === 0 ? `<p class="win-msg bad">Has usado tus ${TAVERN_MAX_PLAYS} tiradas (15 min). Podrás volver a tirar en ~${waitMin} min.</p>` : ''}
          <div class="tv-table">${resultHtml}</div>
          <div class="tavern-bets-grid">${betButtonsHtml}</div>`,
        foot: '<button type="button" id="tavern-close-btn" class="wb">Salir de la taberna</button>',
      })
    );

    this.overlayEl.querySelectorAll<HTMLButtonElement>('.tavern-bet-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const bet = Number(btn.dataset.bet);
        if (bet > 0) this.callbacks.onPlay(bet);
      });
    });

    this.overlayEl.querySelector('#tavern-close-btn')?.addEventListener('click', () => {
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
