// Phase 43: H opens the keys, the symbols of the map and how to play, all on one screen.
import { MANA } from '@tbd/shared';

const KEYS: Array<[string, string]> = [
  ['WASD · Flechas · Clic', 'Moverte'],
  ['E · Espacio', 'Hablar o recoger'],
  ['Q', 'Personaje: equipo, mochila y talentos'],
  ['C', 'Combate: habilidades, fila y equipos guardados'],
  ['M', 'Mapa grande'],
  ['J', 'Misiones'],
  ['L', 'Ver u ocultar las misiones en pantalla'],
  ['G', 'Grimorio: enemigos, objetos y reglas'],
  ['H', 'Esta ayuda'],
  ['Esc', 'Cerrar la ventana'],
];
const FIGHT_KEYS: Array<[string, string]> = [
  ['1 - 4', 'Elegir una acción'],
  ['Esc', 'Volver atrás'],
  ['Segundo toque', 'Confirmar la acción elegida'],
];
const SYMBOLS: Array<[string, string]> = [
  ['portal', 'Portal'],
  ['event', 'Evento'],
  ['combat', 'Combate o jefe'],
  ['shop', 'Tienda'],
  ['chest', 'Cofre'],
  ['spring', 'Fuente'],
];
const HOW_TO: string[] = [
  '<b>Explora</b>: abre cofres, busca lugares secretos y habla con los aldeanos. Los que tienen ❗ dan misiones.',
  '<b>Combate</b>: empieza al tocar un enemigo o su casilla. En su turno, esquiva cuando la marca esté en la zona verde.',
  `<b>Maná</b> 💧: desde el nivel ${MANA.fromLevel}, tus habilidades gastan Maná. Cada pelea empieza con ${MANA.start} y Atacar da +${MANA.attack}.`,
  '<b>Filas</b>: elige en Combate (C) si luchas Delante (haces y recibes +15% de daño) o Detrás (recibes -25%, pero de cerca pegas -15%).',
  '<b>Combos y cadenas</b> 🔗: junta dos estados en un enemigo, o usa seguidas dos habilidades que encajan. Míralas en Combate (C).',
  '<b>Jefes</b>: su casilla pide 2 llaves de monstruo, que sueltan los enemigos de ese reino.',
  '<b>Misiones</b>: están arriba a la derecha. La principal abre reinos nuevos.',
  '<b>Calor</b>: en Solceniza sube al caminar. Baja con Agua fresca, cerca de una fuente o en Roca fría.',
  '<b>Taller</b>: lleva materiales a Bruno, en la Herrería, para fabricar y mejorar tu equipo.',
];

const keys = (list: Array<[string, string]>): string => list.map(([key, what]) => `<div><dt>${key.split(' · ').map((k) => `<kbd>${k}</kbd>`).join(' ')}</dt><dd>${what}</dd></div>`).join('');

export class HelpModal {
  private el: HTMLElement | null = null;

  constructor(private readonly onClosed: () => void) {}

  public isOpen(): boolean {
    return this.el !== null;
  }

  public show(): void {
    if (this.el) return;
    const el = document.createElement('div');
    el.id = 'help-overlay';
    el.className = 'modal-overlay';
    el.innerHTML = `
      <div class="modal-card help-card" role="dialog" aria-modal="true" aria-labelledby="help-title">
        <div class="modal-header">
          <h2 id="help-title" class="modal-title">Ayuda</h2>
          <button type="button" class="btn btn-secondary btn-sm" data-close>Cerrar (H)</button>
        </div>
        <div class="help-grid">
          <section class="cm-box"><h3>Teclas</h3><dl class="help-keys">${keys(KEYS)}</dl></section>
          <section class="cm-box">
            <h3>En combate</h3><dl class="help-keys">${keys(FIGHT_KEYS)}</dl>
            <h3>Símbolos del mapa</h3>
            <div class="map-legend">${SYMBOLS.map(([id, name]) => `<span class="legend-chip"><span class="legend-dot dot-${id}"></span>${name}</span>`).join('')}</div>
          </section>
          <section class="cm-box help-how"><h3>Cómo se juega</h3><ul>${HOW_TO.map((line) => `<li>${line}</li>`).join('')}</ul></section>
        </div>
      </div>`;
    el.addEventListener('click', (e) => {
      const target = e.target as HTMLElement;
      if (target === el || target.closest('[data-close]')) this.hide();
    });
    document.body.appendChild(el);
    window.addEventListener('keydown', this.onKey);
    this.el = el;
    el.querySelector<HTMLElement>('[data-close]')?.focus({ preventScroll: true });
  }

  public hide(): void {
    if (!this.el) return;
    window.removeEventListener('keydown', this.onKey);
    this.el.remove();
    this.el = null;
    this.onClosed();
  }

  private onKey = (e: KeyboardEvent): void => {
    if (e.key === 'Escape') this.hide();
  };
}
