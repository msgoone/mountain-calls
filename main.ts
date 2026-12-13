// MOUNTAINCALL hand-in (9 regions, 1 @, 6 gear, 1 changed pass home):
// copy the static game and screenshots into /output, then seal the dossier.
import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.OUTPUT_DIR || '/output';
const caps: DossierCaps = {
  text_max_bytes: 1_572_864,
  screenshots: { max: 4, max_bytes: 262_144 },
  game_max_files: 993,
  game_max_bytes: 50_331_648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
for (const part of ['game', 'screenshots']) {
  const src = join(here, part);
  if (!existsSync(src)) { console.error('missing', part); process.exit(1); }
  cpSync(src, join(out, part), { recursive: true });
}
try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log('MOUNTAINCALL: game + screenshots + dossier handed in at', out);
} catch (err) {
  if (err instanceof DossierError) console.error('dossier refused:', err.message);
  else console.error(err);
  process.exit(1);
}
