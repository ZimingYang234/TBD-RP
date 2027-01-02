// Phase 56: the whole hero of the map (see characterWalkArt) inside a menu.
import { characterWalkArt, type PublicPlayerState } from '@tbd/shared';
import { artUrl, characterHtml, hasArt } from './art';

/** `walk`: moves its legs; `back`: seen from behind. Its size is the --hero of the styles. */
export function heroSprite(p: Pick<PublicPlayerState, 'playerClass' | 'race'>, pose: 'stand' | 'walk' | 'back' | 'sit' | 'cheer' = 'stand'): string {
  const art = characterWalkArt(p.playerClass, p.race);
  if (!hasArt(art)) return `<span class="hero-sprite no-pic">${characterHtml(p, undefined, 'art-lg')}</span>`;
  return `<span class="hero-sprite hero-${pose}" style="background-image:url('${artUrl(art.type, art.id)}')" aria-hidden="true"></span>`;
}
