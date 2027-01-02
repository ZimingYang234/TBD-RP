// Phase 45: the rule of a world (Trampas Trasgas, Suelo Ardiente...) where the players can see it.
import { REGION_TRAITS, dangerLabel, traitArt, type RegionMap, type RegionCombatState } from '@tbd/shared';
import { artHtml } from './art';
import { floatNumber, fxReduced } from './combatFx';
import { picText } from './picText';
import { escapeHtml } from './itemText';

const CARD_MS = 2000;
const FLASH_MS = 600;

/** Picture of the rule, or its emoji. */
export function ruleIconHtml(regionId: string): string {
  const trait = REGION_TRAITS[regionId];
  return trait ? artHtml(traitArt(regionId), trait.emoji, 'art-node') : '';
}

/** What the banner on entering a map says: its name, a warning when it is too hard, and its rule in one line. */
export function mapBanner(map: Pick<RegionMap, 'id' | 'name' | 'subtitle' | 'modifierLabel'>): { title: string; subtitle: string; danger: boolean; ruleHtml: string } {
  const trait = REGION_TRAITS[map.id];
  const danger = dangerLabel(map.id);
  return {
    title: map.name,
    subtitle: danger ?? map.subtitle,
    danger: danger !== null,
    ruleHtml: trait
      ? `<span class="rule-pic">${ruleIconHtml(map.id)}</span><span><b class="rar-ink" style="--rar:${trait.color}">${escapeHtml(trait.name)}.</b> ${escapeHtml(trait.short)}</span>`
      : escapeHtml(map.modifierLabel ?? ''),
  };
}

/** The rule in a fight: a card when it starts, an icon in the corner, and a flash when it triggers. */
export class CombatRule {
  private combatId: string | null = null;
  private seen = 0;
  private open = false;
  private more = false;

  /** The icon in the corner. `live`: how the rule stands this round. */
  html(region: RegionCombatState | null | undefined, live: string[]): string {
    const trait = region && REGION_TRAITS[region.id];
    if (!region || !trait) return '';
    return `<div class="rule-chip${this.open ? ' open' : ''}${this.more ? ' more' : ''}" style="--rule:${trait.color};--rar:${trait.color}">
      <button type="button" class="rule-chip-btn" data-rule="open" aria-expanded="${this.open}" aria-label="Regla de la zona: ${escapeHtml(trait.name)}">
        <span class="rule-pic">${ruleIconHtml(region.id)}</span>${live.length ? `<span class="rule-live">${picText(escapeHtml(live.join(' · ')))}</span>` : ''}
      </button>
      <div class="rule-pop parch">
        <strong class="rar-ink">${escapeHtml(trait.name)}</strong>
        <p>${escapeHtml(trait.short)}</p>
        ${live.length ? `<p class="rule-now">${picText(escapeHtml(live.join(' · ')))}</p>` : ''}
        <ul>${trait.details.map((line) => `<li>${escapeHtml(line)}</li>`).join('')}</ul>
        <button type="button" class="wb" data-rule="more">${this.more ? 'Ver menos' : 'Ver más'}</button>
      </div>
    </div>`;
  }

  bind(root: HTMLElement): void {
    const chip = root.querySelector<HTMLElement>('.rule-chip');
    chip?.addEventListener('click', (e) => {
      const what = (e.target as HTMLElement).closest<HTMLElement>('[data-rule]')?.dataset.rule;
      if (!what) return;
      e.stopPropagation();
      if (what === 'more') {
        this.more = !this.more;
        this.open = true;
      } else {
        this.open = !this.open;
        this.more = false;
      }
      chip.classList.toggle('open', this.open);
      chip.classList.toggle('more', this.more);
      chip.querySelector('.rule-chip-btn')!.setAttribute('aria-expanded', String(this.open));
      chip.querySelector('[data-rule="more"]')!.textContent = this.more ? 'Ver menos' : 'Ver más';
    });
  }

  /** After each render: the card of a new fight (after `wait` ms), or what the rule has just done. */
  play(combatId: string, round: number, region: RegionCombatState | null | undefined, unitOf: (id: string) => Element | null, scene: Element | null, wait = 0): void {
    const procs = region?.procs ?? [];
    const last = procs.at(-1)?.n ?? 0;
    const trait = region && REGION_TRAITS[region.id];
    if (this.combatId !== combatId) {
      this.combatId = combatId;
      this.seen = last;
      this.open = false;
      this.more = false;
      if (region && trait && round === 1) window.setTimeout(() => this.showCard(region.id), wait);
      return;
    }
    const fresh = procs.filter((p) => p.n > this.seen);
    this.seen = last;
    if (!trait || !fresh.length) return;
    if (!fxReduced()) {
      const flash = document.createElement('div');
      flash.className = 'rule-flash';
      flash.style.setProperty('--rule', trait.color);
      document.body.appendChild(flash);
      window.setTimeout(() => flash.remove(), FLASH_MS);
    }
    fresh.forEach((p, i) => floatNumber((p.id ? unitOf(p.id) : null) ?? scene, p.text, 'rule', i + 1, trait.color));
  }

  private showCard(regionId: string): void {
    const trait = REGION_TRAITS[regionId];
    document.querySelector('.rule-card')?.remove();
    const card = document.createElement('div');
    card.className = 'rule-card parch';
    card.setAttribute('role', 'status');
    card.style.setProperty('--rar', trait.color);
    card.innerHTML = `<span class="rule-pic">${ruleIconHtml(regionId)}</span><div><strong class="rar-ink">${escapeHtml(trait.name)}</strong><p>${escapeHtml(trait.short)}</p></div>`;
    document.body.appendChild(card);
    window.setTimeout(() => card.classList.add('out'), CARD_MS - 250);
    window.setTimeout(() => card.remove(), CARD_MS);
  }
}
