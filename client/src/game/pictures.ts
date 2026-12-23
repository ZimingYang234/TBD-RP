// Phase 34: pictures of the map, loaded once and kept between maps.
import type { ArtType } from '@tbd/shared';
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
