import {
  SKILL_TREE,
  skillArt,
  type PublicRoomState,
  type SkillNodeDef,
  type SkillNodeId,
} from '@tbd/shared';
import { artHtml, itemHtml } from './art';
import { showPart } from './menuTabs';
import { drawWindow, windowHtml, windowLayer } from './window';

export interface SkillTreeModalCallbacks {
  onUnlock: (skillId: SkillNodeId) => void;
  onClosed: () => void;
}

const BRANCHES: Array<'Marcial' | 'Baluarte' | 'Arcano'> = ['Marcial', 'Baluarte', 'Arcano'];
/** The passive ones have no picture of their own: an item that says the same. */
const PASSIVE_PICS: Partial<Record<SkillNodeId, string>> = {
  martial_1: 'guanteletes_de_forja', martial_3: 'weapon_astral', guard_1: 'armor_steel', guard_3: 'armor_eternal', focus_1: 'amulet_clover', focus_3: 'amulet_emperor_eye',
};

const nodePic = (node: SkillNodeDef): string => (node.combatAction ? artHtml(skillArt(node.combatAction), '') : itemHtml(PASSIVE_PICS[node.id] ?? ''));

export class SkillTreeModal {
  private overlayEl: HTMLElement | null = null;
  private open = false;
  /** The one read on the parchment. */
  private selected: SkillNodeId = SKILL_TREE[0].id;
  private last: { room: PublicRoomState; id: string } | null = null;

  constructor(private readonly callbacks: SkillTreeModalCallbacks) {}

  public isOpen(): boolean {
    return this.open;
  }

  public show(room: PublicRoomState, myPlayerId: string | null): void {
    this.open = true;
    this.render(room, myPlayerId);
  }

  public hide(): void {
    this.open = false;
    if (this.overlayEl) {
      this.overlayEl.remove();
      this.overlayEl = null;
    }
    this.callbacks.onClosed();
  }

  public render(room: PublicRoomState | null, myPlayerId: string | null): void {
    if (!this.open || !room || !myPlayerId) return;
    if (room.phase !== 'playing') {
      this.hide();
      return;
    }

    const me = room.players.find((p) => p.id === myPlayerId);
    if (!me) {
      this.hide();
      return;
    }

    if (!this.overlayEl) {
      this.overlayEl = windowLayer('skilltree-modal-overlay');
    }

    this.last = { room, id: myPlayerId };
    const points = me.skillPoints ?? 0;
    const unlocked = new Set(me.unlockedSkills ?? []);

    const stateOf = (node: SkillNodeDef): 'learned' | 'open' | 'closed' =>
      unlocked.has(node.id) ? 'learned' : (!node.requires || unlocked.has(node.requires)) && points >= node.cost ? 'open' : 'closed';
    const branchesHtml = BRANCHES.map((branch) => {
      const nodes = SKILL_TREE.filter((n) => n.branch === branch).sort((a, b) => a.tier - b.tier);
      return `
        <div class="tal-path">
          <div class="tal-path-title">Rama ${branch}</div>
          ${nodes
            .map(
              (node, i) => `${i ? `<i class="tal-link${unlocked.has(nodes[i - 1].id) ? ' lit' : ''}"></i>` : ''}
              <button type="button" class="tal-node ${stateOf(node)}${node.id === this.selected ? ' selected' : ''}" data-node="${node.id}" aria-pressed="${node.id === this.selected}">
                <span class="slot">${nodePic(node)}</span><span class="tal-name">${this.escapeHtml(node.name)}</span>
              </button>`
            )
            .join('')}
        </div>`;
    }).join('');

    const node = SKILL_TREE.find((n) => n.id === this.selected) ?? SKILL_TREE[0];
    const state = stateOf(node);
    const reqMet = !node.requires || unlocked.has(node.requires);
    const readHtml = `
      <div class="slot bg-pic">${nodePic(node)}</div>
      <h3>${this.escapeHtml(node.name)}</h3>
      <div class="tal-kind">${node.kind === 'active' ? 'Habilidad' : 'Pasiva'}</div>
      <p>${this.escapeHtml(node.description)}</p>
      <div class="bg-btns">${
        state === 'learned'
          ? '<strong class="tal-done">Desbloqueada</strong>'
          : `<button type="button" class="wb gold big skill-unlock-btn" data-skill-id="${node.id}" ${state === 'open' ? '' : 'disabled'}>${reqMet ? `Desbloquear (${node.cost} pt)` : 'Requiere nivel anterior'}</button>`
      }</div>`;

    drawWindow(
      this.overlayEl,
      windowHtml({
        id: 'skilltree-title',
        title: 'Árbol de Habilidades',
        sub: `Progreso del Héroe • Nivel ${me.level ?? 1} • <b class="win-gold">${points} punto${points === 1 ? '' : 's'} disponible${points === 1 ? '' : 's'}</b>`,
        close: 'skilltree-close-btn',
        cls: 'two tal',
        body: `
          <div class="tal-board win-scroll"><div class="tal-grid">${branchesHtml}</div></div>
          <section class="parch bg-read win-scroll" aria-live="polite">${readHtml}</section>`,
        foot: '<span class="win-sub">1 punto cada 2 niveles hasta el 10. Después, cada 3. Cada rama cuesta 1, luego 2 y luego 3.</span>',
      })
    );

    this.overlayEl.querySelectorAll<HTMLButtonElement>('[data-node]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.selected = btn.dataset.node as SkillNodeId;
        if (this.last) this.render(this.last.room, this.last.id);
        showPart(this.overlayEl?.querySelector('.bg-read'));
      });
    });
    this.overlayEl.querySelectorAll<HTMLButtonElement>('.skill-unlock-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const skillId = btn.dataset.skillId as SkillNodeId | undefined;
        if (skillId) this.callbacks.onUnlock(skillId);
      });
    });

    this.overlayEl.querySelector('#skilltree-close-btn')?.addEventListener('click', () => {
      this.hide();
    });
  }

  private escapeHtml(str: string): string {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }
}
