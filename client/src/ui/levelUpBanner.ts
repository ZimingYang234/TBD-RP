import {
  FX_LEVEL_UP_CHEST_MS,
  FX_LEVEL_UP_MS,
  POWER_PER_LEVEL,
  RARITY_COLORS,
  RARITY_LABELS,
  type LevelUpPayload,
  type MilestoneReward,
} from '@tbd/shared';
import { artHtml, itemHtml } from './art';
import { fxReduced } from './combatFx';
import { decimal } from './itemText';
import { menuIcon } from './menuTabs';

/** A tap or key right after it appears was meant for the game, not for the banner. */
const MIN_OPEN_MS = 600;

/** Phase 20: full-screen gold "¡Nivel X!" with stat gains, unlocks and milestone chests. */
export class LevelUpBanner {
  private el: HTMLElement | null = null;
  private timer: number | null = null;
  private openedAt = 0;
  private queue: LevelUpPayload[] = [];

  constructor(private readonly onClosed: () => void) {}

  public isOpen(): boolean {
    return this.el !== null;
  }

  public show(up: LevelUpPayload): void {
    if (this.el) {
      this.queue.push(up);
      return;
    }
    const pic = (item: string, emoji: string): string => artHtml({ type: 'items', id: item }, emoji);
    const gains = [
      up.gains.hp > 0 ? `${menuIcon('vida')} +${up.gains.hp} Vida` : '',
      up.toLevel > up.fromLevel ? `${pic('gruk_garrote', '⚔️')} +${decimal((up.toLevel - up.fromLevel) * POWER_PER_LEVEL)} Poder` : '',
      up.gains.atk > 0 ? `${pic('guanteletes_de_forja', '💪')} +${up.gains.atk} Ataque` : '',
      up.gains.def > 0 ? `${pic('armor_woodshield', '🛡️')} +${up.gains.def} Defensa` : '',
    ].filter(Boolean);
    const el = document.createElement('div');
    el.className = `level-up${fxReduced() ? ' level-up-static' : ''}`;
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-label', `Nivel ${up.toLevel}`);
    el.innerHTML = `
      <div class="level-up-band parch">
        <div class="level-up-title ribbon">¡Nivel ${up.toLevel}!</div>
        <div class="level-up-gains">${gains.map((g) => `<span>${g}</span>`).join('')}</div>
        ${up.unlocks.length ? `<div class="level-up-unlocks">${this.countSame(up.unlocks).map((u) => `<div>${pic('floor_key', '🔓')} ${this.escapeHtml(u)}</div>`).join('')}</div>` : ''}
        ${up.title ? `<div class="level-up-newtitle">Nuevo título: <strong>${this.escapeHtml(up.title)}</strong></div>` : ''}
        ${up.milestones.map((m) => this.chestHtml(m)).join('')}
        <div class="level-up-hint">Toca para seguir</div>
      </div>`;
    el.addEventListener('click', () => this.tryClose());
    window.addEventListener('keydown', this.onKey, true);
    document.body.appendChild(el);
    this.el = el;
    this.openedAt = Date.now();
    this.timer = window.setTimeout(() => this.close(), up.milestones.length ? FX_LEVEL_UP_CHEST_MS : FX_LEVEL_UP_MS);
  }

  /** Closes everything at once (a fight starts, the player leaves the room). */
  public dismiss(): void {
    this.queue = [];
    this.close();
  }

  private chestHtml(m: MilestoneReward): string {
    const item = m.itemName
      ? ` · ${m.itemId ? `${itemHtml(m.itemId)} ` : ''}${this.escapeHtml(m.itemName)}${m.soldFor ? ` (mochila llena: vendido por ${m.soldFor})` : ''}`
      : '';
    return `
      <div class="level-up-chest" style="--rar:${RARITY_COLORS[m.rarity]}">
        🎁 <strong class="rar-ink">Cofre ${RARITY_LABELS[m.rarity]}</strong> de nivel ${m.level}: +${m.gold} oro${item}
      </div>`;
  }

  /** Several levels at once can unlock the same thing twice. */
  private countSame(list: string[]): string[] {
    const counts = new Map<string, number>();
    for (const u of list) counts.set(u, (counts.get(u) ?? 0) + 1);
    return [...counts].map(([u, n]) => (n > 1 ? `${u} (x${n})` : u));
  }

  private onKey = (e: KeyboardEvent): void => {
    if (e.key !== 'Enter' && e.key !== ' ' && e.key !== 'Escape') return;
    e.preventDefault();
    e.stopPropagation();
    if (!e.repeat) this.tryClose();
  };

  private tryClose(): void {
    if (Date.now() - this.openedAt >= MIN_OPEN_MS) this.close();
  }

  private close(): void {
    if (!this.el) return;
    if (this.timer !== null) window.clearTimeout(this.timer);
    this.timer = null;
    window.removeEventListener('keydown', this.onKey, true);
    this.el.remove();
    this.el = null;
    const next = this.queue.shift();
    if (next) this.show(next);
    else this.onClosed();
  }

  private escapeHtml(str: string): string {
    return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
}
