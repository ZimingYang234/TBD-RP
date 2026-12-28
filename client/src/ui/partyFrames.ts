// Phase 43: the group, top left over the game. A friend's frame opens a small menu (duel, gift).
import { DUNGEON_FLOORS, MANA, heatLevel, usesMana, xpForNextLevel, type PublicPlayerState, type PublicRoomState } from '@tbd/shared';
import { characterHtml } from './art';
import { escapeHtml } from './itemText';

export interface PartyFramesOptions {
  onDuel: () => void;
  onGift: (playerId: string) => void;
}

const pct = (n: number, of: number): number => Math.max(0, Math.min(100, Math.round((n / Math.max(1, of)) * 100)));

export class PartyFrames {
  private el: HTMLElement | null = null;
  private html = '';
  /** Friend whose menu is open. */
  private openId: string | null = null;
  private room: PublicRoomState | null = null;
  private myId: string | null = null;

  constructor(private readonly opts: PartyFramesOptions) {
    window.addEventListener('pointerdown', (e) => {
      if (this.openId && !this.el?.contains(e.target as Node)) this.toggle(null);
    });
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') this.toggle(null);
    });
  }

  public mount(host: HTMLElement): void {
    const el = document.createElement('div');
    el.className = 'party-frames';
    el.setAttribute('aria-label', 'Grupo');
    el.addEventListener('click', (e) => {
      const target = e.target as HTMLElement;
      const act = target.closest<HTMLButtonElement>('[data-act]');
      const friend = this.openId;
      if (act && friend) {
        this.toggle(null);
        if (act.dataset.act === 'duel') this.opts.onDuel();
        else this.opts.onGift(friend);
        return;
      }
      const id = target.closest<HTMLElement>('[data-friend]')?.dataset.friend;
      if (id) this.toggle(this.openId === id ? null : id);
    });
    host.appendChild(el);
    this.el = el;
    this.html = '';
  }

  public unmount(): void {
    this.el?.remove();
    this.el = null;
    this.openId = null;
  }

  public render(room: PublicRoomState, myId: string | null): void {
    this.room = room;
    this.myId = myId;
    if (!this.el) return;
    this.el.hidden = room.phase !== 'playing';
    if (this.el.hidden || !room.players.some((p) => p.id === this.openId)) this.openId = null;
    const players = [...room.players].sort((a, b) => Number(b.id === myId) - Number(a.id === myId));
    const html = players.map((p) => this.frame(p, room)).join('');
    // The state arrives often: a menu keeps its focus while nothing changes
    if (html === this.html) return;
    this.html = html;
    const focus = (document.activeElement as HTMLElement | null)?.dataset;
    const back = focus?.friend ? `[data-friend="${focus.friend}"]` : focus?.act ? `[data-act="${focus.act}"]` : '';
    this.el.innerHTML = html;
    if (back) this.el.querySelector<HTMLElement>(back)?.focus({ preventScroll: true });
  }

  private toggle(id: string | null): void {
    if (this.openId === id) return;
    this.openId = id;
    if (this.room) this.render(this.room, this.myId);
  }

  private frame(p: PublicPlayerState, room: PublicRoomState): string {
    const mine = p.id === this.myId;
    const name = escapeHtml(p.name);
    const level = p.level ?? 1;
    const heat = p.heat ?? 0;
    const heatNow = heatLevel(heat);
    const extra = p.aprendiz ? `Aprendiz: EXP x${p.catchupMult ?? 1}, pega más fuerte y recibe menos daño` : (p.catchupMult ?? 1) > 1 ? `Gana EXP x${p.catchupMult}` : '';
    const body = `
      <span class="pf-pic">${characterHtml(p)}<i class="pf-dot${p.connected ? ' on' : ''}" title="${p.connected ? 'En línea' : 'Desconectado'}"></i></span>
      <span class="pf-info">
        <span class="pf-top"><strong>${name}</strong><span title="${p.xp ?? 0}/${xpForNextLevel(level)} EXP">Nv. ${level}</span></span>
        <span class="pf-bar pf-hp${p.hp <= p.maxHp * 0.3 ? ' low' : ''}"><i style="width:${pct(p.hp, p.maxHp)}%"></i><b>${p.hp}/${p.maxHp}</b></span>
        ${usesMana(p) ? `<span class="pf-bar mana-bar" title="Maná: cada pelea empieza con ${MANA.start} de ${MANA.max}. Atacar da +${MANA.attack}."><i style="width:${(MANA.start / MANA.max) * 100}%"></i></span>` : ''}
        <span class="pf-bar pf-xp"><i style="width:${pct(p.xp ?? 0, xpForNextLevel(level))}%"></i></span>
        ${DUNGEON_FLOORS[room.regionId] ? `<span class="pf-heat" title="${escapeHtml(heatNow.warn || 'Calor: sube al caminar por Solceniza. Baja con Agua fresca, cerca de una fuente o en Roca fría.')}">${heatNow.icon}<span class="pf-bar"><i style="width:${heat}%; background:${heatNow.color}"></i></span>${heat}</span>` : ''}
        ${extra ? `<span class="pf-extra" title="${escapeHtml(extra)}">${p.aprendiz ? 'Aprendiz · ' : ''}EXP x${p.catchupMult ?? 1}</span>` : ''}
      </span>`;
    const label = `${name}, nivel ${level}, vida ${p.hp} de ${p.maxHp}${p.connected ? '' : ', desconectado'}`;
    if (mine) return `<div class="pf me" role="group" aria-label="${label}">${body}</div>`;
    const open = this.openId === p.id;
    return `<div class="pf-friend${p.connected ? '' : ' off'}">
      <button type="button" class="pf" data-friend="${p.id}" aria-expanded="${open}" aria-label="${label}">${body}</button>
      ${open ? `<div class="pf-menu"><button type="button" class="btn btn-sm btn-pvp-outline" data-act="duel" title="Combaten todos los jugadores de la sala">⚔️ Duelo PvP</button><button type="button" class="btn btn-sm btn-secondary" data-act="gift" ${p.connected ? '' : 'disabled title="Desconectado"'}>🎁 Regalar objeto</button></div>` : ''}
    </div>`;
  }
}
