// Phase 30: everything that makes the map feel alive: day and night, weather, critters, moving water and lava.
import type Phaser from 'phaser';
import type { RegionMap } from '@tbd/shared';
import { serverNow } from '../clock';
import type { GraphicsQuality } from '../ui/quality';
import { CritterLayer } from './critterLayer';
import { EmberLayer } from './emberLayer';
import { LavaLayer } from './lavaLayer';
import type { MapAtlas } from './mapAtlas';
import { SkyLayer } from './skyLayer';
import { hasShaders } from './shaders';
import { WaterLayer } from './waterLayer';
import { WeatherLayer } from './weatherLayer';

export class LivingMap {
  private readonly sky: SkyLayer;
  private readonly water: WaterLayer;
  private readonly lava: LavaLayer;
  private readonly embers: EmberLayer;
  private readonly weather: WeatherLayer;
  private readonly critters: CritterLayer;

  constructor(private readonly scene: Phaser.Scene) {
    this.sky = new SkyLayer(scene);
    this.water = new WaterLayer(scene);
    this.lava = new LavaLayer(scene);
    this.embers = new EmberLayer(scene);
    this.weather = new WeatherLayer(scene);
    this.critters = new CritterLayer(scene);
  }

  clear(): void {
    for (const layer of [this.sky, this.water, this.lava, this.embers, this.weather, this.critters]) layer.clear();
  }

  /** `calm`: the system asks for less motion. Low quality is calm too: only day and night stay. */
  build(map: RegionMap, quality: GraphicsQuality, calm: boolean, atlas: MapAtlas): void {
    const q = calm ? 'low' : quality;
    this.sky.build(map, serverNow(), q !== 'low');
    // Phase 55: the graphics card draws better waves
    if (hasShaders(this.scene)) this.water.clear();
    else this.water.build(map, q);
    this.lava.build(map, q);
    this.embers.build(map, q);
    this.weather.build(map, q, serverNow());
    this.critters.build(map, q, atlas);
  }

  /** `paused`: a window covers the map, so only the light of the sky goes on. */
  update(time: number, delta: number, cam: Phaser.Cameras.Scene2D.Camera, players: Array<{ x: number; y: number }>, paused: boolean): void {
    const now = serverNow();
    this.sky.update(time, now, cam, players);
    if (paused) return;
    this.water.update(time, cam);
    this.lava.update(time, cam);
    this.embers.update(time, cam);
    this.weather.update(time, delta, now, cam);
    this.critters.update(time, delta, now, cam, players);
  }
}
