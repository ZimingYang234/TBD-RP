import type Phaser from 'phaser';
import {
  BOSS_KEY_BY_REGION,
  DUNGEON_FLOORS,
  AREA_KEYS,
  areaHub,
  COMBAT_GROUP_UNLOCK,
  DUO_BAR_MAX,
  RACE_SKILL,
  REGION_INFO,
  REGION_TRAITS,
  SPRING_HEAL_PCT,
  hasSky,
  isTime,
  registerInterior,
  type NpcDialoguePayload,
  SUBCLASSES,
  SUBCLASS_MIN_LEVEL,
  usesMana,
  learnedActions,
  newActions,
  LOADOUT_MAX,
  SUPPORT_MIN_PLAYERS,
  combatGroupUnlocked,
  GAME_TITLE,
  GM_BANNER_MS,
  KEY_NAMES,
  LOCAL_BOSS_KEY_IDS,
  MAX_INVENTORY_SLOTS,
  ITEMS_BY_ID,
  RARITY_COLORS,
  RARITY_LABELS,
  isGear,
  losesTurn,
  worldLevelLabel,
  type Direction,
  type PublicRoomState,
  type GiftReceivedPayload,
  type LevelUpPayload,
  talentPointsLeft,
  treeOf,
  STORY,
  CUTSCENES,
  CUTSCENE_MAX_MS,
  type Cutscene,
  STORY_DONE_MS,
  storyNow,
  type StoryBeat,
  setCombos,
  wornIds,
} from '@tbd/shared';
import './style.css';
import {
  clearSession,
  createGameSocket,
  loadSavedSession,
  saveSession,
} from './network';
import { noteServerTime, serverNow } from './clock';
import { preloadFightScene } from './ui/fightBackdrop';
import { LobbyUI } from './ui/lobby';
import { EventModal } from './ui/eventModal';
import { CombatModal } from './ui/combatModal';
import { ShopModal } from './ui/shopModal';
import { WorkshopModal } from './ui/workshopModal';
import { TavernModal } from './ui/tavernModal';
import { TutorialModal, tutorialDone } from './ui/tutorialModal';
import { GuideModal } from './ui/guideModal';
import { hintOnce } from './ui/hints';
import { CombatMenu } from './ui/combatMenu';
import { CharacterModal, type MenuAction } from './ui/characterModal';
import { InventoryModal } from './ui/inventoryModal';
import { ChestModal } from './ui/chestModal';
import { SkillTreeModal } from './ui/skillTreeModal';
import { TalentModal } from './ui/talentModal';
import { MinigameModal } from './ui/minigameModal';
import { ArenaModal } from './ui/arenaModal';
import { ProgressModal } from './ui/progressModal';
import { SecretQuestionModal } from './ui/secretQuestionModal';
import { SecretPortalModal } from './ui/secretPortalModal';
import { RiskPassModal } from './ui/riskPassModal';
import { SlotModal } from './ui/slotModal';
import { SubclassModal } from './ui/subclassModal';
import { QuestBoardModal } from './ui/questBoardModal';
import { QuestLogModal } from './ui/questLogModal';
import { QuestTracker } from './ui/questTracker';
import { ChapterCard } from './ui/chapterCard';
import { LevelUpBanner } from './ui/levelUpBanner';
import { Minimap } from './ui/minimap';
import { MessageFeed } from './ui/messageFeed';
import { PartyFrames } from './ui/partyFrames';
import { HelpModal } from './ui/helpModal';
import { DialogueBox, type DialogueAction } from './ui/dialogueBox';
import { artHtml, itemHtml } from './ui/art';
import { GmPanel, timeLeft } from './ui/gmPanel';
import { canLowerQuality, getSavedQuality, renderQualityControl, saveQuality, showLowQualityToast, type GraphicsQuality } from './ui/quality';
import type { OverworldScene } from './game/OverworldScene';

document.title = GAME_TITLE;

const appEl = document.querySelector<HTMLElement>('#app')!;
const socket = createGameSocket();

let currentRoom: PublicRoomState | null = null;
let myPlayerId: string | null = null;
let lastError: string | null = null;

let phaserGame: Phaser.Game | null = null;
let overworldScene: OverworldScene | null = null;
let phaserLoading = false;

/** Picture of a key (KEY_NAMES), or its emoji while it is not drawn. */
const keyHtml = (id: string): string => artHtml({ type: 'items', id }, '🗝️');

/** Phase 39: the row under the minimap: the boss keys (dark until we have them) and the monster keys of this world. */
function keyRowHtml(room: PublicRoomState): string {
  const boss = LOCAL_BOSS_KEY_IDS.map((id) => {
    const owned = (room.bossKeys ?? []).includes(id);
    return `<span class="${owned ? '' : 'missing'}" title="${escapeHtml(`${KEY_NAMES[id]}: ${owned ? 'la tenéis' : 'os falta'}`)}">${keyHtml(id)}</span>`;
  });
  const monster = room.monsterKeys?.[areaHub(room.regionId)] ?? 0;
  if (monster) boss.push(`<span title="${escapeHtml(KEY_NAMES.monster_key)}">${keyHtml('monster_key')}<b>${monster}</b></span>`);
  return boss.join('');
}

function showKeysModal(room: PublicRoomState): void {
  document.getElementById('keys-overlay')?.remove();
  const overlay = document.createElement('div');
  overlay.id = 'keys-overlay';
  overlay.className = 'modal-overlay';
  const monster = room.monsterKeys ?? {};
  const monsterLines = Object.entries(monster)
    .filter(([, count]) => count > 0)
    .map(([region, count]) => `<li>${keyHtml('monster_key')} ${escapeHtml(REGION_INFO[region]?.short ?? region)}: <strong>${count}</strong></li>`)
    .join('') || '<li>Ninguna</li>';
  const bossLines = (LOCAL_BOSS_KEY_IDS as readonly string[])
    .map((id) => {
      const label = Object.values(BOSS_KEY_BY_REGION).find((key) => key.id === id)?.label ?? id;
      const owned = (room.bossKeys ?? []).includes(id);
      return `<li>${keyHtml(id)} ${escapeHtml(label)}: <strong>${owned ? 'Sí' : 'No'}</strong></li>`;
    })
    .join('');
  overlay.innerHTML = `
    <div class="modal-card" role="dialog" aria-modal="true">
      <div class="modal-header">
        <div>
          <div class="modal-kicker">Inventario de llaves</div>
          <h2 class="modal-title">Llaves</h2>
        </div>
        <button type="button" id="keys-close" class="btn btn-secondary">Cerrar</button>
      </div>
      <div class="board-copy"><strong>Monstruo local</strong><ul>${monsterLines}</ul></div>
      <div class="board-copy"><strong>Jefes locales</strong><ul>${bossLines}</ul></div>
      ${Object.entries(AREA_KEYS)
        .map(([, key]) => {
          const have = new Set(room.keyPieces ?? []);
          const got = key.pieces.filter((p) => have.has(p.id)).length;
          return `<div class="board-copy"><strong>${escapeHtml(key.name)}</strong><ul><li>${keyHtml(got >= key.pieces.length ? 'camp_key' : 'camp_key_piece')} Fragmentos: <strong>${got}/${key.pieces.length}</strong></li></ul></div>`;
        })
        .join('')}
      <div class="board-copy"><strong>Llave maestra</strong><ul><li>${room.sanctumKey ? 'Sí' : 'No'}</li></ul></div>
    </div>
  `;
  document.body.appendChild(overlay);
  overlay.querySelector('#keys-close')?.addEventListener('click', () => overlay.remove());
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const lobbyUI = new LobbyUI(appEl, {
  onCreateRoom: (playerName, race) => {
    lastError = null;
    socket.emit('create_room', { playerName, race });
  },
  onJoinRoom: (roomCode, playerName, race) => {
    lastError = null;
    const saved = loadSavedSession();
    socket.emit('join_room', {
      roomCode,
      playerName,
      race,
      playerToken: saved?.roomCode === roomCode.trim().toUpperCase() ? saved.playerToken : undefined,
    });
  },
  onStartGame: () => {
    socket.emit('start_game');
  },
  onLeaveRoom: () => {
    clearSession();
    socket.emit('leave_room');
    eventModal.clearOutcome();
    eventModal.hide();
    combatModal.clearOutcome();
    combatModal.hide();
    destroyPhaser();
    currentRoom = null;
    myPlayerId = null;
    renderApp();
  },
  onOpenTutorial: () => {
    tutorialModal.show(null);
  },
});

const tutorialModal = new TutorialModal(() => {
  syncInputLock();
  if (currentRoom && currentRoom.phase !== 'lobby') checkHints(currentRoom);
});

// Phase 11: Grimorio (G key, HUD button, combat "i"). Never pauses the game.
const guideModal = new GuideModal();

function myPlayer(room: PublicRoomState | null = currentRoom) {
  return room?.players.find((p) => p.id === myPlayerId) ?? null;
}

function openGuide(page?: string): void {
  guideModal.show(currentRoom, myPlayerId, page);
}

window.addEventListener('keydown', (e) => {
  if (e.key !== 'g' && e.key !== 'G') return;
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const t = e.target as HTMLElement | null;
  if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
  if (!currentRoom || currentRoom.phase === 'lobby' || tutorialModal.isOpen()) return;
  e.preventDefault();
  guideModal.toggle(currentRoom, myPlayerId);
});

// Phase 28: E or space talks to the villager next to me (Phase 38: or gathers)
window.addEventListener('keydown', (e) => {
  if ((e.key.toLowerCase() !== 'e' && e.key !== ' ') || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
  const t = e.target as HTMLElement | null;
  if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
  if (!currentRoom || gameCovered() || minimap.isBigMapOpen()) return;
  // Space also presses the focused button: leave it alone inside the Grimorio
  if (e.key === ' ' && guideModal.isOpen()) return;
  // ...and do not press the last HUD button clicked when it talks to a villager
  if (overworldScene?.interactNearest()) e.preventDefault();
});

// Phase 19: secret game master panel (Ctrl+Shift+G, or 5 quick taps on the room code)
const gmPanel = new GmPanel({
  login: (password) => socket.emit('gm_login', { password }),
  fight: (payload) => socket.emit('gm_fight', payload),
  announce: (text) => socket.emit('gm_announce', { text }),
  startEvent: (payload) => socket.emit('gm_start_event', payload),
  stopEvent: (id) => socket.emit('gm_stop_event', { id }),
  onClose: () => syncInputLock(),
});

function openGmPanel(): void {
  if (!currentRoom || currentRoom.phase === 'lobby') return;
  gmPanel.toggle(currentRoom);
  syncInputLock();
}

window.addEventListener('keydown', (e) => {
  if (!(e.ctrlKey || e.metaKey) || !e.shiftKey || e.code !== 'KeyG') return;
  e.preventDefault();
  openGmPanel();
});

let gmTapCount = 0;
let gmTapAt = 0;
function noteRoomCodeTap(): void {
  const now = Date.now();
  gmTapCount = now - gmTapAt < 700 ? gmTapCount + 1 : 1;
  gmTapAt = now;
  if (gmTapCount >= 5) {
    gmTapCount = 0;
    openGmPanel();
  }
}

/** Phase 19: big banner on every screen (announcements, events starting and ending). */
function showGmBanner(text: string, kind: 'announce' | 'start' | 'end'): void {
  let stack = document.getElementById('gm-banners');
  if (!stack) {
    stack = document.createElement('div');
    stack.id = 'gm-banners';
    document.body.appendChild(stack);
  }
  const el = document.createElement('div');
  el.className = `gm-banner gm-banner-${kind}`;
  el.setAttribute('role', 'status');
  el.textContent = `${kind === 'announce' ? '📢 ' : kind === 'start' ? '✨ ' : ''}${text}`;
  stack.appendChild(el);
  window.setTimeout(() => el.classList.add('gm-banner-out'), GM_BANNER_MS - 400);
  window.setTimeout(() => el.remove(), GM_BANNER_MS);
}

function madridTime(t: number): string {
  return new Intl.DateTimeFormat('es-ES', {
    timeZone: 'Europe/Madrid',
    weekday: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(t));
}

/** Phase 19: HUD badge with active and next events (tooltip; a tap opens it). */
function gmEventsText(room: PublicRoomState): string {
  const now = Date.now();
  const active = (room.gmEvents ?? []).filter((e) => e.endsAt > now);
  const next = room.gmUpcoming ?? [];
  const lines: string[] = [];
  if (active.length) {
    lines.push('Eventos activos:');
    for (const e of active) lines.push(`• ${e.label} (quedan ${timeLeft(e.endsAt, now)})`);
  }
  if (next.length) {
    lines.push('Próximos eventos (hora de Madrid):');
    for (const u of next) lines.push(`• ${u.label}: ${madridTime(u.startsAt)}`);
  }
  return lines.join('\n');
}

function updateGmBadge(room: PublicRoomState): void {
  const badge = document.querySelector<HTMLElement>('#hud-gm-events');
  if (!badge) return;
  const active = (room.gmEvents ?? []).filter((e) => e.endsAt > Date.now()).length;
  const next = (room.gmUpcoming ?? []).length;
  badge.hidden = active === 0 && next === 0;
  badge.textContent = active > 0 ? `✨ ${active} evento${active > 1 ? 's' : ''}` : '🗓️ Eventos';
  badge.classList.toggle('gm-events-on', active > 0);
  badge.title = gmEventsText(room);
}

window.setInterval(() => {
  if (currentRoom && currentRoom.phase !== 'lobby') updateGmBadge(currentRoom);
}, 15_000);

socket.on('gm_auth', (payload) => gmPanel.onAuth(payload));
socket.on('gm_result', (payload) => gmPanel.onResult(payload));
socket.on('gm_banner', ({ text, kind }) => showGmBanner(text, kind));

const eventModal = new EventModal({
  onVote: (choiceId) => {
    socket.emit('vote_event', { choiceId });
  },
  onResolveNow: () => {
    socket.emit('resolve_event_now');
  },
  onOutcomeClosed: () => {
    syncInputLock();
  },
});

const combatModal = new CombatModal({
  onAction: (action, targetId, qteScore) => {
    socket.emit('combat_action', { action, targetId, qteScore });
  },
  onDodge: (quality) => {
    socket.emit('combat_dodge', { quality });
  },
  onElfDodge: (perfects) => {
    socket.emit('combat_dodge', { perfects });
  },
  onSkipTurn: () => {
    socket.emit('skip_combat_turn');
  },
  onDuoRequest: (allyId, targetId, trio, allyIds) => {
    socket.emit('duo_request', { allyId, targetId, ...(trio ? { trio: true, allyIds } : {}) });
  },
  onSupport: (kind) => {
    socket.emit('combat_support', { kind });
  },
  onAmulet: (itemId) => {
    socket.emit('use_amulet', { itemId });
  },
  onDuoRespond: (accept) => {
    socket.emit('duo_respond', { accept });
  },
  onOutcomeClosed: () => {
    syncInputLock();
  },
  onOpenGuide: () => {
    if (!currentRoom) return;
    openGuide(currentRoom.combat?.isBoss ? `boss:${currentRoom.regionId}` : `map:${currentRoom.regionId}`);
  },
});

const shopModal = new ShopModal({
  onBuy: (itemId) => {
    socket.emit('buy_item', { itemId });
  },
  onUseItem: (itemId) => {
    socket.emit('use_item', { itemId });
  },
  onBuyRecipe: (recipeId) => {
    socket.emit('buy_recipe', { recipeId });
  },
  onSell: (itemId) => {
    socket.emit('sell_item', { itemId });
  },
  onRespec: () => {
    socket.emit('respec_talents');
  },
  onClosed: () => {
    syncInputLock();
  },
});

/** Phase 37: Bruno's workbench. */
const workshopModal = new WorkshopModal({
  onCraft: (mats) => {
    socket.emit('craft_item', { mats });
  },
  onUpgrade: (itemId, dust) => {
    socket.emit('upgrade_item', { itemId, dust });
  },
  onSalvage: (itemId) => {
    socket.emit('salvage_item', { itemId });
  },
  onBuyRecipe: (recipeId) => {
    socket.emit('buy_recipe', { recipeId });
  },
  onInfuse: (itemId, element) => {
    socket.emit('infuse_item', { itemId, element });
  },
  onSocketGem: (itemId, gem) => {
    socket.emit('socket_gem', { itemId, gem });
  },
  onRemoveGem: (itemId, index) => {
    socket.emit('remove_gem', { itemId, index });
  },
  onLiftCurse: (slot) => {
    socket.emit('lift_curse', { slot });
  },
  onClosed: () => {
    syncInputLock();
  },
});

const tavernModal = new TavernModal({
  onPlay: (bet) => {
    socket.emit('play_tavern_dice', { bet });
  },
  onClosed: () => {
    syncInputLock();
  },
});

const inventoryModal = new InventoryModal({
  onEquip: (itemId, confirmCursed) => {
    socket.emit('equip_item', { itemId, confirmCursed });
  },
  onUnequip: (slot) => {
    socket.emit('unequip_item', { slot });
  },
  onUse: (itemId) => {
    socket.emit('use_item', { itemId });
  },
  onDrop: (itemId) => {
    socket.emit('drop_item', { itemId });
  },
  onGive: (itemId, targetPlayerId, qty) => {
    socket.emit('give_item', { itemId, targetPlayerId, qty });
  },
  onGiveGold: (targetPlayerId, amount) => {
    socket.emit('give_gold', { targetPlayerId, amount });
  },
  onClosed: () => {
    syncInputLock();
  },
});

const chestModal = new ChestModal({
  onEquip: (itemId) => {
    socket.emit('equip_item', { itemId });
  },
  onUse: (itemId) => {
    socket.emit('use_item', { itemId });
  },
  onClosed: () => {
    syncInputLock();
  },
});

const skillTreeModal = new SkillTreeModal({
  onUnlock: (skillId) => {
    socket.emit('unlock_skill', { skillId });
  },
  onClosed: () => {
    syncInputLock();
  },
});

const talentModal = new TalentModal({
  onLearn: (skillId) => {
    socket.emit('learn_talent', { skillId });
  },
  onRespec: () => {
    socket.emit('respec_talents');
  },
  onClosed: () => {
    syncInputLock();
  },
});

// Phase 40: the big character screen. Bag, talents and skills open over it and go back to it.
const characterModal = new CharacterModal({
  onAction: menuAction,
  onEquip: (itemId, confirmCursed, slot) => {
    socket.emit('equip_item', { itemId, confirmCursed, slot });
  },
  onUnequip: (slot) => {
    socket.emit('unequip_item', { slot });
  },
  onTitle: (title) => {
    socket.emit('set_title', { title });
  },
  onRedeem: (code) => {
    socket.emit('redeem_code', { code });
  },
  onBuilt: () => {
    if (currentRoom) updateMenuButtons(currentRoom);
  },
  onClosed: () => {
    syncInputLock();
  },
});

// Phase 48B: the skills, the row and the 2 builds for the fights
const combatMenu = new CombatMenu({
  onLoadout: (skills) => socket.emit('set_loadout', { skills }),
  onRow: (row) => socket.emit('set_row', { row }),
  onBuild: (build) => socket.emit('set_build', { build }),
  onRename: (build, name) => socket.emit('rename_build', { build, name }),
  onSeen: () => socket.emit('skills_seen'),
  onClosed: () => syncInputLock(),
});

/** C, or its button in the character screen (it opens over it). */
function toggleCombatMenu(): void {
  if (combatMenu.isOpen()) {
    combatMenu.hide();
    return;
  }
  if (!currentRoom || currentRoom.phase !== 'playing' || minimap.isBigMapOpen()) return;
  if (characterModal.isOpen() ? !characterModal.isOnTop() : gameCovered()) return;
  combatMenu.show(currentRoom, myPlayerId);
  syncInputLock();
}

function toggleCharacter(): void {
  if (characterModal.isOpen()) {
    if (characterModal.isOnTop()) characterModal.hide();
    return;
  }
  if (!currentRoom || gameCovered() || minimap.isBigMapOpen()) return;
  characterModal.show(currentRoom, myPlayerId);
  syncInputLock();
}

function menuAction(action: MenuAction): void {
  const room = currentRoom;
  if (!room || room.phase !== 'playing') return;
  if (action === 'bag') inventoryModal.show(room, myPlayerId);
  else if (action === 'skills') skillTreeModal.show(room, myPlayerId);
  else if (action === 'talents') talentModal.show(room, myPlayerId);
  else if (action === 'combat') toggleCombatMenu();
  else if (action === 'quests') {
    characterModal.hide();
    toggleQuestLog();
  }
  syncInputLock();
}

/** Phase 22: free talent points, 0 while the player has no tree. */
function freeTalentPoints(p: PublicRoomState['players'][number] | undefined): number {
  return p && treeOf(p.subclass).length > 0 ? talentPointsLeft(p) : 0;
}

const minigameModal = new MinigameModal({
  onComplete: (payload) => {
    socket.emit('complete_minigame', payload);
  },
  onClosed: () => {
    syncInputLock();
  },
});

const arenaModal = new ArenaModal({
  onComplete: (score, difficulty) => {
    socket.emit('complete_minigame', { game: 'arena', difficulty, score });
  },
  onClosed: () => {
    syncInputLock();
  },
});

const progressModal = new ProgressModal({
  onRequestSaveCode: () => {
    socket.emit('export_save_code');
  },
  onLoadSaveCode: (saveCode) => {
    socket.emit('load_save_code', { saveCode });
  },
  onResetProgress: () => {
    socket.emit('reset_progress');
  },
  onClosed: () => {
    syncInputLock();
  },
});

const secretQuestionModal = new SecretQuestionModal({
  onAnswer: (choiceIndex) => {
    socket.emit('answer_secret_question', { choiceIndex });
  },
  onSetCustomQuestion: (payload) => {
    socket.emit('set_secret_question', payload);
  },
  onClosed: () => {
    syncInputLock();
  },
});

const secretPortalModal = new SecretPortalModal(() => {
  syncInputLock();
});
// Phase 18: signs, NPCs and map triggers
const dialogueBox = new DialogueBox(() => {
  inScene = false;
  nextCutscenePart();
  syncInputLock();
});

/** Phase 28: the button a villager with a service shows. */
function npcAction(d: NpcDialoguePayload): DialogueAction | undefined {
  const coins = d.cost ? `${d.cost} monedas` : 'gratis';
  const openWindow = (show: (room: PublicRoomState) => void) => (): void => {
    if (currentRoom?.phase === 'playing') show(currentRoom);
    syncInputLock();
  };
  switch (d.role) {
    case 'herrero':
      return {
        label: '🔨 Abrir el Taller',
        onPick: openWindow((room) => {
          workshopModal.show(room, myPlayerId);
          hintOnce('workshop', 'Taller: toca materiales o un objeto para ponerlos en la mesa. En el libro están tus recetas.');
        }),
      };
    case 'tienda':
      return { label: '🛒 Ver la tienda', onPick: openWindow((room) => shopModal.show(room, myPlayerId)) };
    case 'tabernero':
      return { label: '🍀 Probar suerte', onPick: openWindow((room) => tavernModal.show(room, myPlayerId)) };
    case 'sanador':
      return { label: `💚 Curarme (${coins})`, paid: true, unavailable: d.unavailable, onPick: () => socket.emit('npc_heal', { npcId: d.npcId }) };
    case 'maestro':
      return { label: `♻️ Reiniciar talentos (${coins})`, paid: true, unavailable: d.unavailable, onPick: () => socket.emit('respec_talents') };
    default:
      return undefined;
  }
}

/** Phase 20: full-screen level-up. Level-ups that arrive during a fight wait for its end. */
const levelUpBanner = new LevelUpBanner(() => {
  syncInputLock();
});
let waitingLevelUps: LevelUpPayload[] = [];

function showLevelUps(): void {
  // The scene that gave the EXP comes first (the story timer calls this again)
  if (storyBusy()) return;
  if (currentRoom?.phase === 'combat') return;
  for (const up of waitingLevelUps) levelUpBanner.show(up);
  waitingLevelUps = [];
  syncInputLock();
}

const riskPassModal = new RiskPassModal({
  onConfirm: (portalX, portalY) => {
    socket.emit('buy_risk_pass', { portalX, portalY });
  },
  onClosed: () => {
    syncInputLock();
  },
});

const questBoardModal = new QuestBoardModal(
  (portalKey, kind) => {
    socket.emit('accept_board_task', { portalKey, kind });
  },
  () => {
    syncInputLock();
  }
);

const subclassModal = new SubclassModal((subclassId) => {
  socket.emit('choose_subclass', { subclassId });
});

const slotModal = new SlotModal({
  onSpin: (ficha) => {
    socket.emit('spin_slot', { ficha });
  },
  onFinish: (reroll) => {
    socket.emit('slot_finish', { reroll });
  },
  onItemChoice: (action, dropItemId) => {
    socket.emit('slot_item_choice', { action, dropItemId });
  },
  onClose: () => {
    socket.emit('close_slot');
    syncInputLock();
  },
});

// Phase 43: the messages, the group and the help, all over the map
const feed = new MessageFeed(() => currentRoom?.phase === 'combat' || combatModal.isOpen());
const partyFrames = new PartyFrames({
  onDuel: () => socket.emit('start_pvp_duel'),
  onGift: (playerId) => {
    if (!currentRoom || gameCovered()) return;
    inventoryModal.show(currentRoom, myPlayerId, playerId);
    syncInputLock();
  },
});
const helpModal = new HelpModal(() => syncInputLock());

function toggleHelp(): void {
  if (helpModal.isOpen()) {
    helpModal.hide();
    return;
  }
  if (!currentRoom || gameCovered() || minimap.isBigMapOpen()) return;
  helpModal.show();
  syncInputLock();
}

// Phase 24B: corner minimap and big map (M key)
const minimap = new Minimap({
  getRoom: () => currentRoom,
  getMyId: () => myPlayerId,
  isBlocked: mapHidden,
  onKeys: () => currentRoom && showKeysModal(currentRoom),
  keysHtml: keyRowHtml,
  onBigMapToggle: () => {
    syncInputLock();
  },
});

// Phase 31: quest log (J key), chapter cards and scenes of the main story
const questTracker = new QuestTracker({
  getRoom: () => currentRoom,
  getMyId: () => myPlayerId,
  isBlocked: () => mapHidden() || minimap.isBigMapOpen() || guideModal.isOpen(),
  playerSpots: () => overworldScene?.playerSpots() ?? [],
  onOpen: (id) => openQuestLog(id),
  onObjectiveDone: (text) => storyQueue.push({ kind: 'objective', text }),
});
const questLogModal = new QuestLogModal(() => syncInputLock(), questTracker);
const chapterCard = new ChapterCard(() => syncInputLock());
/** `objective`: a part of a quest is done, seen by the tracker. */
const storyQueue: Array<StoryBeat | { kind: 'objective'; text: string }> = [];
/** The box on screen is a scene of the story. */
let inScene = false;
/** Phase 45: the cutscene on screen. `part`: walking in, talking, vanishing or the last words. */
let cutscene: { scene: Cutscene; part: 'walk' | 'talk' | 'vanish' | 'after' } | null = null;
/** My cutscene is over, but not everybody's: until then the server refuses to move anyone. */
let waitingScene = false;
/** Until when the "step done" card has the screen for itself. */
let stepDoneUntil = 0;

function storyBusy(): boolean {
  return storyQueue.length > 0 || inScene || inCutscene() || chapterCard.isOpen() || Date.now() < stepDoneUntil;
}

function toggleQuestLog(): void {
  if (questLogModal.isOpen()) {
    questLogModal.hide();
    return;
  }
  openQuestLog();
}

function openQuestLog(questId?: string): void {
  if (!currentRoom || gameCovered() || minimap.isBigMapOpen()) return;
  questLogModal.show(currentRoom, questId);
  syncInputLock();
}

window.addEventListener('keydown', (e) => {
  const key = e.key.toLowerCase();
  if ((key !== 'j' && key !== 'l' && key !== 'q' && key !== 'h' && key !== 'c') || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
  const t = e.target as HTMLElement | null;
  if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
  if (key === 'j') toggleQuestLog();
  else if (key === 'q') toggleCharacter();
  else if (key === 'h') toggleHelp();
  else if (key === 'c') toggleCombatMenu();
  // Phase 39: L shows and hides the quests over the map
  else if (currentRoom && !gameCovered()) questTracker.toggle();
});

function inCutscene(): boolean {
  return cutscene !== null || waitingScene;
}

/** Phase 45: somebody comes into the map, talks and goes away. The group stands still until everybody has seen it. */
function startCutscene(id: string): void {
  const scene = CUTSCENES.find((s) => s.id === id);
  if (!scene) return;
  cutscene = { scene, part: 'walk' };
  const talk = (): void => {
    if (!cutscene || cutscene.scene !== scene) return;
    cutscene.part = 'talk';
    dialogueBox.show(scene.lines);
    syncInputLock();
  };
  if (!overworldScene?.startScene(scene, talk)) talk();
}

/** The dialogue box closed: what comes after it in the cutscene. */
function nextCutscenePart(): void {
  if (!cutscene) return;
  const { scene, part } = cutscene;
  if (part === 'talk') {
    cutscene.part = 'vanish';
    const last = (): void => {
      if (!cutscene || cutscene.scene !== scene) return;
      cutscene.part = 'after';
      dialogueBox.show(scene.after);
      syncInputLock();
    };
    if (overworldScene) overworldScene.vanishActor(last);
    else last();
  } else if (part === 'after') endCutscene();
}

function endCutscene(): void {
  if (!cutscene) return;
  cutscene = null;
  overworldScene?.endScene();
  waitingScene = true;
  socket.emit('scene_done');
  // The server lets the group go by itself, even if its word gets lost
  window.setTimeout(() => releaseScene(), CUTSCENE_MAX_MS);
  syncInputLock();
}

function releaseScene(): void {
  waitingScene = false;
  syncInputLock();
}

/** A friend started a fight: what was left of the scene comes back after it. */
function pauseStory(): void {
  if (cutscene) {
    const { scene, part } = cutscene;
    const left = part === 'after' ? dialogueBox.rest() : [...(part === 'walk' ? scene.lines : part === 'talk' ? dialogueBox.rest() : []), ...scene.after];
    endCutscene();
    dialogueBox.hide();
    storyQueue.unshift({ kind: 'scene', lines: left });
  }
  chapterCard.hide();
  questLogModal.hide();
  if (!inScene || !dialogueBox.isOpen()) return;
  storyQueue.unshift({ kind: 'scene', lines: dialogueBox.rest() });
  dialogueBox.hide();
}

function resetStory(): void {
  storyQueue.length = 0;
  chapterCard.hide();
  const onScreen = inScene || cutscene !== null;
  cutscene = null;
  waitingScene = false;
  overworldScene?.endScene();
  if (onScreen) dialogueBox.hide();
  document.querySelector('.story-done')?.remove();
}

/** A step of the story, or a whole quest, is done. */
function showStepDone(text: string, gains = '', side = false): void {
  const next = currentRoom && !side ? storyNow(currentRoom) : null;
  const chapter = side ? undefined : STORY.find((c) => c.steps.some((step) => text.startsWith(step.text)));
  const over = side || (chapter !== undefined && chapter.id !== next?.chapter.id);
  if (over) showQuestToast('¡Misión completada!', chapter ? `Capítulo ${chapter.number} · ${chapter.title}` : text, gains, '', true);
  else showQuestToast('¡Objetivo completado!', text, gains, next ? `Siguiente: ${next.line}` : '');
}

/** Phase 39: big in the centre for a quest, smaller at the top for an objective. It never blocks the game. */
function showQuestToast(title: string, text: string, gains = '', next = '', big = false): void {
  document.querySelector('.story-done')?.remove();
  const el = document.createElement('div');
  el.className = `story-done${big ? ' big' : ''}`;
  el.setAttribute('role', 'status');
  const line = (cls: string, content: string): string => (content ? `<div class="${cls}">${escapeHtml(content)}</div>` : '');
  el.innerHTML = line('story-done-title', title) + line('story-done-text', text) + line('story-done-gains', gains) + line('story-done-next', next);
  document.body.appendChild(el);
  const ms = big || next ? STORY_DONE_MS : STORY_DONE_MS / 2;
  stepDoneUntil = Date.now() + ms / 2;
  window.setTimeout(() => el.remove(), ms);
}

// One thing at a time, and only when nothing else is on screen
window.setInterval(() => {
  if (gameCovered() || minimap.isBigMapOpen() || guideModal.isOpen() || subclassModal.isOpen() || Date.now() < stepDoneUntil) return;
  if (!storyQueue.length) {
    if (waitingLevelUps.length) showLevelUps();
    return;
  }
  const beat = storyQueue.shift()!;
  if (beat.kind === 'chapter') chapterCard.show(beat);
  else if (beat.kind === 'done') showStepDone(beat.text, myPlayerId ? beat.gains[myPlayerId] : undefined, beat.side);
  else if (beat.kind === 'cutscene') startCutscene(beat.id);
  else if (beat.kind === 'objective') showQuestToast('¡Objetivo completado!', beat.text);
  else {
    inScene = true;
    dialogueBox.show(beat.lines);
  }
  syncInputLock();
}, 250);

function maybeOfferSubclass(): void {
  if (!currentRoom || currentRoom.phase !== 'playing' || subclassModal.isOpen()) return;
  const me = currentRoom.players.find((p) => p.id === myPlayerId);
  if (!me || (me.level ?? 1) < SUBCLASS_MIN_LEVEL || me.subclass) return;
  subclassModal.show(me.race ?? 'Human');
}

/** Nothing over the map makes sense now: the minimap and the quest tracker hide. */
function mapHidden(): boolean {
  return gameCovered() || subclassModal.isOpen() || document.getElementById('keys-overlay') !== null;
}

/** A fight, an event or a window that covers the game is open. */
function gameCovered(): boolean {
  return (
    eventModal.isOpen() ||
    combatModal.isOpen() ||
    shopModal.isOpen() ||
    workshopModal.isOpen() ||
    tavernModal.isOpen() ||
    tutorialModal.isOpen() ||
    inventoryModal.isOpen() ||
    characterModal.isOpen() ||
    combatMenu.isOpen() ||
    chestModal.isOpen() ||
    levelUpBanner.isOpen() ||
    skillTreeModal.isOpen() ||
    talentModal.isOpen() ||
    minigameModal.isOpen() ||
    arenaModal.isOpen() ||
    progressModal.isOpen() ||
    secretQuestionModal.isOpen() ||
    secretPortalModal.isOpen() ||
    riskPassModal.isOpen() ||
    slotModal.isOpen() ||
    questBoardModal.isOpen() ||
    questLogModal.isOpen() ||
    chapterCard.isOpen() ||
    dialogueBox.isOpen() ||
    inCutscene() ||
    gmPanel.isOpen() ||
    helpModal.isOpen() ||
    currentRoom?.phase !== 'playing'
  );
}

function syncInputLock(): void {
  overworldScene?.setInputBlocked(gameCovered() || minimap.isBigMapOpen());
}

/** Phase 17: returns true when the move was sent (the scene then moves my player right away). */
function requestMove(dir: Direction, seq: number): boolean {
  if (gameCovered() || minimap.isBigMapOpen()) return false;
  // Without a connection the steps would pile up and be undone later: stand still
  if (!socket.connected) return false;
  socket.emit('player_move', { direction: dir, seq, regionId: currentRoom?.regionId });
  return true;
}

function showQualityControl(quality: GraphicsQuality): void {
  const slot = document.querySelector<HTMLElement>('#hud-quality-slot');
  if (slot) renderQualityControl(slot, quality, (q) => overworldScene?.setQuality(q));
}

function changeQuality(quality: GraphicsQuality): void {
  saveQuality(quality);
  showQualityControl(quality);
  overworldScene?.setQuality(quality);
}

/** Phase 34: the map goes slow on this computer. */
function lowerQuality(): void {
  const before = getSavedQuality();
  if (before === 'low' || !canLowerQuality()) return;
  changeQuality('low');
  showLowQualityToast(before, () => changeQuality(before));
}

function destroyPhaser(): void {
  minimap.unmount();
  questTracker.unmount();
  partyFrames.unmount();
  feed.clear();
  if (phaserGame) {
    phaserGame.destroy(true);
    phaserGame = null;
    overworldScene = null;
  }
}

function getTransportLabel(): string {
  const transportName = socket.io.engine?.transport?.name ?? 'conectando';
  return socket.connected ? `Conectado (${transportName})` : 'Reconectando...';
}

function renderGameShell(room: PublicRoomState): void {
  if (!document.querySelector('#game-shell')) {
    appEl.innerHTML = `
      <div id="game-shell" class="game-shell">
        <div class="topbar">
          <div class="topbar-left">
            <span class="topbar-title">${GAME_TITLE}</span>
            <button type="button" id="hud-copy-code-btn" class="badge topbar-code-btn" title="Copiar código de sala">
              Sala: <strong id="hud-room-code"></strong>
            </button>
            <span class="badge" id="hud-region-name"></span>
            <button type="button" class="badge gm-events-badge" id="hud-gm-events" hidden></button>
          </div>
          <div class="topbar-right">
            <button type="button" id="hud-char-btn" class="btn" title="Personaje (Q)">👤 Personaje</button>
            <button type="button" id="hud-progress-btn" class="btn btn-secondary">Guardar / Reiniciar</button>
            <button type="button" id="hud-keys-btn" class="btn btn-secondary">Llaves</button>
            <button type="button" id="hud-guide-btn" class="btn btn-secondary" title="Grimorio (G)">📖 Grimorio</button>
            <button type="button" id="hud-tutorial-btn" class="btn btn-secondary">Tutorial</button>
            <button type="button" id="hud-help-btn" class="btn btn-secondary" title="Ayuda (H)" aria-label="Ayuda (H)">?</button>
            <div id="hud-quality-slot"></div>
            <span class="badge" id="hud-net-status"></span>
            <button type="button" id="hud-leave-btn" class="btn btn-secondary">Salir</button>
          </div>
        </div>
        <div class="game-main">
          <div id="phaser-host" class="canvas-host"></div>
        </div>
      </div>
    `;

    // Phase 39: the rule of the map again (a phone has no tooltips)
    document.querySelector('#hud-region-name')?.addEventListener('click', () => {
      const map = currentRoom?.map;
      if (map) overworldScene?.showMapBanner(map);
    });

    document.querySelector('#hud-gm-events')?.addEventListener('click', () => {
      if (!currentRoom || gameCovered()) return;
      dialogueBox.show([{ speaker: 'Eventos', emoji: '✨', text: gmEventsText(currentRoom).replace(/\n/g, ' ') || 'No hay eventos.' }]);
      syncInputLock();
    });

    document.querySelector('#hud-copy-code-btn')?.addEventListener('click', async () => {
      if (!currentRoom) return;
      noteRoomCodeTap();
      try {
        await navigator.clipboard.writeText(currentRoom.code);
        const codeEl = document.querySelector('#hud-room-code');
        if (codeEl) {
          const original = currentRoom.code;
          codeEl.textContent = '¡Copiado!';
          window.setTimeout(() => {
            if (currentRoom?.code === original) {
              codeEl.textContent = original;
            }
          }, 1500);
        }
      } catch {
        // Ignore clipboard errors on restricted environments
      }
    });

    document.querySelector('#hud-char-btn')?.addEventListener('click', toggleCharacter);

    document.querySelector('#hud-help-btn')?.addEventListener('click', toggleHelp);

    document.querySelector('#hud-keys-btn')?.addEventListener('click', () => {
      if (!currentRoom) return;
      showKeysModal(currentRoom);
    });

    document.querySelector('#hud-progress-btn')?.addEventListener('click', () => {
      if (currentRoom && currentRoom.phase === 'playing') {
        progressModal.show(currentRoom, myPlayerId);
        syncInputLock();
      }
    });

    document.querySelector('#hud-tutorial-btn')?.addEventListener('click', () => {
      tutorialModal.show(myPlayer());
      syncInputLock();
    });

    document.querySelector('#hud-guide-btn')?.addEventListener('click', () => {
      guideModal.toggle(currentRoom, myPlayerId);
    });

    // Phase 11: first game starts with the practice fight
    if (!tutorialDone() && room.phase === 'playing') {
      tutorialModal.show(myPlayer(room));
    }

    document.querySelector('#hud-leave-btn')?.addEventListener('click', () => {
      clearSession();
      socket.emit('leave_room');
      eventModal.clearOutcome();
      eventModal.hide();
      combatModal.clearOutcome();
      combatModal.hide();
      destroyPhaser();
      currentRoom = null;
      myPlayerId = null;
      renderApp();
    });

    const host = document.querySelector<HTMLElement>('#phaser-host')!;
    minimap.mount(host);
    questTracker.mount(host);
    partyFrames.mount(host);
    const initialQuality = getSavedQuality();
    if (!phaserLoading) {
      phaserLoading = true;
      void import('./game/phaserGame').then(({ createPhaserGame }) => {
        phaserLoading = false;
        if (!currentRoom || !document.querySelector('#phaser-host')) return;
        const created = createPhaserGame(host, currentRoom, initialQuality);
        phaserGame = created.game;
        overworldScene = created.scene;
        overworldScene.setSlowHandler(lowerQuality);
        overworldScene.setTalkHandler((npcId) => socket.emit('talk_npc', { npcId }));
        overworldScene.setGatherHandler((nodeId) => socket.emit('gather_node', { nodeId }));
        if (myPlayerId) {
          overworldScene.configure(currentRoom, myPlayerId, requestMove);
        }
        syncInputLock();
      });
    }

    showQualityControl(initialQuality);
  }

  updateGameHud(room);
  maybeOfferSubclass();
  guideModal.update(room);
  checkHints(room);
  eventModal.render(room, myPlayerId);
  combatModal.render(room, myPlayerId);
  shopModal.render(room, myPlayerId);
  workshopModal.render(room, myPlayerId);
  tavernModal.render(room, myPlayerId);
  inventoryModal.render(room, myPlayerId);
  skillTreeModal.render(room, myPlayerId);
  talentModal.render(room, myPlayerId);
  characterModal.render(room, myPlayerId);
  combatMenu.render(room, myPlayerId);
  questLogModal.render(room);
  syncInputLock();
}

/** Phase 40: the buttons of the character screen (Q), when it is open. */
function updateMenuButtons(room: PublicRoomState): void {
  const bagBtn = document.querySelector<HTMLButtonElement>('#hud-bag-btn');
  if (bagBtn) {
    const me = room.players.find((p) => p.id === myPlayerId);
    const usedSlots = Object.values(me?.inventory ?? {}).filter((q) => q > 0).length;
    bagBtn.textContent = `Mochila (${usedSlots}/${MAX_INVENTORY_SLOTS})`;
    bagBtn.disabled = room.phase !== 'playing';
  }

  const skillsBtn = document.querySelector<HTMLButtonElement>('#hud-skills-btn');
  if (skillsBtn) {
    const me = room.players.find((p) => p.id === myPlayerId);
    const pts = me?.skillPoints ?? 0;
    skillsBtn.textContent = pts > 0 ? `Habilidades (${pts} pt${pts === 1 ? '' : 's'})` : 'Habilidades';
    skillsBtn.disabled = room.phase !== 'playing';
  }

  const combatBtn = document.querySelector<HTMLButtonElement>('#hud-combat-btn');
  if (combatBtn) {
    const me = room.players.find((p) => p.id === myPlayerId);
    combatBtn.textContent = `⚔️ Combate (C)${me && newActions(me).length > 0 ? ' · NUEVA' : ''}`;
    combatBtn.disabled = room.phase !== 'playing';
  }

  const talentsBtn = document.querySelector<HTMLButtonElement>('#hud-talents-btn');
  if (talentsBtn) {
    const pts = freeTalentPoints(room.players.find((p) => p.id === myPlayerId));
    talentsBtn.textContent = pts > 0 ? `Talentos (${pts} pt${pts === 1 ? '' : 's'})` : 'Talentos';
    talentsBtn.disabled = room.phase !== 'playing';
  }
}

let lastHudSignature = '';

function updateGameHud(room: PublicRoomState): void {
  const codeEl = document.querySelector('#hud-room-code');
  const regionEl = document.querySelector<HTMLElement>('#hud-region-name');
  const netEl = document.querySelector('#hud-net-status');
  const hudSignature = [
    room.code,
    room.regionId,
    room.phase,
    room.map.modifierLabel ?? '',
  ].join('|');

  if (netEl) netEl.textContent = getTransportLabel();
  updateGmBadge(room);
  gmPanel.updateRoom(room);
  updateMenuButtons(room);
  preloadFightScene(room.regionId);
  partyFrames.render(room, myPlayerId);
  const mine = room.players.find((p) => p.id === myPlayerId);
  const points = (mine?.skillPoints ?? 0) + freeTalentPoints(mine);
  const charBtn = document.querySelector<HTMLElement>('#hud-char-btn');
  if (charBtn) charBtn.textContent = points > 0 ? `👤 Personaje (${points} pt${points === 1 ? '' : 's'})` : '👤 Personaje (Q)';
  if (hudSignature === lastHudSignature && codeEl?.textContent) return;
  lastHudSignature = hudSignature;

  if (codeEl) codeEl.textContent = room.code;
  if (regionEl) {
    regionEl.title = room.map.modifierLabel ?? '';
    // Phase 6: world level range and skulls
    regionEl.textContent =
      room.map.tier && room.map.minLv && room.map.maxLv
        ? `${room.map.name} · ${worldLevelLabel(room.map.minLv, room.map.maxLv, room.map.tier)}`
        : room.map.name;
  }
}

let lastHintRegion: string | null = null;

/** Phase 11: one-time hints that come from the room state. */
function checkHints(room: PublicRoomState): void {
  const me = myPlayer(room);
  if (!me || tutorialModal.isOpen()) return;
  if (room.regionId !== lastHintRegion) {
    lastHintRegion = room.regionId;
    const info = REGION_INFO[room.regionId];
    const trait = REGION_TRAITS[room.regionId];
    if (info) {
      hintOnce(
        `map:${room.regionId}`,
        trait ? `${info.short}: ${trait.name}. Lee su regla en el Grimorio (G).` : `${info.short}. Mira el Grimorio (G) para saber más.`,
        '#hud-guide-btn'
      );
    }
  }
  if (DUNGEON_FLOORS[room.regionId]) {
    hintOnce('heat', 'Calor: sube al caminar. Baja con Agua fresca, cerca de una fuente o en Roca fría.');
  }
  if (room.npcs?.length) {
    hintOnce('villagers', 'Aldeanos: acércate y pulsa E o espacio, o tócalos, para hablar.');
  }
  if (room.patrols?.length) {
    hintOnce('patrols', 'Los enemigos del mapa te persiguen si te ven. Corre, o escóndete en la hierba alta.');
  }
  if (hasSky(room.map) && isTime('night', serverNow())) {
    hintOnce('night', 'Es de noche: hay luces, luciérnagas y eventos que de día no salen.');
  }
  if ((me.skillPoints ?? 0) > 0) {
    hintOnce('skill-points', 'Tienes puntos de habilidad. Gástalos en Personaje (Q), Habilidades.', '#hud-char-btn');
  }
  if (freeTalentPoints(me) > 0) {
    hintOnce('talent-points', 'Tienes puntos de talento. Aprende habilidades en Personaje (Q), Talentos.', '#hud-char-btn');
  }
  if (learnedActions(me).length > LOADOUT_MAX) {
    hintOnce('combat-menu', 'Pulsa C para elegir tus habilidades y tu sitio en el combate.', '#hud-char-btn');
  }
  if (usesMana(me)) {
    hintOnce('mana', 'Desde ahora tus habilidades gastan Maná. Atacar lo recarga.');
  }
  if (me.subclass && SUBCLASSES[me.subclass]) {
    hintOnce('subclass', `Subclase ${SUBCLASSES[me.subclass].name}: su efecto está en el Grimorio, sección Razas.`);
  }
  if (me.aprendiz) {
    hintOnce('aprendiz', 'Eres Aprendiz: ganas más EXP y pegas más fuerte hasta alcanzar al grupo.');
  }
  const owned = [
    ...Object.keys(me.inventory ?? {}).filter((id) => (me.inventory[id] ?? 0) > 0),
    ...wornIds(me),
  ];
  if (owned.some((id) => ITEMS_BY_ID[id]?.set)) {
    hintOnce('set-piece', 'Pieza de set: junta las 3 piezas del mismo set para ganar su bonus.');
  }
  if (owned.some((id) => ITEMS_BY_ID[id]?.rarity === 'maldita')) {
    hintOnce('cursed', 'Objeto maldito: muy fuerte pero con una pega. Lee su efecto antes de equiparlo.');
  }
  const combat = room.combat;
  if (!combat) return;
  if (room.phase === 'combat' && combat.mode === 'pve') {
    if ((me.level ?? 1) >= COMBAT_GROUP_UNLOCK.skills) {
      hintOnce('race-skill', `Habilidad de raza: ${RACE_SKILL[me.race ?? 'Human'].name}. La tienes en Habilidades.`);
    }
    const groupMax = Math.max(...room.players.map((p) => p.level ?? 1));
    if (room.players.length >= SUPPORT_MIN_PLAYERS && combatGroupUnlocked('team', me.level ?? 1, groupMax)) {
      hintOnce('apoyo', 'Fuera de tu turno, Equipo > Apoyo: Animar sube el daño, Cubrir baja el recibido.');
    }
  }
  if (combat.isBoss) {
    hintOnce('boss', 'Jefe: tiene una mecánica especial. Pulsa i para leerla en el Grimorio.', '#cc-info-btn');
  }
  if (combat.enemies.some((e) => e.elite && e.hp > 0)) {
    hintOnce('elite', 'Nombre dorado: es un élite con rasgos extra. Si lo vences, mejor botín.');
  }
  const statuses = [
    ...(combat.playerStatuses?.[me.id] ?? []),
    ...combat.enemies.flatMap((e) => e.statuses ?? []),
  ];
  if (statuses.some((st) => st.kind === 'burn' || st.kind === 'poison')) {
    hintOnce('dot', 'Quemadura y veneno quitan vida al empezar cada turno durante unos turnos.');
  }
  if (losesTurn(combat.playerStatuses?.[me.id])) {
    hintOnce('lost-turn', 'Aturdido o Congelado: pierdes tu próximo turno. Después no te pueden quitar otro seguido.');
  }
  if ((combat.duoBar ?? 0) >= DUO_BAR_MAX && combat.mode === 'pve' && room.players.length >= 2) {
    hintOnce('duo-full', '¡Barra Dúo llena! En Equipo, invita a un aliado a un ataque Dúo.');
  }
  if (combat.mode === 'pve' && room.players.some((p) => p.id !== me.id && p.hp <= 0)) {
    hintOnce('fallen-ally', 'Un aliado cayó. Usa Rescate en Equipo para levantarlo.');
  }
}

function renderApp(): void {
  if (
    currentRoom &&
    (currentRoom.phase === 'playing' ||
      currentRoom.phase === 'event' ||
      currentRoom.phase === 'combat')
  ) {
    renderGameShell(currentRoom);
    return;
  }

  // The map engine is big: it downloads while the group waits, so the game opens at once
  if (currentRoom) void import('./game/phaserGame').catch(() => undefined);

  eventModal.clearOutcome();
  eventModal.hide();
  combatModal.clearOutcome();
  combatModal.hide();
  shopModal.hide();
  workshopModal.hide();
  tavernModal.hide();
  combatMenu.hide();
  characterModal.hide();
  inventoryModal.hide();
  chestModal.hide();
  skillTreeModal.hide();
  talentModal.hide();
  minigameModal.hide();
  arenaModal.hide();
  progressModal.hide();
  secretQuestionModal.hide();
  secretPortalModal.hide();
  riskPassModal.hide();
  slotModal.hide();
  questBoardModal.hide();
  questLogModal.hide();
  helpModal.hide();
  resetStory();
  destroyPhaser();
  lobbyUI.render(currentRoom, myPlayerId, lastError);
}

// Socket lifecycle
socket.on('connect', () => {
  const saved = loadSavedSession();
  if (saved) {
    socket.emit('reconnect_room', {
      roomCode: saved.roomCode,
      playerToken: saved.playerToken,
    });
  }
  if (
    currentRoom &&
    (currentRoom.phase === 'playing' ||
      currentRoom.phase === 'event' ||
      currentRoom.phase === 'combat')
  ) {
    updateGameHud(currentRoom);
  }
});

socket.on('disconnect', () => {
  if (
    currentRoom &&
    (currentRoom.phase === 'playing' ||
      currentRoom.phase === 'event' ||
      currentRoom.phase === 'combat')
  ) {
    updateGameHud(currentRoom);
  }
});

/** Phase 28: the inside of a house belongs to the map outside (quest, boss, levels). */
function noteInterior(room: PublicRoomState): PublicRoomState {
  noteServerTime(room.serverNow);
  if (room.map.interior && room.map.parentRegionId) registerInterior(room.map.id, room.map.parentRegionId);
  return room;
}

socket.on('combos', (list) => setCombos(list));

socket.on('room_joined', (payload) => {
  lastError = null;
  currentRoom = noteInterior(payload.room);
  myPlayerId = payload.playerId;
  saveSession({
    roomCode: payload.room.code,
    playerId: payload.playerId,
    playerToken: payload.playerToken,
  });
  // Steps sent on the old connection never get their answer
  overworldScene?.forgetSteps();
  renderApp();
  if (overworldScene && myPlayerId) {
    overworldScene.configure(payload.room, myPlayerId, requestMove);
  }
  syncInputLock();
});

socket.on('room_state', (room) => {
  // Phase 34: the decorations only change with the switches of the map (braziers). The same list keeps what was worked out from it.
  const before = currentRoom?.map;
  if (before?.id === room.map.id && before.switchKey === room.map.switchKey && before.decor?.length === room.map.decor?.length) room.map.decor = before.decor;
  currentRoom = noteInterior(room);
  renderApp();
  if (slotModal.isOpen()) slotModal.updateRoom(room);
  if (overworldScene && myPlayerId) {
    overworldScene.configure(room, myPlayerId, requestMove);
  }
  syncInputLock();
});

socket.on('heat_changed', (players) => {
  if (!currentRoom) return;
  for (const { id, heat, hp, warn, lava } of players) {
    const p = currentRoom.players.find((x) => x.id === id);
    if (!p) continue;
    p.heat = heat;
    p.hp = hp;
    if (lava) overworldScene?.showLavaBurn(lava.x, lava.y, lava.damage);
    if (!warn) continue;
    if (id !== myPlayerId) continue;
    feed.add('warn', warn);
    overworldScene?.showMapBubble(p.x, p.y, warn);
  }
  updateGameHud(currentRoom);
});

socket.on('move_ack', ({ seq, at }) => {
  const me = currentRoom?.players.find((p) => p.id === myPlayerId);
  // After a trip the new map comes with its own positions
  const here = at && at.regionId === currentRoom?.regionId ? at : undefined;
  if (me && here) {
    me.x = here.x;
    me.y = here.y;
    if (currentRoom?.map.tiles[here.y]?.[here.x] === 'spring') hintOnce('fountain', `Fuente: cura al grupo un ${Math.round(SPRING_HEAL_PCT * 100)}% de su vida. Luego tarda en volver.`);
  }
  overworldScene?.confirmStep(seq, here);
});

socket.on('player_moved', ({ playerId, x, y, regionId }) => {
  if (!currentRoom) return;
  const target = currentRoom.players.find((p) => p.id === playerId);
  if (target) {
    target.x = x;
    target.y = y;
    target.regionId = regionId;
  }
  overworldScene?.movePlayerSprite(playerId, x, y);
  minimap.playerMoved(regionId, x, y);
});

socket.on('roaming_moved', (monsters) => {
  if (!currentRoom) return;
  currentRoom.roamingMonsters = monsters;
  overworldScene?.syncRoamingMonsters(monsters);
});

socket.on('patrols_moved', ({ regionId, patrols }) => {
  if (currentRoom?.regionId !== regionId) return;
  const moved = new Set(patrols.map((p) => p.id));
  currentRoom.patrols = [...(currentRoom.patrols ?? []).filter((p) => !moved.has(p.id)), ...patrols];
  overworldScene?.movePatrols(regionId, patrols);
});

socket.on('npcs_moved', ({ regionId, npcs }) => {
  if (currentRoom?.regionId !== regionId) return;
  currentRoom.npcs = npcs;
  overworldScene?.moveNpcs(regionId, npcs);
  minimap.npcsMoved();
});

socket.on('npc_dialogue', (payload) => {
  if (!currentRoom || currentRoom.phase !== 'playing' || gameCovered()) return;
  dialogueBox.show(payload.lines, { picture: { speaker: payload.name, pic: payload.pic }, action: npcAction(payload) });
  syncInputLock();
});

socket.on('scene_over', releaseScene);
socket.on('story_beats', ({ beats }) => {
  storyQueue.push(...beats);
});

socket.on('party_teleported', (payload) => {
  currentRoom = noteInterior(payload.room);
  renderApp();
  if (overworldScene && myPlayerId) {
    overworldScene.configure(payload.room, myPlayerId, requestMove);
    if (payload.room.map.id === 'nave-rota') {
      overworldScene.showRegionBanner('Nave Rota', 'soon...');
    } else {
      overworldScene.showMapBanner(payload.room.map);
    }
  }
  syncInputLock();
});

socket.on('event_started', (payload) => {
  currentRoom = payload.room;
  hintOnce('event', 'Evento: cada jugador vota una opción. Gana la más votada.');
  eventModal.clearOutcome();
  renderApp();
  if (overworldScene && myPlayerId) {
    overworldScene.configure(payload.room, myPlayerId, requestMove);
  }
  syncInputLock();
});

socket.on('event_updated', ({ activeEvent }) => {
  if (!currentRoom) return;
  currentRoom.activeEvent = activeEvent;
  eventModal.render(currentRoom, myPlayerId);
  syncInputLock();
});

socket.on('event_resolved', (payload) => {
  currentRoom = payload.room;
  eventModal.setOutcome(payload);
  renderApp();
  if (overworldScene && myPlayerId) {
    overworldScene.configure(payload.room, myPlayerId, requestMove);
  }
  syncInputLock();
});

socket.on('combat_started', ({ room }) => {
  currentRoom = room;
  pauseStory();
  helpModal.hide();
  combatModal.clearOutcome();
  levelUpBanner.dismiss();
  renderApp();
  if (overworldScene && myPlayerId) {
    overworldScene.configure(room, myPlayerId, requestMove);
  }
  syncInputLock();
});

socket.on('combat_updated', ({ room }) => {
  currentRoom = room;
  renderApp();
  if (overworldScene && myPlayerId) {
    overworldScene.configure(room, myPlayerId, requestMove);
  }
  syncInputLock();
});

socket.on('enemy_telegraph', ({ enemyName, targetPlayerId, targetPlayerName, windowMs, heavy, area, note, speed, elfDodge }) => {
  combatModal.showDodgePrompt(enemyName, targetPlayerId, targetPlayerName, windowMs, Boolean(heavy), Boolean(area), note ?? '', speed ?? 1, Boolean(elfDodge));
});

// Phase 8: "X te regaló Y" card with an Equipar button
socket.on('gift_received', (gift) => {
  showGiftCard(gift);
});

socket.on('combat_ended', (payload) => {
  currentRoom = payload.room;
  if (myPlayerId && (payload.lootByPlayer?.[myPlayerId]?.length ?? 0) > 0) {
    hintOnce('item-drop', 'Nuevo objeto en tu mochila. Ábrela para equiparlo.', '#hud-bag-btn');
  }
  combatModal.setOutcome(payload);
  window.setTimeout(showLevelUps, combatModal.bossBannerLeft());
  renderApp();
  if (overworldScene && myPlayerId) {
    overworldScene.configure(payload.room, myPlayerId, requestMove);
  }
  syncInputLock();
});

// Phase 20: my level-up, after the "boss has fallen" banner
socket.on('level_up', (payload) => {
  waitingLevelUps.push(payload);
  window.setTimeout(showLevelUps, combatModal.bossBannerLeft());
});

socket.on('tavern_result', (payload) => {
  currentRoom = payload.room;
  tavernModal.setResult(payload, myPlayerId);
  updateGameHud(payload.room);
});

socket.on('chest_opened', (payload) => {
  currentRoom = payload.room;
  updateGameHud(payload.room);
  inventoryModal.render(payload.room, myPlayerId);
  if (payload.playerId === myPlayerId) {
    hintOnce('chest', 'Cofre: botín al azar. Se vuelve a llenar al cabo de un rato.');
    chestModal.show({
      rarity: payload.rarity,
      gold: payload.gold,
      xp: payload.xp,
      itemId: payload.itemId,
      itemName: payload.itemName,
      inventoryFull: payload.inventoryFull,
      craft: payload.craft,
    }, myPlayer(payload.room));
    syncInputLock();
  }
});

socket.on('blue_creature_moved', (creature) => {
  if (!currentRoom) return;
  currentRoom.blueCreature = creature;
  overworldScene?.syncBlueCreature(creature);
});

socket.on('open_secret_question', (payload) => {
  if (currentRoom && currentRoom.phase === 'playing') {
    secretQuestionModal.show(payload);
    syncInputLock();
  }
});

socket.on('secret_question_result', (payload) => {
  secretQuestionModal.setResult(payload);
});

socket.on('map_dialogue', ({ lines }) => {
  if (!currentRoom || currentRoom.phase !== 'playing') return;
  dialogueBox.show(lines);
  syncInputLock();
});

socket.on('portal_hint', ({ x, y, message }) => {
  overworldScene?.showMapBubble(x, y, message);
});

socket.on('open_quest_board', (payload) => {
  if (currentRoom && currentRoom.phase === 'playing') {
    questBoardModal.show(payload);
    hintOnce('quest-board', 'Tablón: cumple el encargo para abrir el portal de este camino.');
    syncInputLock();
  }
});

socket.on('open_slot', () => {
  if (currentRoom && currentRoom.phase === 'playing') {
    slotModal.show(currentRoom, myPlayerId);
    hintOnce('slot', 'Slot machine: retén rodillos y vuelve a girar. El Bote es de todo el grupo.');
    syncInputLock();
  }
});

socket.on('slot_result', (payload) => {
  currentRoom = payload.room;
  slotModal.play(payload);
  updateGameHud(payload.room);
});

socket.on('slot_item_result', (payload) => {
  currentRoom = payload.room;
  slotModal.itemResolved(payload.summary, payload.room);
  updateGameHud(payload.room);
});

socket.on('open_risk_pass', (prompt) => {
  if (currentRoom && currentRoom.phase === 'playing') {
    riskPassModal.show(prompt);
    syncInputLock();
  }
});

socket.on('open_secret_portal_reqs', (reqs) => {
  if (currentRoom && currentRoom.phase === 'playing') {
    secretPortalModal.show(reqs);
    syncInputLock();
  }
});

socket.on('save_code_generated', ({ saveCode }) => {
  progressModal.setGeneratedCode(saveCode, currentRoom, myPlayerId);
});

socket.on('open_shop', () => {
  if (currentRoom && currentRoom.phase === 'playing') {
    shopModal.show(currentRoom, myPlayerId);
    hintOnce('shop', 'Tienda: compra pociones y vende equipo. Para mejorarlo, habla con Bruno en la Herrería.');
    syncInputLock();
  }
});

socket.on('open_minigame', ({ game }) => {
  if (currentRoom && currentRoom.phase === 'playing') {
    if (game === 'arena') {
      arenaModal.show('normal');
    } else {
      minigameModal.show(game);
    }
    syncInputLock();
  }
});

socket.on('room_error', ({ message, code }) => {
  if (code === 'RECONNECT_FAILED') {
    clearSession();
    return;
  }
  if (currentRoom && currentRoom.phase !== 'lobby') {
    feed.add('warn', message);
    return;
  }
  lastError = message;
  renderApp();
});

function showGiftCard(gift: GiftReceivedPayload): void {
  document.querySelector('.gift-card')?.remove();
  const def = gift.itemId ? ITEMS_BY_ID[gift.itemId] : undefined;
  // A cursed item is equipped from the bag (it asks for confirmation there)
  const canEquip = Boolean(def && isGear(def) && def.rarity !== 'maldita');
  const what = gift.gold
    ? `${gift.gold} de oro`
    : `${(gift.qty ?? 1) > 1 ? `${gift.qty}x ` : ''}${gift.itemName ?? gift.itemId ?? ''}`;
  const el = document.createElement('div');
  el.className = 'gift-card';
  el.innerHTML = `
    <div class="gift-card-title">🎁 ${escapeHtml(gift.fromName)} te regaló ${gift.itemId ? `${itemHtml(gift.itemId)} ` : ''}${escapeHtml(what)}</div>
    ${def ? `<div class="gift-card-sub" style="color:${RARITY_COLORS[def.rarity]}">${RARITY_LABELS[def.rarity]}</div>` : ''}
    <div class="gift-card-actions">
      ${canEquip ? '<button type="button" class="btn btn-sm" data-gift="equip">Equipar</button>' : ''}
      <button type="button" class="btn btn-sm btn-secondary" data-gift="close">${canEquip ? 'Luego' : 'Genial'}</button>
    </div>
  `;
  document.body.appendChild(el);
  const timer = window.setTimeout(() => el.remove(), 12000);
  el.querySelector('[data-gift="equip"]')?.addEventListener('click', () => {
    if (gift.itemId) socket.emit('equip_item', { itemId: gift.itemId });
    window.clearTimeout(timer);
    el.remove();
  });
  el.querySelector('[data-gift="close"]')?.addEventListener('click', () => {
    window.clearTimeout(timer);
    el.remove();
  });
}

socket.on('node_gathered', ({ regionId, nodeId, playerId, material, amount }) => {
  overworldScene?.nodeGathered(regionId, nodeId, playerId, material, amount);
});

socket.on('workshop_result', (result) => {
  workshopModal.setResult(result);
});

socket.on('system_notice', ({ kind, message }) => feed.add(kind, message));

renderApp();
