import { GAME_TITLE, MAX_PLAYERS, RACE_LIST, RACES, SUBCLASSES, type PublicRoomState, type Race } from '@tbd/shared';
import { artUrl, hasArt } from './art';
import { heroSprite } from './heroSprite';
import { menuIcon } from './menuTabs';
import { uiSound } from './uiSound';

/** Phase 42: the picture behind the menu (nothing until it exists). Phase 56: the village, without other heroes in it. */
function lobbyScene(): string {
  const id = ['fight_aldea', 'title'].find((scene) => hasArt({ type: 'scenes', id: scene }));
  return id ? `<div class="lobby-scene" style="--scene: url('${artUrl('scenes', id)}')" aria-hidden="true"></div>` : '';
}

/** What each race starts as (the server decides: defaultClassForRace). */
const START_CLASS = { Human: 'Fighter', Elf: 'Rogue', Dwarf: 'Fighter' } as const;
/** In the middle, the one that leads. */
const ON_STAGE: readonly Race[] = ['Elf', 'Human', 'Dwarf'].filter((r): r is Race => (RACE_LIST as readonly string[]).includes(r));

/** "Muralla: Defender quita..." with its name in bold. */
function named(text: string): string {
  const at = text.indexOf(':');
  return at < 0 ? text : `<strong>${text.slice(0, at)}.</strong> ${text.slice(at + 1).trim().replace(/^\p{L}(?!\d)/u, (c) => c.toUpperCase())}`;
}

const sign = (): string => `<header class="lb-sign"><i class="chain"></i><i class="chain"></i><h1 class="frame">${GAME_TITLE}</h1></header>`;
const gear = (): string => `<button type="button" class="wb lb-gear" id="lobby-settings-btn" aria-label="Ajustes" title="Ajustes">${menuIcon('ajustes')}</button>`;

export interface LobbyCallbacks {
  onCreateRoom: (playerName: string, race: Race) => void;
  onJoinRoom: (roomCode: string, playerName: string, race: Race) => void;
  onStartGame: () => void;
  onLeaveRoom: () => void;
  onOpenTutorial: () => void;
  onOpenSettings: () => void;
}

export class LobbyUI {
  private selectedRace: Race = 'Human';
  private playerName = '';
  private roomCodeInput = '';

  constructor(
    private readonly container: HTMLElement,
    private readonly callbacks: LobbyCallbacks
  ) {}

  public render(room: PublicRoomState | null, myPlayerId: string | null, errorMsg: string | null): void {
    if (room && room.phase === 'lobby') {
      this.renderWaitingRoom(room, myPlayerId, errorMsg);
      return;
    }
    this.renderEntryForm(errorMsg);
  }

  private renderEntryForm(errorMsg: string | null): void {
    const cfg = RACES[this.selectedRace];
    const heroes = ON_STAGE.map((race) => {
      const on = race === this.selectedRace;
      return `
        <button type="button" role="radio" aria-checked="${on}" class="lb-hero${on ? ' on' : ''}" data-race="${race}">
          ${heroSprite({ playerClass: START_CLASS[race], race }, on ? 'walk' : 'stand')}
          <span class="${on ? 'ribbon' : 'wb'} lb-name">${RACES[race].name}</span>
        </button>`;
    }).join('');

    this.container.innerHTML = `
      ${lobbyScene()}
      ${gear()}
      <div class="lb">
        ${sign()}
        ${errorMsg ? `<div class="error-banner">${this.escapeHtml(errorMsg)}</div>` : ''}
        <div class="lb-heroes" role="radiogroup" aria-label="Elige tu raza">${heroes}</div>
        <div class="frame lb-panel">
          <div class="lb-who">
            <label class="mn-label" for="player-name-input">Nombre del héroe</label>
            <input id="player-name-input" class="hole" type="text" maxlength="16" placeholder="Ej. Mateo, Lucía, Pip" value="${this.escapeHtml(this.playerName)}" />
            <button type="button" class="wb lobby-tutorial-btn">Cómo jugar</button>
          </div>
          <div class="parch lb-race" aria-live="polite">
            <div class="lb-role">${cfg.role}</div>
            <p>${named(cfg.passive)}</p>
            <p>${named(cfg.skill)}</p>
          </div>
          <div class="lb-play">
            <button type="button" id="create-room-btn" class="wb gold big">Crear sala</button>
            <div class="lb-join">
              <input id="room-code-input" class="hole code-input" type="text" maxlength="4" placeholder="ABCD" aria-label="Código de la sala" value="${this.escapeHtml(this.roomCodeInput)}" />
              <button type="button" id="join-room-btn" class="wb">Unirse</button>
            </div>
          </div>
        </div>
      </div>
    `;

    const nameInput = this.container.querySelector<HTMLInputElement>('#player-name-input');
    const codeInput = this.container.querySelector<HTMLInputElement>('#room-code-input');

    nameInput?.addEventListener('input', () => {
      this.playerName = nameInput.value;
    });

    codeInput?.addEventListener('input', () => {
      codeInput.value = codeInput.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);
      this.roomCodeInput = codeInput.value;
    });

    this.container.querySelectorAll<HTMLButtonElement>('.lb-hero').forEach((btn) => {
      btn.addEventListener('click', () => {
        const race = btn.dataset.race as Race;
        if (!race || !RACES[race] || race === this.selectedRace) return;
        this.selectedRace = race;
        uiSound('metal');
        this.renderEntryForm(null);
        this.container.querySelector<HTMLElement>('.lb-hero.on')?.focus({ preventScroll: true });
      });
    });

    this.container.querySelector('#create-room-btn')?.addEventListener('click', () => {
      this.callbacks.onCreateRoom(this.playerName, this.selectedRace);
    });

    this.container.querySelector('#join-room-btn')?.addEventListener('click', () => {
      this.callbacks.onJoinRoom(this.roomCodeInput, this.playerName, this.selectedRace);
    });

    this.container.querySelector('.lobby-tutorial-btn')?.addEventListener('click', () => {
      this.callbacks.onOpenTutorial();
    });
    this.bindGear();
  }

  private bindGear(): void {
    this.container.querySelector('#lobby-settings-btn')?.addEventListener('click', () => this.callbacks.onOpenSettings());
  }

  private renderWaitingRoom(
    room: PublicRoomState,
    myPlayerId: string | null,
    errorMsg: string | null
  ): void {
    const isHost = room.hostId === myPlayerId;
    const heroes = Array.from({ length: MAX_PLAYERS }, (_, i) => {
      const p = room.players[i];
      if (!p) return '<li class="lb-hero empty"><span class="hero-sprite"></span><span class="lb-name">Hueco libre</span></li>';
      const me = p.id === myPlayerId;
      const sub = p.subclass ? SUBCLASSES[p.subclass].name : RACES[p.race ?? 'Human'].name;
      const tags = [p.id === room.hostId ? 'Líder' : '', me ? 'Tú' : ''].filter(Boolean).join(' · ');
      return `
        <li class="lb-hero${me ? ' on' : ''}${p.connected ? '' : ' off'}">
          ${heroSprite(p, p.connected ? 'stand' : 'sit')}
          <span class="${me ? 'ribbon' : 'wb'} lb-name">${this.escapeHtml(p.name)}</span>
          <small>${sub}${(p.level ?? 1) > 1 ? ` · Nv. ${p.level}` : ''}${tags ? ` · ${tags}` : ''}${p.connected ? '' : ' · Desconectado'}</small>
        </li>`;
    }).join('');

    this.container.innerHTML = `
      ${lobbyScene()}
      ${gear()}
      <div class="lb lb-waiting">
        ${sign()}
        ${errorMsg ? `<div class="error-banner">${this.escapeHtml(errorMsg)}</div>` : ''}
        <ul class="lb-heroes" aria-label="Grupo ${room.players.length} de ${MAX_PLAYERS}">${heroes}</ul>
        <div class="frame lb-panel">
          <button type="button" id="leave-room-btn" class="wb">Salir de la sala</button>
          <div class="parch lb-code">
            <span>Comparte este código</span>
            <strong class="room-code-value">${room.code}</strong>
            <button type="button" id="copy-code-btn" class="wb">Copiar código</button>
          </div>
          ${isHost ? '<button type="button" id="start-game-btn" class="wb gold big">Comenzar aventura</button>' : '<span class="lb-wait">Esperando a que el líder empiece…</span>'}
        </div>
      </div>
    `;
    this.bindGear();

    this.container.querySelector('#copy-code-btn')?.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(room.code);
        const btn = this.container.querySelector('#copy-code-btn');
        if (btn) {
          btn.textContent = '¡Copiado!';
          window.setTimeout(() => {
            btn.textContent = 'Copiar código';
          }, 1800);
        }
      } catch {
        // Ignore clipboard errors on restricted environments
      }
    });

    this.container.querySelector('#leave-room-btn')?.addEventListener('click', () => {
      this.callbacks.onLeaveRoom();
    });

    this.container.querySelector('#start-game-btn')?.addEventListener('click', () => {
      this.callbacks.onStartGame();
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
