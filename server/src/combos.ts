// Phase 49: the status combos, from server/maps/combos.json (written by the editor's "Combos" tab).
// A bad combo is logged and skipped; no file means no combos.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readCombos, setCombos, type ComboDef } from '@tbd/shared';

const COMBOS_FILE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../maps/combos.json');

export function loadCombos(): void {
  if (!fs.existsSync(COMBOS_FILE)) return;
  try {
    const { combos, issues } = readCombos((JSON.parse(fs.readFileSync(COMBOS_FILE, 'utf8')) as { combos?: unknown }).combos);
    for (const m of issues) console.error(`[combos] ignored: ${m}`);
    setCombos(combos);
    if (combos.length) console.log(`[combos] ${combos.length} combo(s) loaded`);
  } catch (err) {
    console.error(`[combos] combos.json ignored: ${(err as Error).message}`);
  }
}

/** "Probar en este PC": saves them here and uses them from now on. */
export function tryCombos(combos: ComboDef[]): void {
  fs.writeFileSync(COMBOS_FILE, `${JSON.stringify({ combos }, null, 2)}\n`, 'utf8');
  setCombos(combos);
}
