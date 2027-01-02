import {
  DOOM_HP_PCT,
  TELL_INFO,
  comboById,
  chainReady,
  GOAL_VILLAGER_ID,
  GOAL_XP_BONUS,
  MYTHICS,
  MYTHICS_ENABLED,
  BATTLE_ITEMS,
  isItemAction,
  itemActionId,
  type ItemAction,
  PLAYER_CLASSES,
  DUO_BAR_MAX,
  DUO_PROMPT_MS,
  ITEMS_BY_ID,
  isGear,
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
  ENEMY_ACTS,
  ROW_INFO,
  enemyRow,
  guardOf,
  rowIn,
  type CombatRow,
  SUPPORT_MIN_PLAYERS,
  FIRE_SPOT_LABELS,
  isHidden,
  type FireSpot,
  damageReduction,
  fireSpotOf,
  heatDefense,
  RACE_EMOJI,
  FX_BOSS_BANNER_MS,
  FX_LOST_TURN_MS,
  FX_STATUS_STEP_MS,
  STATUS_DEFS,
  losesTurn,
  FX_LEVEL_BANNER_MS,
  titleOf,
  FX_TURN_BANNER_MS,
  TRAP_LABELS,
  trapOfAction,
  ELF_DODGE_BANDS,
  ELF_DODGE_PCT,
  isTreeAction,
  needsSlot,
  onceKey,
  rechargeText,
  MANA,
  manaOf,
  missingMana,
  usesMana,
  skillActionInfo,
  characterArt,
  characterBackArt,
  foeArts,
  skillActionArt,
  statusArt,
  type StatusKind,
  type TreeAction,
  type ActionPreview,
  type CombatGroup,
  type CombatGuide,
  type CombatEnemy,
  type PublicPlayerState,
  type MythicId,
  type CombatEndedPayload,
  type CombatState,
  type CombatStatus,
  type StatusEvent,
  type DiceRollBreakdown,
  type PublicRoomState,
  type DamageReductionInfo,
  BAD_STATUSES,
  activeAmulet,
  amuletKey,
  attackMana,
  wornIds,
} from '@tbd/shared';
import { ICON_RAPHAEL, ICON_URIEL } from './icons';
import { menuIcon } from './menuTabs';
import { picText } from './picText';
import { windowHtml } from './window';
import { craftGainHtml } from './itemText';
import { statBarsHtml, statIcon } from './statBars';
import { artHtml, characterHtml, enemyHtml, hasArt, itemBoxHtml, itemHtml, markHtml, materialHtml, preloadArt, statusHtml } from './art';
import { actionEffect, dazeInner, floatNumber, lostTurnEffect, flyTo, fxReduced, lunge, shakePortrait, shakeScreen, showBanner, type ActionFx, type FloatKind } from './combatFx';
import { CombatRule } from './regionRule';
import { BossShow, arenaStyle, bossBarHtml, bossOf, characterBackHtml, springsHtml } from './bossView';
import { FightBackdrop } from './fightBackdrop';

/** Phase 7: the 4 big + 2 small buttons (same place and color every turn). */
const GROUP_INFO: Record<CombatGroup, { label: string; icon: string; tip: string }> = {
  attack: { label: 'Atacar', icon: menuIcon('combate'), tip: 'Golpe con tu arma.' },
  skills: { label: 'Habilidades', icon: itemHtml('slot_estrella'), tip: 'Las que elegiste para este combate.' },
  luck: { label: 'Suerte', icon: statIcon('luck'), tip: '50%: daño multiplicado por tu racha; si fallas pierdes un poco de vida.' },
  defend: { label: 'Defender', icon: statIcon('def'), tip: 'Recibes un 20% menos de daño hasta tu próximo turno.' },
  items: { label: 'Objetos', icon: menuIcon('mochila'), tip: 'Pociones y bombas.' },
  team: { label: 'Equipo', icon: itemHtml('amulet_bond'), tip: 'Dúo, Trío, Relevo y Rescate: acciones con tus aliados.' },
};

/** Colour of each button of the command table. */
const CMD_WOOD: Record<MenuId | 'defend', string> = { fight: 'red', items: 'gold', team: 'purple', defend: 'blue' };
const WEAKNESS_ICONS: Record<string, string> = { attack: menuIcon('combate'), skill: itemHtml('slot_estrella'), luck: statIcon('luck') };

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
  /** Phase 22: skill buttons. Rarity colour ('' = none), text and why it cannot be used now. */
  color?: string;
  tip?: string;
  wait?: string;
  /** Phase 47: its cost in Maná. */
  mana?: number;
  /** Not enough Maná for it. */
  poor?: boolean;
  /** Phase 49: bonus of the chain it would finish now. */
  chain?: string;
}

/** Phase 14: sub-menus. Luchar holds Atacar, Suerte and the skills of this fight. */
type MenuId = 'fight' | 'items' | 'team';

function groupOf(action: string): CombatGroup | null {
  if (action === 'attack' || action === 'luck' || action === 'defend') return action;
  if (action === 'potion' || action === 'bomb' || isItemAction(action)) return 'items';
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
  | TreeAction
  | 'defend'
  | 'potion'
  | 'bomb'
  | ItemAction
  | 'mythic_uriel'
  | 'mythic_raphael'
  | 'relay'
  | 'rescue';

export interface CombatModalCallbacks {
  onAction: (action: CombatActionType, targetId?: string, qteScore?: number) => void;
  onDuoRequest: (allyId: string, targetId?: string, trio?: boolean, allyIds?: string[]) => void;
  onSupport: (kind: 'animar' | 'cubrir') => void;
  /** Phase 52: the button of an amulet. */
  onAmulet: (itemId: string) => void;
  onDuoRespond: (accept: boolean) => void;
  onDodge: (quality: 'perfect' | 'medium' | 'bad') => void;
  /** Phase 15: Elfo triple dodge result (perfect bars, 0-3). */
  onElfDodge: (perfects: number) => void;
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
  /** Shield badge: breakdown open. */
  private drOpen = false;
  private readonly rule = new CombatRule();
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
  private openGroup: MenuId | null = null;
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
  // Phase 21: last status event played, and whose turn was just lost (crossed out in the bar)
  private fxStatusSeq = 0;
  private lostUntil = new Map<string, number>();
  private lastCombatRoom: PublicRoomState | null = null;
  private bossBannerUntil = 0;
  private readonly bossShow = new BossShow();
  private readonly backdrop = new FightBackdrop();
  // Phase 14: battle screen
  private turnBannerKey: string | null = null;
  private logExpanded = false;
  private preloadedCombatId: string | null = null;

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
    this.preloadFight(room, combat);
    this.bossShow.begin(combat);
    const boss = bossOf(combat);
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
    // Phase 14: who steps forward and glows
    const actingUnitId = actingId ?? (activeTurn?.kind === 'enemy' ? activeTurn.id : null);

    if (isPvp) {
      const livingRivals = room.players.filter((p) => p.id !== myPlayerId && p.hp > 0);
      if (!this.selectedTargetId || !livingRivals.some((p) => p.id === this.selectedTargetId)) {
        this.selectedTargetId = livingRivals[0]?.id ?? null;
      }
    } else {
      const livingEnemies = combat.enemies.filter((e) => e.hp > 0 && !isHidden(combat.enemies, e));
      if (!this.selectedTargetId || !livingEnemies.some((e) => e.id === this.selectedTargetId)) {
        this.selectedTargetId = livingEnemies[0]?.id ?? null;
      }
    }

    // Phase 14: turn order bar of small portraits, current first, then who comes next
    const n = combat.turnOrder.length;
    const turnChipsHtml = Array.from({ length: n }, (_, k) => (combat.turnIndex + k) % n)
      .map((idx, k) => {
        const entry = combat.turnOrder[idx];
        const player = entry.kind === 'player' ? room.players.find((p) => p.id === entry.id) : undefined;
        const enemy = entry.kind === 'enemy' ? combat.enemies.find((e) => e.id === entry.id) : undefined;
        const alive = (player?.hp ?? enemy?.hp ?? 0) > 0;
        const face = player ? characterHtml(player) : enemyHtml(entry.name);
        const isMe = entry.id === myPlayerId;
        const lost =
          alive && k > 0 && (losesTurn(player ? combat.playerStatuses?.[entry.id] : enemy?.statuses) || (this.lostUntil.get(entry.id) ?? 0) > Date.now());
        const cls = ['bt-turn-chip', k === 0 ? 'current' : '', entry.kind, alive ? '' : 'ko', isMe ? 'me' : '', lost ? 'lost' : '']
          .filter(Boolean)
          .join(' ');
        const label = k === 0 ? `<span class="bt-turn-name">${this.escapeHtml(isMe ? 'Tú' : entry.name)}</span>` : '';
        return `<span class="${cls}" data-turn-id="${entry.id}" title="${this.escapeHtml(lost ? `${entry.name} pierde el turno` : `${entry.name} (iniciativa ${entry.initiative})`)}"><span class="bt-turn-emoji">${face}</span>${label}</span>`;
      })
      .join('');

    const hpPct = (hp: number, max: number): number => Math.max(0, Math.min(100, Math.round((hp / Math.max(1, max)) * 100)));
    const hpCls = (pct: number): string => (pct <= 25 ? ' hp-low' : pct <= 50 ? ' hp-mid' : '');

    let foesHtml = '';
    let partyHtml = '';

    const playerUnit = (p: PublicPlayerState, foe: boolean): string => {
      const pct = hpPct(p.hp, p.maxHp);
      const isDead = p.hp <= 0;
      const isMe = p.id === myPlayerId;
      const isSelected = foe && p.id === this.selectedTargetId && !isDead;
      const isDefending = combat.defendingIds.includes(p.id);
      const statuses = isDead ? [] : combat.playerStatuses?.[p.id] ?? [];
      const cls = [
        'bt-unit',
        foe ? 'bt-foe' : 'bt-ally',
        isMe ? 'bt-me' : '',
        isSelected ? 'selected' : '',
        isDead ? 'dead' : '',
        actingUnitId === p.id && !isDead ? 'bt-acting' : '',
        isDefending ? 'bt-defending' : '',
      ]
        .filter(Boolean)
        .join(' ');
      const plate = `
        <div class="bt-plate">
          <div class="bt-name-row">
            <strong class="bt-name">${this.escapeHtml(p.name)}</strong>
            <span class="bt-lv">Nv.${p.level ?? 1}</span>
            ${p.aprendiz && !foe ? `<span class="aprendiz-badge" title="Va 4+ niveles por detrás: gana más EXP, pega más fuerte y recibe menos daño.">x${p.catchupMult ?? 1} EXP</span>` : ''}
          </div>
          ${titleOf(p) ? `<div class="player-title">${titleOf(p)}</div>` : ''}
          <div class="hp-bar"><div class="hp-fill${foe ? ' enemy-hp' : ''}${hpCls(pct)}" style="width:${pct}%"></div></div>
          <div class="bt-hp-text">${menuIcon('vida')} ${p.hp}/${p.maxHp} · <span title="${this.escapeHtml(this.defenseLabel(heatDefense(p.ac, p.heat)))}">${statIcon('def')} ${heatDefense(p.ac, p.heat)}</span>${foe ? ` · ${statIcon('atk')} ${p.attackMod}` : ''}${isDefending ? ' · Defiende' : ''}</div>
          ${usesMana(p) && !isDead ? this.manaBarHtml(manaOf(combat, p.id)) : ''}
          ${this.statusIconsHtml(statuses)}
          ${isDead ? '<div class="target-tag dead-tag">Derrotado</div>' : ''}
        </div>`;
      const stage = `
        <div class="bt-stage">
          <span class="bt-ground" aria-hidden="true"></span>
          ${this.playerPortraitHtml(p, statuses, Boolean(boss))}
          ${this.dazeHtml(statuses)}
          ${this.sentenceHtml(statuses)}
          ${isMe && !foe ? '<span class="bt-me-tag">Tú</span>' : ''}
          ${isMe && !foe && !isDead ? this.reductionBadgeHtml(combat.reductions?.[p.id]) : ''}
          ${isSelected ? '<span class="bt-target-mark" aria-hidden="true">▼</span>' : ''}
        </div>`;
      if (foe) {
        return `<button type="button" class="${cls}" data-target-id="${p.id}" data-fx-id="${p.id}" ${isDead ? 'disabled' : ''} aria-label="Objetivo: ${this.escapeHtml(p.name)}">${plate}${stage}</button>`;
      }
      return `<div class="${cls}" data-fx-id="${p.id}">${stage}${plate}</div>`;
    };

    if (isPvp) {
      foesHtml = room.players
        .filter((p) => p.id !== myPlayerId)
        .map((p) => playerUnit(p, true))
        .join('');
      partyHtml = (me ? [me] : room.players).map((p) => playerUnit(p, false)).join('');
    } else {
      const foes = combat.enemies
        .map((enemy, index) => {
          const pct = hpPct(enemy.hp, enemy.maxHp);
          const isSelected = enemy.id === this.selectedTargetId && enemy.hp > 0;
          const isDead = enemy.hp <= 0;
          const statuses = isDead ? [] : enemy.statuses ?? [];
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
            enemy.tellText && !isDead ? `<div class="enemy-tell">${picText(this.escapeHtml(enemy.tellText))}</div>` : '';
          // Phase 35: the fire of this round and of the next one
          const spot = fireSpotOf(index, combat.enemies.length);
          const fireLine = isDead
            ? ''
            : ([combat.region?.fire, combat.region?.fire2].includes(spot) ? `<div class="enemy-fire now" title="Atacarlo de cerca te da Quemadura. Recibe +20% de daño de Quemadura.">${statusHtml('burn')} En el fuego: de cerca quema</div>` : '') +
              ([combat.region?.fireNext, combat.region?.fireNext2].includes(spot) ? `<div class="enemy-fire">${statusHtml('burn')} Arde la próxima ronda</div>` : '');
          const rank = enemy.huntOf ? 'Caza' : enemy.captainOf ? 'Capitán' : enemy.miniBoss ? 'Mini-jefe' : '';
          const captainBadge = rank ? `<span class="status-tag tag-elite">${rank}</span>` : '';
          const addBadge = enemy.summoned ? '<span class="status-tag tag-formation">Refuerzo</span>' : '';
          const weakLine =
            enemy.weakness && !isDead
              ? `<span class="enemy-weak" title="Punto débil: ${WEAKNESS_LABELS[enemy.weakness]} hace +25% de daño">${WEAKNESS_ICONS[enemy.weakness]} Débil a ${WEAKNESS_LABELS[enemy.weakness]}</span>`
              : '';
          // Phase 48: its job in the fight, and who takes half of its damage
          const job = enemy.act && !isDead ? ENEMY_ACTS[enemy.act] : null;
          const guard = isDead ? null : guardOf(combat.enemies, enemy);
          const healLine = enemy.healText && !isDead ? `<div class="enemy-tell">${picText(this.escapeHtml(enemy.healText))}</div>` : '';
          const jobLine =
            (job && isSelected ? `<div class="enemy-act">${markHtml(`act_${enemy.act!}`, job.icon)} <b>${job.name}</b>: ${job.short}</div>` : '') +
            (guard ? `<div class="enemy-act guarded" title="Recibe la mitad del daño: la otra mitad es para ${this.escapeHtml(guard.name)}.">${statIcon('def')} Lo protege ${this.escapeHtml(guard.name)}</div>` : '');
          const tags = `${weakLine}${captainBadge}${addBadge}${eliteBadge}${mechBadge}`;
          const cls = [
            'bt-unit',
            'bt-foe',
            enemy.isBoss ? 'bt-boss' : '',
            // Phase 50: a goblin of the horn that fell leaves the floor after its last number
            boss && enemy.summoned && isDead && !this.fxHp.get(enemy.id) ? 'bt-gone' : '',
            isSelected ? 'selected' : '',
            isDead ? 'dead' : '',
            !isDead && isHidden(combat.enemies, enemy) ? 'bt-buried' : '',
            actingUnitId === enemy.id && !isDead ? 'bt-acting' : '',
          ]
            .filter(Boolean)
            .join(' ');
          return `
            <button type="button" class="${cls}" data-target-id="${enemy.id}" data-fx-id="${enemy.id}" ${isDead || isHidden(combat.enemies, enemy) ? 'disabled' : ''} aria-label="Objetivo: ${this.escapeHtml(enemy.name)}">
              <div class="bt-plate">
                ${intentLine}
                ${tellLine}
                ${healLine}
                ${fireLine}
                <div class="bt-name-row">
                  ${job ? `<span class="bt-act" title="${this.escapeHtml(`${job.name}: ${job.desc}`)}" role="img" aria-label="${job.name}">${markHtml(`act_${enemy.act!}`, job.icon)}</span>` : ''}
                  <strong class="bt-name ${elite ? 'elite-name' : ''}">${this.escapeHtml(enemy.name)}</strong>
                  <span class="bt-lv">Nv.${enemy.level}</span>
                </div>
                <div class="hp-bar"><div class="hp-fill enemy-hp${hpCls(pct)}" style="width:${pct}%"></div></div>
                <div class="bt-hp-text">${menuIcon('vida')} ${enemy.hp}/${enemy.maxHp} · <span title="${this.escapeHtml(this.defenseLabel(enemy.ac))}">${statIcon('def')} ${enemy.ac}</span></div>
                ${this.statusIconsHtml(statuses)}
                ${jobLine}
                ${tags ? `<div class="status-tags-row">${tags}</div>` : ''}
                ${enemy.intent ? '' : alertLine}
                ${isDead ? '<div class="target-tag dead-tag">Derrotado</div>' : ''}
              </div>
              <div class="bt-stage">
                <span class="bt-ground" aria-hidden="true"></span>
                ${this.enemyPortraitHtml(enemy, statuses)}
                ${this.dazeHtml(statuses)}
                ${this.sentenceHtml(statuses)}
                ${isSelected ? '<span class="bt-target-mark" aria-hidden="true">▼</span>' : ''}
              </div>
            </button>
          `;
        });
      foesHtml = boss
        ? `<div class="bt-line bt-line-front"><div class="bt-line-units"><div class="boss-adds">${foes.filter((_, i) => combat.enemies[i] !== boss).join('')}</div>${foes[combat.enemies.indexOf(boss)]}</div></div>`
        : this.linesHtml(['front', 'back'], (row) => foes.filter((_, i) => enemyRow(combat.enemies[i]) === row));
      partyHtml = this.linesHtml(['back', 'front'], (row) => [
        ...(row === 'back' ? [this.villagerHtml(combat)] : []),
        ...room.players.filter((p) => rowIn(combat, p) === row).map((p) => playerUnit(p, false)),
      ]);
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
      // Phase 14: big "¡Tu turno!" banner for ~1 s (not again for the same turn after a Dúo answer)
      const bannerKey = `${combat.id}:${combat.round}:${combat.turnIndex}:${relay ? relay.receiverId : ''}`;
      if (bannerKey !== this.turnBannerKey) {
        this.turnBannerKey = bannerKey;
        const say = (): void => showBanner(relay ? '¡Relevo! Tu turno (+30%)' : '¡Tu turno!', 'turn', FX_TURN_BANNER_MS);
        const wait = this.bossShow.introLeft();
        if (wait > 0) window.setTimeout(() => this.turnBannerKey === bannerKey && this.overlayEl && say(), wait);
        else say();
      }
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
    const logLines = combat.log.slice(this.logExpanded ? -12 : -2);
    const logHtml = logLines.map((line) => `<div>${picText(this.escapeHtml(line))}</div>`).join('');
    const feedback = roll ? roll.plain ?? roll.headline ?? roll.summary : '';
    const feedbackCls = roll?.weakBonus ? 'cc-feedback weak' : roll?.actorKind === 'enemy' ? 'cc-feedback enemy' : 'cc-feedback';

    const statusText = isMyTurn
      ? relay
        ? '¡Relevo! +30% de daño'
        : 'Tu turno'
      : duoPending
        ? combat.duoRequest?.trio
          ? 'Esperando respuesta al Trío...'
          : 'Esperando respuesta al Dúo...'
        : activeTurn
          ? `Turno de ${actingName ?? ''}${relay ? ' (Relevo)' : ''}`
          : 'Combate';
    const kind = isPvp ? 'Duelo PvP' : combat.isBoss ? 'Jefe del Reino' : 'Combate';
    const theme = !room.map || room.map.interior ? 'verdant' : room.map.theme;

    overlay.className = 'modal-overlay bt-overlay';
    overlay.innerHTML = `
      <div class="bt-screen bt-theme-${theme}${isMyTurn ? ' bt-my-turn' : ''}${boss ? ' bt-boss-view' : ''}${boss?.bigTell ? ` bt-big-${boss.bigTell.kind}` : ''}${fxReduced() ? ' bt-reduced' : ''}" role="dialog" aria-modal="true" aria-labelledby="combat-title">
        <div class="bt-top">
          <div class="bt-round" title="${this.escapeHtml(kind)}">${combat.isBoss && !isPvp ? itemHtml('amulet_goblin_crown') : menuIcon('combate')} R${combat.round}</div>
          <div class="bt-turns" aria-label="Orden de turnos">${turnChipsHtml}</div>
          <div class="bt-top-right">
            <span id="combat-title" class="bt-status ${isMyTurn ? 'mine' : activeTurn?.kind === 'enemy' ? 'enemy' : ''}">${this.escapeHtml(statusText)}</span>
            <button type="button" id="cc-info-btn" class="wb iron cc-info-btn" title="Grimorio (G)" aria-label="Abrir el Grimorio">${menuIcon('grimorio')}</button>
          </div>
        </div>
        ${bossBarHtml(combat)}
        ${this.renderGoalBanner(combat)}
        ${this.renderSupportBanner(combat)}

        <div class="bt-scene"${boss ? ` style="${arenaStyle(room.regionId)}"` : ''}>
          ${boss ? springsHtml(boss) : ''}
          ${this.renderRule(combat)}
          <div class="bt-foes" data-count="${isPvp ? room.players.length - 1 : combat.enemies.length}">${foesHtml}</div>
          <div class="bt-party" data-count="${isPvp ? 1 : room.players.length}">${partyHtml}</div>
          ${feedback ? `<div class="bt-feedback ${feedbackCls}">${this.escapeHtml(feedback)}</div>` : ''}
          <div id="combat-action-qte-slot" class="bt-qte-slot"></div>
          ${
            this.showDetails
              ? `<div class="dice-stage bt-dice parch" id="combat-dice-stage">${this.renderDiceStageHtml(roll)}</div>`
              : ''
          }
        </div>

        ${this.renderActionsHtml(room, combat, me ?? null, guide, isMyTurn, unlocked, Boolean(relay), logHtml, isHost && activeTurn?.kind === 'player' && !isMyTurn, feedback ? `<div class="bt-feedback-inline ${feedbackCls}">${this.escapeHtml(feedback)}</div>` : '')}
      </div>
    `;

    this.backdrop.place(overlay.querySelector<HTMLElement>('.bt-scene'), combat, room.regionId);
    this.lastCombatRoom = room;
    this.playHitFx(room, combat);
    this.rule.bind(overlay);
    this.rule.play(combat.id, combat.round, combat.region, (id) => this.unitCard(id), overlay.querySelector('.bt-scene'), this.bossShow.introLeft());
    this.bossShow.play(combat, overlay.querySelector<HTMLElement>('.bt-screen'));

    overlay.querySelector<HTMLButtonElement>('.bt-dr-badge')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.drOpen = !this.drOpen;
      this.rerender();
    });

    overlay.querySelectorAll<HTMLButtonElement>('.bt-foe[data-target-id]').forEach((btn) => {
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
      btn.addEventListener('click', () => this.onGroupTap(btn.dataset.group as MenuId | 'defend'));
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
    overlay.querySelectorAll<HTMLButtonElement>('[data-amulet]').forEach((btn) => {
      btn.addEventListener('click', () => {
        btn.disabled = true;
        this.callbacks.onAmulet(btn.dataset.amulet!);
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
    overlay.querySelector('#bt-log')?.addEventListener('click', () => {
      this.logExpanded = !this.logExpanded;
      this.rerender();
    });
    overlay.querySelector('#combat-skip-btn')?.addEventListener('click', () => {
      this.callbacks.onSkipTurn();
    });
    this.bindPreviewHover(overlay);
    this.bindHoldTips(overlay);
    this.bindStatusTips(overlay);
    this.installKeys();
    this.syncDuoPrompt(combat, myPlayerId);

    if (roll) {
      const signature = `${combat.round}:${combat.turnIndex}:${roll.summary}`;
      if (signature !== this.lastAnimatedSignature) {
        this.lastAnimatedSignature = signature;
        this.playActionAnim(roll);
        if (this.showDetails) this.animateDice(roll);
        if ((roll.actionType === 'duo' || roll.actionType === 'trio') && this.duoAnimSignature !== signature) {
          this.duoAnimSignature = signature;
          this.playDuoAnimation(roll);
        }
      }
    }
  }

  // ---------------------------------------------------------------------------
  // Phase 14: 4 big buttons (Luchar, Objetos, Equipo, Defender) + sub-menus.
  // Keeps Phase 7: previews, two taps, Consejo, keys, unlock by level.
  // ---------------------------------------------------------------------------

  private renderActionsHtml(
    room: PublicRoomState,
    combat: CombatState,
    me: PublicPlayerState | null,
    guide: CombatGuide | null,
    isMyTurn: boolean,
    unlocked: (g: CombatGroup) => boolean,
    inRelay: boolean,
    logHtml: string,
    canSkip: boolean,
    feedbackHtml = ''
  ): string {
    if (!me) return '';
    const isPvp = combat.mode === 'pvp';
    const coop = !isPvp && room.players.length > 1;
    const target = this.selectedTargetId ?? '';
    const pv = (act: string, key: string): ActionPreview | undefined => guide?.previews[act]?.[key];
    const advice = guide && this.adviceOn(me.level ?? 1) ? guide.advice : null;
    const items = this.groupItems(room, combat, me, guide);
    const trap = combat.region?.trap ?? null;
    const trappedGroup = (g: CombatGroup): boolean =>
      Boolean(trap) &&
      ((g === 'attack' && trap === 'attack') || (g === 'luck' && trap === 'luck') || (g === 'skills' && (trap === 'skill' || trap === 'special')));

    // Preview line: the only place with the detail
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
      const pendTrap = trap && trapOfAction(this.pending.action) === trap ? '🪤 ' : '';
      previewLine = `
        <div class="parch cc-preview-line bt-preview" ${shown ? `title="${this.escapeHtml(shown.detail)}"` : ''}>
          <span class="bt-preview-text">${pendTrap}${head}${shown ? `: <strong>${this.escapeHtml(shown.short)}</strong>` : ''}${shown?.weak ? ' <span class="cc-weak-tag">¡PUNTO DÉBIL!</span>' : ''}</span>
          <span class="cc-preview-actions">
            <button type="button" id="cc-confirm-btn" class="wb gold">Confirmar (Enter)</button>
            <button type="button" id="cc-back-btn" class="wb">Atrás (Esc)</button>
          </span>
        </div>`;
    } else if (isMyTurn) {
      const hint = advice
        ? `💡 ${this.escapeHtml(advice.reason)}`
        : this.confirmActions()
          ? 'Toca una acción para ver qué hará; toca otra vez para confirmar.'
          : 'Toca una acción para usarla.';
      previewLine = `<div class="parch cc-preview-line cc-hint bt-preview" data-default="1"><span class="bt-preview-text">${hint}</span></div>`;
    } else {
      previewLine = `<div class="parch cc-preview-line cc-hint bt-preview bt-wait" data-default="1"><span class="bt-preview-text">Espera tu turno.</span></div>`;
    }

    const isSel = (m: MenuId | 'defend'): boolean => {
      if (this.openGroup === m) return true;
      const g = this.pending ? groupOf(this.pending.action) : null;
      if (!g || this.openGroup) return false;
      return m === 'defend' ? g === 'defend' : false;
    };
    const fightGroups: CombatGroup[] = ['attack', 'skills', 'luck'];
    const skillsReady = items.skills.filter((it) => !it.wait).length;
    const subBtn = (it: SubItem, i: number): string => {
      const p =
        it.targeted || it.action === 'duo' || it.action === 'trio' ? pv(it.action, target) : pv(it.action, it.key);
      const sel = this.pending && this.pending.action === it.action && this.pending.key === (it.targeted ? target : it.key) ? ' cc-selected' : '';
      const adv =
        advice && advice.action === it.action && (!advice.targetId || it.targeted || advice.targetId === it.key) ? ' cc-advice' : '';
      const subTrap = trap && trapOfAction(it.action) === trap;
      const tip = `${subTrap ? '🪤 Trampa: cuesta un 10% de tu vida máxima. ' : ''}${p?.detail ?? it.tip ?? it.label}`;
      const sub = it.wait ?? p?.short;
      return `<button type="button" class="wb cc-sub-btn${it.color !== undefined ? ' bt-sub-tree' : ''}${it.chain ? ' chained' : ''}${sel}${adv}${subTrap ? ' cc-trapped' : ''}" ${it.color ? `style="--rar:${it.color}"` : ''} data-act="${it.action}" data-key="${it.targeted ? target : it.key}" data-targeted="${it.targeted ? 1 : 0}" title="${this.escapeHtml(tip)}" data-tip="${this.escapeHtml(tip)}" ${it.wait ? 'disabled' : ''}>
        <span class="cc-key">${i + 1}</span>
        ${it.chain ? `<span class="cc-chain" role="img" aria-label="En cadena: ${this.escapeHtml(it.chain)}">🔗</span>` : ''}
        <span class="slot cc-sub-pic">${it.icon}</span>
        <span class="cc-sub-main"><strong class="cc-sub-title">${subTrap ? '🪤 ' : ''}${this.escapeHtml(it.label)}</strong><span class="cc-sub-foot">${it.mana ? `<span class="mana-cost${it.poor ? ' poor' : ''}" aria-label="Cuesta ${it.mana} de Maná">${markHtml('mana', '💧')} ${it.mana}</span>` : ''}
        ${sub ? `<span class="cc-big-sub">${this.escapeHtml(sub)}</span>` : ''}</span></span>
      </button>`;
    };

    // Main 2x2 buttons: one icon, one word
    const mainBtn = (
      m: MenuId | 'defend',
      key: number,
      icon: string,
      label: string,
      tip: string,
      opts: { locked?: number; disabled?: boolean; advice?: boolean; fresh?: boolean; badge?: number; glow?: boolean; trapped?: boolean }
    ): string => {
      if (opts.locked) {
        return `<div class="bt-cmd-btn bt-locked" title="Se desbloquea en Nv. ${opts.locked}" data-tip="Se desbloquea en Nv. ${opts.locked}"><span class="bt-cmd-icon">🔒</span><span class="bt-cmd-word">${label}</span><span class="bt-lock-lv">Nv. ${opts.locked}</span></div>`;
      }
      const cls = [
        'wb big',
        CMD_WOOD[m],
        'bt-cmd-btn',
        `bt-cmd-${m}`,
        isSel(m) ? 'cc-selected' : '',
        opts.advice ? 'cc-advice' : '',
        opts.fresh ? 'cc-new' : '',
        opts.glow ? 'cc-glow' : '',
        opts.trapped ? 'cc-trapped' : '',
      ]
        .filter(Boolean)
        .join(' ');
      const fullTip = `${opts.trapped && trap ? `🪤 Trampa en ${TRAP_LABELS[trap]}: usarla cuesta un 10% de tu vida máxima. ` : ''}${tip}`;
      return `<button type="button" class="${cls}" data-group="${m}" title="${this.escapeHtml(fullTip)}" data-tip="${this.escapeHtml(fullTip)}" ${opts.disabled ? 'disabled' : ''}>
        <span class="cc-key">${key}</span>${opts.badge ? `<span class="cc-badge">${opts.badge}</span>` : ''}
        ${opts.fresh ? '<span class="cc-new-tag">¡Nuevo!</span>' : ''}
        <span class="bt-cmd-icon">${icon}</span><span class="bt-cmd-word">${label}</span>${opts.trapped ? '<span class="bt-trap-mark" aria-label="Trampa">🪤</span>' : ''}
      </button>`;
    };

    let cmdHtml = '';
    if (isMyTurn && this.openGroup === 'fight') {
      // Luchar sub-menu: Atacar, Suerte and the skills of this fight (Phase 22), plus the míticas
      const btns = (['attack', 'luck'] as const)
        .filter((g) => unlocked(g))
        .map((g, i) => {
          const info = GROUP_INFO[g];
          const trapped = trappedGroup(g);
          const fresh = this.newGroups.has(g);
          const adv = Boolean(advice && advice.group === g);
          const p = pv(g, target);
          let tip = p?.detail ?? info.tip;
          if (trapped && trap) tip = `🪤 Trampa en ${TRAP_LABELS[trap]}: usarla cuesta un 10% de tu vida máxima. ${tip}`;
          const sel = this.pending && this.pending.action === g ? ' cc-selected' : '';
          return `<button type="button" class="wb cc-sub-btn bt-sub-${g}${sel}${adv ? ' cc-advice' : ''}${fresh ? ' cc-new' : ''}${trapped ? ' cc-trapped' : ''}" data-act="${g}" data-key="${target}" data-targeted="1" title="${this.escapeHtml(tip)}" data-tip="${this.escapeHtml(tip)}" ${target ? '' : 'disabled'}>
            <span class="cc-key">${i + 1}</span>
            ${fresh ? '<span class="cc-new-tag">¡Nuevo!</span>' : ''}
            <span class="slot cc-sub-pic">${info.icon}</span>
            <span class="cc-sub-main"><strong class="cc-sub-title">${trapped ? '🪤 ' : ''}${info.label}</strong><span class="cc-sub-foot">${g === 'attack' && usesMana(me) ? `<span class="mana-cost gain" aria-label="Da ${attackMana(me)} de Maná">+${attackMana(me)} ${markHtml('mana', '💧')}</span>` : ''}</span></span>
          </button>`;
        });
      for (const it of items.skills) btns.push(subBtn(it, btns.length));
      cmdHtml = this.subMenuHtml('Luchar', btns.join(''));
    } else if (isMyTurn && this.openGroup) {
      const btns = (this.openGroup === 'items' ? items.items : items.team).map(subBtn).join('');
      const title = this.openGroup === 'items' ? 'Objetos' : 'Equipo';
      cmdHtml = this.subMenuHtml(title, btns || '<div class="bt-sub-empty">Nada que usar ahora.</div>');
    } else {
      const fightOpen = fightGroups.filter((g) => unlocked(g));
      const fightTrapped = fightOpen.some((g) => trappedGroup(g));
      const fightTip = fightOpen.map((g) => `${GROUP_INFO[g].label}: ${GROUP_INFO[g].tip}`).join(' ');
      const fightAdv = Boolean(advice && fightGroups.includes(advice.group));
      const fightFresh = fightGroups.some((g) => this.newGroups.has(g));

      const itemCount = this.itemCount(combat, me);
      const itemsTip = itemCount > 0 ? GROUP_INFO.items.tip : 'No llevas pociones ni bombas.';
      const itemsLocked = !unlocked('items') ? COMBAT_GROUP_UNLOCK.items : 0;

      const teamLocked = coop && !unlocked('team') ? COMBAT_GROUP_UNLOCK.team : 0;
      const teamTip = !coop ? 'Equipo necesita aliados en el combate.' : GROUP_INFO.team.tip;
      const teamGlow =
        coop &&
        ((combat.duoBar ?? 0) >= DUO_BAR_MAX || room.players.some((p) => p.id !== me.id && p.hp <= 0 && !(combat.rescuedIds ?? []).includes(p.id)));

      const defP = pv('defend', '_');
      cmdHtml = `<div class="cc-main-grid bt-cmd-grid">
        ${mainBtn('fight', 1, menuIcon('combate'), 'Luchar', fightTip, {
          disabled: !isMyTurn || fightOpen.length === 0,
          advice: fightAdv,
          fresh: fightFresh,
          trapped: fightTrapped,
          badge: fightOpen.includes('skills') && skillsReady > 0 ? skillsReady : 0,
        })}
        ${mainBtn('items', 2, menuIcon('mochila'), 'Objetos', itemsTip, {
          locked: itemsLocked,
          disabled: !isMyTurn || items.items.length === 0,
          advice: Boolean(advice && advice.group === 'items'),
          fresh: this.newGroups.has('items'),
          badge: itemCount,
        })}
        ${mainBtn('team', 3, itemHtml('amulet_bond'), 'Equipo', teamTip, {
          locked: teamLocked,
          disabled: !isMyTurn || !coop || items.team.length === 0,
          advice: Boolean(advice && advice.group === 'team'),
          fresh: coop && this.newGroups.has('team'),
          badge: coop ? items.team.length : 0,
          glow: Boolean(teamGlow),
        })}
        ${mainBtn('defend', 4, statIcon('def'), 'Defender', defP?.detail ?? GROUP_INFO.defend.tip, {
          locked: !unlocked('defend') ? COMBAT_GROUP_UNLOCK.defend : 0,
          disabled: !isMyTurn,
          advice: Boolean(advice && advice.group === 'defend'),
          fresh: this.newGroups.has('defend'),
        })}
      </div>`;
    }

    const duoBarHtml = coop
      ? (() => {
          const bar = Math.max(0, Math.min(DUO_BAR_MAX, combat.duoBar ?? 0));
          const pct = Math.round((bar / DUO_BAR_MAX) * 100);
          return `<div class="duo-bar-row bt-duo-row">
            <span class="duo-bar-label">Barra Dúo</span>
            <div class="duo-bar ${bar >= DUO_BAR_MAX ? 'full' : ''}"><div class="duo-bar-fill" style="width:${pct}%"></div></div>
            <span class="duo-bar-value">${bar}/${DUO_BAR_MAX}</span>
          </div>${inRelay ? '<div class="coop-note">Relevo activo: este golpe hace +30% de daño.</div>' : ''}`;
        })()
      : '';

    const myLevel = me.level ?? 1;
    return `
      <div class="bt-menu${this.openGroup && isMyTurn ? ' sub' : ''}">
        <div class="bt-msg">
          ${feedbackHtml}
          ${previewLine}
          <div id="bt-log" class="bt-log parch${this.logExpanded ? ' expanded' : ''}" role="button" tabindex="0" title="${this.logExpanded ? 'Toca para cerrar' : 'Toca para ver más'}">
            ${logHtml || '<div class="bt-log-empty">¡Empieza el combate!</div>'}
            <span class="bt-log-toggle">${this.logExpanded ? '▲' : '▼'}</span>
          </div>
          ${this.renderAmuletButtons(combat, me, isMyTurn)}
          ${this.renderSupportButtons(room, combat, me, isMyTurn)}
          ${duoBarHtml}
          <div class="cc-options bt-options">
            <label class="cc-toggle"><input type="checkbox" id="cc-confirm-toggle" ${this.confirmActions() ? 'checked' : ''}/> Confirmar</label>
            <label class="cc-toggle"><input type="checkbox" id="cc-advice-toggle" ${this.adviceOn(myLevel) ? 'checked' : ''}/> Consejo</label>
            <button type="button" id="cc-details-btn" class="wb">${this.showDetails ? 'Ocultar detalles' : 'Detalles'}</button>
            ${canSkip ? `<button type="button" id="combat-skip-btn" class="wb">Saltar turno (Líder)</button>` : ''}
          </div>
        </div>
        <div class="bt-cmd">${cmdHtml}</div>
      </div>`;
  }

  /** Phase 25: only what this fight can show. It loads while the first turn is already running. */
  private preloadFight(room: PublicRoomState, combat: CombatState): void {
    if (this.preloadedCombatId === combat.id) return;
    this.preloadedCombatId = combat.id;
    preloadArt([
      ...room.players.map((p) => characterArt(p.playerClass, p.race)),
      ...(bossOf(combat) ? room.players.map((p) => characterBackArt(p.playerClass, p.race)) : []),
      ...combat.enemies.flatMap((e) => foeArts(e.name, 'fight').find(hasArt) ?? []),
      ...room.players.flatMap((p) => (combat.loadouts?.[p.id] ?? []).map((act) => skillActionArt(act, p))),
      ...(Object.keys(STATUS_DEFS) as StatusKind[]).map(statusArt),
    ]);
  }

  private subMenuHtml(title: string, btns: string): string {
    const back = this.pending ? 'data-back="1"' : 'id="cc-back-btn"';
    return `<div class="cc-sub-panel bt-sub-panel">
      <div class="cc-sub-head">
        <strong>${this.escapeHtml(title)}</strong>
        <button type="button" ${back} class="wb">Atrás (Esc)</button>
      </div>
      <div class="cc-sub-grid bt-sub-grid">${btns}</div>
    </div>`;
  }

  /** Phase 14: hovering a button shows its detail in the preview line. */
  private bindPreviewHover(root: HTMLElement): void {
    const line = root.querySelector<HTMLElement>('.bt-preview[data-default] .bt-preview-text');
    if (!line) return;
    const base = line.innerHTML;
    root.querySelectorAll<HTMLElement>('.bt-cmd [data-tip]').forEach((el) => {
      el.addEventListener('mouseenter', () => {
        line.textContent = el.dataset.tip ?? '';
      });
      el.addEventListener('mouseleave', () => {
        line.innerHTML = base;
      });
    });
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
    // Phase 22: the skills chosen for this fight; the ones on cooldown stay visible
    const cds = combat.cooldownsByPlayer?.[me.id] ?? {};
    for (const act of combat.loadouts?.[me.id] ?? []) {
      const info = skillActionInfo(act, me);
      const cd = cds[act] ?? 0;
      const poor = missingMana(combat, me, act) > 0;
      const spent = Boolean(info.once && combat.traitState?.[me.id]?.[onceKey(act.slice('tree:'.length))]);
      out.skills.push({
        action: act as PendingAction['action'],
        key: '_',
        targeted: targeted(act),
        label: info.name,
        icon: artHtml(skillActionArt(act, me), info.icon),
        color: info.rarity ? RARITY_COLORS[info.rarity] : '',
        tip: info.text,
        chain: chainReady(combat, me.id, act)?.text,
        mana: info.mana,
        poor,
        ...(spent ? { wait: 'Ya usada' } : cd > 0 ? { wait: `En ${cd} turno${cd === 1 ? '' : 's'}` } : poor ? { wait: 'Falta Maná' } : has(act) ? {} : { wait: 'Ahora no' }),
      });
    }
    for (const id of MYTHICS_ENABLED ? (['uriel', 'raphael'] as MythicId[]) : []) {
      const act = `mythic_${id}` as PendingAction['action'];
      if (has(act)) {
        out.skills.push({ action: act, key: '_', targeted: false, label: MYTHICS[id].name, icon: id === 'uriel' ? ICON_URIEL : ICON_RAPHAEL });
      }
    }
    if (has('potion')) {
      const left = (combat.potionsLeftByPlayer[me.id] ?? 0) + (me.inventory?.potion ?? 0);
      out.items.push({ action: 'potion', key: '_', targeted: false, label: `Poción (${left})`, icon: itemHtml('potion') });
    }
    if (has('bomb')) out.items.push({ action: 'bomb', key: '_', targeted: true, label: `Bomba (${me.inventory?.bomb ?? 0})`, icon: itemHtml('bomb') });
    // Phase 37: items of the workshop
    for (const id of Object.keys(BATTLE_ITEMS)) {
      const act: ItemAction = `item:${id}`;
      if (has(act)) out.items.push({ action: act, key: '_', targeted: targeted(act), label: `${ITEMS_BY_ID[id].name} (${me.inventory?.[id] ?? 0})`, icon: itemHtml(id) });
    }
    const nameOf = (id: string): string => room.players.find((p) => p.id === id)?.name ?? '?';
    for (const id of Object.keys(guide.previews.rescue ?? {})) {
      out.team.push({ action: 'rescue', key: id, targeted: false, label: `Rescatar a ${nameOf(id)}`, icon: itemHtml('potion') });
    }
    if (has('duo')) {
      for (const a of room.players.filter((p) => p.id !== me.id && p.hp > 0 && p.connected)) {
        out.team.push({ action: 'duo', key: a.id, targeted: false, label: `Dúo con ${a.name}`, icon: itemHtml('amulet_bond') });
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
            icon: itemHtml('slot_estrella'),
          });
        }
      }
    }
    for (const id of Object.keys(guide.previews.relay ?? {})) {
      out.team.push({ action: 'relay', key: id, targeted: false, label: `Relevo → ${nameOf(id)}`, icon: itemHtml('amulet_whistle') });
    }
    return out;
  }

  private itemCount(combat: CombatState, me: PublicPlayerState): number {
    return (combat.potionsLeftByPlayer[me.id] ?? 0) + (me.inventory?.potion ?? 0) + (me.inventory?.bomb ?? 0) + Object.keys(BATTLE_ITEMS).reduce((n, id) => n + (me.inventory?.[id] ?? 0), 0);
  }

  private actionLabel(action: string, me: PublicPlayerState): string {
    if (action === 'attack') return 'Atacar';
    if (action === 'luck') return 'Suerte';
    if (action === 'defend') return 'Defender';
    if (action === 'potion') return 'Poción';
    if (action === 'bomb') return 'Bomba';
    if (isItemAction(action)) return ITEMS_BY_ID[itemActionId(action)]?.name ?? 'Objeto';
    if (action === 'duo') return 'Dúo';
    if (action === 'trio') return 'Trío';
    if (action === 'relay') return 'Relevo';
    if (action === 'rescue') return 'Rescatar';
    if (needsSlot(action)) return skillActionInfo(action, me).name;
    if (action === 'mythic_uriel') return MYTHICS.uriel.name;
    if (action === 'mythic_raphael') return MYTHICS.raphael.name;
    return action;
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

  private onGroupTap(g: MenuId | 'defend'): void {
    if (!this.turnKey || this.locked()) return;
    if (g === 'defend') {
      this.openGroup = null;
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
      // Phase 14: 1 Luchar, 2 Objetos, 3 Equipo, 4 Defender
      const groups = ['fight', 'items', 'team', 'defend'];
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
      <div class="duo-prompt-card parch">
        <div class="duo-prompt-kicker ribbon">${req.trio ? '¡ATAQUE TRÍO!' : '¡ATAQUE DÚO!'}</div>
        <div class="duo-prompt-text"><strong>${this.escapeHtml(req.fromName)}</strong> quiere atacar contigo${
          req.trio
            ? ` y con <strong>${this.escapeHtml((req.toNames ?? []).filter((_, i) => (req.toIds ?? [])[i] !== myPlayerId).join(''))}</strong>`
            : ''
        }.</div>
        <div class="duo-prompt-timer"><div class="duo-prompt-timer-fill"></div></div>
        <div class="duo-prompt-actions">
          <button type="button" class="wb gold big" data-duo-answer="yes">Aceptar</button>
          <button type="button" class="wb big" data-duo-answer="no">Rechazar</button>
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
          Elige una acción para tu turno.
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
      roll.actionType === 'skill_pierce' ||
      roll.actionType === 'tree'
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
          : roll.damageTotal === undefined && roll.healAmount
            ? `+${roll.healAmount}`
            : roll.hit
            ? String(roll.damageTotal ?? '✦')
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
          ? '¡Crítico!'
          : roll.fumble
            ? 'Fallo'
            : roll.hit
              ? 'Golpe'
              : 'Fallo';

    return `
      <div class="dice-visual-row">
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

    const dmgEl = this.overlayEl?.querySelector<HTMLElement>('#anim-die-dmg');
    if (!dmgEl) return;

    dmgEl.classList.add('rolling');

    let ticks = 0;
    this.diceTimer = window.setInterval(() => {
      ticks += 1;
      dmgEl.textContent = String(Math.floor(Math.random() * 10) + 1);

      if (ticks >= 7) {
        if (this.diceTimer !== null) {
          window.clearInterval(this.diceTimer);
          this.diceTimer = null;
        }
        dmgEl.classList.remove('rolling');
        dmgEl.textContent = String(roll.damageTotal ?? roll.healAmount ?? '?');
      }
    }, 55);
  }

  private renderFinalBlow(): void {
    if (this.finalBlowStarted || !this.pendingOutcome) return;
    this.finalBlowStarted = true;
    this.playBossDownFx(this.pendingOutcome);
    const roll = this.pendingOutcome.lastRoll ?? null;
    const hasDice = Boolean(
      roll && (roll.damageTotal !== undefined || roll.healAmount !== undefined)
    );
    if (hasDice && roll) {
      const overlay = this.ensureOverlay();
      overlay.className = 'modal-overlay win-overlay';
      overlay.innerHTML = windowHtml({
        id: 'combat-last-title',
        title: 'Último golpe',
        close: null,
        body: `<div class="dice-stage parch">${this.renderDiceStageHtml(roll)}</div>`,
      });
      this.animateDice(roll);
    }
    // Phase 21: a burn or poison won the fight, show its number before the result
    const statusMs = hasDice ? 0 : this.playStatusEvents(this.takeStatusEvents(this.pendingOutcome.statusEvents), 0);
    window.setTimeout(() => this.commitOutcome(), hasDice ? 7 * 55 + 700 : Math.max(500, statusMs + 500));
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

  private portraitHtml(face: string, frame: string, dead: boolean, badge = '', color = '', glow = ''): string {
    const vars = `${color ? `--frame-color:${color};` : ''}${glow ? `--sg:${glow};` : ''}`;
    return `<span class="cc-portrait frame-${frame}${dead ? ' is-dead' : ''}${glow ? ' has-status' : ''}" data-portrait${
      vars ? ` style="${vars}"` : ''
    }><span class="cc-portrait-emoji">${face}</span>${dead ? '<span class="cc-portrait-skull">💀</span>' : ''}${
      badge ? `<span class="cc-portrait-badge">${badge}</span>` : ''
    }</span>`;
  }

  private enemyPortraitHtml(enemy: CombatEnemy, statuses: CombatStatus[]): string {
    const frame = enemy.isBoss || enemy.elite ? 'gold' : (enemy.role ?? 'normal');
    return this.portraitHtml(enemyHtml(enemy.name, 'art-face'), frame, enemy.hp <= 0, '', '', this.glowOf(statuses));
  }

  /** `back`: seen from behind (Phase 50). */
  private playerPortraitHtml(p: PublicPlayerState, statuses: CombatStatus[], back = false): string {
    const color = PLAYER_CLASSES[p.playerClass]?.colorHex ?? '';
    const badge = p.race ? RACE_EMOJI[p.race] ?? '' : '';
    return this.portraitHtml(back ? characterBackHtml(p) : characterHtml(p, undefined, 'art-face'), 'player', p.hp <= 0, badge, color, this.glowOf(statuses));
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
      ...(combat.goal?.kind === 'protect' ? [{ id: GOAL_VILLAGER_ID, hp: combat.goal.hp }] : []),
    ];

    if (fresh) {
      const seen = combat.statusEvents ?? [];
      this.fxStatusSeq = seen[seen.length - 1]?.seq ?? 0;
      this.lostUntil.clear();
    } else {
      const stack = new Map<string, number>();
      // Phase 21: what the statuses did gets its own number, so it is taken out of the hit
      const events = this.takeStatusEvents(combat.statusEvents);
      const byStatus = new Map<string, number>();
      for (const e of events) {
        if (e.type !== 'damage' && e.type !== 'heal' && e.type !== 'combo') continue;
        byStatus.set(e.targetId, (byStatus.get(e.targetId) ?? 0) + (e.type === 'heal' ? e.amount : -e.amount));
      }
      let hitShown = false;
      const pop = (id: string, text: string, kind: FloatKind, color = ''): HTMLElement | null => {
        hitShown = true;
        const el = this.unitCard(id);
        const n = stack.get(id) ?? 0;
        stack.set(id, n + 1);
        floatNumber(el?.querySelector('[data-portrait]') ?? el, text, kind, n, color);
        return el;
      };
      for (const u of units) {
        const prev = this.fxHp.get(u.id);
        if (prev === undefined) continue;
        const d = u.hp - prev - (byStatus.get(u.id) ?? 0);
        if (d < 0) {
          const crit = Boolean(newRoll && roll?.critical && roll.targetId === u.id);
          const el = pop(u.id, crit ? `-${-d} ¡CRÍTICO!` : `-${-d}`, crit ? 'crit' : 'hit');
          shakePortrait(el?.querySelector('[data-portrait]') ?? null, crit);
        } else if (d > 0) {
          pop(u.id, `+${d}`, 'heal');
        }
      }
      for (const e of events) {
        if (e.type === 'absorb') pop(e.targetId, `-${e.amount} ${STATUS_DEFS.shield.emoji}`, 'status', STATUS_DEFS.shield.color);
      }
      if (newRoll && roll?.targetId && (roll.hit === false || roll.fumble)) {
        const t = units.find((u) => u.id === roll.targetId);
        if (t && this.fxHp.get(t.id) === t.hp) pop(t.id, 'Fallo', 'miss');
      }
      for (const p of room.players) {
        const prev = this.fxGold.get(p.id);
        if (prev !== undefined && (p.gold ?? 0) < prev) pop(p.id, `-${prev - (p.gold ?? 0)} oro`, 'gold-loss');
      }
      this.playStatusEvents(events, hitShown ? FX_STATUS_STEP_MS : 0);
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

  /** Phase 14: attacker lunges at the target and back, then one effect for the action. */
  private playActionAnim(roll: DiceRollBreakdown): void {
    const overlay = this.overlayEl;
    if (!overlay) return;
    const t = roll.actionType;
    if (t === 'skip' || t === 'relay' || t === 'support') return;
    const unit = (id?: string): HTMLElement | null =>
      id ? Array.from(overlay.querySelectorAll<HTMLElement>('.bt-unit[data-fx-id]')).find((el) => el.dataset.fxId === id) ?? null : null;
    const stage = (el: HTMLElement | null): HTMLElement | null => el?.querySelector<HTMLElement>('.bt-stage') ?? null;
    const portrait = (el: HTMLElement | null): HTMLElement | null => el?.querySelector<HTMLElement>('[data-portrait]') ?? el;
    const actor = unit(roll.actorId);
    const target = unit(roll.targetId);
    const offensive = ['attack', 'luck', 'special', 'skill_safe', 'skill_pierce', 'skill_race', 'spirit', 'bomb', 'duo', 'trio'].includes(t);
    // Area attacks have no single target: aim at the other side of the field
    const aim =
      target && target !== actor
        ? portrait(target)
        : overlay.querySelector<HTMLElement>(roll.actorKind === 'enemy' ? '.bt-party' : '.bt-foes');
    const treeHit = t === 'tree' && roll.damageTotal !== undefined;
    const lunges = (offensive || treeHit) && aim && !(target && target === actor);
    if (lunges) {
      lunge(stage(actor), aim);
      if (t === 'duo' || t === 'trio') {
        lunge(stage(unit(roll.partnerId)), aim);
        if (t === 'trio') lunge(stage(unit(roll.partner2Id)), aim);
      }
    }

    let kind: ActionFx | null = null;
    let at: HTMLElement | null = null;
    const healing = (roll.healAmount ?? 0) > 0 && !(roll.damageTotal ?? 0);
    if (t === 'defend' || t === 'skill_shield' || (t === 'tree' && !treeHit && !healing)) {
      kind = 'shield';
      at = actor;
    } else if (t === 'potion' || t === 'rescue' || healing) {
      kind = 'sparkle';
      at = t === 'rescue' ? target ?? actor : target && target.classList.contains('bt-ally') ? target : actor;
    } else if (t === 'luck') {
      kind = 'coin';
      at = target ?? actor;
    } else if (t === 'special' || t === 'skill_safe' || t === 'skill_pierce' || t === 'skill_race' || t === 'spirit' || t === 'tree') {
      kind = 'flash';
      at = target ?? (treeHit ? overlay.querySelector<HTMLElement>('.bt-foe:not(.dead)') : null) ?? actor;
    } else if (roll.hit !== false) {
      kind = 'slash';
      at = target;
    }
    // Phase 50: against a boss the attacks fly up and down the screen
    if (lunges && overlay.querySelector('.bt-boss-view')) {
      const enemy = roll.actorKind === 'enemy';
      const reach = roll.big === 'smash' ? '.bt-party .bt-line-front .bt-ally' : enemy ? '.bt-party .bt-ally:not(.dead)' : '.bt-foe:not(.dead)';
      const hit = target ? [target] : Array.from(overlay.querySelectorAll<HTMLElement>(reach));
      const shown = kind ?? 'slash';
      if (roll.hit === false) return;
      for (const to of hit) {
        const ms = flyTo(portrait(actor), portrait(to), enemy ? 'boss' : shown);
        window.setTimeout(() => actionEffect(portrait(to), shown), ms);
      }
      return;
    }
    if (!kind || !at) return;
    const fxKind = kind;
    const fxAt = portrait(at);
    window.setTimeout(() => actionEffect(fxAt, fxKind), lunges && !fxReduced() ? 150 : 0);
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
    const card = this.overlayEl?.querySelector('.effect-gold') ?? this.overlayEl?.querySelector('.win-box') ?? null;
    const stolen = before?.combat?.stolenGold?.[mine] ?? 0;
    if (outcome.victory && stolen > 0) floatNumber(card, `+${stolen * 2} oro`, 'gold-gain');

    if (!before) return;
    // My own level-up has its full-screen banner (Phase 20); this one is only for allies
    const ups: string[] = [];
    for (const p of outcome.room.players) {
      const old = before.players.find((q) => q.id === p.id);
      if (p.id !== mine && old && (p.level ?? 1) > (old.level ?? 1)) ups.push(`${p.name} sube a Nivel ${p.level ?? 1}`);
    }
    if (ups.length === 0) return;
    const text = ups.join(' · ');
    const delay = Math.max(0, this.bossBannerUntil - Date.now());
    window.setTimeout(() => showBanner(text, 'level', FX_LEVEL_BANNER_MS), delay);
  }

  /** Phase 20: ms until the "boss has fallen" banner is gone. */
  public bossBannerLeft(): number {
    return Math.max(0, this.bossBannerUntil - Date.now());
  }

  private defenseLabel(def: number): string {
    return `Defensa ${def} (-${Math.round(damageReduction(def) * 100)}%)`;
  }

  /** Phase 47: under the life bar. */
  private manaBarHtml(mana: number): string {
    return `<div class="bt-mana" title="Maná: lo gastan las habilidades. Atacar da +${MANA.attack}." aria-label="Maná ${mana} de ${MANA.max}"><span class="mana-bar"><i style="width:${(mana / MANA.max) * 100}%"></i></span><b>${mana}</b></div>`;
  }

  private renderOutcome(outcome: CombatEndedPayload): void {
    const overlay = this.ensureOverlay();
    overlay.className = 'modal-overlay win-overlay';
    const mine = this.myPlayerId ?? '';
    const myXp = outcome.xpByPlayer?.[mine] ?? outcome.xpGained;
    const myGold = outcome.goldByPlayer?.[mine] ?? outcome.goldGained;
    const loot = outcome.lootByPlayer ?? {};
    const lootCards = (loot[mine] ?? [])
      .map((drop) => {
        const def = ITEMS_BY_ID[drop.itemId];
        const color = RARITY_COLORS[drop.rarity];
        return `
          <div class="loot-card parch" style="--rar:${color}">
            <div class="slot bg-pic">${itemHtml(drop.itemId)}</div>
            <div class="loot-name">${this.escapeHtml(drop.itemName)}</div>
            <div class="bg-kind">${RARITY_LABELS[drop.rarity]}</div>
            ${isGear(def) ? statBarsHtml(def, outcome.room.players.find((p) => p.id === mine)) : ''}
            ${def?.trait ? `<div class="shop-item-desc">${this.escapeHtml(def.trait)}</div>` : ''}
            ${drop.lost ? '<div class="item-curse-warn">Tu mochila está llena: el objeto se perdió.</div>' : drop.learned ? '<div class="loot-note">Mochila llena: ya aprendiste su habilidad.</div>' : '<div class="loot-note">Guardado en tu mochila.</div>'}
          </div>`;
      })
      .join('');
    const mats = craftGainHtml(outcome.craftByPlayer?.[mine], (id) => materialHtml(id, 'ws-pic-s'));
    const allyLoot = Object.entries(loot)
      .filter(([id]) => id !== mine)
      .map(([id, drops]) => {
        const name = outcome.room.players.find((p) => p.id === id)?.name ?? 'Aliado';
        return drops
          .map(
            (d) =>
              `<span class="effect-pill" style="--rar:${RARITY_COLORS[d.rarity]}">${this.escapeHtml(name)}: ${itemHtml(d.itemId)} ${this.escapeHtml(d.itemName)}</span>`
          )
          .join('');
      })
      .join('');
    const gains = [
      ...(outcome.victory && myXp + myGold > 0 ? [`<span class="effect-pill effect-xp">+${myXp} EXP</span><span class="effect-pill effect-gold">${itemHtml('slot_moneda')} +${myGold} Oro</span>`] : []),
      ...(outcome.victory ? [mats, allyLoot] : []),
    ].filter(Boolean);
    overlay.innerHTML = windowHtml({
      id: 'combat-end-title',
      title: outcome.victory ? '¡Victoria!' : 'Retirada forzosa',
      sub: `Fin del combate • ${outcome.victory ? 'Victoria' : 'Derrota'}`,
      close: null,
      cls: `fight-end${outcome.victory ? '' : ' lost'}`,
      body: `
        <div class="parch win-text">
          <p>${this.escapeHtml(outcome.summary)}</p>
          ${gains.map((g) => `<div class="effects-row">${g}</div>`).join('')}
        </div>
        ${outcome.victory && lootCards ? `<div class="loot-row">${lootCards}</div>` : ''}`,
      foot: '<button type="button" id="combat-continue-btn" class="wb gold big">Continuar aventura</button>',
    });

    overlay.querySelector('#combat-continue-btn')?.addEventListener('click', () => {
      this.clearOutcome();
      this.hide();
      this.callbacks.onOutcomeClosed();
    });
  }

  private myDodgePct(kind: 'perfect' | 'medium'): number {
    const info = this.lastRoom?.combat?.reductions?.[this.myPlayerId ?? ''];
    if (kind === 'perfect') return info?.dodgePerfect ?? 30;
    return info?.dodgeMedium ?? 15;
  }

  /** Shield badge on my portrait: total damage reduction, tap for the parts. */
  private reductionBadgeHtml(info: DamageReductionInfo | undefined): string {
    if (!info) return '';
    const sign = (n: number): string => (n >= 0 ? `-${n}%` : `+${-n}%`);
    const rows = info.parts.length
      ? info.parts.map((pt) => `<li><span>${this.escapeHtml(pt.label)}</span><strong>${sign(pt.pct)}</strong></li>`).join('')
      : '<li><span>Nada</span><strong>0%</strong></li>';
    const pop = this.drOpen
      ? `<div class="bt-dr-pop" role="note">
          <div class="bt-dr-title">Reducción de daño</div>
          <ul>${rows}</ul>
          <div class="bt-dr-total"><span>Total</span><strong>${sign(info.total)}</strong></div>
          <div class="bt-dr-dodge">${
            info.elfDodge
              ? `Si esquivas: ${info.elfDodge[0] > 0 ? `0 perfectas -${info.elfDodge[0]}%, ` : ''}1 perfecta -${info.elfDodge[1]}%, 2 -${info.elfDodge[2]}%, 3 -${info.elfDodge[3]}%.`
              : `Si esquivas, encima: perfecta -${info.dodgePerfect}%, media -${info.dodgeMedium}%.`
          }</div>
        </div>`
      : '';
    const cls = info.total < 0 ? ' worse' : '';
    return `<button type="button" class="bt-dr-badge${cls}" aria-expanded="${this.drOpen}" title="Tu reducción de daño. Toca para ver el detalle.">${statIcon('def')} ${sign(info.total)}</button>${pop}`;
  }

  public showDodgePrompt(
    enemyName: string,
    targetPlayerId: string,
    targetPlayerName: string,
    windowMs: number,
    heavy = false,
    area = false,
    note = '',
    speed = 1,
    elfDodge = false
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

    if (elfDodge) {
      this.runElfDodge(slot, enemyName, heavyTag, windowMs);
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
          <span class="dodge-zone-perf"></span>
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
      const perfectBand = 7;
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
          ? `¡Esquiva PERFECTA! (-${this.myDodgePct('perfect')}% daño)`
          : quality === 'medium'
            ? `¡Esquiva MEDIA! (-${this.myDodgePct('medium')}% daño)`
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

  /**
   * Phase 15: Elfo triple dodge. The same bar 3 times in a row; each bar is only perfect or miss,
   * with a narrower perfect zone each time. The number of perfects goes to the server at the end.
   */
  private runElfDodge(slot: HTMLElement, enemyName: string, heavyTag: string, windowMs: number): void {
    const gap = 150;
    const barMs = Math.max(400, Math.floor((windowMs - gap * (ELF_DODGE_BANDS.length - 1)) / ELF_DODGE_BANDS.length));
    const results: boolean[] = [];
    // Phase 23: talents can add perfects to this dodge, the server sends the ladder with them
    const ladder = this.lastRoom?.combat?.reductions?.[this.myPlayerId ?? '']?.elfDodge ?? ELF_DODGE_PCT;
    const helped = ladder[0] > 0;
    const marks = (): string =>
      ELF_DODGE_BANDS.map((_, i) =>
        i < results.length
          ? `<span class="elf-mark ${results[i] ? 'ok' : 'ko'}">${results[i] ? '✓' : '✗'}</span>`
          : `<span class="elf-mark">${i + 1}</span>`
      ).join('');

    const finish = () => {
      this.clearActionListeners();
      const perfects = results.filter(Boolean).length;
      this.callbacks.onElfDodge(perfects);
      const pct = ladder[perfects] ?? 0;
      const label = `¡${perfects}/3 perfectas!${helped ? ' + talento' : ''} ${pct > 0 ? `(-${pct}% daño)` : '(0% reducción)'}`;
      slot.innerHTML = `<div class="qte-banner ${pct > 0 ? 'qte-success' : 'qte-watch'}"><span class="elf-marks">${marks()}</span> ${label}</div>`;
    };

    const runBar = (index: number) => {
      this.clearActionListeners();
      const band = ELF_DODGE_BANDS[index];
      let done = false;
      let pos = 10;
      let dir = 1;
      let lastTs = performance.now();
      slot.innerHTML = `
        <div class="dodge-bar-wrap elf-dodge">
          <div class="dodge-bar-title">
            ¡${this.escapeHtml(enemyName)} ataca!${heavyTag} <strong>Esquiva ${index + 1}/3</strong> <span class="elf-marks">${marks()}</span>
          </div>
          <button type="button" id="combat-dodge-now-btn" class="dodge-track" aria-label="Barra de esquiva ${index + 1} de 3">
            <span class="dodge-zone-perf" style="left:${50 - band}%;width:${band * 2}%"></span>
            <span class="dodge-cursor" id="dodge-cursor" style="left:10%"></span>
          </button>
        </div>
      `;
      const cursorEl = slot.querySelector<HTMLElement>('#dodge-cursor');
      const stepCursor = (now: number) => {
        if (done) return;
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

      const endBar = (perfect: boolean) => {
        if (done) return;
        done = true;
        results.push(perfect);
        this.clearActionListeners();
        if (results.length >= ELF_DODGE_BANDS.length) {
          finish();
          return;
        }
        const title = slot.querySelector<HTMLElement>('.dodge-bar-title');
        if (title) title.innerHTML = `${perfect ? '✓ ¡Perfecta!' : '✗ Fallo'} <span class="elf-marks">${marks()}</span>`;
        this.dodgeTimer = window.setTimeout(() => runBar(index + 1), gap);
      };
      const press = () => endBar(pos >= 50 - band && pos <= 50 + band);

      slot.querySelector('#combat-dodge-now-btn')?.addEventListener('click', press);
      this.dodgeKeyListener = (e: KeyboardEvent) => {
        if (e.key === ' ') {
          e.preventDefault();
          press();
        }
      };
      window.addEventListener('keydown', this.dodgeKeyListener);
      this.dodgeTimer = window.setTimeout(() => endBar(false), barMs);
    };

    runBar(0);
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
              <button type="button" class="wb qte-step-btn ${step >= n ? 'done' : step + 1 === n ? 'next' : ''}" data-step="${n}">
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
    if (s.animar) parts.push(`${itemHtml('amulet_whistle')} Animar (${this.escapeHtml(s.animar)}): +8% daño`);
    if (s.cubrir) parts.push(`${statIcon('def')} Cubrir (${this.escapeHtml(s.cubrir)}): -8% daño recibido`);
    return `<div class="support-banner">${parts.join(' · ')} <small>esta ronda</small></div>`;
  }

  /** Phase 52: the amulets with a button, once per fight. They stay in sight, off when they can not be used. */
  private renderAmuletButtons(combat: CombatState, me: PublicPlayerState, isMyTurn: boolean): string {
    const ids = wornIds(me).filter((id) => activeAmulet(id));
    if (ids.length === 0 || me.hp <= 0) return '';
    const btns = ids.map((id) => {
      const { power, button } = activeAmulet(id)!;
      const def = ITEMS_BY_ID[id];
      const statuses = combat.playerStatuses?.[me.id] ?? [];
      const why = combat.traitState?.[me.id]?.[amuletKey(id)]
        ? 'Ya usado en este combate.'
        : power === 'mana' && !usesMana(me)
          ? `El Maná empieza en el nivel ${MANA.fromLevel}.`
          : power === 'mana' && manaOf(combat, me.id) >= MANA.max
            ? 'Ya tienes todo el Maná.'
            : power === 'cleanse' && !statuses.some((s) => BAD_STATUSES.includes(s.kind))
              ? 'No tienes estados malos.'
              : isMyTurn
                ? ''
                : 'Espera a tu turno.';
      const tip = this.escapeHtml(`${def.name}. ${def.trait}${why ? ` ${why}` : ''}`);
      return `<button type="button" class="wb cc-support-btn cc-amulet-btn" data-amulet="${id}" title="${tip}" data-tip="${tip}" ${why ? 'disabled' : ''}>${itemHtml(id)} ${this.escapeHtml(button)}</button>`;
    });
    return `<div class="cc-support-row"><span class="cc-support-label">Amuletos:</span>${btns.join('')}</div>`;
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
      return `<button type="button" class="wb cc-support-btn" data-support="${kind}" title="${this.escapeHtml(why)}" data-tip="${this.escapeHtml(why)}" ${disabled ? 'disabled' : ''}>${icon} ${label}</button>`;
    };
    return `<div class="cc-support-row">
      <span class="cc-support-label">Apoyo (1 por ronda):</span>
      ${btn('animar', itemHtml('amulet_whistle'), 'Animar', 'Todo el grupo hace +8% de daño esta ronda.')}
      ${btn('cubrir', statIcon('def'), 'Cubrir', 'Todo el grupo recibe -8% de daño esta ronda.')}
    </div>`;
  }

  /** Phase 45: the rule of the zone, in a corner of the scene. */
  private renderRule(combat: CombatState): string {
    const r = combat.region;
    if (!r) return '';
    const live: string[] = [];
    const spots = (list: Array<FireSpot | null | undefined>): string =>
      list.filter((s): s is FireSpot => Boolean(s)).map((s) => FIRE_SPOT_LABELS[s]).join(' y ');
    if (r.fire) live.push(`🔥 Arde: ${spots([r.fire, r.fire2])}`);
    if (r.fireNext) live.push(`Próxima ronda: ${spots([r.fireNext, r.fireNext2])}`);
    if (r.id === 'archipielago-coral') {
      live.push(combat.round % 2 === 1 ? 'Ronda impar: +15% de daño' : 'Ronda par: -15% de daño recibido');
    }
    if (r.id === 'abismo-cristal') {
      const left = 3 - (combat.round % 3);
      live.push(`Cristales: ${Math.round(r.crystal ?? 0)} • explotan en ${left} ronda${left === 1 ? '' : 's'}`);
    }
    if (r.id === 'plano-astral' && r.reversed) live.push('Orden invertido');
    if (r.trap) live.push(`🪤 Trampa en ${TRAP_LABELS[r.trap]}`);
    return this.rule.html(r, live);
  }

  /** Phase 33: what this fight asks for, and how it goes. */
  private renderGoalBanner(combat: CombatState): string {
    const g = combat.goal;
    if (!g) return '';
    const bonus = `+${Math.round(GOAL_XP_BONUS * 100)}% de EXP`;
    if (g.kind === 'survive') {
      return `<div class="region-banner goal-banner">🎯 <strong>Aguantad ${g.rounds} rondas</strong> <span class="region-banner-live">Ronda ${Math.min(combat.round, g.rounds)}/${g.rounds} · ${bonus}</span></div>`;
    }
    return g.hp > 0
      ? `<div class="region-banner goal-banner">🎯 <strong>Proteged a ${this.escapeHtml(g.name)}</strong> <span class="region-banner-live">Defender para la mitad de su daño · ${bonus}</span></div>`
      : `<div class="region-banner goal-banner lost">🎯 ${this.escapeHtml(g.name)} no aguantó: sin EXP extra</div>`;
  }

  /** Phase 33: the villager to protect stands with the party. */
  private villagerHtml(combat: CombatState): string {
    const g = combat.goal;
    if (g?.kind !== 'protect') return '';
    const dead = g.hp <= 0;
    const pct = Math.max(0, Math.min(100, (g.hp / g.maxHp) * 100));
    return `
      <div class="bt-unit bt-ally bt-villager${dead ? ' dead' : ''}" data-fx-id="${GOAL_VILLAGER_ID}">
        <div class="bt-stage">
          <span class="bt-ground" aria-hidden="true"></span>
          ${this.portraitHtml(artHtml({ type: 'npcs', id: g.pic }, g.emoji, 'art-face'), 'normal', dead)}
        </div>
        <div class="bt-plate">
          <div class="bt-name-row"><strong class="bt-name">${this.escapeHtml(g.name)}</strong></div>
          <div class="hp-bar"><div class="hp-fill" style="width:${pct}%"></div></div>
          <div class="bt-hp-text">${menuIcon('vida')} ${g.hp}/${g.maxHp}</div>
          ${dead ? '<div class="target-tag dead-tag">Huyó</div>' : '<div class="target-tag villager-tag">A proteger</div>'}
        </div>
      </div>`;
  }

  /** Phase 48: one side of the fight in two lines. The front one is next to the rival. */
  private linesHtml(order: CombatRow[], unitsOf: (row: CombatRow) => string[]): string {
    return order
      .map((row) => {
        const units = unitsOf(row).filter(Boolean);
        if (units.length === 0) return '';
        return `<div class="bt-line bt-line-${row}" style="--n:${units.length}"><span class="bt-line-name" title="${ROW_INFO[row].desc}">${markHtml(`row_${row}`, ROW_INFO[row].icon)} ${ROW_INFO[row].name}</span><div class="bt-line-units">${units.join('')}</div></div>`;
      })
      .join('');
  }

  /** Phase 7: what this enemy will do next, above its card. */
  private renderIntent(enemy: CombatEnemy, myPlayerId: string | null): string {
    const it = enemy.intent;
    const lost = it ? null : losesTurn(enemy.statuses);
    if (lost) return `<div class="enemy-intent lost">${statusHtml(lost)} Pierde el turno</div>`;
    if (!it) return '';
    const who = it.area ? it.targetName : it.targetId === myPlayerId ? 'Tú' : it.targetName;
    const parts = [`→ ${this.escapeHtml(who)}${it.big === 'doom' ? ` −${DOOM_HP_PCT * 100}% de vida` : it.dmg > 0 ? ` ~${it.dmg}` : ''}`];
    if (it.effect) parts.push(this.escapeHtml(it.effect));
    const icon = it.big ? TELL_INFO[it.big].icon : it.heavy ? '💥' : it.area ? '🌀' : menuIcon('combate');
    const cls = `enemy-intent${it.heavy ? ' heavy' : ''}${it.targetId === myPlayerId || it.area ? ' at-me' : ''}`;
    const tip = it.big
      ? `${TELL_INFO[it.big].name}: ${TELL_INFO[it.big].warn}. ${TELL_INFO[it.big].counter}.`
      : it.heavy
      ? `Próximo ataque: GOLPE PESADO a ${it.targetName}, ~${it.dmg} de daño. Defender lo reduce.`
      : `Próximo ataque: ${it.area ? 'a todo el grupo' : it.targetName}, ~${it.dmg} de daño.`;
    return `<div class="${cls}" title="${this.escapeHtml(tip)}">${icon} ${it.heavy && !it.big ? '<strong>¡PESADO!</strong> ' : ''}${parts.join(' · ')}${
      it.mechanic ? `<div class="enemy-intent-mech">${this.escapeHtml(it.mechanic)}</div>` : ''
    }</div>`;
  }

  // ---------------------------------------------------------------------------
  // Phase 21: status effects
  // ---------------------------------------------------------------------------

  /** Small icons under the HP bar with the turns left (Escudo: its points too). Tap or hover for the text. */
  private statusIconsHtml(statuses: CombatStatus[]): string {
    // Sentenciado has its own countdown over the head
    const known = statuses.filter((s) => STATUS_DEFS[s.kind] && s.kind !== 'sentenced');
    if (known.length === 0) return '';
    const icons = [...known]
      .sort((a, b) => STATUS_DEFS[b.kind].strength - STATUS_DEFS[a.kind].strength)
      .map((s) => {
        const def = STATUS_DEFS[s.kind];
        const stacks = (s.stacks ?? 1) > 1 ? ` x${s.stacks}` : '';
        const points = s.kind === 'shield' ? `<b class="bt-st-points">${s.amount ?? 0}</b>` : '';
        const tip = `${def.emoji} ${def.name}${stacks}: ${s.kind === 'shield' ? `absorbe ${s.amount ?? 0} de daño.` : def.text} (${s.turns} turno${s.turns === 1 ? '' : 's'})`;
        return `<span class="bt-st" style="--sg:${def.color}" data-status-tip="${this.escapeHtml(tip)}" role="img" aria-label="${this.escapeHtml(tip)}">${statusHtml(s.kind)}${stacks ? `<b class="bt-st-points">${stacks.trim()}</b>` : ''}${points}<b class="bt-st-turns">${s.turns}</b></span>`;
      })
      .join('');
    return `<div class="bt-statuses">${icons}</div>`;
  }

  /** Colour of the strongest status, for the portrait glow. */
  private glowOf(statuses: CombatStatus[]): string {
    const defs = statuses.map((s) => STATUS_DEFS[s.kind]).filter(Boolean);
    if (defs.length === 0) return '';
    return defs.reduce((top, d) => (d.strength > top.strength ? d : top)).color;
  }

  /** Stars or ice while the next turn is going to be lost. */
  private dazeHtml(statuses: CombatStatus[]): string {
    const lost = losesTurn(statuses);
    return lost === 'stun' || lost === 'frozen' ? `<span class="bt-daze fx-lost-${lost}" aria-hidden="true">${dazeInner(lost)}</span>` : '';
  }

  /** Phase 46: countdown of a Sentencia over the head. */
  private sentenceHtml(statuses: CombatStatus[]): string {
    const s = statuses.find((x) => x.kind === 'sentenced');
    if (!s) return '';
    const def = STATUS_DEFS.sentenced;
    const tip = `${def.emoji} ${def.name}: ${def.text}`;
    return `<span class="bt-sentence" style="--sg:${def.color}" data-status-tip="${this.escapeHtml(tip)}" role="img" aria-label="${this.escapeHtml(`${def.name}: faltan ${s.turns}. ${def.text}`)}">${statusHtml('sentenced')}<b>${s.turns}</b></span>`;
  }

  private bindStatusTips(root: HTMLElement): void {
    root.querySelectorAll<HTMLElement>('[data-status-tip]').forEach((el) => {
      const show = (): void => {
        this.showTip(el, el.dataset.statusTip ?? '');
        const tip = this.tipEl;
        window.setTimeout(() => {
          if (this.tipEl === tip) this.hideTip();
        }, 2600);
      };
      el.addEventListener('mouseenter', show);
      el.addEventListener('mouseleave', () => this.hideTip());
      // The icon sits inside the enemy button: reading it does not change the target
      el.addEventListener('click', (ev) => {
        ev.stopPropagation();
        show();
      });
    });
  }

  private unitCard(id: string): HTMLElement | null {
    return Array.from(this.overlayEl?.querySelectorAll<HTMLElement>('[data-fx-id]') ?? []).find((el) => el.dataset.fxId === id) ?? null;
  }

  /** Status events not shown yet. Marks them as seen. */
  private takeStatusEvents(all: StatusEvent[] | undefined): StatusEvent[] {
    const fresh = (all ?? []).filter((e) => e.seq > this.fxStatusSeq);
    if (fresh.length > 0) this.fxStatusSeq = fresh[fresh.length - 1].seq;
    return fresh;
  }

  /** Burn, poison, regeneration and lost turns, one after another and never mixed with the hit. Returns the ms they take. */
  private playStatusEvents(events: StatusEvent[], startMs: number): number {
    const own = events.filter((e) => e.type !== 'absorb');
    own.forEach((e, i) => {
      window.setTimeout(() => {
        const card = this.unitCard(e.targetId);
        const portrait = card?.querySelector('[data-portrait]') ?? card;
        const def = STATUS_DEFS[e.kind];
        if (!portrait) return;
        if (e.type === 'lost-turn') {
          floatNumber(portrait, 'Pierde el turno', 'status', 0, def.color);
          shakePortrait(portrait, false);
          lostTurnEffect(portrait, e.kind === 'frozen' ? 'frozen' : 'stun', FX_LOST_TURN_MS);
          return;
        }
        if (e.type === 'combo' && e.combo) {
          const combo = comboById(e.combo);
          if (!combo) return;
          floatNumber(portrait, `${combo.emoji} ¡${combo.name}!${e.amount > 0 ? ` -${e.amount}` : ''}`, 'combo', 0, combo.color);
          shakePortrait(portrait, true);
          shakeScreen(this.overlayEl?.querySelector<HTMLElement>('.bt-screen') ?? null);
          return;
        }
        floatNumber(portrait, `${e.type === 'heal' ? '+' : '-'}${e.amount} ${def.emoji}`, 'status', 0, def.color);
        if (e.type === 'damage') shakePortrait(portrait, false);
      }, startMs + i * FX_STATUS_STEP_MS);
      if (e.type === 'lost-turn') this.crossOutTurn(e.targetId, startMs + i * FX_STATUS_STEP_MS + FX_LOST_TURN_MS);
    });
    return own.length === 0 ? 0 : startMs + own.length * FX_STATUS_STEP_MS;
  }

  /** The lost turn stays crossed out in the turn bar for a moment. */
  private crossOutTurn(id: string, ms: number): void {
    this.lostUntil.set(id, Date.now() + ms);
    const chip = (): HTMLElement | null =>
      Array.from(this.overlayEl?.querySelectorAll<HTMLElement>('[data-turn-id]') ?? []).find((el) => el.dataset.turnId === id) ?? null;
    chip()?.classList.add('lost');
    window.setTimeout(() => {
      if ((this.lostUntil.get(id) ?? 0) > Date.now()) return;
      this.lostUntil.delete(id);
      const c = this.lastRoom?.combat;
      const list = c?.enemies.find((e) => e.id === id)?.statuses ?? c?.playerStatuses?.[id];
      if (!losesTurn(list)) chip()?.classList.remove('lost');
    }, ms + 30);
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
