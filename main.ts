// Midnight Escape — The Locked Observatory: hand-in program for make.fun's
// escape-room bounty (Node 22, standard library only).
//
// The grader runs this file beside the repository. It copies game/ and
// screenshots/ into the output directory (MAKEFUN_OUTPUT_DIR locally,
// /output in the grader) and writes dossier.json there with the kit's
// buildDossier, under the same caps the scorer applies, so the handed-in
// record matches the files byte for byte. Two runs over the same tree
// produce identical bytes. If buildDossier refuses the entry, this program
// prints a refusal report naming every problem it can find locally (game
// tree size, screenshot count and sizes, missing index) before exiting 1,
// so a local run shows what to fix.

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const root = dirname(fileURLToPath(import.meta.url));
const target = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const caps = {
  text_max_bytes: 163_840,
  screenshots: { max: 4, max_bytes: 262_144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1_000,
};

function stage(name: string): void {
  const from = join(root, name);
  if (!existsSync(from)) throw new Error(`entry tree is missing ${name}/ beside main.ts`);
  cpSync(from, join(target, name), { recursive: true });
}

mkdirSync(target, { recursive: true });
stage('game');
stage('screenshots');

try {
  const bytes = buildDossier(target, caps);
  writeFileSync(join(target, 'dossier.json'), bytes);
  console.log('dossier.json written');
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(refusalReport(err));
  process.exitCode = 1;
}

// ---- refusal report: every local reason buildDossier would refuse ----

function refusalReport(first: Error): string {
  const found: string[] = [];
  const gameDir = join(target, 'game');
  if (!existsSync(join(gameDir, 'index.html'))) {
    found.push('game/index.html is missing');
  }
  let entries = 0;
  let bytes = 0;
  const walk = (dir: string, rel: string): void => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const path = rel === '' ? e.name : `${rel}/${e.name}`;
      entries += 1;
      if (Buffer.byteLength(path) > caps.game_path_max_bytes) {
        found.push(`game/${path} path is over ${caps.game_path_max_bytes} bytes`);
      }
      const st = lstatSync(join(dir, e.name));
      if (st.isDirectory()) walk(join(dir, e.name), path);
      else if (st.isFile()) bytes += st.size;
      else found.push(`game/${path} is not a plain file`);
    }
  };
  if (existsSync(gameDir)) walk(gameDir, '');
  if (entries > caps.game_max_files) found.push(`game/ holds ${entries} entries (max ${caps.game_max_files})`);
  if (bytes > caps.game_max_bytes) found.push(`game/ is ${bytes} bytes (max ${caps.game_max_bytes})`);

  const shotsDir = join(target, 'screenshots');
  const shots = existsSync(shotsDir)
    ? readdirSync(shotsDir).filter((n) => !n.startsWith('.'))
    : [];
  if (shots.length < 3 || shots.length > caps.screenshots.max) {
    found.push(`screenshots/ holds ${shots.length} images (needs 3 to ${caps.screenshots.max})`);
  }
  for (const name of shots) {
    const size = lstatSync(join(shotsDir, name)).size;
    if (size > caps.screenshots.max_bytes) {
      found.push(`screenshots/${name} is ${size} bytes (max ${caps.screenshots.max_bytes})`);
    }
    if (!/\.(png|jpe?g)$/i.test(name)) found.push(`screenshots/${name} is not a PNG or JPEG name`);
  }

  const lines = [
    `main.ts: no dossier.json written: buildDossier refused this entry (${found.length} local reason${found.length === 1 ? '' : 's'} found):`,
    ...found.map((line) => `  ${line}`),
    `(buildDossier stopped at the first it met: ${first.message})`,
  ];
  return lines.join('\n');
}
