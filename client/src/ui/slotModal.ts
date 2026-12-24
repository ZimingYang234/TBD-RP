import {
  ITEMS_BY_ID,
  MYTHICS,
  MYTHICS_ENABLED,
  SLOT_FEVER_AFTER,
  SLOT_PITY_SPINS,
  SLOT_BOTE_START,
  SLOT_PRIZE_TABLE,
  SLOT_SYMBOLS,
  slotArt,
  slotCost,
  type MythicId,
  type PublicRoomState,
  type SlotPrize,
  type SlotSpinPayload,
  type SlotSymbol,
} from '@tbd/shared';
import { artHtml, itemHtml as itemPicture } from './art';
import { ICON_COIN, ICON_RAPHAEL, ICON_URIEL } from './icons';

const FACE: Record<SlotSymbol, string> = {
  moneda: '🪙',
  espada: '⚔️',
  pocion: '🧪',
  gema: '💎',
  estrella: '⭐',
};

/** Phase 42: the picture of a symbol, or its emoji until it exists. */
const faceHtml = (symbol: SlotSymbol): string => artHtml(slotArt(symbol), FACE[symbol]);

const MUTE_KEY = 'tbd_slot_muted';

export interface SlotCallbacks {
  onSpin: (ficha: boolean) => void;
  onFinish: (reroll: boolean[]) => void;
  onItemChoice: (action: 'sell' | 'swap', dropItemId?: string) => void;
  onClose: () => void;
}

type Stage = 'idle' | 'spinning' | 'hold' | 'result';

/** Phase 10: short sounds made with Web Audio (no audio files). */
class SlotSound {
  private ctx: AudioContext | null = null;
  public muted = localStorage.getItem(MUTE_KEY) === '1';

  private tone(freq: number, start: number, dur: number, type: OscillatorType = 'square', vol = 0.06): void {
    if (this.muted) return;
    try {
      if (!this.ctx) {
        const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!Ctor) return;
        this.ctx = new Ctor();
      }
      const ctx = this.ctx;
      if (ctx.state === 'suspended') void ctx.resume();
      const t = ctx.currentTime + start;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(vol, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    } catch {
      /* audio not available */
    }
  }

  public lever(): void {
    this.tone(220, 0, 0.08, 'sawtooth');
    this.tone(330, 0.06, 0.08, 'sawtooth');
  }
  public stop(): void {
    this.tone(160, 0, 0.07, 'triangle', 0.09);
  }
  public tension(): void {
    for (let i = 0; i < 6; i++) this.tone(440 + i * 40, i * 0.12, 0.08, 'square', 0.04);
  }
  public lose(): void {
    this.tone(200, 0, 0.18, 'triangle');
    this.tone(140, 0.16, 0.25, 'triangle');
  }
  public win(big: boolean): void {
    const notes = big ? [523, 659, 784, 1047] : [523, 659];
    notes.forEach((f, i) => this.tone(f, i * 0.09, 0.16, 'square'));
  }
  public jackpot(): void {
    const notes = [523, 659, 784, 1047, 784, 1047, 1319, 1568];
    notes.forEach((f, i) => this.tone(f, i * 0.1, 0.2, 'square', 0.07));
  }
}

export class SlotModal {
  private overlayEl: HTMLElement | null = null;
  private open = false;
  private stage: Stage = 'idle';
  private room: PublicRoomState | null = null;
  private myPlayerId: string | null = null;
  private reels: SlotSymbol[] = ['estrella', 'estrella', 'estrella'];
  private held = [false, false, false];
  private last: SlotSpinPayload | null = null;
  private pendingItem: SlotSpinPayload['pendingItem'] | null = null;
  private itemNote = '';
  private holdDeadline = 0;
  private countdownTimer: number | null = null;
  private timers: number[] = [];
  private readonly sound = new SlotSound();

  constructor(private readonly cb: SlotCallbacks) {}

  public isOpen(): boolean {
    return this.open;
  }

  public show(room: PublicRoomState, myPlayerId: string | null): void {
    this.room = room;
    this.myPlayerId = myPlayerId;
    this.open = true;
    this.stage = 'idle';
    this.last = null;
    this.itemNote = '';
    this.render();
  }

  /** Room changed (gold, Bote): refresh when nothing is animating. */
  public updateRoom(room: PublicRoomState): void {
    this.room = room;
    if (this.open && this.stage !== 'spinning') this.render();
  }

  public play(result: SlotSpinPayload): void {
    this.room = result.room;
    if (!this.open) return;
    this.clearTimers();
    if (result.stage === 'hold') {
      this.last = null;
      this.itemNote = '';
      this.held = [false, false, false];
      this.respinMask = null;
      this.holdDeadline = Date.now() + (result.holdMs ?? 20000);
      this.animate(result.reels, [true, true, true], () => {
        this.stage = 'hold';
        this.render();
        this.startCountdown();
      });
      return;
    }
    // done
    this.stopCountdown();
    const respun = result.respun ?? [false, false, false];
    this.respinMask = respun;
    const finish = () => {
      this.reels = [...result.reels];
      this.last = result;
      this.pendingItem = result.pendingItem ?? null;
      this.respinMask = null;
      this.stage = 'result';
      this.render();
      this.celebrate(result.prize);
    };
    if (respun.some(Boolean)) this.animate(result.reels, respun, finish);
    else finish();
  }

  public itemResolved(summary: string, room: PublicRoomState): void {
    this.room = room;
    this.pendingItem = null;
    this.itemNote = summary;
    if (this.open && this.stage !== 'spinning') this.render();
  }

  public hide(): void {
    if (!this.open) return;
    this.open = false;
    this.clearTimers();
    this.stopCountdown();
    this.stage = 'idle';
    this.pendingItem = null;
    this.overlayEl?.remove();
    this.overlayEl = null;
    this.cb.onClose();
  }

  private clearTimers(): void {
    this.timers.forEach((t) => window.clearTimeout(t));
    this.timers = [];
  }

  private later(ms: number, fn: () => void): void {
    this.timers.push(window.setTimeout(fn, ms));
  }

  private startCountdown(): void {
    this.stopCountdown();
    this.countdownTimer = window.setInterval(() => {
      const el = this.overlayEl?.querySelector<HTMLElement>('#slot-countdown');
      const left = Math.max(0, Math.ceil((this.holdDeadline - Date.now()) / 1000));
      if (el) el.textContent = `${left} s`;
      if (left <= 0) this.stopCountdown();
    }, 250);
  }

  private stopCountdown(): void {
    if (this.countdownTimer !== null) window.clearInterval(this.countdownTimer);
    this.countdownTimer = null;
  }

  /** Reels stop one by one; the last one slows down when the other two match. */
  private animate(target: SlotSymbol[], spin: boolean[], done: () => void): void {
    this.stage = 'spinning';
    this.render();
    this.sound.lever();
    const order = [0, 1, 2].filter((i) => spin[i]);
    let t = 600;
    order.forEach((idx, n) => {
      const isLast = n === order.length - 1;
      if (isLast && order.length >= 1) {
        const others = [0, 1, 2].filter((i) => i !== idx);
        const a = spin[others[0]] ? target[others[0]] : this.reels[others[0]];
        const b = spin[others[1]] ? target[others[1]] : this.reels[others[1]];
        if (a === b) {
          this.later(t - 150, () => {
            this.reelEl(idx)?.classList.add('slow');
            this.sound.tension();
          });
          t += 1000;
        }
      }
      this.later(t, () => {
        this.reels[idx] = target[idx];
        const el = this.reelEl(idx);
        if (el) {
          el.classList.remove('spinning', 'slow');
          el.querySelector('.slot-face')!.innerHTML = faceHtml(target[idx]);
          el.classList.add('stopped');
        }
        this.sound.stop();
      });
      t += 400;
    });
    this.later(t + 150, done);
  }

  private reelEl(i: number): HTMLElement | null {
    return this.overlayEl?.querySelector<HTMLElement>(`#slot-reel-${i}`) ?? null;
  }

  private celebrate(prize: SlotPrize): void {
    if (prize === 'none') {
      this.sound.lose();
      return;
    }
    if (prize === 'jackpot') {
      this.sound.jackpot();
      const card = this.overlayEl?.querySelector<HTMLElement>('.slot-card');
      card?.classList.add('slot-shake');
      this.later(900, () => card?.classList.remove('slot-shake'));
      this.goldRain();
      return;
    }
    this.sound.win(prize !== 'pair');
  }

  private goldRain(): void {
    if (!this.overlayEl) return;
    const rain = document.createElement('div');
    rain.className = 'slot-gold-rain';
    for (let i = 0; i < 40; i++) {
      const c = document.createElement('span');
      c.className = 'slot-gold-coin';
      c.textContent = '🪙';
      c.style.left = `${Math.random() * 100}%`;
      c.style.animationDelay = `${Math.random() * 0.9}s`;
      c.style.animationDuration = `${1.4 + Math.random() * 1.2}s`;
      rain.appendChild(c);
    }
    this.overlayEl.appendChild(rain);
    this.later(3200, () => rain.remove());
  }

  private glowClass(): string {
    if (this.stage !== 'result' || !this.last) return '';
    return `slot-glow-${this.last.prize}`;
  }

  private render(): void {
    if (!this.open) return;
    if (!this.overlayEl) {
      const el = document.createElement('div');
      el.id = 'slot-overlay';
      el.className = 'modal-overlay';
      document.body.appendChild(el);
      this.overlayEl = el;
    }

    const me = this.room?.players.find((p) => p.id === this.myPlayerId);
    const gold = me?.gold ?? 0;
    const level = me?.level ?? 1;
    const cost = slotCost(level);
    const fichas = me?.goldenTokens ?? 0;
    const pity = me?.slotPity ?? 0;
    const pityLeft = Math.max(1, SLOT_PITY_SPINS + 1 - pity);
    const fever = (me?.slotDry ?? 0) >= SLOT_FEVER_AFTER;
    const bote = this.room?.slotBote ?? SLOT_BOTE_START;
    const busy = this.stage === 'spinning' || this.stage === 'hold' || Boolean(this.pendingItem);
    const canSpin = !busy && gold >= cost;
    const canFicha = !busy && fichas > 0;
    const owned = me?.unlockedMythics ?? [];
    const mythicLine = owned.length > 0 ? owned.map((id) => MYTHICS[id].name).join(' · ') : 'Ninguno';

    const reelsHtml = [0, 1, 2]
      .map((i) => {
        const spinning = this.stage === 'spinning' && !this.isHeldDuringRespin(i);
        const held = this.stage === 'hold' && this.held[i];
        return `<button type="button" class="slot-reel ${spinning ? 'spinning' : ''} ${held ? 'held' : ''} ${this.stage === 'hold' ? 'holdable' : ''}" id="slot-reel-${i}" data-reel="${i}" ${this.stage === 'hold' ? '' : 'tabindex="-1"'}>
          <span class="slot-face">${faceHtml(this.reels[i])}</span>
          ${held ? '<span class="slot-held-tag">RETENIDO</span>' : ''}
        </button>`;
      })
      .join('');

    let resultHtml = '';
    if (this.stage === 'hold') {
      resultHtml = `<div class="slot-result slot-hold-box">
        <p><strong>Retener:</strong> toca los rodillos que quieres guardar y vuelve a girar el resto gratis, o quédate con esto.</p>
        <p class="slot-hold-timer">Se cobra solo en <span id="slot-countdown">${Math.max(0, Math.ceil((this.holdDeadline - Date.now()) / 1000))} s</span></p>
      </div>`;
    } else if (this.stage === 'result' && this.last) {
      const r = this.last;
      resultHtml = `<div class="slot-result ${r.jackpot ? 'jackpot' : ''} slot-prize-${r.prize}">
        ${r.jackpot ? `<div class="slot-jackpot">JACKPOT</div>` : ''}
        <p>${this.escape(r.summary)}</p>
        ${r.mythicId ? `<div class="slot-mythic-badge">${this.mythicIcon(r.mythicId)} ${this.escape(MYTHICS[r.mythicId].title)}</div>` : ''}
      </div>`;
    }
    if (this.itemNote) resultHtml += `<p class="slot-item-note">${this.escape(this.itemNote)}</p>`;

    let itemHtml = '';
    if (this.pendingItem) {
      const bag = Object.entries(me?.inventory ?? {}).filter(([, q]) => q > 0);
      const swaps = bag
        .map(([id, q]) => {
          const name = ITEMS_BY_ID[id]?.name ?? id;
          return `<button type="button" class="btn btn-secondary slot-swap-btn" data-drop="${this.escape(id)}">Tirar ${itemPicture(id)} ${this.escape(name)}${q > 1 ? ` (x${q})` : ''}</button>`;
        })
        .join('');
      itemHtml = `<div class="slot-item-choice">
        <p><strong>Mochila llena.</strong> Ganaste ${this.escape(this.pendingItem.itemName)}.</p>
        <button type="button" id="slot-sell-btn" class="btn">Vender por ${this.pendingItem.sellPrice} monedas</button>
        <p class="slot-swap-label">O cámbialo por algo de tu mochila:</p>
        <div class="slot-swap-list">${swaps}</div>
      </div>`;
    }

    let actions = '';
    if (this.stage === 'hold') {
      const anyFree = this.held.some((h) => !h);
      actions = `<div class="slot-actions">
        <button type="button" id="slot-respin-btn" class="btn" ${anyFree ? '' : 'disabled'}>Girar el resto (gratis)</button>
        <button type="button" id="slot-keep-btn" class="btn btn-secondary">Quedarme con esto</button>
      </div>`;
    } else {
      actions = `<div class="slot-actions">
        <button type="button" id="slot-spin-btn" class="btn" ${canSpin ? '' : 'disabled'}>Tirar (${cost} monedas)</button>
        <button type="button" id="slot-ficha-btn" class="btn btn-secondary slot-ficha-btn" ${canFicha ? '' : 'disabled'}>Ficha Dorada (${fichas})</button>
      </div>`;
    }

    const prizeRows = SLOT_PRIZE_TABLE.map(
      (row) => `<li class="slot-odd"><span>${row.symbols.map(faceHtml).join('')} ${this.escape(row.combo)}</span><strong>${this.escape(row.prize)}</strong></li>`
    ).join('');
    const symbolRow = SLOT_SYMBOLS.map((s) => `<span title="${s.label}">${faceHtml(s.id)} ${s.weight}/20</span>`).join(' ');

    this.overlayEl.innerHTML = `
      <div class="modal-card slot-card ${this.last?.jackpot && this.stage === 'result' ? 'slot-card-jackpot' : ''} ${this.glowClass()}" role="dialog" aria-modal="true">
        <div class="modal-header">
          <div>
            <div class="modal-kicker">Sala de la Fortuna</div>
            <h2 class="modal-title">Slot machine</h2>
          </div>
          <div class="slot-header-btns">
            <button type="button" id="slot-mute-btn" class="btn btn-secondary" title="Sonido">${this.sound.muted ? '🔇' : '🔊'}</button>
            <button type="button" id="slot-close-btn" class="btn btn-secondary">Cerrar</button>
          </div>
        </div>
        <div class="slot-bote">Bote: <strong>${bote}</strong> monedas</div>
        <div class="slot-layout">
          <div class="slot-machine">
            <div class="slot-reels">${reelsHtml}</div>
            ${resultHtml}
            ${itemHtml}
            ${actions}
            <p class="slot-status">
              <span class="stat-row-inline">${ICON_COIN} ${gold}</span>
              <span class="slot-pity">Jackpot asegurado en ${pityLeft}</span>
              ${fever ? '<span class="slot-fever">FIEBRE: Moneda x2</span>' : ''}
            </p>
            ${MYTHICS_ENABLED ? `<p class="slot-owned">Míticos: ${this.escape(mythicLine)}</p>` : ''}
          </div>
          <aside class="slot-odds">
            <h3>Premios</h3>
            <ul>${prizeRows}</ul>
            <p class="slot-symbols">${symbolRow}</p>
            <p class="slot-note">Una Ficha Dorada (1 por jefe vencido) tira gratis: si sale nada o pareja, te da un objeto del botín.</p>
          </aside>
        </div>
      </div>
    `;

    const q = <T extends HTMLElement>(sel: string) => this.overlayEl?.querySelector<T>(sel);
    q('#slot-close-btn')?.addEventListener('click', () => this.hide());
    q('#slot-mute-btn')?.addEventListener('click', () => {
      this.sound.muted = !this.sound.muted;
      localStorage.setItem(MUTE_KEY, this.sound.muted ? '1' : '0');
      this.render();
    });
    q('#slot-spin-btn')?.addEventListener('click', () => {
      if (canSpin) this.startSpin(false);
    });
    q('#slot-ficha-btn')?.addEventListener('click', () => {
      if (canFicha) this.startSpin(true);
    });
    q('#slot-respin-btn')?.addEventListener('click', () => {
      if (this.stage !== 'hold') return;
      this.stopCountdown();
      this.respinMask = this.held.map((h) => !h);
      this.cb.onFinish(this.respinMask);
    });
    q('#slot-keep-btn')?.addEventListener('click', () => {
      if (this.stage !== 'hold') return;
      this.stopCountdown();
      this.cb.onFinish([false, false, false]);
    });
    this.overlayEl.querySelectorAll<HTMLElement>('.slot-reel.holdable').forEach((el) => {
      el.addEventListener('click', () => {
        const i = Number(el.dataset.reel);
        this.held[i] = !this.held[i];
        this.render();
      });
    });
    q('#slot-sell-btn')?.addEventListener('click', () => this.cb.onItemChoice('sell'));
    this.overlayEl.querySelectorAll<HTMLElement>('.slot-swap-btn').forEach((el) => {
      el.addEventListener('click', () => {
        const id = el.dataset.drop;
        if (id) this.cb.onItemChoice('swap', id);
      });
    });
  }

  /** Reels kept still while the rest re-spin. */
  private respinMask: boolean[] | null = null;
  private isHeldDuringRespin(i: number): boolean {
    return this.respinMask ? !this.respinMask[i] : false;
  }

  private startSpin(ficha: boolean): void {
    this.respinMask = null;
    this.itemNote = '';
    this.cb.onSpin(ficha);
  }

  private mythicIcon(id: MythicId): string {
    return id === 'uriel' ? ICON_URIEL : ICON_RAPHAEL;
  }

  private escape(str: string): string {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }
}
