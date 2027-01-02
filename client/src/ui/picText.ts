// Phase 57: the emoji of old texts become the pictures of the same thing.
import { artHtml, itemHtml, statusHtml } from './art';
import { menuIcon } from './menuTabs';

const PICS: Record<string, () => string> = {
  '❤️': () => menuIcon('vida'),
  '⚔️': () => menuIcon('combate'),
  '🗡️': () => menuIcon('combate'),
  '🎒': () => menuIcon('mochila'),
  '📖': () => menuIcon('grimorio'),
  '📘': () => menuIcon('grimorio'),
  '🏆': () => menuIcon('trofeo'),
  '🛡️': () => itemHtml('armor_woodshield'),
  '🍀': () => itemHtml('amulet_clover'),
  '🪙': () => itemHtml('slot_moneda'),
  '💰': () => itemHtml('slot_moneda'),
  '🧪': () => itemHtml('potion'),
  '💣': () => itemHtml('bomb'),
  '📜': () => itemHtml('scroll_oak'),
  '⭐': () => itemHtml('slot_estrella'),
  '✨': () => itemHtml('slot_estrella'),
  '🔨': () => itemHtml('lost_hammer'),
  '⚒️': () => itemHtml('lost_hammer'),
  '💎': () => itemHtml('slot_gema'),
  '💠': () => itemHtml('gem_zafiro'),
  '🔥': () => statusHtml('burn'),
  '💧': () => artHtml({ type: 'statuses', id: 'mana' }, '💧'),
};
const ANY = new RegExp(Object.keys(PICS).join('|'), 'g');

/** Trusted HTML with its known emoji drawn. Pictures that are already there stay. */
export const picText = (html: string): string => (html.includes('<') ? html : html.replace(ANY, (e) => PICS[e]()));
