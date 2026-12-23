// Phase 25: writes ART_LIST.md (every picture the game uses) from the game data. Not part of the build.
// Run: npm run art-list
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  AREA_CAPTAINS,
  COLLECTIBLE_SETS,
  HUNTS,
  VILLAGER_REQUESTS,
  ART_SHEETS,
  ART_TYPES,
  CELESTIAL_ART_ID,
  DECOR_DEFS,
  GROUND_ART,
  ITEMS_BY_ID,
  KEY_NAMES,
  NPC_PICS,
  PLAYER_CLASSES,
  PLAYER_CLASS_LIST,
  RACES,
  RACE_LIST,
  RACE_SKILL,
  CRITTER_ART,
  REGION_BOSSES,
  REGION_ENEMIES,
  REGION_TRAITS,
  SHOP_ITEMS,
  SKILL_TREE,
  STATUS_DEFS,
  STORY_ITEMS,
  SUBCLASSES,
  TREE_SKILLS,
  characterArt,
  enemyArt,
  itemArt,
  npcArt,
  skillActionArt,
  skillArt,
  statusArt,
  traitArt,
  type ArtRef,
  type ArtType,
  type StatusKind,
} from '../shared/dist/index.js';
import { ART_DESCRIPTIONS } from './art-descriptions.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ART_DIR = path.join(ROOT, 'client/public/art');
const MAPS_DIR = path.join(ROOT, 'server/maps');
const STYLE_PROMPT =
  'Pixel art, 64x64, single character centered, transparent background, 1px dark outline, limited 24-colour palette, soft top-left light, no text, fantasy RPG';
const TYPE_TITLES: Record<ArtType, string> = {
  characters: 'Characters (class_race)',
  npcs: 'NPCs',
  enemies: 'Enemies',
  bosses: 'Bosses',
  items: 'Items',
  skills: 'Skills',
  statuses: 'Statuses',
  traits: 'Map traits',
  tiles: 'Tiles (map decorations)',
  ground: 'Ground (fills the whole square, no transparent background)',
  critters: 'Critters (small, facing left)',
};

/** Drawn before their phase: Phase 37 (materials and new recipes) and Phase 38 (gems) take them from here. */
const RESERVED: Record<string, string> = {
  bomba_ignea: 'Bomba ígnea',
  mat_hierro: 'Mineral de hierro',
  mat_cristal_azul: 'Cristal azul',
  mat_cuero: 'Cuero de lobo',
  mat_colmillo: 'Colmillo',
  mat_retal: 'Retal de tela',
  mat_polvora: 'Pólvora trasga',
  mat_hierba: 'Hierba curativa',
  mat_obsidiana: 'Obsidiana',
  mat_escama: 'Escama ígnea',
  mat_brasa: 'Brasa viva',
  mat_aguijon: 'Aguijón de escorpión',
  mat_flor_ceniza: 'Flor de ceniza',
  mat_nucleo: 'Núcleo de magma',
  mat_musgo: 'Musgo de bruma',
  mat_piel_sapo: 'Piel de sapo',
  mat_lodo: 'Lodo negro',
  mat_escarcha: 'Mineral de escarcha',
  mat_piel_yeti: 'Piel de yeti',
  mat_cristal_hielo: 'Cristal de hielo',
  mat_esencia: 'Esencia de capitán',
  mat_polvo: 'Polvo de estrella',
  gem_rubi: 'Rubí',
  gem_zafiro: 'Zafiro',
  gem_esmeralda: 'Esmeralda',
  gem_topacio: 'Topacio',
  gem_onix: 'Ónix',
  gem_perla: 'Perla',
  antidoto_bruma: 'Antídoto de Bruma',
  bomba_lodo: 'Bomba de lodo',
  coraza_sapo: 'Coraza de Sapo',
  daga_lodo: 'Daga de Lodo',
  te_montana: 'Té de montaña',
  bomba_escarcha: 'Bomba de escarcha',
  abrigo_yeti: 'Abrigo de Yeti',
  pocion_sanadora: 'Poción sanadora',
  bomba_racimo: 'Bomba de racimo',
};

const lists = Object.fromEntries(ART_TYPES.map((t) => [t, new Map<string, string>()])) as Record<ArtType, Map<string, string>>;
/** The first name wins: several things can share one picture. */
const add = (ref: ArtRef, name: string): void => {
  if (!lists[ref.type].has(ref.id)) lists[ref.type].set(ref.id, name);
};

for (const c of PLAYER_CLASS_LIST) for (const r of RACE_LIST) add(characterArt(c, r), `${PLAYER_CLASSES[c].name} ${RACES[r].name}`);

add(npcArt('Mercader'), 'Mercader del Reino');
for (const [id, p] of Object.entries(NPC_PICS)) add({ type: 'npcs', id }, p.name);
// Characters that speak in the maps made with the editor
interface MapFile {
  npcs?: Array<{ pic?: string; name?: string }>;
  triggers?: Array<{ actions?: Array<{ lines?: Array<{ speaker?: string }> }> }>;
}
for (const file of fs.readdirSync(MAPS_DIR).filter((f) => f.endsWith('.json'))) {
  const map = JSON.parse(fs.readFileSync(path.join(MAPS_DIR, file), 'utf8')) as MapFile;
  for (const line of (map.triggers ?? []).flatMap((t) => t.actions ?? []).flatMap((a) => a.lines ?? [])) {
    if (line.speaker) add(npcArt(line.speaker), line.speaker);
  }
  for (const n of map.npcs ?? []) if (n.pic) add({ type: 'npcs', id: n.pic }, n.name ?? n.pic);
}

for (const e of [...Object.values(REGION_ENEMIES).flat(), ...Object.values(AREA_CAPTAINS)]) add(enemyArt(e.name), e.name);
for (const h of HUNTS) add(enemyArt(h.name), h.name);
for (const b of Object.values(REGION_BOSSES)) add(enemyArt(b.name), b.name);
add({ type: 'bosses', id: CELESTIAL_ART_ID }, 'Criatura Celeste');

for (const i of [...Object.values(ITEMS_BY_ID), ...SHOP_ITEMS]) add(itemArt(i.id), i.name);
for (const [id, i] of Object.entries(STORY_ITEMS)) add(itemArt(id), i.name);
for (const s of Object.values(COLLECTIBLE_SETS)) add(itemArt(s.thing.art), s.thing.name);
for (const q of VILLAGER_REQUESTS) if (q.goal.type === 'find') add(itemArt(q.goal.thing.art), q.goal.thing.name);

for (const [id, name] of Object.entries(KEY_NAMES)) add(itemArt(id), name);
for (const [id, name] of Object.entries(RESERVED)) add(itemArt(id), name);

for (const c of PLAYER_CLASS_LIST) add(skillActionArt('special', { playerClass: c, race: 'Human' }), `${PLAYER_CLASSES[c].specialName} (${PLAYER_CLASSES[c].name})`);
for (const r of RACE_LIST) add(skillActionArt('skill_race', { playerClass: 'Fighter', race: r }), `${RACE_SKILL[r].name} (${RACES[r].name})`);
for (const n of SKILL_TREE) if (n.combatAction) add(skillArt(n.combatAction), n.name);
for (const s of TREE_SKILLS) add(skillArt(s.id), `${s.name}${s.subclass ? ` (${SUBCLASSES[s.subclass].name})` : ''}`);

for (const k of Object.keys(STATUS_DEFS) as StatusKind[]) add(statusArt(k), STATUS_DEFS[k].name);
for (const id of Object.keys(REGION_TRAITS)) add(traitArt(id), REGION_TRAITS[id].name);
// Its rule is gone, but the sheet already drawn keeps its place
add({ type: 'traits', id: 'sol_abrasador' }, 'Sol Abrasador (sin uso)');

for (const d of DECOR_DEFS) add({ type: 'tiles', id: d.id }, d.name);
for (const [id, g] of Object.entries(GROUND_ART)) add({ type: 'ground', id }, g.name);
for (const [id, c] of Object.entries(CRITTER_ART)) add({ type: 'critters', id }, c.name);

const missing: string[] = [];
const sections: string[] = [];
let done = 0;
let total = 0;
for (const type of ART_TYPES) {
  const rows = [...lists[type]].map(([id, name]) => {
    const exists = fs.existsSync(path.join(ART_DIR, type, `${id}.png`));
    total += 1;
    if (exists) done += 1;
    // Speakers are typed in the editor, so nobody writes a description for them
    const text = ART_DESCRIPTIONS[type][id] ?? (type === 'npcs' ? 'fantasy villager' : '');
    if (!text) missing.push(`${type}/${id}`);
    return `- [${exists ? 'x' : ' '}] \`${type}/${id}.png\` — ${name} — ${text}`;
  });
  sections.push(`## ${TYPE_TITLES[type]}\n\n${rows.length > 0 ? rows.join('\n') : 'None yet.'}`);
}
if (missing.length > 0) {
  console.error(`Add a description in scripts/art-descriptions.ts for:\n${missing.join('\n')}`);
  process.exit(1);
}

// Phase 25B: every place of a sheet must be a picture of the game, once
const problems: string[] = [];
const inSheets = new Set<string>();
for (const s of ART_SHEETS) {
  if (s.ids.length !== s.cols * s.rows) problems.push(`${s.id}: ${s.ids.length} ids for ${s.cols}x${s.rows}`);
  for (const id of s.ids) {
    const key = `${s.type}/${id}`;
    if (!lists[s.type].has(id)) problems.push(`${s.id}: ${key} is not used by the game`);
    if (inSheets.has(key)) problems.push(`${s.id}: ${key} is repeated`);
    inSheets.add(key);
  }
}
if (problems.length > 0) {
  console.error(`Fix ART_SHEETS in shared/src/art.ts:\n${problems.join('\n')}`);
  process.exit(1);
}
const sheetRows = ART_SHEETS.map((s) => `- **${s.id}** (${s.cols} columns x ${s.rows} rows): ${s.ids.join(', ')}`);

fs.writeFileSync(
  path.join(ROOT, 'ART_LIST.md'),
  `# ART LIST

Made by \`npm run art-list\` from the game data: do not edit it by hand.

**Style prompt:** ${STYLE_PROMPT}

Files go in \`client/public/art/\`, 64x64 PNG with a transparent background. While a file is missing the game shows the emoji.
The \`ground\` pictures are different: seamless textures seen from above that fill their whole cell, with only a thin magenta gap between cells.
\`[x]\` = the file exists. Done: ${done}/${total}.

## Sheets

Several drawings in one image on a solid magenta (#FF00FF) background, left to right and top to bottom in this order.
Upload it in the map editor, "Arte" tab: it cuts the sheet and saves each file.

${sheetRows.join('\n')}

${sections.join('\n\n')}
`
);
console.log(`ART_LIST.md: ${total} pictures, ${done} done.`);
