// Phase 27: pixel art made in code for each decoration, used until its PNG exists.
// No imports: the map editor loads this file on its own.

/** Drawing pixels per map square. */
export const DECOR_PX = 16;

export interface DecorImage {
  width: number;
  height: number;
  /** RGBA, top row first. */
  data: Uint8ClampedArray;
}

type Tones = [dark: number, mid: number, light: number];

const OUTLINE = 0x1f1a22;
const LEAF: Tones = [0x23593a, 0x35804a, 0x5cab58];
const PINE: Tones = [0x1a4a3c, 0x286650, 0x43896a];
const WOOD: Tones = [0x573821, 0x7b5230, 0xa27444];
const PLANK: Tones = [0x6d4a2b, 0x946a3e, 0xb98d57];
const ROCK: Tones = [0x565d6b, 0x7e8694, 0xaab1bb];
const STEEL: Tones = [0x434a57, 0x6d7685, 0xa4adba];
const EMBER: Tones = [0x9c4322, 0xcf6a2a, 0xf0a040];
const GOLD: Tones = [0xa8772a, 0xd6a637, 0xf3d468];
const FRESH: Tones = [0x3f7a3c, 0x66a84c, 0x9fd06a];
const DEAD: Tones = [0x4a3f3a, 0x6f6057, 0x958578];
const BONE: Tones = [0xa99b80, 0xd8ccb0, 0xf4ead4];
const HAY: Tones = [0xa5822f, 0xcfa845, 0xeacb70];
const PLASTER: Tones = [0xb79f7c, 0xd6c19b, 0xeadcbc];
const HIDE: Tones = [0x6b4630, 0x916543, 0xb78959];
const FIRE: Tones = [0xd9481c, 0xf59a2c, 0xffe27a];
const OBSIDIAN: Tones = [0x17131f, 0x2d2440, 0x6b5a94];
const ROOFS: Record<string, Tones> = {
  red: [0x7c2c2a, 0xa8423a, 0xcb6450],
  blue: [0x2b4470, 0x406399, 0x638bbf],
  straw: [0x96702c, 0xc09a45, 0xe0c26b],
};

/** 0..1, always the same for the same square. */
function noise(x: number, y: number, seed: number): number {
  let n = Math.imul(x + 1, 374761393) ^ Math.imul(y + 1, 668265263) ^ Math.imul(seed + 7, 1274126177);
  n = Math.imul(n ^ (n >>> 13), 1103515245);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

class Pix {
  readonly px: Int32Array;

  constructor(
    readonly w: number,
    readonly h: number
  ) {
    this.px = new Int32Array(w * h).fill(-1);
  }

  dot(x: number, y: number, c: number): void {
    if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.px[y * this.w + x] = c;
  }

  rect(x: number, y: number, w: number, h: number, c: number): void {
    for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) this.dot(xx, yy, c);
  }

  /** Box lit from the top left. */
  box(x: number, y: number, w: number, h: number, t: Tones): void {
    this.rect(x, y, w, h, t[1]);
    this.rect(x, y, w, 1, t[2]);
    this.rect(x, y, 1, h, t[2]);
    this.rect(x, y + h - 1, w, 1, t[0]);
    this.rect(x + w - 1, y, 1, h, t[0]);
  }

  /** Round post: light on the left, dark on the right. */
  post(x: number, y: number, w: number, h: number, t: Tones): void {
    this.rect(x, y, w, h, t[1]);
    this.rect(x, y, Math.max(1, Math.floor(w / 3)), h, t[2]);
    this.rect(x + w - Math.max(1, Math.floor(w / 3)), y, Math.max(1, Math.floor(w / 3)), h, t[0]);
  }

  /** Rough ball (leaves, rocks) lit from the top left. */
  blob(cx: number, cy: number, rx: number, ry: number, t: Tones, seed: number, rough = 0.3): void {
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++) {
      for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
        const nx = (x - cx) / rx;
        const ny = (y - cy) / ry;
        const n = noise(x, y, seed);
        if (nx * nx + ny * ny > 1 - n * rough * 0.5) continue;
        const light = -(nx * 0.55 + ny * 0.85) + (n - 0.5) * rough * 2;
        this.dot(x, y, light > 0.38 ? t[2] : light > -0.3 ? t[1] : t[0]);
      }
    }
  }

  line(x0: number, y0: number, x1: number, y1: number, c: number, thick = 1): void {
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= steps; i++) {
      this.rect(Math.round(x0 + ((x1 - x0) * i) / steps), Math.round(y0 + ((y1 - y0) * i) / steps), thick, thick, c);
    }
  }

  /** Dark line around the drawing. */
  outline(): this {
    const src = this.px.slice();
    const solid = (x: number, y: number): boolean => x >= 0 && y >= 0 && x < this.w && y < this.h && src[y * this.w + x] >= 0;
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        if (!solid(x, y) && (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1))) this.dot(x, y, OUTLINE);
      }
    }
    return this;
  }

  image(): DecorImage {
    const data = new Uint8ClampedArray(this.w * this.h * 4);
    this.px.forEach((c, i) => {
      if (c < 0) return;
      data[i * 4] = c >> 16;
      data[i * 4 + 1] = (c >> 8) & 255;
      data[i * 4 + 2] = c & 255;
      data[i * 4 + 3] = 255;
    });
    return { width: this.w, height: this.h, data };
  }
}

function flame(p: Pix, cx: number, bottom: number, size: number): void {
  for (let i = 0; i < size; i++) {
    const half = Math.round(Math.sin(((i + 1.5) / (size + 1.5)) * Math.PI) * size * 0.34);
    const sway = i > size * 0.6 ? 1 : 0;
    p.rect(cx - half + sway, bottom - i, half * 2 + 1, 1, FIRE[0]);
    if (half > 0 && i < size * 0.75) p.rect(cx - half + 1, bottom - i, half * 2 - 1, 1, FIRE[1]);
    if (half > 1 && i < size * 0.5) p.rect(cx - half + 2, bottom - i, half * 2 - 3, 1, FIRE[2]);
  }
}

function barrel(p: Pix, x: number, y: number, w: number, h: number): void {
  p.post(x, y, w, h, PLANK);
  p.rect(x + 1, y, w - 2, 1, PLANK[2]);
  p.rect(x, y + 2, w, 1, STEEL[0]);
  p.rect(x, y + h - 3, w, 1, STEEL[0]);
}

function crate(p: Pix, x: number, y: number, s: number): void {
  p.box(x, y, s, s, PLANK);
  p.line(x + 1, y + s - 2, x + s - 2, y + 1, WOOD[0]);
  p.rect(x + 1, y + 1, s - 2, 1, WOOD[1]);
  p.rect(x + 1, y + s - 2, s - 2, 1, WOOD[1]);
}

function wheel(p: Pix, cx: number, cy: number, r: number, t: Tones): void {
  for (let y = -r; y <= r; y++) {
    for (let x = -r; x <= r; x++) {
      const d = Math.sqrt(x * x + y * y);
      if (d <= r + 0.3) p.dot(cx + x, cy + y, d > r - 1.1 ? t[0] : x === 0 || y === 0 ? t[2] : 0x2b2018);
    }
  }
}

function brazier(lit: boolean): Pix {
  const p = new Pix(16, 24);
  p.line(5, 15, 3, 22, STEEL[0], 2);
  p.line(9, 15, 11, 22, STEEL[0], 2);
  p.post(7, 14, 2, 8, STEEL);
  p.box(2, 11, 12, 4, STEEL);
  if (lit) {
    flame(p, 5, 11, 6);
    flame(p, 10, 11, 6);
    flame(p, 7, 11, 10);
  } else p.blob(7.5, 10.5, 5, 2, [0x1c1719, 0x2f282a, 0x4a4142], 117, 0.8);
  return p.outline();
}

function flowers(tones: Tones): Pix {
  const p = new Pix(16, 16);
  for (const [x, y] of [[3, 4], [10, 2], [7, 8], [12, 10], [3, 12]]) {
    p.rect(x, y + 1, 1, 3, LEAF[1]);
    p.dot(x + 1, y + 3, LEAF[2]);
    p.dot(x - 1, y, tones[1]);
    p.dot(x + 1, y, tones[0]);
    p.dot(x, y - 1, tones[2]);
    p.dot(x, y + 1, tones[0]);
    p.dot(x, y, 0xffe9a3);
  }
  return p;
}

function oak(leaf: Tones): Pix {
  const p = new Pix(32, 40);
  p.post(13, 24, 6, 15, WOOD);
  p.rect(11, 37, 10, 2, WOOD[0]);
  p.blob(8, 18, 7, 7, leaf, 1);
  p.blob(23, 18, 7.5, 7, leaf, 2);
  p.blob(16, 21, 9, 6, leaf, 3);
  p.blob(15.5, 11, 11, 9.5, leaf, 4);
  return p.outline();
}

function birch(leaf: Tones): Pix {
  const p = new Pix(24, 44);
  p.post(10, 18, 4, 25, [0xb9b4a8, 0xdedacd, 0xf6f3ea]);
  for (const [x, y, w] of [[10, 28, 2], [12, 32, 2], [10, 36, 2], [11, 40, 2]]) p.rect(x, y, w, 1, 0x3a3436);
  p.blob(7, 20, 5.5, 6, leaf, 81);
  p.blob(16.5, 18, 5.5, 6.5, leaf, 82);
  p.blob(12, 10, 7.5, 8.5, leaf, 83);
  return p.outline();
}

function skull(p: Pix, x: number, y: number): void {
  p.rect(x, y, 6, 4, BONE[1]);
  p.rect(x, y, 6, 1, BONE[2]);
  p.rect(x + 1, y + 4, 4, 1, BONE[0]);
  p.dot(x + 1, y + 2, OUTLINE);
  p.dot(x + 4, y + 2, OUTLINE);
}

/** Pointed log. */
function stake(p: Pix, x: number, top: number, w: number, h: number, t: Tones): void {
  p.post(x, top + 2, w, h - 2, t);
  p.rect(x + 1, top + 1, w - 2, 1, PLANK[2]);
  p.dot(x + (w >> 1), top, PLANK[2]);
}

/** Roof with rows of tiles, narrower at the top. */
function roof(p: Pix, x: number, y: number, w: number, h: number, inset: number, t: Tones): void {
  for (let i = 0; i < h; i++) {
    const cut = Math.round(inset * (1 - i / (h - 1)));
    const row = Math.floor(i / 4);
    for (let xx = x + cut; xx < x + w - cut; xx++) {
      const seam = i % 4 === 3 || (xx + row * 3) % 6 === 0;
      const lit = i % 4 === 0 && noise(xx, row, 5) > 0.35;
      p.dot(xx, y + i, seam ? t[0] : lit ? t[2] : t[1]);
    }
  }
  p.rect(x + inset, y, w - inset * 2, 2, t[2]);
  p.rect(x, y + h - 1, w, 1, t[0]);
}

function windowAt(p: Pix, x: number, y: number): void {
  p.rect(x, y, 8, 8, WOOD[0]);
  p.rect(x + 1, y + 1, 6, 6, 0xffd98a);
  p.rect(x + 1, y + 1, 3, 2, 0xfff0c2);
  p.rect(x + 4, y + 1, 1, 6, WOOD[0]);
  p.rect(x + 1, y + 4, 6, 1, WOOD[0]);
}

/** The door is on the second square from the left, like DecorDef.open. */
function house(big: boolean, color: string): Pix {
  const w = big ? 64 : 48;
  const h = big ? 80 : 64;
  const p = new Pix(w, h);
  const t = ROOFS[color];
  const roofH = big ? 44 : 36;
  const chimney = w - 16;
  p.box(chimney, 3, 7, 16, ROCK);
  p.rect(chimney - 1, 2, 9, 2, ROCK[0]);
  // Walls
  p.rect(4, roofH - 2, w - 8, h - roofH + 1, PLASTER[1]);
  p.rect(4, roofH - 2, w - 8, 5, PLASTER[0]);
  p.rect(4, h - 5, w - 8, 4, ROCK[1]);
  for (let x = 4; x < w - 4; x += 5) p.rect(x, h - 5, 1, 4, ROCK[0]);
  p.rect(4, h - 5, w - 8, 1, ROCK[2]);
  for (const x of [4, w - 7]) p.post(x, roofH - 2, 3, h - roofH + 1, WOOD);
  roof(p, 1, big ? 8 : 6, w - 2, roofH - (big ? 8 : 6), big ? 13 : 10, t);
  // Door
  p.rect(18, h - 17, 12, 16, WOOD[0]);
  p.rect(19, h - 16, 10, 15, PLANK[1]);
  for (const x of [22, 25]) p.rect(x, h - 16, 1, 15, PLANK[0]);
  p.rect(19, h - 16, 10, 1, PLANK[2]);
  p.dot(27, h - 8, 0xffd15c);
  windowAt(p, 8, h - 18);
  windowAt(p, w - 16, h - 18);
  if (big) {
    windowAt(p, w - 28, h - 18);
    // Attic window
    p.rect(26, 20, 12, 13, t[0]);
    p.rect(27, 21, 10, 12, PLASTER[1]);
    windowAt(p, 28, 23);
  }
  return p.outline();
}

const DRAW: Record<string, () => Pix> = {
  oak: () => oak(LEAF),
  pine: () => {
    const p = new Pix(24, 44);
    p.post(10, 36, 4, 7, WOOD);
    for (const [top, height, half] of [[20, 18, 11], [11, 16, 9], [2, 14, 6]]) {
      for (let i = 0; i < height; i++) {
        const reach = Math.max(0, Math.round((i / (height - 1)) * half - noise(i, top, 3) * 1.4));
        for (let x = 12 - reach; x < 12 + reach; x++) {
          const n = noise(x, top + i, 4);
          p.dot(x, top + i, i > height - 4 ? PINE[0] : x < 11 && n > 0.5 ? PINE[2] : x > 14 || n < 0.2 ? PINE[0] : PINE[1]);
        }
      }
    }
    return p.outline();
  },
  bush: () => {
    const p = new Pix(16, 16);
    p.blob(5, 10, 4, 4, LEAF, 5);
    p.blob(10.5, 10, 4, 4, LEAF, 6);
    p.blob(8, 7.5, 5, 5, LEAF, 7);
    for (const [x, y] of [[5, 8], [10, 6], [11, 11]]) p.dot(x, y, 0xd9534a);
    return p.outline();
  },
  flowers_red: () => flowers([0xb3363b, 0xe05555, 0xff8d80]),
  flowers_yellow: () => flowers([0xc98a1e, 0xf2bd3a, 0xffe07a]),
  flowers_blue: () => flowers([0x3f5cb8, 0x6b8be8, 0xa6bdff]),
  rock_small: () => {
    const p = new Pix(16, 16);
    p.blob(8, 9.5, 6.4, 5, ROCK, 11, 0.16);
    p.line(8, 8, 10, 11, ROCK[0]);
    return p.outline();
  },
  rock_big: () => {
    const p = new Pix(32, 28);
    p.blob(23, 19.5, 8, 7, ROCK, 12, 0.14);
    p.blob(12.5, 15, 11, 12, ROCK, 13, 0.14);
    p.line(13, 11, 17, 17, ROCK[0]);
    p.line(17, 17, 15, 22, ROCK[0]);
    p.rect(4, 24, 8, 2, LEAF[1]);
    p.rect(18, 25, 6, 1, LEAF[1]);
    return p.outline();
  },
  tall_grass: () => {
    const p = new Pix(16, 16);
    for (let x = 0; x < 16; x++) {
      const tall = 8 + Math.floor(noise(x, 1, 21) * 7);
      const tone = LEAF[Math.floor(noise(x, 2, 22) * 3)];
      p.rect(x, 16 - tall, 1, tall, tone);
      p.dot(x + (x % 2 ? 1 : -1), 16 - tall, LEAF[2]);
    }
    p.rect(0, 14, 16, 2, LEAF[0]);
    return p;
  },
  mushrooms: () => {
    const p = new Pix(16, 16);
    for (const [x, y, s] of [[3, 7, 3], [9, 4, 3], [10, 11, 2]]) {
      p.rect(x + s - 1, y + 2, 2, 3, 0xeadcc0);
      p.rect(x, y, s * 2, 2, 0xc2413b);
      p.rect(x + 1, y - 1, s * 2 - 2, 1, 0xe06a5a);
      p.dot(x + 1, y, 0xfff1df);
      p.dot(x + s * 2 - 2, y, 0xfff1df);
    }
    return p.outline();
  },
  log: () => {
    const p = new Pix(32, 16);
    p.rect(5, 4, 25, 10, WOOD[1]);
    p.rect(5, 4, 25, 2, WOOD[2]);
    p.rect(5, 11, 25, 3, WOOD[0]);
    for (const [x, y, l] of [[10, 7, 6], [19, 8, 7], [14, 10, 5]]) p.rect(x, y, l, 1, WOOD[0]);
    p.blob(5, 9, 4, 5.4, [0xa27444, 0xc79a62, 0xdfb985], 31, 0);
    p.blob(5, 9, 1.6, 2.4, [WOOD[1], WOOD[1], WOOD[1]], 32, 0);
    p.rect(20, 3, 7, 2, LEAF[1]);
    return p.outline();
  },
  stump: () => {
    const p = new Pix(16, 16);
    p.post(4, 7, 9, 7, WOOD);
    p.rect(2, 12, 13, 2, WOOD[0]);
    p.blob(8, 6.5, 5, 2.8, [0xc79a62, 0xc79a62, 0xdfb985], 33, 0);
    p.blob(8, 6.5, 2.2, 1.2, [WOOD[2], WOOD[2], WOOD[2]], 34, 0);
    return p.outline();
  },

  house_small_red: () => house(false, 'red'),
  house_small_blue: () => house(false, 'blue'),
  house_small_straw: () => house(false, 'straw'),
  house_big_red: () => house(true, 'red'),
  house_big_blue: () => house(true, 'blue'),
  house_big_straw: () => house(true, 'straw'),
  fence: () => {
    const p = new Pix(16, 16);
    for (const y of [6, 11]) {
      p.rect(0, y, 16, 2, PLANK[1]);
      p.rect(0, y, 16, 1, PLANK[2]);
      p.rect(0, y + 2, 16, 1, OUTLINE);
    }
    for (const x of [2, 10]) {
      p.rect(x - 1, 3, 5, 13, OUTLINE);
      p.post(x, 3, 3, 12, PLANK);
      p.rect(x, 2, 3, 1, PLANK[2]);
    }
    return p;
  },
  fence_side: () => {
    const p = new Pix(16, 20);
    p.rect(6, 0, 4, 20, OUTLINE);
    p.post(7, 0, 2, 20, PLANK);
    for (const y of [2, 12]) {
      p.rect(5, y - 1, 6, 8, OUTLINE);
      p.post(6, y, 4, 6, PLANK);
      p.rect(6, y - 1, 4, 1, PLANK[2]);
    }
    return p;
  },
  gate: () => {
    const p = new Pix(16, 16);
    // Open: two posts and the doors folded back
    for (const x of [0, 13]) {
      p.rect(x, 0, 3, 16, OUTLINE);
      p.post(x, 1, 3, 14, WOOD);
      p.rect(x, 0, 3, 1, WOOD[2]);
    }
    for (const x of [3, 11]) {
      p.rect(x, 4, 2, 10, PLANK[1]);
      p.rect(x, 4, 2, 1, PLANK[2]);
      p.rect(x, 13, 2, 1, PLANK[0]);
    }
    return p;
  },
  well: () => {
    const p = new Pix(32, 44);
    p.post(4, 12, 3, 20, WOOD);
    p.post(25, 12, 3, 20, WOOD);
    p.rect(7, 18, 18, 2, WOOD[1]);
    p.rect(15, 20, 1, 7, 0xd8c79a);
    p.box(13, 24, 6, 5, PLANK);
    p.rect(3, 28, 26, 14, ROCK[1]);
    p.blob(16, 29, 13, 4.5, [ROCK[1], ROCK[2], ROCK[2]], 41, 0);
    p.blob(16, 29.5, 10, 3, [0x1b4369, 0x245887, 0x3f7fb8], 42, 0);
    for (let row = 0; row < 3; row++) {
      p.rect(3, 34 + row * 3, 26, 1, ROCK[0]);
      for (let x = 5 + (row % 2) * 4; x < 29; x += 8) p.rect(x, 34 + row * 3, 1, 3, ROCK[0]);
    }
    roof(p, 1, 2, 30, 12, 9, ROOFS.red);
    return p.outline();
  },
  cart: () => {
    const p = new Pix(32, 24);
    p.blob(12, 8, 8, 5.5, [0xa5822f, 0xcfa845, 0xeacb70], 43);
    p.rect(2, 9, 22, 8, PLANK[1]);
    p.rect(2, 9, 22, 1, PLANK[2]);
    p.rect(2, 13, 22, 1, PLANK[0]);
    p.rect(2, 16, 22, 1, PLANK[0]);
    p.line(24, 14, 30, 18, WOOD[1], 1);
    p.line(24, 15, 30, 19, WOOD[0], 1);
    wheel(p, 7, 18, 4, WOOD);
    wheel(p, 19, 18, 4, WOOD);
    return p.outline();
  },
  market_stall: () => {
    const p = new Pix(32, 44);
    for (const x of [3, 27]) p.post(x, 12, 2, 30, WOOD);
    p.rect(5, 16, 22, 10, 0x3a2b26);
    p.rect(2, 27, 28, 3, PLANK[2]);
    p.rect(3, 30, 26, 12, PLANK[1]);
    for (let x = 7; x < 29; x += 5) p.rect(x, 30, 1, 12, PLANK[0]);
    // Goods on the counter
    for (const [x, c] of [[5, 0xd9534a], [9, 0xe8a33a], [13, 0x6fae4c], [18, 0xd9534a], [22, 0xb07bd6]]) {
      p.blob(x + 1.5, 25, 2, 2, [c, c, 0xffe9c9], x, 0);
    }
    for (let x = 1; x < 31; x++) {
      const stripe = Math.floor((x - 1) / 5) % 2 === 0;
      const c = stripe ? 0xc9443e : 0xf2e6cf;
      p.rect(x, 3, 1, 9, c);
      p.rect(x, 12, 1, (x - 1) % 5 === 0 || (x - 1) % 5 === 4 ? 2 : 4, stripe ? 0x9c2f30 : 0xcdbd9f);
    }
    p.rect(1, 3, 30, 1, 0xffffff);
    return p.outline();
  },
  lamp_post: () => {
    const p = new Pix(16, 36);
    p.post(7, 12, 2, 21, STEEL);
    p.rect(5, 32, 6, 3, STEEL[0]);
    p.rect(5, 11, 6, 1, STEEL[2]);
    p.rect(4, 4, 8, 7, STEEL[0]);
    p.rect(5, 4, 6, 7, FIRE[1]);
    p.rect(6, 5, 3, 4, FIRE[2]);
    p.rect(3, 3, 10, 1, STEEL[1]);
    p.rect(5, 2, 6, 1, STEEL[1]);
    return p.outline();
  },
  barrels: () => {
    const p = new Pix(16, 20);
    barrel(p, 5, 1, 7, 9);
    barrel(p, 1, 9, 7, 10);
    barrel(p, 9, 9, 6, 10);
    return p.outline();
  },
  sign: () => {
    const p = new Pix(16, 20);
    p.post(7, 9, 3, 10, WOOD);
    p.box(1, 2, 14, 8, PLANK);
    p.rect(3, 4, 9, 1, WOOD[0]);
    p.rect(3, 6, 7, 1, WOOD[0]);
    return p.outline();
  },

  tent: () => {
    const p = new Pix(32, 40);
    p.line(14, 1, 18, 6, WOOD[2]);
    p.line(18, 1, 14, 6, WOOD[1]);
    for (let y = 5; y < 39; y++) {
      const half = Math.round(((y - 4) / 34) * 14);
      for (let x = 16 - half; x < 16 + half; x++) {
        const patch = noise(Math.floor(x / 5), Math.floor(y / 6), 51);
        p.dot(x, y, x > 16 + half * 0.35 ? HIDE[0] : patch > 0.7 ? HIDE[2] : HIDE[1]);
      }
    }
    for (let y = 19; y < 39; y++) {
      const half = Math.round(((y - 18) / 20) * 6);
      p.rect(16 - half, y, half * 2, 1, 0x241a1c);
    }
    p.line(16, 18, 10, 38, HIDE[2]);
    // Goblin mark
    p.rect(9, 27, 2, 2, 0xb3363b);
    p.rect(6, 31, 3, 2, 0xb3363b);
    p.rect(23, 28, 2, 3, 0xb3363b);
    return p.outline();
  },
  totem: () => {
    const p = new Pix(16, 36);
    p.post(4, 5, 8, 30, WOOD);
    p.rect(1, 9, 14, 3, 0xb3363b);
    p.rect(1, 9, 14, 1, 0xe05555);
    for (const y of [14, 24]) {
      p.rect(5, y, 2, 2, 0xffd15c);
      p.rect(9, y, 2, 2, 0xffd15c);
      p.rect(5, y + 4, 6, 3, 0x2a1a14);
      p.dot(6, y + 4, 0xf4ead4);
      p.dot(9, y + 4, 0xf4ead4);
      p.rect(4, y + 8, 8, 1, WOOD[0]);
    }
    p.line(3, 5, 1, 1, 0xf4ead4);
    p.line(12, 5, 14, 1, 0xf4ead4);
    p.rect(5, 2, 6, 3, LEAF[1]);
    return p.outline();
  },
  campfire: () => {
    const p = new Pix(16, 20);
    p.line(2, 16, 12, 13, WOOD[1], 2);
    p.line(12, 16, 3, 13, WOOD[0], 2);
    flame(p, 7, 14, 12);
    for (const x of [1, 5, 9, 12]) p.box(x, 16, 3, 3, ROCK);
    return p.outline();
  },
  rail: () => {
    const p = new Pix(16, 16);
    for (const x of [1, 6, 11]) p.box(x, 1, 3, 14, WOOD);
    for (const y of [4, 11]) {
      p.rect(0, y - 1, 16, 1, STEEL[2]);
      p.rect(0, y, 16, 1, STEEL[1]);
      p.rect(0, y + 1, 16, 1, STEEL[0]);
    }
    return p;
  },
  // Joins the right and the bottom side
  rail_corner: () => {
    const p = new Pix(16, 16);
    for (const a of [0.2, 0.785, 1.37]) {
      p.line(16 - Math.cos(a) * 3, 16 - Math.sin(a) * 3, 16 - Math.cos(a) * 14, 16 - Math.sin(a) * 14, WOOD[1], 2);
    }
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const d = Math.hypot(15.5 - x, 15.5 - y);
        for (const r of [4, 11]) if (Math.abs(d - r) < 1.5) p.dot(x, y, d > r + 0.5 ? STEEL[2] : d > r - 0.5 ? STEEL[1] : STEEL[0]);
      }
    }
    return p;
  },
  mine_cart: () => {
    const p = new Pix(16, 20);
    p.blob(7.5, 6, 5.5, 4, [0x4b3d5e, 0x7d6aa5, 0xc3aef0], 61, 0.8);
    p.box(1, 7, 14, 8, STEEL);
    p.rect(1, 10, 14, 1, STEEL[0]);
    p.dot(3, 9, STEEL[2]);
    p.dot(12, 9, STEEL[2]);
    wheel(p, 4, 16, 2, STEEL);
    wheel(p, 11, 16, 2, STEEL);
    return p.outline();
  },
  crates: () => {
    const p = new Pix(16, 24);
    crate(p, 4, 1, 9);
    crate(p, 1, 10, 13);
    return p.outline();
  },
  wall_torch: () => {
    const p = new Pix(16, 16);
    p.post(7, 8, 3, 6, WOOD);
    p.rect(6, 11, 5, 1, STEEL[1]);
    flame(p, 8, 8, 7);
    return p.outline();
  },
  cave_entrance: () => {
    const p = new Pix(48, 48);
    p.blob(10, 30, 10, 17, ROCK, 71, 0.16);
    p.blob(38, 30, 9.5, 17, ROCK, 72, 0.16);
    p.blob(24, 16, 19, 14, ROCK, 73, 0.16);
    p.rect(3, 38, 42, 9, ROCK[1]);
    p.rect(3, 45, 42, 2, ROCK[0]);
    // The hole and its wooden frame, on the middle square
    p.blob(24, 26, 9, 9, [0x15121a, 0x15121a, 0x15121a], 74, 0);
    p.rect(15, 26, 18, 21, 0x15121a);
    p.post(13, 22, 3, 25, WOOD);
    p.post(32, 22, 3, 25, WOOD);
    p.rect(12, 19, 24, 3, WOOD[1]);
    p.rect(12, 19, 24, 1, WOOD[2]);
    p.rect(12, 21, 24, 1, WOOD[0]);
    for (const [x, y] of [[6, 24], [40, 28], [21, 8]]) p.line(x, y, x + 3, y + 4, ROCK[0]);
    p.rect(8, 45, 5, 2, LEAF[1]);
    return p.outline();
  },

  // Phase 27B: autumn and dead
  oak_autumn: () => oak(EMBER),
  birch: () => birch(FRESH),
  birch_autumn: () => birch(GOLD),
  dead_tree: () => {
    const p = new Pix(32, 40);
    p.post(13, 16, 5, 23, DEAD);
    p.rect(11, 37, 9, 2, DEAD[0]);
    const branches = [[14, 20, 5, 11], [5, 11, 2, 11], [8, 14, 8, 6], [16, 18, 25, 10], [25, 10, 29, 11], [22, 13, 22, 5], [15, 17, 13, 5], [14, 9, 18, 3], [17, 25, 24, 21]];
    branches.forEach(([x0, y0, x1, y1], i) => p.line(x0, y0, x1, y1, DEAD[i % 2 ? 2 : 1], i < 5 ? 2 : 1));
    p.rect(14, 26, 2, 3, DEAD[0]);
    return p.outline();
  },
  dead_bush: () => {
    const p = new Pix(16, 16);
    for (const [x, y, t] of [[2, 6, 1], [4, 3, 2], [8, 2, 1], [11, 4, 2], [14, 7, 1], [1, 10, 2], [14, 11, 0]]) p.line(8, 14, x, y, DEAD[t]);
    for (const [x, y] of [[3, 3], [6, 5], [10, 2], [13, 4]]) p.dot(x, y, DEAD[2]);
    return p.outline();
  },
  fallen_leaves: () => {
    const p = new Pix(16, 16);
    const leaves = [[1, 2], [6, 1], [12, 3], [4, 6], [9, 6], [14, 8], [2, 10], [7, 11], [11, 12], [4, 14]];
    leaves.forEach(([x, y], i) => {
      const t = i % 3 === 0 ? GOLD : EMBER;
      p.rect(x, y, 2, 1, t[1]);
      p.dot(x + (i % 2), y - 1, t[2]);
      p.dot(x + 1 - (i % 2), y + 1, t[0]);
    });
    return p;
  },
  leaf_pile: () => {
    const p = new Pix(16, 16);
    p.blob(7.5, 12.5, 7, 5, EMBER, 84, 0.8);
    p.rect(1, 14, 14, 1, EMBER[0]);
    for (const [x, y] of [[4, 11], [8, 9], [11, 12], [6, 13]]) p.rect(x, y, 2, 1, GOLD[1]);
    p.dot(9, 11, 0xb3363b);
    p.dot(3, 13, 0xb3363b);
    return p.outline();
  },
  pumpkins: () => {
    const p = new Pix(16, 16);
    const orange: Tones = [0xa8481c, 0xdd7424, 0xf6a040];
    for (const [cx, cy, r] of [[5, 6, 3.4], [11.5, 9.5, 3.6], [4.5, 11.5, 3.6]]) {
      p.blob(cx, cy, r, r * 0.85, orange, 85, 0);
      p.rect(Math.round(cx), Math.round(cy - r * 0.6), 1, Math.round(r * 1.3), orange[0]);
      p.rect(Math.round(cx), Math.round(cy - r) - 1, 1, 2, LEAF[1]);
    }
    return p.outline();
  },
  haystack: () => {
    const p = new Pix(32, 28);
    p.blob(15.5, 15, 14, 12, HAY, 86, 0.5);
    p.rect(2, 16, 27, 10, HAY[1]);
    for (let i = 0; i < 46; i++) {
      p.rect(3 + Math.floor(noise(i, 1, 87) * 23), 8 + Math.floor(noise(i, 2, 87) * 17), 3, 1, HAY[i % 2 ? 0 : 2]);
    }
    p.rect(2, 25, 27, 1, HAY[0]);
    p.line(22, 12, 28, 2, WOOD[2]);
    return p.outline();
  },

  // Phase 27B: goblin camp
  spikes: () => {
    const p = new Pix(16, 20);
    p.rect(0, 14, 16, 3, WOOD[0]);
    [[0, 4], [4, 1], [8, 3], [12, 0]].forEach(([x, y]) => {
      p.rect(x, y + 2, 4, 18 - y, OUTLINE);
      stake(p, x, y, 3, 19 - y, PLANK);
    });
    p.rect(0, 12, 16, 1, 0xd8c79a);
    return p;
  },
  goblin_banner: () => {
    const p = new Pix(16, 36);
    p.post(2, 2, 2, 33, WOOD);
    p.rect(1, 4, 14, 1, WOOD[2]);
    for (let x = 4; x < 14; x++) p.rect(x, 5, 1, 17 + ((x * 5) % 4), x < 6 ? 0xc9443e : 0xa8323a);
    // Goblin face
    p.rect(6, 10, 6, 5, LEAF[1]);
    p.rect(4, 10, 2, 1, LEAF[1]);
    p.rect(12, 10, 2, 1, LEAF[1]);
    p.dot(7, 11, 0xffd15c);
    p.dot(10, 11, 0xffd15c);
    p.rect(7, 13, 4, 1, OUTLINE);
    p.rect(1, 1, 4, 1, BONE[2]);
    return p.outline();
  },
  cage: () => {
    const p = new Pix(16, 24);
    p.rect(2, 5, 12, 16, 0x241f28);
    for (const x of [1, 5, 9, 13]) p.post(x, 4, 2, 17, STEEL);
    p.box(1, 3, 14, 3, WOOD);
    p.box(1, 19, 14, 4, WOOD);
    p.rect(7, 1, 2, 2, STEEL[1]);
    p.rect(9, 12, 3, 3, FIRE[1]);
    return p.outline();
  },
  bone_pile: () => {
    const p = new Pix(16, 16);
    for (const [x0, y0, x1, y1] of [[2, 12, 9, 9], [7, 13, 14, 11], [3, 7, 6, 12], [10, 6, 13, 9]]) {
      p.line(x0, y0, x1, y1, BONE[1]);
      p.dot(x0, y0 - 1, BONE[2]);
      p.dot(x1, y1 + 1, BONE[0]);
    }
    skull(p, 5, 4);
    return p.outline();
  },
  skull_pole: () => {
    const p = new Pix(16, 32);
    p.post(7, 3, 2, 28, WOOD);
    p.line(4, 2, 7, 6, 0xb3363b);
    p.line(11, 2, 8, 6, LEAF[2]);
    for (const y of [5, 12, 19]) skull(p, 5, y);
    p.rect(5, 29, 6, 2, ROCK[1]);
    return p.outline();
  },
  weapon_rack: () => {
    const p = new Pix(32, 24);
    for (const x of [2, 27]) p.post(x, 5, 3, 18, WOOD);
    // Spear, axe, sword
    p.rect(8, 3, 1, 19, PLANK[2]);
    p.rect(7, 2, 3, 3, STEEL[2]);
    p.rect(15, 4, 1, 18, PLANK[2]);
    p.box(12, 4, 7, 5, STEEL);
    p.rect(22, 3, 2, 12, STEEL[2]);
    p.rect(20, 15, 6, 1, FIRE[1]);
    p.rect(22, 16, 2, 4, WOOD[0]);
    p.box(1, 10, 30, 2, PLANK);
    p.box(1, 18, 30, 3, PLANK);
    return p.outline();
  },
  war_drum: () => {
    const p = new Pix(16, 20);
    p.post(2, 7, 12, 11, [0x7c2c2a, 0xa8423a, 0xcb6450]);
    for (let x = 2; x < 13; x += 4) {
      p.line(x, 8, x + 2, 16, BONE[1]);
      p.line(x + 2, 16, x + 3, 9, BONE[1]);
    }
    p.rect(2, 17, 12, 1, WOOD[0]);
    p.blob(7.5, 6, 6.5, 3, [HIDE[2], BONE[1], BONE[2]], 88, 0);
    p.line(4, 1, 8, 5, BONE[2]);
    p.line(12, 1, 9, 5, BONE[2]);
    return p.outline();
  },
  cooking_pot: () => {
    const p = new Pix(16, 20);
    p.line(2, 18, 13, 17, WOOD[1]);
    for (const x of [4, 8, 11]) flame(p, x, 18, 5);
    p.blob(7.5, 10, 6.5, 5.5, [0x23222b, 0x3a3a47, 0x5d5f70], 89, 0);
    p.rect(1, 6, 14, 2, 0x5d5f70);
    p.rect(3, 5, 10, 2, 0x7fbf45);
    p.dot(5, 4, 0xb5e27a);
    p.dot(9, 3, 0xb5e27a);
    p.dot(10, 5, 0xb5e27a);
    return p.outline();
  },
  // Phase 42: furniture
  anvil: () => {
    const p = new Pix(16, 16);
    p.box(3, 12, 10, 3, WOOD);
    p.rect(6, 9, 5, 3, STEEL[0]);
    p.box(3, 5, 12, 4, STEEL);
    p.line(1, 6, 4, 6, STEEL[2], 2);
    return p.outline();
  },
  forge_furnace: () => {
    const p = new Pix(32, 32);
    p.box(10, 1, 12, 10, ROCK);
    p.box(2, 9, 28, 22, ROCK);
    for (let y = 14; y < 30; y += 5) p.rect(3, y, 26, 1, ROCK[0]);
    p.blob(16, 23, 9, 8, [0x15121a, 0x15121a, 0x15121a], 101, 0);
    p.rect(7, 23, 18, 7, 0x15121a);
    for (const x of [11, 16, 21]) flame(p, x, 29, 9);
    return p.outline();
  },
  tool_rack: () => {
    const p = new Pix(32, 24);
    p.box(1, 4, 30, 4, PLANK);
    p.box(1, 17, 30, 3, PLANK);
    for (const x of [2, 27]) p.post(x, 3, 3, 20, WOOD);
    for (const x of [8, 15, 22]) p.rect(x, 7, 2, 12, PLANK[2]);
    p.box(6, 6, 6, 4, STEEL);
    p.line(13, 8, 18, 5, STEEL[2], 2);
    p.rect(21, 5, 4, 5, STEEL[1]);
    return p.outline();
  },
  quench_barrel: () => {
    const p = new Pix(16, 16);
    p.post(2, 4, 12, 11, PLANK);
    for (const y of [7, 12]) p.rect(2, y, 12, 1, STEEL[1]);
    p.blob(7.5, 4, 5.5, 2.5, [0x2c6b8f, 0x3f8fb5, 0x9bd6e8], 102, 0);
    return p.outline();
  },
  bed: () => {
    const p = new Pix(16, 32);
    p.box(1, 1, 14, 6, WOOD);
    p.box(1, 6, 14, 24, PLANK);
    p.box(3, 6, 10, 6, [0xbfc4cc, 0xe4e7ec, 0xffffff]);
    p.box(2, 13, 12, 15, [0x7c2c2a, 0xa8423a, 0xcb6450]);
    p.rect(2, 14, 12, 2, 0xe4e7ec);
    return p.outline();
  },
  herb_shelf: () => {
    const p = new Pix(32, 28);
    p.box(1, 1, 30, 26, WOOD);
    for (const y of [3, 11, 19]) {
      p.rect(3, y, 26, 6, 0x2b1c12);
      p.rect(3, y + 6, 26, 1, PLANK[2]);
      for (let i = 0; i < 4; i++) p.blob(6 + i * 6, y + 3, 2.2, 2.4, i % 2 ? FRESH : LEAF, 103 + y + i, 0.8);
    }
    return p.outline();
  },
  cauldron: () => {
    const p = new Pix(16, 20);
    p.line(2, 18, 13, 17, WOOD[1]);
    p.blob(7.5, 11, 6.5, 6.5, [0x23222b, 0x3a3a47, 0x5d5f70], 104, 0);
    p.rect(1, 6, 14, 2, 0x5d5f70);
    p.rect(3, 5, 10, 2, 0x4fb84a);
    for (const [x, y] of [[5, 4], [9, 3], [11, 5]]) p.dot(x, y, 0xa6ec8a);
    return p.outline();
  },
  potion_table: () => {
    const p = new Pix(32, 20);
    p.box(1, 8, 30, 5, PLANK);
    for (const x of [3, 26]) p.post(x, 13, 3, 6, WOOD);
    [0xd9534f, 0x4fa3d9, 0x6cc24a, 0xb06ad9].forEach((c, i) => {
      const x = 4 + i * 7;
      p.rect(x + 1, 2, 2, 3, 0xdfe7ee);
      p.rect(x, 5, 4, 4, c);
      p.dot(x, 5, 0xffffff);
    });
    return p.outline();
  },
  bar_counter: () => {
    const p = new Pix(48, 20);
    p.box(0, 7, 48, 13, WOOD);
    for (let x = 0; x < 48; x += 8) p.rect(x, 9, 1, 11, WOOD[0]);
    p.box(0, 4, 48, 4, PLANK);
    for (const x of [8, 34]) {
      p.box(x, 0, 4, 5, GOLD);
      p.rect(x, 0, 4, 1, 0xffffff);
    }
    return p;
  },
  tavern_table: () => {
    const p = new Pix(32, 20);
    p.box(1, 6, 30, 7, PLANK);
    for (const x of [4, 25]) p.post(x, 13, 3, 6, WOOD);
    p.box(7, 2, 4, 5, GOLD);
    p.rect(7, 2, 4, 1, 0xffffff);
    p.blob(20, 7, 4, 2, [0x9aa1ab, 0xc9ced6, 0xf1f4f7], 105, 0);
    p.rect(18, 5, 4, 2, HIDE[1]);
    return p.outline();
  },
  stool: () => {
    const p = new Pix(16, 16);
    for (const x of [4, 10]) p.post(x, 8, 2, 7, WOOD);
    p.blob(7.5, 7, 5.5, 3, PLANK, 106, 0);
    return p.outline();
  },
  kegs: () => {
    const p = new Pix(16, 24);
    for (const [cx, cy] of [[7, 6], [7, 17]]) {
      wheel(p, cx, cy, 6, PLANK);
      p.blob(cx, cy, 4.5, 4.5, PLANK, 107, 0);
      p.rect(cx - 1, cy + 1, 2, 3, STEEL[2]);
    }
    return p.outline();
  },
  fireplace: () => {
    const p = new Pix(32, 32);
    p.box(2, 5, 28, 26, ROCK);
    for (let y = 9; y < 30; y += 5) p.rect(3, y, 26, 1, ROCK[0]);
    p.box(0, 3, 32, 4, WOOD);
    p.rect(8, 13, 16, 17, 0x15121a);
    p.line(10, 28, 21, 26, WOOD[1], 2);
    flame(p, 16, 27, 12);
    flame(p, 11, 28, 6);
    return p.outline();
  },
  bookshelf: () => {
    const p = new Pix(32, 32);
    p.box(1, 1, 30, 30, WOOD);
    const covers = [0xa8423a, 0x406399, 0x3f7a3c, 0xd6a637, 0x7d6aa5];
    for (const y of [3, 12, 21]) {
      p.rect(3, y, 26, 8, 0x2b1c12);
      for (let i = 0; i < 8; i++) {
        const tall = 5 + Math.floor(noise(i, y, 108) * 3);
        p.rect(4 + i * 3, y + 8 - tall, 2, tall, covers[Math.floor(noise(i, y, 109) * covers.length)]);
      }
    }
    return p.outline();
  },
  desk_books: () => {
    const p = new Pix(32, 20);
    p.box(1, 8, 30, 4, PLANK);
    p.box(2, 12, 9, 7, WOOD);
    p.post(26, 12, 3, 7, WOOD);
    p.rect(4, 6, 8, 2, 0x406399);
    p.rect(5, 4, 7, 2, 0xa8423a);
    p.rect(15, 6, 9, 3, BONE[2]);
    p.rect(19, 6, 1, 3, BONE[0]);
    p.line(26, 7, 28, 2, 0xffffff);
    return p.outline();
  },
  globe: () => {
    const p = new Pix(16, 24);
    p.rect(7, 13, 2, 7, GOLD[1]);
    p.box(3, 19, 10, 3, WOOD);
    p.blob(7.5, 8, 6, 6, [0x2b4470, 0x3f78ad, 0x7db6dd], 110, 0);
    p.blob(5.5, 6.5, 2.2, 2, LEAF, 111, 0.8);
    p.blob(10, 10, 2, 2.4, LEAF, 112, 0.8);
    p.line(12, 2, 14, 8, GOLD[2]);
    return p.outline();
  },
  rug: () => {
    const p = new Pix(48, 32);
    p.rect(1, 1, 46, 30, 0x7c2c2a);
    p.rect(3, 3, 42, 26, GOLD[1]);
    p.rect(4, 4, 40, 24, 0xa8423a);
    for (let i = 0; i < 9; i++) p.rect(24 - i, 7 + i, i * 2 + 1, 1, GOLD[1]);
    for (let i = 0; i < 9; i++) p.rect(24 - i, 24 - i, i * 2 + 1, 1, GOLD[1]);
    p.rect(21, 14, 7, 4, 0x406399);
    for (let y = 2; y < 31; y += 3) for (const x of [0, 47]) p.rect(x, y, 1, 1, BONE[1]);
    return p;
  },

  // Phase 42: volcano
  brazier_lit: () => brazier(true),
  brazier_unlit: () => brazier(false),
  obsidian_spikes: () => {
    const p = new Pix(16, 20);
    for (const [x, top, w] of [[1, 9, 4], [5, 1, 6], [11, 6, 4]]) {
      for (let y = top; y < 19; y++) {
        const half = Math.max(1, Math.round(((y - top) / (19 - top)) * w));
        p.rect(x + Math.floor((w - half) / 2), y, half, 1, OBSIDIAN[1]);
        p.dot(x + Math.floor((w - half) / 2), y, OBSIDIAN[2]);
      }
    }
    p.rect(1, 18, 14, 1, OBSIDIAN[0]);
    return p.outline();
  },
  obsidian_crystals: () => {
    const p = new Pix(16, 24);
    for (const [x, top, w] of [[2, 11, 4], [6, 3, 5], [11, 9, 4]]) {
      p.post(x, top + 2, w, 21 - top, OBSIDIAN);
      p.rect(x + 1, top, w - 2, 2, OBSIDIAN[2]);
      p.dot(x + 1, top + 4, 0xf0e6ff);
    }
    return p.outline();
  },
  ember_vent: () => {
    const p = new Pix(16, 16);
    p.blob(7.5, 8, 7, 5.5, [0x241a1c, 0x3a2a2a, 0x55403c], 113, 0.6);
    p.line(3, 9, 7, 7, FIRE[0], 2);
    p.line(7, 7, 12, 10, FIRE[0], 2);
    p.line(4, 9, 7, 7, FIRE[2]);
    p.line(7, 7, 11, 9, FIRE[1]);
    return p;
  },
  lava_rock: () => {
    const p = new Pix(16, 16);
    p.blob(7.5, 9, 7, 6, [0x2a1c1a, 0x46302c, 0x6a4a42], 114, 0.4);
    p.line(3, 9, 7, 11, FIRE[0]);
    p.line(7, 11, 9, 6, FIRE[1]);
    p.line(9, 10, 12, 12, FIRE[0]);
    return p.outline();
  },
  burned_banner: () => {
    const p = new Pix(16, 36);
    p.post(2, 2, 2, 33, DEAD);
    p.rect(1, 4, 14, 1, DEAD[1]);
    for (let x = 4; x < 14; x++) {
      const long = 7 + Math.floor(noise(x, 3, 115) * 14);
      p.rect(x, 5, 1, long, x % 3 ? 0x5a2a2c : 0x3c2022);
      p.dot(x, 4 + long, FIRE[x % 2]);
    }
    return p.outline();
  },
  broken_statue: () => {
    const p = new Pix(16, 32);
    p.box(1, 26, 14, 5, ROCK);
    p.post(4, 12, 8, 14, ROCK);
    p.rect(2, 13, 3, 8, ROCK[1]);
    // Its head and one arm are gone
    for (const [x, y] of [[4, 11], [5, 10], [7, 11], [9, 10], [11, 11]]) p.dot(x, y, ROCK[2]);
    p.line(6, 14, 9, 22, ROCK[0]);
    p.blob(13, 25, 2, 2, ROCK, 116, 0.3);
    return p.outline();
  },
  knight_skeleton: () => {
    const p = new Pix(16, 16);
    p.line(4, 8, 11, 11, BONE[1], 2);
    for (const [x, y] of [[6, 6], [8, 7], [10, 8]]) p.line(x, y, x - 1, y + 5, BONE[2]);
    p.line(11, 11, 14, 14, BONE[1]);
    p.box(1, 3, 5, 5, STEEL);
    p.rect(2, 5, 3, 1, OUTLINE);
    p.line(8, 14, 14, 4, STEEL[2]);
    return p.outline();
  },
  palisade: () => {
    const p = new Pix(16, 24);
    [[0, 2], [4, 0], [8, 1], [12, 0]].forEach(([x, y], i) => {
      p.rect(x, y + 1, 4, 23 - y, OUTLINE);
      stake(p, x, y, 3, 24 - y, i % 2 ? WOOD : PLANK);
    });
    for (const y of [8, 17]) {
      p.rect(0, y, 16, 2, 0xb59a66);
      p.rect(0, y + 1, 16, 1, 0x7d6840);
    }
    return p;
  },
};

export interface PictureFit {
  /** Part of the picture that is not empty. */
  sx: number;
  sy: number;
  sw: number;
  sh: number;
  /** Where it goes in the box of the piece. */
  dx: number;
  dy: number;
  dw: number;
  dh: number;
}

/** Fits a PNG without its empty border in a w x h box: standing on the bottom line, or filling it. Null when it is empty. */
export function fitPicture(
  pic: { width: number; height: number; data: Uint8ClampedArray },
  piece: { layer: string; fill?: boolean },
  w: number,
  h: number
): PictureFit | null {
  let x0 = pic.width;
  let y0 = pic.height;
  let x1 = -1;
  let y1 = -1;
  for (let y = 0; y < pic.height; y++) {
    for (let x = 0; x < pic.width; x++) {
      if (pic.data[(y * pic.width + x) * 4 + 3] === 0) continue;
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
      y0 = Math.min(y0, y);
      y1 = Math.max(y1, y);
    }
  }
  if (x1 < 0) return null;
  const sw = x1 - x0 + 1;
  const sh = y1 - y0 + 1;
  const scale = Math.min(w / sw, h / sh);
  const dw = piece.fill ? w : Math.round(sw * scale);
  const dh = piece.fill ? h : Math.round(sh * scale);
  return { sx: x0, sy: y0, sw, sh, dx: Math.round((w - dw) / 2), dy: piece.layer === 'flat' ? Math.round((h - dh) / 2) : h - dh, dw, dh };
}

const cache = new Map<string, DecorImage>();

/** The code drawing of a piece (DECOR_PX pixels per square, dw x dh squares), or null for an unknown id. */
export function drawDecor(id: string): DecorImage | null {
  const make = Object.hasOwn(DRAW, id) ? DRAW[id] : undefined;
  if (!make) return null;
  let img = cache.get(id);
  if (!img) {
    img = make().image();
    cache.set(id, img);
  }
  return img;
}
