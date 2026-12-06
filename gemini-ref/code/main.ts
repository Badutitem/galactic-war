import fs from 'node:fs';
import path from 'node:path';
import { buildDossier } from './vendor/makefun-game.ts';

const ROOT_DIR = process.cwd();
const OUTPUT_DIR = '/output';
const GAME_SRC = path.join(ROOT_DIR, 'game');
const SHOTS_SRC = path.join(ROOT_DIR, 'screenshots');
const GAME_OUT = path.join(OUTPUT_DIR, 'game');
const SHOTS_OUT = path.join(OUTPUT_DIR, 'screenshots');
const DOSSIER_OUT = path.join(OUTPUT_DIR, 'dossier.json');

fs.mkdirSync(OUTPUT_DIR, { recursive: true });

if (fs.existsSync(GAME_SRC)) {
  fs.cpSync(GAME_SRC, GAME_OUT, { recursive: true, force: true });
}

if (fs.existsSync(SHOTS_SRC)) {
  fs.cpSync(SHOTS_SRC, SHOTS_OUT, { recursive: true, force: true });
}

const dossier = await Promise.resolve(
  buildDossier({
    rootDir: ROOT_DIR,
    outputDir: OUTPUT_DIR,
    gameDir: GAME_OUT,
    screenshotsDir: SHOTS_OUT
  })
);

fs.writeFileSync(DOSSIER_OUT, JSON.stringify(dossier, null, 2), 'utf-8');
console.log('Wrote', DOSSIER_OUT);