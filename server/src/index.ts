import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import cors from 'cors';
import express from 'express';
import { Server } from 'socket.io';
import {
  DUO_PROMPT_MS,
  NPC_STEP_MS,
  PATROL_TICK_MS,
  ROAMING_STEP_MS,
  BLUE_CREATURE_STEP_MS,
  ENEMY_CHAIN_SPEED,
  ELF_DODGE_WINDOW_MULT,
  RACES,
  GM_ANNOUNCE_MAX,
  GM_ELITE_PCT_MAX,
  ART_SHEETS,
  SCENE_ART,
  SCENE_HEIGHT,
  SCENE_WIDTH,
  GM_INVASION_MAX,
  GM_TREASURE_MAX,
  GM_MAX_TRIES,
  GM_TRY_WINDOW_MS,
  type SubclassId,
  type ClientToServerEvents,
  type EventOutcomePayload,
  type ServerToClientEvents,
} from '@tbd/shared';
import { RoomManager } from './roomManager.js';
import { editorSnapshot } from './worldMap.js';
import { loadSchedule } from './gmSchedule.js';
import type { DmEvent } from './aiDm.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const PORT = Number(process.env.PORT ?? 3001);
const DATA_DIR = path.resolve(__dirname, '../data');

const app = express();
app.use(cors());
app.use(express.json());

app.get('/health', (_req, res) => {
  res.json({ ok: true });
});

// Map editor (password from the EDITOR_PASSWORD environment variable; off when it is missing)
const EDITOR_FILE = path.resolve(__dirname, '../editor/editor.html');
const sha = (s: string): Buffer => crypto.createHash('sha256').update(s).digest();
const editorAuth: express.RequestHandler = (req, res, next) => {
  const password = process.env.EDITOR_PASSWORD;
  if (!password) {
    res.status(404).send('Editor desactivado: añade EDITOR_PASSWORD en las variables de entorno de Render.');
    return;
  }
  res.set('Cache-Control', 'no-store');
  const header = req.headers.authorization ?? '';
  if (header.startsWith('Basic ')) {
    const decoded = Buffer.from(header.slice(6), 'base64').toString('utf8');
    const given = decoded.slice(decoded.indexOf(':') + 1);
    if (crypto.timingSafeEqual(sha(given), sha(password))) {
      next();
      return;
    }
  }
  // Slow down guessing
  setTimeout(() => {
    res.set('WWW-Authenticate', 'Basic realm="Editor de mapas", charset="UTF-8"');
    res.status(401).send('Contraseña necesaria.');
  }, 800);
};
app.get('/editor', editorAuth, (_req, res) => {
  res.sendFile(EDITOR_FILE);
});
// Phase 27: the list and the drawings of the decorations (and, Phase 30, the ground) are the same files the game uses
for (const file of ['decor.js', 'decorDraw.js', 'groundBlend.js', 'palettes.js']) {
  app.get(`/editor/${file}`, editorAuth, (_req, res) => {
    res.sendFile(path.resolve(__dirname, '../../shared/dist', file));
  });
}
app.get('/editor/api/maps', editorAuth, (_req, res) => {
  // Phase 19: the timed events the server is using now, for the "Eventos programados" tab
  res.json({
    ...editorSnapshot(),
    // Phase 25B: sheets of the "Arte" tab
    artSheets: ART_SHEETS,
    scenes: SCENE_ART,
    sceneSize: { w: SCENE_WIDTH, h: SCENE_HEIGHT },
    schedule: loadSchedule(),
    scheduleLimits: { invasionMax: GM_INVASION_MAX, elitePctMax: GM_ELITE_PCT_MAX, treasureMax: GM_TREASURE_MAX },
  });
});

const clientDistPath = path.resolve(__dirname, '../../client/dist');
if (fs.existsSync(clientDistPath)) {
  app.use(express.static(clientDistPath));
  // Phase 25: a missing picture is a 404, not the game page (the client then shows the emoji)
  app.use('/art', (_req, res) => {
    res.status(404).end();
  });
  app.get('*', (_req, res) => {
    res.sendFile(path.join(clientDistPath, 'index.html'));
  });
}

const server = http.createServer(app);

const io = new Server<ClientToServerEvents, ServerToClientEvents>(server, {
  cors: {
    origin: true,
    methods: ['GET', 'POST'],
  },
  transports: ['polling', 'websocket'],
  allowUpgrades: true,
  pingTimeout: 45_000,
  pingInterval: 20_000,
});

const roomManager = new RoomManager(DATA_DIR);
/** Phase 19: sockets that typed the GM password (until they disconnect) and their wrong tries. */
const gmSockets = new Set<string>();
const gmTries = new Map<string, number[]>();
const enemyTurnTimers = new Map<string, NodeJS.Timeout>();

/** Phase 22: the skill choice ends by itself after 10 s (one timer per fight). */
const prepTimers = new Set<string>();
function schedulePrepEnd(roomCode: string): boolean {
  const prep = roomManager.prepLeft(roomCode);
  if (!prep) return false;
  if (!prepTimers.has(prep.combatId)) {
    prepTimers.add(prep.combatId);
    setTimeout(() => {
      prepTimers.delete(prep.combatId);
      const room = roomManager.endPrep(roomCode, prep.combatId);
      if (!room) return;
      io.to(roomCode).emit('room_state', roomManager.toPublicRoom(room));
      scheduleEnemyTurnIfNeeded(roomCode);
    }, prep.ms + 300);
  }
  return true;
}

function scheduleEnemyTurnIfNeeded(roomCode: string, chained = false): void {
  if (schedulePrepEnd(roomCode)) return;
  if (!roomManager.isEnemyTurnActive(roomCode)) return;
  if (enemyTurnTimers.has(roomCode)) return;

  // Phase 8: 1.5x faster enemy animations when 2+ enemies act in a row
  const fast = chained || roomManager.enemyRunLength(roomCode) >= 2;
  const speed = fast ? ENEMY_CHAIN_SPEED : 1;
  const telegraph = roomManager.prepareEnemyTelegraph(roomCode);
  if (telegraph) {
    io.to(roomCode).emit('enemy_telegraph', {
      ...telegraph,
      windowMs: Math.round((1700 * (telegraph.elfDodge ? ELF_DODGE_WINDOW_MULT : 1)) / speed),
      ...(fast ? { speed } : {}),
    });
  }

  const timer = setTimeout(() => {
    enemyTurnTimers.delete(roomCode);
    const outcome = roomManager.executeEnemyTurn(roomCode);
    if (!outcome) {
      scheduleEnemyTurnIfNeeded(roomCode, true);
      return;
    }

    if (outcome.type === 'ended') {
      io.to(roomCode).emit('combat_ended', outcome.outcome);
      io.to(roomCode).emit('system_notice', { message: outcome.outcome.summary });
      return;
    }

    io.to(roomCode).emit('combat_updated', {
      room: roomManager.toPublicRoom(outcome.room),
      roll: outcome.roll,
    });
    scheduleEnemyTurnIfNeeded(roomCode, true);
  }, Math.round((1850 + (telegraph?.elfDodge ? 1700 * (ELF_DODGE_WINDOW_MULT - 1) : 0)) / speed));

  enemyTurnTimers.set(roomCode, timer);
}

/** Phase 29: a visible enemy and a player met. */
function startPatrolFight(roomCode: string, patrolId: string, message: (leader: string) => string): void {
  const fight = roomManager.startPatrolFight(roomCode, patrolId);
  if (!fight) return;
  io.to(roomCode).emit('combat_started', { room: roomManager.toPublicRoom(fight.room) });
  io.to(roomCode).emit('system_notice', { message: message(fight.leader) });
  scheduleEnemyTurnIfNeeded(roomCode);
}

type StepResult =
  | { type: 'ended'; outcome: import('@tbd/shared').CombatEndedPayload }
  | { type: 'updated'; room: Parameters<RoomManager['toPublicRoom']>[0]; roll: import('@tbd/shared').DiceRollBreakdown }
  | { room: Parameters<RoomManager['toPublicRoom']>[0]; declined: true };

/** Phase 8: send the result of a Dúo/Trío answer or expiry. */
function emitStepResult(result: StepResult): void {
  if ('declined' in result) {
    io.to(result.room.code).emit('room_state', roomManager.toPublicRoom(result.room));
    return;
  }
  if (result.type === 'ended') {
    const roomCode = result.outcome.room.code;
    const t = enemyTurnTimers.get(roomCode);
    if (t) {
      clearTimeout(t);
      enemyTurnTimers.delete(roomCode);
    }
    io.to(roomCode).emit('combat_ended', result.outcome);
    io.to(roomCode).emit('system_notice', { message: result.outcome.summary });
    return;
  }
  const publicRoom = roomManager.toPublicRoom(result.room);
  io.to(publicRoom.code).emit('combat_updated', { room: publicRoom, roll: result.roll });
  scheduleEnemyTurnIfNeeded(publicRoom.code);
}

/** Phase 8: sockets of one player (for the gift card). */
function emitToPlayer<E extends keyof import('@tbd/shared').ServerToClientEvents>(
  roomCode: string,
  playerId: string,
  event: E,
  ...args: Parameters<import('@tbd/shared').ServerToClientEvents[E]>
): void {
  for (const id of io.sockets.adapter.rooms.get(roomCode) ?? []) {
    if (roomManager.getBinding(id)?.playerId === playerId) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (io.to(id).emit as any)(event, ...args);
    }
  }
}

/** Phase 35: Calor of the players whose number changed. */
function sendHeat(): void {
  for (const { code, players } of roomManager.drainHeat()) io.to(code).emit('heat_changed', players);
}

/** Phase 31: chapter cards, scenes and finished steps of the main story. */
function sendStory(): void {
  for (const { code, beats } of roomManager.tickStory()) {
    const room = roomManager.getRoom(code);
    if (!room) continue;
    io.to(code).emit('room_state', roomManager.toPublicRoom(room));
    io.to(code).emit('story_beats', { beats });
  }
}

// Phase 8: room messages ("¡X ha alcanzado al grupo!")
setInterval(() => {
  sendStory();
  for (const n of roomManager.drainRoomNotices()) {
    io.to(n.code).emit('system_notice', { message: n.message });
  }
  // Phase 21B: an old save was rebalanced (told once, when the player can read it)
  for (const n of roomManager.drainRebalanceNotices()) {
    emitToPlayer(n.code, n.playerId, 'map_dialogue', { x: 0, y: 0, lines: [{ speaker: 'Rebalanceo', emoji: '⚖️', text: n.text }] });
  }
  // Phase 20: level-up banner for the player, a line for the whole group
  for (const up of roomManager.drainLevelUps()) {
    emitToPlayer(up.code, up.playerId, 'level_up', up.payload);
    const { toLevel, title, milestones } = up.payload;
    const chest = milestones.map((m) => ` Cofre de nivel ${m.level}: +${m.gold} oro${m.itemName ? ` y ${m.itemName}${m.soldFor ? ` (mochila llena: vendido por ${m.soldFor})` : ''}` : ''}.`).join('');
    io.to(up.code).emit('system_notice', {
      message: `¡${up.playerName} sube a nivel ${toLevel}!${title ? ` Nuevo título: ${title}.` : ''}${chest}`,
    });
  }
}, 500);

/** Phase 10: pay a pending slot spin (close, leave, disconnect) and sell a waiting item. */
function flushSlot(socketId: string): void {
  const out = roomManager.flushSlot(socketId);
  if (!out) return;
  if (out.spin) {
    emitToPlayer(out.roomCode, out.playerId, 'slot_result', out.spin);
  }
  const room = roomManager.getRoom(out.roomCode);
  if (!room) return;
  const pub = roomManager.toPublicRoom(room);
  if (out.itemSummary) {
    emitToPlayer(out.roomCode, out.playerId, 'slot_item_result', { summary: out.itemSummary, room: pub });
  }
  io.to(out.roomCode).emit('room_state', pub);
}

roomManager.onSlotAutoPaid = (roomCode, playerId, payload) => {
  emitToPlayer(roomCode, playerId, 'slot_result', payload);
  io.to(roomCode).emit('room_state', payload.room);
};

function emitEventResolved(roomCode: string, outcome: EventOutcomePayload): void {
  io.to(roomCode).emit('event_resolved', outcome);
  io.to(roomCode).emit('system_notice', {
    message: `Evento resuelto (${outcome.eventTitle}): "${outcome.winningChoiceLabel}" — ${outcome.effects.summary}.`,
  });
}

async function triggerAndBroadcastEvent(params: {
  roomCode: string;
  triggeredByName: string;
  triggerType: 'event' | 'portal';
  tileX?: number;
  tileY?: number;
  triggerContext?: string;
  fixedEvent?: DmEvent;
}): Promise<void> {
  try {
    io.to(params.roomCode).emit('system_notice', {
      message: 'El Dungeon Master está narrando el encuentro...',
    });
    const triggered = await roomManager.triggerEventForRoom(params);
    if (!triggered) return;

    const publicRoom = roomManager.toPublicRoom(triggered.room);
    if (!publicRoom.activeEvent) return;

    io.to(publicRoom.code).emit('event_started', { room: publicRoom });
    io.to(publicRoom.code).emit('system_notice', {
      message: `${params.triggeredByName} activó un evento: "${publicRoom.activeEvent.title}".`,
    });
  } catch (err) {
    console.error('[server] Failed to trigger room event:', err);
  }
}

io.on('connection', (socket) => {
  socket.on('create_room', (payload) => {
    const result = roomManager.createRoom(socket.id, payload.playerName, payload.race);
    if ('error' in result) {
      socket.emit('room_error', { message: result.error });
      return;
    }

    const { room, player } = result;
    socket.join(room.code);
    socket.emit('room_joined', {
      room: roomManager.toPublicRoom(room),
      playerId: player.id,
      playerToken: player.token,
    });
  });

  socket.on('join_room', (payload) => {
    const result = roomManager.joinRoom(
      socket.id,
      payload.roomCode,
      payload.playerName,
      payload.race,
      payload.playerToken
    );
    if ('error' in result) {
      socket.emit('room_error', { message: result.error });
      return;
    }

    const { room, player, reconnected } = result;
    const classNameEs = RACES[player.race ?? 'Human'].name;
    socket.join(room.code);
    socket.emit('room_joined', {
      room: roomManager.toPublicRoom(room),
      playerId: player.id,
      playerToken: player.token,
    });
    socket.to(room.code).emit('room_state', roomManager.toPublicRoom(room));
    socket.to(room.code).emit('system_notice', {
      message: reconnected
        ? `${player.name} se ha reconectado al grupo.`
        : `${player.name} (${classNameEs}) se unió al grupo.`,
    });
  });

  socket.on('reconnect_room', (payload) => {
    const result = roomManager.reconnectRoom(socket.id, payload.roomCode, payload.playerToken);
    if ('error' in result) {
      socket.emit('room_error', { message: result.error, code: 'RECONNECT_FAILED' });
      return;
    }

    const { room, player } = result;
    socket.join(room.code);
    socket.emit('room_joined', {
      room: roomManager.toPublicRoom(room),
      playerId: player.id,
      playerToken: player.token,
    });
    socket.to(room.code).emit('room_state', roomManager.toPublicRoom(room));
    socket.to(room.code).emit('system_notice', {
      message: `${player.name} se ha reconectado.`,
    });
    scheduleEnemyTurnIfNeeded(room.code);
  });

  socket.on('start_game', () => {
    const result = roomManager.startGame(socket.id);
    if ('error' in result) {
      socket.emit('room_error', { message: result.error });
      return;
    }

    const { room } = result;
    const publicRoom = roomManager.toPublicRoom(room);
    io.to(room.code).emit('room_state', publicRoom);
    io.to(room.code).emit('system_notice', {
      message: `¡Comienza la aventura en ${publicRoom.map.name}! Muévete con WASD o las flechas.`,
    });
    // Pre-warm AI DM cache in background so the next event opens instantly
    void import('./aiDm.js').then(({ generateEventForParty }) =>
      generateEventForParty({
        regionId: publicRoom.map.id,
        regionName: publicRoom.map.name,
        regionSubtitle: publicRoom.map.subtitle,
        party: publicRoom.players.map((p) => ({
          name: p.name,
          playerClass: p.playerClass,
          hp: p.hp,
          maxHp: p.maxHp,
        })),
      })
    );
  });

  socket.on('player_move', (payload) => {
    const outcome = roomManager.movePlayer(socket.id, payload.direction, payload.regionId);
    // Always answered and always first: the client counts on it to know which steps are done
    if (typeof payload.seq === 'number') socket.emit('move_ack', { seq: payload.seq, at: roomManager.positionOf(socket.id) });
    if (!outcome) return;

    sendHeat();

    // Phase 28: a villager is in the way: move_ack already said where the player still is
    if (outcome.type === 'npc_blocked') return;

    if (outcome.type === 'portal_blocked') {
      const { id, x, y, regionId } = outcome.player;
      io.to(outcome.room.code).emit('player_moved', { playerId: id, x, y, regionId });
      socket.emit('portal_hint', {
        x: outcome.tileX,
        y: outcome.tileY,
        message: outcome.bubble,
      });
      return;
    }

    if (outcome.type === 'teleported') {
      const publicRoom = roomManager.toPublicRoom(outcome.room);
      io.to(outcome.room.code).emit('party_teleported', {
        room: publicRoom,
        fromRegionName: outcome.fromRegionName,
        toRegionName: outcome.toRegionName,
        triggeredByName: outcome.triggeredByName,
      });
      io.to(outcome.room.code).emit('system_notice', {
        message: outcome.entered
          ? `${outcome.triggeredByName} abrió la puerta: el grupo entra en ${outcome.toRegionName}.`
          : outcome.left
            ? `El grupo sale a ${outcome.toRegionName}.`
            : `${outcome.triggeredByName} activó un portal: el grupo viajó a ${outcome.toRegionName}.`,
      });
      return;
    }

    io.to(outcome.room.code).emit('player_moved', {
      playerId: outcome.player.id,
      x: outcome.player.x,
      y: outcome.player.y,
      regionId: outcome.player.regionId,
    });

    if (outcome.mapNotice || outcome.stateChanged) {
      io.to(outcome.room.code).emit('room_state', roomManager.toPublicRoom(outcome.room));
    }
    if (outcome.mapNotice) {
      io.to(outcome.room.code).emit('system_notice', { message: outcome.mapNotice });
    }
    // Phase 18: signs, NPCs and trigger texts talk to the player who stepped on them
    if (outcome.dialogue?.length) {
      socket.emit('map_dialogue', { x: outcome.tileX, y: outcome.tileY, lines: outcome.dialogue });
    }

    if (outcome.openedChest) {
      const publicRoom = roomManager.toPublicRoom(outcome.room);
      io.to(publicRoom.code).emit('chest_opened', {
        ...outcome.openedChest,
        room: publicRoom,
      });
      const itemPart = outcome.openedChest.itemName
        ? outcome.openedChest.inventoryFull
          ? ` (Mochila llena: no pudo guardar ${outcome.openedChest.itemName})`
          : ` y obtuvo ${outcome.openedChest.itemName}`
        : '';
      io.to(publicRoom.code).emit('system_notice', {
        message: `${outcome.openedChest.playerName} abrió un cofre (${outcome.openedChest.rarity}): +${outcome.openedChest.gold} monedas, +${outcome.openedChest.xp} EXP${itemPart}.`,
      });
    }

    if (outcome.triggerEvent) {
      void triggerAndBroadcastEvent({
        roomCode: outcome.room.code,
        triggeredByName: outcome.player.name,
        triggerType: 'event',
        tileX: outcome.tileX,
        tileY: outcome.tileY,
        fixedEvent: outcome.triggerEvent,
      });
    } else if (outcome.patrolId) {
      startPatrolFight(outcome.room.code, outcome.patrolId, (leader) => `¡${outcome.player.name} se topó con ${leader}! Comienza el combate.`);
    } else if (outcome.gmFight) {
      // Phase 19: an invasion monster or the boss assault marker
      const combatRoom = roomManager.startCombatForRoom(
        outcome.room.code,
        undefined,
        undefined,
        false,
        false,
        undefined,
        outcome.gmFight
      );
      if (combatRoom) {
        const publicRoom = roomManager.toPublicRoom(combatRoom);
        io.to(publicRoom.code).emit('combat_started', { room: publicRoom });
        io.to(publicRoom.code).emit('system_notice', {
          message: outcome.gmFight.bossRegion
            ? `¡ASALTO DE JEFE! ${outcome.player.name} desafía a ${publicRoom.combat?.enemies[0]?.name ?? 'el Jefe'}.`
            : `¡${outcome.player.name} se topó con la invasión! Comienza el combate.`,
        });
        scheduleEnemyTurnIfNeeded(publicRoom.code);
      }
    } else if (outcome.triggerFight) {
      const combatRoom = roomManager.startCombatForRoom(
        outcome.room.code,
        outcome.tileX,
        outcome.tileY,
        false,
        false,
        outcome.triggerFight
      );
      if (combatRoom) {
        const publicRoom = roomManager.toPublicRoom(combatRoom);
        io.to(publicRoom.code).emit('combat_started', { room: publicRoom });
        io.to(publicRoom.code).emit('system_notice', {
          message: `¡${outcome.player.name} cayó en una emboscada! Comienza el combate por turnos.`,
        });
        scheduleEnemyTurnIfNeeded(publicRoom.code);
      }
    } else if (outcome.steppedOnEventTile) {
      void triggerAndBroadcastEvent({
        roomCode: outcome.room.code,
        triggeredByName: outcome.player.name,
        triggerType: 'event',
        tileX: outcome.tileX,
        tileY: outcome.tileY,
        triggerContext: 'Encuentro al pisar una casilla de evento en el mapa.',
      });
    } else if (outcome.steppedOnCombatTile) {
      const combatRoom = roomManager.startCombatForRoom(
        outcome.room.code,
        outcome.tileX,
        outcome.tileY,
        outcome.isBossCombatTile,
        outcome.hitBlueCreature
      );
      if (combatRoom) {
        const publicRoom = roomManager.toPublicRoom(combatRoom);
        io.to(publicRoom.code).emit('combat_started', { room: publicRoom });
        io.to(publicRoom.code).emit('system_notice', {
          message: outcome.hitBlueCreature
            ? `¡${outcome.player.name} atrapó a ? (Criatura Celeste)!`
            : `¡${outcome.player.name} encontró enemigos! Comienza el combate por turnos.`,
        });
        scheduleEnemyTurnIfNeeded(publicRoom.code);
      }
    } else if (outcome.steppedOnSecretQuestionTile) {
      socket.emit('open_secret_question', roomManager.getSecretQuestion());
    } else if (outcome.riskPassPrompt) {
      socket.emit('open_risk_pass', outcome.riskPassPrompt);
    } else if (outcome.secretPortalPrompt) {
      socket.emit('portal_hint', {
        x: outcome.tileX,
        y: outcome.tileY,
        message: 'Está sellado.',
      });
    } else if (outcome.steppedOnShopTile) {
      socket.emit('open_shop');
    } else if (outcome.questBoard) {
      socket.emit('open_quest_board', outcome.questBoard);
    } else if (outcome.steppedOnSlotTile) {
      socket.emit('open_slot');
    } else if (outcome.steppedOnMinigameTile) {
      // Phase 13: the Aldea minigame is a normal random one now
      const games: Array<'memory' | 'reflex' | 'chest_guess' | 'riddle' | 'arena'> = [
        'memory',
        'reflex',
        'chest_guess',
        'riddle',
        'arena',
      ];
      const idx =
        outcome.room.regionId === 'valderroble'
          ? Math.floor(Math.random() * games.length)
          : Math.abs(outcome.tileX + outcome.tileY) % games.length;
      socket.emit('open_minigame', { game: games[idx] });
    }
  });

  socket.on('start_combat_encounter', () => {
    const result = roomManager.startCombatBySocket(socket.id);
    if ('error' in result) {
      socket.emit('room_error', { message: result.error });
      return;
    }

    const publicRoom = roomManager.toPublicRoom(result.room);
    io.to(publicRoom.code).emit('combat_started', { room: publicRoom });
    io.to(publicRoom.code).emit('system_notice', {
      message: '¡El grupo ha entrado en combate! Tirando iniciativa...',
    });
    scheduleEnemyTurnIfNeeded(publicRoom.code);
  });

  socket.on('start_boss_fight', () => {
    const result = roomManager.startBossFightBySocket(socket.id);
    if ('error' in result) {
      socket.emit('room_error', { message: result.error });
      return;
    }

    const publicRoom = roomManager.toPublicRoom(result.room);
    io.to(publicRoom.code).emit('combat_started', { room: publicRoom });
    io.to(publicRoom.code).emit('system_notice', {
      message: `¡DESAFÍO DE JEFE! Aparece ${publicRoom.combat?.enemies[0]?.name ?? 'el Jefe'}.`,
    });
    scheduleEnemyTurnIfNeeded(publicRoom.code);
  });

  socket.on('start_pvp_duel', () => {
    const result = roomManager.startPvpDuel(socket.id);
    if ('error' in result) {
      socket.emit('room_error', { message: result.error });
      return;
    }

    const publicRoom = roomManager.toPublicRoom(result.room);
    io.to(publicRoom.code).emit('combat_started', { room: publicRoom });
    io.to(publicRoom.code).emit('system_notice', {
      message: '¡Duelo PvP iniciado! Tirando iniciativa...',
    });
    schedulePrepEnd(publicRoom.code);
  });

  socket.on('combat_action', (payload) => {
    if (
      !payload ||
      (!/^(tree|item):\w+$/.test(String(payload.action)) && ![
        'attack',
        'luck',
        'special',
        'skill_safe',
        'skill_shield',
        'skill_pierce',
        'skill_race',
        'defend',
        'potion',
        'bomb',
        'mythic_uriel',
        'mythic_raphael',
        'relay',
        'rescue',
      ].includes(payload.action))
    ) {
      return;
    }
    const result = roomManager.performCombatAction(
      socket.id,
      payload.action,
      payload.targetId,
      payload.qteScore
    );
    if ('error' in result) {
      socket.emit('room_error', { message: result.error });
      return;
    }

    if (result.type === 'ended') {
      const roomCode = result.outcome.room.code;
      const t = enemyTurnTimers.get(roomCode);
      if (t) {
        clearTimeout(t);
        enemyTurnTimers.delete(roomCode);
      }
      io.to(roomCode).emit('combat_ended', result.outcome);
      io.to(roomCode).emit('system_notice', { message: result.outcome.summary });
      return;
    }

    const publicRoom = roomManager.toPublicRoom(result.room);
    io.to(publicRoom.code).emit('combat_updated', {
      room: publicRoom,
      roll: result.roll,
    });
    scheduleEnemyTurnIfNeeded(publicRoom.code);
  });

  socket.on('duo_request', (payload) => {
    if (!payload || typeof payload.allyId !== 'string') return;
    const result = roomManager.requestDuo(
      socket.id,
      payload.allyId,
      typeof payload.targetId === 'string' ? payload.targetId : undefined,
      payload.trio === true,
      Array.isArray(payload.allyIds) ? payload.allyIds.filter((x): x is string => typeof x === 'string') : undefined
    );
    if ('error' in result) {
      socket.emit('room_error', { message: result.error });
      return;
    }
    const roomCode = result.room.code;
    const requestId = result.request.id;
    io.to(roomCode).emit('room_state', roomManager.toPublicRoom(result.room));
    setTimeout(() => {
      const expired = roomManager.expireDuo(roomCode, requestId);
      if (expired && !('error' in expired)) emitStepResult(expired);
    }, DUO_PROMPT_MS + 300);
  });

  socket.on('duo_respond', (payload) => {
    const result = roomManager.respondDuo(socket.id, Boolean(payload?.accept));
    if ('error' in result) {
      socket.emit('room_error', { message: result.error });
      return;
    }
    emitStepResult(result);
  });

  socket.on('combat_support', (payload) => {
    if (!payload || (payload.kind !== 'animar' && payload.kind !== 'cubrir')) return;
    const result = roomManager.combatSupport(socket.id, payload.kind);
    if ('error' in result) {
      socket.emit('room_error', { message: result.error });
      return;
    }
    io.to(result.room.code).emit('room_state', roomManager.toPublicRoom(result.room));
    io.to(result.room.code).emit('system_notice', { message: result.notice });
  });

  socket.on('skip_combat_turn', () => {
    const result = roomManager.skipCombatTurn(socket.id);
    if ('error' in result) {
      socket.emit('room_error', { message: result.error });
      return;
    }

    if (result.type === 'ended') {
      io.to(result.outcome.room.code).emit('combat_ended', result.outcome);
      io.to(result.outcome.room.code).emit('system_notice', { message: result.outcome.summary });
      return;
    }

    const publicRoom = roomManager.toPublicRoom(result.room);
    io.to(publicRoom.code).emit('combat_updated', {
      room: publicRoom,
      roll: result.roll,
    });
    scheduleEnemyTurnIfNeeded(publicRoom.code);
  });

  socket.on('vote_event', (payload) => {
    if (!payload || typeof payload.choiceId !== 'string') return;
    const result = roomManager.voteEvent(socket.id, payload.choiceId);
    if (!result) return;

    if (result.type === 'resolved') {
      emitEventResolved(result.outcome.room.code, result.outcome);
      return;
    }

    io.to(result.room.code).emit('event_updated', {
      activeEvent: result.activeEvent,
    });
  });

  socket.on('resolve_event_now', () => {
    const result = roomManager.resolveEventNow(socket.id);
    if ('error' in result) {
      socket.emit('room_error', { message: result.error });
      return;
    }
    emitEventResolved(result.outcome.room.code, result.outcome);
  });

  socket.on('combat_dodge', (payload) => {
    // Phase 15: an Elfo target sends perfects (0-3); markPlayerDodged validates it
    if (payload && 'perfects' in payload) {
      roomManager.markPlayerDodged(socket.id, { perfects: Number(payload.perfects) });
      return;
    }
    const quality =
      payload?.quality === 'perfect' || payload?.quality === 'medium' ? payload.quality : 'bad';
    roomManager.markPlayerDodged(socket.id, { quality });
  });

  socket.on('complete_boss_arena', (payload) => {
    if (!payload || typeof payload.victory !== 'boolean') return;
    const result = roomManager.completeBossArena(
      socket.id,
      payload.victory,
      typeof payload.regionId === 'string' ? payload.regionId : ''
    );
    if ('error' in result) {
      socket.emit('room_error', { message: result.error });
      return;
    }
    io.to(result.outcome.room.code).emit('combat_ended', result.outcome);
    io.to(result.outcome.room.code).emit('system_notice', { message: result.outcome.summary });
  });

  socket.on('buy_item', (payload) => {
    if (!payload || typeof payload.itemId !== 'string') return;
    const result = roomManager.buyItem(socket.id, payload.itemId);
    if ('error' in result) {
      socket.emit('room_error', { message: result.error });
      return;
    }

    const publicRoom = roomManager.toPublicRoom(result.room);
    io.to(publicRoom.code).emit('room_state', publicRoom);
    io.to(publicRoom.code).emit('system_notice', { message: result.notice });
  });

  socket.on('use_item', (payload) => {
    if (!payload || typeof payload.itemId !== 'string') return;
    const result = roomManager.useItem(socket.id, payload.itemId);
    if ('error' in result) {
      socket.emit('room_error', { message: result.error });
      return;
    }

    const publicRoom = roomManager.toPublicRoom(result.room);
    io.to(publicRoom.code).emit('room_state', publicRoom);
    io.to(publicRoom.code).emit('system_notice', { message: result.notice });
  });

  socket.on('equip_item', (payload) => {
    if (!payload || typeof payload.itemId !== 'string') return;
    const result = roomManager.equipItem(socket.id, payload.itemId, payload.confirmCursed === true);
    if ('error' in result) {
      socket.emit('room_error', { message: result.error });
      return;
    }

    const publicRoom = roomManager.toPublicRoom(result.room);
    io.to(publicRoom.code).emit('room_state', publicRoom);
    io.to(publicRoom.code).emit('system_notice', { message: result.notice });
  });

  const isSlot = (v: unknown): v is 'weapon' | 'armor' | 'amulet' =>
    v === 'weapon' || v === 'armor' || v === 'amulet';

  const emitItemResult = (result: { room: Parameters<typeof roomManager.toPublicRoom>[0]; notice: string } | { error: string }) => {
    if ('error' in result) {
      socket.emit('room_error', { message: result.error });
      return;
    }
    const publicRoom = roomManager.toPublicRoom(result.room);
    io.to(publicRoom.code).emit('room_state', publicRoom);
    io.to(publicRoom.code).emit('system_notice', { message: result.notice });
  };

  // Phase 28: villagers
  socket.on('talk_npc', (payload) => {
    if (!payload || typeof payload.npcId !== 'string') return;
    const result = roomManager.talkToNpc(socket.id, payload.npcId);
    if ('error' in result) socket.emit('room_error', { message: result.error });
    else if ('story' in result) sendStory();
    else {
      socket.emit('npc_dialogue', result.payload);
      // Phase 32: a request was given or ended
      if (result.changed) io.to(result.changed.code).emit('room_state', roomManager.toPublicRoom(result.changed));
    }
  });

  socket.on('npc_heal', (payload) => {
    if (!payload || typeof payload.npcId !== 'string') return;
    emitItemResult(roomManager.healAtNpc(socket.id, payload.npcId));
  });

  // Phase 37: Bruno's workshop. The details only go to who uses it
  const emitWorkshop = (result: ReturnType<typeof roomManager.craftItem>) => {
    if ('error' in result) {
      socket.emit('workshop_result', { ok: false, text: result.error });
      return;
    }
    const publicRoom = roomManager.toPublicRoom(result.room);
    io.to(publicRoom.code).emit('room_state', publicRoom);
    socket.emit('workshop_result', { ok: result.ok, text: result.text, itemId: result.itemId });
    if (result.notice) socket.to(publicRoom.code).emit('system_notice', { message: result.notice });
  };
  socket.on('craft_item', (payload) => {
    if (payload) emitWorkshop(roomManager.craftItem(socket.id, payload.mats));
  });
  socket.on('upgrade_item', (payload) => {
    if (!payload || typeof payload.itemId !== 'string') return;
    emitWorkshop(roomManager.upgradeItem(socket.id, payload.itemId, payload.dust));
  });
  socket.on('salvage_item', (payload) => {
    if (!payload || typeof payload.itemId !== 'string') return;
    emitWorkshop(roomManager.salvageItem(socket.id, payload.itemId));
  });
  // Phase 38
  socket.on('infuse_item', (payload) => {
    if (!payload || typeof payload.itemId !== 'string' || typeof payload.element !== 'string') return;
    emitWorkshop(roomManager.infuseItem(socket.id, payload.itemId, payload.element));
  });
  socket.on('socket_gem', (payload) => {
    if (!payload || typeof payload.itemId !== 'string' || typeof payload.gem !== 'string') return;
    emitWorkshop(roomManager.socketGem(socket.id, payload.itemId, payload.gem));
  });
  socket.on('remove_gem', (payload) => {
    if (!payload || typeof payload.itemId !== 'string') return;
    emitWorkshop(roomManager.removeGem(socket.id, payload.itemId, payload.index));
  });
  socket.on('gather_node', (payload) => {
    if (!payload || typeof payload.nodeId !== 'string') return;
    const result = roomManager.gatherNode(socket.id, payload.nodeId);
    if ('error' in result) {
      socket.emit('room_error', { message: result.error });
      return;
    }
    const publicRoom = roomManager.toPublicRoom(result.room);
    io.to(publicRoom.code).emit('node_gathered', { regionId: publicRoom.regionId, nodeId: payload.nodeId, playerId: result.playerId, material: result.material, amount: result.amount });
    io.to(publicRoom.code).emit('room_state', publicRoom);
  });
  socket.on('buy_recipe', (payload) => {
    if (!payload || typeof payload.recipeId !== 'string') return;
    emitWorkshop(roomManager.buyRecipe(socket.id, payload.recipeId));
  });

  socket.on('sell_item', (payload) => {
    if (!payload || typeof payload.itemId !== 'string') return;
    emitItemResult(roomManager.sellItem(socket.id, payload.itemId));
  });

  socket.on('lift_curse', (payload) => {
    if (!payload || !isSlot(payload.slot)) return;
    emitItemResult(roomManager.liftCurse(socket.id, payload.slot));
  });

  socket.on('unequip_item', (payload) => {
    if (!payload || !isSlot(payload.slot)) return;
    const result = roomManager.unequipItem(socket.id, payload.slot);
    if ('error' in result) {
      socket.emit('room_error', { message: result.error });
      return;
    }

    const publicRoom = roomManager.toPublicRoom(result.room);
    io.to(publicRoom.code).emit('room_state', publicRoom);
    io.to(publicRoom.code).emit('system_notice', { message: result.notice });
  });

  socket.on('drop_item', (payload) => {
    if (!payload || typeof payload.itemId !== 'string') return;
    const result = roomManager.dropItem(socket.id, payload.itemId);
    if ('error' in result) {
      socket.emit('room_error', { message: result.error });
      return;
    }

    const publicRoom = roomManager.toPublicRoom(result.room);
    io.to(publicRoom.code).emit('room_state', publicRoom);
    io.to(publicRoom.code).emit('system_notice', { message: result.notice });
  });

  socket.on('give_item', (payload) => {
    if (!payload || typeof payload.itemId !== 'string' || typeof payload.targetPlayerId !== 'string') return;
    const qty = typeof payload.qty === 'number' ? payload.qty : 1;
    const result = roomManager.giveItem(socket.id, payload.itemId, payload.targetPlayerId, qty);
    if ('error' in result) {
      socket.emit('room_error', { message: result.error });
      return;
    }

    const publicRoom = roomManager.toPublicRoom(result.room);
    io.to(publicRoom.code).emit('room_state', publicRoom);
    io.to(publicRoom.code).emit('system_notice', { message: result.notice });
    emitToPlayer(publicRoom.code, result.receiverId, 'gift_received', result.gift);
  });

  socket.on('give_gold', (payload) => {
    if (!payload || typeof payload.targetPlayerId !== 'string' || typeof payload.amount !== 'number') return;
    const result = roomManager.giveGold(socket.id, payload.targetPlayerId, payload.amount);
    if ('error' in result) {
      socket.emit('room_error', { message: result.error });
      return;
    }
    const publicRoom = roomManager.toPublicRoom(result.room);
    io.to(publicRoom.code).emit('room_state', publicRoom);
    io.to(publicRoom.code).emit('system_notice', { message: result.notice });
    emitToPlayer(publicRoom.code, result.receiverId, 'gift_received', result.gift);
  });

  socket.on('accept_board_task', (payload) => {
    if (!payload || (payload.kind !== 'combat' && payload.kind !== 'event') || typeof payload.portalKey !== 'string') {
      return;
    }
    const result = roomManager.acceptBoardTask(socket.id, payload.portalKey, payload.kind);
    if ('error' in result) {
      socket.emit('room_error', { message: result.error });
      return;
    }
    const publicRoom = roomManager.toPublicRoom(result.room);
    io.to(publicRoom.code).emit('room_state', publicRoom);
    io.to(publicRoom.code).emit('system_notice', { message: result.notice });
  });

  socket.on('buy_risk_pass', (payload) => {
    if (!payload || typeof payload.portalX !== 'number' || typeof payload.portalY !== 'number') return;
    const result = roomManager.buyRiskPass(socket.id, payload.portalX, payload.portalY);
    if ('error' in result) {
      socket.emit('room_error', { message: result.error });
      return;
    }
    const code = result.room.code;
    if (result.price > 0) {
      io.to(code).emit('system_notice', {
        message: `${result.payerName} pagó ${result.price} monedas por el Pase de Riesgo a ${result.targetName}. ¡Zona peligrosa!`,
      });
    }
    const outcome = result.outcome;
    if (outcome?.type === 'teleported') {
      io.to(code).emit('party_teleported', {
        room: roomManager.toPublicRoom(outcome.room),
        fromRegionName: outcome.fromRegionName,
        toRegionName: outcome.toRegionName,
        triggeredByName: outcome.triggeredByName,
      });
      io.to(code).emit('system_notice', {
        message: `${outcome.triggeredByName} activó un portal: el grupo viajó a ${outcome.toRegionName}.`,
      });
      return;
    }
    io.to(code).emit('room_state', roomManager.toPublicRoom(result.room));
    if (outcome?.type === 'portal_blocked') {
      socket.emit('portal_hint', { x: outcome.tileX, y: outcome.tileY, message: outcome.bubble });
      socket.emit('system_notice', { message: outcome.message });
    } else if (outcome?.type === 'moved' && outcome.questBoard) {
      socket.emit('open_quest_board', outcome.questBoard);
    }
  });

  socket.on('choose_subclass', (payload) => {
    if (!payload || typeof payload.subclassId !== 'string') return;
    const result = roomManager.chooseSubclass(socket.id, payload.subclassId as SubclassId);
    if ('error' in result) {
      socket.emit('room_error', { message: result.error });
      return;
    }
    const publicRoom = roomManager.toPublicRoom(result.room);
    io.to(publicRoom.code).emit('room_state', publicRoom);
    io.to(publicRoom.code).emit('system_notice', { message: result.notice });
  });

  // Phase 22: talents and loadout
  const sendTalentResult = (result: ReturnType<RoomManager['learnTalent']>): void => {
    if ('error' in result) {
      socket.emit('room_error', { message: result.error });
      return;
    }
    const publicRoom = roomManager.toPublicRoom(result.room);
    io.to(publicRoom.code).emit('room_state', publicRoom);
    io.to(publicRoom.code).emit('system_notice', { message: result.notice });
  };
  socket.on('learn_talent', (payload) => {
    if (!payload || typeof payload.skillId !== 'string') return;
    sendTalentResult(roomManager.learnTalent(socket.id, payload.skillId));
  });
  socket.on('set_title', (payload) => {
    if (!payload || typeof payload.title !== 'string') return;
    const result = roomManager.setTitle(socket.id, payload.title);
    if ('error' in result) socket.emit('room_error', { message: result.error });
    else io.to(result.room.code).emit('room_state', roomManager.toPublicRoom(result.room));
  });
  socket.on('respec_talents', () => {
    sendTalentResult(roomManager.respecTalents(socket.id));
  });
  socket.on('set_loadout', (payload) => {
    if (!payload || !Array.isArray(payload.skills)) return;
    const result = roomManager.setLoadout(socket.id, payload.skills.filter((x): x is string => typeof x === 'string'));
    if ('error' in result) {
      socket.emit('room_error', { message: result.error });
      return;
    }
    io.to(result.room.code).emit('room_state', roomManager.toPublicRoom(result.room));
    scheduleEnemyTurnIfNeeded(result.room.code);
  });

  socket.on('unlock_skill', (payload) => {
    if (!payload || typeof payload.skillId !== 'string') return;
    const result = roomManager.unlockSkill(socket.id, payload.skillId as any);
    if ('error' in result) {
      socket.emit('room_error', { message: result.error });
      return;
    }

    const publicRoom = roomManager.toPublicRoom(result.room);
    io.to(publicRoom.code).emit('room_state', publicRoom);
    io.to(publicRoom.code).emit('system_notice', { message: result.notice });
  });

  socket.on('export_save_code', () => {
    const result = roomManager.exportSaveCode(socket.id);
    if ('error' in result) {
      socket.emit('room_error', { message: result.error });
      return;
    }
    socket.emit('save_code_generated', { saveCode: result.saveCode });
  });

  socket.on('load_save_code', (payload) => {
    if (!payload || typeof payload.saveCode !== 'string') return;
    const result = roomManager.loadSaveCode(socket.id, payload.saveCode);
    if ('error' in result) {
      socket.emit('room_error', { message: result.error });
      return;
    }

    const publicRoom = roomManager.toPublicRoom(result.room);
    io.to(publicRoom.code).emit('room_state', publicRoom);
    io.to(publicRoom.code).emit('system_notice', { message: result.notice });
  });

  socket.on('reset_progress', () => {
    const result = roomManager.resetProgress(socket.id);
    if ('error' in result) {
      socket.emit('room_error', { message: result.error });
      return;
    }

    const publicRoom = roomManager.toPublicRoom(result.room);
    io.to(publicRoom.code).emit('room_state', publicRoom);
    io.to(publicRoom.code).emit('system_notice', { message: result.notice });
  });

  socket.on('answer_secret_question', (payload) => {
    if (!payload || typeof payload.choiceIndex !== 'number') return;
    const result = roomManager.answerSecretQuestion(socket.id, payload.choiceIndex);
    if ('error' in result) {
      socket.emit('room_error', { message: result.error });
      return;
    }

    if (result.correct) {
      const publicRoom = roomManager.toPublicRoom(result.room);
      if (result.teleported) {
        io.to(publicRoom.code).emit('party_teleported', {
          room: publicRoom,
          fromRegionName: result.teleported.fromRegionName,
          toRegionName: result.teleported.toRegionName,
          triggeredByName: result.teleported.triggeredByName,
        });
        io.to(publicRoom.code).emit('system_notice', {
          message: `${result.teleported.triggeredByName} resolvió el enigma. El grupo llega a una nave rota... soon...`,
        });
      } else {
        io.to(publicRoom.code).emit('room_state', publicRoom);
      }
    }
    socket.emit('secret_question_result', {
      correct: result.correct,
      message: result.message,
      canCustomize: result.correct,
    });
  });

  socket.on('set_secret_question', (payload) => {
    if (!payload || typeof payload.question !== 'string' || !Array.isArray(payload.options) || payload.options.length !== 3) {
      return;
    }
    const result = roomManager.setSecretQuestion(socket.id, payload);
    if ('error' in result) {
      socket.emit('room_error', { message: result.error });
      return;
    }
    const binding = roomManager.getBinding(socket.id);
    if (binding) {
      io.to(binding.roomCode).emit('system_notice', { message: result.notice });
    }
  });

  socket.on('spin_slot', (payload) => {
    const result = roomManager.spinSlot(socket.id, Boolean(payload?.ficha));
    if ('error' in result) {
      socket.emit('room_error', { message: result.error });
      return;
    }
    socket.emit('slot_result', result);
    io.to(result.room.code).emit('room_state', result.room);
  });

  socket.on('slot_finish', (payload) => {
    const reroll = Array.isArray(payload?.reroll) ? payload.reroll.map(Boolean) : [];
    const result = roomManager.finishSlot(socket.id, reroll);
    if ('error' in result) {
      socket.emit('room_error', { message: result.error });
      return;
    }
    socket.emit('slot_result', result);
    io.to(result.room.code).emit('room_state', result.room);
  });

  socket.on('slot_item_choice', (payload) => {
    if (!payload || (payload.action !== 'sell' && payload.action !== 'swap')) return;
    const dropId = typeof payload.dropItemId === 'string' ? payload.dropItemId : undefined;
    const result = roomManager.slotItemChoice(socket.id, payload.action, dropId);
    if ('error' in result) {
      socket.emit('room_error', { message: result.error });
      return;
    }
    const room = roomManager.toPublicRoom(result.room);
    socket.emit('slot_item_result', { summary: result.summary, room });
    io.to(room.code).emit('room_state', room);
  });

  socket.on('close_slot', () => {
    flushSlot(socket.id);
  });

  socket.on('play_tavern_dice', (payload) => {
    if (!payload || typeof payload.bet !== 'number') return;
    const result = roomManager.playTavernDice(socket.id, payload.bet);
    if ('error' in result) {
      socket.emit('room_error', { message: result.error });
      return;
    }

    const code = result.payload.room.code;
    socket.emit('tavern_result', result.payload);
    io.to(code).emit('room_state', result.payload.room);
    io.to(code).emit('system_notice', { message: result.payload.summary });
  });

  socket.on('redeem_code', (payload) => {
    if (!payload || typeof payload.code !== 'string') return;
    const result = roomManager.redeemCode(socket.id, payload.code);
    if ('error' in result) {
      socket.emit('room_error', { message: result.error });
      return;
    }

    const publicRoom = roomManager.toPublicRoom(result.room);
    io.to(publicRoom.code).emit('room_state', publicRoom);
    io.to(publicRoom.code).emit('system_notice', { message: result.notice });
  });

  socket.on('complete_minigame', (payload) => {
    if (
      !payload ||
      !['memory', 'reflex', 'chest_guess', 'riddle', 'arena'].includes(payload.game) ||
      (payload.difficulty !== 'normal' && payload.difficulty !== 'dificil') ||
      typeof payload.score !== 'number'
    ) {
      return;
    }
    const result = roomManager.completeMinigame(socket.id, payload);
    if ('error' in result) {
      socket.emit('room_error', { message: result.error });
      return;
    }

    const publicRoom = roomManager.toPublicRoom(result.room);
    io.to(publicRoom.code).emit('chest_opened', {
      ...result.chest,
      room: publicRoom,
    });
    const itemPart = result.chest.itemName
      ? result.chest.inventoryFull
        ? ` (Mochila llena: no pudo guardar ${result.chest.itemName})`
        : ` y obtuvo ${result.chest.itemName}`
      : '';
    io.to(publicRoom.code).emit('system_notice', {
      message: `${result.chest.playerName} completó el minijuego y ganó un cofre (${result.chest.rarity}): +${result.chest.gold} monedas, +${result.chest.xp} EXP${itemPart}.`,
    });
  });

  socket.on('leave_room', () => {
    flushSlot(socket.id);
    const result = roomManager.leaveRoom(socket.id);
    if (!result) return;

    socket.leave(result.roomCode);
    if (result.room) {
      io.to(result.roomCode).emit('room_state', roomManager.toPublicRoom(result.room));
      io.to(result.roomCode).emit('system_notice', {
        message: `${result.playerName} salió del grupo.`,
      });
      if (result.resolvedOutcome) {
        emitEventResolved(result.roomCode, result.resolvedOutcome);
      }
    }
  });

  // ---------------------------------------------------------------------------
  // Phase 19: game master panel. The password is EDITOR_PASSWORD; every action checks the socket.
  // ---------------------------------------------------------------------------
  const gmRoom = (): string | null => {
    if (!gmSockets.has(socket.id)) {
      socket.emit('gm_result', { ok: false, message: 'No tienes permiso de máster.' });
      return null;
    }
    const code = roomManager.getBinding(socket.id)?.roomCode;
    if (!code || !roomManager.getRoom(code)) {
      socket.emit('gm_result', { ok: false, message: 'No estás en ninguna sala.' });
      return null;
    }
    return code;
  };

  socket.on('gm_login', (payload) => {
    const password = process.env.EDITOR_PASSWORD;
    if (!password) {
      socket.emit('gm_auth', { ok: false, error: 'Panel desactivado: falta EDITOR_PASSWORD en Render.' });
      return;
    }
    if (gmSockets.has(socket.id)) {
      socket.emit('gm_auth', { ok: true, catalog: roomManager.gmCatalog() });
      return;
    }
    const now = Date.now();
    const tries = (gmTries.get(socket.id) ?? []).filter((t) => now - t < GM_TRY_WINDOW_MS);
    if (tries.length >= GM_MAX_TRIES) {
      gmTries.set(socket.id, tries);
      socket.emit('gm_auth', { ok: false, error: 'Demasiados intentos. Espera 10 minutos.' });
      return;
    }
    const given = typeof payload?.password === 'string' ? payload.password.slice(0, 200) : '';
    if (crypto.timingSafeEqual(sha(given), sha(password))) {
      gmTries.delete(socket.id);
      gmSockets.add(socket.id);
      socket.emit('gm_auth', { ok: true, catalog: roomManager.gmCatalog() });
      return;
    }
    tries.push(now);
    gmTries.set(socket.id, tries);
    const left = GM_MAX_TRIES - tries.length;
    socket.emit('gm_auth', { ok: false, error: left > 0 ? `Contraseña incorrecta (${left} intentos más).` : 'Demasiados intentos. Espera 10 minutos.' });
  });

  socket.on('gm_fight', (payload) => {
    const code = gmRoom();
    if (!code) return;
    const result = roomManager.gmStartFight(code, payload ?? {});
    if ('error' in result) {
      socket.emit('gm_result', { ok: false, message: result.error });
      return;
    }
    const publicRoom = roomManager.toPublicRoom(result.room);
    io.to(code).emit('combat_started', { room: publicRoom });
    io.to(code).emit('system_notice', {
      message: publicRoom.combat?.isBoss
        ? `¡El máster invoca a ${publicRoom.combat.enemies[0]?.name ?? 'un jefe'}!`
        : '¡El máster lanza una pelea! Tirando iniciativa...',
    });
    scheduleEnemyTurnIfNeeded(code);
    socket.emit('gm_result', { ok: true, message: 'Pelea iniciada.' });
  });

  socket.on('gm_announce', (payload) => {
    const code = gmRoom();
    if (!code) return;
    const text = (typeof payload?.text === 'string' ? payload.text : '')
      .replace(/[\u0000-\u001f\u007f]/g, ' ')
      .trim()
      .slice(0, GM_ANNOUNCE_MAX);
    if (!text) {
      socket.emit('gm_result', { ok: false, message: 'Escribe un anuncio.' });
      return;
    }
    io.to(code).emit('gm_banner', { text, kind: 'announce' });
    io.to(code).emit('system_notice', { message: `📢 ${text}` });
    socket.emit('gm_result', { ok: true, message: 'Anuncio enviado.' });
  });

  socket.on('gm_start_event', (payload) => {
    const code = gmRoom();
    if (!code) return;
    const result = roomManager.gmStartLive(code, payload);
    if ('error' in result) {
      socket.emit('gm_result', { ok: false, message: result.error });
      return;
    }
    const room = roomManager.getRoom(code);
    if (room) io.to(code).emit('room_state', roomManager.toPublicRoom(room));
    io.to(code).emit('gm_banner', { text: result.banner, kind: 'start' });
    io.to(code).emit('system_notice', { message: `✨ ${result.banner}` });
    socket.emit('gm_result', { ok: true, message: 'Evento iniciado.' });
  });

  socket.on('gm_stop_event', (payload) => {
    const code = gmRoom();
    if (!code) return;
    const result = roomManager.gmStopLive(code, typeof payload?.id === 'string' ? payload.id : '');
    if ('error' in result) {
      socket.emit('gm_result', { ok: false, message: result.error });
      return;
    }
    const room = roomManager.getRoom(code);
    if (room) io.to(code).emit('room_state', roomManager.toPublicRoom(room));
    io.to(code).emit('gm_banner', { text: result.banner, kind: 'end' });
    io.to(code).emit('system_notice', { message: result.banner });
    socket.emit('gm_result', { ok: true, message: 'Evento parado.' });
  });

  socket.on('disconnect', () => {
    gmSockets.delete(socket.id);
    gmTries.delete(socket.id);
    flushSlot(socket.id);
    const result = roomManager.disconnectSocket(socket.id);
    if (!result) return;

    io.to(result.room.code).emit('room_state', roomManager.toPublicRoom(result.room));
    io.to(result.room.code).emit('system_notice', {
      message: `${result.playerName} se desconectó (su lugar sigue guardado).`,
    });
    if (result.resolvedOutcome) {
      emitEventResolved(result.room.code, result.resolvedOutcome);
    }
  });
});

// Phase 19: live and timed events (start, end, follow the group to a new map)
const gmInterval = setInterval(() => {
  for (const item of roomManager.tickGm()) {
    const room = roomManager.getRoom(item.code);
    if (item.changed && room) io.to(item.code).emit('room_state', roomManager.toPublicRoom(room));
    for (const b of item.banners) {
      io.to(item.code).emit('gm_banner', b);
      io.to(item.code).emit('system_notice', { message: b.kind === 'start' ? `✨ ${b.text}` : b.text });
    }
  }
}, 1000);

// Phase 35: cool places of Solceniza
const heatInterval = setInterval(() => {
  roomManager.tickHeat();
  sendHeat();
}, 1000);

const roamingInterval = setInterval(() => {
  const updatedRooms = roomManager.tickRoamingMonsters();
  for (const item of updatedRooms) {
    io.to(item.code).emit('roaming_moved', item.monsters);
  }
}, ROAMING_STEP_MS);

const patrolInterval = setInterval(() => {
  for (const { code, regionId, patrols, caught } of roomManager.tickPatrols()) {
    io.to(code).emit('patrols_moved', { regionId, patrols });
    if (caught) startPatrolFight(code, caught.patrolId, (leader) => `¡${leader} alcanza a ${caught.playerName}! Comienza el combate.`);
  }
}, PATROL_TICK_MS);

const npcInterval = setInterval(() => {
  for (const { code, regionId, npcs } of roomManager.tickNpcs()) io.to(code).emit('npcs_moved', { regionId, npcs });
}, NPC_STEP_MS);

const blueCreatureInterval = setInterval(() => {
  const updates = roomManager.tickBlueCreature();
  for (const item of updates) {
    io.to(item.code).emit('blue_creature_moved', item.creature);
  }
}, BLUE_CREATURE_STEP_MS);

process.on('SIGINT', () => {
  clearInterval(roamingInterval);
  clearInterval(heatInterval);
  clearInterval(gmInterval);
  clearInterval(npcInterval);
  clearInterval(patrolInterval);
  clearInterval(blueCreatureInterval);
  roomManager.saveNow();
  process.exit(0);
});
process.on('SIGTERM', () => {
  roomManager.saveNow();
  process.exit(0);
});

server.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});
