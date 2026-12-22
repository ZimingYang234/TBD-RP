import Phaser from 'phaser';
import {
  ART_TILE_SIZE,
  GAME_VIEW_HEIGHT,
  GAME_VIEW_WIDTH,
  MOVE_COOLDOWN_MS,
  PLAYER_CLASSES,
  RARITY_LABELS,
  AREA_CAPTAINS,
  countdown,
  TILE_SIZE,
  enemyEmoji,
  questBoardSpot,
  titleForLevel,
  worldLevelLabel,
  type Direction,
  type GmBossMarker,
  type GmChest,
  type PortalDef,
  type ItemRarity,
  type PlayerClass,
  type PublicPlayerState,
  type PublicRoomState,
  type RegionTheme,
  type TileType,
} from '@tbd/shared';
import { getSavedQuality, type GraphicsQuality } from '../ui/quality';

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
/** Phase 17: a predicted step with no answer from the server after this long is undone. */
const PREDICT_TIMEOUT_MS = 900;
/** Phase 17: smooth camera follow. */
const CAMERA_LERP = 0.12;
/** Phase 17: dust puff fade time. */
const DUST_FADE_MS = 300;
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

interface ThemePalette {
  grassA: number;
  grassB: number;
  grassDetail: number;
  grassAccent: number;
  pathBase: number;
  pathStoneA: number;
  pathStoneB: number;
  wallFace: number;
  wallTop: number;
  wallHighlight: number;
  waterBase: number;
  waterDeep: number;
  waterHighlight: number;
  portalBase: number;
  portalGlow: number;
  portalCore: number;
  eventTile: number;
  eventGlow: number;
}

const THEME_PALETTES: Record<RegionTheme, ThemePalette> = {
  verdant: {
    grassA: 0x356947,
    grassB: 0x3b724d,
    grassDetail: 0x2b573b,
    grassAccent: 0x6abf7b,
    pathBase: 0x6e5b42,
    pathStoneA: 0x998261,
    pathStoneB: 0x877153,
    wallFace: 0x353b4a,
    wallTop: 0x4f566b,
    wallHighlight: 0x6c758f,
    waterBase: 0x245887,
    waterDeep: 0x1b4369,
    waterHighlight: 0x63aee8,
    portalBase: 0x331c59,
    portalGlow: 0xa78bfa,
    portalCore: 0xf3e8ff,
    eventTile: 0xf5b942,
    eventGlow: 0xfde68a,
  },
  desert: {
    grassA: 0xb38344,
    grassB: 0xbe8d4c,
    grassDetail: 0x9c6e35,
    grassAccent: 0xd9ad6a,
    pathBase: 0x8a6437,
    pathStoneA: 0xd9b882,
    pathStoneB: 0xc9a56d,
    wallFace: 0x3d2a22,
    wallTop: 0x5c4034,
    wallHighlight: 0x7d5848,
    waterBase: 0xb83518,
    waterDeep: 0x8c220c,
    waterHighlight: 0xff8a3d,
    portalBase: 0x3d1e54,
    portalGlow: 0xf59e0b,
    portalCore: 0xfef3c7,
    eventTile: 0xf5b942,
    eventGlow: 0xfef08a,
  },
  frost: {
    grassA: 0xb5cbe0,
    grassB: 0xc2d7eb,
    grassDetail: 0x9bb5cf,
    grassAccent: 0xe6f2fc,
    pathBase: 0x5d738a,
    pathStoneA: 0x8aa1b8,
    pathStoneB: 0x7991a8,
    wallFace: 0x2d4059,
    wallTop: 0x466385,
    wallHighlight: 0x7192b8,
    waterBase: 0x1c4a75,
    waterDeep: 0x133454,
    waterHighlight: 0x8fd3ff,
    portalBase: 0x23346b,
    portalGlow: 0x60a5fa,
    portalCore: 0xe0f2fe,
    eventTile: 0xf5b942,
    eventGlow: 0xfef08a,
  },
  astral: {
    grassA: 0x221a38,
    grassB: 0x281f42,
    grassDetail: 0x181229,
    grassAccent: 0x7c5cbf,
    pathBase: 0x352954,
    pathStoneA: 0x574485,
    pathStoneB: 0x4a3973,
    wallFace: 0x130e21,
    wallTop: 0x2a2045,
    wallHighlight: 0x493875,
    waterBase: 0x0e091a,
    waterDeep: 0x07040f,
    waterHighlight: 0xc084fc,
    portalBase: 0x33165c,
    portalGlow: 0xe879f9,
    portalCore: 0xfdf4ff,
    eventTile: 0xf5b942,
    eventGlow: 0xfef08a,
  },
  boss: {
    grassA: 0x1b1521,
    grassB: 0x221a29,
    grassDetail: 0x3b1f2b,
    grassAccent: 0xd97706,
    pathBase: 0x2e2130,
    pathStoneA: 0x52394a,
    pathStoneB: 0x432d3c,
    wallFace: 0x110c14,
    wallTop: 0x2c2030,
    wallHighlight: 0xb45309,
    waterBase: 0x3b0b12,
    waterDeep: 0x220408,
    waterHighlight: 0xef4444,
    portalBase: 0x521b1b,
    portalGlow: 0xfbbf24,
    portalCore: 0xfef3c7,
    eventTile: 0xf5b942,
    eventGlow: 0xfef08a,
  },
  swamp: {
    grassA: 0x2d4a3a,
    grassB: 0x345443,
    grassDetail: 0x20382b,
    grassAccent: 0x65a376,
    pathBase: 0x4e4a38,
    pathStoneA: 0x6e6850,
    pathStoneB: 0x605b45,
    wallFace: 0x212b26,
    wallTop: 0x35453d,
    wallHighlight: 0x4f665a,
    waterBase: 0x2f5241,
    waterDeep: 0x1e382b,
    waterHighlight: 0x84cc8c,
    portalBase: 0x1e3a3a,
    portalGlow: 0x34d399,
    portalCore: 0xd1fae5,
    eventTile: 0xf5b942,
    eventGlow: 0xfef08a,
  },
  ruins: {
    grassA: 0x4a4e42,
    grassB: 0x53574a,
    grassDetail: 0x393d32,
    grassAccent: 0x849173,
    pathBase: 0x6b665c,
    pathStoneA: 0x8c8679,
    pathStoneB: 0x7d776b,
    wallFace: 0x2e2d2b,
    wallTop: 0x4d4b46,
    wallHighlight: 0x737068,
    waterBase: 0x2b4c5e,
    waterDeep: 0x1c3542,
    waterHighlight: 0x7dd3fc,
    portalBase: 0x2d2a4a,
    portalGlow: 0x818cf8,
    portalCore: 0xe0e7ff,
    eventTile: 0xf5b942,
    eventGlow: 0xfef08a,
  },
  ocean: {
    grassA: 0xc9b382,
    grassB: 0xd4be8d,
    grassDetail: 0xb09968,
    grassAccent: 0xf2dfb1,
    pathBase: 0x9c865b,
    pathStoneA: 0xc7b185,
    pathStoneB: 0xb59f74,
    wallFace: 0x3d3347,
    wallTop: 0x66496b,
    wallHighlight: 0xf472b6,
    waterBase: 0x0e7490,
    waterDeep: 0x155e75,
    waterHighlight: 0x67e8f9,
    portalBase: 0x164e63,
    portalGlow: 0x22d3ee,
    portalCore: 0xecfeff,
    eventTile: 0xf5b942,
    eventGlow: 0xfef08a,
  },
  cavern: {
    grassA: 0x232036,
    grassB: 0x2b2742,
    grassDetail: 0x191626,
    grassAccent: 0x8b5cf6,
    pathBase: 0x373252,
    pathStoneA: 0x524b78,
    pathStoneB: 0x474169,
    wallFace: 0x151224,
    wallTop: 0x322a54,
    wallHighlight: 0x67e8f9,
    waterBase: 0x1e2959,
    waterDeep: 0x121938,
    waterHighlight: 0x60a5fa,
    portalBase: 0x2e1065,
    portalGlow: 0x38bdf8,
    portalCore: 0xe0f2fe,
    eventTile: 0xf5b942,
    eventGlow: 0xfef08a,
  },
  spaceship: {
    grassA: 0x2a323c,
    grassB: 0x323b47,
    grassDetail: 0x1c232b,
    grassAccent: 0x5eead4,
    pathBase: 0x3d4654,
    pathStoneA: 0x6b7688,
    pathStoneB: 0x556070,
    wallFace: 0x12161c,
    wallTop: 0x2c3440,
    wallHighlight: 0x94a3b8,
    waterBase: 0x05070c,
    waterDeep: 0x020307,
    waterHighlight: 0x22d3ee,
    portalBase: 0x0f172a,
    portalGlow: 0x67e8f9,
    portalCore: 0xecfeff,
    eventTile: 0x5eead4,
    eventGlow: 0xa5f3fc,
  },
};

function hash2D(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

export class OverworldScene extends Phaser.Scene {
  private quality: GraphicsQuality;
  private room: PublicRoomState | null = null;
  private renderedRegionId: string | null = null;
  /** Phase 18: squares changed by trigger switches that are drawn now. */
  private renderedSwitchKey = '';
  private myPlayerId: string | null = null;
  private onMoveRequest: ((dir: Direction) => boolean) | null = null;

  private mapLayer: Phaser.GameObjects.Graphics | null = null;
  private shadowLayer: Phaser.GameObjects.Graphics | null = null;
  /** Phase 17: the baked map is split in chunks of at most BAKE_CHUNK_PX (WebGL texture limit). */
  private bakedChunks: Array<{ key: string; image: Phaser.GameObjects.Image }> = [];
  private propObjects: Phaser.GameObjects.GameObject[] = [];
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
  private predictedSteps: Array<{ x: number; y: number; at: number }> = [];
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
    onMoveRequest: (dir: Direction) => boolean
  ): void {
    const regionChanged = this.renderedRegionId !== null && this.renderedRegionId !== room.regionId;
    this.room = room;
    this.myPlayerId = myPlayerId;
    this.onMoveRequest = onMoveRequest;

    if (this.isSceneReady) {
      if (this.renderedRegionId !== room.regionId || this.renderedSwitchKey !== (room.map.switchKey ?? '')) {
        this.redrawMap();
      }
      this.syncPlayers(room.players, regionChanged);
      this.syncRoamingMonsters(room.roamingMonsters ?? []);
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
      .setDepth(11);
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
      const tile = this.room.map.tiles[ty]?.[tx];
      if (tile === 'wall' || tile === 'water') return;

      this.clickTarget = { x: tx, y: ty };
      this.clickMarker
        ?.setPosition(tx * TILE_SIZE + TILE_SIZE / 2, ty * TILE_SIZE + TILE_SIZE / 2)
        .setVisible(true);
    });

    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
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
      this.lastHoverTileKey = '';
      if (this.domTooltipEl) this.domTooltipEl.style.display = 'none';
    });

    if (this.room) {
      this.redrawMap();
      this.syncPlayers(this.room.players, true);
      this.syncRoamingMonsters(this.room.roamingMonsters ?? []);
      this.syncBlueCreature(this.room.blueCreature ?? null);
      this.syncGmObjects(this.room.gmChests ?? [], this.room.gmBoss ?? null);
      this.showRegionBanner(this.room.map.name, this.room.map.subtitle);
    }
  }

  public update(time: number, delta: number): void {
    this.tickWalkAnims(time, delta);
    this.tickBossTimers();
    this.checkPredictionTimeout(time);
    if (this.inputBlocked || !this.room || this.room.phase !== 'playing' || !this.onMoveRequest) {
      return;
    }
    const activeTag = document.activeElement?.tagName;
    if (activeTag === 'INPUT' || activeTag === 'TEXTAREA') {
      return;
    }
    if (time - this.lastMoveSentAt < MOVE_COOLDOWN_MS) return;

    const keyDir = this.readDirectionInput();
    if (keyDir) {
      this.clearClickTarget();
      this.lastMoveSentAt = time;
      if (this.onMoveRequest(keyDir)) this.predictMyStep(keyDir, time);
      return;
    }

    const clickDir = this.readClickStepDirection();
    if (clickDir) {
      this.lastMoveSentAt = time;
      if (this.onMoveRequest(clickDir)) this.predictMyStep(clickDir, time);
    }
  }

  private clearClickTarget(): void {
    this.clickTarget = null;
    this.clickMarker?.setVisible(false);
  }

  private isWalkableTile(x: number, y: number): boolean {
    if (!this.room) return false;
    const { map } = this.room;
    if (x < 0 || y < 0 || x >= map.width || y >= map.height) return false;
    const tile = map.tiles[y]?.[x];
    return tile !== 'wall' && tile !== 'water';
  }

  private readClickStepDirection(): Direction | null {
    if (!this.clickTarget || !this.room || !this.myPlayerId) return null;
    // Phase 17: from the square shown on screen (my steps appear before the server answers)
    const me = this.playerSprites.get(this.myPlayerId);
    if (!me) return null;
    const meX = me.tileX;
    const meY = me.tileY;

    const dx = this.clickTarget.x - meX;
    const dy = this.clickTarget.y - meY;
    if (dx === 0 && dy === 0) {
      this.clearClickTarget();
      return null;
    }

    const primaryHoriz = Math.abs(dx) >= Math.abs(dy);
    const candidates: Direction[] = [];
    if (primaryHoriz) {
      if (dx > 0) candidates.push('right');
      if (dx < 0) candidates.push('left');
      if (dy > 0) candidates.push('down');
      if (dy < 0) candidates.push('up');
    } else {
      if (dy > 0) candidates.push('down');
      if (dy < 0) candidates.push('up');
      if (dx > 0) candidates.push('right');
      if (dx < 0) candidates.push('left');
    }

    const deltas: Record<Direction, { dx: number; dy: number }> = {
      up: { dx: 0, dy: -1 },
      down: { dx: 0, dy: 1 },
      left: { dx: -1, dy: 0 },
      right: { dx: 1, dy: 0 },
    };

    for (const dir of candidates) {
      const d = deltas[dir];
      if (this.isWalkableTile(meX + d.dx, meY + d.dy)) {
        return dir;
      }
    }

    this.clearClickTarget();
    return null;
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
  private bakeLayerInChunks(layer: Phaser.GameObjects.Graphics, keyBase: string, width: number, height: number, depth: number): void {
    const full = document.createElement('canvas');
    full.width = width;
    full.height = height;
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
    this.bakeLayerInChunks(this.mapLayer, `bake-map-${map.id}-${quality}`, width, height, 1);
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

        if (
          tile === 'grass' ||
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
          const base = (x + y) % 2 === 0 ? palette.grassA : palette.grassB;
          g.fillStyle(base, 1);
          g.fillRect(px, py, B, B);

          // Extra terrain detail is high quality only. It is baked once, but it
          // still makes region changes heavier on Chromebooks.
          if (q === 'high' && rnd < 0.42) {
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
            const below = map.tiles[y + 1]?.[x];
            if (below && below !== 'wall') {
              s.fillStyle(0x000000, q === 'high' ? 0.28 : 0.18);
              s.fillRect(px, py + B, B, q === 'high' ? 10 : 7);
            }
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

        if (q === 'high') {
          g.lineStyle(1, 0x000000, 0.08);
          g.strokeRect(px, py, B, B);
        }
      }
    }

    g.restore();
    s.restore();

    this.bakeStaticMap(q);

    this.spawnQuestBoards(map);

    // Portals & crisp destination labels
    const mapPixelWidth = map.width * TILE_SIZE;
    for (const portal of map.portals) {
      const cx = portal.x * TILE_SIZE + TILE_SIZE / 2;
      const cy = portal.y * TILE_SIZE + TILE_SIZE / 2;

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

      const aboveTile = map.tiles[portal.y - 1]?.[portal.x];
      const belowTile = map.tiles[portal.y + 1]?.[portal.x];
      const placeBelow =
        portal.y <= 1 || (aboveTile === 'wall' && belowTile !== undefined && belowTile !== 'wall');
      const labelY = placeBelow ? cy + TILE_SIZE * 0.625 : cy - TILE_SIZE * 0.625;
      const labelX = Math.max(76, Math.min(mapPixelWidth - 76, cx));

      const overlay = this.ensureDomOverlay();
      if (overlay) {
        const portalEl = document.createElement('div');
        portalEl.className = 'map-portal-label';
        portalEl.textContent = this.portalLabelText(portal);
        this.positionDomLabel(portalEl, labelX, labelY);
        overlay.appendChild(portalEl);
        this.domPortalEls.push(portalEl);
      }
    }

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
    }

    this.updateCameraBounds();
    this.refreshDomLabels(true);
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
      this.blueCreatureSprite = this.add.container(cx, cy, [inner]).setDepth(16).setScale(ART_SCALE);
    } else if (this.blueCreatureSprite.x !== cx || this.blueCreatureSprite.y !== cy) {
      const inner = this.blueCreatureSprite.list[0] as Phaser.GameObjects.Container | undefined;
      this.glideTo(this.blueCreatureSprite, inner ?? null, cx, cy, CREATURE_GLIDE_MS);
    }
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
      const container = this.add.container(cx, cy, w.draw()).setDepth(13).setScale(ART_SCALE);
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
        container = this.add.container(cx, cy, [inner]).setDepth(14).setScale(ART_SCALE);
        this.roamingSprites.set(m.id, container);
      } else if (container.x !== cx || container.y !== cy) {
        const inner = container.list[0] as Phaser.GameObjects.Container | undefined;
        this.glideTo(container, inner ?? null, cx, cy, CREATURE_GLIDE_MS);
      }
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
      const targetX = player.x * TILE_SIZE + TILE_SIZE / 2;
      const targetY = player.y * TILE_SIZE + TILE_SIZE / 2;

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
        container.setDepth(isMe ? 20 : 12);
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
          tileX: player.x,
          tileY: player.y,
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

      if (bundle.tileX !== player.x || bundle.tileY !== player.y) {
        if (snapImmediately) {
          this.tweens.killTweensOf(bundle.container);
          if (player.id === this.myPlayerId) this.predictedSteps = [];
          bundle.tileX = player.x;
          bundle.tileY = player.y;
          bundle.container.setPosition(targetX, targetY);
          if (bundle.labelEl) {
            this.positionDomLabel(bundle.labelEl, targetX, targetY - TILE_SIZE * 0.6);
          }
        } else {
          this.movePlayerSprite(player.id, player.x, player.y);
        }
      }
    }
    this.followMyPlayer(snapImmediately);
  }

  /** Phase 17: my player hops to the next square as soon as the key is pressed (the server confirms later). */
  private predictMyStep(dir: Direction, time: number): void {
    const bundle = this.myPlayerId ? this.playerSprites.get(this.myPlayerId) : undefined;
    if (!bundle) return;
    const d = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[dir];
    const nx = bundle.tileX + d[0];
    const ny = bundle.tileY + d[1];
    if (!this.isWalkableTile(nx, ny)) return;
    this.predictedSteps.push({ x: nx, y: ny, at: time });
    this.hopPlayer(bundle, nx, ny);
  }

  /**
   * Phase 17: forget steps the server never answered (e.g. a locked portal keeps me on it without a
   * move message). If the server disagrees, its next move message puts my player right.
   */
  private checkPredictionTimeout(time: number): void {
    const oldest = this.predictedSteps[0];
    if (!oldest || time - oldest.at < PREDICT_TIMEOUT_MS) return;
    this.predictedSteps = [];
  }

  public movePlayerSprite(playerId: string, tileX: number, tileY: number): void {
    const bundle = this.playerSprites.get(playerId);
    if (!bundle) return;

    if (playerId === this.myPlayerId && this.predictedSteps.length > 0) {
      // Phase 17: the server confirmed a step I already show: nothing to draw
      const idx = this.predictedSteps.findIndex((p) => p.x === tileX && p.y === tileY);
      if (idx >= 0) {
        this.predictedSteps.splice(0, idx + 1);
        return;
      }
      this.predictedSteps = [];
    }
    if (bundle.tileX === tileX && bundle.tileY === tileY) return;
    this.hopPlayer(bundle, tileX, tileY);
  }

  /** Phase 17: one square at a time: the player jumps to the square with a small hop (no slide). */
  private hopPlayer(bundle: PlayerSpriteBundle, tileX: number, tileY: number): void {
    const dir = Math.sign(tileX - bundle.tileX);
    const far = Math.abs(tileX - bundle.tileX) + Math.abs(tileY - bundle.tileY) > 2;
    bundle.tileX = tileX;
    bundle.tileY = tileY;
    const targetX = tileX * TILE_SIZE + TILE_SIZE / 2;
    const targetY = tileY * TILE_SIZE + TILE_SIZE / 2;
    this.tweens.killTweensOf(bundle.container);
    bundle.container.setPosition(targetX, targetY);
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
