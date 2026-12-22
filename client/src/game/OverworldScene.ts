import Phaser from 'phaser';
import {
  ART_TILE_SIZE,
  GAME_VIEW_HEIGHT,
  GAME_VIEW_WIDTH,
  MAX_UNCONFIRMED_STEPS,
  MOVE_COOLDOWN_MS,
  PLAYER_CLASSES,
  RARITY_LABELS,
  AREA_CAPTAINS,
  countdown,
  DECOR_BY_ID,
  THEME_PALETTES,
  TILE_SIZE,
  decorBlocked,
  enemyEmoji,
  groundUnder,
  hash2D,
  isCave,
  isOpenGround,
  isTime,
  questBoardSpot,
  titleForLevel,
  worldLevelLabel,
  type DayHalf,
  type Direction,
  type GmBossMarker,
  type GmChest,
  type PortalDef,
  type ItemRarity,
  type NpcSpot,
  type PatrolSpot,
  type PlayerClass,
  type PublicPlayerState,
  type PublicRoomState,
  type RegionMap,
  type ThemePalette,
  type TileType,
} from '@tbd/shared';
import { serverNow } from '../clock';
import { getSavedQuality, type GraphicsQuality } from '../ui/quality';
import { DecorLayer, SORT_ORDER, sortDepth } from './decorLayer';
import { drawGround } from './ground';
import { groundArtCount, groundPicture, loadGroundArt, paintGroundPictures } from './groundArt';
import { addInsideLight } from './insideLight';
import { LivingMap } from './livingMap';
import { NpcLayer, type NpcHost } from './npcLayer';
import { QuestLayer } from './questLayer';
import { PatrolLayer } from './patrolLayer';
import { findPath, type Step } from './pathfinding';

const CANVAS_FONT_FAMILY = "'Segoe UI', Roboto, system-ui, sans-serif";
/** Phase 16: fixed-pixel drawings were made for 64 px squares; they scale with the square size. */
const ART_SCALE = TILE_SIZE / ART_TILE_SIZE;
/** Phase 17: roaming monsters and the blue creature step rarely, so their glide is longer. */
const CREATURE_GLIDE_MS = 360;
/** Phase 17: walking bounce (art px, before ART_SCALE) and lean (degrees). */
const WALK_BOB_PX = 4;
const WALK_LEAN_DEG = 7;
/** Phase 17: players hop square by square (no slide): hop height (art px) and time. */
const HOP_PX = 7;
const HOP_MS = 110;
/** Squares that can start something when stepped on: a trip, a fight, a window... */
const STOP_TILES: ReadonlySet<TileType> = new Set<TileType>([
  'portal', 'event', 'combat', 'boss', 'captain', 'shop', 'minigame', 'secret_question', 'slot',
]);
/** Phase 17: smooth camera follow. */
const CAMERA_LERP = 0.12;
/** Phase 17: dust puff fade time. */
const DUST_FADE_MS = 300;
/** Click-to-walk gives up after working out the way again this many times (the server keeps saying no). */
const MAX_CLICK_RETRIES = 5;
/** Phase 17: largest baked map texture side (safe under the WebGL limit on Chromebooks). */
const BAKE_CHUNK_PX = 1024;

interface PlayerSpriteBundle {
  container: Phaser.GameObjects.Container;
  /** Phase 17: bobs and leans while walking (the ring stays on the ground). */
  body: Phaser.GameObjects.Container;
  avatar: Phaser.GameObjects.Container;
  ring: Phaser.GameObjects.Ellipse | null;
  labelEl: HTMLDivElement | null;
  tileX: number;
  tileY: number;
  /** Phase 17: steps taken (dust every 2nd step). */
  steps: number;
}

/** Phase 17: walking bounce state of one gliding sprite. */
interface WalkAnim {
  body: Phaser.GameObjects.Container;
  movingUntil: number;
  stepMs: number;
  dir: number;
  phase: number;
}

export class OverworldScene extends Phaser.Scene {
  private quality: GraphicsQuality;
  private room: PublicRoomState | null = null;
  private renderedRegionId: string | null = null;
  /** Phase 18: squares changed by trigger switches that are drawn now. */
  private renderedSwitchKey = '';
  private myPlayerId: string | null = null;
  private onMoveRequest: ((dir: Direction, seq: number) => boolean) | null = null;

  private mapLayer: Phaser.GameObjects.Graphics | null = null;
  private shadowLayer: Phaser.GameObjects.Graphics | null = null;
  /** Phase 17: the baked map is split in chunks of at most BAKE_CHUNK_PX (WebGL texture limit). */
  private bakedChunks: Array<{ key: string; image: Phaser.GameObjects.Image }> = [];
  private propObjects: Phaser.GameObjects.GameObject[] = [];
  /** Phase 27: trees, houses, tents... */
  private readonly decor = new DecorLayer(this);
  private readonly layerHost: NpcHost = {
    overlay: () => this.ensureDomOverlay(),
    placeLabel: (el, x, y) => this.positionDomLabel(el, x, y),
    glide: (outer, body, x, y, ms, onUpdate) => this.glideTo(outer, body, x, y, ms, onUpdate),
  };
  /** Phase 28: villagers, and the one my player is walking to. */
  private readonly npcs = new NpcLayer(this, this.layerHost);
  /** Phase 29: visible enemies. */
  private readonly patrols = new PatrolLayer(this, this.layerHost);
  /** Phase 32: lost things and collectibles. */
  private readonly questThings = new QuestLayer(this, () => this.quality === 'low' || Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches));
  /** Phase 30: day and night, weather, critters, water. */
  private readonly living = new LivingMap(this);
  /** Phase 30: signs that are only there by day or by night. */
  private timedSigns: Array<{ when: DayHalf; parts: Array<Phaser.GameObjects.Ellipse | Phaser.GameObjects.Text> }> = [];
  private mouseOnMap = false;
  private talkTo: string | null = null;
  private onTalk: ((npcId: string) => void) | null = null;
  /** Phase 13: soft glow on hidden secret spots next to my player. */
  private secretGlows = new Map<string, Phaser.GameObjects.Arc>();
  private roamingSprites = new Map<string, Phaser.GameObjects.Container>();
  private blueCreatureSprite: Phaser.GameObjects.Container | null = null;
  /** Phase 19: treasure chests and the boss assault marker. */
  private gmSprites = new Map<string, Phaser.GameObjects.Container>();
  private playerSprites = new Map<string, PlayerSpriteBundle>();
  private lastHoverTileKey = '';
  private bannerContainer: Phaser.GameObjects.Container | null = null;

  private clickTarget: { x: number; y: number } | null = null;
  /** Squares left to the clicked one, and how many times the way was worked out again. */
  private clickPath: Step[] = [];
  private clickRetries = 0;
  private clickMarker: Phaser.GameObjects.Arc | null = null;
  private domOverlayEl: HTMLDivElement | null = null;
  private domTooltipEl: HTMLDivElement | null = null;
  private domBannerEl: HTMLDivElement | null = null;
  private domSoonEl: HTMLDivElement | null = null;
  private domPortalEls: HTMLDivElement[] = [];
  private boardObjects: Phaser.GameObjects.GameObject[] = [];
  private boardLabels: HTMLDivElement[] = [];
  private domBannerTimer: number | null = null;
  /** Phase 16: world position of every DOM label, re-placed when the camera scrolls. */
  private domAnchors = new Map<HTMLElement, { x: number; y: number }>();
  private lastCamScroll = '';
  private followedContainer: Phaser.GameObjects.Container | null = null;
  /** Phase 17: sprites gliding between squares (key = the moving container). */
  private walkAnims = new Map<Phaser.GameObjects.Container, WalkAnim>();
  /** Phase 17: my steps shown before the server confirmed them (oldest first). */
  private predictedSteps: Array<Step & { seq: number; dir: Direction }> = [];
  private stepSeq = 0;
  /** Where the server has my player, without the steps still on the way. */
  private serverTile: Step | null = null;
  private reducedMotionQuery: MediaQueryList | null =
    typeof window !== 'undefined' && window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;

  private cursors: Phaser.Types.Input.Keyboard.CursorKeys | null = null;
  private wasd: {
    W: Phaser.Input.Keyboard.Key;
    A: Phaser.Input.Keyboard.Key;
    S: Phaser.Input.Keyboard.Key;
    D: Phaser.Input.Keyboard.Key;
  } | null = null;
  private lastMoveSentAt = 0;
  private isSceneReady = false;
  private inputBlocked = false;

  constructor(initialQuality: GraphicsQuality = getSavedQuality()) {
    super({ key: 'OverworldScene' });
    this.quality = initialQuality;
    void loadGroundArt();
  }

  public setInputBlocked(blocked: boolean): void {
    this.inputBlocked = blocked;
    if (blocked) {
      this.clearClickTarget();
      if (this.isSceneReady) this.tweens.pauseAll();
    } else if (this.isSceneReady) {
      this.tweens.resumeAll();
    }

    if (!this.isSceneReady) return;
    const pauseCanvas = document.hidden || (blocked && this.room?.phase !== 'playing');
    if (pauseCanvas) this.game.loop.sleep();
    else this.game.loop.wake();
  }

  /** Phase 28: who sends "talk to this villager" to the server. */
  public setTalkHandler(onTalk: (npcId: string) => void): void {
    this.onTalk = onTalk;
  }

  /** Phase 28: E or space. Returns false when no villager is in reach. */
  public talkToNearest(): boolean {
    const id = this.inputBlocked ? null : this.npcs.nearest();
    if (id) this.onTalk?.(id);
    return id !== null;
  }

  public moveNpcs(regionId: string, spots: NpcSpot[]): void {
    if (this.isSceneReady && this.renderedRegionId === regionId) this.npcs.moveAll(spots);
  }

  public movePatrols(regionId: string, spots: PatrolSpot[]): void {
    if (this.isSceneReady && this.renderedRegionId === regionId) this.patrols.moveAll(spots);
  }

  /** Phase 6: portal label with the destination's level range, skulls and Pase de Riesgo state. */
  private portalLabelText(portal: PortalDef): string {
    let text = portal.label;
    if (portal.targetTier && portal.targetMinLv && portal.targetMaxLv) {
      text += ` · ${worldLevelLabel(portal.targetMinLv, portal.targetMaxLv, portal.targetTier)}`;
    }
    if (portal.minLevel && (this.room?.riskPasses ?? []).includes(portal.targetRegionId)) {
      text += ' · Pase abierto';
    }
    return text;
  }

  private getTextResolution(): number {
    return this.quality === 'high' ? 2 : 1;
  }

  public setQuality(quality: GraphicsQuality): void {
    if (this.quality === quality) return;
    this.quality = quality;

    if (!this.isSceneReady) return;

    this.cameras.main?.setRoundPixels(true);
    this.redrawMap();
    this.rebuildPlayerSprites();

    if (this.bannerContainer) {
      const res = this.getTextResolution();
      for (const child of this.bannerContainer.list) {
        if (child instanceof Phaser.GameObjects.Text) {
          child.setResolution(res);
        }
      }
    }
  }

  public configure(
    room: PublicRoomState,
    myPlayerId: string,
    onMoveRequest: (dir: Direction, seq: number) => boolean
  ): void {
    const regionChanged = this.renderedRegionId !== null && this.renderedRegionId !== room.regionId;
    if (regionChanged) this.forgetSteps();
    this.room = room;
    this.myPlayerId = myPlayerId;
    this.onMoveRequest = onMoveRequest;

    if (this.isSceneReady) {
      if (this.renderedRegionId !== room.regionId || this.renderedSwitchKey !== (room.map.switchKey ?? '')) {
        this.redrawMap();
      }
      this.syncPlayers(room.players, regionChanged);
      this.syncRoamingMonsters(room.roamingMonsters ?? []);
      this.npcs.sync(room);
      this.patrols.sync(room.patrols ?? []);
      this.questThings.sync(room);
      this.syncBlueCreature(room.blueCreature ?? null);
      this.syncGmObjects(room.gmChests ?? [], room.gmBoss ?? null);
      this.spawnQuestBoards(room.map);
      this.syncSecretGlows();
    }
  }

  /** Phase 13: hidden secret spots look like grass and glow softly while my player is next to them. */
  private syncSecretGlows(): void {
    const room = this.room;
    const me = room?.players.find((p) => p.id === this.myPlayerId);
    const wanted = new Set<string>();
    if (room && me) {
      const found = new Set(room.secretSpotsFound ?? []);
      // Phase 18: secret spots come with the map (placed in the editor)
      for (const spot of room.map.secrets ?? []) {
        if (found.has(spot.id)) continue;
        const near = Math.abs(spot.x - me.x) <= 1 && Math.abs(spot.y - me.y) <= 1 && !(spot.x === me.x && spot.y === me.y);
        if (near) wanted.add(spot.id);
      }
    }
    for (const [id, glow] of this.secretGlows) {
      if (wanted.has(id)) continue;
      this.tweens.killTweensOf(glow);
      glow.destroy();
      this.secretGlows.delete(id);
    }
    for (const id of wanted) {
      if (this.secretGlows.has(id)) continue;
      const spot = (room?.map.secrets ?? []).find((sp) => sp.id === id);
      if (!spot) continue;
      const glow = this.add
        .circle(spot.x * TILE_SIZE + TILE_SIZE / 2, spot.y * TILE_SIZE + TILE_SIZE / 2, TILE_SIZE * 0.36, 0xfef3c7, 0.22)
        .setStrokeStyle(2, 0xfde68a, 0.5)
        .setDepth(2);
      const calm = this.quality === 'low' || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      if (!calm) {
        this.tweens.add({
          targets: glow,
          alpha: { from: 0.35, to: 0.9 },
          scale: { from: 0.9, to: 1.08 },
          duration: 900,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        });
      }
      this.secretGlows.set(id, glow);
    }
  }

  public showMapBubble(tileX: number, tileY: number, message: string): void {
    const overlay = this.ensureDomOverlay();
    if (!overlay) return;
    const bubble = document.createElement('div');
    bubble.className = 'map-speech';
    bubble.textContent = message;
    overlay.appendChild(bubble);
    this.positionDomLabel(bubble, tileX * TILE_SIZE + TILE_SIZE / 2, tileY * TILE_SIZE);
    window.setTimeout(() => bubble.remove(), 2800);
  }

  public showRegionBanner(title: string, subtitle: string): void {
    if (!this.isSceneReady) return;
    const overlay = this.ensureDomOverlay();
    if (!overlay) return;

    if (this.domBannerTimer !== null) {
      window.clearTimeout(this.domBannerTimer);
      this.domBannerTimer = null;
    }
    this.domBannerEl?.remove();

    const banner = document.createElement('div');
    banner.className = 'map-banner-dom';
    banner.innerHTML = `<div class="map-banner-title"></div><div class="map-banner-sub"></div>`;
    banner.querySelector('.map-banner-title')!.textContent = title;
    banner.querySelector('.map-banner-sub')!.textContent = subtitle;
    overlay.appendChild(banner);
    this.domBannerEl = banner;

    if (this.quality !== 'low') {
      this.cameras.main.flash(200, 167, 139, 250, false);
    }

    this.domBannerTimer = window.setTimeout(() => {
      banner.classList.add('fade-out');
      window.setTimeout(() => {
        if (this.domBannerEl === banner) {
          banner.remove();
          this.domBannerEl = null;
        }
      }, 280);
    }, 2200);
  }

  private ensureDomOverlay(): HTMLDivElement | null {
    const canvas = this.game?.canvas;
    const parent = canvas?.parentElement;
    if (!canvas || !parent) return null;

    if (!this.domOverlayEl) {
      const overlay = document.createElement('div');
      overlay.className = 'map-dom-overlay';
      parent.appendChild(overlay);
      this.domOverlayEl = overlay;

      const tooltip = document.createElement('div');
      tooltip.className = 'map-tooltip-label';
      tooltip.style.display = 'none';
      overlay.appendChild(tooltip);
      this.domTooltipEl = tooltip;
    }

    this.syncDomOverlayBounds();
    return this.domOverlayEl;
  }

  private syncDomOverlayBounds(): void {
    const canvas = this.game?.canvas;
    if (!canvas || !this.domOverlayEl) return;
    this.domOverlayEl.style.left = `${canvas.offsetLeft}px`;
    this.domOverlayEl.style.top = `${canvas.offsetTop}px`;
    this.domOverlayEl.style.width = `${canvas.clientWidth}px`;
    this.domOverlayEl.style.height = `${canvas.clientHeight}px`;
  }

  /** Phase 16: world → screen through the camera; hidden while off-screen. */
  private positionDomLabel(el: HTMLElement, worldX: number, worldY: number): void {
    this.domAnchors.set(el, { x: worldX, y: worldY });
    this.placeDomLabel(el, worldX, worldY);
  }

  private placeDomLabel(el: HTMLElement, worldX: number, worldY: number): void {
    const cam = this.cameras?.main;
    if (!cam) return;
    const sx = (worldX - cam.scrollX) * cam.zoom + cam.x;
    const sy = (worldY - cam.scrollY) * cam.zoom + cam.y;
    el.style.left = `${(sx / GAME_VIEW_WIDTH) * 100}%`;
    el.style.top = `${(sy / GAME_VIEW_HEIGHT) * 100}%`;
    const off = sx < -8 || sy < -8 || sx > GAME_VIEW_WIDTH + 8 || sy > GAME_VIEW_HEIGHT + 8;
    el.style.visibility = off ? 'hidden' : '';
  }

  /** Re-places every DOM label after the camera moved (labels removed from the page are forgotten). */
  private refreshDomLabels(force = false): void {
    const cam = this.cameras?.main;
    if (!cam) return;
    const key = `${cam.scrollX},${cam.scrollY}`;
    if (!force && key === this.lastCamScroll) return;
    this.lastCamScroll = key;
    for (const [el, pos] of this.domAnchors) {
      if (!el.isConnected) {
        this.domAnchors.delete(el);
        continue;
      }
      this.placeDomLabel(el, pos.x, pos.y);
    }
  }

  /** Phase 16: camera bounds = the map; a map smaller than the view is centred in it. */
  private updateCameraBounds(): void {
    const map = this.room?.map;
    const cam = this.cameras?.main;
    if (!map || !cam) return;
    const mapW = map.width * TILE_SIZE;
    const mapH = map.height * TILE_SIZE;
    const bw = Math.max(mapW, GAME_VIEW_WIDTH);
    const bh = Math.max(mapH, GAME_VIEW_HEIGHT);
    cam.setBounds(Math.min(0, (mapW - GAME_VIEW_WIDTH) / 2), Math.min(0, (mapH - GAME_VIEW_HEIGHT) / 2), bw, bh);
  }

  /** Phase 17: glide only (no bounce, dust or camera lerp) when the system asks for less motion. */
  private reducedMotion(): boolean {
    return this.reducedMotionQuery?.matches ?? false;
  }

  /**
   * Phase 17: glides a sprite to a square with a linear tween (one continuous glide while a key is held),
   * and marks it as walking so its body bobs and leans. Far jumps (portals, respawns) snap.
   */
  private glideTo(
    outer: Phaser.GameObjects.Container,
    body: Phaser.GameObjects.Container | null,
    x: number,
    y: number,
    duration: number,
    onUpdate?: () => void
  ): boolean {
    this.tweens.killTweensOf(outer);
    const far = Math.abs(x - outer.x) + Math.abs(y - outer.y) > TILE_SIZE * 2.5;
    if (far) {
      outer.setPosition(x, y);
      onUpdate?.();
      return false;
    }
    const dx = Math.sign(x - outer.x);
    this.tweens.add({
      targets: outer,
      x,
      y,
      duration,
      ease: 'Linear',
      onUpdate: () => onUpdate?.(),
      onComplete: () => onUpdate?.(),
    });
    if (body && !this.reducedMotion()) {
      let anim = this.walkAnims.get(outer);
      if (!anim) {
        anim = { body, movingUntil: 0, stepMs: duration, dir: 0, phase: 0 };
        this.walkAnims.set(outer, anim);
      }
      anim.body = body;
      anim.stepMs = duration;
      // A little grace so held-key steps chain into one bounce without settling in between.
      anim.movingUntil = this.time.now + duration + 45;
      anim.dir = dx;
    }
    return true;
  }

  /** Phase 17: bob up/down and lean toward the direction while moving; settle back when stopped. */
  private tickWalkAnims(time: number, delta: number): void {
    if (this.walkAnims.size === 0) return;
    const settle = Math.min(1, delta / 70);
    for (const [outer, anim] of this.walkAnims) {
      const body = anim.body;
      if (!outer.active || !body.active) {
        this.walkAnims.delete(outer);
        continue;
      }
      const moving = time < anim.movingUntil;
      let targetY = 0;
      let targetAngle = 0;
      if (moving) {
        anim.phase += (delta / anim.stepMs) * Math.PI;
        targetY = -Math.abs(Math.sin(anim.phase)) * WALK_BOB_PX;
        targetAngle = anim.dir * WALK_LEAN_DEG;
        body.y = targetY;
      } else {
        anim.phase = 0;
        body.y += (targetY - body.y) * settle;
      }
      body.angle += (targetAngle - body.angle) * settle;
      if (!moving && Math.abs(body.y) < 0.05 && Math.abs(body.angle) < 0.05) {
        body.y = 0;
        body.angle = 0;
        this.walkAnims.delete(outer);
      }
    }
  }

  /** Phase 17: small dust puff at the feet (not on low quality or reduced motion). */
  private spawnDust(x: number, y: number): void {
    if (this.quality === 'low' || this.reducedMotion()) return;
    const puff = this.add
      .ellipse(x, y + TILE_SIZE * 0.32, TILE_SIZE * 0.3, TILE_SIZE * 0.14, 0xd8cba8, 0.55)
      .setDepth(9);
    this.tweens.add({
      targets: puff,
      alpha: 0,
      scaleX: 1.7,
      scaleY: 1.4,
      y: puff.y - TILE_SIZE * 0.08,
      duration: DUST_FADE_MS,
      ease: 'Quad.easeOut',
      onComplete: () => puff.destroy(),
    });
  }

  /** Phase 16: the camera follows my player (snaps on a new map). */
  private followMyPlayer(snap: boolean): void {
    const cam = this.cameras?.main;
    const bundle = this.myPlayerId ? this.playerSprites.get(this.myPlayerId) : undefined;
    if (!cam || !bundle) return;
    const lerp = this.reducedMotion() ? 1 : CAMERA_LERP;
    if (this.followedContainer !== bundle.container) {
      cam.startFollow(bundle.container, true, lerp, lerp);
      this.followedContainer = bundle.container;
    } else {
      cam.setLerp(lerp, lerp);
    }
    if (snap) cam.centerOn(bundle.container.x, bundle.container.y);
    this.refreshDomLabels(true);
  }

  /** Phase 16: builds a fixed-pixel marker at (0,0) and puts it in a container scaled to the square size. */
  private scaledMarker(cx: number, cy: number, build: () => void): void {
    const start = this.propObjects.length;
    build();
    const parts = this.propObjects.splice(start);
    if (parts.length === 0) return;
    const depthOf = (o: Phaser.GameObjects.GameObject): number => (o as unknown as { depth?: number }).depth ?? 0;
    parts.sort((a, b) => depthOf(a) - depthOf(b));
    const depth = Math.min(...parts.map(depthOf));
    const container = this.add.container(cx, cy, parts).setScale(ART_SCALE).setDepth(depth);
    this.propObjects.push(container);
  }

  public create(): void {
    this.isSceneReady = true;
    this.cameras.main.setRoundPixels(true);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.isSceneReady = false;
      if (this.domBannerTimer !== null) {
        window.clearTimeout(this.domBannerTimer);
        this.domBannerTimer = null;
      }
      this.domOverlayEl?.remove();
      this.domOverlayEl = null;
      this.domTooltipEl = null;
      this.domBannerEl = null;
      this.domPortalEls = [];
    });

    this.scale.on('resize', () => {
      this.syncDomOverlayBounds();
    });
    // Phase 16: DOM labels follow the camera
    this.events.on(Phaser.Scenes.Events.RENDER, () => this.refreshDomLabels());

    if (this.input.keyboard) {
      this.cursors = this.input.keyboard.createCursorKeys();
      this.wasd = {
        W: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W),
        A: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A),
        S: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S),
        D: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D),
      };
    }

    this.mapLayer = this.add.graphics().setDepth(1);
    this.shadowLayer = this.add.graphics().setDepth(2);

    this.clickMarker = this.add
      .circle(0, 0, TILE_SIZE * 0.28, 0xf0b44c, 0.2)
      .setStrokeStyle(2, 0xf0b44c, 0.9)
      .setDepth(8)
      .setVisible(false);

    this.ensureDomOverlay();

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (this.inputBlocked || !this.room || this.room.phase !== 'playing') return;
      const tx = Math.floor(pointer.worldX / TILE_SIZE);
      const ty = Math.floor(pointer.worldY / TILE_SIZE);
      if (tx < 0 || ty < 0 || tx >= this.room.map.width || ty >= this.room.map.height) return;
      // Phase 28: tap a villager, its name or its head (one square up) to talk, walking there first
      const at = pointer.event instanceof MouseEvent ? pointer.event : (pointer.event as TouchEvent).changedTouches?.[0];
      const npc =
        this.npcs.at(tx, ty) ??
        (at ? this.npcs.atLabel(at.clientX, at.clientY) : null) ??
        (this.isWalkableTile(tx, ty) ? null : this.npcs.at(tx, ty + 1));
      if (npc) {
        if (this.npcs.isNear(npc)) {
          this.clearClickTarget();
          this.onTalk?.(npc);
        } else {
          this.clickRetries = 0;
          this.walkToNpc(npc);
        }
        return;
      }
      // Phase 29: on a phone the first tap says who the enemy is, the second one walks there
      if (pointer.wasTouch && this.patrols.tap(pointer.worldX, pointer.worldY, this.time.now)) return;
      if (!this.isWalkableTile(tx, ty)) return;

      this.talkTo = null;
      this.clickRetries = 0;
      this.planClickPath({ x: tx, y: ty });
    });

    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      this.mouseOnMap = !pointer.wasTouch;
      if (!this.room || !this.domTooltipEl) return;
      const tx = Math.floor(pointer.worldX / TILE_SIZE);
      const ty = Math.floor(pointer.worldY / TILE_SIZE);
      const hoverKey = `${tx},${ty}`;
      if (hoverKey === this.lastHoverTileKey) return;
      this.lastHoverTileKey = hoverKey;

      if (tx < 0 || ty < 0 || tx >= this.room.map.width || ty >= this.room.map.height) {
        this.domTooltipEl.style.display = 'none';
        return;
      }

      const tile = this.room.map.tiles[ty]?.[tx];
      let tip: string | null = null;
      if (tile === 'portal') {
        const portal = this.room.map.portals.find((p) => p.x === tx && p.y === ty);
        tip = portal ? `Portal ${this.portalLabelText(portal)}` : 'Portal';
      } else if (tile === 'event') {
        tip = 'Evento (clic o camina aquí)';
      } else if (tile === 'combat') {
        tip = 'Combate (clic o camina aquí)';
      } else if (tile === 'shop') {
        tip = 'Tienda (clic o camina aquí)';
      } else if (tile === 'minigame') {
        tip = 'Minijuego (clic o camina aquí)';
      } else if (tile === 'spring') {
        tip = 'Fuente Curativa (+8 Vida)';
      } else if (tile === 'secret_question') {
        tip = 'Enigma Secreto (?)';
      } else if (tile === 'boss') {
        const left = (this.room.bossReadyAt ?? 0) - Date.now();
        tip = left > 0 ? `El jefe vuelve en ${countdown(left)}` : 'Jefe por turnos (2 llaves de monstruo)';
      } else if (tile === 'captain') {
        const cap = AREA_CAPTAINS[this.room.map.id];
        tip = cap ? `Capitán: ${cap.name} (fragmento de llave + objeto raro)` : 'Capitán';
      } else if (tile === 'slot') {
        tip = 'Slot machine (10 + 2 x nivel monedas)';
      } else if (tile === 'chest') {
        const chest = this.room.map.chests?.find((c) => c.x === tx && c.y === ty);
        tip = chest ? `Cofre ${RARITY_LABELS[chest.rarity]} (clic o camina aquí)` : 'Cofre';
      }

      if (!tip) {
        this.domTooltipEl.style.display = 'none';
        return;
      }

      this.domTooltipEl.textContent = tip;
      this.positionDomLabel(
        this.domTooltipEl,
        tx * TILE_SIZE + TILE_SIZE / 2,
        ty * TILE_SIZE - 8
      );
      this.domTooltipEl.style.display = 'block';
    });

    this.input.on('gameout', () => {
      this.mouseOnMap = false;
      this.lastHoverTileKey = '';
      if (this.domTooltipEl) this.domTooltipEl.style.display = 'none';
    });

    if (this.room) {
      this.redrawMap();
      this.syncPlayers(this.room.players, true);
      this.syncRoamingMonsters(this.room.roamingMonsters ?? []);
      this.npcs.sync(this.room);
      this.patrols.sync(this.room.patrols ?? []);
      this.questThings.sync(this.room);
      this.syncBlueCreature(this.room.blueCreature ?? null);
      this.syncGmObjects(this.room.gmChests ?? [], this.room.gmBoss ?? null);
      this.showRegionBanner(this.room.map.name, this.room.map.subtitle);
    }

    // Phase 27B: the pictures usually arrive before the first map; if not, draw it again once
    const drawnWith = groundArtCount();
    void loadGroundArt().then(() => {
      if (this.isSceneReady && this.renderedRegionId !== null && groundArtCount() !== drawnWith) this.redrawMap();
    });
  }

  public update(time: number, delta: number): void {
    this.decor.cull(this.cameras.main);
    this.animateMap(time, delta);
    this.tickWalkAnims(time, delta);
    this.tickBossTimers();
    this.showPatrolNames(time);
    if (this.inputBlocked || !this.room || this.room.phase !== 'playing' || !this.onMoveRequest) {
      return;
    }
    const activeTag = document.activeElement?.tagName;
    if (activeTag === 'INPUT' || activeTag === 'TEXTAREA') {
      return;
    }
    if (this.talkTo && this.npcs.isNear(this.talkTo) && this.predictedSteps.length === 0) {
      const id = this.talkTo;
      this.clearClickTarget();
      this.onTalk?.(id);
      return;
    }
    if (time - this.lastMoveSentAt < MOVE_COOLDOWN_MS || this.mustWaitForServer()) return;

    const keyDir = this.readDirectionInput();
    if (keyDir) {
      this.clearClickTarget();
      this.sendStep(keyDir, time);
      return;
    }

    const clickDir = this.readClickStepDirection();
    if (clickDir) this.sendStep(clickDir, time);
  }

  /** Phase 30: the light of the sky, weather, critters, water and wind. */
  private animateMap(time: number, delta: number): void {
    const paused = this.inputBlocked;
    if (!paused && this.quality !== 'low' && !this.reducedMotion()) this.decor.sway(time);
    const players = [...this.playerSprites.values()].map((b) => ({ x: b.tileX, y: b.tileY }));
    this.living.update(time, delta, this.cameras.main, players, paused);
    for (const { when, parts } of this.timedSigns) {
      const show = isTime(when, serverNow());
      if (parts[0].visible !== show) for (const part of parts) part.setVisible(show);
    }
  }

  /** Phase 29: the name of the enemy under the mouse (the camera and the enemy move under it). */
  private showPatrolNames(time: number): void {
    const mouse = this.input.mousePointer;
    if (this.mouseOnMap) mouse.updateWorldPoint(this.cameras.main);
    this.patrols.showNames(this.mouseOnMap ? { x: mouse.worldX, y: mouse.worldY } : null, time);
  }

  private clearClickTarget(): void {
    this.talkTo = null;
    this.clickTarget = null;
    this.clickPath = [];
    this.clickMarker?.setVisible(false);
  }

  /** Phase 28: goes next to a villager (its own square is blocked, so the way ends beside it). */
  private walkToNpc(id: string): void {
    const spot = this.npcs.spotOf(id);
    if (!spot) return;
    this.planClickPath(spot);
    if (this.clickTarget) this.talkTo = id;
  }

  /** Works out the way to a square; when it cannot be reached, to the closest one that can. */
  private planClickPath(target: Step): void {
    const map = this.room?.map;
    const me = this.myPlayerId ? this.playerSprites.get(this.myPlayerId) : undefined;
    if (!map || !me) return;
    const signs = new Set((map.signs ?? []).map((s) => `${s.x},${s.y}`));
    this.clickPath = findPath(
      {
        width: map.width,
        height: map.height,
        walkable: (x, y) => this.isWalkableTile(x, y),
        avoid: (x, y) => !isOpenGround(map.tiles[y][x]) || signs.has(`${x},${y}`) || this.patrols.at(x, y) !== null,
      },
      { x: me.tileX, y: me.tileY },
      target
    );
    const end = this.clickPath.at(-1);
    if (!end) {
      this.clearClickTarget();
      return;
    }
    this.clickTarget = end;
    this.clickMarker
      ?.setPosition(end.x * TILE_SIZE + TILE_SIZE / 2, end.y * TILE_SIZE + TILE_SIZE / 2)
      .setVisible(true);
  }

  private isWalkableTile(x: number, y: number): boolean {
    if (!this.room) return false;
    const { map } = this.room;
    if (x < 0 || y < 0 || x >= map.width || y >= map.height) return false;
    const tile = map.tiles[y]?.[x];
    return tile !== 'wall' && tile !== 'water' && !decorBlocked(map).has(`${x},${y}`) && !this.npcs.at(x, y);
  }

  private readClickStepDirection(): Direction | null {
    if (!this.clickTarget || !this.room || !this.myPlayerId) return null;
    // Phase 17: from the square shown on screen (my steps appear before the server answers)
    const me = this.playerSprites.get(this.myPlayerId);
    if (!me) return null;
    const meX = me.tileX;
    const meY = me.tileY;

    if (this.clickTarget.x === meX && this.clickTarget.y === meY) {
      // The villager walked away meanwhile: follow it a few times
      const npc = this.talkTo;
      if (npc && this.npcs.isNear(npc)) return null;
      if (npc && ++this.clickRetries <= MAX_CLICK_RETRIES) {
        this.walkToNpc(npc);
        return null;
      }
      this.clearClickTarget();
      return null;
    }

    // The next square must still be next to me: the server can move me and a door can close
    const isNext = (p: Step | undefined): boolean =>
      p !== undefined && Math.abs(p.x - meX) + Math.abs(p.y - meY) === 1 && this.isWalkableTile(p.x, p.y);
    if (!isNext(this.clickPath[0])) {
      this.clickRetries += 1;
      if (this.clickRetries > MAX_CLICK_RETRIES) this.clearClickTarget();
      else if (this.talkTo) this.walkToNpc(this.talkTo);
      else this.planClickPath(this.clickTarget);
    }
    // Phase 29: an enemy walked onto the way: around it, unless it is where I am going
    const ahead = this.clickPath[0];
    if (ahead && this.patrols.at(ahead.x, ahead.y) && (ahead.x !== this.clickTarget?.x || ahead.y !== this.clickTarget.y)) {
      if (this.talkTo) this.walkToNpc(this.talkTo);
      else if (this.clickTarget) this.planClickPath(this.clickTarget);
    }
    const next = this.clickPath.shift();
    if (!next) return null;
    if (next.x !== meX) return next.x > meX ? 'right' : 'left';
    return next.y > meY ? 'down' : 'up';
  }

  private readDirectionInput(): Direction | null {
    if (this.cursors?.up.isDown || this.wasd?.W.isDown) return 'up';
    if (this.cursors?.down.isDown || this.wasd?.S.isDown) return 'down';
    if (this.cursors?.left.isDown || this.wasd?.A.isDown) return 'left';
    if (this.cursors?.right.isDown || this.wasd?.D.isDown) return 'right';
    return null;
  }

  private clearPropObjects(): void {
    for (const obj of this.propObjects) {
      this.tweens.killTweensOf(obj);
      if (obj instanceof Phaser.GameObjects.Container) this.tweens.killTweensOf(obj.list);
      obj.destroy();
    }
    this.propObjects = [];
    this.timedSigns = [];
    this.decor.clear();
    this.living.clear();
    this.npcs.clear();
    this.patrols.clear();
    this.questThings.clear();
    for (const el of this.domPortalEls) {
      el.remove();
    }
    this.domPortalEls = [];
  }

  private syncSoonTeaser(regionId: string): void {
    const overlay = this.ensureDomOverlay();
    if (!overlay) return;

    if (regionId !== 'nave-rota') {
      this.domSoonEl?.remove();
      this.domSoonEl = null;
      return;
    }

    if (!this.domSoonEl) {
      const el = document.createElement('div');
      el.className = 'map-soon-teaser';
      el.textContent = 'soon...';
      overlay.appendChild(el);
      this.domSoonEl = el;
    }
  }

  private rebuildPlayerSprites(): void {
    for (const bundle of this.playerSprites.values()) {
      this.tweens.killTweensOf(bundle.avatar);
      this.tweens.killTweensOf(bundle.container);
      bundle.labelEl?.remove();
      bundle.container.destroy();
    }
    this.playerSprites.clear();

    if (this.room) {
      this.syncPlayers(this.room.players, true);
    }
  }

  private releaseBakes(): void {
    for (const { key, image } of this.bakedChunks) {
      image.destroy();
      if (this.textures.exists(key)) this.textures.remove(key);
    }
    this.bakedChunks = [];
  }

  /**
   * Phase 17: draws a layer once into a plain canvas, then cuts it into textures of at most
   * BAKE_CHUNK_PX per side, so an 80x60 map (3840x2880) never needs one texture over the WebGL limit.
   */
  private bakeLayerInChunks(
    layer: Phaser.GameObjects.Graphics,
    keyBase: string,
    width: number,
    height: number,
    depth: number,
    /** Draws on the canvas before the layer. */
    under?: (ctx: CanvasRenderingContext2D) => void
  ): void {
    const full = document.createElement('canvas');
    full.width = width;
    full.height = height;
    if (under) {
      // Same options as generateTexture: the first getContext decides them
      const ctx = full.getContext('2d', { willReadFrequently: true });
      if (ctx) under(ctx);
    }
    layer.setVisible(true).setActive(true);
    layer.generateTexture(full, width, height);
    for (let cy = 0; cy < height; cy += BAKE_CHUNK_PX) {
      for (let cx = 0; cx < width; cx += BAKE_CHUNK_PX) {
        const w = Math.min(BAKE_CHUNK_PX, width - cx);
        const h = Math.min(BAKE_CHUNK_PX, height - cy);
        const key = `${keyBase}-${cx}-${cy}`;
        if (this.textures.exists(key)) this.textures.remove(key);
        const tex = this.textures.createCanvas(key, w, h);
        if (!tex) continue;
        tex.context.drawImage(full, cx, cy, w, h, 0, 0, w, h);
        tex.refresh();
        const image = this.add.image(cx, cy, key).setOrigin(0, 0).setDepth(depth);
        this.bakedChunks.push({ key, image });
      }
    }
    // Free the big canvas right away (Chromebooks are short on memory).
    full.width = 0;
    full.height = 0;
  }

  /** Flatten tile drawing into images so Chromebooks are not replaying hundreds of fills every frame. */
  private bakeStaticMap(quality: GraphicsQuality): void {
    if (!this.mapLayer || !this.room) return;
    const { map } = this.room;
    const width = map.width * TILE_SIZE;
    const height = map.height * TILE_SIZE;

    this.releaseBakes();
    this.bakeLayerInChunks(this.mapLayer, `bake-map-${map.id}-${quality}`, width, height, 1, (ctx) =>
      paintGroundPictures(ctx, map)
    );
    this.mapLayer.clear();
    this.mapLayer.setVisible(false).setActive(false);

    if (this.shadowLayer) {
      if (quality === 'high') {
        this.bakeLayerInChunks(this.shadowLayer, `bake-shadow-${map.id}-${quality}`, width, height, 2);
      }
      this.shadowLayer.clear();
      this.shadowLayer.setVisible(false).setActive(false);
    }
  }

  private drawWallShadow(s: Phaser.GameObjects.Graphics, map: RegionMap, x: number, y: number, q: GraphicsQuality): void {
    const below = map.tiles[y + 1]?.[x];
    if (!below || below === 'wall') return;
    s.fillStyle(0x000000, q === 'high' ? 0.28 : 0.18);
    s.fillRect(x * ART_TILE_SIZE, (y + 1) * ART_TILE_SIZE, ART_TILE_SIZE, q === 'high' ? 10 : 7);
  }

  private redrawMap(): void {
    if (!this.mapLayer || !this.shadowLayer || !this.room) return;
    const { map } = this.room;
    const palette = THEME_PALETTES[map.theme] ?? THEME_PALETTES.verdant;
    const q = this.quality;
    const textRes = this.getTextResolution();

    this.renderedRegionId = map.id;
    this.renderedSwitchKey = map.switchKey ?? '';
    this.clearClickTarget();
    this.mapLayer.clear();
    this.shadowLayer.clear();
    this.clearPropObjects();
    this.syncSoonTeaser(map.id);

    const g = this.mapLayer;
    const s = this.shadowLayer;
    // Phase 16: tiles are drawn in 64 px art units and scaled to B when baked
    const B = ART_TILE_SIZE;
    g.save();
    g.scaleCanvas(ART_SCALE, ART_SCALE);
    s.save();
    s.scaleCanvas(ART_SCALE, ART_SCALE);

    for (let y = 0; y < map.height; y++) {
      for (let x = 0; x < map.width; x++) {
        const tile: TileType = map.tiles[y][x];
        const px = x * B;
        const py = y * B;
        const wx = x * TILE_SIZE + TILE_SIZE / 2;
        const wy = y * TILE_SIZE + TILE_SIZE / 2;
        const rnd = hash2D(x, y);

        const ground = groundUnder(map, x, y);
        // Phase 27B: the picture is painted when the map is baked, under this layer
        const picture = groundPicture(map, x, y);
        if (
          (tile === ground && tile !== 'path') ||
          tile === 'event' ||
          tile === 'combat' ||
          tile === 'shop' ||
          tile === 'chest' ||
          tile === 'minigame' ||
          tile === 'spring' ||
          tile === 'secret_question' ||
          tile === 'slot' ||
          tile === 'boss' ||
          tile === 'captain'
        ) {
          // Phase 27: every ground type varies a little from square to square
          if (!picture) drawGround(g, map, ground, x, y, palette, q);

          // Extra terrain detail is high quality only. It is baked once, but it
          // still makes region changes heavier on Chromebooks.
          if (!picture && ground === 'grass' && q === 'high' && rnd < 0.42) {
            const dx = px + 14 + Math.floor(rnd * 30);
            const dy = py + 14 + Math.floor(hash2D(y, x) * 30);

            if (map.theme === 'verdant') {
              g.fillStyle(palette.grassDetail, 0.7);
              g.fillRect(dx, dy, 3, 7);
              g.fillRect(dx + 5, dy + 2, 3, 5);
              if (q === 'high' && rnd < 0.14) {
                g.fillStyle(0xf2e894, 0.9);
                g.fillCircle(dx + 9, dy + 1, 2.5);
              }
            } else if (map.theme === 'desert') {
              g.fillStyle(palette.grassDetail, 0.5);
              g.fillRoundedRect(dx - 8, dy, 18, 3, 1.5);
              if (q === 'high') {
                g.fillStyle(palette.grassAccent, 0.45);
                g.fillRoundedRect(dx - 6, dy - 2, 12, 2, 1);
              }
            } else if (map.theme === 'frost') {
              g.fillStyle(palette.grassAccent, 0.75);
              g.fillCircle(dx, dy, 2.5);
              if (q === 'high') {
                g.fillStyle(palette.grassDetail, 0.45);
                g.fillEllipse(dx + 6, dy + 8, 12, 5);
              }
            } else if (map.theme === 'spaceship') {
              g.fillStyle(palette.pathStoneA, 0.55);
              g.fillRect(dx - 4, dy, 14, 3);
              if (q === 'high' && rnd < 0.22) {
                g.fillStyle(palette.grassAccent, 0.85);
                g.fillCircle(dx + 10, dy - 4, 2);
              }
            } else {
              g.fillStyle(palette.grassAccent, 0.65);
              g.fillCircle(dx, dy, 2);
              if (q === 'high' && rnd < 0.16) {
                g.fillStyle(0xffffff, 0.75);
                g.fillCircle(dx + 12, dy - 6, 1.5);
              }
            }
          }

          if (tile === 'event') {
            this.scaledMarker(wx, wy, () => this.spawnEventMarker(0, 0, palette));
          } else if (tile === 'combat') {
            this.scaledMarker(wx, wy, () => this.spawnCombatMarker(0, 0));
          } else if (tile === 'shop') {
            this.scaledMarker(wx, wy, () => this.spawnShopMarker(0, 0));
          } else if (tile === 'minigame') {
            this.scaledMarker(wx, wy, () => this.spawnMinigameMarker(0, 0));
          } else if (tile === 'spring') {
            this.scaledMarker(wx, wy, () => this.spawnSpringMarker(0, 0));
          } else if (tile === 'secret_question') {
            this.scaledMarker(wx, wy, () => this.spawnSecretQuestionMarker(0, 0));
          } else if (tile === 'slot') {
            this.scaledMarker(wx, wy, () => this.spawnSlotMarker(0, 0));
            this.spawnSlotLabel(wx, wy);
          } else if (tile === 'boss') {
            this.scaledMarker(wx, wy, () => this.spawnBossMarker(0, 0));
            this.spawnBossTimer(wx, wy);
          } else if (tile === 'captain') {
            this.scaledMarker(wx, wy, () => this.spawnCaptainMarker(0, 0, map.id));
          } else if (tile === 'chest') {
            const chest = map.chests?.find((c) => c.x === x && c.y === y);
            this.scaledMarker(wx, wy, () => this.spawnChestMarker(0, 0, chest?.rarity ?? 'comun'));
          }
        } else if (picture) {
          if (picture === 'wall' && !isCave(map.theme)) this.drawWallShadow(s, map, x, y, q);
        } else if (tile === 'path') {
          g.fillStyle(palette.pathBase, 1);
          g.fillRect(px, py, B, B);

          if (q === 'low') {
            g.fillStyle(palette.pathStoneA, 0.55);
            g.fillRect(px + 6, py + 6, B - 12, B - 12);
          } else {
            // Cobblestone pavers
            g.fillStyle(palette.pathStoneA, 1);
            g.fillRoundedRect(px + 4, py + 4, 26, 25, 6);
            g.fillRoundedRect(px + 33, py + 32, 27, 28, 6);

            g.fillStyle(palette.pathStoneB, 1);
            g.fillRoundedRect(px + 33, py + 4, 27, 25, 6);
            g.fillRoundedRect(px + 4, py + 32, 26, 28, 6);

            if (q === 'high') {
              // Subtle bevel highlight
              g.fillStyle(0xffffff, 0.11);
              g.fillRoundedRect(px + 7, py + 6, 20, 4, 2);
              g.fillRoundedRect(px + 36, py + 34, 21, 4, 2);
            }
          }
        } else if (tile === 'wall') {
          g.fillStyle(palette.wallFace, 1);
          g.fillRect(px, py, B, B);

          if (q !== 'high') {
            g.fillStyle(palette.wallTop, 1);
            g.fillRect(px + 4, py + 4, B - 8, B - 14);
          } else {
            g.fillStyle(palette.wallTop, 1);
            g.fillRoundedRect(px + 3, py + 3, B - 6, B - 14, 6);

            if (q === 'high') {
              g.fillStyle(palette.wallHighlight, 0.85);
              g.fillRoundedRect(px + 5, py + 4, B - 10, 6, 3);
            }

            // Stone brick seam
            g.lineStyle(1, 0x000000, 0.28);
            g.lineBetween(px + 6, py + B - 14, px + B - 6, py + B - 14);
            g.lineBetween(px + B / 2, py + 8, px + B / 2, py + B - 14);

            // Soft shadow onto walkable tile below
            this.drawWallShadow(s, map, x, y, q);
          }
        } else if (tile === 'water') {
          g.fillStyle(palette.waterDeep, 1);
          g.fillRect(px, py, B, B);

          if (q === 'low') {
            g.fillStyle(palette.waterBase, 1);
            g.fillRect(px + 4, py + 4, B - 8, B - 8);
          } else {
            g.fillStyle(palette.waterBase, 1);
            g.fillRoundedRect(px + 3, py + 3, B - 6, B - 6, 8);

            g.fillStyle(palette.waterHighlight, 0.42);
            g.fillRoundedRect(px + 11, py + 18, 22, 4, 2);
            g.fillRoundedRect(px + 25, py + 39, 26, 4, 2);

            if (q === 'high' && rnd < 0.5) {
              g.fillStyle(0xffffff, 0.38);
              g.fillCircle(px + 18, py + 42, 2);
            }
          }
        } else if (tile === 'portal' && map.portals.some((p) => p.door && p.x === x && p.y === y)) {
          // Phase 28: the door of a house: a mat on the floor
          g.fillStyle(0x3f2a1a, 1);
          g.fillRect(px, py, B, B);
          g.fillStyle(0x8a5a2b, 1);
          g.fillRoundedRect(px + 8, py + 14, B - 16, B - 28, 6);
          g.fillStyle(0xc68a48, 1);
          g.fillRect(px + 14, py + 22, B - 28, 5);
          g.fillRect(px + 14, py + B - 27, B - 28, 5);
        } else if (tile === 'portal') {
          g.fillStyle(palette.pathBase, 1);
          g.fillRect(px, py, B, B);
          g.fillStyle(palette.portalBase, 0.92);
          if (q === 'low') {
            g.fillRect(px + 5, py + 5, B - 10, B - 10);
          } else {
            g.fillRoundedRect(px + 4, py + 4, B - 8, B - 8, 12);
          }
        }

        if (q === 'high' && !picture) {
          g.lineStyle(1, 0x000000, 0.08);
          g.strokeRect(px, py, B, B);
        }
      }
    }

    // Phase 27: soft shadow at the foot of what stands on the ground, except the houses
    s.fillStyle(0x000000, 0.24);
    for (const piece of map.decor ?? []) {
      const def = DECOR_BY_ID[piece.id];
      if (def?.layer === 'stand' && !def.fill && !piece.id.startsWith('house_')) s.fillEllipse((piece.x + def.w / 2) * B, (piece.y + 1) * B - 6, def.w * B * 1.04, 24);
    }

    g.restore();
    s.restore();

    this.bakeStaticMap(q);
    this.decor.build(map);
    this.living.build(map, q, this.reducedMotion());

    this.spawnQuestBoards(map);

    // Portals & crisp destination labels
    const mapPixelWidth = map.width * TILE_SIZE;
    for (const portal of map.portals) {
      const cx = portal.x * TILE_SIZE + TILE_SIZE / 2;
      const cy = portal.y * TILE_SIZE + TILE_SIZE / 2;

      if (portal.door) {
        this.spawnDoor(portal, cx, cy);
        continue;
      }

      const ring = this.add
        .circle(cx, cy, TILE_SIZE * 0.34, palette.portalBase, 0.7)
        .setStrokeStyle(3, palette.portalGlow)
        .setDepth(5);
      const core = this.add.circle(cx, cy, TILE_SIZE * 0.12, palette.portalCore, 0.95).setDepth(7);

      if (q !== 'high') {
        this.propObjects.push(ring, core);
      } else {
        const aura = this.add.circle(cx, cy, TILE_SIZE * 0.44, palette.portalGlow, 0.22).setDepth(4);
        const innerRing = this.add
          .circle(cx, cy, TILE_SIZE * 0.22)
          .setStrokeStyle(2, palette.portalCore, 0.75)
          .setDepth(6);

        this.tweens.add({
          targets: aura,
          scale: { from: 0.9, to: 1.2 },
          alpha: { from: 0.18, to: 0.42 },
          duration: 1100,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        });

        this.tweens.add({
          targets: [ring, innerRing],
          scale: { from: 0.94, to: 1.06 },
          duration: 900,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        });

        this.propObjects.push(aura, ring, innerRing, core);
      }
      // Phase 27: a portal in the doorway of a house or a cave shows in front of it
      if (this.decor.covers(portal.x, portal.y)) {
        const parts = this.propObjects.slice(-(q === 'high' ? 4 : 2)) as Phaser.GameObjects.Arc[];
        parts.forEach((part, i) => part.setDepth(sortDepth(portal.y, SORT_ORDER.portal + i * 0.05)));
      }

      const aboveTile = map.tiles[portal.y - 1]?.[portal.x];
      const belowTile = map.tiles[portal.y + 1]?.[portal.x];
      const placeBelow =
        portal.y <= 1 || (aboveTile === 'wall' && belowTile !== undefined && belowTile !== 'wall');
      const labelY = placeBelow ? cy + TILE_SIZE * 0.625 : cy - TILE_SIZE * 0.625;
      const labelX = Math.max(76, Math.min(mapPixelWidth - 76, cx));

      this.addPortalLabel(portal, labelX, labelY);
    }
    if (map.interior) this.propObjects.push(...addInsideLight(this, map));

    // Phase 18: signs and NPCs (triggers placed in the editor)
    for (const sign of map.signs ?? []) {
      const cx = sign.x * TILE_SIZE + TILE_SIZE / 2;
      const cy = sign.y * TILE_SIZE + TILE_SIZE / 2;
      const shadow = this.add.ellipse(cx, cy + TILE_SIZE * 0.3, TILE_SIZE * 0.5, TILE_SIZE * 0.16, 0x000000, 0.25).setDepth(3);
      const icon = this.add
        .text(cx, cy, sign.icon, { fontSize: `${Math.round(TILE_SIZE * 0.62)}px` })
        .setOrigin(0.5, 0.55)
        .setResolution(textRes)
        .setDepth(6);
      this.propObjects.push(shadow, icon);
      if (sign.when) this.timedSigns.push({ when: sign.when, parts: [shadow, icon] });
    }

    this.npcs.sync(this.room);
    this.patrols.sync(this.room.patrols ?? []);
    this.questThings.sync(this.room);
    this.updateCameraBounds();
    this.refreshDomLabels(true);
  }

  private addPortalLabel(portal: PortalDef, x: number, y: number): void {
    const overlay = this.ensureDomOverlay();
    if (!overlay) return;
    const el = document.createElement('div');
    el.className = 'map-portal-label';
    el.textContent = this.portalLabelText(portal);
    this.positionDomLabel(el, x, y);
    overlay.appendChild(el);
    this.domPortalEls.push(el);
  }

  /** Phase 28: a door instead of a magic portal: warm light and an arrow, in front of the house. */
  private spawnDoor(portal: PortalDef, cx: number, cy: number): void {
    const inside = Boolean(this.room?.map.interior);
    const front = this.decor.covers(portal.x, portal.y);
    const light = this.add.ellipse(cx, cy + TILE_SIZE * 0.1, TILE_SIZE * 0.8, TILE_SIZE * 0.7, 0xfcd34d, 0.32);
    const arrow = this.add.triangle(cx, cy, 0, 12, 9, 0, 18, 12, 0xfff3c4, 0.95).setAngle(inside ? 180 : 0);
    [light, arrow].forEach((part, i) => part.setDepth(front ? sortDepth(portal.y, SORT_ORDER.portal + i * 0.05) : 4 + i));
    this.propObjects.push(light, arrow);
    if (this.quality === 'high' && !this.reducedMotion()) {
      this.tweens.add({ targets: light, alpha: { from: 0.2, to: 0.5 }, duration: 1100, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    }
    this.addPortalLabel(portal, cx, cy + TILE_SIZE * (inside ? -0.7 : 0.7));
  }

  private spawnShopMarker(cx: number, cy: number): void {
    const q = this.quality;
    const base = this.add
      .circle(cx, cy, q === 'low' ? 15 : 19, 0x133836, 0.9)
      .setStrokeStyle(2, 0x2dd4bf, 0.9)
      .setDepth(3);

    const coin = this.add
      .circle(cx, cy, 9, 0xf2b749, 1)
      .setStrokeStyle(2, 0xfff3c4, 0.95)
      .setDepth(4);

    const mark = this.add
      .text(cx, cy, '$', {
        fontFamily: CANVAS_FONT_FAMILY,
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#2b1c04',
        resolution: this.getTextResolution(),
      })
      .setOrigin(0.5)
      .setDepth(5);

    this.propObjects.push(base, coin, mark);
  }

  private spawnQuestBoards(map: PublicRoomState['map']): void {
    for (const obj of this.boardObjects) obj.destroy();
    this.boardObjects = [];
    for (const label of this.boardLabels) label.remove();
    this.boardLabels = [];

    const overlay = this.ensureDomOverlay();
    const spot = questBoardSpot(map);
    if (spot) {
      const cx = spot.x * TILE_SIZE + TILE_SIZE / 2;
      const cy = spot.y * TILE_SIZE + TILE_SIZE / 2;
      const k = ART_SCALE;
      const post = this.add.rectangle(cx, cy + 6 * k, 10 * k, 22 * k, 0x6b4f2a, 1).setDepth(4);
      const sign = this.add
        .rectangle(cx, cy - 8 * k, 28 * k, 16 * k, 0xf5e6c8, 1)
        .setStrokeStyle(2, 0x92400e, 1)
        .setDepth(5);
      this.boardObjects.push(post, sign);
      if (overlay) {
      const label = document.createElement('div');
      label.className = 'map-portal-label';
      label.textContent = 'Tablón';
      overlay.appendChild(label);
      this.positionDomLabel(label, cx, cy - 34 * ART_SCALE);
      this.boardLabels.push(label);
      }
    }
  }

  private spawnSlotMarker(cx: number, cy: number): void {
    const machine = this.add
      .rectangle(cx, cy, 36, 28, 0x1c1917, 1)
      .setStrokeStyle(2, 0xfbbf24, 0.95)
      .setDepth(4);
    const light = this.add.rectangle(cx, cy - 2, 22, 10, 0xfde68a, 0.9).setDepth(5);
    this.propObjects.push(machine, light);
  }

  /** Phase 16: the slot label is placed in world coordinates (the marker itself is scaled). */
  private spawnSlotLabel(cx: number, cy: number): void {
    const overlay = this.ensureDomOverlay();
    if (overlay) {
      const label = document.createElement('div');
      label.className = 'map-portal-label';
      label.textContent = 'Slot machine';
      overlay.appendChild(label);
      this.positionDomLabel(label, cx, cy - 36 * ART_SCALE);
      this.domPortalEls.push(label);
    }
  }

  /** Phase 21B: time left over a beaten boss's square (hidden while the boss is there). */
  private spawnBossTimer(cx: number, cy: number): void {
    const overlay = this.ensureDomOverlay();
    if (!overlay) return;
    const label = document.createElement('div');
    label.className = 'map-portal-label map-boss-timer';
    overlay.appendChild(label);
    this.positionDomLabel(label, cx, cy - 36 * ART_SCALE);
    this.domPortalEls.push(label);
    this.tickBossTimers();
  }

  private tickBossTimers(): void {
    const left = (this.room?.bossReadyAt ?? 0) - Date.now();
    const text = left > 0 ? `💤 ${countdown(left)}` : '';
    this.domPortalEls.forEach((el) => {
      if (!el.classList.contains('map-boss-timer')) return;
      if (el.textContent !== text) el.textContent = text;
      el.hidden = !text;
    });
  }

  private spawnMinigameMarker(cx: number, cy: number): void {
    const q = this.quality;
    const base = this.add
      .circle(cx, cy, q === 'low' ? 16 : 20, 0x312e81, 0.92)
      .setStrokeStyle(2.5, 0x22d3ee, 0.95)
      .setDepth(3);

    const star = this.add
      .polygon(
        cx,
        cy,
        [0, -12, 3.5, -3.5, 12, 0, 3.5, 3.5, 0, 12, -3.5, 3.5, -12, 0, -3.5, -3.5],
        0x22d3ee,
        0.95
      )
      .setStrokeStyle(1.5, 0xe0f2fe, 0.95)
      .setDepth(4);

    if (q === 'high') {
      this.tweens.add({
        targets: star,
        scale: { from: 0.92, to: 1.12 },
        angle: { from: -8, to: 8 },
        duration: 900,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }

    this.propObjects.push(base, star);
  }

  private spawnSpringMarker(cx: number, cy: number): void {
    const outer = this.add
      .circle(cx, cy, 18, 0x0e7490, 0.85)
      .setStrokeStyle(2, 0x22d3ee, 0.95)
      .setDepth(3);
    const inner = this.add.circle(cx, cy, 8, 0xa5f3fc, 0.95).setDepth(4);
    this.propObjects.push(outer, inner);
  }

  private spawnSecretQuestionMarker(cx: number, cy: number): void {
    const aura = this.add
      .circle(cx, cy, 22, 0x38bdf8, 0.25)
      .setStrokeStyle(2, 0xfbbf24, 0.95)
      .setDepth(4);
    const qText = this.add
      .text(cx, cy, '?', {
        fontFamily: CANVAS_FONT_FAMILY,
        fontSize: '20px',
        fontStyle: 'bold',
        color: '#fef08a',
        resolution: this.getTextResolution(),
      })
      .setOrigin(0.5)
      .setDepth(5);
    this.propObjects.push(aura, qText);
  }

  public syncBlueCreature(creature: { regionId: string; x: number; y: number } | null): void {
    if (!this.isSceneReady || !this.room) return;
    if (!creature || creature.regionId !== this.room.regionId) {
      if (this.blueCreatureSprite) {
        this.tweens.killTweensOf(this.blueCreatureSprite);
        this.blueCreatureSprite.destroy();
        this.blueCreatureSprite = null;
      }
      return;
    }

    const cx = creature.x * TILE_SIZE + TILE_SIZE / 2;
    const cy = creature.y * TILE_SIZE + TILE_SIZE / 2;
    if (!this.blueCreatureSprite) {
      // Small light-blue creature with bright white eyes
      const body = this.add
        .circle(0, 2, 12, 0x38bdf8, 1)
        .setStrokeStyle(2, 0xe0f2fe, 0.95);
      const eyeL = this.add.circle(-4, -1, 3, 0xffffff, 1);
      const eyeR = this.add.circle(4, -1, 3, 0xffffff, 1);
      // Phase 17: inner body bobs while gliding
      const inner = this.add.container(0, 0, [body, eyeL, eyeR]);
      this.blueCreatureSprite = this.add.container(cx, cy, [inner]).setScale(ART_SCALE);
    } else if (this.blueCreatureSprite.x !== cx || this.blueCreatureSprite.y !== cy) {
      const inner = this.blueCreatureSprite.list[0] as Phaser.GameObjects.Container | undefined;
      this.glideTo(this.blueCreatureSprite, inner ?? null, cx, cy, CREATURE_GLIDE_MS);
    }
    this.blueCreatureSprite.setDepth(sortDepth(creature.y, SORT_ORDER.creature));
  }

  /** Phase 19: Búsqueda del tesoro chests (sparkle) and the Asalto de jefe marker (pulsing crown). */
  public syncGmObjects(chests: GmChest[], boss: GmBossMarker | null): void {
    if (!this.isSceneReady) return;
    const wanted = new Map<string, { x: number; y: number; draw: () => Phaser.GameObjects.GameObject[] }>();
    for (const c of chests) {
      wanted.set(`c:${c.id}:${c.x},${c.y}`, { x: c.x, y: c.y, draw: () => this.gmChestParts(c.rarity) });
    }
    if (boss) {
      wanted.set(`b:${boss.id}:${boss.x},${boss.y}`, { x: boss.x, y: boss.y, draw: () => this.gmBossParts(boss.name) });
    }
    for (const [key, sprite] of this.gmSprites.entries()) {
      if (!wanted.has(key)) {
        this.tweens.killTweensOf(sprite);
        sprite.destroy();
        this.gmSprites.delete(key);
      }
    }
    for (const [key, w] of wanted.entries()) {
      if (this.gmSprites.has(key)) continue;
      const cx = w.x * TILE_SIZE + TILE_SIZE / 2;
      const cy = w.y * TILE_SIZE + TILE_SIZE / 2;
      const container = this.add.container(cx, cy, w.draw()).setDepth(sortDepth(w.y, SORT_ORDER.creature)).setScale(ART_SCALE);
      this.gmSprites.set(key, container);
      if (this.quality !== 'low') {
        this.tweens.add({
          targets: container,
          scale: { from: ART_SCALE, to: ART_SCALE * 1.1 },
          duration: 700,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        });
      }
    }
  }

  private gmChestParts(rarity: ItemRarity): Phaser.GameObjects.GameObject[] {
    const colors: Record<ItemRarity, { body: number; trim: number }> = {
      comun: { body: 0x7c5836, trim: 0x9ca3af },
      raro: { body: 0x1e40af, trim: 0x60a5fa },
      epico: { body: 0x581c87, trim: 0xc084fc },
      maldita: { body: 0x450a0a, trim: 0xb91c1c },
      legendario: { body: 0x92400e, trim: 0xfbbf24 },
      exclusivo: { body: 0x3b0764, trim: 0xd4a017 },
    };
    const c = colors[rarity];
    return [
      this.add.circle(0, 0, 24, 0xfde68a, 0.22).setStrokeStyle(2, 0xfde68a, 0.7),
      this.add.rectangle(0, 3, 24, 16, c.body, 1).setStrokeStyle(2, c.trim, 1),
      this.add.rectangle(0, -5, 26, 7, c.trim, 1),
      this.add.rectangle(0, 1, 5, 6, 0xfef3c7, 1),
      this.add.text(12, -22, '✨', { fontSize: '14px', fontFamily: CANVAS_FONT_FAMILY }).setOrigin(0.5),
    ];
  }

  private gmBossParts(name: string): Phaser.GameObjects.GameObject[] {
    return [
      this.add.circle(0, 0, 30, 0xb91c1c, 0.3),
      this.add.circle(0, 0, 22, 0x2a0a12, 0.95).setStrokeStyle(3, 0xf43f5e, 1),
      this.add.text(0, 0, enemyEmoji(name), { fontSize: '24px', fontFamily: CANVAS_FONT_FAMILY }).setOrigin(0.5),
      this.add.text(0, -28, '👑', { fontSize: '16px', fontFamily: CANVAS_FONT_FAMILY }).setOrigin(0.5),
    ];
  }

  /** Phase 29: only the monsters of an Invasión are drawn here. */
  public syncRoamingMonsters(monsters: Array<{ id: string; name: string; x: number; y: number; invader?: boolean }>): void {
    if (!this.isSceneReady) return;
    const activeIds = new Set(monsters.map((m) => m.id));
    for (const [id, sprite] of this.roamingSprites.entries()) {
      if (!activeIds.has(id)) {
        this.tweens.killTweensOf(sprite);
        sprite.destroy();
        this.roamingSprites.delete(id);
      }
    }

    for (const m of monsters) {
      const cx = m.x * TILE_SIZE + TILE_SIZE / 2;
      const cy = m.y * TILE_SIZE + TILE_SIZE / 2;
      let container = this.roamingSprites.get(m.id);
      if (!container) {
        // Phase 19: invasion monsters are purple
        const body = this.add
          .circle(0, 0, 14, m.invader ? 0x6d28d9 : 0x991b1b, 0.95)
          .setStrokeStyle(2, m.invader ? 0xf0abfc : 0xfca5a5, 0.95);
        const eyeL = this.add.circle(-4, -2, 2.5, 0xfef08a, 1);
        const eyeR = this.add.circle(4, -2, 2.5, 0xfef08a, 1);
        // Phase 17: inner body bobs while gliding
        const inner = this.add.container(0, 0, [body, eyeL, eyeR]);
        container = this.add.container(cx, cy, [inner]).setScale(ART_SCALE);
        this.roamingSprites.set(m.id, container);
      } else if (container.x !== cx || container.y !== cy) {
        const inner = container.list[0] as Phaser.GameObjects.Container | undefined;
        this.glideTo(container, inner ?? null, cx, cy, CREATURE_GLIDE_MS);
      }
      container.setDepth(sortDepth(m.y, SORT_ORDER.creature));
    }
  }

  private spawnChestMarker(cx: number, cy: number, rarity: ItemRarity): void {
    const chestColors: Record<ItemRarity, { body: number; trim: number }> = {
      comun: { body: 0x7c5836, trim: 0x9ca3af },
      raro: { body: 0x1e40af, trim: 0x60a5fa },
      epico: { body: 0x581c87, trim: 0xc084fc },
      maldita: { body: 0x450a0a, trim: 0xb91c1c },
      legendario: { body: 0x92400e, trim: 0xfbbf24 },
      exclusivo: { body: 0x3b0764, trim: 0xd4a017 },
    };
    const palette = chestColors[rarity];
    const base = this.add
      .circle(cx, cy, this.quality === 'low' ? 15 : 19, 0x0f121b, 0.72)
      .setStrokeStyle(2, palette.trim, 0.9)
      .setDepth(3);

    const box = this.add
      .rectangle(cx, cy + 2, 22, 15, palette.body, 1)
      .setStrokeStyle(2, palette.trim, 1)
      .setDepth(4);
    const lid = this.add
      .rectangle(cx, cy - 5, 24, 6, palette.trim, 0.95)
      .setDepth(5);
    const clasp = this.add.rectangle(cx, cy, 5, 6, 0xfef3c7, 1).setDepth(6);

    this.propObjects.push(base, box, lid, clasp);
  }

  private spawnBossMarker(cx: number, cy: number): void {
    const base = this.add
      .circle(cx, cy, 22, 0x2a0a12, 0.95)
      .setStrokeStyle(3, 0xfbbf24, 1)
      .setDepth(3);
    const skull = this.add.graphics().setDepth(5);
    skull.fillStyle(0xf8fafc, 1);
    skull.fillCircle(cx, cy - 2, 8);
    skull.fillStyle(0x1a0508, 1);
    skull.fillCircle(cx - 3, cy - 3, 1.6);
    skull.fillCircle(cx + 3, cy - 3, 1.6);
    skull.fillRect(cx - 3, cy + 1, 6, 2);
    const aura = this.add.circle(cx, cy, 28, 0x7f1d1d, 0.28).setDepth(2);
    this.propObjects.push(base, skull, aura);
  }

  /** Phase 13: area captain (silver ring with its portrait). */
  private spawnCaptainMarker(cx: number, cy: number, regionId: string): void {
    const base = this.add
      .circle(cx, cy, 22, 0x1e293b, 0.95)
      .setStrokeStyle(3, 0xcbd5e1, 1)
      .setDepth(3);
    const aura = this.add.circle(cx, cy, 28, 0x94a3b8, 0.25).setDepth(2);
    const cap = AREA_CAPTAINS[regionId];
    const face = this.add
      .text(cx, cy, cap ? enemyEmoji(cap.name) : '⚔️', { fontSize: '24px', fontFamily: CANVAS_FONT_FAMILY })
      .setOrigin(0.5)
      .setDepth(5);
    this.propObjects.push(base, aura, face);
    if (this.quality !== 'low') {
      this.tweens.add({
        targets: aura,
        scale: { from: 0.95, to: 1.12 },
        alpha: { from: 0.18, to: 0.38 },
        duration: 1100,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }
  }

  private spawnCombatMarker(cx: number, cy: number): void {
    const q = this.quality;
    const base = this.add
      .circle(cx, cy, q === 'low' ? 15 : 19, 0x3b1216, 0.86)
      .setStrokeStyle(2, 0xe05a47, 0.9)
      .setDepth(3);

    if (q === 'high') {
      const aura = this.add
        .circle(cx, cy, 24, 0xe05a47, 0.14)
        .setStrokeStyle(1.5, 0xff8575, 0.45)
        .setDepth(2);
      this.tweens.add({
        targets: aura,
        scale: { from: 0.94, to: 1.12 },
        alpha: { from: 0.12, to: 0.28 },
        duration: 1050,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
      this.propObjects.push(aura);
    }

    const swords = this.add.graphics().setDepth(4);
    swords.lineStyle(2.5, 0xf3d5d0, 1);
    swords.lineBetween(cx - 8, cy + 8, cx + 8, cy - 8);
    swords.lineBetween(cx - 8, cy - 8, cx + 8, cy + 8);
    swords.lineStyle(2, 0xf0b44c, 1);
    swords.lineBetween(cx - 9, cy + 4, cx - 4, cy + 9);
    swords.lineBetween(cx + 4, cy + 9, cx + 9, cy + 4);

    this.propObjects.push(base, swords);
  }

  private spawnEventMarker(cx: number, cy: number, palette: ThemePalette): void {
    const q = this.quality;

    if (q === 'high') {
      const runeHalo = this.add
        .circle(cx, cy, 24, palette.eventTile, 0.14)
        .setStrokeStyle(1.5, palette.eventGlow, 0.45)
        .setDepth(2);

      this.tweens.add({
        targets: runeHalo,
        scale: { from: 0.94, to: 1.1 },
        alpha: { from: 0.1, to: 0.25 },
        duration: 1200,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });

      this.propObjects.push(runeHalo);

      const pedestal = this.add
        .circle(cx, cy, 18, 0x1e2230, 0.72)
        .setStrokeStyle(2, palette.eventTile, 0.85)
        .setDepth(3);
      this.propObjects.push(pedestal);
    }

    const gem = this.add
      .polygon(cx, cy, [0, -11, 9, 0, 0, 11, -9, 0], palette.eventTile, 0.95)
      .setStrokeStyle(2, palette.eventGlow, 0.9)
      .setDepth(4);

    if (q === 'high') {
      this.tweens.add({
        targets: gem,
        y: cy - 4,
        scale: { from: 0.95, to: 1.08 },
        duration: 950,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }

    this.propObjects.push(gem);
  }

  private createHeroAvatar(playerClass: PlayerClass): Phaser.GameObjects.Container {
    const cfg = PLAYER_CLASSES[playerClass];
    const avatar = this.add.container(0, 0);
    const q = this.quality;

    if (q === 'high') {
      const shadow = this.add.ellipse(0, 18, 34, 14, 0x000000, 0.38);
      avatar.add(shadow);
    }

    // Cloak / torso
    const cloak = this.add
      .ellipse(0, 5, 28, 26, cfg.colorNum, 1)
      .setStrokeStyle(2, 0x10131c);
    avatar.add(cloak);

    if (playerClass === 'Fighter') {
      const helm = this.add.circle(0, -8, 11, 0xd1d7e0, 1).setStrokeStyle(2, 0x1c212b);
      const visor = this.add.rectangle(0, -7, 12, 4, 0x262c3a);
      const plume = this.add.ellipse(0, -20, 7, 10, cfg.colorNum, 1).setStrokeStyle(1.5, 0x10131c);

      const shield = this.add
        .polygon(-14, 4, [-6, -9, 6, -9, 6, 3, 0, 11, -6, 3], 0x9aa6b8, 1)
        .setStrokeStyle(2, 0xf0b44c);

      const blade = this.add.rectangle(15, -4, 4, 22, 0xe5ebf2).setStrokeStyle(1, 0x2a3140);
      const guard = this.add.rectangle(15, 6, 11, 3, 0xf0b44c);

      avatar.add([plume, helm, visor, shield, blade, guard]);
    } else if (playerClass === 'Wizard') {
      const head = this.add.circle(0, -6, 10, 0xf3d2b3, 1).setStrokeStyle(1.5, 0x1c212b);
      const hatBrim = this.add.ellipse(0, -13, 28, 9, 0x265899, 1).setStrokeStyle(1.5, 0x10131c);
      const hatCone = this.add
        .polygon(0, -22, [-10, 9, 0, -13, 10, 9], 0x3574c4, 1)
        .setStrokeStyle(1.5, 0x10131c);
      const hatBand = this.add.rectangle(0, -15, 16, 3, 0xf0b44c);

      const staff = this.add.rectangle(16, -2, 4, 34, 0x7c4e2d).setStrokeStyle(1, 0x29170a);
      const orbGlow = this.add.circle(16, -20, 8, 0x67e8f9, 0.35);
      const orb = this.add.circle(16, -20, 5, 0x67e8f9, 1).setStrokeStyle(1.5, 0xffffff);

      avatar.add([head, hatBrim, hatCone, hatBand, staff, orbGlow, orb]);
    } else {
      const hood = this.add.circle(0, -8, 11.5, 0x235e3e, 1).setStrokeStyle(2, 0x10131c);
      const face = this.add.circle(0, -7, 7, 0x1a1e29, 1);
      const eyes = this.add.rectangle(0, -8, 8, 2.5, 0xd7f9e6);

      const daggerL = this.add
        .polygon(-15, 2, [0, -10, 3, 4, -3, 4], 0xdce4ee, 1)
        .setStrokeStyle(1, 0x1c212b);
      daggerL.setAngle(-20);
      const daggerR = this.add
        .polygon(15, 2, [0, -10, 3, 4, -3, 4], 0xdce4ee, 1)
        .setStrokeStyle(1, 0x1c212b);
      daggerR.setAngle(20);

      avatar.add([hood, face, eyes, daggerL, daggerR]);
    }

    // Crisp class crest initial
    const crest = this.add
      .text(0, 7, cfg.initial, {
        fontFamily: CANVAS_FONT_FAMILY,
        fontSize: '16px',
        fontStyle: 'bold',
        color: '#ffffff',
        stroke: '#090b10',
        strokeThickness: 3,
        resolution: this.getTextResolution(),
      })
      .setOrigin(0.5);
    avatar.add(crest);

    if (q === 'high') {
      this.tweens.add({
        targets: avatar,
        y: -2.5,
        duration: 900,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }

    return avatar;
  }

  public syncPlayers(players: PublicPlayerState[], snapImmediately = false): void {
    if (!this.isSceneReady) return;

    const activeIds = new Set(players.map((p) => p.id));

    for (const [id, bundle] of this.playerSprites.entries()) {
      if (!activeIds.has(id)) {
        this.tweens.killTweensOf(bundle.avatar);
        this.tweens.killTweensOf(bundle.container);
        bundle.labelEl?.remove();
        bundle.container.destroy();
        this.playerSprites.delete(id);
      }
    }

    const overlay = this.ensureDomOverlay();

    for (const player of players) {
      let bundle = this.playerSprites.get(player.id);
      const tile = player.id === this.myPlayerId ? this.myTile(player) : player;
      const targetX = tile.x * TILE_SIZE + TILE_SIZE / 2;
      const targetY = tile.y * TILE_SIZE + TILE_SIZE / 2;

      if (!bundle) {
        const isMe = player.id === this.myPlayerId;
        const container = this.add.container(targetX, targetY);

        const ring = isMe
          ? this.add
              .ellipse(0, 16, 44, 22, 0xf0b44c, 0.22)
              .setStrokeStyle(2, 0xf0b44c, 0.9)
          : null;

        const avatar = this.createHeroAvatar(player.playerClass);

        // Phase 17: the body bobs and leans while walking; the ring stays on the ground
        const body = this.add.container(0, 0, [avatar]);
        if (ring) container.add(ring);
        container.add([body]);
        // Phase 16: the avatar fits one small square
        container.setScale(ART_SCALE);

        let labelEl: HTMLDivElement | null = null;
        if (overlay) {
          labelEl = document.createElement('div');
          labelEl.className = `map-player-label${isMe ? ' me' : ''}`;
          overlay.appendChild(labelEl);
          this.positionDomLabel(labelEl, targetX, targetY - TILE_SIZE * 0.6);
        }

        bundle = {
          container,
          body,
          avatar,
          ring,
          labelEl,
          tileX: tile.x,
          tileY: tile.y,
          steps: 0,
        };
        this.playerSprites.set(player.id, bundle);
      }

      bundle.container.setAlpha(player.connected ? 1 : 0.45);
      if (bundle.labelEl) {
        bundle.labelEl.textContent = player.connected ? player.name : `${player.name} (desc.)`;
        const title = titleForLevel(player.level ?? 1);
        if (title) {
          const titleEl = document.createElement('div');
          titleEl.className = 'player-title';
          titleEl.textContent = title;
          bundle.labelEl.appendChild(titleEl);
        }
        bundle.labelEl.style.opacity = player.connected ? '1' : '0.6';
      }

      if (bundle.tileX !== tile.x || bundle.tileY !== tile.y) {
        if (snapImmediately) {
          this.tweens.killTweensOf(bundle.container);
          bundle.tileX = tile.x;
          bundle.tileY = tile.y;
          bundle.container.setPosition(targetX, targetY);
          if (bundle.labelEl) {
            this.positionDomLabel(bundle.labelEl, targetX, targetY - TILE_SIZE * 0.6);
          }
        } else {
          this.hopPlayer(player.id, bundle, tile.x, tile.y);
        }
      }
      this.sortPlayer(player.id, bundle);
    }
    this.fadeDecor(snapImmediately);
    this.followMyPlayer(snapImmediately);
  }

  /** Phase 27: whoever stands lower on the screen is in front (my player wins ties). */
  private sortPlayer(playerId: string, bundle: PlayerSpriteBundle): void {
    if (playerId === this.myPlayerId) {
      this.npcs.setMe(bundle.tileX, bundle.tileY);
      this.questThings.setMe(bundle.tileX, bundle.tileY);
    }
    bundle.container.setDepth(sortDepth(bundle.tileY, playerId === this.myPlayerId ? SORT_ORDER.me : SORT_ORDER.friend));
  }

  private fadeDecor(instant = false): void {
    const at = [...this.playerSprites.values()].map((b) => ({ x: b.tileX, y: b.tileY }));
    this.decor.fadeFor(at, instant || this.reducedMotion() || this.quality === 'low');
  }

  /** Phase 17: my player hops to the next square as soon as the key is pressed (the server confirms later). */
  private predictMyStep(dir: Direction): void {
    const bundle = this.myPlayerId ? this.playerSprites.get(this.myPlayerId) : undefined;
    if (!bundle) return;
    const to = this.stepFrom({ x: bundle.tileX, y: bundle.tileY }, dir);
    this.predictedSteps.push({ seq: this.stepSeq, dir, ...to });
    if (to.x !== bundle.tileX || to.y !== bundle.tileY) this.hopPlayer(this.myPlayerId!, bundle, to.x, to.y);
  }

  /** The square a step leads to: the same one when something is in the way. */
  private stepFrom(from: Step, dir: Direction): Step {
    const d = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[dir];
    const to = { x: from.x + d[0], y: from.y + d[1] };
    return this.isWalkableTile(to.x, to.y) ? to : from;
  }

  private sendStep(dir: Direction, time: number): void {
    this.lastMoveSentAt = time;
    this.stepSeq += 1;
    if (this.onMoveRequest?.(dir, this.stepSeq)) this.predictMyStep(dir);
  }

  /**
   * Too many steps on the way, or the last one may start something (a trip, a fight...): the next
   * one waits for the server, so it never has to be undone.
   */
  private mustWaitForServer(): boolean {
    const last = this.predictedSteps.at(-1);
    if (!last) return false;
    if (this.predictedSteps.length >= MAX_UNCONFIRMED_STEPS) return true;
    const tile = this.room?.map.tiles[last.y]?.[last.x];
    return (tile !== undefined && STOP_TILES.has(tile)) || this.patrols.at(last.x, last.y) !== null;
  }

  /** The server answered a step (done or refused). `at` is missing when the answer is for another map. */
  public confirmStep(seq: number, at?: Step): void {
    let done: Step | undefined;
    while (this.predictedSteps.length > 0 && this.predictedSteps[0].seq <= seq) done = this.predictedSteps.shift();
    if (!at || !this.myPlayerId) return;
    if (done) this.serverTile = { x: done.x, y: done.y };
    this.movePlayerSprite(this.myPlayerId, at.x, at.y);
  }

  /** The steps on the way are lost (new connection or new map). */
  public forgetSteps(): void {
    this.predictedSteps = [];
    this.serverTile = null;
  }

  /**
   * Where to draw my player when the server says it is at `at`. That is always behind what the screen
   * shows, by the steps still on the way: they are only worked out again when the server disagrees.
   */
  private myTile(at: Step): Step {
    if (this.serverTile?.x !== at.x || this.serverTile.y !== at.y) {
      this.serverTile = { x: at.x, y: at.y };
      let from: Step = this.serverTile;
      for (const step of this.predictedSteps) {
        from = this.stepFrom(from, step.dir);
        step.x = from.x;
        step.y = from.y;
      }
    }
    return this.predictedSteps.at(-1) ?? this.serverTile;
  }

  public movePlayerSprite(playerId: string, tileX: number, tileY: number): void {
    const bundle = this.playerSprites.get(playerId);
    if (!bundle) return;
    const { x, y } = playerId === this.myPlayerId ? this.myTile({ x: tileX, y: tileY }) : { x: tileX, y: tileY };
    if (bundle.tileX === x && bundle.tileY === y) return;
    this.hopPlayer(playerId, bundle, x, y);
  }

  /** Phase 17: one square at a time: the player jumps to the square with a small hop (no slide). */
  private hopPlayer(playerId: string, bundle: PlayerSpriteBundle, tileX: number, tileY: number): void {
    const dir = Math.sign(tileX - bundle.tileX);
    const far = Math.abs(tileX - bundle.tileX) + Math.abs(tileY - bundle.tileY) > 2;
    bundle.tileX = tileX;
    bundle.tileY = tileY;
    const targetX = tileX * TILE_SIZE + TILE_SIZE / 2;
    const targetY = tileY * TILE_SIZE + TILE_SIZE / 2;
    this.tweens.killTweensOf(bundle.container);
    bundle.container.setPosition(targetX, targetY);
    this.sortPlayer(playerId, bundle);
    this.fadeDecor();
    if (bundle.labelEl) this.positionDomLabel(bundle.labelEl, targetX, targetY - TILE_SIZE * 0.6);
    if (far) return;

    if (!this.reducedMotion()) {
      this.tweens.killTweensOf(bundle.body);
      bundle.body.setPosition(0, 0).setAngle(dir * WALK_LEAN_DEG);
      this.tweens.add({
        targets: bundle.body,
        y: -HOP_PX,
        duration: HOP_MS / 2,
        yoyo: true,
        ease: 'Quad.easeOut',
      });
      this.tweens.add({ targets: bundle.body, angle: 0, duration: HOP_MS, ease: 'Quad.easeOut' });
    }
    bundle.steps += 1;
    if (bundle.steps % 2 === 0) this.spawnDust(targetX, targetY);
  }

}
