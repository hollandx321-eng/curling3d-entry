// STONE SNATCHER — entry point. The playable game is static files in game/;
// open game/index.html in a desktop browser (offline, no network).
import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, type DossierCaps } from './vendor/makefun-game.ts';
for (const f of ['game/index.html', 'game/rules.js', 'game/ai.js', 'game/render.js',
  'screenshots/shot1.png', 'screenshots/shot2.png', 'screenshots/shot3.png', 'screenshots/shot4.png']) {
  console.log(f, existsSync(new URL('./' + f, import.meta.url)) ? 'OK' : 'MISSING');
}
console.log('Play: open game/index.html — touch a stone, steal it. Drag back + release to throw, hold mouse sliding to sweep, Q/E curl.');
const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
console.log('dossier.json written');
