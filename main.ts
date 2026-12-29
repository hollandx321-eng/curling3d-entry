// Granite & Glory — entry point. The playable game is static files in game/;
// open game/index.html in a desktop browser (offline, no network).
import { existsSync } from 'node:fs';
for (const f of ['game/index.html', 'game/game.js', 'screenshots/shot1.png', 'screenshots/shot2.png', 'screenshots/shot3.png', 'screenshots/shot4.png']) {
  console.log(f, existsSync(new URL('./' + f, import.meta.url)) ? 'OK' : 'MISSING');
}
console.log('Play: open game/index.html — aim mouse/arrows, Q/E curl, hold SPACE power, release to throw, hold SPACE to sweep.');
