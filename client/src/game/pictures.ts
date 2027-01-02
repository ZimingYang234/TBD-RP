// Phase 34: pictures of the map, loaded once and kept between maps.
import type Phaser from 'phaser';
import type { ArtRef, ArtType } from '@tbd/shared';
import { artUrl, hasArt } from '../ui/art';

const loading = new Map<string, Promise<HTMLImageElement | null>>();

/** Null when there is no picture (then the code drawing or the emoji is used). */
export function loadPicture(type: ArtType, id: string): Promise<HTMLImageElement | null> {
  if (!hasArt({ type, id })) return Promise.resolve(null);
  const url = artUrl(type, id);
  let picture = loading.get(url);
  if (!picture) {
    picture = new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve(img.naturalWidth > 0 ? img : null);
      img.onerror = () => resolve(null);
      img.src = url;
    });
    loading.set(url, picture);
  }
  return picture;
}

/**
 * One texture for each picture, shared by everything on the map that shows it. `show` runs now when it is already there.
 * With several pictures, the first one that exists.
 */
export function withTexture(scene: Phaser.Scene, art: ArtRef | ArtRef[], show: (key: string) => void): void {
  const [first, ...rest] = Array.isArray(art) ? art : [art];
  if (!first) return;
  const key = `art-${first.type}-${first.id}`;
  if (scene.textures.exists(key)) {
    show(key);
    return;
  }
  if (!hasArt(first)) {
    withTexture(scene, rest, show);
    return;
  }
  void loadPicture(first.type, first.id).then((img) => {
    // The game may have been closed while the picture was loading
    if (!scene.textures) return;
    if (!img) {
      withTexture(scene, rest, show);
      return;
    }
    if (!scene.textures.exists(key)) scene.textures.addImage(key, img);
    show(key);
  });
}
