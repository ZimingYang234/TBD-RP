import type { SecretQuestionState } from '@tbd/shared';
import { drawWindow, windowHtml, windowLayer } from './window';

export interface SecretQuestionModalCallbacks {
  onAnswer: (choiceIndex: number) => void;
  onSetCustomQuestion: (payload: {
    question: string;
    options: [string, string, string];
    correctIndex: number;
  }) => void;
  onClosed: () => void;
}

export class SecretQuestionModal {
  private overlayEl: HTMLElement | null = null;
  private open = false;
  private data: SecretQuestionState | null = null;
  private feedback: { correct: boolean; message: string; canCustomize: boolean } | null = null;

  constructor(private readonly callbacks: SecretQuestionModalCallbacks) {}

  public isOpen(): boolean {
    return this.open;
  }

  public show(data: SecretQuestionState): void {
    this.data = data;
    this.feedback = null;
    this.open = true;
    this.render();
  }

  public setResult(result: { correct: boolean; message: string; canCustomize: boolean }): void {
    this.feedback = result;
    if (this.open) {
      this.render();
    }
  }

  public hide(): void {
    this.open = false;
    this.feedback = null;
    if (this.overlayEl) {
      this.overlayEl.remove();
      this.overlayEl = null;
    }
    this.callbacks.onClosed();
  }

  private render(): void {
    if (!this.open || !this.data) return;
    if (!this.overlayEl) {
      this.overlayEl = windowLayer('secret-question-overlay');
    }

    if (this.feedback?.correct && this.feedback.canCustomize) {
      drawWindow(
        this.overlayEl,
        windowHtml({
          id: 'sq-title',
          title: '¡Enigma Resuelto!',
          sub: 'Santuario Secreto',
          close: 'sq-close-btn',
          body: `
            <p class="win-msg ok">${this.escapeHtml(this.feedback.message)}</p>
            <p class="win-center">Habéis entrado en una nave rota.<br />soon...</p>
            <section class="parch win-form">
              <h3 class="mn-h">Escribe tu propia pregunta secreta</h3>
              <p>Los próximos jugadores que completen el laberinto tendrán que responder tu pregunta:</p>
              <input id="sq-custom-q" class="hole" type="text" maxlength="140" placeholder="Escribe tu pregunta..." />
              <input id="sq-opt-0" class="hole" type="text" maxlength="60" placeholder="a) Opción 1" />
              <input id="sq-opt-1" class="hole" type="text" maxlength="60" placeholder="b) Opción 2" />
              <input id="sq-opt-2" class="hole" type="text" maxlength="60" placeholder="c) Opción 3" />
              <label class="win-field" for="sq-correct-sel">Respuesta correcta:
                <select id="sq-correct-sel" class="hole">
                  <option value="0">a) Opción 1</option>
                  <option value="1">b) Opción 2</option>
                  <option value="2">c) Opción 3</option>
                </select>
              </label>
            </section>`,
          foot: '<button type="button" id="sq-save-btn" class="wb gold">Guardar nueva pregunta</button>',
        })
      );

      this.overlayEl.querySelector('#sq-close-btn')?.addEventListener('click', () => this.hide());
      this.overlayEl.querySelector('#sq-save-btn')?.addEventListener('click', () => {
        const q = this.overlayEl?.querySelector<HTMLInputElement>('#sq-custom-q')?.value.trim() ?? '';
        const o0 = this.overlayEl?.querySelector<HTMLInputElement>('#sq-opt-0')?.value.trim() ?? '';
        const o1 = this.overlayEl?.querySelector<HTMLInputElement>('#sq-opt-1')?.value.trim() ?? '';
        const o2 = this.overlayEl?.querySelector<HTMLInputElement>('#sq-opt-2')?.value.trim() ?? '';
        const sel = Number(this.overlayEl?.querySelector<HTMLSelectElement>('#sq-correct-sel')?.value ?? '0');
        if (!q || !o0 || !o1 || !o2) return;
        this.callbacks.onSetCustomQuestion({
          question: q,
          options: [o0, o1, o2],
          correctIndex: sel,
        });
        this.hide();
      });
      return;
    }

    const optsHtml = this.data.options
      .map(
        (opt, idx) =>
          `<button type="button" class="wb win-opt sq-opt-btn" data-idx="${idx}">${this.escapeHtml(opt)}</button>`
      )
      .join('');

    drawWindow(
      this.overlayEl,
      windowHtml({
        id: 'sq-title',
        title: 'La Pregunta Secreta',
        sub: `Enigma de ${this.escapeHtml(this.data.authorName)}`,
        close: null,
        body: `
          ${this.feedback && !this.feedback.correct ? `<p class="win-msg bad">${this.escapeHtml(this.feedback.message)}</p>` : ''}
          <p class="parch win-text win-big">${this.escapeHtml(this.data.question)}</p>
          <div class="win-opts">${optsHtml}</div>`,
        foot: '<button type="button" id="sq-close-btn" class="wb">Salir</button>',
      })
    );

    this.overlayEl.querySelector('#sq-close-btn')?.addEventListener('click', () => this.hide());
    this.overlayEl.querySelectorAll<HTMLButtonElement>('.sq-opt-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.idx);
        this.callbacks.onAnswer(idx);
      });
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
