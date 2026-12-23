import {
  DEFEND_DAMAGE_MULT,
  DMG_PER_ATK,
  DODGE_PERFECT_PCT,
  HEAVY_MULT,
  LUCK_STREAK_MULTS,
  PLAYER_CLASSES,
  POTION_HEAL_PCT,
  RACE_BASE_STATS,
  SPECIAL_MULT,
  WEAKNESS_DMG_BONUS,
  WEAKNESS_LABELS,
  type PlayerClass,
  type PublicPlayerState,
} from '@tbd/shared';

/**
 * Phase 11: practice fight run fully in the client against a dummy. No rewards, no server state.
 * One highlighted button per step; the step advances only when the player does the right thing.
 */

const DONE_KEY = 'tbd_tutorial_done';
const MAX_MS = 2 * 60 * 1000;
const DUMMY_HIT = 8;
const DUMMY_MAX_HP = 200;

type StepId = 'attack' | 'intent' | 'defend' | 'dodge' | 'special' | 'luck' | 'potion' | 'done';

interface Step {
  id: StepId;
  text: string;
  target: string;
}

export function tutorialDone(): boolean {
  try {
    return localStorage.getItem(DONE_KEY) === '1';
  } catch {
    return false;
  }
}

function markDone(): void {
  try {
    localStorage.setItem(DONE_KEY, '1');
  } catch {
    // ignore
  }
}

export class TutorialModal {
  private overlayEl: HTMLElement | null = null;
  private open = false;
  private stepIdx = 0;
  private hp = 24;
  private maxHp = 24;
  private atk = 4;
  private cls: PlayerClass = 'Fighter';
  private dummyHp = DUMMY_MAX_HP;
  private streak = 0;
  private feedback = '';
  private startedAt = 0;
  private clockTimer: number | null = null;
  private dodgeRaf: number | null = null;
  private dodgePos = 0;
  private dodgeDir = 1;
  private keyListener: ((e: KeyboardEvent) => void) | null = null;

  constructor(private readonly onClosed: () => void) {}

  public isOpen(): boolean {
    return this.open;
  }

  private steps(): Step[] {
    const special = PLAYER_CLASSES[this.cls].specialName;
    return [
      { id: 'attack', text: 'Pulsa Atacar para golpear al muñeco.', target: 'attack' },
      { id: 'intent', text: 'Arriba ves lo que hará el muñeco. Toca su intención.', target: 'intent' },
      { id: 'defend', text: `Viene un golpe pesado (x${HEAVY_MULT}). Pulsa Defender.`, target: 'defend' },
      { id: 'dodge', text: 'Te ataca otra vez. Pulsa Esquivar con la marca en la zona verde.', target: 'dodge' },
      { id: 'special', text: `Es débil a ${WEAKNESS_LABELS.skill}. Usa tu especial: ${special}.`, target: 'special' },
      { id: 'luck', text: 'Suerte es 50/50 y multiplica. Pulsa Suerte dos veces seguidas.', target: 'luck' },
      { id: 'potion', text: 'Tienes poca vida. Pulsa Poción para curarte.', target: 'potion' },
      { id: 'done', text: '¡Listo! Pulsa G cuando quieras para abrir el Grimorio.', target: 'finish' },
    ];
  }

  /** Start the practice fight. `me` gives class and stats; without it a Human Guerrero is used. */
  public show(me?: PublicPlayerState | null): void {
    const base = RACE_BASE_STATS[me?.race ?? 'Human'] ?? RACE_BASE_STATS.Human;
    this.cls = me?.playerClass ?? 'Fighter';
    this.maxHp = Math.max(1, me?.maxHp ?? base.hp);
    this.hp = this.maxHp;
    this.atk = me?.attackMod ?? base.atk;
    this.dummyHp = DUMMY_MAX_HP;
    this.stepIdx = 0;
    this.streak = 0;
    this.feedback = 'Combate de práctica: sin premios, sin riesgo.';
    this.open = true;
    this.startedAt = Date.now();
    if (this.clockTimer !== null) window.clearInterval(this.clockTimer);
    this.clockTimer = window.setInterval(() => {
      if (Date.now() - this.startedAt >= MAX_MS) this.hide();
      else this.updateClock();
    }, 1000);
    this.keyListener = (e: KeyboardEvent) => {
      if (this.steps()[this.stepIdx]?.id === 'dodge' && e.key === ' ') {
        e.preventDefault();
        this.act('dodge');
      }
    };
    window.addEventListener('keydown', this.keyListener);
    this.render();
  }

  public hide(): void {
    if (!this.open) return;
    this.open = false;
    markDone();
    if (this.clockTimer !== null) window.clearInterval(this.clockTimer);
    this.clockTimer = null;
    this.stopDodge();
    if (this.keyListener) window.removeEventListener('keydown', this.keyListener);
    this.keyListener = null;
    this.overlayEl?.remove();
    this.overlayEl = null;
    this.onClosed();
  }

  private baseDamage(): number {
    return Math.round(10 * (1 + this.atk * DMG_PER_ATK));
  }

  private specialMult(): number {
    if (this.cls === 'Rogue') return SPECIAL_MULT.rogue;
    if (this.cls === 'Wizard') return SPECIAL_MULT.wizard;
    return SPECIAL_MULT.fighterSingle;
  }

  private hitDummy(dmg: number): void {
    this.dummyHp = Math.max(1, this.dummyHp - dmg);
  }

  private next(): void {
    this.stepIdx += 1;
    const id = this.steps()[this.stepIdx]?.id;
    if (id === 'potion') this.hp = Math.max(1, Math.round(this.maxHp * 0.35));
    if (id === 'dodge') this.startDodge();
    this.render();
  }

  private act(action: string): void {
    const step = this.steps()[this.stepIdx];
    if (!step || action !== step.target) return;
    switch (step.id) {
      case 'attack': {
        const dmg = this.baseDamage();
        this.hitDummy(dmg);
        this.feedback = `Atacar: ${dmg} de daño. 2d6: con 3 o menos fallas, con 11+ es crítico.`;
        break;
      }
      case 'intent':
        this.feedback = 'La intención dice a quién ataca y si es un golpe pesado.';
        break;
      case 'defend': {
        const raw = Math.round(DUMMY_HIT * HEAVY_MULT);
        const taken = Math.round(raw * DEFEND_DAMAGE_MULT);
        this.hp = Math.max(1, this.hp - taken);
        this.feedback = `Defender: recibes ${taken} en vez de ${raw} (-${Math.round((1 - DEFEND_DAMAGE_MULT) * 100)}%).`;
        break;
      }
      case 'dodge': {
        const inZone = this.dodgePos >= 40 && this.dodgePos <= 60;
        if (!inZone) {
          this.feedback = 'Casi. Espera a que la marca esté en la zona verde.';
          this.render();
          return;
        }
        this.stopDodge();
        const taken = Math.round(DUMMY_HIT * (1 - DODGE_PERFECT_PCT / 100));
        this.hp = Math.max(1, this.hp - taken);
        this.feedback = `¡Esquiva perfecta! -${DODGE_PERFECT_PCT}% de daño: solo ${taken}.`;
        break;
      }
      case 'special': {
        const dmg = Math.round(this.baseDamage() * this.specialMult() * (1 + WEAKNESS_DMG_BONUS));
        this.hitDummy(dmg);
        this.feedback = `¡Punto débil! ${dmg} de daño (+${Math.round(WEAKNESS_DMG_BONUS * 100)}%). El especial tiene recarga.`;
        break;
      }
      case 'luck': {
        this.streak += 1;
        const mult = LUCK_STREAK_MULTS[Math.min(this.streak, LUCK_STREAK_MULTS.length) - 1];
        const dmg = Math.round(this.baseDamage() * mult);
        this.hitDummy(dmg);
        if (this.streak < 2) {
          this.feedback = `¡Acierto! Racha x${mult}: ${dmg} de daño. Otra vez.`;
          this.render();
          return;
        }
        this.feedback = `¡Racha x${mult}! ${dmg} de daño. Si fallas pierdes la racha y un poco de vida.`;
        break;
      }
      case 'potion': {
        const heal = Math.round(this.maxHp * POTION_HEAL_PCT);
        this.hp = Math.min(this.maxHp, this.hp + heal);
        this.feedback = `Poción: +${heal} de vida (${Math.round(POTION_HEAL_PCT * 100)}% de tu vida máxima).`;
        break;
      }
      case 'done':
        this.hide();
        return;
    }
    this.next();
  }

  private startDodge(): void {
    this.stopDodge();
    this.dodgePos = 0;
    this.dodgeDir = 1;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = now - last;
      last = now;
      this.dodgePos += this.dodgeDir * dt * 0.08;
      if (this.dodgePos >= 100) {
        this.dodgePos = 100;
        this.dodgeDir = -1;
      } else if (this.dodgePos <= 0) {
        this.dodgePos = 0;
        this.dodgeDir = 1;
      }
      const marker = this.overlayEl?.querySelector<HTMLElement>('.tut-dodge-marker');
      if (marker) marker.style.left = `${this.dodgePos}%`;
      this.dodgeRaf = requestAnimationFrame(tick);
    };
    this.dodgeRaf = requestAnimationFrame(tick);
  }

  private stopDodge(): void {
    if (this.dodgeRaf !== null) cancelAnimationFrame(this.dodgeRaf);
    this.dodgeRaf = null;
  }

  private updateClock(): void {
    const el = this.overlayEl?.querySelector('#tut-clock');
    if (!el) return;
    const left = Math.max(0, Math.ceil((MAX_MS - (Date.now() - this.startedAt)) / 1000));
    el.textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
  }

  private render(): void {
    if (!this.open) return;
    if (!this.overlayEl) {
      const el = document.createElement('div');
      el.id = 'tutorial-modal-overlay';
      el.className = 'modal-overlay';
      document.body.appendChild(el);
      this.overlayEl = el;
    }
    const steps = this.steps();
    const step = steps[this.stepIdx];
    const target = step?.target ?? '';
    const btn = (action: string, label: string) =>
      `<button type="button" class="btn tut-btn ${target === action ? 'tut-glow' : ''}" data-tut="${action}" ${target === action ? '' : 'disabled'}>${label}</button>`;
    const intentHeavy = step && (step.id === 'intent' || step.id === 'defend');
    const intentText = intentHeavy
      ? `⚠ Golpe pesado a ti (x${HEAVY_MULT})`
      : step?.id === 'dodge'
        ? '→ Ataque a ti'
        : '→ Ataque normal';
    const pctHp = Math.round((this.hp / this.maxHp) * 100);
    const pctDummy = Math.round((this.dummyHp / DUMMY_MAX_HP) * 100);
    const showWeak = this.stepIdx >= steps.findIndex((s) => s.id === 'special');

    this.overlayEl.innerHTML = `
      <div class="modal-card tutorial-modal-card" role="dialog" aria-modal="true" aria-labelledby="tutorial-title">
        <div class="modal-header">
          <div>
            <div class="modal-kicker">Práctica • Paso ${Math.min(this.stepIdx + 1, steps.length)}/${steps.length} • <span id="tut-clock"></span></div>
            <h2 id="tutorial-title" class="modal-title">Tutorial</h2>
          </div>
          <button type="button" id="tutorial-skip-btn" class="btn btn-secondary">Saltar</button>
        </div>
        <div class="tut-step"></div>
        <div class="tut-arena">
          <div class="tut-card">
            <div class="tut-name">Muñeco de práctica ${showWeak ? `<span class="tut-weak">Débil: ${WEAKNESS_LABELS.skill}</span>` : ''}</div>
            <div class="hp-bar"><div class="hp-fill" style="width:${pctDummy}%"></div></div>
            <button type="button" class="tut-intent ${target === 'intent' ? 'tut-glow' : ''}" data-tut="intent" ${target === 'intent' ? '' : 'disabled'}>${intentText}</button>
          </div>
          <div class="tut-card">
            <div class="tut-name">Tú (${PLAYER_CLASSES[this.cls].name})${this.streak > 0 ? ` • Racha x${LUCK_STREAK_MULTS[Math.min(this.streak, LUCK_STREAK_MULTS.length) - 1]}` : ''}</div>
            <div class="hp-bar"><div class="hp-fill" style="width:${pctHp}%"></div></div>
            <div class="tut-hp">${this.hp}/${this.maxHp} de vida</div>
          </div>
        </div>
        <div class="cc-feedback tut-feedback"></div>
        ${
          step?.id === 'dodge'
            ? `<div class="tut-dodge"><div class="tut-dodge-zone"></div><div class="tut-dodge-marker" style="left:${this.dodgePos}%"></div></div>`
            : ''
        }
        <div class="tut-actions">
          ${btn('attack', 'Atacar')}
          ${btn('defend', 'Defender')}
          ${btn('special', PLAYER_CLASSES[this.cls].specialName)}
          ${btn('luck', 'Suerte')}
          ${btn('potion', 'Poción')}
          ${step?.id === 'dodge' ? btn('dodge', 'Esquivar (Espacio)') : ''}
          ${step?.id === 'done' ? btn('finish', '¡A jugar!') : ''}
        </div>
      </div>
    `;
    const stepEl = this.overlayEl.querySelector('.tut-step');
    if (stepEl) stepEl.textContent = step?.text ?? '';
    const fbEl = this.overlayEl.querySelector('.tut-feedback');
    if (fbEl) fbEl.textContent = this.feedback;
    this.updateClock();
    this.overlayEl.querySelector('#tutorial-skip-btn')?.addEventListener('click', () => this.hide());
    this.overlayEl.querySelectorAll<HTMLButtonElement>('[data-tut]').forEach((b) => {
      b.addEventListener('click', () => {
        const a = b.dataset.tut ?? '';
        if (a === 'finish') this.hide();
        else this.act(a);
      });
    });
  }
}
