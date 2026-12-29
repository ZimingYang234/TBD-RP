// Phase 55: light and water drawn by the graphics card (WebGL only; without it the map looks as before).
// The ground shader costs no extra pass, so every quality has it. The screen shader is one more pass: medium and high.
import Phaser from 'phaser';
import { TILE_SIZE, hasSky, skyLight, type RegionMap } from '@tbd/shared';
import type { GraphicsQuality } from '../ui/quality';
import { groundColor } from './groundArt';
import { VIEW_SCALE, canvasHeight, canvasWidth } from './view';

const GROUND = 'GroundLight';
const SCREEN = 'ScreenLight';
const MASK_KEY = 'fx-mask';

/** What both shaders need to know about the map now. */
const fx = {
  cam: null as Phaser.Cameras.Scene2D.Camera | null,
  mask: null as Phaser.Renderer.WebGL.Wrappers.WebGLTextureWrapper | null,
  width: 1,
  height: 1,
  time: 0,
  /** 1 under the open sky by day, 0 at night and indoors. */
  day: 0,
  sky: 0,
  detail: 0,
  /** The screen shader is on: it draws the shadows of the clouds. */
  screen: false,
  water: [0.2, 0.45, 0.7] as [number, number, number],
};

const COMMON = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 uScroll;
uniform vec2 uCanvas;
uniform float uScale;
uniform float uTime;
uniform float uDay;
uniform float uSky;
uniform float uDetail;
vec2 worldAt() { return uScroll + vec2(gl_FragCoord.x, uCanvas.y - gl_FragCoord.y) / uScale; }
float hash(vec2 p) {
  p = fract(p * vec2(0.1031, 0.1030));
  p += dot(p, p.yx + 33.33);
  return fract((p.x + p.y) * p.x);
}
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
float clouds(vec2 w) {
  vec2 p = w / 620.0 + vec2(uTime * 0.022, uTime * 0.009);
  return smoothstep(0.52, 0.78, noise(p) * 0.68 + noise(p * 2.7 + 9.0) * 0.32);
}
`;

const GROUND_FRAG = `
${COMMON}
uniform sampler2D uMainSampler;
uniform sampler2D uMask;
uniform vec2 uMap;
uniform vec3 uWater;
uniform float uCloud;
varying vec2 outTexCoord;
varying float outTintEffect;
varying vec4 outTint;

/** Bright lines where the waves cross, like the light at the bottom of a pool. */
float caustic(vec2 p, float t) {
  vec2 q = p;
  float c = 0.0;
  for (int i = 0; i < 3; i++) {
    q = p + vec2(cos(t - q.x) + sin(t + q.y), sin(t - q.y) + cos(t + q.x));
    c += 1.0 / (0.35 + length(vec2(sin(q.x + t), cos(q.y - t))) * 2.6);
    t *= -0.83;
  }
  return c / 3.0;
}

void main() {
  vec2 w = worldAt();
  vec4 base = texture2D(uMainSampler, outTexCoord);
  vec3 c = base.rgb;
  vec4 m = texture2D(uMask, w / uMap);

  if (m.r > 0.02) {
    // The painted shore is uneven: the colour says which pixels are water
    float same = dot(normalize(c + 0.02), normalize(uWater + 0.02));
    float wet = smoothstep(0.08, 0.3, m.r) * smoothstep(0.93, 0.975, same);
    if (wet > 0.0) {
      vec2 p = w / 46.0;
      vec2 push = vec2(sin(p.y * 2.3 + uTime * 1.3) + sin(p.x * 1.1 + p.y * 1.7 - uTime), cos(p.x * 2.1 - uTime * 1.1) + sin(p.y * 1.3 - p.x + uTime * 0.7));
      vec2 rim = min(outTexCoord, 1.0 - outTexCoord);
      float room = smoothstep(0.0, 0.02, min(rim.x, rim.y));
      vec3 under = texture2D(uMainSampler, outTexCoord + push * 0.0026 * room).rgb;
      float keep = smoothstep(0.93, 0.975, dot(normalize(under + 0.02), normalize(uWater + 0.02)));
      vec3 wat = mix(c, under, keep);
      float deep = smoothstep(0.45, 1.0, m.r);
      wat *= mix(vec3(1.1, 1.16, 1.12), vec3(0.72, 0.84, 0.98), deep);
      float light = 0.3 + 0.7 * max(uDay, 1.0 - uSky);
      float net = caustic(p * 1.5, uTime * 0.55);
      wat += vec3(0.62, 0.9, 1.0) * smoothstep(0.62, 1.25, net) * (0.42 - 0.2 * deep) * light;
      // The sky on the crest of the waves
      float crest = noise(vec2(w.x / 34.0 + push.x * 0.25, w.y / 9.0 - uTime * 0.9));
      wat += vec3(0.75, 0.9, 1.0) * smoothstep(0.74, 0.92, crest) * 0.26 * light;
      if (uDetail > 0.5) {
        // Sparks of the sun: small crosses that open and close
        vec2 cell = floor(w / 15.0);
        vec2 in15 = abs(fract(w / 15.0) - 0.5);
        float beat = uTime * 0.8 + hash(cell) * 9.0;
        float star = step(0.965, hash(cell + floor(beat) * 3.7)) * sin(fract(beat) * 3.1416);
        wat += vec3(1.0, 0.98, 0.9) * star * light * smoothstep(0.16, 0.0, in15.x * in15.y * 14.0 + max(in15.x, in15.y) * 0.34);
      }
      // Foam goes in and out along the shore
      float shore = m.r + 0.045 * sin(uTime * 1.2 + w.x * 0.03 + w.y * 0.024) + 0.09 * (noise(w / 13.0 + uTime * 0.25) - 0.5);
      float foam = smoothstep(0.08, 0.0, abs(shore - 0.6)) * 0.55 + smoothstep(0.05, 0.0, abs(shore - 0.78)) * 0.22;
      wat = mix(wat, vec3(0.92, 0.98, 1.0), foam * (0.45 + 0.55 * light));
      c = mix(c, wat, wet);
    }
  }
  if (m.g > 0.02) {
    float hot = smoothstep(0.1, 0.5, m.g) * smoothstep(0.35, 0.7, c.r - c.b);
    float flow = noise(w / 38.0 + vec2(uTime * 0.16, uTime * 0.1)) * 0.6 + noise(w / 15.0 - vec2(uTime * 0.12, uTime * 0.21)) * 0.4;
    c = mix(c, c * (0.62 + flow * 0.95) + vec3(0.55, 0.2, 0.02) * smoothstep(0.55, 0.85, flow), hot);
  }

  if (uDetail > 0.5) {
    // Relief: the light comes from the top left, so the edges that look there are brighter
    vec2 px = vec2(1.0 / ${(16 * TILE_SIZE).toFixed(1)});
    vec3 lum = vec3(0.3, 0.59, 0.11);
    float slope = dot(texture2D(uMainSampler, outTexCoord + px * 1.4).rgb - texture2D(uMainSampler, outTexCoord - px * 1.4).rgb, lum);
    c *= 1.0 + clamp(slope, -0.16, 0.16) * 1.5 * (1.0 - m.r);
  }
  // Wind over the grass
  float green = smoothstep(0.02, 0.14, c.g - max(c.r, c.b));
  float gust = noise(vec2(w.x / 120.0 - uTime * 0.55, w.y / 210.0 + w.x / 400.0));
  c *= 1.0 + green * uSky * (smoothstep(0.45, 0.85, gust) * 0.2 - 0.03);
  if (uCloud > 0.0) c *= 1.0 - clouds(w) * 0.24 * uCloud;
  gl_FragColor = vec4(c, base.a) * outTint.a;
}
`;

const SCREEN_FRAG = `
${COMMON}
uniform sampler2D uMainSampler;
varying vec2 outTexCoord;

vec3 shine(vec2 uv) {
  vec3 c = texture2D(uMainSampler, uv).rgb;
  return c * smoothstep(0.55, 0.95, max(c.r, max(c.g, c.b)));
}

void main() {
  vec2 uv = outTexCoord;
  vec2 w = worldAt();
  vec3 c = texture2D(uMainSampler, uv).rgb;
  vec2 px = uScale / uCanvas;

  // Bright things give light around them
  vec3 glow = shine(uv + px * vec2(5.0, 2.0)) + shine(uv + px * vec2(-2.0, 5.0)) + shine(uv + px * vec2(-5.0, -2.0)) + shine(uv + px * vec2(2.0, -5.0));
  float taps = 4.0;
  if (uDetail > 1.5) {
    glow += shine(uv + px * vec2(13.0, -4.0)) + shine(uv + px * vec2(4.0, 13.0)) + shine(uv + px * vec2(-13.0, 4.0)) + shine(uv + px * vec2(-4.0, -13.0));
    taps = 8.0;
  }
  c += glow / taps * mix(0.42, 0.2, uDay);

  if (uDay > 0.01) {
    float shade = clouds(w);
    c *= 1.0 - shade * 0.27 * uDay;
    if (uDetail > 1.5) {
      // Sun rays between the clouds, from the top left
      float along = (w.x * 0.82 - w.y * 0.57) / 150.0;
      float ray = noise(vec2(along + uTime * 0.03, uTime * 0.06)) * noise(vec2(along * 2.6 - uTime * 0.05, 4.0));
      vec2 at = gl_FragCoord.xy / uCanvas;
      c += vec3(1.0, 0.86, 0.56) * smoothstep(0.26, 0.62, ray) * (1.0 - shade) * 0.13 * uDay * smoothstep(-0.2, 1.0, at.y + 0.35 - at.x * 0.5);
    }
  }

  // Colour: more life, warm lights and cool shadows
  float lum = dot(c, vec3(0.3, 0.59, 0.11));
  c = mix(vec3(lum), c, 1.1);
  c *= mix(vec3(0.93, 0.98, 1.09), vec3(1.03, 1.01, 0.96), smoothstep(0.12, 0.62, lum));
  c = mix(c, c * c * (3.0 - 2.0 * min(c, 1.0)), 0.3);
  vec2 far = gl_FragCoord.xy / uCanvas - 0.5;
  c *= 1.0 - smoothstep(0.22, 0.62, dot(far, far) * 1.5) * 0.42;
  gl_FragColor = vec4(c, 1.0);
}
`;

type Uniforms = Pick<Phaser.Renderer.WebGL.WebGLPipeline, 'set1f' | 'set2f'>;

function setCommon(p: Uniforms): void {
  p.set2f('uScroll', fx.cam?.scrollX ?? 0, fx.cam?.scrollY ?? 0);
  p.set2f('uCanvas', canvasWidth(), canvasHeight());
  p.set1f('uScale', VIEW_SCALE);
  p.set1f('uTime', fx.time);
  p.set1f('uDay', fx.day);
  p.set1f('uSky', fx.sky);
  p.set1f('uDetail', fx.detail);
}

class GroundPipeline extends Phaser.Renderer.WebGL.Pipelines.SinglePipeline {
  constructor(game: Phaser.Game) {
    super({ game, name: GROUND, fragShader: GROUND_FRAG });
  }

  onBeforeFlush(): void {
    if (!fx.mask) return;
    setCommon(this);
    this.set1i('uMask', 1);
    this.set2f('uMap', fx.width, fx.height);
    this.set3f('uWater', ...fx.water);
    this.set1f('uCloud', fx.screen ? 0 : fx.day);
    this.bindTexture(fx.mask, 1);
    this.gl.activeTexture(this.gl.TEXTURE0);
  }
}

class ScreenPipeline extends Phaser.Renderer.WebGL.Pipelines.PostFXPipeline {
  constructor(game: Phaser.Game) {
    super({ game, name: SCREEN, fragShader: SCREEN_FRAG });
  }

  onPreRender(): void {
    setCommon(this);
  }

  onDraw(target: Phaser.Renderer.WebGL.RenderTarget): void {
    setCommon(this);
    this.bindAndDraw(target);
  }
}

/** Null on a plain canvas. */
function pipelinesOf(scene: Phaser.Scene): Phaser.Renderer.WebGL.PipelineManager | null {
  const { renderer } = scene.game;
  return renderer instanceof Phaser.Renderer.WebGL.WebGLRenderer ? renderer.pipelines : null;
}

/** The light of the map: one for the scene. */
export class MapShaders {
  private map: RegionMap | null = null;
  private readonly on: boolean;

  constructor(private readonly scene: Phaser.Scene) {
    const pipelines = pipelinesOf(scene);
    this.on = pipelines !== null;
    if (!pipelines) return;
    pipelines.add(GROUND, new GroundPipeline(scene.game));
    pipelines.addPostPipeline(SCREEN, ScreenPipeline);
  }

  /** `effects`: the computer is fast enough for the screen shader. */
  build(map: RegionMap, quality: GraphicsQuality, effects: boolean): void {
    if (!this.on) return;
    this.map = map;
    const cam = this.scene.cameras.main;
    fx.cam = cam;
    fx.width = map.width * TILE_SIZE;
    fx.height = map.height * TILE_SIZE;
    fx.detail = quality === 'low' ? 0 : quality === 'medium' ? 1 : 2;
    fx.water = groundColor('water', map.theme);
    fx.mask = this.drawMask(map);
    fx.screen = effects && quality !== 'low';
    cam.resetPostPipeline();
    // Without a solid background the lights turn dark where there is no map (their blend looks at what is under them)
    cam.setBackgroundColor(fx.screen ? '#0c0e14' : 'rgba(0, 0, 0, 0)');
    if (fx.screen) cam.setPostPipeline(SCREEN);
  }

  /** One pixel for each square, smooth between them: water in red, lava in green. */
  private drawMask(map: RegionMap): Phaser.Renderer.WebGL.Wrappers.WebGLTextureWrapper | null {
    const { textures } = this.scene;
    if (textures.exists(MASK_KEY)) textures.remove(MASK_KEY);
    const tex = textures.createCanvas(MASK_KEY, map.width, map.height);
    if (!tex) return null;
    const pixels = tex.context.createImageData(map.width, map.height);
    map.tiles.forEach((row, y) =>
      row.forEach((tile, x) => {
        const at = (y * map.width + x) * 4;
        // Under a bridge the water goes on
        if (tile === 'water' || tile === 'bridge') pixels.data[at] = 255;
        if (tile === 'lava') pixels.data[at + 1] = 255;
        pixels.data[at + 3] = 255;
      })
    );
    tex.context.putImageData(pixels, 0, 0);
    tex.refresh();
    tex.setFilter(Phaser.Textures.FilterMode.LINEAR);
    return tex.source[0].glTexture;
  }

  /** `calm`: the system asks for less motion, so the water stands still. */
  update(time: number, now: number, calm: boolean): void {
    if (!this.on || !this.map) return;
    // Starts again after a while: big numbers lose their decimals in the graphics card
    if (!calm) fx.time = (time / 1000) % 3600;
    fx.sky = hasSky(this.map) ? 1 : 0;
    fx.day = fx.sky * (1 - Math.min(1, skyLight(this.map, now)?.lamps ?? 0));
  }
}

/** Draws a piece of the baked ground with its water and light. */
export function lightGround(image: Phaser.GameObjects.Image): void {
  if (pipelinesOf(image.scene)?.has(GROUND)) image.setPipeline(GROUND);
}

export const hasShaders = (scene: Phaser.Scene): boolean => pipelinesOf(scene) !== null;
