// Phase 54: the picture behind a fight. Under it there is always the gradient, so a slow or missing picture never stops the fight.
import { fightScene, mapFightScene, type CombatState } from '@tbd/shared';
import { serverNow } from '../clock';
import { artUrl, hasArt, markBroken, preloadArt } from './art';

/** The picture of the map the group is on now (the night one at night). */
export function preloadFightScene(mapId: string): void {
  const scene = mapFightScene(mapId, serverNow());
  if (scene) preloadArt([scene.art]);
}

export class FightBackdrop {
  private combatId: string | null = null;
  private el: HTMLElement | null = null;
  private startedAt = 0;

  /** Puts it in the scene that was just drawn. The element is the same the whole fight. */
  public place(scene: HTMLElement | null, combat: CombatState, mapId: string): void {
    if (this.combatId !== combat.id) {
      this.combatId = combat.id;
      this.startedAt = performance.now();
      this.el = this.build(combat, mapId);
    }
    if (!scene || !this.el) return;
    // Its animations start again each time it is placed: this takes them to where they were
    this.el.style.setProperty('--bg-at', `${Math.round(this.startedAt - performance.now())}ms`);
    scene.prepend(this.el);
  }

  private build(combat: CombatState, mapId: string): HTMLElement | null {
    const scene = fightScene(combat, mapId, combat.startedAt ?? serverNow());
    if (!scene || !hasArt(scene.art)) return null;
    const el = document.createElement('div');
    el.className = 'bt-bg';
    el.setAttribute('aria-hidden', 'true');
    const pic = document.createElement('div');
    pic.className = 'bt-bg-pic';
    const img = new Image();
    img.alt = '';
    img.draggable = false;
    img.decoding = 'sync';
    img.onload = () => el.classList.add('ready');
    img.onerror = () => {
      markBroken(scene.art);
      el.remove();
      if (this.el === el) this.el = null;
    };
    img.src = artUrl(scene.art.type, scene.art.id);
    pic.append(img);
    for (const [x, y, w, h] of scene.glow) {
      const glow = document.createElement('i');
      glow.style.cssText = `left:${x - w / 2}%;top:${y - h / 2}%;width:${w}%;height:${h}%`;
      pic.append(glow);
    }
    el.append(pic);
    if (scene.tint) el.classList.add('tint');
    return el;
  }
}
