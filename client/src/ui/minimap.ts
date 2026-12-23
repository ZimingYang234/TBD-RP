import {
  AREA_KEYS,
  BOSS_KEY_BY_REGION,
  DUNGEON_FLOORS,
  MINIMAP_REDRAW_MS,
  MINIMAP_ZOOMS,
  PLAYER_CLASSES,
  THEME_PALETTES,
  areaHub,
  storyNow,
  decodeFog,
  groundBase,
  isExplored,
  revealFog,
  type PublicRoomState,
  type RegionMap,
  type ThemePalette,
  type TileType,
} from '@tbd/shared';
import { getSavedQuality } from './quality';

/**
 * Phase 24B: corner minimap and full-screen map, with the fog of war of the room.
 * The ground is a small canvas with one pixel per square; only newly explored squares are painted.
 */

type IconKind = 'combat' | 'event' | 'shop' | 'spring' | 'slot' | 'boss' | 'captain' | 'portal';

interface Mark {
  kind: IconKind;
  x: number;
  y: number;
}

interface Point {
  x: number;
  y: number;
}

const COLLAPSED_KEY = 'tbd_minimap_collapsed';
/** Below this window width the minimap starts collapsed: it would cover half of the game. */
const NARROW_PX = 760;
const DEFAULT_ZOOM = 1;
const WHOLE_MAP = MINIMAP_ZOOMS.length - 1;
const FOG_COLOR = '#0a0c13';
const STAR_COLOR = '#ffd23f';
const ME_COLOR = '#ffffff';
const PULSE_MS = 1100;

const ICON_COLORS: Record<IconKind, string> = {
  combat: '#e05a47',
  event: '#f5b942',
  shop: '#2dd4bf',
  spring: '#38bdf8',
  slot: '#c084fc',
  boss: '#7f1d1d',
  captain: '#cbd5e1',
  portal: '#a78bfa',
};

const ICON_TILES: Partial<Record<TileType, IconKind>> = {
  combat: 'combat',
  event: 'event',
  shop: 'shop',
  spring: 'spring',
  slot: 'slot',
  boss: 'boss',
  captain: 'captain',
  portal: 'portal',
};

const LEGEND: Array<{ icon: IconKind | 'me' | 'star'; label: string }> = [
  { icon: 'me', label: 'Tú' },
  { icon: 'star', label: 'Objetivo' },
  { icon: 'portal', label: 'Portal' },
  { icon: 'combat', label: 'Combate' },
  { icon: 'event', label: 'Evento' },
  { icon: 'shop', label: 'Tienda' },
  { icon: 'spring', label: 'Fuente' },
  { icon: 'slot', label: 'Slot machine' },
  { icon: 'captain', label: 'Capitán' },
  { icon: 'boss', label: 'Jefe' },
];

const clamp = (n: number, min: number, max: number): number => Math.max(min, Math.min(max, n));
const css = (color: number): string => `#${color.toString(16).padStart(6, '0')}`;

function groundColor(tile: TileType, palette: ThemePalette): string {
  const icon = ICON_TILES[tile];
  if (icon) return ICON_COLORS[icon];
  if (tile === 'wall') return css(palette.wallTop);
  if (tile === 'water') return css(palette.waterBase);
  if (tile === 'path') return css(palette.pathStoneA);
  return css(tile === 'grass' ? palette.grassA : groundBase(tile, palette) ?? palette.grassA);
}

function starPath(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const d = i % 2 === 0 ? r : r * 0.45;
    ctx.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
  }
  ctx.closePath();
}

function drawStar(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  starPath(ctx, x, y, r);
  ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(2, r * 0.4);
  ctx.strokeStyle = '#1a1205';
  ctx.stroke();
  ctx.fillStyle = STAR_COLOR;
  ctx.fill();
}

function drawDot(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string): void {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#0b0d14';
  ctx.stroke();
}

/** One square icon of `s` pixels, drawn from (0,0). */
function paintIcon(ctx: CanvasRenderingContext2D, kind: IconKind, s: number): void {
  const c = s / 2;
  const line = Math.max(1, s * 0.13);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const disc = (fill: string, ring: string): void => {
    ctx.beginPath();
    ctx.arc(c, c, c - line / 2, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.lineWidth = line;
    ctx.strokeStyle = ring;
    ctx.stroke();
  };
  const shape = (points: Array<[number, number]>, fill: string): void => {
    ctx.beginPath();
    for (const [x, y] of points) ctx.lineTo(x * s, y * s);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  };
  switch (kind) {
    case 'combat':
      disc('#5a1518', ICON_COLORS.combat);
      ctx.strokeStyle = '#ffe4de';
      ctx.beginPath();
      ctx.moveTo(s * 0.32, s * 0.32);
      ctx.lineTo(s * 0.68, s * 0.68);
      ctx.moveTo(s * 0.68, s * 0.32);
      ctx.lineTo(s * 0.32, s * 0.68);
      ctx.stroke();
      break;
    case 'event':
      shape([[0.5, 0], [0.92, 0.5], [0.5, 1], [0.08, 0.5]], '#3b2606');
      shape([[0.5, 0.14], [0.8, 0.5], [0.5, 0.86], [0.2, 0.5]], ICON_COLORS.event);
      break;
    case 'shop':
      disc('#133836', ICON_COLORS.shop);
      ctx.beginPath();
      ctx.arc(c, c, s * 0.2, 0, Math.PI * 2);
      ctx.fillStyle = '#ffd76a';
      ctx.fill();
      break;
    case 'spring':
      disc('#0b3a56', ICON_COLORS.spring);
      ctx.beginPath();
      ctx.moveTo(c, s * 0.2);
      ctx.quadraticCurveTo(s * 0.74, s * 0.52, s * 0.68, s * 0.62);
      ctx.arc(c, s * 0.6, s * 0.18, 0.1, Math.PI - 0.1);
      ctx.quadraticCurveTo(s * 0.26, s * 0.52, c, s * 0.2);
      ctx.fillStyle = '#d5f1ff';
      ctx.fill();
      break;
    case 'slot':
      disc('#3b1466', ICON_COLORS.slot);
      ctx.strokeStyle = '#fff3c4';
      ctx.beginPath();
      ctx.moveTo(s * 0.34, s * 0.3);
      ctx.lineTo(s * 0.66, s * 0.3);
      ctx.lineTo(s * 0.46, s * 0.72);
      ctx.stroke();
      break;
    case 'boss':
      disc('#4c0a12', '#fbbf24');
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(c, s * 0.45, s * 0.22, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(s * 0.39, s * 0.58, s * 0.22, s * 0.16);
      ctx.fillStyle = '#4c0a12';
      ctx.beginPath();
      ctx.arc(s * 0.42, s * 0.46, s * 0.06, 0, Math.PI * 2);
      ctx.arc(s * 0.58, s * 0.46, s * 0.06, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'captain':
      disc('#1e293b', ICON_COLORS.captain);
      shape([[0.24, 0.34], [0.38, 0.48], [0.5, 0.26], [0.62, 0.48], [0.76, 0.34], [0.7, 0.7], [0.3, 0.7]], '#f1f5f9');
      break;
    case 'portal':
      disc('#24104a', ICON_COLORS.portal);
      ctx.strokeStyle = '#f3e8ff';
      ctx.beginPath();
      for (let i = 0; i <= 24; i++) {
        const a = (i / 24) * Math.PI * 3.4;
        const r = (i / 24) * s * 0.29;
        ctx.lineTo(c + Math.cos(a) * r, c + Math.sin(a) * r);
      }
      ctx.lineWidth = Math.max(1, s * 0.1);
      ctx.stroke();
      break;
  }
}

/** Where the main story goes next on this map: a villager, a captain, a boss, a key piece... or the portal towards them. */
function objective(room: PublicRoomState): Point | null {
  const { map } = room;
  const now = room.story ? storyNow(room) : null;
  if (now?.locked) return null;
  const o = now?.step.objective;
  if (now && o && o.type !== 'keys') {
    if (now.map !== room.regionId) return wayTo(map, now.map);
    switch (o.type) {
      case 'talk':
        return room.npcs?.find((n) => n.id === o.npc) ?? null;
      case 'captain':
        return findTile(map, 'captain');
      case 'boss':
        return findTile(map, 'boss');
      case 'secret':
        return map.secrets?.find((s) => s.id === o.secret) ?? null;
      case 'fight':
        return findTile(map, 'combat');
      default:
        return null;
    }
  }
  if (room.story && !now) return null;
  const hub = areaHub(room.regionId);
  const key = AREA_KEYS[hub];
  if (!key) return null;
  const have = new Set(room.keyPieces ?? []);
  const piece = key.pieces.find((p) => !have.has(p.id));
  const bossKey = BOSS_KEY_BY_REGION[hub]?.id;
  if (!piece && bossKey && room.bossKeys.includes(bossKey)) return null;
  const area = piece?.area ?? key.gateArea;
  if (area === room.regionId) {
    const spot = piece && map.secrets?.find((s) => s.piece === piece.id);
    return spot ?? findTile(map, piece ? 'captain' : 'boss');
  }
  return wayTo(map, area);
}

/** The portal towards a map: straight, through the village, or the door of this house. */
function wayTo(map: RegionMap, area: string): Point | null {
  const to = (id: string): Point | undefined => map.portals.find((p) => p.targetRegionId === id);
  return to(area) ?? to(areaHub(map.id)) ?? (map.interior ? map.portals[0] : null) ?? null;
}

function findTile(map: RegionMap, tile: TileType): Point | null {
  for (let y = 0; y < map.height; y++) {
    const x = map.tiles[y].indexOf(tile);
    if (x >= 0) return { x, y };
  }
  return null;
}

export interface MinimapOptions {
  getRoom: () => PublicRoomState | null;
  getMyId: () => string | null;
  /** A fight or a full-screen window is open: the minimap hides and the big map closes. */
  isBlocked: () => boolean;
  /** The big map opened or closed. */
  onBigMapToggle: () => void;
}

export class Minimap {
  private el: HTMLElement | null = null;
  private canvas: HTMLCanvasElement | null = null;
  private bigEl: HTMLElement | null = null;
  private bigCanvas: HTMLCanvasElement | null = null;
  private timer: number | null = null;
  private zoom = DEFAULT_ZOOM;
  private bigZoom = WHOLE_MAP;
  private collapsed = false;

  private syncedRoom: PublicRoomState | null = null;
  private mapKey = '';
  private switchKey = '';
  private mask = new Uint8Array(0);
  private readonly base = document.createElement('canvas');
  private marks: Mark[] = [];
  private target: Point | null = null;
  private readonly icons = new Map<string, HTMLCanvasElement>();
  private readonly calm = window.matchMedia?.('(prefers-reduced-motion: reduce)') ?? null;

  constructor(private readonly opts: MinimapOptions) {
    window.addEventListener('keydown', (e) => this.onKey(e));
  }

  public isBigMapOpen(): boolean {
    return this.bigEl !== null;
  }

  public mount(host: HTMLElement): void {
    this.unmount();
    this.collapsed = this.loadCollapsed();
    const el = document.createElement('div');
    el.className = 'minimap';
    el.innerHTML = `
      <button type="button" class="minimap-open" data-mm="expand" title="Mostrar minimapa" aria-label="Mostrar minimapa">🗺️</button>
      <div class="minimap-box">
        <div class="minimap-floor" hidden></div>
        <canvas class="minimap-canvas" data-mm="big" title="Abrir mapa (M)"></canvas>
        <div class="minimap-bar">
          <button type="button" data-mm="out" title="Alejar" aria-label="Alejar">−</button>
          <button type="button" data-mm="in" title="Acercar" aria-label="Acercar">+</button>
          <button type="button" data-mm="big" title="Abrir mapa (M)" aria-label="Abrir mapa">⛶</button>
          <button type="button" data-mm="collapse" title="Ocultar minimapa" aria-label="Ocultar minimapa">▾</button>
        </div>
      </div>
    `;
    el.addEventListener('click', (e) => {
      const action = (e.target as HTMLElement).closest<HTMLElement>('[data-mm]')?.dataset.mm;
      if (action === 'in') this.zoom = Math.max(0, this.zoom - 1);
      else if (action === 'out') this.zoom = Math.min(WHOLE_MAP, this.zoom + 1);
      else if (action === 'big') this.openBig();
      else if (action === 'collapse') this.setCollapsed(true);
      else if (action === 'expand') this.setCollapsed(false);
      this.tick();
    });
    host.appendChild(el);
    this.el = el;
    this.canvas = el.querySelector('canvas');
    this.timer = window.setInterval(() => this.tick(), MINIMAP_REDRAW_MS);
    this.tick();
  }

  public unmount(): void {
    if (this.timer !== null) window.clearInterval(this.timer);
    this.timer = null;
    this.el?.remove();
    this.el = null;
    this.canvas = null;
    this.closeBig();
  }

  /** A player stepped on a square: opens the same fog the server just opened. */
  public playerMoved(regionId: string, x: number, y: number): void {
    this.sync();
    const map = this.syncedRoom?.map;
    if (!map || map.id !== regionId) return;
    this.paint(map, revealFog(this.mask, map.width, map.height, x, y));
  }

  private loadCollapsed(): boolean {
    try {
      const saved = localStorage.getItem(COLLAPSED_KEY);
      if (saved !== null) return saved === '1';
    } catch {
      // storage blocked: the default
    }
    return window.innerWidth < NARROW_PX;
  }

  private setCollapsed(collapsed: boolean): void {
    this.collapsed = collapsed;
    try {
      localStorage.setItem(COLLAPSED_KEY, collapsed ? '1' : '0');
    } catch {
      // storage blocked: only for this session
    }
  }

  private onKey(e: KeyboardEvent): void {
    if (this.bigEl && e.key === 'Escape') {
      e.preventDefault();
      this.closeBig();
      return;
    }
    if (e.key.toLowerCase() !== 'm' || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    const t = e.target as HTMLElement | null;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
    if (this.bigEl) this.closeBig();
    else this.openBig();
  }

  private openBig(): void {
    const room = this.opts.getRoom();
    if (this.bigEl || !this.el || !room || this.opts.isBlocked()) return;
    this.bigZoom = WHOLE_MAP;
    const el = document.createElement('div');
    el.className = 'modal-overlay bigmap';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-label', 'Mapa');
    el.innerHTML = `
      <div class="bigmap-head">
        <h2 class="bigmap-title"></h2>
        <button type="button" class="btn btn-secondary" data-mm="out" aria-label="Alejar">−</button>
        <button type="button" class="btn btn-secondary" data-mm="in" aria-label="Acercar">+</button>
        <button type="button" class="btn btn-secondary" data-mm="close">Cerrar</button>
      </div>
      <div class="bigmap-view"><canvas></canvas></div>
      <div class="bigmap-legend"></div>
    `;
    const legend = el.querySelector<HTMLElement>('.bigmap-legend')!;
    for (const { icon, label } of LEGEND) {
      const item = document.createElement('span');
      const pic = document.createElement('canvas');
      pic.width = pic.height = 36;
      const ctx = pic.getContext('2d');
      if (ctx) {
        if (icon === 'me') drawDot(ctx, 18, 18, 11, ME_COLOR);
        else if (icon === 'star') drawStar(ctx, 18, 19, 14);
        else paintIcon(ctx, icon, 36);
      }
      item.append(pic, label);
      legend.appendChild(item);
    }
    // Friends keep their own colours, so each one has a line
    for (const p of room.players) {
      if (p.id === this.opts.getMyId()) continue;
      const item = document.createElement('span');
      const dot = document.createElement('i');
      dot.style.background = PLAYER_CLASSES[p.playerClass].colorHex;
      item.append(dot, p.name);
      legend.appendChild(item);
    }
    el.addEventListener('click', (e) => {
      const action = (e.target as HTMLElement).closest<HTMLElement>('[data-mm]')?.dataset.mm;
      if (action === 'in') this.bigZoom = Math.max(0, this.bigZoom - 1);
      else if (action === 'out') this.bigZoom = Math.min(WHOLE_MAP, this.bigZoom + 1);
      else if (action === 'close') this.closeBig();
      this.tick();
    });
    document.body.appendChild(el);
    this.bigEl = el;
    this.bigCanvas = el.querySelector('.bigmap-view canvas');
    el.querySelector<HTMLButtonElement>('[data-mm="close"]')?.focus();
    this.opts.onBigMapToggle();
    this.tick();
  }

  private closeBig(): void {
    if (!this.bigEl) return;
    this.bigEl.remove();
    this.bigEl = null;
    this.bigCanvas = null;
    this.opts.onBigMapToggle();
  }

  private tick(): void {
    if (!this.el || document.hidden) return;
    const blocked = this.opts.isBlocked();
    if (blocked) this.closeBig();
    this.el.hidden = blocked || this.bigEl !== null;
    this.el.classList.toggle('minimap-collapsed', this.collapsed);
    this.sync();
    const room = this.syncedRoom;
    if (!room) return;

    const floor = DUNGEON_FLOORS[room.regionId]?.label ?? '';
    const floorEl = this.el.querySelector<HTMLElement>('.minimap-floor')!;
    floorEl.hidden = !floor;
    if (floorEl.textContent !== floor) floorEl.textContent = floor;

    if (this.bigEl && this.bigCanvas) {
      this.bigEl.querySelector('.bigmap-title')!.textContent = room.map.name;
      this.setZoomButtons(this.bigEl, this.bigZoom);
      const view = this.bigCanvas.parentElement!;
      const seen = MINIMAP_ZOOMS[this.bigZoom] ?? { w: room.map.width, h: room.map.height };
      const sq = Math.min(view.clientWidth / seen.w, view.clientHeight / seen.h);
      this.draw(this.bigCanvas, room, this.bigZoom, Math.floor(seen.w * sq), Math.floor(seen.h * sq), true);
    } else if (!this.el.hidden && !this.collapsed && this.canvas) {
      this.setZoomButtons(this.el, this.zoom);
      this.draw(this.canvas, room, this.zoom, this.canvas.clientWidth, this.canvas.clientHeight, getSavedQuality() !== 'low');
    }
  }

  private setZoomButtons(root: HTMLElement, zoom: number): void {
    root.querySelector<HTMLButtonElement>('[data-mm="in"]')!.disabled = zoom === 0;
    root.querySelector<HTMLButtonElement>('[data-mm="out"]')!.disabled = zoom === WHOLE_MAP;
  }

  /** Takes a new room state: another map repaints everything, the same map only the new squares. */
  private sync(): void {
    const room = this.opts.getRoom();
    if (!room || room === this.syncedRoom) return;
    this.syncedRoom = room;
    const { map } = room;
    const mapKey = `${room.code}:${map.id}:${map.width}x${map.height}`;
    const switchKey = map.switchKey ?? '';
    const known = decodeFog(room.explored, map.width, map.height);
    if (mapKey !== this.mapKey || switchKey !== this.switchKey) {
      // Doors and bridges changed by a trigger keep what was explored
      if (mapKey === this.mapKey) this.mask.forEach((byte, i) => (known[i] |= byte));
      this.mapKey = mapKey;
      this.switchKey = switchKey;
      this.mask = new Uint8Array(known.length);
      this.base.width = map.width;
      this.base.height = map.height;
      this.marks = [];
      map.tiles.forEach((row, y) =>
        row.forEach((tile, x) => {
          const kind = ICON_TILES[tile];
          if (kind) this.marks.push({ kind, x, y });
        })
      );
    }
    const opened: Point[] = [];
    known.forEach((byte, i) => {
      const fresh = byte & ~this.mask[i];
      if (!fresh) return;
      this.mask[i] |= fresh;
      for (let bit = 0; bit < 8; bit++) {
        const square = i * 8 + bit;
        if (fresh & (1 << bit)) opened.push({ x: square % map.width, y: Math.floor(square / map.width) });
      }
    });
    this.paint(map, opened);
    this.target = objective(room);
  }

  /** The star follows a villager that walks. */
  public npcsMoved(): void {
    const room = this.opts.getRoom();
    if (this.syncedRoom && room) this.target = objective(room);
  }

  private paint(map: RegionMap, squares: Point[]): void {
    const ctx = squares.length ? this.base.getContext('2d') : null;
    if (!ctx) return;
    const palette = THEME_PALETTES[map.theme] ?? THEME_PALETTES.verdant;
    for (const { x, y } of squares) {
      const tile = map.tiles[y]?.[x];
      if (!tile) continue;
      ctx.fillStyle = groundColor(tile, palette);
      ctx.fillRect(x, y, 1, 1);
    }
  }

  private icon(kind: IconKind, px: number): HTMLCanvasElement {
    const key = `${kind}:${px}`;
    let pic = this.icons.get(key);
    if (!pic) {
      pic = document.createElement('canvas');
      pic.width = pic.height = px;
      const ctx = pic.getContext('2d');
      if (ctx) paintIcon(ctx, kind, px);
      this.icons.set(key, pic);
    }
    return pic;
  }

  /** `details`: icons and the objective star (the corner minimap leaves them out on low quality). */
  private draw(canvas: HTMLCanvasElement, room: PublicRoomState, zoom: number, w: number, h: number, details: boolean): void {
    const ctx = canvas.getContext('2d');
    if (!ctx || w <= 0 || h <= 0) return;
    const ratio = getSavedQuality() === 'low' ? 1 : Math.min(2, window.devicePixelRatio || 1);
    const pw = Math.round(w * ratio);
    const ph = Math.round(h * ratio);
    if (canvas.width !== pw || canvas.height !== ph) {
      canvas.width = pw;
      canvas.height = ph;
    }
    if (canvas === this.bigCanvas) {
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
    }
    const { map } = room;
    const me = room.players.find((p) => p.id === this.opts.getMyId());
    const seen = MINIMAP_ZOOMS[zoom];
    const sq = seen ? w / seen.w : Math.min(w / map.width, h / map.height);
    const centre = seen && me ? { x: me.x + 0.5, y: me.y + 0.5 } : { x: map.width / 2, y: map.height / 2 };
    const left = w / 2 - centre.x * sq;
    const top = h / 2 - centre.y * sq;
    const at = (p: Point): Point => ({ x: left + (p.x + 0.5) * sq, y: top + (p.y + 0.5) * sq });
    const inView = (p: Point): boolean => p.x >= 0 && p.y >= 0 && p.x <= w && p.y <= h;

    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.fillStyle = FOG_COLOR;
    ctx.fillRect(0, 0, w, h);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(this.base, left, top, map.width * sq, map.height * sq);

    const big = canvas === this.bigCanvas;
    if (details) {
      const size = Math.round(clamp(sq * 1.2, big ? 20 : 10, big ? 34 : 16));
      for (const mark of this.marks) {
        const pos = at(mark);
        if (!inView(pos) || !isExplored(this.mask, map.width, mark.x, mark.y)) continue;
        ctx.drawImage(this.icon(mark.kind, Math.round(size * ratio)), pos.x - size / 2, pos.y - size / 2, size, size);
      }
      if (this.target) {
        const pos = at(this.target);
        const r = big ? 13 : 7;
        if (inView(pos) && isExplored(this.mask, map.width, this.target.x, this.target.y)) drawStar(ctx, pos.x, pos.y, r);
        else if (me) this.drawEdgeStar(ctx, at(me), pos, w, h, r);
      }
    }

    const dot = clamp(sq * 0.4, big ? 6 : 3.5, big ? 11 : 5.5);
    for (const p of room.players) {
      if (p.id === me?.id || p.regionId !== map.id) continue;
      const pos = at(p);
      ctx.globalAlpha = p.connected ? 1 : 0.45;
      if (inView(pos)) drawDot(ctx, pos.x, pos.y, dot, PLAYER_CLASSES[p.playerClass].colorHex);
    }
    ctx.globalAlpha = 1;
    if (me) {
      const pos = at(me);
      const wave = this.calm?.matches ? 0.4 : (performance.now() % PULSE_MS) / PULSE_MS;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, dot * (1.1 + wave * 1.4), 0, Math.PI * 2);
      ctx.lineWidth = 2;
      ctx.strokeStyle = `rgba(255, 255, 255, ${0.9 * (1 - wave)})`;
      ctx.stroke();
      drawDot(ctx, pos.x, pos.y, dot, ME_COLOR);
    }
  }

  /** The objective is hidden or out of view: a star on the edge with an arrow towards it. */
  private drawEdgeStar(ctx: CanvasRenderingContext2D, me: Point, target: Point, w: number, h: number, r: number): void {
    const pad = r * 2.1;
    const from = { x: clamp(me.x, pad, w - pad), y: clamp(me.y, pad, h - pad) };
    const dx = target.x - from.x;
    const dy = target.y - from.y;
    if (!dx && !dy) return;
    const reachX = dx > 0 ? (w - pad - from.x) / dx : dx < 0 ? (pad - from.x) / dx : Infinity;
    const reachY = dy > 0 ? (h - pad - from.y) / dy : dy < 0 ? (pad - from.y) / dy : Infinity;
    const reach = Math.min(reachX, reachY);
    const x = from.x + dx * reach;
    const y = from.y + dy * reach;
    drawStar(ctx, x, y, r * 0.9);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.atan2(dy, dx));
    ctx.beginPath();
    ctx.moveTo(r * 2.05, 0);
    ctx.lineTo(r * 1.1, -r * 0.45);
    ctx.lineTo(r * 1.1, r * 0.45);
    ctx.closePath();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#1a1205';
    ctx.stroke();
    ctx.fillStyle = STAR_COLOR;
    ctx.fill();
    ctx.restore();
  }
}
