// Phase 32: side quests, shared by the room: villager requests, hunts and collectibles.
// New ones are only data in this file (the squares of the collectibles can be moved in the map editor).
import { ITEMS_BY_ID, type EnemyRole } from './constants.js';
import { MATERIALS, type MaterialId, type Materials } from './crafting.js';
import type { DialogueLine, EnemySpecial, EnemyTellKind, MapCollectibleDef, MapNpcDef } from './types.js';

export interface SideReward {
  gold: number;
  /** Item id for each player. */
  item?: string;
  /** Phase 51: materials for each player. */
  mats?: Materials;
}

/** A thing on the ground: its picture is art type "items". */
export interface SideThing {
  art: string;
  emoji: string;
  name: string;
}

export type RequestGoal =
  /** Beat this many of an enemy, in any map. */
  | { type: 'kill'; enemy: string; count: number }
  /** Whoever carries the item gives it to the villager. */
  | { type: 'bring'; item: string }
  /** Something lost on a square, only there while the request is open. */
  | { type: 'find'; thing: SideThing; map: string; x: number; y: number }
  /** The request ends talking to this villager. */
  | { type: 'talk'; npc: string; name: string; map: string }
  /** Phase 51: beat the group of `spawn`. It ends right after the fight, with no need to go back. */
  | { type: 'guards'; name: string };

/** Phase 51: visible enemies that are only there while the request is open. As many as the party needs will fight. */
export interface QuestSpawn {
  x: number;
  y: number;
  enemies: [string, string, string];
}

export interface VillagerRequest {
  /** Unique in this whole file and never changed: saves keep it. */
  id: string;
  title: string;
  /** Villager id and its map. */
  giver: string;
  map: string;
  goal: RequestGoal;
  /** Text of the quest log. */
  text: string;
  /** What the villager says to ask, while it waits, and at the end (said by the one of "talk"). */
  ask: string[];
  waiting: string;
  thanks: string[];
  /** Besides the EXP of XP_REWARD.request. For each player. */
  reward: SideReward;
  /** Phase 51: on the map of the giver. */
  spawn?: QuestSpawn[];
  /** Phase 51: another request that must be done before this one is offered. */
  needs?: string;
}

export interface HuntDef {
  id: string;
  name: string;
  emoji: string;
  map: string;
  /** Map of the board with its poster. */
  board: string;
  /** Lines of the poster on the board. */
  poster: string;
  /** Its home: it walks a short route around here. */
  x: number;
  y: number;
  role: EnemyRole;
  initiativeMod: number;
  special: EnemySpecial;
  tell: EnemyTellKind;
  /** Over a normal enemy of its role (it is always an elite too). */
  hpMult: number;
  dmgMult: number;
  /** Who comes with it in a group of 2 or more. */
  friends: [string, string];
  /** Besides XP_REWARD.hunt and a skill scroll. */
  reward: SideReward;
}

export interface CollectibleSet {
  id: string;
  /** Plural, for the counter. */
  name: string;
  thing: SideThing;
  /** Where to look, in the quest log. */
  hint: string;
  /** Besides XP_REWARD.collectibleSet. */
  reward: SideReward;
  /** Used while the map file has no "collectibles" section. */
  spots: MapCollectibleDef[];
}

/** Phase 51: somebody trapped on a floor of Solceniza. Its stairs stay closed until the group helps. */
export interface Survivor {
  /** Id of its request. */
  id: string;
  name: string;
  pic: string;
  emoji: string;
  floor: string;
  /** Where it is trapped, and its place in the camp of the third floor. */
  x: number;
  y: number;
  camp: { x: number; y: number };
  /** Where to look, for the quest log. */
  hint: string;
  goal: RequestGoal;
  spawn?: QuestSpawn[];
  text: string;
  ask: string[];
  waiting: string;
  thanks: string[];
  reward: SideReward;
  /** What it says in the camp. */
  campLines: string[];
}

export const CAMP_MAP = 'solceniza-3';

export const SURVIVORS: Survivor[] = [
  {
    id: 'rescate-nuria',
    name: 'Nuria la aguadora',
    pic: 'superviviente_solc',
    emoji: '🧕',
    floor: 'solceniza',
    x: 23,
    y: 34,
    camp: { x: 33, y: 35 },
    hint: 'en una cueva del sur, detrás de la lava',
    goal: { type: 'guards', name: 'las bestias que la acorralan' },
    spawn: [{ x: 26, y: 34, enemies: ['Escorpión de Ceniza', 'Diablillo de Brasa', 'Salamandra Ígnea'] }],
    text: 'Vence a las bestias que acorralan a Nuria.',
    ask: ['¡Aquí! Crucé la lava huyendo y ahora no puedo volver.', '¡Cuidado, han olido el agua! ¡Detrás de vosotros!'],
    waiting: 'Siguen ahí. Mientras ronden, no me atrevo a salir.',
    thanks: ['¡Se acabó! Llevaba dos días sin moverme.', 'Yo daba de beber al ejército de Sir Aldric. Él siempre bebía el último.', 'He quitado la tranca de la escalera. Os espero en el campamento de abajo.'],
    reward: { gold: 30, item: 'agua_fresca' },
    campLines: ['Mil hombres y una sola aguadora. Y Aldric se sabía mi nombre.', 'La noche del fuego mandó abrir los pozos del ejército para el pueblo. El rey lo llamó traición.'],
  },
  {
    id: 'rescate-mateo',
    name: 'Mateo el zapador',
    pic: 'herido_solc',
    emoji: '🤕',
    floor: 'solceniza-2',
    x: 10,
    y: 53,
    camp: { x: 45, y: 35 },
    hint: 'bajo un derrumbe, al final de la galería del suroeste',
    goal: { type: 'find', thing: { art: 'lost_crowbar', emoji: '🔧', name: 'Barra de hierro' }, map: 'solceniza-2', x: 16, y: 26 },
    text: 'Busca una barra de hierro en la cueva del oeste para levantar las rocas.',
    ask: ['Quietos, que el techo aún cruje. Tengo la pierna bajo las rocas.', 'Dejé mi barra de hierro en la cueva grande, al norte de esta galería. Con ella me sacáis.'],
    waiting: 'La barra está en la cueva grande del oeste. Yo de aquí no me muevo, qué remedio.',
    thanks: ['¡Arriba! Eso es... ¡Libre!', 'Abrí estas galerías para el ejército de Aldric. Nos pagaba él cuando el rey se olvidaba.', 'El derrumbe trababa la escalera. Ya no. Voy bajando, a mi paso.'],
    reward: { gold: 30, mats: { obsidiana: 1 } },
    campLines: ['Aldric nos hizo cavar una salida para la gente del pueblo. Nadie nos dijo de qué tendrían que huir.', 'La noche del fuego la encontré tapiada. Con piedra del rey.'],
  },
  {
    id: 'rescate-clara',
    name: 'Clara la enfermera',
    pic: 'clara_enfermera',
    emoji: '👩',
    floor: 'solceniza-3',
    x: 33,
    y: 54,
    camp: { x: 47, y: 22 },
    hint: 'en la sala del sur, lejos del campamento',
    goal: { type: 'bring', item: 'agua_fresca' },
    text: 'Lleva Agua fresca a Clara. El mercader del campamento la vende.',
    ask: ['No... no os acerquéis tanto, me falta el aire. El calor no me deja andar.', 'Agua fresca. Con un trago podría levantarme.'],
    waiting: 'Agua fresca, por favor. El mercader del campamento tiene.',
    thanks: ['Ah... Gracias. Creí que me quedaba aquí.', 'Curé a los hombres de Aldric tres inviernos. Nunca dejó atrás a un herido.', 'La llave de la reja la tenía yo. La escalera es vuestra.'],
    reward: { gold: 50 },
    campLines: ['Tras la batalla del dragón, Aldric me pidió vendas. No eran para él: eran para el dragón.', 'Ahí entendí que ese hombre no iba a obedecer la siguiente orden.'],
  },
  {
    id: 'rescate-fermin',
    name: 'Fermín el armero',
    pic: 'fermin_armero',
    emoji: '👨',
    floor: 'solceniza-4',
    x: 50,
    y: 25,
    camp: { x: 31, y: 32 },
    hint: 'encadenado en la forja, en su rincón noreste',
    goal: { type: 'guards', name: 'sus carceleros' },
    spawn: [{ x: 46, y: 26, enemies: ['Gólem de Magma', 'Sacerdotisa de la Llama', 'Diablillo de Brasa'] }],
    text: 'Vence a los carceleros de Fermín en la forja.',
    ask: ['¡Chist! Me tienen forjando para ellos. Si paro, me queman.', 'Tarde. Ya os han visto. ¡En guardia!'],
    waiting: 'Mis carceleros siguen en la forja. Acabad con ellos y me suelto.',
    thanks: ['¡Por fin, silencio! Dadme eso, que rompo la cadena yo mismo.', 'Yo forjé la espada de Aldric. La devolvió la noche del incendio: no quería el escudo del rey en ella.', 'La escalera ya no tiene cerrojo. Era mío, por cierto.'],
    reward: { gold: 40, mats: { nucleo: 1 } },
    campLines: ['El rey me encargó mil antorchas la semana antes del incendio. Mil. No hice preguntas, y así me va.', 'En la forja guardé algo bueno. En el pasillo del norte, al este, hay un caballero caído junto a una pared que suena a hueco.'],
  },
  {
    id: 'rescate-ines',
    name: 'Inés la mensajera',
    pic: 'ines_mensajera',
    emoji: '👵',
    floor: 'solceniza-5',
    x: 66,
    y: 28,
    camp: { x: 38, y: 38 },
    hint: 'en la sala de los huevos, al este',
    goal: { type: 'find', thing: { art: 'lost_shackle_key', emoji: '🗝️', name: 'Llave de los grilletes' }, map: 'solceniza-5', x: 57, y: 44 },
    text: 'Busca la llave de los grilletes de Inés en el pasillo del sur.',
    ask: ['Otra vez soldados... No, vosotros no lleváis corona. Mirad: grilletes.', 'El que me los puso huyó por el pasillo de abajo. Se le cayó la llave, la oí rodar.'],
    waiting: 'La llave rodó por el pasillo del sur. Sin ella no hay nada que hacer.',
    thanks: ['¡Clic! El sonido más bonito del mundo.', 'Yo llevé la última carta de Aldric al rey. Pedía clemencia para el pueblo. Me encerraron por entregarla.', 'Contadlo cuando salgáis. La última escalera está abierta.'],
    reward: { gold: 60, item: 'elixir' },
    campLines: ['La carta decía: «Si hay que culpar a alguien, que sea a mí». Y eso hicieron.', 'El rey Alberico la leyó, sonrió y la echó al fuego.'],
  },
];
/** Ids of a survivor as a villager: trapped on its floor, and safe in the camp. */
export const trappedNpc = (s: Survivor): string => `preso-${s.id.slice('rescate-'.length)}`;
export const campNpc = (s: Survivor): string => `libre-${s.id.slice('rescate-'.length)}`;
export const survivorOf = (map: string): Survivor | undefined => SURVIVORS.find((s) => s.floor === map);
const freed = (name: string): string => campNpc(SURVIVORS.find((s) => s.name.startsWith(name))!);

export const VILLAGER_REQUESTS: VillagerRequest[] = [
  // Phase 51: with the one of Pablito, what opens the way to the Bosque
  {
    id: 'pet-huerto',
    title: 'Trasgos en el huerto',
    giver: 'granjero',
    map: 'valderroble',
    goal: { type: 'kill', enemy: 'Trasgo Saqueador', count: 2 },
    spawn: [
      { x: 29, y: 48, enemies: ['Trasgo Saqueador', 'Trasgo Saqueador', 'Trasgo Saqueador'] },
      { x: 30, y: 55, enemies: ['Trasgo Saqueador', 'Trasgo Saqueador', 'Trasgo Saqueador'] },
    ],
    text: 'Vence a 2 Trasgos Saqueadores junto al huerto de Tomás, al suroeste de la aldea.',
    ask: ['¡Mirad, al borde del huerto! Trasgos, comiéndose lo que queda.', 'Son 2. Echadlos y podré volver a dormir. Yo os miro desde aquí.'],
    waiting: 'Siguen ahí, al este del huerto. ¡Y con mis calabazas!',
    thanks: ['¡Así se hace! No volverán en una temporada.', 'Le diré al Anciano que sabéis pelear. Tomad.'],
    reward: { gold: 30 },
  },
  {
    id: 'pet-calabazas',
    title: 'Lobos en el huerto',
    giver: 'granjero',
    map: 'valderroble',
    goal: { type: 'kill', enemy: 'Lobo Huargo', count: 5 },
    text: 'Vence a 5 Lobos Huargo. Rondan por el Bosque del Roble.',
    ask: ['Primero los trasgos, y ahora los lobos. Esta mañana faltaban dos gallinas.', 'Si vencéis a 5 Lobos Huargo, la manada se lo pensará. ¿Me ayudáis?'],
    waiting: 'Aún los oigo aullar de noche. Volved cuando caigan 5.',
    thanks: ['¡Anoche dormí de un tirón! Ni un aullido.', 'Tomad. Lo guardaba para comprar otra valla.'],
    reward: { gold: 50, item: 'potion' },
  },
  {
    id: 'pet-peonza',
    title: 'La peonza de Pablito',
    giver: 'nino',
    map: 'valderroble',
    goal: { type: 'find', thing: { art: 'lost_top', emoji: '🪀', name: 'Peonza de Pablito' }, map: 'valderroble', x: 13, y: 37 },
    text: 'Busca la peonza al oeste de la aldea, al sur del camino de la Mina.',
    ask: ['¡Eh! Se me cayó la peonza cuando huíamos de los trasgos.', 'Fue al oeste, al sur del camino de la Mina. Me la hizo mi padre...'],
    waiting: '¿La habéis visto? Es roja, con una raya blanca.',
    thanks: ['¡Mi peonza! ¡Y aún gira!', 'Esto es todo lo que tengo ahorrado. Para vosotros.'],
    reward: { gold: 40 },
  },
  {
    id: 'pet-bomba',
    title: 'Un plan para la puerta',
    giver: 'guardia',
    map: 'valderroble',
    goal: { type: 'bring', item: 'bomb' },
    text: 'Lleva una Bomba a la Guardia Marta. El mercader las vende.',
    ask: ['Si Gruk vuelve a salir, quiero recibirlo con algo que haga ruido.', 'Traedme una Bomba. El mercader de la plaza tiene.'],
    waiting: 'Sigo esperando esa Bomba. Que me la dé quien la lleve.',
    thanks: ['Perfecta. La enterraré justo delante de la puerta.', 'El pueblo os paga el gasto, y algo más.'],
    reward: { gold: 70, item: 'potion' },
  },
  {
    id: 'pet-hermano',
    title: 'Noticias para Rosa',
    giver: 'aldeana',
    map: 'valderroble',
    goal: { type: 'talk', npc: 'lenador', name: 'Leñador Iván', map: 'valderroble-bosque' },
    text: 'Pregunta por Rosa al Leñador Iván, en el Bosque del Roble.',
    ask: ['Mi hermano Iván estaba en el Bosque cuando llegaron los trasgos.', 'Es leñador. Si lo encontráis, decidle que estoy viva.'],
    waiting: '¿Habéis encontrado a mi hermano Iván? Es leñador, en el Bosque.',
    thanks: ['¿Rosa está viva? ¡Gracias al roble!', 'Decidle que volveré en cuanto el camino sea seguro. Y tomad, por las molestias.'],
    reward: { gold: 40, item: 'potion' },
  },
  {
    id: 'pet-hacha',
    title: 'El hacha del leñador',
    giver: 'lenador',
    map: 'valderroble-bosque',
    goal: { type: 'find', thing: { art: 'lost_axe', emoji: '🪓', name: 'Hacha de Iván' }, map: 'valderroble-bosque', x: 36, y: 52 },
    text: 'Busca el hacha de Iván en el claro del sur del Bosque.',
    ask: ['Solté el hacha para correr más. Sin ella no soy nadie.', 'Se quedó en el claro del sur. Cuidado, hay arqueros en el sendero.'],
    waiting: 'Mi hacha sigue en el claro del sur. No me atrevo a ir solo.',
    thanks: ['¡Mi vieja amiga! Y sin una mella.', 'Con esto vuelvo a trabajar. Tomad vuestra parte.'],
    reward: { gold: 60 },
  },
  {
    id: 'pet-mina',
    title: 'Devolvednos la mina',
    giver: 'minero',
    map: 'valderroble-mina',
    goal: { type: 'kill', enemy: 'Trasgo Minero', count: 5 },
    text: 'Vence a 5 Trasgos Mineros en la Mina Abandonada.',
    ask: ['Esos trasgos cavan sin poner ni una viga. ¡Nos van a hundir la aldea!', 'Echad a 5 Trasgos Mineros y los demás soltarán el pico.'],
    waiting: 'Todavía oigo sus picos. Faltan mineros por echar.',
    thanks: ['¡Escuchad! Nada. Qué maravilla.', 'Quedaos esto. Lo saqué yo de la veta buena, antes de todo esto.'],
    reward: { gold: 60, item: 'bomb' },
  },
  // Phase 51: the survivors of Solceniza, and what the camp asks for
  ...SURVIVORS.map(
    (s): VillagerRequest => ({
      id: s.id,
      title: `Rescate: ${s.name}`,
      giver: trappedNpc(s),
      map: s.floor,
      goal: s.goal,
      spawn: s.spawn,
      text: s.text,
      ask: s.ask,
      waiting: s.waiting,
      thanks: s.thanks,
      reward: s.reward,
    })
  ),
  {
    id: 'pet-garrick',
    title: 'Los que aún arden',
    giver: 'garrick',
    map: CAMP_MAP,
    goal: { type: 'kill', enemy: 'Caballero Calcinado', count: 2 },
    text: 'Vence a 2 Caballeros Calcinados. Patrullan los pisos 3, 4 y 5.',
    ask: ['Los Caballeros Calcinados eran mis compañeros. No descansan: arden.', 'Venced a 2. No es una caza, es un entierro.'],
    waiting: 'Aún los oigo marchar ahí fuera. Dadles descanso.',
    thanks: ['Hoy se oyen menos pasos. Gracias.', 'Esto lo guardábamos para volver a casa. Ya no hay a dónde.'],
    reward: { gold: 90, mats: { obsidiana: 2 } },
  },
  {
    id: 'pet-nuria',
    title: 'La cantimplora de Nuria',
    giver: freed('Nuria'),
    map: CAMP_MAP,
    needs: 'rescate-nuria',
    goal: { type: 'find', thing: { art: 'lost_canteen', emoji: '🫗', name: 'Cantimplora de Nuria' }, map: 'solceniza-2', x: 66, y: 53 },
    text: 'Busca la cantimplora de Nuria en la cueva del sureste del Piso 2.',
    ask: ['Perdí mi cantimplora en el Piso 2, en la cueva del sureste.', 'Con ella puedo repartir agua a todo el campamento. ¿La buscáis?'],
    waiting: 'Mi cantimplora está en el Piso 2, en la cueva del sureste.',
    thanks: ['¡Ni una gota perdida! Esta noche bebemos todos.', 'Tomad, las recogí por el camino.'],
    reward: { gold: 70, item: 'agua_fresca', mats: { flor_ceniza: 2 } },
  },
  {
    id: 'pet-mateo',
    title: 'Piedras que andan',
    giver: freed('Mateo'),
    map: CAMP_MAP,
    needs: 'rescate-mateo',
    goal: { type: 'kill', enemy: 'Gólem de Magma', count: 3 },
    text: 'Vence a 3 Gólems de Magma. Rondan los pisos 2, 4 y 5.',
    ask: ['Cada paso de un Gólem de Magma agrieta una galería. Lo sé, las hice yo.', 'Tumbad a 3 antes de que se nos caiga el techo.'],
    waiting: 'El techo sigue temblando. Quedan gólems.',
    thanks: ['¿Oís? Ni un crujido.', 'El corazón de un gólem vale lo suyo. Este es para vosotros.'],
    reward: { gold: 80, mats: { nucleo: 1, obsidiana: 1 } },
  },
  {
    id: 'pet-fermin',
    title: 'El martillo del armero',
    giver: freed('Fermín'),
    map: CAMP_MAP,
    needs: 'rescate-fermin',
    goal: { type: 'find', thing: { art: 'lost_hammer', emoji: '🔨', name: 'Martillo de Fermín' }, map: 'solceniza-5', x: 18, y: 38 },
    text: 'Busca el martillo de Fermín en el pasillo del oeste del Piso 5.',
    ask: ['Me quitaron el martillo y lo tiraron en el Piso 5, por el pasillo del oeste.', 'Sin él solo soy un viejo con delantal.'],
    waiting: 'El martillo sigue en el Piso 5, en el pasillo del oeste.',
    thanks: ['Mirad qué equilibrio... Con este hice la espada de Aldric.', 'Os habéis ganado algo de mi reserva.'],
    reward: { gold: 90, mats: { esencia: 1 } },
  },
];

/** Phase 51: the two favours that open the way to the Bosque. */
export const FOREST_REQUESTS = ['pet-peonza', 'pet-huerto'];

/** Start of the patrol id of a hunted monster. */
export const HUNT_PATROL = 'hunt:';

export const HUNTS: HuntDef[] = [
  {
    id: 'caza-garrarroja',
    name: 'Garrarroja',
    emoji: '🐺',
    map: 'valderroble-bosque',
    board: 'valderroble',
    poster: 'SE BUSCA: Garrarroja, el huargo tuerto. Ronda la guarida del sureste, en el Bosque del Roble.',
    x: 68,
    y: 51,
    role: 'normal',
    initiativeMod: 4,
    special: 'poison',
    tell: 'howl',
    hpMult: 1.4,
    dmgMult: 1.15,
    friends: ['Lobo Huargo', 'Lobo Huargo'],
    reward: { gold: 80 },
  },
  {
    id: 'caza-muelapiedra',
    name: 'Muelapiedra',
    emoji: '👹',
    map: 'valderroble-mina',
    board: 'valderroble',
    poster: 'SE BUSCA: Muelapiedra, el trasgo que come rocas. Lo vieron en las galerías del sureste de la Mina.',
    x: 68,
    y: 49,
    role: 'tank',
    initiativeMod: 1,
    special: 'shield',
    tell: 'bomb',
    hpMult: 1.4,
    dmgMult: 1.15,
    friends: ['Murciélago Vampiro', 'Trasgo Minero'],
    reward: { gold: 100 },
  },
  // Phase 51: the board of the camp
  {
    id: 'caza-colacandente',
    name: 'Colacandente',
    emoji: '🦂',
    map: 'solceniza-2',
    board: CAMP_MAP,
    poster: 'SE BUSCA: Colacandente, el escorpión de dos colas. Anida en la cueva del oeste del Piso 2.',
    x: 5,
    y: 30,
    role: 'normal',
    initiativeMod: 3,
    special: 'poison',
    tell: 'venom',
    hpMult: 1.4,
    dmgMult: 1.15,
    friends: ['Escorpión de Ceniza', 'Diablillo de Brasa'],
    reward: { gold: 120, mats: { aguijon: 2 } },
  },
  {
    id: 'caza-yunque',
    name: 'Yunque',
    emoji: '🗿',
    map: 'solceniza-4',
    board: CAMP_MAP,
    poster: 'SE BUSCA: Yunque, el gólem que se tragó una forja. Duerme en el rincón suroeste de la sala central del Piso 4.',
    x: 31,
    y: 35,
    role: 'tank',
    initiativeMod: 1,
    special: 'burn',
    tell: 'strike',
    hpMult: 1.4,
    dmgMult: 1.15,
    friends: ['Salamandra Ígnea', 'Espíritu de Humo'],
    reward: { gold: 150, mats: { nucleo: 1, obsidiana: 2 } },
  },
];

const spots = (...list: Array<[number, number]>): MapCollectibleDef[] => list.map(([x, y], i) => ({ id: `c${i + 1}`, x, y }));

/** One set per map. */
export const COLLECTIBLE_SETS: Record<string, CollectibleSet> = {
  valderroble: {
    id: 'set-treboles',
    name: 'Tréboles de la suerte',
    thing: { art: 'collect_clover', emoji: '🍀', name: 'Trébol de la suerte' },
    hint: 'Crecen junto a las casas y en los bordes de la aldea.',
    reward: { gold: 80, item: 'amulet_dice' },
    spots: spots([47, 10], [31, 52], [11, 16], [78, 58], [56, 39], [78, 27]),
  },
  'valderroble-bosque': {
    id: 'set-bellotas',
    name: 'Bellotas doradas',
    thing: { art: 'collect_acorn', emoji: '🌰', name: 'Bellota dorada' },
    hint: 'Están en los rincones de los claros.',
    reward: { gold: 100, item: 'amulet_flask' },
    spots: spots([43, 58], [17, 7], [49, 9], [77, 37], [66, 56], [33, 47]),
  },
  'valderroble-mina': {
    id: 'set-cristales',
    name: 'Cristales azules',
    thing: { art: 'collect_crystal', emoji: '💎', name: 'Cristal azul' },
    hint: 'Brillan al fondo de las galerías.',
    reward: { gold: 100, item: 'armor_steel' },
    spots: spots([18, 39], [63, 19], [27, 11], [69, 56], [44, 37], [32, 56]),
  },
  'valderroble-campamento': {
    id: 'set-estandartes',
    name: 'Estandartes robados',
    thing: { art: 'collect_banner', emoji: '🚩', name: 'Estandarte robado' },
    hint: 'Los trasgos los tiraron por las esquinas del campamento.',
    reward: { gold: 120, item: 'amulet_whistle' },
    spots: spots([18, 40], [63, 58], [78, 1], [1, 1], [33, 12], [78, 32]),
  },
};
export const MAX_COLLECTIBLES = 12;
/** Squares around a player where a collectible shows. */
export const COLLECTIBLE_SIGHT = 3;

/** Phase 32: villagers added to a map whose file does not have them (the hunt board). */
export const SIDE_NPCS: Record<string, Array<MapNpcDef & { lines: DialogueLine[] }>> = {
  valderroble: [
    { id: 'tablon-caza', name: 'Tablón de caza', pic: 'tablon_caza', emoji: '📋', x: 40, y: 26, role: 'caza', lines: [{ text: 'Recompensas por monstruos peligrosos.' }] },
  ],
  [CAMP_MAP]: [
    { id: 'tablon-caza', name: 'Tablón de caza', pic: 'tablon_caza', emoji: '📋', x: 43, y: 22, role: 'caza', lines: [{ text: 'Recompensas por monstruos peligrosos.' }] },
  ],
};
// Phase 51: every survivor twice, trapped and in the camp. The server shows the one that is true now
for (const s of SURVIVORS) {
  const { name, pic, emoji } = s;
  (SIDE_NPCS[s.floor] ??= []).push({ id: trappedNpc(s), name, pic, emoji, x: s.x, y: s.y, lines: [{ text: 'Id delante, conozco el camino. ¡Nos vemos en el campamento!' }] });
  SIDE_NPCS[CAMP_MAP].push({ id: campNpc(s), name, pic, emoji, ...s.camp, lines: s.campLines.map((text) => ({ text })) });
}

/** Phase 51: false for a survivor that is not there now (still trapped, or already free). */
export function npcIsHere(id: string, done: string[]): boolean {
  for (const s of SURVIVORS) {
    if (id === trappedNpc(s)) return !done.includes(s.id);
    if (id === campNpc(s)) return done.includes(s.id);
  }
  return true;
}

/** Every id that can be paid, to check saved ones. */
export const SIDE_IDS: ReadonlySet<string> = new Set([...VILLAGER_REQUESTS, ...HUNTS, ...Object.values(COLLECTIBLE_SETS)].map((q) => q.id));

/** Progress of a room (saved with it). */
export interface SideState {
  /** Requests and hunts taken: id -> progress (enemies beaten, or 1 = thing found). */
  active: Record<string, number>;
  /** Requests, hunts and sets finished. */
  done: string[];
  /** Collectibles found: "map:id". */
  found: string[];
}

export const emptySide = (): SideState => ({ active: {}, done: [], found: [] });

/** A thing on the current map that a player can pick up. */
export interface SideSpot {
  id: string;
  kind: 'lost' | 'collectible';
  x: number;
  y: number;
}

/** What the client gets. */
export interface PublicSide extends SideState {
  /** On the current map. */
  spots: SideSpot[];
  /** Collectibles of each map. */
  sets: Record<string, { found: number; total: number }>;
}

interface SideRoom {
  side?: SideState;
  players: Array<{ inventory?: Record<string, number> }>;
}

/** `locked`: it is not offered yet. */
export type RequestStatus = 'locked' | 'new' | 'active' | 'ready' | 'done';

export function requestStatus(q: VillagerRequest, room: SideRoom): RequestStatus {
  const side = room.side;
  if (side?.done.includes(q.id)) return 'done';
  const progress = side?.active[q.id];
  if (progress === undefined) return q.needs && !side?.done.includes(q.needs) ? 'locked' : 'new';
  switch (q.goal.type) {
    case 'kill':
      return progress >= q.goal.count ? 'ready' : 'active';
    case 'find':
    case 'guards':
      return progress > 0 ? 'ready' : 'active';
    case 'bring': {
      const { item } = q.goal;
      return room.players.some((p) => (p.inventory?.[item] ?? 0) > 0) ? 'ready' : 'active';
    }
    case 'talk':
      return 'ready';
  }
}

/** Who ends the request. */
export function requestEnd(q: VillagerRequest): { npc: string; map: string } {
  return q.goal.type === 'talk' ? { npc: q.goal.npc, map: q.goal.map } : { npc: q.giver, map: q.map };
}

/** Next thing to do in a request that was taken. */
export function requestLine(q: VillagerRequest, room: SideRoom): string {
  if (requestStatus(q, room) === 'ready' && q.goal.type !== 'talk') return '¡Hecho! Vuelve a por la recompensa.';
  return q.text;
}

/** Villagers of this map with a mark over their head because of a request. */
export function sideMarks(room: SideRoom & { regionId: string }): string[] {
  if (!room.side) return [];
  const out: string[] = [];
  for (const q of VILLAGER_REQUESTS) {
    const status = requestStatus(q, room);
    const end = requestEnd(q);
    if (status === 'new' && q.map === room.regionId) out.push(q.giver);
    if (status === 'ready' && end.map === room.regionId) out.push(end.npc);
  }
  const { active, done } = room.side;
  if (HUNTS.some((h) => h.board === room.regionId && active[h.id] === undefined && !done.includes(h.id))) {
    for (const n of SIDE_NPCS[room.regionId] ?? []) if (n.role === 'caza') out.push(n.id);
  }
  return out;
}

export function sideThing(spot: Pick<SideSpot, 'id' | 'kind'>, map: string): SideThing | null {
  if (spot.kind === 'collectible') return COLLECTIBLE_SETS[map]?.thing ?? null;
  const goal = VILLAGER_REQUESTS.find((q) => q.id === spot.id)?.goal;
  return goal?.type === 'find' ? goal.thing : null;
}

/** "50 oro · Poción" */
export function rewardText(r: SideReward): string {
  const mats = Object.entries(r.mats ?? {}).map(([id, n]) => `${n} ${MATERIALS[id as MaterialId].name}`);
  return [`${r.gold} oro`, r.item ? (ITEMS_BY_ID[r.item]?.name ?? r.item) : '', ...mats].filter(Boolean).join(' · ');
}
