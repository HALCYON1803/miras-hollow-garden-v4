// Mira's Hollow V4 — hand-in program (Node 22, standard library only).
// Mira keeps the last garden in Hollow Vale: one 21-day season, a ticking
// clock counted in big type, a Season Ledger that prices every crop at the
// fair before the fair happens, three pests Pip the scarecrow spots two days
// early, and a market fair at the end of it. V4 draws Mira and Pip as chibi
// watercolor characters — big heads, huge glossy eyes, strong blush, soft
// brown hair — Mira 250px tall in her own column, and paints the crops as
// LIVING PLANTS: layered veined leaves, shaded fruit, five visibly different
// growth stages, each crop named at a glance. V4 splits the season into three
// real seasons (Spring x1.5, Summer x1.0, Autumn x0.7), adds a seventh crop
// (Ember Squash, autumn-only), bed upgrades, a watering can that levels up,
// light-animation particles, and Mochi the garden cat, who chases one pest
// off the garden on her awake mornings. The Hollow Bank still pays 4% a day
// on spare coins. Plant, water, spray, harvest, upgrade, bank, sell before
// the fair closes — or the frost takes it all.
// The game is this directory's game/ folder: plain static files a desktop
// browser loads offline (game/index.html and its ES modules, no library, no
// network request). This program copies game/ and screenshots/ from beside
// this file to /output and writes /output/dossier.json, the summary the judge
// reads, with the vendored make.fun library.
//
// Serve it locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's own caps: only text_max_bytes shapes the bytes; the others
// refuse an entry the scorer would refuse (more than 4 screenshots or one
// over 256 KiB; more than 993 files in game/ or 48 MiB of game files, in all,
// or a path under game/ over 1000 bytes: game/ counts beside /output's own
// 1000-entry cap, its screenshots/ and dossier.json). The four staged shots
// must exist in screenshots/ before this runs — the caps refuse a missing
// shot the same way they refuse an oversized one.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

// V4's four staged shots are renders of its own sim, taken at 1280x720 with
// the same seed as V3 (20261202), so the two versions can be compared frame
// for frame: cover day 9, ledger day 14, harvest day 16, market day 21.
try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log(`Mira's Hollow V4: dossier written to ${join(out, 'dossier.json')}`);
} catch (err) {
  if (err instanceof DossierError) {
    // buildDossier stops at its first refusal; the grader keeps a run's output
    // from you, so a local run (above) is where you read this before you submit.
    console.error(`main.ts: no dossier.json written: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
