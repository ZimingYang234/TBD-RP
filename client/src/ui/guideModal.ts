import {
  RACE_TUNING,
  APRENDIZ_DMG_PER_LEVEL,
  APRENDIZ_MIN_GAP,
  ATTACK_CRIT_MIN,
  ATTACK_MISS_MAX,
  BOSS_MECHANICS,
  BOSS_MECHANIC_BY_REGION,
  CATCHUP_XP_MULTS,
  CHEST_RESPAWN_MS,
  COLLECTION_ITEM_IDS,
  COLLECTION_REWARDS,
  COMBAT_GROUP_NAMES,
  COMBAT_GROUP_UNLOCK,
  MILESTONE_STEP,
  PLAYER_TITLES,
  XP_REWARD,
  milestoneChest,
  CRIT_MULTIPLIER,
  DEFEAT_HP_PCT,
  DEFEND_DAMAGE_MULT,
  DISCOVER_BOSS_PREFIX,
  DISCOVER_ELITE_PREFIX,
  DMG_PER_ATK,
  DODGE_MEDIUM_PCT,
  ELF_DODGE_PCT,
  DODGE_PERFECT_PCT,
  DR_CAP,
  DUO_BAR_MAX,
  DUO_GAIN_HIT,
  DUO_GAIN_PERFECT_DODGE,
  DUO_MULT,
  ELITE_CHANCE_BY_TIER,
  ELITE_TRAITS,
  ENEMY_SPECIAL_LABELS,
  EXCLUSIVE_BY_REGION,
  FORGE_AMULET_LUCK_PER_LEVEL,
  FORGE_ARMOR_DEF_PER_LEVEL,
  FORGE_BASE_COST,
  FORGE_MAX_LEVEL,
  forgeCap,
  QUEST_FIGHTS,
  OVERLEVEL_REWARD_CUT,
  OVERLEVEL_REWARD_MIN,
  EVENT_REPEAT_REWARD_MS,
  EVENT_TILE_COOLDOWN_MS,
  COMBAT_TILE_COOLDOWN_MS,
  BOSS_COOLDOWN_MS,
  BOSS_REPEAT_DROP_CHANCE,
  FORGE_SUCCESS_PCT,
  FORGE_WEAPON_DMG_PER_LEVEL,
  FORMATION_ROLES,
  FREE_POTIONS_PER_FIGHT,
  GIFT_GOLD_PRESETS,
  GUIDE_REGION_ORDER,
  HEAVY_MULT,
  ITEMS_BY_ID,
  ITEM_SETS,
  LEGENDARY_BY_REGION,
  LUCK_CHANCE,
  LUCK_FAIL_HP_PCT,
  LUCK_PER_POINT,
  LUCK_STREAK_MULTS,
  MAX_INVENTORY_SLOTS,
  MAX_PLAYERS,
  PLAYER_CLASSES,
  PLAYER_CLASS_LIST,
  POTION_HEAL_PCT,
  RACES,
  RACE_LIST,
  RACE_SKILL,
  RARITY_COLORS,
  RARITY_LABELS,
  REGION_BOSSES,
  REGION_ENEMIES,
  REGION_INFO,
  REGION_TRAITS,
  RELAY_COOLDOWN,
  RELAY_DMG_BONUS,
  RESCUE_HP_PCT,
  RISK_PASS_GOLD_PER_LEVEL,
  RISK_PASS_MAX_GAP,
  SHOP_ITEMS,
  SKILL_COOLDOWNS,
  SKILL_TREE,
  SLOT_BOTE_SHARE,
  SLOT_BOTE_START,
  SLOT_FEVER_AFTER,
  SLOT_PITY_SPINS,
  SLOT_PRIZE_TABLE,
  SPRING_COOLDOWN_MS,
  SPRING_HEAL_PCT,
  STATUS_DOT_PCT,
  STATUS_DEFS,
  STATUS_TUNING,
  SUBCLASSES,
  SUBCLASS_MIN_LEVEL,
  SUPPORT_ANIMAR_PCT,
  SUPPORT_CUBRIR_PCT,
  SUPPORT_MIN_PLAYERS,
  TAVERN_JACKPOT_MULT,
  TAVERN_MAX_PLAYS,
  TAVERN_WINDOW_MS,
  TAVERN_WIN_MIN,
  TAVERN_WIN_MULT,
  TEAM_GROUP_EARLY_LEVEL,
  TRIO_MIN_PLAYERS,
  TRIO_MULT,
  WEAKNESS_DMG_BONUS,
  WEAKNESS_LABELS,
  WORLD_LEVELS,
  AREA_CAPTAINS,
  enemyArt,
  enemyEmoji,
  traitArt,
  AREA_KEYS,
  BOSS_AREA_BY_HUB,
  BOSS_TELL_BY_REGION,
  GRUK_ADD_HP_PCT,
  GRUK_HORN_EVERY,
  SECRET_SPOTS,
  TELL_INFO,
  TRAP_HP_PCT,
  TRAP_LABELS,
  TRAP_KINDS,
  areaHub,
  curseLiftCost,
  forgeCost,
  sellPrice,
  slotCost,
  worldLevelLabel,
  DISABLED_REGIONS,
  MINIGAMES_ENABLED,
  type CombatGroup,
  type EliteTrait,
  type ItemDef,
  type ItemRarity,
  type PublicRoomState,
  type SubclassId,
  LOADOUT_MAX,
  LOADOUT_MS,
  SCROLL_DROP,
  SCROLL_SKILLS,
  TALENT,
  TREE_PATHS,
  skillText,
  treeOf,
} from '@tbd/shared';
import { artHtml, itemHtml, skillHtml, statusHtml } from './art';
import { hintsEnabled, setHintsEnabled } from './hints';

/**
 * Phase 11: Grimorio (guide book). A side panel that never pauses the game.
 * Every number and name comes from `@tbd/shared`.
 */

type TabId = 'basico' | 'combate' | 'razas' | 'objetos' | 'sets' | 'equipo' | 'enemigos' | 'mapas' | 'slot' | 'glosario';

const TABS: Array<{ id: TabId; label: string }> = [
  { id: 'basico', label: 'Básico' },
  { id: 'combate', label: 'Combate' },
  { id: 'razas', label: 'Razas, subclases y habilidades' },
  { id: 'objetos', label: 'Objetos' },
  { id: 'sets', label: 'Sets y Forja' },
  { id: 'equipo', label: 'Equipo' },
  { id: 'enemigos', label: 'Enemigos y jefes' },
  { id: 'mapas', label: 'Mapas' },
  { id: 'slot', label: 'Slot y Taberna' },
  { id: 'glosario', label: 'Glosario' },
];

interface Entry {
  tab: TabId;
  /** Anchor, e.g. map:valderroble or boss:valderroble. */
  id: string;
  title: string;
  /** Already escaped HTML rows. */
  html: string;
  /** Plain text for the search. */
  search: string;
}

const pct = (n: number): string => `${Math.round(n * 100)}%`;
const UNKNOWN = '???';

function esc(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function lines(rows: string[]): string {
  return `<ul class="gb-lines">${rows.map((r) => `<li>${r}</li>`).join('')}</ul>`;
}

function table(head: string[], rows: string[][]): string {
  return `<table class="gb-table"><thead><tr>${head.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows
    .map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`)
    .join('')}</tbody></table>`;
}

/** Picture (or emoji) of an enemy before its name. */
function enemyFace(name: string): string {
  return `${artHtml(enemyArt(name), enemyEmoji(name))} `;
}

function stripTags(html: string): string {
  return html.replace(/<[^>]+>/g, ' ').replace(/&[a-z#0-9]+;/gi, ' ');
}

const KIND_LABEL: Record<string, string> = { weapon: 'Arma', armor: 'Armadura', amulet: 'Amuleto', consumable: 'Consumible' };
const RARITY_ORDER: ItemRarity[] = ['comun', 'raro', 'epico', 'legendario', 'maldita', 'exclusivo'];

export class GuideModal {
  private panelEl: HTMLElement | null = null;
  private open = false;
  private tab: TabId = 'basico';
  private query = '';
  private focusId: string | null = null;
  private room: PublicRoomState | null = null;
  private myId: string | null = null;

  public isOpen(): boolean {
    return this.open;
  }

  /** Open on a tab or an entry anchor (map:<id>, boss:<id>, item:<id>). */
  public show(room: PublicRoomState | null, myId: string | null, page?: string): void {
    this.room = room;
    this.myId = myId;
    this.open = true;
    if (page) {
      const entry = this.entries().find((e) => e.id === page);
      if (entry) {
        this.tab = entry.tab;
        this.query = '';
        this.focusId = entry.id;
      } else if (TABS.some((t) => t.id === page)) {
        this.tab = page as TabId;
      }
    }
    this.render();
  }

  public toggle(room: PublicRoomState | null, myId: string | null): void {
    if (this.open) this.hide();
    else this.show(room, myId);
  }

  public hide(): void {
    this.open = false;
    this.panelEl?.remove();
    this.panelEl = null;
  }

  /** New room state while open (collection counts can change). */
  public update(room: PublicRoomState | null): void {
    if (!this.open) return;
    const before = this.discoveredKey();
    this.room = room;
    if (this.discoveredKey() !== before) this.renderBody();
  }

  private discovered(): Set<string> {
    const me = this.room?.players.find((p) => p.id === this.myId);
    return new Set(me?.discovered ?? []);
  }

  private discoveredKey(): string {
    const me = this.room?.players.find((p) => p.id === this.myId);
    return `${(me?.discovered ?? []).length}:${(this.room?.visitedRegions ?? []).length}`;
  }

  private itemName(id: string, found: Set<string>): string {
    const def = ITEMS_BY_ID[id];
    if (!def) return UNKNOWN;
    return COLLECTION_ITEM_IDS.includes(id) && !found.has(id) ? UNKNOWN : def.name;
  }

  private itemRow(def: ItemDef, found: Set<string>): string[] {
    const known = !COLLECTION_ITEM_IDS.includes(def.id) || found.has(def.id);
    const color = RARITY_COLORS[def.rarity];
    return [
      `<span style="color:${color}">${known ? `${itemHtml(def.id)} ` : ''}${esc(known ? def.name : UNKNOWN)}</span>`,
      esc(KIND_LABEL[def.kind] ?? def.kind),
      `<span style="color:${color}">${esc(RARITY_LABELS[def.rarity])}</span>`,
      esc(known ? def.trait ?? def.description : 'Encuéntralo para verlo.'),
    ];
  }

  private entries(): Entry[] {
    const found = this.discovered();
    const visited = new Set(this.room?.visitedRegions ?? []);
    const out: Entry[] = [];
    const add = (tab: TabId, id: string, title: string, html: string) =>
      out.push({ tab, id, title, html, search: `${title} ${stripTags(html)}`.toLowerCase() });

    // ---------------- Básico
    add('basico', 'controles', 'Controles', lines([
      '<strong>Moverse:</strong> clic en el mapa, WASD o Flechas.',
      '<strong>Mapa:</strong> tecla M o toca el minimapa. Se descubre al caminar y se comparte con el grupo.',
      '<strong>Estrella dorada:</strong> tu próximo objetivo en el mapa.',
      '<strong>Grimorio:</strong> tecla G o botón 📖. También en combate (botón i).',
      '<strong>Tutorial:</strong> botón "? Tutorial" para repetir la práctica.',
      '<strong>Calidad:</strong> arriba; usa Baja si va lento.',
    ]));
    add('basico', 'stats', 'Estadísticas', table(['Stat', 'Qué hace'], [
      ['Vida', 'Si llega a 0 caes. Si cae todo el grupo, volvéis a la entrada con ' + pct(DEFEAT_HP_PCT) + '.'],
      ['Ataque', `+${pct(DMG_PER_ATK)} de daño por punto.`],
      ['Defensa', `Reduce el daño recibido (máx. -${pct(DR_CAP)}).`],
      ['Suerte', `+${pct(LUCK_PER_POINT)} al daño de las rachas de Suerte por punto.`],
    ]));
    add('basico', 'niveles', 'Niveles y botones', lines([
      'Ganas EXP en combates, eventos, misiones, cofres y lugares secretos.',
      'Puntos de habilidad: 1 cada 2 niveles hasta el 10, luego cada 3.',
      `Puntos de talento: 1 cada ${TALENT.levelStep} niveles, hasta ${TALENT.cap}.`,
      `Subclase al llegar a nivel ${SUBCLASS_MIN_LEVEL}.`,
      ...(Object.keys(COMBAT_GROUP_UNLOCK) as CombatGroup[]).map(
        (g) => `Botón <strong>${COMBAT_GROUP_NAMES[g]}</strong>: nivel ${COMBAT_GROUP_UNLOCK[g]}.`
      ),
      `Equipo aparece para todos si alguien del grupo tiene nivel ${TEAM_GROUP_EARLY_LEVEL}.`,
    ]));
    const perLevel = (fn: (n: number) => number): string => `${fn(0)} + ${fn(1) - fn(0)} por nivel`;
    add('basico', 'exp', 'Cuánta EXP da cada cosa', table(['Fuente', 'EXP'], [
      ['Combate normal', `${perLevel(XP_REWARD.normal)} del enemigo`],
      ['Élite', `x${XP_REWARD.eliteMult} de un combate normal`],
      ['Capitán', `${perLevel(XP_REWARD.captain)} del enemigo`],
      ['Jefe', `${perLevel(XP_REWARD.boss)} del enemigo`],
      ['Evento', `${perLevel(XP_REWARD.event)} del mundo`],
      ['Misión', `${perLevel(XP_REWARD.request)} del mundo (cada ${QUEST_FIGHTS} combates)`],
      ['Lugar secreto', `${perLevel(XP_REWARD.secret)} del mundo`],
      ['Cofre', `${(['comun', 'raro', 'epico', 'legendario'] as ItemRarity[]).map((r) => `${RARITY_LABELS[r]} ${XP_REWARD.chest[r]}`).join(', ')} + ${XP_REWARD.chestPerLevel} por nivel del mundo`],
    ]) + lines([
      'Nivel del mundo: el del grupo, sin salir del rango del mapa.',
      `Si el grupo supera el nivel máximo del mapa, toda la EXP y el oro bajan: x${OVERLEVEL_REWARD_CUT} por cada nivel de más (mínimo ${pct(OVERLEVEL_REWARD_MIN)}).`,
      `El mismo evento solo da premio una vez cada ${EVENT_REPEAT_REWARD_MS / 60_000} min.`,
    ]));
    add('basico', 'titulos', `Cofres y títulos (cada ${MILESTONE_STEP} niveles)`, table(['Nivel', 'Título', 'Cofre'], PLAYER_TITLES.map((title, i) => {
      const level = (i + 1) * MILESTONE_STEP;
      const rarity = milestoneChest(level) ?? 'comun';
      return [String(level), title, `<span style="color:${RARITY_COLORS[rarity]}">${RARITY_LABELS[rarity]}</span>`];
    })));
    add('basico', 'casillas', 'Casillas del mapa', table(['Casilla', 'Qué hace'], [
      ['Portal', 'Lleva a todo el grupo a otro mapa.'],
      ['Evento', `Historia con 3 opciones; votáis juntos. Vuelve a los ${EVENT_TILE_COOLDOWN_MS / 60_000} min.`],
      ['Combate', `Pelea por turnos. Vuelve a los ${COMBAT_TILE_COOLDOWN_MS / 1000} s.`],
      ['Tienda', 'Comprar, Forja y vender.'],
      ['Cofre', `Botín aleatorio. Vuelve a los ${Math.round(CHEST_RESPAWN_MS / 1000)} s.`],
      ['Fuente', `Cura al grupo un ${pct(SPRING_HEAL_PCT)}. Una vez cada ${Math.round(SPRING_COOLDOWN_MS / 1000)} s.`],
      ...(MINIGAMES_ENABLED ? [['Minijuego', 'Prueba rápida con premio.']] : []),
      ['Tablón', 'Encargo que abre un portal nuevo.'],
      ['Jefe', `Pelea dura en equipo, gran premio. Si lo vencéis, vuelve a los ${BOSS_COOLDOWN_MS / 60_000} min.`],
      ['Capitán', 'Élite fijo de un área: fragmento de llave y un objeto raro para cada uno.'],
      ['Lugar secreto', 'Parece hierba y brilla un poco si estás al lado. Oro, un consumible o un fragmento.'],
    ]));
    add('basico', 'guardar', 'Guardar', lines([
      'Botón Guardar / Reiniciar: crea un código que empieza por TBD2-.',
      'Pega el código en otra partida para recuperar tu personaje.',
      `Mochila: ${MAX_INVENTORY_SLOTS} huecos distintos.`,
    ]));

    // ---------------- Combate
    add('combate', 'acciones', 'Acciones', table(['Acción', 'Regla'], [
      ['Atacar', `2d6: ${ATTACK_MISS_MAX} o menos falla, ${ATTACK_CRIT_MIN}+ es crítico (x${CRIT_MULTIPLIER}).`],
      ['Defender', `Recibes -${pct(1 - DEFEND_DAMAGE_MULT)} de daño hasta tu siguiente turno.`],
      ['Esquivar', `Pulsa a tiempo: perfecta -${DODGE_PERFECT_PCT}%, media -${DODGE_MEDIUM_PCT}%.`],
      ['Esquivar (Elfo)', `Elfo: triple esquiva. 1/2/3 perfectas = -${ELF_DODGE_PCT[1]}/-${ELF_DODGE_PCT[2]}/-${ELF_DODGE_PCT[3]}% de daño; los fallos no reducen nada.`],
      ['Suerte', `${pct(LUCK_CHANCE)} de acierto. Racha ${LUCK_STREAK_MULTS.map((m) => `x${m}`).join(', ')}. Fallar quita la racha y ${pct(LUCK_FAIL_HP_PCT)} de vida.`],
      ['Especial', `Según tu clase. Recarga ${SKILL_COOLDOWNS.special} turnos.`],
      ['Poción', `Cura ${pct(POTION_HEAL_PCT)} de tu vida. ${FREE_POTIONS_PER_FIGHT} gratis por combate.`],
    ]));
    add('combate', 'especiales', 'Especial de cada clase', table(['Clase', 'Especial', 'Efecto'], PLAYER_CLASS_LIST.map((c) => [
      esc(PLAYER_CLASSES[c].name),
      esc(PLAYER_CLASSES[c].specialName),
      esc(PLAYER_CLASSES[c].specialDesc),
    ])));
    add('combate', 'intencion', 'Intención y punto débil', lines([
      'Cada enemigo muestra a quién atacará y si es un golpe pesado.',
      `Golpe pesado: x${HEAVY_MULT}. Defiende o esquiva.`,
      `Punto débil (${Object.values(WEAKNESS_LABELS).join(', ')}): +${pct(WEAKNESS_DMG_BONUS)} de daño.`,
    ]));
    add('combate', 'pesados', 'Golpes pesados de enemigos', table(['Efecto', 'Qué hace'], Object.entries(ENEMY_SPECIAL_LABELS).map(([k, v]) => [esc(k), esc(v)])));
    add('combate', 'estados', 'Estados', table(['Estado', 'Efecto', 'Turnos'], Object.values(STATUS_DEFS).map((d) => [
      `${statusHtml(d.id)} ${esc(d.name)}`,
      `${esc(d.text)}${
        d.id === 'burn' || d.id === 'poison'
          ? ` Jefes: ${Math.round(STATUS_DOT_PCT[d.id].boss * 1000) / 10}%.`
          : d.id === 'regen'
            ? ` Jefes: ${Math.round(STATUS_TUNING.regenHp.boss * 1000) / 10}%.`
            : ''
      }${d.stacks ? ' En el Pantano de Bruma se acumula.' : ''}`,
      d.maxTurns > 1 ? `1-${d.maxTurns}` : '1',
    ])) + lines([
      'Los iconos bajo la barra de vida dicen los turnos que quedan. Tócalos para leer qué hacen.',
      'Nadie pierde dos turnos seguidos.',
    ]));
    add('combate', 'estados-origen', 'Quién pone cada estado', table(['Estado', 'Origen'], [
      ['🔥 Quemadura', 'Bola de Fuego, talentos de Fuego, Hierro al Rojo, Runa Explosiva, ataques en área de jefes, algunos golpes pesados y objetos.'],
      ['☠️ Veneno', 'Talentos de Veneno, mordisco del Lobo Huargo, otros golpes pesados y objetos.'],
      ['💫 Aturdido', `Explosivo del Trasgo Minero. Descarga Certera (${pct(STATUS_TUNING.pierceStunChance)}, jefes ${pct(STATUS_TUNING.pierceStunChanceBoss)}). Juicio Real, Luna Llena y Rayo Certero.`],
      ['❄️ Congelado', 'Señor de la Escarcha, Manto Helado y talentos de Hielo.'],
      ['😡 Furia', 'El cuerno de Gruk, a sus trasgos. Talentos de Mando, Gran Función, Obra Maestra, Pacto de Sangre y Última Resistencia.'],
      ['💔 Débil', 'Golpe Furtivo, Plaga Final, Raíces, Abanico Cegador, Rugido, Caída de la Montaña, Eclipse y golpes pesados de hielo, sirenas y brujas.'],
      ['🐌 Lento', 'Tajo Sísmico, Esquirla, Lazo de Caza, Temblor, Yunque del Cielo y golpe pesado del Yeti.'],
      ['🛡️ Escudo', `Escudo de Grupo (${pct(STATUS_TUNING.groupShieldHp)} de vida), talentos de Escudo y de Yunque, Golpe de Escudo, Desafío, Rey de la Montaña, Runa Ancestral, Última Resistencia, Barrera Arcana, Camuflaje, Velo Lunar, Piel de Roble y enemigos que se escudan (${pct(STATUS_TUNING.enemyShieldHp)}).`],
      ['💚 Regeneración', `Rescate: el aliado vuelve con ${STATUS_TUNING.rescueRegenTurns} turnos. Manantial, Fortaleza Enana y Piel de Roble.`],
    ]));

    // ---------------- Razas
    add('razas', 'razas', 'Razas', table(['Raza', 'Base', 'Pasiva', 'Habilidad'], RACE_LIST.map((r) => [
      `<strong>${esc(RACES[r].name)}</strong><br/>${esc(RACES[r].role)}`,
      esc(RACES[r].perk),
      esc(RACES[r].passive),
      `${esc(RACES[r].skill)} Recarga ${RACE_SKILL[r].cooldown}.`,
    ])));
    add('razas', 'subclases', `Subclases (nivel ${SUBCLASS_MIN_LEVEL})`, table(['Subclase', 'Raza', 'Efecto'], (Object.keys(SUBCLASSES) as SubclassId[]).map((id) => [
      `<strong>${esc(SUBCLASSES[id].name)}</strong>`,
      esc(RACES[SUBCLASSES[id].race].name),
      esc(SUBCLASSES[id].perk),
    ])));
    add('razas', 'arbol', 'Árbol de habilidades', table(['Habilidad', 'Rama', 'Coste', 'Efecto'], SKILL_TREE.map((n) => [
      esc(n.name),
      esc(n.branch),
      String(n.cost),
      esc(n.description),
    ])));

    // Phase 22: talents, loadout and scrolls
    add('razas', 'talentos', 'Talentos', lines([
      `Árbol de tu subclase: 3 caminos de 3 habilidades, con 3 rangos. Ganas 1 punto cada ${TALENT.levelStep} niveles, hasta ${TALENT.cap}.`,
      'Solo un Legendario por árbol. Las marcadas con ⚔️ son exclusivas: eliges una de las dos.',
      `Reiniciar es gratis antes del nivel ${TALENT.freeRespecBelow}. Después se paga en la Tienda.`,
      `Antes de cada combate eliges ${LOADOUT_MAX} habilidades. Tienes ${LOADOUT_MS / 1000} segundos; si no eliges, llevas las últimas.`,
      'Elfo: algunos talentos suman perfectas a tu próxima triple esquiva (máximo 3). No se acumulan entre sí.',
      `Enano: «Todos te atacan» funciona como Provocar (-${pct(RACE_TUNING.tauntCut)} de daño). Devolver daño dura hasta el próximo turno del protegido y no se acumula.`,
      'Berserker: el coste de vida nunca te mata.',
      `Aturdir o congelar funciona menos en jefes y rivales (x${TALENT.controlOnBoss}).`,
    ]));
    for (const id of Object.keys(TREE_PATHS) as SubclassId[]) {
      const paths = TREE_PATHS[id] ?? [];
      add('razas', `talentos:${id}`, `Talentos: ${SUBCLASSES[id].name}`, table(['Habilidad', 'Camino', 'Rareza', 'Rango 1', 'Rango 3', 'Recarga'], treeOf(id).map((s) => [
        `${skillHtml(s)} ${esc(s.name)}${s.exclusive ? ' ⚔️' : ''}`,
        esc(paths[s.path] ?? ''),
        `<span style="color:${RARITY_COLORS[s.rarity]}">${esc(RARITY_LABELS[s.rarity])}</span>`,
        esc(skillText(s, 1)),
        esc(skillText(s, 3)),
        String(s.cooldown),
      ])));
    }
    add('razas', 'pergaminos', 'Pergaminos de habilidad', lines([
      `Caen de jefes (${pct(SCROLL_DROP.boss)}), capitanes (${pct(SCROLL_DROP.captain)}) y de la Criatura Celeste (${pct(SCROLL_DROP.hunt)}).`,
      'Cualquier clase puede aprenderlos desde la Mochila. No gastan puntos de talento.',
    ]) + table(['Habilidad', 'Rareza', 'Efecto', 'Recarga'], SCROLL_SKILLS.map((s) => [
      `${skillHtml(s)} ${esc(s.name)}`,
      `<span style="color:${RARITY_COLORS[s.rarity]}">${esc(RARITY_LABELS[s.rarity])}</span>`,
      esc(skillText(s)),
      String(s.cooldown),
    ])));

    // ---------------- Objetos
    const gearCount = COLLECTION_ITEM_IDS.filter((id) => found.has(id)).length;
    add('objetos', 'coleccion', 'Colección', lines([
      `<strong>Objetos ${gearCount}/${COLLECTION_ITEM_IDS.length}</strong>. Lo que no habéis encontrado sale como ${UNKNOWN}.`,
      ...COLLECTION_REWARDS.map((r) => {
        const me = this.room?.players.find((p) => p.id === this.myId);
        const got = (me?.collectionClaimed ?? 0) > COLLECTION_REWARDS.indexOf(r);
        return `${got ? '✓' : '○'} ${r.pct}%: +${r.gold} oro${r.goldenTokens > 0 ? ` y ${r.goldenTokens} Ficha Dorada` : ''}`;
      }),
    ]));
    add('objetos', 'consumibles', 'Consumibles y tienda', table(['Objeto', 'Precio', 'Efecto'], [
      ...SHOP_ITEMS.filter((s) => s.category === 'consumable').map((s) => [`${itemHtml(s.id)} ${esc(s.name)}`, `${s.price} oro (máx. ${s.maxOwned})`, esc(s.description)]),
      ...Object.values(ITEMS_BY_ID)
        .filter((d) => d.kind === 'consumable' && !SHOP_ITEMS.some((s) => s.id === d.id))
        .map((d) => [`${itemHtml(d.id)} ${esc(d.name)}`, '—', esc(d.description)]),
    ]));
    for (const rarity of RARITY_ORDER) {
      const defs = COLLECTION_ITEM_IDS.map((id) => ITEMS_BY_ID[id]).filter((d) => d.rarity === rarity);
      if (defs.length === 0) continue;
      const have = defs.filter((d) => found.has(d.id)).length;
      const note =
        rarity === 'legendario'
          ? `Los suelta el jefe de cada reino: seguro la primera vez que lo vence la sala, luego ${pct(BOSS_REPEAT_DROP_CHANCE)}.`
          : rarity === 'exclusivo'
            ? 'Solo caen en su propio mundo.'
            : rarity === 'maldita'
              ? `Muy fuertes con un precio. Romper la maldición cuesta ${curseLiftCost(1)}+ oro.`
              : '';
      add('objetos', `rareza:${rarity}`, `${RARITY_LABELS[rarity]} (${have}/${defs.length})`,
        (note ? `<div class="gb-note">${esc(note)}</div>` : '') + table(['Nombre', 'Tipo', 'Rareza', 'Efecto'], defs.map((d) => this.itemRow(d, found))));
    }

    // ---------------- Sets y Forja
    for (const [setId, set] of Object.entries(ITEM_SETS)) {
      const pieces = COLLECTION_ITEM_IDS.map((id) => ITEMS_BY_ID[id]).filter((d) => d.set === setId);
      add('sets', `set:${setId}`, `Set ${set.name}`, lines([
        `<strong>Bonus con las 3 piezas:</strong> ${esc(set.bonus)}`,
        `Piezas: ${pieces.map((d) => esc(this.itemName(d.id, found))).join(', ')}`,
      ]));
    }
    add('sets', 'forja', 'Forja', lines([
      `Mejora tu equipo hasta +${FORGE_MAX_LEVEL}. Si falla, pierdes el oro, no el objeto.`,
      `Límite ahora: +${forgeCap(this.room?.visitedRegions)}. Sube al visitar mundos más difíciles (Valderroble: +${forgeCap([])}).`,
      `Arma: +${pct(FORGE_WEAPON_DMG_PER_LEVEL)} de daño por nivel. Armadura: +${FORGE_ARMOR_DEF_PER_LEVEL} Defensa. Amuleto: +${FORGE_AMULET_LUCK_PER_LEVEL} Suerte.`,
      'El Forjador paga menos, acierta más y sus mejoras valen más.',
    ]) + table(['Nivel', 'Éxito', ...RARITY_ORDER.map((r) => RARITY_LABELS[r])], FORGE_SUCCESS_PCT.map((p, i) => [
      `+${i + 1}`,
      `${p}%`,
      ...RARITY_ORDER.map((r) => String(forgeCost(r, i + 1))),
    ])));
    add('sets', 'vender', 'Vender', table(['Rareza', 'Precio'], RARITY_ORDER.map((r) => [esc(RARITY_LABELS[r]), `${sellPrice(r)} oro`])));
    void FORGE_BASE_COST;

    // ---------------- Equipo
    add('equipo', 'duo', 'Dúo', lines([
      `Barra compartida de ${DUO_BAR_MAX}. Golpe: +${DUO_GAIN_HIT}. Esquiva perfecta: +${DUO_GAIN_PERFECT_DODGE}.`,
      `Llena: invita a un aliado a un ataque Dúo (x${DUO_MULT}).`,
    ]));
    add('equipo', 'trio', 'Trío', lines([`Con ${TRIO_MIN_PLAYERS}+ jugadores: ataque Trío x${TRIO_MULT} con dos aliados.`]));
    add('equipo', 'apoyo', 'Apoyo', lines([
      `Con ${SUPPORT_MIN_PLAYERS}+ jugadores, fuera de tu turno, una vez por ronda.`,
      `Animar: el grupo hace +${pct(SUPPORT_ANIMAR_PCT)} de daño. Cubrir: recibe -${pct(SUPPORT_CUBRIR_PCT)}.`,
    ]));
    add('equipo', 'relevo', 'Relevo', lines([`Cede tu turno a un aliado: actúa ya con +${pct(RELAY_DMG_BONUS)} de daño. Recarga ${RELAY_COOLDOWN}.`]));
    add('equipo', 'rescate', 'Rescate', lines([`Levanta a un aliado caído con ${pct(RESCUE_HP_PCT)} de vida.`]));
    add('equipo', 'aprendiz', 'Aprendiz', lines([
      `Si vas ${APRENDIZ_MIN_GAP}+ niveles por detrás, eres Aprendiz: pegas más (+${pct(APRENDIZ_DMG_PER_LEVEL)} por nivel de diferencia) y recibes menos.`,
      ...CATCHUP_XP_MULTS.map((r) => `${r.behind}+ niveles por detrás: EXP x${r.mult}.`),
    ]));
    add('equipo', 'regalos', 'Regalos', lines([
      'Mochila → 🎁 Regalar: da objetos u oro a un aliado.',
      `Oro rápido: ${GIFT_GOLD_PRESETS.join(', ')}.`,
      `Hasta ${MAX_PLAYERS} jugadores por sala.`,
    ]));
    add('equipo', 'formacion', 'Formación enemiga', table(['Rol', 'Efecto'], Object.values(FORMATION_ROLES).map((r) => [`${r.icon} ${esc(r.name)}`, esc(r.desc)])));

    // ---------------- Enemigos y jefes
    const eliteKeys = Object.keys(ELITE_TRAITS) as EliteTrait[];
    const elitesFound = eliteKeys.filter((k) => found.has(`${DISCOVER_ELITE_PREFIX}${k}`)).length;
    add('enemigos', 'elites', `Élites (${elitesFound}/${eliteKeys.length})`, lines([
      `Nombre dorado. Probabilidad por mundo: ${ELITE_CHANCE_BY_TIER.map((c) => pct(c)).join(' / ')}. Botín mejorado.`,
    ]) + table(['Rasgo', 'Efecto'], eliteKeys.map((k) => {
      const known = found.has(`${DISCOVER_ELITE_PREFIX}${k}`);
      return [esc(known ? ELITE_TRAITS[k].name : UNKNOWN), esc(known ? ELITE_TRAITS[k].desc : 'Derrótalo para verlo.')];
    })));
    const bossIds = Object.keys(REGION_BOSSES);
    for (const rid of bossIds) {
      const boss = REGION_BOSSES[rid];
      const known = found.has(`${DISCOVER_BOSS_PREFIX}${rid}`);
      const mech = BOSS_MECHANICS[BOSS_MECHANIC_BY_REGION[rid]];
      const legendary = LEGENDARY_BY_REGION[rid];
      const bossMap = BOSS_AREA_BY_HUB[rid] ?? rid;
      const bossTell = BOSS_TELL_BY_REGION[rid];
      add('enemigos', `boss:${rid}`, `Jefe: ${known ? boss.name : UNKNOWN}`, lines([
        `${known ? enemyFace(boss.name) : ''}<strong>Mapa:</strong> ${esc(REGION_INFO[bossMap]?.name ?? bossMap)}`,
        `<strong>Mecánica:</strong> ${mech ? `${esc(mech.name)}: ${esc(mech.desc)}` : '—'}`,
        ...(bossTell === 'horn'
          ? [
              `<strong>Cuerno:</strong> cada ${GRUK_HORN_EVERY} rondas avisa y llama a un Trasgo Saqueador (${pct(GRUK_ADD_HP_PCT)} de vida, sin botín), con un máximo de 1 + la mitad del grupo a la vez. Sus trasgos entran en Furia.`,
            ]
          : []),
        `<strong>Legendario:</strong> ${esc(legendary ? this.itemName(legendary, found) : '—')}`,
        known ? '✓ Derrotado' : 'Derrótalo para ver su nombre.',
      ]));
    }
    // Phase 13: telegraphs and captains
    add('enemigos', 'avisos', 'Avisos de los trasgos', lines([
      'Algunos enemigos avisan su jugada una ronda antes, en su carta. Haz lo que dice el aviso:',
    ]) + table(['Aviso', 'Qué pasa', 'Qué hacer'], (Object.keys(TELL_INFO) as Array<keyof typeof TELL_INFO>).map((k) => [
      `${TELL_INFO[k].icon} ${esc(TELL_INFO[k].name)}`,
      esc(TELL_INFO[k].warn),
      esc(TELL_INFO[k].counter),
    ])));
    for (const [areaId, cap] of Object.entries(AREA_CAPTAINS)) {
      add('enemigos', `captain:${areaId}`, `Capitán: ${cap.name}`, lines([
        `${enemyFace(cap.name)}<strong>Mapa:</strong> ${esc(REGION_INFO[areaId]?.name ?? areaId)}`,
        `Élite fijo (${cap.role === 'tank' ? 'tanque' : 'normal'}). Aviso: ${esc(TELL_INFO[cap.tell].warn)} (${esc(TELL_INFO[cap.tell].counter)}).`,
        'Premio: un fragmento de la llave (una vez) y un objeto raro para cada uno.',
      ]));
    }
    for (const rid of Object.keys(REGION_ENEMIES)) {
      add('enemigos', `enemies:${rid}`, `Enemigos de ${REGION_INFO[rid]?.short ?? rid}`, table(['Enemigo', 'Tipo', 'Golpe pesado', 'Aviso'], REGION_ENEMIES[rid].map((e) => [
        `${enemyFace(e.name)}${esc(e.name)}`,
        e.role === 'tank' ? 'Tanque' : e.role === 'glass' ? 'Frágil' : 'Normal',
        esc(ENEMY_SPECIAL_LABELS[e.special ?? 'plain']),
        e.tell ? `${TELL_INFO[e.tell].icon} ${esc(TELL_INFO[e.tell].warn)}: ${esc(TELL_INFO[e.tell].counter)}` : '—',
      ])));
    }

    // ---------------- Mapas
    add('mapas', 'viajar', 'Viajar', lines([
      'Los portales se abren con el tablón de cada mapa.',
      `Pase de Riesgo: entra a un mundo hasta ${RISK_PASS_MAX_GAP} niveles por encima pagando ${RISK_PASS_GOLD_PER_LEVEL} oro por nivel.`,
    ]));
    // Phase 13: Valderroble key quest, map rule and areas
    for (const [hub, key] of Object.entries(AREA_KEYS)) {
      const have = new Set(this.room?.keyPieces ?? []);
      // Phase 18: secret spots are placed per map in the editor (the server sends the counts)
      const counts = this.room?.secretCounts;
      const spots = counts
        ? Object.entries(counts).filter(([rid]) => areaHub(rid) === hub).reduce((sum, [, n]) => sum + n, 0)
        : SECRET_SPOTS.filter((sp) => areaHub(sp.region) === hub && !sp.piece).length;
      add('mapas', `quest:${hub}`, `Misión: ${key.name}`, lines([
        `${key.pieces.length} fragmentos, para todo el grupo. Abren la puerta del ${esc(REGION_INFO[key.gateArea]?.name ?? key.gateArea)}, donde espera el jefe.`,
        `Primera llave completa: +${key.reward} oro para cada uno.`,
        `Además hay ${spots} lugares secretos con oro o consumibles (parecen hierba y brillan si estás al lado).`,
      ]) + table(['Fragmento', 'Dónde', 'Estado'], key.pieces.map((p) => [
        esc(p.step.charAt(0).toUpperCase() + p.step.slice(1)),
        esc(REGION_INFO[p.area]?.short ?? p.area),
        have.has(p.id) ? '✓' : '—',
      ])));
    }
    add('mapas', 'trampas', 'Regla: Trampas Trasgas', lines([
      `Solo en las áreas con combates de Valderroble. Al empezar cada ronda, una acción tiene trampa: ${TRAP_KINDS.map((k) => TRAP_LABELS[k]).join(', ')} (nunca Defender ni pociones).`,
      `Su botón lleva 🪤. Funciona igual, pero cuesta un ${pct(TRAP_HP_PCT)} de tu vida máxima (nunca te deja a 0).`,
    ]));
    for (const rid of GUIDE_REGION_ORDER.filter((r) => !DISABLED_REGIONS.has(r))) {
      const info = REGION_INFO[rid];
      const hidden = Boolean(info.hidden) && !visited.has(rid);
      const lv = WORLD_LEVELS[rid];
      const src = lv?.parent ?? rid;
      const hub = areaHub(rid);
      const trait = REGION_TRAITS[rid];
      // Phase 13: a hub's boss is listed only on the map where it fights
      const bossMap = BOSS_AREA_BY_HUB[hub];
      const boss = bossMap && bossMap !== rid ? undefined : REGION_BOSSES[src];
      const bossKnown = found.has(`${DISCOVER_BOSS_PREFIX}${src}`);
      const excl = EXCLUSIVE_BY_REGION[hub];
      // Phase 18: an enemy list set in the map editor wins
      const editorEnemies = this.room?.mapEnemies?.[rid];
      const enemyList = editorEnemies
        ? editorEnemies.map((name) => ({ name }))
        : REGION_ENEMIES[rid] ?? (hub === rid && BOSS_AREA_BY_HUB[rid] ? undefined : REGION_ENEMIES[src]);
      const captain = AREA_CAPTAINS[rid];
      const rows: string[] = hidden
        ? ['Mapa oculto. Encuéntralo para verlo.']
        : [
            `<em>${esc(info.subtitle)}</em>`,
            ...(lv ? [`<strong>Nivel:</strong> ${esc(worldLevelLabel(lv.minLv, lv.maxLv, lv.tier))}`] : []),
            ...(trait ? [`<strong>Regla:</strong> ${artHtml(traitArt(rid), '')} ${esc(trait.name)}: ${esc(trait.desc)}`] : []),
            ...(hub === rid && BOSS_AREA_BY_HUB[rid] ? ['Aldea: sin combates. Portales al Bosque, la Mina y la puerta del Campamento.'] : []),
            ...(enemyList ? [`<strong>Enemigos:</strong> ${enemyList.map((e) => esc(e.name)).join(', ')}`] : []),
            ...(captain ? [`<strong>Capitán:</strong> ${esc(captain.name)}`] : []),
            ...(boss ? [`<strong>Jefe:</strong> ${esc(bossKnown ? boss.name : UNKNOWN)}`] : []),
            ...(excl ? [`<strong>Exclusivo:</strong> ${esc(this.itemName(excl, found))}`] : []),
          ];
      add('mapas', `map:${rid}`, hidden ? UNKNOWN : info.name, lines(rows));
    }

    // ---------------- Slot y Taberna
    add('slot', 'slot', 'Slot machine', lines([
      `Tirada: 10 + 2 × nivel oro (nivel 1: ${slotCost(1)}, nivel 10: ${slotCost(10)}).`,
      'Retener: guarda rodillos y vuelve a girar el resto.',
      `Bote compartido: empieza en ${SLOT_BOTE_START} y crece un ${pct(SLOT_BOTE_SHARE)} de cada tirada.`,
      `Tras ${SLOT_PITY_SPINS} tiradas sin premio gordo, el siguiente es seguro.`,
      `Fever: ${SLOT_FEVER_AFTER} tiradas sin premio seguidas dan más Monedas.`,
      'Fichas Doradas: tiradas gratis. Cada jefe da una.',
    ]) + table(['Combinación', 'Premio'], SLOT_PRIZE_TABLE.map((r) => [esc(r.combo), esc(r.prize)])));
    add('slot', 'taberna', 'Taberna', lines([
      `Apuesta y tira 2 dados: ${TAVERN_WIN_MIN}-11 paga x${TAVERN_WIN_MULT}, 12 paga x${TAVERN_JACKPOT_MULT}.`,
      `Máximo ${TAVERN_MAX_PLAYS} tiradas cada ${Math.round(TAVERN_WINDOW_MS / 60000)} minutos.`,
    ]));

    // ---------------- Glosario
    add('glosario', 'glosario', 'Glosario', table(['Término', 'Significado'], [
      ['Racha', 'Aciertos de Suerte seguidos; cada uno multiplica más.'],
      ['Crítico', `Golpe x${CRIT_MULTIPLIER}.`],
      ['Pesado', `Golpe enemigo x${HEAVY_MULT}, avisado en su intención.`],
      ['Punto débil', `Acción que hace +${pct(WEAKNESS_DMG_BONUS)} a ese enemigo.`],
      ['Élite', 'Enemigo dorado con rasgos extra.'],
      ['Recarga', 'Turnos tuyos hasta poder repetir una habilidad.'],
      ['Nivel del mundo', 'Niveles para los que está pensado el mapa.'],
      ['Ficha Dorada', 'Tirada gratis en la slot machine.'],
      ['Bote', 'Premio compartido de la slot machine.'],
      ['Aprendiz', `Jugador ${APRENDIZ_MIN_GAP}+ niveles por detrás.`],
      ['Exclusivo', 'Objeto que solo cae en un mundo.'],
      ['Maldita', 'Objeto fuerte con una pega.'],
    ]));

    return out;
  }

  private render(): void {
    if (!this.open) return;
    if (!this.panelEl) {
      const el = document.createElement('aside');
      el.id = 'guide-panel';
      el.className = 'guide-panel';
      el.setAttribute('aria-label', 'Grimorio');
      document.body.appendChild(el);
      this.panelEl = el;
    }
    this.panelEl.innerHTML = `
      <div class="gb-header">
        <div>
          <div class="modal-kicker">Guía del juego</div>
          <h2 class="modal-title">📖 Grimorio</h2>
        </div>
        <span class="gb-count" id="gb-count"></span>
        <label class="cc-toggle gb-hints"><input type="checkbox" id="gb-hints" ${hintsEnabled() ? 'checked' : ''}/> Pistas</label>
        <button type="button" class="btn btn-sm btn-secondary" id="gb-close">Cerrar</button>
      </div>
      <input id="gb-search" class="input gb-search" type="search" placeholder="Buscar..." />
      <div class="gb-main">
        <nav class="gb-tabs">${TABS.map((t) => `<button type="button" class="gb-tab ${t.id === this.tab ? 'active' : ''}" data-tab="${t.id}">${esc(t.label)}</button>`).join('')}</nav>
        <div class="gb-body" id="gb-body"></div>
      </div>
    `;
    const search = this.panelEl.querySelector<HTMLInputElement>('#gb-search');
    if (search) {
      search.value = this.query;
      search.addEventListener('input', () => {
        this.query = search.value;
        this.renderBody();
      });
      search.addEventListener('keydown', (e) => {
        e.stopPropagation();
        if (e.key === 'Escape') this.hide();
      });
    }
    this.panelEl.querySelector<HTMLInputElement>('#gb-hints')?.addEventListener('change', (e) => {
      setHintsEnabled((e.target as HTMLInputElement).checked);
    });
    this.panelEl.querySelector('#gb-close')?.addEventListener('click', () => this.hide());
    this.panelEl.querySelectorAll<HTMLButtonElement>('.gb-tab').forEach((b) => {
      b.addEventListener('click', () => {
        this.tab = (b.dataset.tab as TabId) ?? 'basico';
        this.query = '';
        if (search) search.value = '';
        this.panelEl?.querySelectorAll('.gb-tab').forEach((x) => x.classList.toggle('active', x === b));
        this.renderBody();
      });
    });
    this.renderBody();
  }

  private renderBody(): void {
    const body = this.panelEl?.querySelector<HTMLElement>('#gb-body');
    if (!body) return;
    const found = this.discovered();
    const countEl = this.panelEl?.querySelector('#gb-count');
    if (countEl) {
      countEl.textContent = `Objetos ${COLLECTION_ITEM_IDS.filter((id) => found.has(id)).length}/${COLLECTION_ITEM_IDS.length}`;
    }
    const all = this.entries();
    const q = this.query.trim().toLowerCase();
    const shown = q ? all.filter((e) => e.search.includes(q)) : all.filter((e) => e.tab === this.tab);
    body.innerHTML = shown.length
      ? shown
          .map(
            (e) => `<section class="gb-entry ${e.id === this.focusId ? 'focus' : ''}" data-entry="${esc(e.id)}">
              <h3>${esc(e.title)}${q ? ` <span class="gb-tabtag">${esc(TABS.find((t) => t.id === e.tab)?.label ?? '')}</span>` : ''}</h3>
              ${e.html}
            </section>`
          )
          .join('')
      : '<div class="gb-note">Nada encontrado.</div>';
    if (this.focusId) {
      const el = body.querySelector<HTMLElement>(`[data-entry="${CSS.escape(this.focusId)}"]`);
      el?.scrollIntoView({ block: 'start' });
      this.focusId = null;
    } else if (!q) {
      body.scrollTop = 0;
    }
  }
}
