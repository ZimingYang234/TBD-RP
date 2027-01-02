import { SUBCLASSES, TREE_SKILLS, type Race, type SubclassId } from '@tbd/shared';
import { skillHtml } from './art';
import { heroSprite } from './heroSprite';
import { drawWindow, windowHtml, windowLayer } from './window';

const BY_RACE: Record<Race, SubclassId[]> = {
  Human: ['knight', 'rogue', 'mage'],
  Elf: ['explorer', 'summoner', 'dancer'],
  Dwarf: ['guardian', 'forgemaster', 'berserker'],
};

/** Phase 57: three heroes stand; the one picked steps forward and its skills are read below. It is chosen with the button. */
export class SubclassModal {
  private overlayEl: HTMLElement | null = null;
  private open = false;
  private race: Race = 'Human';
  private picked: SubclassId = 'knight';

  constructor(private readonly onChoose: (id: SubclassId) => void) {}

  public isOpen(): boolean {
    return this.open;
  }

  public show(race: Race): void {
    if (this.open) return;
    this.open = true;
    this.race = race;
    this.picked = BY_RACE[race][1];
    this.render();
  }

  private render(): void {
    this.overlayEl ??= windowLayer('subclass-overlay');
    const def = SUBCLASSES[this.picked];
    const skills = TREE_SKILLS.filter((s) => s.subclass === this.picked && s.tier === 1);
    drawWindow(
      this.overlayEl,
      windowHtml({
        id: 'subclass-title',
        title: 'Elige tu subclase',
        sub: 'Nivel 5',
        close: null,
        plain: true,
        cls: 'sc',
        body: `
          <div class="lb-heroes" role="group" aria-label="Subclases">${BY_RACE[this.race]
            .map((id) => {
              const on = id === this.picked;
              return `<button type="button" class="lb-hero${on ? ' on' : ''}" data-sub="${id}" aria-pressed="${on}">
                ${heroSprite({ playerClass: SUBCLASSES[id].archetype, race: this.race }, on ? 'walk' : 'stand')}
                <span class="lb-name ${on ? 'ribbon' : 'wb'}">${SUBCLASSES[id].name}</span>
              </button>`;
            })
            .join('')}</div>
          <div class="parch sc-read" aria-live="polite">
            <div class="sc-skills">${skills.map((s) => `<span class="slot" title="${s.name}">${skillHtml(s)}</span>`).join('')}</div>
            <div><strong class="lb-role">${def.name}</strong><p>${def.perk}</p></div>
          </div>
          <p class="win-center">Hace falta para salir de Valderroble. Solo puedes elegir una.</p>`,
        foot: `<button type="button" class="wb gold big" data-choose>Elegir ${def.name}</button>`,
      })
    );
    this.overlayEl.querySelectorAll<HTMLButtonElement>('[data-sub]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.picked = btn.dataset.sub as SubclassId;
        this.render();
      });
    });
    this.overlayEl.querySelector('[data-choose]')?.addEventListener('click', () => {
      const id = this.picked;
      this.hide();
      this.onChoose(id);
    });
  }

  public hide(): void {
    this.open = false;
    this.overlayEl?.remove();
    this.overlayEl = null;
  }
}
