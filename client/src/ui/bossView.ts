// Phase 50: the fight against a boss, seen from above: its bar, its name at the start, the floor and the party from behind.
import {
  BOSS_TITLES,
  FX_BOSS_INTRO_MS,
  FX_BOSS_PHASE_MS,
  bossPhaseText,
  bossPhasesAt,
  characterBackArt,
  type CombatEnemy,
  type CombatState,
  type PlayerClass,
  type PublicPlayerState,
  type Race,
} from '@tbd/shared';
import { artHtml, artUrl, hasArt } from './art';
import { bossIntro, shakeScreen, showBanner } from './combatFx';
import { escapeHtml } from './itemText';

/** The boss of this fight, if there is one: then the camera looks from above. */
export function bossOf(combat: CombatState): CombatEnemy | null {
  return combat.mode === 'pve' ? combat.enemies.find((e) => e.isBoss) ?? null : null;
}

/** Wide bar across the top for a boss, a thinner one for a captain, with the warning of a big move. */
export function bossBarHtml(combat: CombatState): string {
  const boss = bossOf(combat);
  const e = boss ?? (combat.mode === 'pve' ? combat.enemies.find((x) => x.captainOf) : undefined);
  if (!e) return '';
  const pct = Math.max(0, Math.min(100, (e.hp / Math.max(1, e.maxHp)) * 100));
  const title = boss ? BOSS_TITLES[e.name] : '';
  const phase = e.bossPhase ?? 1;
  const marks = boss ? bossPhasesAt(e).map((at) => `<i class="boss-bar-mark" style="left:${at * 100}%"></i>`).join('') : '';
  return `
    <div class="boss-bar${boss ? '' : ' captain'}" role="img" aria-label="${escapeHtml(`${e.name}: ${e.hp} de ${e.maxHp} de vida`)}">
      <div class="boss-bar-head"><strong>${escapeHtml(e.name)}</strong>${title ? `<span>${escapeHtml(title)}</span>` : ''}${phase > 1 ? `<b class="boss-bar-phase">FASE ${phase}</b>` : ''}<em>${e.hp}/${e.maxHp}</em></div>
      <div class="boss-bar-track"><div class="boss-bar-fill" style="width:${pct}%"></div>${marks}</div>
    </div>
    ${e.bigText ? `<div class="boss-warn" role="status">${escapeHtml(e.bigText)}</div>` : ''}`;
}

/** Floor of the arena: the ground of the map, repeated. */
export function arenaStyle(regionId: string): string {
  const ground = { type: 'ground' as const, id: regionId.startsWith('solceniza') ? 'basalt' : 'dirt' };
  return hasArt(ground) ? `--arena:url('${artUrl(ground.type, ground.id)}')` : '';
}

/** The two cool springs of the last phase of the dragon, at the bottom of the arena. */
export function springsHtml(boss: CombatEnemy): string {
  if (boss.mechanic !== 'dragon' || boss.bossPhase !== 3 || boss.hp <= 0) return '';
  const spring = '<span class="bt-spring" title="Fuente fresca: quien está Detrás pierde Calor cada ronda"><i></i></span>';
  return `<div class="bt-springs" aria-hidden="true">${spring}${spring}</div>`;
}

/** The name at the start of the fight and the text of each new phase. */
export class BossShow {
  private combatId: string | null = null;
  private phase = 1;
  private until = 0;

  /** ms until the name is gone, so nothing else is written over it. */
  public introLeft(): number {
    return Math.max(0, this.until - Date.now());
  }

  /** Before drawing the fight: a new one starts with the name. */
  public begin(combat: CombatState): void {
    if (this.combatId === combat.id) return;
    this.combatId = combat.id;
    const boss = bossOf(combat);
    this.phase = boss?.bossPhase ?? 1;
    this.until = 0;
    if (!boss || combat.round > 1) return;
    this.until = Date.now() + FX_BOSS_INTRO_MS;
    bossIntro(boss.name, BOSS_TITLES[boss.name] ?? 'Jefe del Reino', FX_BOSS_INTRO_MS);
  }

  /** After drawing it. */
  public play(combat: CombatState, screen: HTMLElement | null): void {
    const boss = bossOf(combat);
    if (!boss) return;
    const phase = boss.bossPhase ?? 1;
    if (phase > this.phase && boss.hp > 0) {
      showBanner(bossPhaseText(boss.name, phase), 'phase', FX_BOSS_PHASE_MS);
      shakeScreen(screen);
    }
    this.phase = phase;
  }
}

// ---------------------------------------------------------------------------
// The party from behind, drawn by code until its pictures exist
// ---------------------------------------------------------------------------

/** 16x16. h/H hair (or hood), e ear, n neck, m/M armour, c/C cape or robe, w/W weapon, g/G its handle. */
const BACKS: Record<PlayerClass, string[]> = {
  Fighter: [
    '................',
    '.....hhhhhh.....',
    '....hhhhhhhh.gg.',
    '....hhhhhhhh.gg.',
    '...ehHhhhhHhGGGG',
    '....hhHhhHhh.wW.',
    '.....hhhhhh.wW..',
    '......nnnn..wW..',
    '..mmmmccccmwWmm.',
    '.mmmMcccccwWMmm.',
    '.mmMcccccwWccMm.',
    '.mM.cccccwWc.Mm.',
    '.mm.cCccwWcC.mm.',
    '.MM.cCccwWcC.MM.',
    '....cCcwWccC....',
    '...ccCccccCcc...',
  ],
  Wizard: [
    '................',
    '.....hhhhhh..ww.',
    '....hhhhhhhhwWWw',
    '....hhhhhhhhwWWw',
    '...ehHhhhhHhewww',
    '....hhHhhHhh.gg.',
    '....hhhHHhhh.gg.',
    '.....hhhhhh..gg.',
    '...ccccccccccgg.',
    '..cccCccccCccgg.',
    '..ccCccccccCcgg.',
    '..cCcccCCcccCgg.',
    '..cC.ccCCcc.Cgg.',
    '.....ccCCcc..gg.',
    '....cccCCccc.gg.',
    '...ccccCCcccc...',
  ],
  Rogue: [
    '................',
    '......hhhh......',
    '....hhhhhhhh....',
    '....hhhHHhhh....',
    '...ehhhHHhhhe...',
    '....hhhHHhhh....',
    '....hHhhhhHh....',
    '...hhhhhhhhhh...',
    '..mmhhhhhhhhmm..',
    '..mgghhhhhhggm..',
    '..m.wwgccgww.m..',
    '..M..wwggww..M..',
    '.....cwwwwc.....',
    '.....ccwwcc.....',
    '.....cwwwwc.....',
    '....ccc..ccc....',
  ],
};
const HAIR: Record<Race, [string, string]> = { Human: ['#6b4226', '#4a2c18'], Elf: ['#e2c46a', '#b8953f'], Dwarf: ['#b4552b', '#833a1b'] };
const CLOTHES: Record<PlayerClass, Record<Race, [string, string]>> = {
  Fighter: { Human: ['#b3382f', '#7f2320'], Elf: ['#5f9e62', '#3f7043'], Dwarf: ['#8a5a2e', '#5f3c1d'] },
  Wizard: { Human: ['#4a5fb5', '#313f80'], Elf: ['#7a57b0', '#533a7d'], Dwarf: ['#84593a', '#5a3b25'] },
  Rogue: { Human: ['#4d5563', '#343a45'], Elf: ['#4f8a45', '#345f2e'], Dwarf: ['#8a5f3c', '#5e3f26'] },
};
const INK = '#17131c';
const drawn = new Map<string, string>();

function backSvg(cls: PlayerClass, race: Race): string {
  const key = `${cls}_${race}`;
  const done = drawn.get(key);
  if (done) return done;
  const grid = BACKS[cls];
  const [cloth, clothDark] = CLOTHES[cls][race];
  // A Pícaro wears a hood; an old Enano mage has white hair
  const [hair, hairDark] = cls === 'Rogue' ? [cloth, clothDark] : cls === 'Wizard' && race === 'Dwarf' ? ['#e4e4e6', '#b4b4bd'] : HAIR[race];
  const colors: Record<string, string> = {
    h: hair, H: hairDark, n: '#d9a27c', m: cls === 'Rogue' ? '#7a5636' : '#aab4c4', M: cls === 'Rogue' ? '#523821' : '#737f93',
    c: cloth, C: clothDark, w: cls === 'Wizard' ? '#69d2ff' : '#dfe6ee', W: cls === 'Wizard' ? '#d4f4ff' : '#8f9bab', g: '#7a4f2a', G: '#e0b04a', ...(race === 'Elf' ? { e: '#eabf98' } : {}),
  };
  const at = (x: number, y: number): string | undefined => colors[grid[y]?.[x] ?? '.'];
  let out = '';
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const color = at(x, y) ?? ([at(x - 1, y), at(x + 1, y), at(x, y - 1), at(x, y + 1)].some(Boolean) ? INK : null);
      if (color) out += `<rect x="${x}" y="${y}" width="1.03" height="1.03" fill="${color}"/>`;
    }
  }
  // Enanos are shorter and wider
  const body = race === 'Dwarf' ? `<g transform="translate(-1.4 2.6) scale(1.175 0.84)">${out}</g>` : out;
  const svg = `<svg class="bt-back" viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true">${body}</svg>`;
  drawn.set(key, svg);
  return svg;
}

export function characterBackHtml(p: Pick<PublicPlayerState, 'playerClass' | 'race'>): string {
  return artHtml(characterBackArt(p.playerClass, p.race), backSvg(p.playerClass, p.race ?? 'Human'), 'art-face');
}
