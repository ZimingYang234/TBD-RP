import {
  MYTHICS,
  PLAYER_CLASSES,
  SKILL_COOLDOWNS,
  SKILL_TREE,
  ATTACK_CRIT_MIN,
  ATTACK_MISS_MAX,
  DUO_BAR_MAX,
  DUO_PROMPT_MS,
  RELAY_COOLDOWN,
  LUCK_PER_POINT,
  ITEMS_BY_ID,
  RARITY_COLORS,
  RARITY_LABELS,
  BOSS_MECHANICS,
  ELITE_TRAITS,
  damageReduction,
  luckStreakMultiplier,
  type MythicId,
  type CombatEndedPayload,
  type CombatState,
  type CombatStatus,
  type DiceRollBreakdown,
  type PublicRoomState,
} from '@tbd/shared';
import { ICON_HEART, ICON_LUCK, ICON_POTION, ICON_RAPHAEL, ICON_SHIELD, ICON_SWORD, ICON_URIEL } from './icons';
import { statsLine } from './itemText';

export type CombatActionType =
  | 'attack'
  | 'luck'
  | 'special'
  | 'skill_safe'
  | 'skill_shield'
  | 'skill_pierce'
  | 'defend'
  | 'potion'
  | 'bomb'
  | 'mythic_uriel'
  | 'mythic_raphael'
  | 'relay'
  | 'rescue';

export interface CombatModalCallbacks {
  onAction: (action: CombatActionType, targetId?: string, qteScore?: number) => void;
  onDuoRequest: (allyId: string, targetId?: string) => void;
  onDuoRespond: (accept: boolean) => void;
  onDodge: (quality: 'perfect' | 'medium' | 'bad') => void;
  onSkipTurn: () => void;
  onOutcomeClosed: () => void;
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
              class="combat-enemy-card ${isSelected ? 'selected' : ''} ${isDead ? 'dead' : ''}"
              data-target-id="${rival.id}"
              ${isDead ? 'disabled' : ''}
            >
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
            <div class="combat-ally-card ${isTurn ? 'active-turn' : ''} ${p.hp <= 0 ? 'dead' : ''}">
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
          const mechBadge = mech
            ? `<span class="status-tag tag-mech" title="${this.escapeHtml(mech.desc)}">${this.escapeHtml(mech.name)}</span>`
            : '';
          const alertLine =
            enemy.alert && !isDead ? `<div class="enemy-alert">⚠ ${this.escapeHtml(enemy.alert)}</div>` : '';
          return `
            <button
              type="button"
              class="combat-enemy-card ${isSelected ? 'selected' : ''} ${isDead ? 'dead' : ''}"
              data-target-id="${enemy.id}"
              ${isDead ? 'disabled' : ''}
            >
              <div class="combat-card-head">
                <strong class="${elite ? 'elite-name' : ''}">${this.escapeHtml(enemy.name)} ${phaseBadge}</strong>
                <span class="badge badge-icon">${ICON_SHIELD} ${this.defenseLabel(enemy.ac)}</span>
              </div>
              <div class="combat-hp-text stat-row-inline">${ICON_HEART} ${enemy.hp}/${enemy.maxHp} • ${ICON_SWORD} Daño ~${Math.round(enemy.dmg)} • Nv. ${enemy.level}</div>
              ${eliteBadge || mechBadge || statusPills ? `<div class="status-tags-row">${eliteBadge}${mechBadge}${statusPills}</div>` : ''}
              ${alertLine}
              <div class="hp-bar"><div class="hp-fill enemy-hp" style="width:${hpPct}%"></div></div>
              ${isSelected ? '<div class="target-tag">Objetivo seleccionado</div>' : ''}
              ${isDead ? '<div class="target-tag dead-tag">Derrotado</div>' : ''}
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
            <div class="combat-ally-card ${isTurn ? 'active-turn' : ''} ${p.hp <= 0 ? 'dead' : ''}">
              <div class="combat-card-head">
                <span style="display:flex; align-items:center; gap:7px;">
                  <span class="class-dot" style="background:${cfg.colorHex}; color:${cfg.colorHex}"></span>
                  <strong>${this.escapeHtml(p.name)}${p.id === myPlayerId ? ' (Tú)' : ''}</strong>
                </span>
                <span class="badge badge-icon">${ICON_SHIELD} ${this.defenseLabel(p.ac)}</span>
              </div>
              <div class="combat-hp-text stat-row-inline">${ICON_HEART} ${p.hp}/${p.maxHp}${isDefending ? ' • Defendiendo (-20%)' : ''}</div>
              ${pStatuses ? `<div class="status-tags-row">${pStatuses}</div>` : ''}
              <div class="hp-bar"><div class="hp-fill" style="width:${hpPct}%"></div></div>
            </div>
          `;
        })
        .join('');
    }

    const freePotions = myPlayerId ? combat.potionsLeftByPlayer[myPlayerId] ?? 0 : 0;
    const bagPotions = me?.inventory?.potion ?? 0;
    const potionsLeft = freePotions + bagPotions;
    const bombsLeft = me?.inventory?.bomb ?? 0;
    const myCooldowns = myPlayerId ? combat.cooldownsByPlayer?.[myPlayerId] ?? {} : {};
    const cooldownLeft = (key: string): number => myCooldowns[key] ?? 0;
    const specialCd = cooldownLeft('special');
    const myStreak = myPlayerId ? combat.luckStreakByPlayer?.[myPlayerId] ?? 0 : 0;
    const nextLuckMult = luckStreakMultiplier(myStreak);
    const luckPct = Math.round((me?.luckBonus ?? 0) * LUCK_PER_POINT * 100);
    const unlockedTreeActives = SKILL_TREE.filter(
      (n) =>
        n.kind === 'active' &&
        n.combatAction &&
        (me?.unlockedSkills ?? []).includes(n.id)
    );
    const myClassCfg = me ? PLAYER_CLASSES[me.playerClass] : null;
    this.viewerRace = me?.race ?? null;
    const roll = combat.lastRoll;
    const logHtml = combat.log
      .slice(-5)
      .map((line) => `<div>${this.escapeHtml(line)}</div>`)
      .join('');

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
                    : '¡TU TURNO! Elige objetivo y acción'
                  : duoPending
                    ? 'Esperando respuesta al Dúo...'
                    : activeTurn
                      ? `Turno de ${this.escapeHtml(actingName ?? '')}${relay ? ' (Relevo)' : ''}`
                      : 'Combate'
              }
            </h2>
          </div>
          <span class="source-pill ${isMyTurn ? 'source-ai' : 'source-cache'}">
            ${isMyTurn ? 'Tu turno' : activeTurn?.kind === 'enemy' ? 'Turno enemigo' : 'Esperando'}
          </span>
        </div>

        ${this.renderRegionBanner(combat)}
        <div class="turn-bar">${turnPillsHtml}</div>

        <div class="combat-arena-grid">
          <div>
            <div class="field-label">${isPvp ? 'Rivales (haz clic para elegir objetivo)' : 'Enemigos (haz clic para elegir objetivo)'}</div>
            <div class="combat-enemies-list">${targetsHtml}</div>
          </div>
          <div>
            <div class="field-label">${isPvp ? 'Tu estado' : 'Grupo'}</div>
            <div class="combat-allies-list">${statusHtml}</div>
          </div>
        </div>

        <div class="dice-stage" id="combat-dice-stage">
          ${this.renderDiceStageHtml(roll)}
        </div>

        <div id="combat-action-qte-slot"></div>

        <div class="combat-actions-bar">
          <div class="combat-actions-grid">
            <button type="button" id="combat-attack-btn" class="btn combat-action-btn" ${!isMyTurn || !this.selectedTargetId ? 'disabled' : ''}>
              <span class="combat-btn-title stat-row-inline">${ICON_SWORD} Atacar</span>
              <span class="combat-btn-sub">2d6: ${ATTACK_MISS_MAX} o menos falla, ${ATTACK_CRIT_MIN}+ crítico</span>
            </button>
            <button type="button" id="combat-luck-btn" class="btn btn-luck combat-action-btn" ${!isMyTurn || !this.selectedTargetId ? 'disabled' : ''}>
              <span class="combat-btn-title stat-row-inline">${ICON_LUCK} Suerte (racha ${myStreak})</span>
              <span class="combat-btn-sub">50%: siguiente x${nextLuckMult}${luckPct > 0 ? ` (+${luckPct}%)` : ''}</span>
            </button>
            ${
              myClassCfg
                ? `<button type="button" id="combat-special-btn" class="btn btn-special combat-action-btn" ${!isMyTurn || specialCd > 0 || !this.selectedTargetId ? 'disabled' : ''}>
                    <span class="combat-btn-title">${this.escapeHtml(myClassCfg.specialName)}</span>
                    <span class="combat-btn-sub">${specialCd > 0 ? this.cooldownText(specialCd) : `${this.escapeHtml(myClassCfg.specialDesc)} • Recarga ${SKILL_COOLDOWNS.special}`}</span>
                  </button>`
                : ''
            }
            <button type="button" id="combat-defend-btn" class="btn btn-secondary combat-action-btn" ${!isMyTurn ? 'disabled' : ''}>
              <span class="combat-btn-title stat-row-inline">${ICON_SHIELD} Defender</span>
              <span class="combat-btn-sub">-20% daño hasta tu turno</span>
            </button>
            ${this.renderMythicButtons(me, isMyTurn, combat)}
            <button type="button" id="combat-potion-btn" class="btn btn-secondary combat-action-btn" ${!isMyTurn || potionsLeft <= 0 ? 'disabled' : ''}>
              <span class="combat-btn-title stat-row-inline">${ICON_POTION} Poción (${potionsLeft})</span>
              <span class="combat-btn-sub">Cura 30% de tu vida</span>
            </button>
            ${
              unlockedTreeActives
                .map((node) => {
                  const action = node.combatAction ?? 'skill_safe';
                  const cd = cooldownLeft(action);
                  const needsTarget = action !== 'skill_shield';
                  const disabled = !isMyTurn || cd > 0 || (needsTarget && !this.selectedTargetId);
                  const sub =
                    action === 'skill_shield'
                      ? 'Cura al grupo, -20% daño'
                      : action === 'skill_pierce'
                        ? 'x1.4, ignora Defensa'
                        : 'x1.5, nunca falla';
                  return `<button type="button" class="btn btn-special combat-action-btn combat-tree-skill-btn" data-action="${action}" ${disabled ? 'disabled' : ''}>
                    <span class="combat-btn-title">${this.escapeHtml(node.name)}</span>
                    <span class="combat-btn-sub">${cd > 0 ? this.cooldownText(cd) : `${sub} • Recarga ${SKILL_COOLDOWNS[action]}`}</span>
                  </button>`;
                })
                .join('')
            }
            ${
              bombsLeft > 0
                ? `<button type="button" id="combat-bomb-btn" class="btn btn-danger-outline combat-action-btn" ${!isMyTurn || !this.selectedTargetId ? 'disabled' : ''}>
                    <span class="combat-btn-title">Bomba (${bombsLeft})</span>
                    <span class="combat-btn-sub">Daño directo</span>
                  </button>`
                : ''
            }
          </div>
          ${
            isHost && activeTurn?.kind === 'player' && !isMyTurn
              ? `<button type="button" id="combat-skip-btn" class="btn btn-secondary">Saltar turno (Líder)</button>`
              : ''
          }
        </div>

        ${this.renderCoopHtml(room, combat, myPlayerId, isMyTurn, Boolean(relay))}

        <div class="combat-mini-log">${logHtml}</div>
      </div>
    `;

    overlay.querySelectorAll<HTMLButtonElement>('.combat-enemy-card').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.targetId;
        if (id) {
          this.selectedTargetId = id;
          this.renderCombat(room, combat, myPlayerId);
        }
      });
    });

    overlay.querySelector('#combat-attack-btn')?.addEventListener('click', () => {
      this.callbacks.onAction('attack', this.selectedTargetId ?? undefined);
    });
    overlay.querySelector('#combat-luck-btn')?.addEventListener('click', () => {
      this.callbacks.onAction('luck', this.selectedTargetId ?? undefined);
    });
    overlay.querySelector('#combat-special-btn')?.addEventListener('click', () => {
      this.startSkillQte('special', this.selectedTargetId ?? undefined);
    });
    overlay.querySelector('#combat-defend-btn')?.addEventListener('click', () => {
      this.callbacks.onAction('defend');
    });
    overlay.querySelector('#combat-potion-btn')?.addEventListener('click', () => {
      this.callbacks.onAction('potion');
    });
    overlay.querySelectorAll<HTMLButtonElement>('[data-mythic]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const action = btn.dataset.mythic;
        if (action === 'mythic_uriel' || action === 'mythic_raphael') {
          this.callbacks.onAction(action);
        }
      });
    });
    overlay.querySelector('#combat-bomb-btn')?.addEventListener('click', () => {
      this.callbacks.onAction('bomb', this.selectedTargetId ?? undefined);
    });
    overlay.querySelectorAll<HTMLButtonElement>('.combat-tree-skill-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const action = btn.dataset.action as CombatActionType | undefined;
        if (action) this.startSkillQte(action, this.selectedTargetId ?? undefined);
      });
    });
    overlay.querySelector('#combat-skip-btn')?.addEventListener('click', () => {
      this.callbacks.onSkipTurn();
    });
    overlay.querySelectorAll<HTMLButtonElement>('[data-duo-ally]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const allyId = btn.dataset.duoAlly;
        if (allyId) this.callbacks.onDuoRequest(allyId, this.selectedTargetId ?? undefined);
      });
    });
    overlay.querySelectorAll<HTMLButtonElement>('[data-relay-ally]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const allyId = btn.dataset.relayAlly;
        if (allyId) this.callbacks.onAction('relay', allyId);
      });
    });
    overlay.querySelectorAll<HTMLButtonElement>('[data-rescue-ally]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const allyId = btn.dataset.rescueAlly;
        if (allyId) this.callbacks.onAction('rescue', allyId);
      });
    });
    this.syncDuoPrompt(combat, myPlayerId);

    if (roll) {
      const signature = `${combat.round}:${combat.turnIndex}:${roll.summary}`;
      if (signature !== this.lastAnimatedSignature) {
        this.lastAnimatedSignature = signature;
        this.animateDice(roll);
        if (roll.actionType === 'duo' && this.duoAnimSignature !== signature) {
          this.duoAnimSignature = signature;
          this.playDuoAnimation(roll);
        }
      }
    }
  }

  /** Duo bar, Relevo and Rescate. Hidden in solo and PvP. */
  private renderCoopHtml(
    room: PublicRoomState,
    combat: CombatState,
    myPlayerId: string | null,
    isMyTurn: boolean,
    inRelay: boolean
  ): string {
    if (combat.mode !== 'pve' || room.players.length < 2) return '';
    const bar = Math.max(0, Math.min(DUO_BAR_MAX, combat.duoBar ?? 0));
    const pct = Math.round((bar / DUO_BAR_MAX) * 100);
    const full = bar >= DUO_BAR_MAX;
    const allies = room.players.filter((p) => p.id !== myPlayerId);
    const canPartner = (p: { hp: number; connected: boolean }) => p.hp > 0 && p.connected;
    const relayCd = myPlayerId ? combat.cooldownsByPlayer?.[myPlayerId]?.relay ?? 0 : 0;
    const rescued = combat.rescuedIds ?? [];

    const duoBtns = full
      ? allies
          .filter(canPartner)
          .map(
            (a) => `<button type="button" class="btn btn-duo combat-action-btn" data-duo-ally="${a.id}" ${!isMyTurn || !this.selectedTargetId ? 'disabled' : ''}>
              <span class="combat-btn-title">Dúo con ${this.escapeHtml(a.name)}</span>
              <span class="combat-btn-sub">Ataque combinado • ${Math.round(DUO_PROMPT_MS / 1000)} s para aceptar</span>
            </button>`
          )
          .join('')
      : '';
    const relayBtns = allies
      .filter(canPartner)
      .map(
        (a) => `<button type="button" class="btn btn-secondary combat-action-btn" data-relay-ally="${a.id}" ${!isMyTurn || inRelay || relayCd > 0 ? 'disabled' : ''}>
          <span class="combat-btn-title">Relevo → ${this.escapeHtml(a.name)}</span>
          <span class="combat-btn-sub">${relayCd > 0 ? this.cooldownText(relayCd) : inRelay ? 'No durante un Relevo' : `Actúa ya con +30% daño • Recarga ${RELAY_COOLDOWN}`}</span>
        </button>`
      )
      .join('');
    const rescueBtns = allies
      .filter((a) => a.hp <= 0)
      .map((a) => {
        const used = rescued.includes(a.id);
        return `<button type="button" class="btn btn-heal combat-action-btn" data-rescue-ally="${a.id}" ${!isMyTurn || used ? 'disabled' : ''}>
          <span class="combat-btn-title">Rescatar a ${this.escapeHtml(a.name)}</span>
          <span class="combat-btn-sub">${used ? 'Ya rescatado en este combate' : 'Usa tu turno: vuelve con 30% de vida'}</span>
        </button>`;
      })
      .join('');

    return `
      <div class="coop-panel">
        <div class="duo-bar-row">
          <span class="duo-bar-label">Barra Dúo</span>
          <div class="duo-bar ${full ? 'full' : ''}"><div class="duo-bar-fill" style="width:${pct}%"></div></div>
          <span class="duo-bar-value">${bar}/${DUO_BAR_MAX}</span>
        </div>
        ${inRelay ? '<div class="coop-note">Relevo activo: este golpe hace +30% de daño.</div>' : ''}
        ${duoBtns || relayBtns || rescueBtns ? `<div class="combat-actions-grid coop-actions">${duoBtns}${relayBtns}${rescueBtns}</div>` : ''}
      </div>
    `;
  }

  /** The invited ally sees a 6 s prompt to join the Duo attack. */
  private syncDuoPrompt(combat: CombatState, myPlayerId: string | null): void {
    const req = combat.duoRequest;
    if (!req || req.toId !== myPlayerId) {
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
        <div class="duo-prompt-kicker">¡ATAQUE DÚO!</div>
        <div class="duo-prompt-text"><strong>${this.escapeHtml(req.fromName)}</strong> quiere atacar contigo.</div>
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
    el.className = 'duo-flash';
    el.innerHTML = `
      <div class="duo-flash-names">
        <span class="duo-flash-name left">${this.escapeHtml(roll.actorName)}</span>
        <span class="duo-flash-x">×</span>
        <span class="duo-flash-name right">${this.escapeHtml(roll.partnerName ?? '')}</span>
      </div>
      <div class="duo-flash-title">¡ATAQUE DÚO!</div>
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

  private renderMythicButtons(
    me: { id: string; unlockedMythics?: MythicId[] } | undefined,
    isMyTurn: boolean,
    combat: CombatState
  ): string {
    const owned = me?.unlockedMythics ?? [];
    const used = me ? combat.mythicsUsedByPlayer?.[me.id] ?? [] : [];
    return (['uriel', 'raphael'] as MythicId[])
      .filter((id) => owned.includes(id))
      .map((id) => {
        const info = MYTHICS[id];
        const spent = used.includes(id);
        const icon = id === 'uriel' ? ICON_URIEL : ICON_RAPHAEL;
        const action = id === 'uriel' ? 'mythic_uriel' : 'mythic_raphael';
        return `<button type="button" class="btn btn-special combat-action-btn" data-mythic="${action}" ${!isMyTurn || spent ? 'disabled' : ''}>
          <span class="combat-btn-title stat-row-inline">${icon} ${info.name}</span>
          <span class="combat-btn-sub">${spent ? 'Usada' : this.escapeHtml(info.title)}</span>
        </button>`;
      })
      .join('');
  }

  private renderFinalBlow(): void {
    if (this.finalBlowStarted || !this.pendingOutcome) return;
    this.finalBlowStarted = true;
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
    note = ''
  ): void {
    const slot = this.overlayEl?.querySelector<HTMLElement>('#combat-action-qte-slot');
    if (!slot) return;
    this.clearActionListeners();
    const heavyTag =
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
    if (r.id === 'valderroble' && r.flower) live.push('🌸 Hay una flor');
    const liveHtml = live.length > 0 ? ` <span class="region-banner-live">${this.escapeHtml(live.join(' • '))}</span>` : '';
    return `<div class="region-banner ${combat.round === 1 ? 'region-banner-new' : ''}"><strong>${this.escapeHtml(r.name)}:</strong> ${this.escapeHtml(r.desc)}${liveHtml}</div>`;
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
