// Phase 31: the main story. New chapters and steps are only data in this file.
import { enemyArt } from './art.js';
import { AREA_KEYS, BOSS_KEY_BY_REGION, DISABLED_REGIONS, DUNGEON_FLOORS, REGION_INFO } from './constants.js';
import { FOREST_REQUESTS, VILLAGER_REQUESTS, requestStatus, survivorOf, type SideState } from './sidequests.js';
import type { DialogueLine, MapNpcDef, PublicRoomState } from './types.js';

export type StoryObjective =
  /** Talk to a villager (it always exists: see STORY_NPCS). */
  | { type: 'talk'; npc: string; map: string }
  /** Win this many fights in a map. */
  | { type: 'fight'; map: string; count: number }
  /** Beat the captain that keeps this key piece. */
  | { type: 'captain'; piece: string; map: string }
  /** Find every piece of a hub's key. */
  | { type: 'keys'; hub: string }
  | { type: 'boss'; hub: string; map: string }
  /** Phase 36: the captain or the switches of a floor. */
  | { type: 'floor'; map: string }
  /** Phase 51: help who is trapped on a floor: with that its stairs open. */
  | { type: 'rescue'; map: string }
  /** Phase 51: finish these villager requests. */
  | { type: 'requests'; ids: string[]; map: string }
  /** Somebody of the group carries this item. */
  | { type: 'item'; item: string; map: string }
  /** Find a secret spot (its id in the map editor). */
  | { type: 'secret'; secret: string; map: string }
  | { type: 'reach'; map: string };

export interface StoryStep {
  /** Unique in the whole story and never changed: saves keep it. */
  id: string;
  /** Big text of the quest log. */
  text: string;
  objective: StoryObjective;
  /** What the guide of the chapter says while this is the current step. */
  guide: string;
  /** Besides the EXP of XP_REWARD.mainQuest. For each player. */
  reward?: { gold?: number; item?: string };
  /** Story item (STORY_ITEMS) the group gets when it is done. It takes no place in the bag. */
  gives?: string;
  /** Scene when the step is done. */
  scene?: DialogueLine[];
  /** Phase 51: its requests already pay and tell it: no EXP and no message of its own. */
  quiet?: boolean;
}

export interface StoryChapter {
  id: string;
  number: number;
  title: string;
  teaser: string;
  /** Villager that repeats the next objective. */
  guide: string;
  intro: DialogueLine[];
  steps: StoryStep[];
}

export const STORY_ITEMS: Record<string, { name: string; emoji: string; text: string }> = {
  black_knight_seal: {
    name: 'Sello del Caballero Negro',
    emoji: '🔏',
    text: 'Un sello de hierro negro con un roble partido. Lo llevaba Gruk.',
  },
  escama_del_dragon: {
    name: 'Escama del Dragón',
    emoji: '🐲',
    text: 'El segundo sello del roble viejo. Está caliente y late como un corazón.',
  },
};

/** Villagers the story needs. The map file decides how they are; this one is used when they are not in it. */
export const STORY_NPCS: Record<string, Array<MapNpcDef & { lines: DialogueLine[] }>> = {
  valderroble: [
    { id: 'anciano', name: 'Anciano Bartolomé', pic: 'anciano_bartolome', emoji: '👴', x: 44, y: 26, lines: [{ text: 'Bienvenidos a Valderroble.' }] },
  ],
  'solceniza-3': [
    {
      id: 'garrick',
      name: 'Garrick',
      pic: 'garrick',
      emoji: '🪖',
      x: 40,
      y: 29,
      lines: [{ text: 'Cuarenta años con esta armadura. Ya no brilla, pero aún para una brasa.' }, { text: '¿Aldric? Era el mejor de nosotros.' }],
    },
  ],
};

const elder = (text: string): DialogueLine => ({ speaker: 'Anciano Bartolomé', emoji: '👴', art: { type: 'npcs', id: 'anciano' }, text });
const foreman = (text: string): DialogueLine => ({ speaker: 'Capataz Trasgo', emoji: '👺', art: { type: 'enemies', id: 'capataz_trasgo' }, text });
const gruk = (text: string): DialogueLine => ({ speaker: 'Rey Trasgo Gruk', emoji: '👑', art: { type: 'bosses', id: 'rey_trasgo_gruk' }, text });
const aldric = (text: string): DialogueLine => ({ speaker: 'Caballero Negro', emoji: '🗡️', art: { type: 'npcs', id: 'sir_aldric' }, text });
const garrick = (text: string): DialogueLine => ({ speaker: 'Garrick', emoji: '🪖', art: { type: 'npcs', id: 'garrick' }, text });
const dragon = (text: string): DialogueLine => ({ speaker: 'Dragón de Ceniza', emoji: '🐉', art: enemyArt('Dragón de Ceniza'), text });
const tell = (emoji: string, text: string): DialogueLine => ({ emoji, text });

export const STORY: StoryChapter[] = [
  {
    id: 'cap1',
    number: 1,
    title: 'La Invasión',
    teaser: 'Los trasgos han quemado media aldea. Alguien les paga.',
    guide: 'anciano',
    intro: [
      tell('🔥', 'Hace tres noches los trasgos bajaron del norte y prendieron fuego a Valderroble.'),
      tell('👑', 'Los manda Gruk, un rey de corona torcida. Pero nadie había visto a los trasgos tan bien armados.'),
      tell('👴', 'Dicen que el Anciano Bartolomé sabe algo. Está en la plaza.'),
    ],
    steps: [
      {
        id: 'cap1-anciano',
        text: 'Habla con el Anciano Bartolomé',
        objective: { type: 'talk', npc: 'anciano', map: 'valderroble' },
        guide: 'Acercaos, viajeros.',
        reward: { gold: 30, item: 'potion' },
        scene: [
          elder('¡Por fin alguien con valor! Gruk se llevó a nuestra gente a su campamento, al norte.'),
          elder('La puerta solo se abre con la Llave del Campamento. La rompieron en tres trozos.'),
          elder('Uno está escondido aquí, en la aldea. Los otros los guardan sus dos capitanes.'),
          elder('El Bosque del Roble está al este, pero la guardia ha cerrado el paso. No quieren más desaparecidos.'),
          elder('Ganaos su confianza: Pablito está en la plaza y el Granjero Tomás en su huerto. Echadles una mano.'),
        ],
      },
      {
        id: 'cap1-peticiones',
        text: 'Ayuda a Pablito y al Granjero Tomás',
        objective: { type: 'requests', ids: FOREST_REQUESTS, map: 'valderroble' },
        guide: 'Pablito, en la plaza, y Tomás, en su huerto del suroeste, necesitan ayuda. Después se abrirá el paso al Bosque.',
        quiet: true,
        scene: [
          elder('Pablito no habla de otra cosa, y Tomás tampoco. La guardia os deja pasar al Bosque.'),
          elder('Allí os espera Colmillo Alfa con su manada. Guarda uno de los trozos de la llave.'),
        ],
      },
      {
        id: 'cap1-bosque',
        text: 'Limpia el Bosque y vence a Colmillo Alfa',
        objective: { type: 'captain', piece: 'valderroble:bosque', map: 'valderroble-bosque' },
        guide: 'Colmillo Alfa os espera en el Bosque del Roble, al este. Cuando aúlle, defendeos.',
        reward: { gold: 50 },
        scene: [
          tell('🐺', 'Colmillo Alfa cae. Lleva un collar de hierro negro, forjado por un herrero de verdad.'),
          tell('🌳', 'En el collar hay grabado un roble partido en dos.'),
          tell('🌲', 'Los lobos no llegaron solos al Bosque. Alguien los trajo y los entrenó.'),
        ],
      },
      {
        id: 'cap1-mina',
        text: 'Vence al Capataz Trasgo en la Mina',
        objective: { type: 'captain', piece: 'valderroble:mina', map: 'valderroble-mina' },
        guide: 'Ahora la Mina Abandonada, al oeste. El Capataz hace cavar a los suyos día y noche. ¿Qué buscará?',
        reward: { gold: 50 },
        scene: [
          foreman('¡Basta, basta! Yo solo cavo. El caballero quiere llegar a las raíces del roble viejo.'),
          foreman('Dice que debajo hay algo sellado. Algo que era suyo por derecho.'),
          tell('⛏️', 'El túnel que cavaban va directo hacia la aldea.'),
        ],
      },
      {
        id: 'cap1-llave',
        text: 'Reúne los 3 fragmentos de la llave',
        objective: { type: 'keys', hub: 'valderroble' },
        guide: 'Falta el trozo de la aldea. Buscad donde la hierba brilla.',
        reward: { item: 'potion' },
      },
      {
        id: 'cap1-gruk',
        text: 'Vence al Rey Trasgo Gruk',
        objective: { type: 'boss', hub: 'valderroble', map: 'valderroble-campamento' },
        guide: 'Tenéis la llave entera. Cruzad la puerta del norte y acabad con Gruk.',
        reward: { gold: 100 },
        gives: 'black_knight_seal',
        scene: [
          gruk('¡No! Gruk tenía un trato... El caballero prometió una corona de verdad...'),
          tell('🔏', 'De la mano de Gruk cae un sello de hierro negro: un roble partido en dos.'),
          tell('🏕️', 'Los trasgos huyen y los prisioneros son libres. Bartolomé tiene que ver ese sello.'),
        ],
      },
      {
        id: 'cap1-sello',
        text: 'Enseña el sello al Anciano Bartolomé',
        objective: { type: 'talk', npc: 'anciano', map: 'valderroble' },
        guide: '¿Qué traéis ahí?',
        reward: { gold: 100, item: 'elixir' },
        scene: [
          elder('Nuestra gente ha vuelto a casa. No sé cómo... Espera. Ese sello...'),
          elder('Conozco ese roble. Era el escudo de Sir Aldric, el campeón de Valderroble.'),
          elder('Hace veinte años juró proteger lo que duerme bajo el roble. Una noche se marchó, y lo dimos por muerto.'),
          elder('Y hoy vuelve de negro, a por ese mismo sello. Os ha avisado para que no lo sigáis: por algo será.'),
          elder('Partió hacia Solceniza, a las forjas. Hay que seguirlo.'),
        ],
      },
      {
        id: 'cap1-solceniza',
        text: 'Sigue a Sir Aldric hasta Solceniza',
        objective: { type: 'reach', map: 'solceniza' },
        guide: 'Aldric fue hacia Solceniza. En cuanto se abra el camino, seguidlo. Hasta entonces, descansad.',
      },
    ],
  },
  {
    id: 'cap2',
    number: 2,
    title: 'Ceniza y Traición',
    teaser: 'Bajo las dunas arde un pueblo entero. Alguien le echó la culpa a un héroe.',
    guide: 'garrick',
    intro: [
      tell('🌋', 'Las escaleras de Solceniza bajan hacia un calor que muerde la piel.'),
      tell('🔥', 'Aquí hubo un pueblo. Quedan puertas quemadas, forjas frías y soldados que aún arden.'),
      tell('👣', 'Hay huellas de botas negras en la ceniza. Aldric ha pasado por aquí.'),
      tell('🦂', 'La escalera del primer piso está cerrada. Su llave la guarda el Rey Escorpión.'),
    ],
    steps: [
      {
        id: 'cap2-piso1',
        text: 'Consigue la Llave del Piso 1: vence al Rey Escorpión',
        objective: { type: 'floor', map: 'solceniza' },
        guide: 'El Rey Escorpión guarda la llave del primer piso. Rompedle la coraza antes de que pique.',
        reward: { gold: 80, item: 'agua_fresca' },
        scene: [
          tell('🦂', 'El Rey Escorpión cae. La llave estaba clavada en su espalda, como si alguien la hubiera escondido ahí.'),
          tell('👑', 'En la llave hay un sello: una corona. La corona del rey Alberico.'),
        ],
      },
      {
        id: 'cap2-rescate1',
        text: 'Rescata a Nuria en el Piso 1',
        objective: { type: 'rescue', map: 'solceniza' },
        guide: 'En este piso hay alguien atrapado: buscad al sur, detrás de la lava.',
        quiet: true,
      },
      {
        id: 'cap2-piso2',
        text: 'Activa los interruptores del Piso 2',
        objective: { type: 'floor', map: 'solceniza-2' },
        guide: 'En el segundo piso no hay llave: hay que activar todos los interruptores.',
        reward: { gold: 60 },
        scene: [
          tell('🕹️', 'El mecanismo gira. Por las rendijas de la escalera sube olor a sopa.'),
          tell('🏕️', 'Ahí abajo todavía vive alguien.'),
        ],
      },
      {
        id: 'cap2-rescate2',
        text: 'Rescata a Mateo en el Piso 2',
        objective: { type: 'rescue', map: 'solceniza-2' },
        guide: 'Oí golpes bajo un derrumbe del Piso 2, al suroeste.',
        quiet: true,
      },
      {
        id: 'cap2-garrick',
        text: 'Encuentra el campamento del Piso 3 y habla con Garrick',
        objective: { type: 'talk', npc: 'garrick', map: 'solceniza-3' },
        guide: 'Pasad, pasad. Aquí la roca está fría.',
        reward: { gold: 60, item: 'agua_fresca' },
        scene: [
          garrick('Alto... No sois soldados del rey. Bien. Sentaos junto al agua.'),
          garrick('Me llamo Garrick. Serví en el ejército. Hace mucho.'),
          tell('🔏', 'Le enseñáis el sello de hierro negro. Garrick se queda mirando el roble partido.'),
          garrick('Aldric... Era el mejor de nosotros.'),
          tell('🤐', 'Le preguntáis qué pasó aquí. Garrick baja la mirada y no dice nada más.'),
        ],
      },
      {
        id: 'cap2-piso3',
        text: 'Consigue la Llave del Piso 3: vence al Capitán Brand',
        objective: { type: 'floor', map: 'solceniza-3' },
        guide: 'Brand era mi capitán, y amigo de Aldric. Ahora solo es fuego. Dadle descanso.',
        reward: { gold: 90 },
        scene: [
          tell('🔥', 'La armadura de Brand se apaga. Por fin puede descansar.'),
          tell('📜', 'Entre sus manos queda una orden quemada. Solo se lee: «...que no quede nadie. Y que parezca obra de Aldric».'),
        ],
      },
      {
        id: 'cap2-rescate3',
        text: 'Rescata a Clara en el Piso 3',
        objective: { type: 'rescue', map: 'solceniza-3' },
        guide: 'Clara, la enfermera, no volvió de la sala del sur de este piso. Id a por ella.',
        quiet: true,
      },
      {
        id: 'cap2-piso4',
        text: 'Activa los interruptores del Piso 4',
        objective: { type: 'floor', map: 'solceniza-4' },
        guide: 'Más abajo hay otros interruptores. Llevad agua: ahí el calor no perdona.',
        reward: { gold: 70, item: 'agua_fresca' },
        scene: [tell('🐉', 'Los braseros rugen y el suelo tiembla. Algo muy grande respira debajo.')],
      },
      {
        id: 'cap2-rescate4',
        text: 'Rescata a Fermín en el Piso 4',
        objective: { type: 'rescue', map: 'solceniza-4' },
        guide: 'Fermín, el armero, está encadenado en la forja del Piso 4.',
        quiet: true,
      },
      {
        id: 'cap2-piso5',
        text: 'Consigue la Llave del Piso 5: vence a la Matriarca Salamandra',
        objective: { type: 'floor', map: 'solceniza-5' },
        guide: 'La Matriarca llama al fuego cada ronda. Si os marca, defendeos.',
        reward: { gold: 100 },
        scene: [
          tell('🦎', 'La Matriarca cae y sus crías huyen hacia la oscuridad.'),
          tell('🐉', 'Solo queda una escalera. Debajo no hay ruido de guerra, solo una respiración cansada.'),
        ],
      },
      {
        id: 'cap2-rescate5',
        text: 'Rescata a Inés en el Piso 5',
        objective: { type: 'rescue', map: 'solceniza-5' },
        guide: 'Tienen a Inés en la sala de los huevos del Piso 5.',
        quiet: true,
      },
      {
        id: 'cap2-camara',
        text: 'Entra en la Cámara del Dragón',
        objective: { type: 'reach', map: 'solceniza-dragon' },
        guide: 'El dragón está debajo del quinto piso. No creáis todo lo que cuentan de él.',
        scene: [
          dragon('Más pasos. Más espadas. ¿También a vosotros os manda el rey?'),
          dragon('Hace años vino otro, con un ejército detrás. Sir Aldric. Me venció.'),
          dragon('Tenía la espada en mi garganta cuando vio lo que guardo: uno de los sellos del roble viejo.'),
          dragon('Y bajó la espada. Fue el único hombre que me perdonó la vida.'),
          dragon('No os daré el sello por las buenas. Demostrad que podéis protegerlo.'),
        ],
      },
      {
        id: 'cap2-dragon',
        text: 'Vence al Dragón de Ceniza',
        objective: { type: 'boss', hub: 'solceniza', map: 'solceniza-dragon' },
        guide: 'Primero sus alas, luego el suelo, luego el calor. El dragón pelea en tres tiempos.',
        reward: { gold: 200, item: 'elixir' },
        gives: 'escama_del_dragon',
        scene: [
          dragon('Basta. Peleáis como él. Merecéis saber la verdad.'),
          dragon('El rey Alberico quería el poder del sello y ordenó matarme. Aldric se negó.'),
          dragon('Esa misma noche los hombres del rey quemaron el pueblo de Solceniza. Y culparon a Aldric.'),
          dragon('Le quitaron el título y lo echaron del reino. Vosotros lo llamáis Caballero Negro.'),
          dragon('Ahora quiere los sellos para vengarse de la corona... y yo ya no tengo fuerzas para detenerle.'),
          tell('🐲', 'El dragón se arranca una escama. Está caliente y late como un corazón.'),
          dragon('Este es el segundo sello. El siguiente duerme en el Pantano de Bruma. Llegad antes que él.'),
        ],
      },
      {
        id: 'cap2-pantano',
        text: 'Busca el siguiente sello en el Pantano de Bruma',
        objective: { type: 'reach', map: 'pantano-bruma' },
        guide: 'Así que el dragón os lo ha contado. Debí decirlo yo hace años... Id al Pantano en cuanto se abra el camino.',
      },
    ],
  },
];

/** Every step of the story, to check saved ids. */
export const STORY_STEP_IDS: ReadonlySet<string> = new Set(STORY.flatMap((c) => c.steps.map((s) => s.id)));

/** Phase 31: progress of a room (saved with it). */
export interface StoryState {
  /** Chapters whose title card was shown. */
  started: string[];
  /** Ids of the steps done. */
  done: string[];
  /** Fights won for the current step (objective "fight"). */
  fights: number;
  /** Phase 45: cutscenes already played (ids of CUTSCENES). */
  seen?: string[];
}

export interface StoryNow {
  chapter: StoryChapter;
  step: StoryStep;
  /** Next thing to do, in one line. */
  line: string;
  /** Map where that is. */
  map: string;
  /** Its world is not open yet. */
  locked: boolean;
}

type StoryRoom = Pick<PublicRoomState, 'keyPieces'> & { story?: StoryState; side?: SideState; players?: Array<{ inventory?: Record<string, number> }> };

export const mapLabel = (id: string): string => REGION_INFO[id]?.name ?? id;

/** The current step, or null when the whole story written so far is done. */
export function storyNow(room: StoryRoom): StoryNow | null {
  const done = room.story?.done ?? [];
  const chapter = STORY.find((c) => c.steps.some((s) => !done.includes(s.id)));
  const step = chapter?.steps.find((s) => !done.includes(s.id));
  if (!chapter || !step) return null;
  const o = step.objective;
  const now = (line: string, map: string, locked = false): StoryNow => ({ chapter, step, line, map, locked });
  switch (o.type) {
    case 'keys': {
      const key = AREA_KEYS[o.hub];
      const have = room.keyPieces ?? [];
      const next = key.pieces.find((p) => !have.includes(p.id));
      const got = key.pieces.filter((p) => have.includes(p.id)).length;
      return now(`Fragmentos ${got}/${key.pieces.length}${next ? `: ${next.step}` : ''}`, next?.area ?? o.hub);
    }
    case 'fight':
      return now(`${step.text} (${Math.min(o.count, room.story?.fights ?? 0)}/${o.count})`, o.map);
    case 'reach': {
      const locked = DISABLED_REGIONS.has(o.map);
      return now(locked ? `${step.text}. Próximamente` : step.text, o.map, locked);
    }
    case 'requests': {
      const next = requestsLeft(room, o.ids)[0];
      const status = next && requestStatus(next, { side: room.side, players: room.players ?? [] });
      const what = !next ? '' : status === 'new' ? `: habla con ${GIVER_NAMES[next.giver] ?? 'quien tiene ❗'}` : status === 'ready' ? `: vuelve con ${GIVER_NAMES[next.giver] ?? 'quien tiene ❗'}` : `: ${next.title}`;
      return now(`${step.text} (${o.ids.length - requestsLeft(room, o.ids).length}/${o.ids.length})${what}`, o.map);
    }
    case 'rescue': {
      const who = survivorOf(o.map);
      return now(who ? `${step.text}: ${who.hint}` : step.text, o.map);
    }
    default:
      return now(step.text, o.map);
  }
}

const GIVER_NAMES: Record<string, string> = { nino: 'Pablito', granjero: 'el Granjero Tomás' };

/** Phase 51: the requests of a step that are not done yet. */
export function requestsLeft(room: { side?: Pick<SideState, 'done'> }, ids: string[]): typeof VILLAGER_REQUESTS {
  return ids.filter((id) => !room.side?.done.includes(id)).flatMap((id) => VILLAGER_REQUESTS.filter((q) => q.id === id));
}

/** Phase 51: the way from the Aldea to the Bosque: closed until the elder and two neighbours trust the group. Null when open. */
export function forestLock(room: { story?: Pick<StoryState, 'done'>; side?: Pick<SideState, 'done'>; visitedRegions?: string[] }): string | null {
  const done = room.story?.done ?? [];
  // Rooms from before this rule that were already there keep the way open
  if (done.includes('cap1-peticiones') || room.visitedRegions?.includes('valderroble-bosque')) return null;
  if (!done.includes('cap1-anciano')) return 'Habla antes con el Anciano Bartolomé, en la plaza';
  const left = requestsLeft(room, FOREST_REQUESTS);
  return left.length ? `Falta ayudar ${left.map((q) => `a ${GIVER_NAMES[q.giver]}`.replace(/^a el /, 'al ')).join(' y ')}` : null;
}

/** What a room has that decides if a step is done. */
export interface StoryFacts {
  story: StoryState;
  keyPieces: string[];
  bossKeys: string[];
  /** Phase 51: floors whose captain or switches are done, and requests finished. */
  floorsBeaten: string[];
  sideDone: string[];
  /** Floors with their stairs open, and the dragon's chamber once it is beaten. */
  openStairs: string[];
  secretSpotsFound: string[];
  visitedRegions: string[];
  hasItem: (itemId: string) => boolean;
}

/** Talking is not here: it happens in the conversation itself. */
export function storyStepDone(step: StoryStep, f: StoryFacts): boolean {
  const o = step.objective;
  switch (o.type) {
    case 'talk':
      return false;
    case 'fight':
      return f.story.fights >= o.count;
    case 'captain':
      return f.keyPieces.includes(o.piece);
    case 'keys':
      return AREA_KEYS[o.hub].pieces.every((p) => f.keyPieces.includes(p.id));
    case 'boss':
      // The dungeon is newer than some saves that already have its key
      return DUNGEON_FLOORS[o.map] ? f.openStairs.includes(o.map) : f.bossKeys.includes(BOSS_KEY_BY_REGION[o.hub]?.id ?? '');
    case 'requests':
      return f.visitedRegions.includes('valderroble-bosque') || o.ids.every((id) => f.sideDone.includes(id));
    case 'floor':
      return f.floorsBeaten.includes(o.map) || floorPassed(o.map, f);
    case 'rescue':
      return f.sideDone.includes(survivorOf(o.map)?.id ?? '') || floorPassed(o.map, f);
    case 'item':
      return f.hasItem(o.item);
    case 'secret':
      return f.secretSpotsFound.includes(o.secret);
    case 'reach':
      return !DISABLED_REGIONS.has(o.map) && f.visitedRegions.includes(o.map);
  }
}

/** The stairs of a floor are open, or the group is already further down (older saves). */
function floorPassed(map: string, f: StoryFacts): boolean {
  const floors = Object.keys(DUNGEON_FLOORS);
  return f.openStairs.includes(map) || floors.slice(floors.indexOf(map) + 1).some((id) => f.visitedRegions.includes(id));
}

/** Phase 51: quiet steps added before others that this room already finished: they count as done. */
export function skippedSteps(done: string[]): string[] {
  const steps = STORY.flatMap((c) => c.steps);
  const last = steps.reduce((at, s, i) => (done.includes(s.id) ? i : at), -1);
  return steps.filter((s, i) => i < last && s.quiet && !done.includes(s.id)).map((s) => s.id);
}

/** Story items the group has: the ones of the steps done. */
export function storyItems(story: StoryState | undefined): string[] {
  const done = story?.done ?? [];
  return STORY.flatMap((c) => c.steps).filter((s) => s.gives && done.includes(s.id)).map((s) => s.gives!);
}

/** Villagers of this map with a mark over their head. */
export function markedNpcs(room: StoryRoom & { regionId: string }): string[] {
  const o = storyNow(room)?.step.objective;
  return o?.type === 'talk' && o.map === room.regionId ? [o.npc] : [];
}

/** Phase 31: things of the story shown to everybody, in this order. */
export type StoryBeat =
  | { kind: 'chapter'; number: number; title: string; teaser: string }
  | { kind: 'scene'; lines: DialogueLine[] }
  /** Phase 45: a scene played on the map (id of CUTSCENES). */
  | { kind: 'cutscene'; id: string }
  /** What each player got (playerId -> text). `side`: not a step of the main story. */
  | { kind: 'done'; text: string; gains: Record<string, string>; side?: boolean };

/** Phase 45: somebody walks in, talks and vanishes in black smoke, while the group stands still. */
export interface Cutscene {
  id: string;
  /** It plays while this is the current step of the story, once per room. */
  step: string;
  map: string;
  /** Squares where a player starts it. */
  zone: { x: number; y: number; w: number; h: number };
  actor: { pic: string; name: string; from: { x: number; y: number }; to: { x: number; y: number } };
  lines: DialogueLine[];
  /** Said when the actor is gone. */
  after: DialogueLine[];
}

export const CUTSCENES: Cutscene[] = [
  {
    id: 'aldric-aldea',
    step: 'cap1-sello',
    map: 'valderroble',
    zone: { x: 30, y: 23, w: 21, h: 14 },
    actor: { pic: 'sir_aldric', name: 'Caballero Negro', from: { x: 40, y: 13 }, to: { x: 40, y: 21 } },
    lines: [
      aldric('Así que habéis acabado con Gruk. Agradecedle sus servicios: ya no los necesito.'),
      aldric('Ese sello que lleváis es mío. El del roble viejo también. Me pertenece por derecho.'),
      aldric('Me voy a Solceniza, a por el segundo. No me sigáis.'),
      aldric('Quien me siga arderá con ella.'),
    ],
    after: [elder('Ese emblema... era nuestro campeón.')],
  },
];

/** Phase 35: the first chapter is finished but for its last step, the trip to Solceniza: the way there opens. */
export function chapter1Done(room: { story?: Pick<StoryState, 'done'> }): boolean {
  const done = room.story?.done ?? [];
  return STORY[0].steps.every((s) => s.objective.type === 'reach' || done.includes(s.id));
}
