import {
  MYTHICS,
  RACE_SKILL,
  PLAYER_CLASSES,
  SKILL_TREE,
  DUO_BAR_MAX,
  DUO_PROMPT_MS,
  ITEMS_BY_ID,
  ADVICE_DEFAULT_MAX_LEVEL,
  COMBAT_GROUP_UNLOCK,
  TURN_INPUT_LOCK_MS,
  WEAKNESS_LABELS,
  combatGroupUnlocked,
  RARITY_COLORS,
  RARITY_LABELS,
  BOSS_MECHANICS,
  ELITE_TRAITS,
  FORMATION_ROLES,
  SUPPORT_MIN_PLAYERS,
  damageReduction,
  enemyEmoji,
  PLAYER_EMOJI,
  RACE_EMOJI,
  FX_BOSS_BANNER_MS,
  FX_LEVEL_BANNER_MS,
  TRAP_LABELS,
  trapOfAction,
  type ActionPreview,
  type CombatGroup,
  type CombatGuide,
  type CombatEnemy,
  type PublicPlayerState,
  type MythicId,
  type CombatEndedPayload,
  type CombatState,
  type CombatStatus,
  type DiceRollBreakdown,
  type PublicRoomState,
} from '@tbd/shared';
import { ICON_HEART, ICON_LUCK, ICON_POTION, ICON_RAPHAEL, ICON_SHIELD, ICON_SWORD, ICON_URIEL } from './icons';
import { statsLine } from './itemText';
import { floatNumber, shakePortrait, showBanner, type FloatKind } from './combatFx';

/** Phase 7: the 4 big + 2 small buttons (same place and color every turn). */
const GROUP_INFO: Record<CombatGroup, { label: string; icon: string; tip: string }> = {
  attack: { label: 'Atacar', icon: ICON_SWORD, tip: 'Golpe con tu arma. 2d6: con 3 o menos fallas, con 11 o más es crítico.' },
  skills: { label: 'Habilidades', icon: '✦', tip: 'Tu especial de clase, las habilidades del árbol y las míticas.' },
  luck: { label: 'Suerte', icon: ICON_LUCK, tip: '50%: daño multiplicado por tu racha; si fallas pierdes un poco de vida.' },
  defend: { label: 'Defender', icon: ICON_SHIELD, tip: 'Recibes un 20% menos de daño hasta tu próximo turno.' },
  items: { label: 'Objetos', icon: ICON_POTION, tip: 'Pociones y bombas.' },
  team: { label: 'Equipo', icon: '⚡', tip: 'Dúo, Trío, Relevo y Rescate: acciones con tus aliados.' },
};

const WEAKNESS_ICONS: Record<string, string> = { attack: '⚔', skill: '✦', luck: '★' };

interface PendingAction {
  action: CombatActionType | 'duo' | 'trio';
  key: string;
  targeted: boolean;
}

interface SubItem {
  action: PendingAction['action'];
  key: string;
  targeted: boolean;
  label: string;
  icon: string;
}

function groupOf(action: string): CombatGroup | null {
  if (action === 'attack' || action === 'luck' || action === 'defend') return action;
  if (action === 'potion' || action === 'bomb') return 'items';
  if (action === 'duo' || action === 'trio' || action === 'relay' || action === 'rescue') return 'team';
  return 'skills';
}

export type CombatActionType =
  | 'attack'
  | 'luck'
  | 'special'
  | 'skill_safe'
  | 'skill_shield'
  | 'skill_pierce'
  | 'skill_race'
  | 'defend'
  | 'potion'
  | 'bomb'
  | 'mythic_uriel'
  | 'mythic_raphael'
  | 'relay'
  | 'rescue';

export interface CombatModalCallbacks {
  onAction: (action: CombatActionType, targetId?: string, qteScore?: number) => void;
  onDuoRequest: (allyId: string, targetId?: string, trio?: boolean, allyIds?: string[]) => void;
  onSupport: (kind: 'animar' | 'cubrir') => void;
  onDuoRespond: (accept: boolean) => void;
  onDodge: (quality: 'perfect' | 'medium' | 'bad') => void;
  onSkipTurn: () => void;
  onOutcomeClosed: () => void;
  /** Phase 11: "i" button opens the Grimorio on this map or boss. */
  onOpenGuide?: () => void;
}

export class CombatModal {
  private overlayEl: HTMLElement | null = null;
  private outcome: CombatEndedPayload | null = null;
  private pendingOutcome: CombatEndedPayload | null = null;
  private finalBlowStarted = false;
  private selectedTargetId: string | null = null;
  private lastAnimatedSignature: string | null = null;
  private diceTimer: number | null = null;
  private dodgeTimer: number | null = null;
  private dodgeRaf: number | null = null;
  private qteTimer: number | null = null;
  private qteKeyListener: ((e: KeyboardEvent) => void) | null = null;
  private dodgeKeyListener: ((e: KeyboardEvent) => void) | null = null;
  private myPlayerId: string | null = null;
  private viewerRace: 'Human' | 'Elf' | 'Dwarf' | null = null;
  private duoPromptEl: HTMLElement | null = null;
  private duoPromptId: string | null = null;
  private duoPromptTimer: number | null = null;
  private duoAnimSignature: string | null = null;
  // Phase 7
  private lastRoom: PublicRoomState | null = null;
  private openGroup: CombatGroup | null = null;
  private pending: PendingAction | null = null;
  private turnKey: string | null = null;
  private turnStartedAt = 0;
  private showDetails = false;
  private combatKeyListener: ((e: KeyboardEvent) => void) | null = null;
  private tipEl: HTMLElement | null = null;
  private newGroups = new Set<CombatGroup>();
  private newGroupsCombatId: string | null = null;
  // Phase 12: effects (HP and gold seen on the last render, to spot hits)
  private fxCombatId: string | null = null;
  private fxHp = new Map<string, number>();
  private fxGold = new Map<string, number>();
  private fxRollSig: string | null = null;
  private lastCombatRoom: PublicRoomState | null = null;
  private bossBannerUntil = 0;

  constructor(private readonly callbacks: CombatModalCallbacks) {}

  public isOpen(): boolean {
    return Boolean(this.overlayEl);
  }

  public setOutcome(outcome: CombatEndedPayload): void {
    this.outcome = null;
    this.pendingOutcome = outcome;
    this.finalBlowStarted = false;
  }

  public clearOutcome(): void {
    this.outcome = null;
    this.pendingOutcome = null;
    this.finalBlowStarted = false;
  }

  public hide(): void {
    if (this.diceTimer !== null) {
      window.clearInterval(this.diceTimer);
      this.diceTimer = null;
    }
    this.clearActionListeners();
    this.closeDuoPrompt();
    this.hideTip();
    if (this.combatKeyListener) {
      window.removeEventListener('keydown', this.combatKeyListener);
      this.combatKeyListener = null;
    }
    if (this.overlayEl) {
      this.overlayEl.remove();
      this.overlayEl = null;
    }
  }

  private clearActionListeners(): void {
    if (this.dodgeTimer !== null) {
      window.clearTimeout(this.dodgeTimer);
      this.dodgeTimer = null;
    }
    if (this.dodgeRaf !== null) {
      cancelAnimationFrame(this.dodgeRaf);
      this.dodgeRaf = null;
    }
    if (this.qteTimer !== null) {
      window.clearTimeout(this.qteTimer);
      this.qteTimer = null;
    }
    if (this.qteKeyListener) {
      window.removeEventListener('keydown', this.qteKeyListener);
      this.qteKeyListener = null;
    }
    if (this.dodgeKeyListener) {
      window.removeEventListener('keydown', this.dodgeKeyListener);
      this.dodgeKeyListener = null;
    }
  }

  private ensureOverlay(): HTMLElement {
    if (!this.overlayEl) {
      const el = document.createElement('div');
      el.id = 'combat-modal-overlay';
      el.className = 'modal-overlay';
      document.body.appendChild(el);
      this.overlayEl = el;
    }
    return this.overlayEl;
  }

  public render(room: PublicRoomState, myPlayerId: string | null): void {
    this.myPlayerId = myPlayerId;
    this.lastRoom = room;
    if (this.outcome) {
      this.renderOutcome(this.outcome);
      return;
    }

    if (this.pendingOutcome) {
      this.renderFinalBlow();
      return;
    }

    if (room.phase !== 'combat' || !room.combat) {
      this.lastAnimatedSignature = null;
      this.hide();
      return;
    }

    this.renderCombat(room, room.combat, myPlayerId);
  }

  private renderCombat(
    room: PublicRoomState,
    combat: CombatState,
    myPlayerId: string | null
  ): void {
    const overlay = this.ensureOverlay();
    const isPvp = combat.mode === 'pvp';
    const activeTurn = combat.turnOrder[combat.turnIndex];
    const relay = combat.relay && activeTurn?.id === combat.relay.giverId ? combat.relay : null;
    const actingId = activeTurn?.kind === 'player' ? (relay ? relay.receiverId : activeTurn.id) : null;
    const duoPending = Boolean(combat.duoRequest);
    const isMyTurn = Boolean(actingId) && actingId === myPlayerId && !duoPending;
    const isHost = room.hostId === myPlayerId;
    const me = room.players.find((p) => p.id === myPlayerId);
    const actingName = relay
      ? room.players.find((p) => p.id === relay.receiverId)?.name ?? activeTurn?.name
      : activeTurn?.name;

    if (isPvp) {
      const livingRivals = room.players.filter((p) => p.id !== myPlayerId && p.hp > 0);
      if (!this.selectedTargetId || !livingRivals.some((p) => p.id === this.selectedTargetId)) {
        this.selectedTargetId = livingRivals[0]?.id ?? null;
      }
    } else {
      const livingEnemies = combat.enemies.filter((e) => e.hp > 0);
      if (!this.selectedTargetId || !livingEnemies.some((e) => e.id === this.selectedTargetId)) {
        this.selectedTargetId = livingEnemies[0]?.id ?? null;
      }
    }

    const turnPillsHtml = combat.turnOrder
      .map((entry, idx) => {
        const isCurrent = idx === combat.turnIndex;
        const alive =
          entry.kind === 'player'
            ? (room.players.find((p) => p.id === entry.id)?.hp ?? 0) > 0
            : (combat.enemies.find((e) => e.id === entry.id)?.hp ?? 0) > 0;
        const cls = [
          'turn-pill',
          isCurrent ? 'active' : '',
          entry.kind === 'enemy' ? 'enemy' : 'player',
          !alive ? 'ko' : '',
        ]
          .filter(Boolean)
          .join(' ');
        return `<span class="${cls}">${this.escapeHtml(entry.name)} <small>(${entry.initiative})</small></span>`;
      })
      .join('');

    let targetsHtml = '';
    let statusHtml = '';

    if (isPvp) {
      const rivals = room.players.filter((p) => p.id !== myPlayerId);
      targetsHtml = rivals
        .map((rival) => {
          const cfg = PLAYER_CLASSES[rival.playerClass];
          const hpPct = Math.max(0, Math.min(100, Math.round((rival.hp / rival.maxHp) * 100)));
          const isSelected = rival.id === this.selectedTargetId && rival.hp > 0;
          const isDead = rival.hp <= 0;
          const isDefending = combat.defendingIds.includes(rival.id);
          return `
            <button
              type="button"
              class="combat-enemy-card has-portrait ${isSelected ? 'selected' : ''} ${isDead ? 'dead' : ''}"
              data-target-id="${rival.id}"
              data-fx-id="${rival.id}"
              ${isDead ? 'disabled' : ''}
            >
              ${this.playerPortraitHtml(rival)}
              <div class="cc-card-body">
              <div class="combat-card-head">
                <span style="display:flex; align-items:center; gap:7px;">
                  <span class="class-dot" style="background:${cfg.colorHex}; color:${cfg.colorHex}"></span>
                  <strong>${this.escapeHtml(rival.name)}</strong>
                </span>
                <span class="badge badge-icon">${ICON_SHIELD} ${this.defenseLabel(rival.ac)}</span>
              </div>
              <div class="combat-hp-text stat-row-inline">${ICON_HEART} ${rival.hp}/${rival.maxHp} • ${ICON_SWORD} Ataque ${rival.attackMod}${isDefending ? ' • Defendiendo (-20%)' : ''}</div>
              <div class="hp-bar"><div class="hp-fill enemy-hp" style="width:${hpPct}%"></div></div>
              ${isSelected ? '<div class="target-tag">Objetivo seleccionado</div>' : ''}
              ${isDead ? '<div class="target-tag dead-tag">Derrotado</div>' : ''}
              </div>
            </button>
          `;
        })
        .join('');

      const selfList = me ? [me] : room.players;
      statusHtml = selfList
        .map((p) => {
          const cfg = PLAYER_CLASSES[p.playerClass];
          const hpPct = Math.max(0, Math.min(100, Math.round((p.hp / p.maxHp) * 100)));
          const isDefending = combat.defendingIds.includes(p.id);
          const isTurn = activeTurn?.kind === 'player' && activeTurn.id === p.id;
          return `
            <div class="combat-ally-card has-portrait ${isTurn ? 'active-turn' : ''} ${p.hp <= 0 ? 'dead' : ''}" data-fx-id="${p.id}">
              ${this.playerPortraitHtml(p)}
              <div class="cc-card-body">
              <div class="combat-card-head">
                <span style="display:flex; align-items:center; gap:7px;">
                  <span class="class-dot" style="background:${cfg.colorHex}; color:${cfg.colorHex}"></span>
                  <strong>${this.escapeHtml(p.name)} (Tú)</strong>
                </span>
                <span class="badge badge-icon">${ICON_SHIELD} ${this.defenseLabel(p.ac)}</span>
              </div>
              <div class="combat-hp-text stat-row-inline">${ICON_HEART} ${p.hp}/${p.maxHp}${isDefending ? ' • Defendiendo (-20%)' : ''}</div>
              <div class="hp-bar"><div class="hp-fill" style="width:${hpPct}%"></div></div>
              </div>
            </div>
          `;
        })
        .join('');
    } else {
      targetsHtml = combat.enemies
        .map((enemy) => {
          const hpPct = Math.max(0, Math.min(100, Math.round((enemy.hp / enemy.maxHp) * 100)));
          const isSelected = enemy.id === this.selectedTargetId && enemy.hp > 0;
          const isDead = enemy.hp <= 0;
          const statusPills = this.renderStatusPills(enemy.statuses ?? []);
          const phaseBadge = enemy.bossPhase === 2 ? '<span class="status-tag tag-fury">FASE 2</span>' : '';
          const elite = enemy.elite ? ELITE_TRAITS[enemy.elite] : null;
          const elite2 = enemy.elite2 ? ELITE_TRAITS[enemy.elite2] : null;
          const eliteBadge = elite
            ? `<span class="status-tag tag-elite" title="${this.escapeHtml(elite.desc)}">Élite · ${this.escapeHtml(elite.name)}</span>` +
              (elite2
                ? `<span class="status-tag tag-elite" title="${this.escapeHtml(elite2.desc)}">Élite · ${this.escapeHtml(elite2.name)}</span>`
                : '')
            : '';
          const mech = enemy.mechanic ? BOSS_MECHANICS[enemy.mechanic] : null;
          const mechBadge =
            (mech
              ? `<span class="status-tag tag-mech" title="${this.escapeHtml(mech.desc)}">${this.escapeHtml(mech.name)}</span>`
              : '') +
            (enemy.formation && !isDead
              ? `<span class="status-tag tag-formation" title="${this.escapeHtml(FORMATION_ROLES[enemy.formation].desc)}">${FORMATION_ROLES[enemy.formation].icon} ${this.escapeHtml(FORMATION_ROLES[enemy.formation].name)}</span>`
              : '');
          const alertLine =
            enemy.alert && !isDead ? `<div class="enemy-alert">⚠ ${this.escapeHtml(enemy.alert)}</div>` : '';
          const intentLine = isDead ? '' : this.renderIntent(enemy, myPlayerId);
          // Phase 13: telegraphed move, one round ahead, with what to do
          const tellLine =
            enemy.tellText && !isDead ? `<div class="enemy-tell">${this.escapeHtml(enemy.tellText)}</div>` : '';
          const captainBadge = enemy.captainOf ? '<span class="status-tag tag-elite">Capitán</span>' : '';
          const addBadge = enemy.summoned ? '<span class="status-tag tag-formation">Refuerzo</span>' : '';
          const weakLine =
            enemy.weakness && !isDead
              ? `<span class="enemy-weak" title="Punto débil: ${WEAKNESS_LABELS[enemy.weakness]} hace +25% de daño">${WEAKNESS_ICONS[enemy.weakness]} Débil a ${WEAKNESS_LABELS[enemy.weakness]}</span>`
              : '';
          return `
            <button
              type="button"
              class="combat-enemy-card has-portrait ${isSelected ? 'selected' : ''} ${isDead ? 'dead' : ''}"
              data-target-id="${enemy.id}"
              data-fx-id="${enemy.id}"
              ${isDead ? 'disabled' : ''}
            >
              ${this.enemyPortraitHtml(enemy)}
              <div class="cc-card-body">
              ${intentLine}
              ${tellLine}
              <div class="combat-card-head">
                <strong class="${elite ? 'elite-name' : ''}">${this.escapeHtml(enemy.name)} ${phaseBadge}</strong>
                ${weakLine}
              </div>
              <div class="combat-hp-text stat-row-inline">${ICON_HEART} ${enemy.hp}/${enemy.maxHp} • Nv. ${enemy.level} • <span title="${this.escapeHtml(this.defenseLabel(enemy.ac))}">${ICON_SHIELD} ${enemy.ac}</span></div>
              ${eliteBadge || mechBadge || statusPills || captainBadge || addBadge ? `<div class="status-tags-row">${captainBadge}${addBadge}${eliteBadge}${mechBadge}${statusPills}</div>` : ''}
              ${enemy.intent ? '' : alertLine}
              <div class="hp-bar"><div class="hp-fill enemy-hp" style="width:${hpPct}%"></div></div>
              ${isSelected ? '<div class="target-tag">Objetivo seleccionado</div>' : ''}
              ${isDead ? '<div class="target-tag dead-tag">Derrotado</div>' : ''}
              </div>
            </button>
          `;
        })
        .join('');

      statusHtml = room.players
        .map((p) => {
          const cfg = PLAYER_CLASSES[p.playerClass];
          const hpPct = Math.max(0, Math.min(100, Math.round((p.hp / p.maxHp) * 100)));
          const isDefending = combat.defendingIds.includes(p.id);
          const isTurn = activeTurn?.kind === 'player' && activeTurn.id === p.id;
          const pStatuses = this.renderStatusPills(combat.playerStatuses?.[p.id] ?? []);
          return `
            <div class="combat-ally-card has-portrait ${isTurn ? 'active-turn' : ''} ${p.hp <= 0 ? 'dead' : ''}" data-fx-id="${p.id}">
              ${this.playerPortraitHtml(p)}
              <div class="cc-card-body">
              <div class="combat-card-head">
                <span style="display:flex; align-items:center; gap:7px;">
                  <span class="class-dot" style="background:${cfg.colorHex}; color:${cfg.colorHex}"></span>
                  <strong>${this.escapeHtml(p.name)}${p.id === myPlayerId ? ' (Tú)' : ''}</strong>
                  ${p.aprendiz ? `<span class="aprendiz-badge" title="Va 4+ niveles por detrás: gana más EXP, pega más fuerte y recibe menos daño.">Aprendiz: EXP x${p.catchupMult ?? 1}</span>` : ''}
                </span>
                <span class="badge badge-icon">${ICON_SHIELD} ${this.defenseLabel(p.ac)}</span>
              </div>
              <div class="combat-hp-text stat-row-inline">${ICON_HEART} ${p.hp}/${p.maxHp}${isDefending ? ' • Defendiendo (-20%)' : ''}</div>
              ${pStatuses ? `<div class="status-tags-row">${pStatuses}</div>` : ''}
              <div class="hp-bar"><div class="hp-fill" style="width:${hpPct}%"></div></div>
              </div>
            </div>
          `;
        })
        .join('');
    }

    const myLevel = me?.level ?? 1;
    const groupMax = room.players.reduce((m, p) => Math.max(m, p.level ?? 1), 1);
    const unlocked = (g: CombatGroup): boolean => combatGroupUnlocked(g, myLevel, groupMax);
    const guide = isMyTurn && combat.guide && combat.guide.playerId === myPlayerId ? combat.guide : null;
    this.viewerRace = me?.race ?? null;

    // New turn: forget old taps and ignore taps for the first 0.5 s
    const turnKey = `${combat.id}:${combat.round}:${combat.turnIndex}:${relay ? relay.receiverId : ''}:${duoPending ? 1 : 0}`;
    if (isMyTurn && turnKey !== this.turnKey) {
      this.turnStartedAt = Date.now();
      this.pending = null;
      this.openGroup = null;
      this.turnKey = turnKey;
      // Consejo: aim at the enemy it talks about
      const adv = guide?.advice;
      if (adv?.targetId && this.adviceOn(myLevel) && combat.enemies.some((e) => e.id === adv.targetId && e.hp > 0)) {
        if (this.selectedTargetId !== adv.targetId) {
          this.selectedTargetId = adv.targetId;
          this.renderCombat(room, combat, myPlayerId);
          return;
        }
      }
    }
    this.turnKey = isMyTurn ? turnKey : null;
    if (!isMyTurn) {
      this.pending = null;
      this.openGroup = null;
    }
    this.syncNewGroups(combat.id, unlocked);

    const roll = combat.lastRoll;
    const logHtml = combat.log
      .slice(-8)
      .map((line) => `<div>${this.escapeHtml(line)}</div>`)
      .join('');
    const feedback = roll ? roll.plain ?? roll.headline ?? roll.summary : '';
    const feedbackCls = roll?.weakBonus ? 'cc-feedback weak' : roll?.actorKind === 'enemy' ? 'cc-feedback enemy' : 'cc-feedback';

    const oldCard = overlay.querySelector<HTMLElement>('.combat-modal-card');
    const savedScroll = oldCard ? oldCard.scrollTop : 0;

    overlay.innerHTML = `
      <div class="modal-card combat-modal-card" role="dialog" aria-modal="true" aria-labelledby="combat-title">
        <div class="modal-header">
          <div>
            <div class="modal-kicker">${
              isPvp ? 'Duelo PvP' : combat.isBoss ? 'Jefe del Reino' : 'Combate PvE'
            } • Ronda ${combat.round}</div>
            <h2 id="combat-title" class="modal-title">
              ${
                isMyTurn
                  ? relay
                    ? '¡RELEVO! Actúas ahora con +30% de daño'
                    : '¡TU TURNO!'
                  : duoPending
                    ? combat.duoRequest?.trio
                      ? 'Esperando respuesta al Trío...'
                      : 'Esperando respuesta al Dúo...'
                    : activeTurn
                      ? `Turno de ${this.escapeHtml(actingName ?? '')}${relay ? ' (Relevo)' : ''}`
                      : 'Combate'
              }
            </h2>
          </div>
          <div class="cc-header-right">
            <button type="button" id="cc-info-btn" class="btn btn-sm btn-secondary cc-info-btn" title="Grimorio (G)" aria-label="Abrir el Grimorio">i</button>
            <span class="source-pill ${isMyTurn ? 'source-ai' : 'source-cache'}">
              ${isMyTurn ? 'Tu turno' : activeTurn?.kind === 'enemy' ? 'Turno enemigo' : 'Esperando'}
            </span>
          </div>
        </div>

        ${this.renderRegionBanner(combat)}
        ${this.renderSupportBanner(combat)}
        <div class="turn-bar${combat.turnOrder.length > 6 ? ' compact' : ''}">${turnPillsHtml}</div>

        <div class="combat-arena-grid">
          <div>
            <div class="field-label">${isPvp ? 'Rivales (toca para elegir objetivo)' : 'Enemigos (toca para elegir objetivo)'}</div>
            <div class="combat-enemies-list">${targetsHtml}</div>
          </div>
          <div>
            <div class="field-label">${isPvp ? 'Tu estado' : 'Grupo'}</div>
            <div class="combat-allies-list">${statusHtml}</div>
          </div>
        </div>

        ${feedback ? `<div class="${feedbackCls}">${this.escapeHtml(feedback)}</div>` : ''}

        <div id="combat-action-qte-slot"></div>

        ${this.renderActionsHtml(room, combat, me ?? null, guide, isMyTurn, unlocked, Boolean(relay))}

        <div class="cc-options">
          <label class="cc-toggle"><input type="checkbox" id="cc-confirm-toggle" ${this.confirmActions() ? 'checked' : ''}/> Confirmar acciones</label>
          <label class="cc-toggle"><input type="checkbox" id="cc-advice-toggle" ${this.adviceOn(myLevel) ? 'checked' : ''}/> Consejo</label>
          <button type="button" id="cc-details-btn" class="btn btn-sm btn-secondary">${this.showDetails ? 'Ocultar detalles' : 'Detalles'}</button>
          ${
            isHost && activeTurn?.kind === 'player' && !isMyTurn
              ? `<button type="button" id="combat-skip-btn" class="btn btn-sm btn-secondary">Saltar turno (Líder)</button>`
              : ''
          }
        </div>

        ${
          this.showDetails
            ? `<div class="dice-stage" id="combat-dice-stage">${this.renderDiceStageHtml(roll)}</div>
               <div class="combat-mini-log">${logHtml}</div>`
            : ''
        }
      </div>
    `;

    const newCard = overlay.querySelector<HTMLElement>('.combat-modal-card');
    if (newCard) newCard.scrollTop = savedScroll;
    this.lastCombatRoom = room;
    this.playHitFx(room, combat);

    overlay.querySelectorAll<HTMLButtonElement>('.combat-enemy-card').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.targetId;
        if (id) {
          this.selectedTargetId = id;
          if (this.pending && this.pending.targeted) this.pending.key = id;
          this.renderCombat(room, combat, myPlayerId);
        }
      });
    });
    overlay.querySelectorAll<HTMLButtonElement>('[data-group]').forEach((btn) => {
      btn.addEventListener('click', () => this.onGroupTap(btn.dataset.group as CombatGroup));
    });
    overlay.querySelectorAll<HTMLButtonElement>('[data-act]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const act = btn.dataset.act as PendingAction['action'];
        this.onActionTap(act, btn.dataset.key ?? '_', btn.dataset.targeted === '1');
      });
    });
    overlay.querySelectorAll('#cc-back-btn, [data-back]').forEach((b) => b.addEventListener('click', () => this.goBack()));
    overlay.querySelector('#cc-confirm-btn')?.addEventListener('click', () => this.confirmPending());
    overlay.querySelectorAll<HTMLButtonElement>('[data-support]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const kind = btn.dataset.support === 'cubrir' ? 'cubrir' : 'animar';
        btn.disabled = true;
        this.callbacks.onSupport(kind);
      });
    });
    overlay.querySelector<HTMLInputElement>('#cc-confirm-toggle')?.addEventListener('change', (e) => {
      this.store('tbd_confirm_actions', (e.target as HTMLInputElement).checked ? 'on' : 'off');
      this.pending = null;
      this.rerender();
    });
    overlay.querySelector<HTMLInputElement>('#cc-advice-toggle')?.addEventListener('change', (e) => {
      this.store('tbd_consejo', (e.target as HTMLInputElement).checked ? 'on' : 'off');
      this.rerender();
    });
    overlay.querySelector('#cc-info-btn')?.addEventListener('click', () => this.callbacks.onOpenGuide?.());
    overlay.querySelector('#cc-details-btn')?.addEventListener('click', () => {
      this.showDetails = !this.showDetails;
      this.rerender();
    });
    overlay.querySelector('#combat-skip-btn')?.addEventListener('click', () => {
      this.callbacks.onSkipTurn();
    });
    this.bindHoldTips(overlay);
    this.installKeys();
    this.syncDuoPrompt(combat, myPlayerId);

    if (roll) {
      const signature = `${combat.round}:${combat.turnIndex}:${roll.summary}`;
      if (signature !== this.lastAnimatedSignature) {
        this.lastAnimatedSignature = signature;
        this.animateDice(roll);
        if ((roll.actionType === 'duo' || roll.actionType === 'trio') && this.duoAnimSignature !== signature) {
          this.duoAnimSignature = signature;
          this.playDuoAnimation(roll);
        }
      }
    }
  }

  // ---------------------------------------------------------------------------
  // Phase 7: 4 big buttons + 2 small, two taps, Consejo, keys
  // ---------------------------------------------------------------------------

  private renderActionsHtml(
    room: PublicRoomState,
    combat: CombatState,
    me: PublicPlayerState | null,
    guide: CombatGuide | null,
    isMyTurn: boolean,
    unlocked: (g: CombatGroup) => boolean,
    inRelay: boolean
  ): string {
    if (!me) return '';
    const isPvp = combat.mode === 'pvp';
    const coop = !isPvp && room.players.length > 1;
    const target = this.selectedTargetId ?? '';
    const pv = (act: string, key: string): ActionPreview | undefined => guide?.previews[act]?.[key];
    const advice = guide && this.adviceOn(me.level ?? 1) ? guide.advice : null;
    const items = this.groupItems(room, combat, me, guide);
    const cds = combat.cooldownsByPlayer?.[me.id] ?? {};

    // Pending line
    let previewLine = '';
    if (this.pending && isMyTurn) {
      const p = pv(this.pending.action, this.pending.key) ?? (this.pending.targeted ? undefined : pv(this.pending.action, '_'));
      const label = this.actionLabel(this.pending.action, me);
      const teamUp = this.pending.action === 'duo' || this.pending.action === 'trio';
      const tName = this.nameOf(room, combat, teamUp ? target : this.pending.key);
      const allyAct = this.pending.action === 'relay' || this.pending.action === 'rescue' || teamUp;
      const head =
        this.pending.action === 'trio'
          ? `Trío con ${this.escapeHtml(this.pending.key.split(',').map((id) => this.nameOf(room, combat, id)).join(' y '))} a ${this.escapeHtml(tName)}`
          : this.pending.action === 'duo'
          ? `Dúo con ${this.escapeHtml(this.nameOf(room, combat, this.pending.key))} a ${this.escapeHtml(tName)}`
          : this.pending.targeted || allyAct
            ? `${this.escapeHtml(label)} a ${this.escapeHtml(tName)}`
            : this.escapeHtml(label);
      const duoPv = teamUp ? pv(this.pending.action, target) : undefined;
      const shown = duoPv ?? p;
      previewLine = `
        <div class="cc-preview-line" ${shown ? `title="${this.escapeHtml(shown.detail)}"` : ''}>
          <span>${head}${shown ? `: <strong>${this.escapeHtml(shown.short)}</strong>` : ''}${shown?.weak ? ' <span class="cc-weak-tag">¡PUNTO DÉBIL!</span>' : ''}</span>
          <span class="cc-preview-actions">
            <button type="button" id="cc-confirm-btn" class="btn btn-sm">Confirmar (Enter)</button>
            <button type="button" id="cc-back-btn" class="btn btn-sm btn-secondary">Atrás (Esc)</button>
          </span>
        </div>`;
    } else if (isMyTurn) {
      previewLine = `<div class="cc-preview-line cc-hint">${this.confirmActions() ? 'Toca una acción para ver qué hará; toca otra vez para confirmar.' : 'Toca una acción para usarla.'}</div>`;
    }

    const bigBtn = (g: 'attack' | 'skills' | 'luck' | 'defend', key: number): string => {
      // Keep the slot so every button stays in the same place as new ones appear
      if (!unlocked(g)) return '<div class="cc-big-empty" aria-hidden="true"></div>';
      const info = GROUP_INFO[g];
      let sub = '';
      let tip = info.tip;
      let disabled = !isMyTurn;
      let badge = '';
      if (g === 'attack' || g === 'luck') {
        const p = pv(g, target);
        if (p) {
          sub = p.short;
          tip = p.detail;
        }
        if (isMyTurn && !target) disabled = true;
      } else if (g === 'defend') {
        const p = pv('defend', '_');
        if (p) {
          sub = p.short;
          tip = p.detail;
        }
      } else {
        const ready = items.skills.length;
        if (ready > 0) badge = `<span class="cc-badge">${ready}</span>`;
        if (isMyTurn && ready === 0) {
          disabled = true;
          const left = Object.entries(cds)
            .filter(([k]) => k !== 'relay')
            .map(([, v]) => v)
            .filter((v) => v > 0);
          sub = left.length > 0 ? `Listo en ${Math.min(...left)} turno${Math.min(...left) === 1 ? '' : 's'}` : 'Sin habilidades';
        } else if (ready > 0) {
          sub = `${ready} lista${ready === 1 ? '' : 's'}`;
        }
      }
      const sel =
        (this.pending && groupOf(this.pending.action) === g) || this.openGroup === g ? ' cc-selected' : '';
      const adv = advice && advice.group === g ? ' cc-advice' : '';
      const fresh = this.newGroups.has(g) ? ' cc-new' : '';
      // Phase 13: Trampas Trasgas mark the trapped button
      const trap = combat.region?.trap ?? null;
      const trapped =
        trap && ((g === 'attack' && trap === 'attack') || (g === 'luck' && trap === 'luck') || (g === 'skills' && (trap === 'skill' || trap === 'special')));
      if (trapped && trap) tip = `🪤 Trampa en ${TRAP_LABELS[trap]}: usarla cuesta un 10% de tu vida máxima. ${tip}`;
      return `<button type="button" class="cc-big cc-${g}${sel}${adv}${fresh}${trapped ? ' cc-trapped' : ''}" data-group="${g}" title="${this.escapeHtml(tip)}" data-tip="${this.escapeHtml(tip)}" ${disabled ? 'disabled' : ''}>
        <span class="cc-key">${key}</span>${badge}
        ${fresh ? '<span class="cc-new-tag">¡Nuevo!</span>' : ''}
        <span class="cc-big-title">${trapped ? '🪤 ' : ''}${info.icon} ${info.label}</span>
        ${sub ? `<span class="cc-big-sub">${this.escapeHtml(sub)}</span>` : ''}
        ${adv && advice ? `<span class="cc-advice-reason">💡 ${this.escapeHtml(advice.reason)}</span>` : ''}
      </button>`;
    };

    const smallBtn = (g: 'items' | 'team', key: number): string => {
      if (!unlocked(g)) return '';
      if (g === 'team' && !coop) return '';
      const list = g === 'items' ? items.items : items.team;
      // Off-turn, show what you carry; on your turn, hide if nothing can be used
      const count = g === 'items' ? this.itemCount(combat, me) : list.length;
      if (count === 0) return '';
      if (isMyTurn && list.length === 0) return '';
      const info = GROUP_INFO[g];
      const glow =
        g === 'team' &&
        ((combat.duoBar ?? 0) >= DUO_BAR_MAX || room.players.some((p) => p.id !== me.id && p.hp <= 0 && !(combat.rescuedIds ?? []).includes(p.id)))
          ? ' cc-glow'
          : '';
      const sel = this.openGroup === g ? ' cc-selected' : '';
      const adv = advice && advice.group === g ? ' cc-advice' : '';
      const fresh = this.newGroups.has(g) ? ' cc-new' : '';
      return `<button type="button" class="cc-small cc-${g}${glow}${sel}${adv}${fresh}" data-group="${g}" title="${this.escapeHtml(info.tip)}" data-tip="${this.escapeHtml(info.tip)}" ${!isMyTurn ? 'disabled' : ''}>
        <span class="cc-key">${key}</span><span class="cc-badge">${count}</span>
        ${fresh ? '<span class="cc-new-tag">¡Nuevo!</span>' : ''}
        <span>${info.icon} ${info.label}</span>
        ${adv && advice ? `<span class="cc-advice-reason">💡 ${this.escapeHtml(advice.reason)}</span>` : ''}
      </button>`;
    };

    let subPanel = '';
    if (isMyTurn && this.openGroup && this.openGroup !== 'attack' && this.openGroup !== 'luck' && this.openGroup !== 'defend') {
      const list =
        this.openGroup === 'skills' ? items.skills : this.openGroup === 'items' ? items.items : items.team;
      const btns = list
        .map((it, i) => {
          const p = it.targeted
            ? pv(it.action, target)
            : it.action === 'duo' || it.action === 'trio'
              ? pv(it.action, target)
              : pv(it.action, it.key);
          const sel = this.pending && this.pending.action === it.action && this.pending.key === it.key ? ' cc-selected' : '';
          const adv =
            advice && advice.action === it.action && (!advice.targetId || it.targeted || advice.targetId === it.key) ? ' cc-advice' : '';
          const subTrap = combat.region?.trap && trapOfAction(it.action) === combat.region.trap;
          const tip = `${subTrap ? '🪤 Trampa: cuesta un 10% de tu vida máxima. ' : ''}${p?.detail ?? it.label}`;
          return `<button type="button" class="cc-sub-btn${sel}${adv}${subTrap ? ' cc-trapped' : ''}" data-act="${it.action}" data-key="${it.targeted ? target : it.key}" data-targeted="${it.targeted ? 1 : 0}" title="${this.escapeHtml(tip)}" data-tip="${this.escapeHtml(tip)}">
            <span class="cc-key">${i + 1}</span>
            <span class="cc-sub-title">${subTrap ? '🪤 ' : ''}${it.icon} ${this.escapeHtml(it.label)}</span>
            ${p ? `<span class="cc-big-sub">${this.escapeHtml(p.short)}</span>` : ''}
          </button>`;
        })
        .join('');
      subPanel = `
        <div class="cc-sub-panel">
          <div class="cc-sub-head">
            <strong>${GROUP_INFO[this.openGroup].label}</strong>
            <button type="button" id="cc-back-btn" class="btn btn-sm btn-secondary">Atrás (Esc)</button>
          </div>
          <div class="cc-sub-grid">${btns}</div>
        </div>`;
      if (this.pending) {
        // The pending line already has its own Atrás button
        subPanel = subPanel.replace('id="cc-back-btn"', 'data-back="1"');
      }
    }

    const duoBarHtml = coop
      ? (() => {
          const bar = Math.max(0, Math.min(DUO_BAR_MAX, combat.duoBar ?? 0));
          const pct = Math.round((bar / DUO_BAR_MAX) * 100);
          return `<div class="duo-bar-row">
            <span class="duo-bar-label">Barra Dúo</span>
            <div class="duo-bar ${bar >= DUO_BAR_MAX ? 'full' : ''}"><div class="duo-bar-fill" style="width:${pct}%"></div></div>
            <span class="duo-bar-value">${bar}/${DUO_BAR_MAX}</span>
          </div>${inRelay ? '<div class="coop-note">Relevo activo: este golpe hace +30% de daño.</div>' : ''}`;
        })()
      : '';

    return `
      <div class="cc-actions">
        ${previewLine}
        <div class="cc-main-grid">
          ${bigBtn('attack', 1)}${bigBtn('skills', 2)}${bigBtn('luck', 3)}${bigBtn('defend', 4)}
        </div>
        <div class="cc-small-row">${smallBtn('items', 5)}${smallBtn('team', 6)}</div>
        ${subPanel}
        ${this.renderSupportButtons(room, combat, me, isMyTurn)}
        ${duoBarHtml}
      </div>`;
  }

  /** Usable actions inside each small group, from the server previews (only what can be used). */
  private groupItems(
    room: PublicRoomState,
    combat: CombatState,
    me: PublicPlayerState,
    guide: CombatGuide | null
  ): { skills: SubItem[]; items: SubItem[]; team: SubItem[] } {
    const out = { skills: [] as SubItem[], items: [] as SubItem[], team: [] as SubItem[] };
    if (!guide) return out;
    const has = (a: string): boolean => Boolean(guide.previews[a] && Object.keys(guide.previews[a]).length > 0);
    const targeted = (a: string): boolean => has(a) && !guide.previews[a]._;
    const cls = PLAYER_CLASSES[me.playerClass];
    if (has('special')) {
      out.skills.push({ action: 'special', key: '_', targeted: targeted('special'), label: cls.specialName, icon: '✦' });
    }
    for (const node of SKILL_TREE) {
      const act = node.combatAction;
      if (act && has(act)) out.skills.push({ action: act, key: '_', targeted: targeted(act), label: node.name, icon: '✦' });
    }
    // Phase 9: race skill
    if (has('skill_race')) {
      out.skills.push({ action: 'skill_race', key: '_', targeted: targeted('skill_race'), label: RACE_SKILL[me.race ?? 'Human'].name, icon: '★' });
    }
    for (const id of ['uriel', 'raphael'] as MythicId[]) {
      const act = `mythic_${id}` as PendingAction['action'];
      if (has(act)) {
        out.skills.push({ action: act, key: '_', targeted: false, label: MYTHICS[id].name, icon: id === 'uriel' ? ICON_URIEL : ICON_RAPHAEL });
      }
    }
    if (has('potion')) {
      const left = (combat.potionsLeftByPlayer[me.id] ?? 0) + (me.inventory?.potion ?? 0);
      out.items.push({ action: 'potion', key: '_', targeted: false, label: `Poción (${left})`, icon: ICON_POTION });
    }
    if (has('bomb')) out.items.push({ action: 'bomb', key: '_', targeted: true, label: `Bomba (${me.inventory?.bomb ?? 0})`, icon: '💣' });
    const nameOf = (id: string): string => room.players.find((p) => p.id === id)?.name ?? '?';
    for (const id of Object.keys(guide.previews.rescue ?? {})) {
      out.team.push({ action: 'rescue', key: id, targeted: false, label: `Rescatar a ${nameOf(id)}`, icon: '✚' });
    }
    if (has('duo')) {
      for (const a of room.players.filter((p) => p.id !== me.id && p.hp > 0 && p.connected)) {
        out.team.push({ action: 'duo', key: a.id, targeted: false, label: `Dúo con ${a.name}`, icon: '⚡' });
      }
    }
    // Phase 8: Trío. With 4 players you pick the two allies (one button per pair)
    if (has('trio')) {
      const ready = room.players.filter((p) => p.id !== me.id && p.hp > 0 && p.connected);
      for (let i = 0; i < ready.length; i++) {
        for (let j = i + 1; j < ready.length; j++) {
          out.team.unshift({
            action: 'trio',
            key: `${ready[i].id},${ready[j].id}`,
            targeted: false,
            label: `Trío con ${ready[i].name} y ${ready[j].name}`,
            icon: '✷',
          });
        }
      }
    }
    for (const id of Object.keys(guide.previews.relay ?? {})) {
      out.team.push({ action: 'relay', key: id, targeted: false, label: `Relevo → ${nameOf(id)}`, icon: '⇄' });
    }
    return out;
  }

  private itemCount(combat: CombatState, me: PublicPlayerState): number {
    return (combat.potionsLeftByPlayer[me.id] ?? 0) + (me.inventory?.potion ?? 0) + (me.inventory?.bomb ?? 0);
  }

  private actionLabel(action: string, me: PublicPlayerState): string {
    if (action === 'attack') return 'Atacar';
    if (action === 'luck') return 'Suerte';
    if (action === 'defend') return 'Defender';
    if (action === 'potion') return 'Poción';
    if (action === 'bomb') return 'Bomba';
    if (action === 'duo') return 'Dúo';
    if (action === 'trio') return 'Trío';
    if (action === 'relay') return 'Relevo';
    if (action === 'rescue') return 'Rescatar';
    if (action === 'special') return PLAYER_CLASSES[me.playerClass].specialName;
    if (action === 'skill_race') return RACE_SKILL[me.race ?? 'Human'].name;
    if (action === 'mythic_uriel') return MYTHICS.uriel.name;
    if (action === 'mythic_raphael') return MYTHICS.raphael.name;
    return SKILL_TREE.find((n) => n.combatAction === action)?.name ?? action;
  }

  private nameOf(room: PublicRoomState, combat: CombatState, id: string): string {
    return (
      combat.enemies.find((e) => e.id === id)?.name ??
      room.players.find((p) => p.id === id)?.name ??
      ''
    );
  }

  private locked(): boolean {
    return Date.now() - this.turnStartedAt < TURN_INPUT_LOCK_MS;
  }

  private onGroupTap(g: CombatGroup): void {
    if (!this.turnKey || this.locked()) return;
    if (g === 'attack' || g === 'luck') {
      this.onActionTap(g, this.selectedTargetId ?? '', true);
      return;
    }
    if (g === 'defend') {
      this.onActionTap('defend', '_', false);
      return;
    }
    this.pending = null;
    this.openGroup = this.openGroup === g ? null : g;
    this.rerender();
  }

  private onActionTap(action: PendingAction['action'], key: string, targeted: boolean): void {
    if (!this.turnKey || this.locked()) return;
    if (targeted && !key) return;
    const same = this.pending && this.pending.action === action && this.pending.key === key;
    if (!this.confirmActions() || same) {
      this.pending = { action, key, targeted };
      this.confirmPending();
      return;
    }
    this.pending = { action, key, targeted };
    this.rerender();
  }

  private confirmPending(): void {
    const p = this.pending;
    if (!p || !this.turnKey || this.locked()) return;
    this.pending = null;
    this.openGroup = null;
    // Block double taps while the server answers
    this.turnStartedAt = Date.now();
    const target = p.key === '_' ? undefined : p.key;
    if (p.action === 'trio') {
      const ids = p.key.split(',');
      this.callbacks.onDuoRequest(ids[0], this.selectedTargetId ?? undefined, true, ids);
    } else if (p.action === 'duo') {
      this.callbacks.onDuoRequest(p.key, this.selectedTargetId ?? undefined);
    } else if (p.action === 'special' || p.action === 'skill_safe' || p.action === 'skill_pierce' || p.action === 'skill_shield') {
      this.startSkillQte(p.action, p.targeted ? target : this.selectedTargetId ?? undefined);
    } else {
      this.callbacks.onAction(p.action, target);
    }
  }

  private goBack(): void {
    if (this.pending) this.pending = null;
    else if (this.openGroup) this.openGroup = null;
    else return;
    this.rerender();
  }

  private rerender(): void {
    if (this.lastRoom && this.lastRoom.combat) this.renderCombat(this.lastRoom, this.lastRoom.combat, this.myPlayerId);
  }

  private installKeys(): void {
    if (this.combatKeyListener) return;
    this.combatKeyListener = (e: KeyboardEvent) => {
      if (!this.overlayEl || this.qteKeyListener || this.dodgeKeyListener) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === 'Escape') {
        this.goBack();
        return;
      }
      if (e.key === 'Enter') {
        if (this.pending) {
          e.preventDefault();
          this.confirmPending();
        }
        return;
      }
      const n = Number(e.key);
      if (!Number.isInteger(n) || n < 1 || n > 9) return;
      if (this.openGroup) {
        const btn = this.overlayEl.querySelectorAll<HTMLButtonElement>('.cc-sub-btn')[n - 1];
        btn?.click();
        return;
      }
      const groups: CombatGroup[] = ['attack', 'skills', 'luck', 'defend', 'items', 'team'];
      const g = groups[n - 1];
      const btn = g ? this.overlayEl.querySelector<HTMLButtonElement>(`[data-group="${g}"]`) : null;
      if (btn && !btn.disabled) btn.click();
    };
    window.addEventListener('keydown', this.combatKeyListener);
  }

  /** Touch: hold a button to read its full explanation. */
  private bindHoldTips(root: HTMLElement): void {
    root.querySelectorAll<HTMLElement>('[data-tip]').forEach((el) => {
      let timer: number | null = null;
      el.addEventListener(
        'touchstart',
        () => {
          timer = window.setTimeout(() => {
            timer = null;
            this.showTip(el, el.dataset.tip ?? '');
          }, 450);
        },
        { passive: true }
      );
      const cancel = (): void => {
        if (timer !== null) window.clearTimeout(timer);
        timer = null;
      };
      el.addEventListener('touchend', (ev) => {
        if (this.tipEl) {
          ev.preventDefault();
          window.setTimeout(() => this.hideTip(), 1800);
        }
        cancel();
      });
      el.addEventListener('touchmove', cancel, { passive: true });
    });
  }

  private showTip(anchor: HTMLElement, text: string): void {
    this.hideTip();
    if (!text) return;
    const tip = document.createElement('div');
    tip.className = 'cc-tip';
    tip.textContent = text;
    document.body.appendChild(tip);
    const r = anchor.getBoundingClientRect();
    tip.style.left = `${Math.max(8, Math.min(window.innerWidth - 268, r.left))}px`;
    tip.style.top = `${Math.max(8, r.top - tip.offsetHeight - 8)}px`;
    this.tipEl = tip;
  }

  private hideTip(): void {
    this.tipEl?.remove();
    this.tipEl = null;
  }

  /** Buttons unlocked for the first time get a short "¡Nuevo!" pulse during that fight. */
  private syncNewGroups(combatId: string, unlocked: (g: CombatGroup) => boolean): void {
    if (this.newGroupsCombatId === combatId) return;
    this.newGroupsCombatId = combatId;
    this.newGroups = new Set();
    let seen: string[] = [];
    try {
      seen = JSON.parse(window.localStorage.getItem('tbd_seen_groups') ?? '[]') as string[];
    } catch {
      seen = [];
    }
    const all: CombatGroup[] = ['attack', 'skills', 'luck', 'defend', 'items', 'team'];
    const firstTime = seen.length === 0;
    for (const g of all) {
      if (!unlocked(g) || seen.includes(g)) continue;
      // The very first fight shows the starting buttons without the pulse
      if (!firstTime || COMBAT_GROUP_UNLOCK[g] > 1) this.newGroups.add(g);
      seen.push(g);
    }
    this.store('tbd_seen_groups', JSON.stringify(seen));
  }

  private confirmActions(): boolean {
    return this.read('tbd_confirm_actions') !== 'off';
  }

  private adviceOn(level: number): boolean {
    const v = this.read('tbd_consejo');
    if (v === 'on') return true;
    if (v === 'off') return false;
    return level <= ADVICE_DEFAULT_MAX_LEVEL;
  }

  private read(key: string): string | null {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  private store(key: string, value: string): void {
    try {
      window.localStorage.setItem(key, value);
    } catch {
      /* private mode */
    }
  }

  /** The invited ally sees a 6 s prompt to join the Duo attack. */
  private syncDuoPrompt(combat: CombatState, myPlayerId: string | null): void {
    const req = combat.duoRequest;
    const invited = req
      ? req.trio
        ? Boolean(myPlayerId) &&
          (req.toIds ?? []).includes(myPlayerId as string) &&
          ![...(req.accepted ?? []), ...(req.declined ?? [])].includes(myPlayerId as string)
        : req.toId === myPlayerId
      : false;
    if (!req || !invited) {
      this.closeDuoPrompt();
      return;
    }
    if (this.duoPromptId === req.id && this.duoPromptEl) return;
    this.closeDuoPrompt();
    this.duoPromptId = req.id;
    const el = document.createElement('div');
    el.className = 'duo-prompt';
    el.innerHTML = `
      <div class="duo-prompt-card">
        <div class="duo-prompt-kicker">${req.trio ? '¡ATAQUE TRÍO!' : '¡ATAQUE DÚO!'}</div>
        <div class="duo-prompt-text"><strong>${this.escapeHtml(req.fromName)}</strong> quiere atacar contigo${
          req.trio
            ? ` y con <strong>${this.escapeHtml((req.toNames ?? []).filter((_, i) => (req.toIds ?? [])[i] !== myPlayerId).join(''))}</strong>`
            : ''
        }.</div>
        <div class="duo-prompt-timer"><div class="duo-prompt-timer-fill"></div></div>
        <div class="duo-prompt-actions">
          <button type="button" class="btn btn-duo" data-duo-answer="yes">Aceptar</button>
          <button type="button" class="btn btn-secondary" data-duo-answer="no">Rechazar</button>
        </div>
      </div>
    `;
    document.body.appendChild(el);
    this.duoPromptEl = el;
    const msLeft = Math.max(500, Math.min(DUO_PROMPT_MS, req.expiresAt - Date.now()));
    const fill = el.querySelector<HTMLElement>('.duo-prompt-timer-fill');
    if (fill) {
      fill.style.transition = 'none';
      fill.style.width = `${Math.round((msLeft / DUO_PROMPT_MS) * 100)}%`;
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          fill.style.transition = `width ${msLeft}ms linear`;
          fill.style.width = '0%';
        });
      });
    }
    el.querySelectorAll<HTMLButtonElement>('[data-duo-answer]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.callbacks.onDuoRespond(btn.dataset.duoAnswer === 'yes');
        this.closeDuoPrompt();
      });
    });
    this.duoPromptTimer = window.setTimeout(() => this.closeDuoPrompt(), msLeft);
  }

  private closeDuoPrompt(): void {
    if (this.duoPromptTimer !== null) {
      window.clearTimeout(this.duoPromptTimer);
      this.duoPromptTimer = null;
    }
    this.duoPromptEl?.remove();
    this.duoPromptEl = null;
    this.duoPromptId = null;
  }

  /** Short full-screen flash for the Duo attack. */
  private playDuoAnimation(roll: DiceRollBreakdown): void {
    const el = document.createElement('div');
    const trio = roll.actionType === 'trio';
    el.className = trio ? 'duo-flash trio-flash' : 'duo-flash';
    el.innerHTML = `
      <div class="duo-flash-names">
        <span class="duo-flash-name left">${this.escapeHtml(roll.actorName)}</span>
        <span class="duo-flash-x">×</span>
        <span class="duo-flash-name right">${this.escapeHtml(roll.partnerName ?? '')}</span>
        ${
          trio
            ? `<span class="duo-flash-x">×</span><span class="duo-flash-name third">${this.escapeHtml(roll.partner2Name ?? '')}</span>`
            : ''
        }
      </div>
      <div class="duo-flash-title">${trio ? '¡ATAQUE TRÍO!' : '¡ATAQUE DÚO!'}</div>
      <div class="duo-flash-dmg">${roll.damageTotal ?? ''}</div>
    `;
    document.body.appendChild(el);
    window.setTimeout(() => el.remove(), 1500);
  }

  private renderDiceStageHtml(roll: DiceRollBreakdown | null): string {
    if (!roll) {
      return `
        <div class="dice-placeholder">
          Elige una acción para lanzar los dados del turno.
        </div>
      `;
    }

    if (roll.actionType === 'defend' || roll.actionType === 'skip' || roll.actionType === 'relay') {
      return `<div class="dice-summary-text"><strong>${this.escapeHtml(roll.headline ?? '')}</strong> ${this.escapeHtml(roll.summary)}</div>`;
    }

    if (roll.actionType === 'potion' || roll.actionType === 'rescue') {
      return `
        <div class="dice-visual-row">
          <div class="die-box die-dmg rolling" id="anim-die-dmg">+${roll.healAmount ?? '?'}</div>
          <div class="dice-detail">
            <div class="dice-headline">${this.escapeHtml(roll.headline ?? `¡Curación! +${roll.healAmount ?? 0} PV`)}</div>
            <div class="dice-formula">${this.escapeHtml(roll.summary)}</div>
          </div>
        </div>
      `;
    }

    if (
      roll.actionType === 'bomb' ||
      roll.actionType === 'duo' ||
      roll.actionType === 'special' ||
      roll.actionType === 'skill_safe' ||
      roll.actionType === 'skill_shield' ||
      roll.actionType === 'skill_pierce'
    ) {
      const badgeText =
        roll.actionType === 'bomb'
          ? '¡BOMBA!'
          : roll.actionType === 'duo'
            ? '¡DÚO!'
            : roll.actionType === 'skill_shield'
            ? '¡ESCUDO!'
            : roll.hit
              ? '¡HABILIDAD!'
              : '¡ESQUIVADO!';
      const badgeCls = roll.hit ? 'crit' : 'miss';
      const boxVal =
        roll.actionType === 'skill_shield'
          ? `+${roll.healAmount ?? 8}`
          : roll.hit
            ? String(roll.damageTotal ?? '?')
            : '—';
      return `
        <div class="dice-visual-row">
          <div class="die-box ${roll.hit ? 'die-dmg crit' : 'die-d20 miss'}" id="anim-die-dmg">${boxVal}</div>
          <div class="dice-detail">
            <div class="dice-headline">
              <span class="roll-badge ${badgeCls}">${badgeText}</span>
              <span>${this.escapeHtml(roll.headline ?? '')}</span>
            </div>
            <div class="dice-formula">${this.escapeHtml(roll.actorName)}${roll.targetName ? ` → ${this.escapeHtml(roll.targetName)}` : ''}</div>
          </div>
        </div>
      `;
    }

    if (roll.actionType === 'luck') {
      const isJackpot = roll.luckOutcome === 'jackpot';
      const outcomeCls = roll.critical ? 'crit' : isJackpot ? 'hit' : 'fumble';
      const outcomeText = roll.critical
        ? '¡RACHA MÁXIMA!'
        : isJackpot
          ? '¡GOLPE DE SUERTE!'
          : '¡MALA SUERTE!';

      return `
        <div class="dice-visual-row">
          <div class="die-box die-dmg ${isJackpot ? '' : 'fumble'}" id="anim-die-dmg">${roll.damageTotal ?? '?'}</div>
          <div class="dice-detail">
            <div class="dice-headline">
              <span class="roll-badge ${outcomeCls}">${outcomeText}</span>
              <span>${this.escapeHtml(roll.headline ?? '')}</span>
            </div>
            <div class="dice-formula">
              ${this.escapeHtml(roll.actorName)} → ${this.escapeHtml(roll.targetName ?? '')}
            </div>
          </div>
        </div>
      `;
    }

    const outcomeCls = roll.critical ? 'crit' : roll.fumble ? 'fumble' : roll.hit ? 'hit' : 'miss';
    const outcomeText =
      roll.actorKind === 'enemy' && roll.critical
        ? '¡GOLPE PESADO!'
        : roll.critical
          ? '¡CRÍTICO!'
          : roll.fumble
            ? '¡FALLO!'
            : roll.hit
              ? '¡GOLPE CERTERO!'
              : '¡FALLÓ!';
    const dice = roll.dice ?? [0, 0];

    return `
      <div class="dice-visual-row">
        <div class="die-box die-d20 ${outcomeCls}" data-die="0">${dice[0] || '?'}</div>
        <div class="die-box die-d20 ${outcomeCls}" data-die="1">${dice[1] || '?'}</div>
        ${
          roll.hit
            ? `<div class="die-box die-dmg" id="anim-die-dmg">${roll.damageTotal ?? '?'}</div>`
            : ''
        }
        <div class="dice-detail">
          <div class="dice-headline">
            <span class="roll-badge ${outcomeCls}">${outcomeText}</span>
            <span>${this.escapeHtml(roll.headline ?? '')}</span>
          </div>
          <div class="dice-formula">
            ${this.escapeHtml(roll.actorName)} → ${this.escapeHtml(roll.targetName ?? '')}
          </div>
        </div>
      </div>
    `;
  }

  private animateDice(roll: DiceRollBreakdown): void {
    if (this.diceTimer !== null) {
      window.clearInterval(this.diceTimer);
      this.diceTimer = null;
    }

    const dieEls = Array.from(this.overlayEl?.querySelectorAll<HTMLElement>('[data-die]') ?? []);
    const dmgEl = this.overlayEl?.querySelector<HTMLElement>('#anim-die-dmg');
    if (dieEls.length === 0 && !dmgEl) return;

    dieEls.forEach((el) => el.classList.add('rolling'));
    dmgEl?.classList.add('rolling');

    let ticks = 0;
    this.diceTimer = window.setInterval(() => {
      ticks += 1;
      dieEls.forEach((el) => {
        el.textContent = String(Math.floor(Math.random() * 6) + 1);
      });
      if (dmgEl) dmgEl.textContent = String(Math.floor(Math.random() * 10) + 1);

      if (ticks >= 7) {
        if (this.diceTimer !== null) {
          window.clearInterval(this.diceTimer);
          this.diceTimer = null;
        }
        dieEls.forEach((el, idx) => {
          el.classList.remove('rolling');
          el.textContent = String(roll.dice?.[idx] ?? '?');
        });
        if (dmgEl) {
          dmgEl.classList.remove('rolling');
          dmgEl.textContent = String(roll.damageTotal ?? roll.healAmount ?? '?');
        }
      }
    }, 55);
  }

  private renderFinalBlow(): void {
    if (this.finalBlowStarted || !this.pendingOutcome) return;
    this.finalBlowStarted = true;
    this.playBossDownFx(this.pendingOutcome);
    const roll = this.pendingOutcome.lastRoll ?? null;
    const hasDice = Boolean(
      roll && (roll.dice !== undefined || roll.damageTotal !== undefined || roll.healAmount !== undefined)
    );
    if (hasDice && roll) {
      const overlay = this.ensureOverlay();
      overlay.innerHTML = `
        <div class="modal-card" role="dialog" aria-modal="true" aria-label="Último golpe">
          <div class="modal-kicker">Último golpe</div>
          <div class="dice-stage">${this.renderDiceStageHtml(roll)}</div>
        </div>
      `;
      this.animateDice(roll);
    }
    window.setTimeout(() => this.commitOutcome(), hasDice ? 7 * 55 + 700 : 500);
  }

  private commitOutcome(): void {
    if (!this.pendingOutcome) return;
    if (this.diceTimer !== null) {
      window.clearInterval(this.diceTimer);
      this.diceTimer = null;
    }
    this.outcome = this.pendingOutcome;
    this.pendingOutcome = null;
    this.renderOutcome(this.outcome);
    this.playOutcomeFx(this.outcome);
  }

  // ---------------------------------------------------------------------------
  // Phase 12: portraits, floating numbers and big moments
  // ---------------------------------------------------------------------------

  private portraitHtml(emoji: string, frame: string, dead: boolean, badge = '', color = ''): string {
    return `<span class="cc-portrait frame-${frame}${dead ? ' is-dead' : ''}" data-portrait${
      color ? ` style="--frame-color:${color}"` : ''
    }><span class="cc-portrait-emoji">${emoji}</span>${dead ? '<span class="cc-portrait-skull">💀</span>' : ''}${
      badge ? `<span class="cc-portrait-badge">${badge}</span>` : ''
    }</span>`;
  }

  private enemyPortraitHtml(enemy: CombatEnemy): string {
    const frame = enemy.isBoss || enemy.elite ? 'gold' : (enemy.role ?? 'normal');
    return this.portraitHtml(enemyEmoji(enemy.name), frame, enemy.hp <= 0);
  }

  private playerPortraitHtml(p: PublicPlayerState): string {
    const color = PLAYER_CLASSES[p.playerClass]?.colorHex ?? '';
    const badge = p.race ? RACE_EMOJI[p.race] ?? '' : '';
    return this.portraitHtml(PLAYER_EMOJI[p.playerClass] ?? '🙂', 'player', p.hp <= 0, badge, color);
  }

  /** Compare HP and gold with the last render: float numbers over whoever changed. */
  private playHitFx(room: PublicRoomState, combat: CombatState): void {
    const overlay = this.overlayEl;
    if (!overlay) return;
    const fresh = this.fxCombatId !== combat.id;
    const roll = combat.lastRoll ?? null;
    const rollSig = roll ? `${combat.round}:${combat.turnIndex}:${roll.summary}` : null;
    const newRoll = !fresh && rollSig !== null && rollSig !== this.fxRollSig;
    const units = [
      ...combat.enemies.map((e) => ({ id: e.id, hp: e.hp })),
      ...room.players.map((p) => ({ id: p.id, hp: p.hp })),
    ];

    if (!fresh) {
      const stack = new Map<string, number>();
      const card = (id: string): HTMLElement | null =>
        Array.from(overlay.querySelectorAll<HTMLElement>('[data-fx-id]')).find((el) => el.dataset.fxId === id) ?? null;
      const pop = (id: string, text: string, kind: FloatKind): HTMLElement | null => {
        const el = card(id);
        const n = stack.get(id) ?? 0;
        stack.set(id, n + 1);
        floatNumber(el?.querySelector('[data-portrait]') ?? el, text, kind, n);
        return el;
      };
      for (const u of units) {
        const prev = this.fxHp.get(u.id);
        if (prev === undefined) continue;
        const d = u.hp - prev;
        if (d < 0) {
          const crit = Boolean(newRoll && roll?.critical && roll.targetId === u.id);
          const el = pop(u.id, crit ? `-${-d} ¡CRÍTICO!` : `-${-d}`, crit ? 'crit' : 'hit');
          shakePortrait(el?.querySelector('[data-portrait]') ?? null, crit);
        } else if (d > 0) {
          pop(u.id, `+${d}`, 'heal');
        }
      }
      if (newRoll && roll?.targetId && (roll.hit === false || roll.fumble)) {
        const t = units.find((u) => u.id === roll.targetId);
        if (t && this.fxHp.get(t.id) === t.hp) pop(t.id, 'Fallo', 'miss');
      }
      for (const p of room.players) {
        const prev = this.fxGold.get(p.id);
        if (prev !== undefined && (p.gold ?? 0) < prev) pop(p.id, `-${prev - (p.gold ?? 0)} oro`, 'gold-loss');
      }
    }

    if (fresh) {
      this.fxHp.clear();
      this.fxGold.clear();
    }
    for (const u of units) this.fxHp.set(u.id, u.hp);
    for (const p of room.players) this.fxGold.set(p.id, p.gold ?? 0);
    this.fxCombatId = combat.id;
    this.fxRollSig = rollSig;
  }

  /** Boss beaten: screen flash + "¡<boss> ha caído!". */
  private playBossDownFx(outcome: CombatEndedPayload): void {
    const combat = this.lastCombatRoom?.combat;
    if (!outcome.victory || !combat?.isBoss) return;
    const boss = combat.enemies.find((e) => e.isBoss) ?? combat.enemies[0];
    if (!boss) return;
    showBanner(`¡${boss.name} ha caído!`, 'boss', FX_BOSS_BANNER_MS, true);
    this.bossBannerUntil = Date.now() + FX_BOSS_BANNER_MS;
  }

  /** Outcome screen: stolen gold paid back (orange +X oro) and level-up banner. */
  private playOutcomeFx(outcome: CombatEndedPayload): void {
    const before = this.lastCombatRoom;
    this.lastCombatRoom = null;
    const mine = this.myPlayerId ?? '';
    const card = this.overlayEl?.querySelector('.effect-gold') ?? this.overlayEl?.querySelector('.modal-card') ?? null;
    const stolen = before?.combat?.stolenGold?.[mine] ?? 0;
    if (outcome.victory && stolen > 0) floatNumber(card, `+${stolen * 2} oro`, 'gold-gain');

    if (!before) return;
    const ups: string[] = [];
    let myUp: number | null = null;
    for (const p of outcome.room.players) {
      const old = before.players.find((q) => q.id === p.id);
      if (!old || (p.level ?? 1) <= (old.level ?? 1)) continue;
      if (p.id === mine) myUp = p.level ?? 1;
      else ups.push(`${p.name} sube a Nivel ${p.level ?? 1}`);
    }
    if (myUp === null && ups.length === 0) return;
    const text = myUp !== null ? [`¡Subes a Nivel ${myUp}!`, ...ups].join(' · ') : ups.join(' · ');
    const delay = Math.max(0, this.bossBannerUntil - Date.now());
    window.setTimeout(() => showBanner(text, 'level', FX_LEVEL_BANNER_MS), delay);
  }

  private defenseLabel(def: number): string {
    return `Defensa ${def} (-${Math.round(damageReduction(def) * 100)}%)`;
  }

  private cooldownText(turns: number): string {
    return `Recargando: ${turns} turno${turns === 1 ? '' : 's'}`;
  }

  private renderOutcome(outcome: CombatEndedPayload): void {
    const overlay = this.ensureOverlay();
    const mine = this.myPlayerId ?? '';
    const myXp = outcome.xpByPlayer?.[mine] ?? outcome.xpGained;
    const myGold = outcome.goldByPlayer?.[mine] ?? outcome.goldGained;
    const loot = outcome.lootByPlayer ?? {};
    const lootCards = (loot[mine] ?? [])
      .map((drop) => {
        const def = ITEMS_BY_ID[drop.itemId];
        const color = RARITY_COLORS[drop.rarity];
        return `
          <div class="loot-card${drop.rarity === 'exclusivo' ? ' rarity-exclusivo' : ''}" style="border-color:${color}; --loot-glow:${color}">
            <div class="loot-kicker" style="color:${color}">${RARITY_LABELS[drop.rarity]}</div>
            <div class="loot-name" style="color:${color}">${this.escapeHtml(drop.itemName)}</div>
            ${def ? `<div class="item-stats-line">${this.escapeHtml(statsLine(def))}</div>` : ''}
            ${def?.trait ? `<div class="shop-item-desc">${this.escapeHtml(def.trait)}</div>` : ''}
            ${drop.lost ? '<div class="item-curse-warn">Tu mochila está llena: el objeto se perdió.</div>' : '<div class="loot-note">Guardado en tu mochila.</div>'}
          </div>`;
      })
      .join('');
    const allyLoot = Object.entries(loot)
      .filter(([id]) => id !== mine)
      .map(([id, drops]) => {
        const name = outcome.room.players.find((p) => p.id === id)?.name ?? 'Aliado';
        return drops
          .map(
            (d) =>
              `<span class="effect-pill" style="color:${RARITY_COLORS[d.rarity]}; border-color:${RARITY_COLORS[d.rarity]}66">${this.escapeHtml(name)}: ${this.escapeHtml(d.itemName)}</span>`
          )
          .join('');
      })
      .join('');
    overlay.innerHTML = `
      <div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="combat-end-title">
        <div class="modal-header">
          <div>
            <div class="modal-kicker">Fin del combate</div>
            <h2 id="combat-end-title" class="modal-title">
              ${outcome.victory ? '¡Victoria!' : 'Retirada forzosa'}
            </h2>
          </div>
          <span class="source-pill ${outcome.victory ? 'source-ai' : 'source-fallback'}">
            ${outcome.victory ? 'Victoria' : 'Derrota'}
          </span>
        </div>

        <p class="modal-narration">${this.escapeHtml(outcome.summary)}</p>

        ${
          outcome.victory && (myXp > 0 || myGold > 0)
            ? `
          <div class="effects-row">
            <span class="effect-pill effect-xp">+${myXp} EXP</span>
            <span class="effect-pill effect-gold">+${myGold} Oro</span>
          </div>
        `
            : ''
        }
        ${outcome.victory && lootCards ? `<div class="loot-row">${lootCards}</div>` : ''}
        ${outcome.victory && allyLoot ? `<div class="effects-row">${allyLoot}</div>` : ''}

        <div class="modal-footer" style="justify-content: flex-end;">
          <button type="button" id="combat-continue-btn" class="btn">Continuar aventura</button>
        </div>
      </div>
    `;

    overlay.querySelector('#combat-continue-btn')?.addEventListener('click', () => {
      this.clearOutcome();
      this.hide();
      this.callbacks.onOutcomeClosed();
    });
  }

  public showDodgePrompt(
    enemyName: string,
    targetPlayerId: string,
    targetPlayerName: string,
    windowMs: number,
    heavy = false,
    area = false,
    note = '',
    speed = 1
  ): void {
    const slot = this.overlayEl?.querySelector<HTMLElement>('#combat-action-qte-slot');
    if (!slot) return;
    this.clearActionListeners();
    // Phase 8: 2+ enemies in a row play 1.5x faster
    slot.classList.toggle('enemy-fast', speed > 1);
    slot.style.setProperty('--enemy-speed', String(speed));
    const heavyTag =
      (speed > 1 ? ' <span class="fast-tag">⏩ x1.5</span>' : '') +
      (heavy && !note ? ' <strong>¡GOLPE PESADO (x1.6)!</strong>' : '') +
      (note ? ` <strong>${this.escapeHtml(note)}</strong>` : '');

    if (area) {
      slot.innerHTML = note
        ? `<div class="qte-banner qte-watch">${this.escapeHtml(enemyName)}:${heavyTag}</div>`
        : `<div class="qte-banner qte-watch">${this.escapeHtml(enemyName)} prepara un <strong>ATAQUE EN ÁREA</strong> contra todo el grupo.${heavyTag}</div>`;
      return;
    }

    if (targetPlayerId !== this.myPlayerId) {
      slot.innerHTML = `<div class="qte-banner qte-watch">${this.escapeHtml(enemyName)} apunta a <strong>${this.escapeHtml(targetPlayerName)}</strong>...${heavyTag}</div>`;
      return;
    }

    let dodged = false;
    let pos = 10;
    let dir = 1;
    let lastTs = performance.now();

    slot.innerHTML = `
      <div class="dodge-bar-wrap">
        <div class="dodge-bar-title">
          ¡${this.escapeHtml(enemyName)} ataca!${heavyTag} Pulsa <strong>ESPACIO</strong> o <strong>CLIC</strong> en la zona central
        </div>
        <button type="button" id="combat-dodge-now-btn" class="dodge-track" aria-label="Barra de esquiva">
          <span class="dodge-zone-med"></span>
          <span class="dodge-zone-perf ${this.viewerRace === 'Elf' ? 'wide' : ''}"></span>
          <span class="dodge-cursor" id="dodge-cursor" style="left:10%"></span>
        </button>
      </div>
    `;

    const cursorEl = slot.querySelector<HTMLElement>('#dodge-cursor');
    const stepCursor = (now: number) => {
      if (dodged) return;
      const dt = Math.min(50, Math.max(1, now - lastTs)) / 1000;
      lastTs = now;
      pos += dir * 215 * dt;
      if (pos >= 98) {
        pos = 98;
        dir = -1;
      } else if (pos <= 2) {
        pos = 2;
        dir = 1;
      }
      if (cursorEl) cursorEl.style.left = `${pos}%`;
      this.dodgeRaf = requestAnimationFrame(stepCursor);
    };
    this.dodgeRaf = requestAnimationFrame(stepCursor);

    const triggerDodge = () => {
      if (dodged) return;
      dodged = true;
      const perfectBand = this.viewerRace === 'Elf' ? 11 : 7;
      const quality: 'perfect' | 'medium' | 'bad' =
        pos >= 50 - perfectBand && pos <= 50 + perfectBand
          ? 'perfect'
          : pos >= 28 && pos <= 72
            ? 'medium'
            : 'bad';
      this.clearActionListeners();
      this.callbacks.onDodge(quality);

      const label =
        quality === 'perfect'
          ? '¡Esquiva PERFECTA! (-30% daño)'
          : quality === 'medium'
            ? '¡Esquiva MEDIA! (-15% daño)'
            : '¡Mala esquiva! (0% reducción)';
      const cls = quality === 'bad' ? 'qte-watch' : 'qte-success';
      slot.innerHTML = `<div class="qte-banner ${cls}">${label}</div>`;
    };

    slot.querySelector('#combat-dodge-now-btn')?.addEventListener('click', triggerDodge);
    this.dodgeKeyListener = (e: KeyboardEvent) => {
      if (e.key === ' ') {
        e.preventDefault();
        triggerDodge();
      }
    };
    window.addEventListener('keydown', this.dodgeKeyListener);

    this.dodgeTimer = window.setTimeout(() => {
      if (!dodged) {
        this.clearActionListeners();
        slot.innerHTML = '';
      }
    }, windowMs);
  }

  private startSkillQte(action: CombatActionType, targetId?: string): void {
    const slot = this.overlayEl?.querySelector<HTMLElement>('#combat-action-qte-slot');
    if (!slot) {
      this.callbacks.onAction(action, targetId, 0);
      return;
    }
    this.clearActionListeners();

    let step = 0;
    let finished = false;
    const renderQte = () => {
      slot.innerHTML = `
        <div class="qte-seq-box">
          <div class="qte-seq-title">¡Potencia tu habilidad! Pulsa <strong>1 → 2 → 3</strong> o haz clic rápido:</div>
          <div class="qte-seq-btns">
            ${[1, 2, 3]
              .map(
                (n) => `
              <button type="button" class="btn btn-sm qte-step-btn ${step >= n ? 'done' : step + 1 === n ? 'next' : ''}" data-step="${n}">
                ${step >= n ? '✓' : n}
              </button>
            `
              )
              .join('')}
          </div>
        </div>
      `;

      slot.querySelectorAll<HTMLButtonElement>('.qte-step-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const n = Number(btn.dataset.step);
          advance(n);
        });
      });
    };

    const complete = () => {
      if (finished) return;
      finished = true;
      this.clearActionListeners();
      slot.innerHTML = '';
      this.callbacks.onAction(action, targetId, step);
    };

    const advance = (n: number) => {
      if (finished || n !== step + 1) return;
      step = n;
      if (step >= 3) {
        complete();
      } else {
        renderQte();
      }
    };

    this.qteKeyListener = (e: KeyboardEvent) => {
      if (e.key === '1') advance(1);
      else if (e.key === '2') advance(2);
      else if (e.key === '3') advance(3);
    };
    window.addEventListener('keydown', this.qteKeyListener);

    this.qteTimer = window.setTimeout(complete, 2400);
    renderQte();
  }

  /** Phase 5: small banner with the map rule (highlighted in round 1). */
  /** Phase 8: Animar / Cubrir active this round. */
  private renderSupportBanner(combat: CombatState): string {
    const s = combat.support;
    if (!s || s.round !== combat.round || (!s.animar && !s.cubrir)) return '';
    const parts: string[] = [];
    if (s.animar) parts.push(`📣 Animar (${this.escapeHtml(s.animar)}): +8% daño`);
    if (s.cubrir) parts.push(`🛡️ Cubrir (${this.escapeHtml(s.cubrir)}): -8% daño recibido`);
    return `<div class="support-banner">${parts.join(' · ')} <small>esta ronda</small></div>`;
  }

  /** Phase 8: Apoyo buttons while it is not your turn (3+ players, once per round). */
  private renderSupportButtons(
    room: PublicRoomState,
    combat: CombatState,
    me: PublicPlayerState,
    isMyTurn: boolean
  ): string {
    if (combat.mode !== 'pve' || room.players.length < SUPPORT_MIN_PLAYERS || isMyTurn || me.hp <= 0) return '';
    const s = combat.support && combat.support.round === combat.round ? combat.support : null;
    const used = Boolean(s?.usedIds.includes(me.id));
    const btn = (kind: 'animar' | 'cubrir', icon: string, label: string, tip: string): string => {
      const taken = Boolean(s?.[kind]);
      const disabled = used || taken;
      const why = used ? 'Ya apoyaste esta ronda' : taken ? 'Ya activo esta ronda' : tip;
      return `<button type="button" class="cc-support-btn" data-support="${kind}" title="${this.escapeHtml(why)}" data-tip="${this.escapeHtml(why)}" ${disabled ? 'disabled' : ''}>${icon} ${label}</button>`;
    };
    return `<div class="cc-support-row">
      <span class="cc-support-label">Apoyo (1 por ronda):</span>
      ${btn('animar', '📣', 'Animar', 'Todo el grupo hace +8% de daño esta ronda.')}
      ${btn('cubrir', '🛡️', 'Cubrir', 'Todo el grupo recibe -8% de daño esta ronda.')}
    </div>`;
  }

  private renderRegionBanner(combat: CombatState): string {
    const r = combat.region;
    if (!r) return '';
    const live: string[] = [];
    if (r.id === 'solceniza') live.push(`Ahora +${Math.round(Math.min(0.3, 0.05 * combat.round) * 100)}% de daño`);
    if (r.id === 'archipielago-coral') {
      live.push(combat.round % 2 === 1 ? 'Ronda impar: +15% de daño' : 'Ronda par: -15% de daño recibido');
    }
    if (r.id === 'abismo-cristal') {
      const left = 3 - (combat.round % 3);
      live.push(`Cristales: ${Math.round(r.crystal ?? 0)} • explotan en ${left} ronda${left === 1 ? '' : 's'}`);
    }
    if (r.id === 'plano-astral' && r.reversed) live.push('Orden invertido');
    if (r.trap) live.push(`🪤 Trampa en ${TRAP_LABELS[r.trap]}`);
    const liveHtml = live.length > 0 ? ` <span class="region-banner-live">${this.escapeHtml(live.join(' • '))}</span>` : '';
    return `<div class="region-banner ${combat.round === 1 ? 'region-banner-new' : ''}"><strong>${this.escapeHtml(r.name)}:</strong> ${this.escapeHtml(r.desc)}${liveHtml}</div>`;
  }

  /** Phase 7: what this enemy will do next, above its card. */
  private renderIntent(enemy: CombatEnemy, myPlayerId: string | null): string {
    const it = enemy.intent;
    if (!it) return '';
    const who = it.area ? 'todos' : it.targetId === myPlayerId ? 'Tú' : it.targetName;
    const parts = [`→ ${this.escapeHtml(who)} ~${it.dmg}`];
    if (it.effect) parts.push(this.escapeHtml(it.effect));
    const icon = it.heavy ? '💥' : it.area ? '🌀' : '🗡';
    const cls = `enemy-intent${it.heavy ? ' heavy' : ''}${it.targetId === myPlayerId || it.area ? ' at-me' : ''}`;
    const tip = it.heavy
      ? `Próximo ataque: GOLPE PESADO a ${it.targetName}, ~${it.dmg} de daño. Defender lo reduce.`
      : `Próximo ataque: ${it.area ? 'a todo el grupo' : it.targetName}, ~${it.dmg} de daño.`;
    return `<div class="${cls}" title="${this.escapeHtml(tip)}">${icon} ${it.heavy ? '<strong>¡PESADO!</strong> ' : ''}${parts.join(' · ')}${
      it.mechanic ? `<div class="enemy-intent-mech">${this.escapeHtml(it.mechanic)}</div>` : ''
    }</div>`;
  }

  private renderStatusPills(statuses: CombatStatus[]): string {
    const labels: Record<CombatStatus['kind'], { text: string; cls: string }> = {
      burn: { text: 'Quemado', cls: 'tag-burn' },
      poison: { text: 'Veneno', cls: 'tag-poison' },
      marked: { text: 'Marcado (Combo)', cls: 'tag-marked' },
      weak: { text: 'Débil (próx. golpe -30%)', cls: 'tag-burn' },
      chilled: { text: 'Helado', cls: 'tag-marked' },
      frozen: { text: 'Congelado', cls: 'tag-marked' },
      cursed: { text: 'Maldito (curas -50%)', cls: 'tag-fury' },
      shielded: { text: 'Escudo (-40%)', cls: 'tag-marked' },
    };
    return statuses
      .map((s) => {
        const meta = labels[s.kind];
        const stacks = (s.stacks ?? 1) > 1 ? ` x${s.stacks}` : '';
        return `<span class="status-tag ${meta.cls}">${meta.text}${stacks} (${s.turns})</span>`;
      })
      .join('');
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
