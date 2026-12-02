// Star Courier hand-in (Node, standard library only).
//
// The game is plain static files under game/ and its screenshots under
// screenshots/. This program copies both into the output directory and
// writes /output/dossier.json with the vendored make.fun library, so the
// judge can read the game. It runs twice and must write the same bytes
// both times, so it copies files and nothing else: no timestamps, no
// random values, no network.
//
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, lstatSync, mkdirSync, openSync, closeSync, readSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES, GAME_PATH_MAX_BYTES, INDEX_HTML_MAX_BYTES, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The gate's caps: text is capped at 160 KiB; the rest refuse an entry
// the sealed scorer would refuse (too many or too big screenshots, too
// many files or bytes in game/, a path under game/ over 1000 bytes).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(refusalReport(out, caps, err));
  process.exitCode = 1;
}

// ---- refusal report: every cap the entry breaks, one line each ----

function countTree(root: string): { entries: number; bytes: number; longPaths: string[]; missingIndex: boolean; indexTooBig: boolean } {
  let entries = 0;
  let bytes = 0;
  const longPaths: string[] = [];
  let sawIndex = false;
  let indexTooBig = false;
  const stack: string[] = [''];
  while (stack.length > 0) {
    const rel = stack.pop()!;
    const dir = rel === '' ? root : join(root, rel);
    let list;
    try {
      list = readdirSync(dir, { withFileTypes: true });
    } catch {
      continue;
    }
    for (const entry of list) {
      const path = rel === '' ? entry.name : `${rel}/${entry.name}`;
      entries += 1;
      if (Buffer.byteLength(path) > GAME_PATH_MAX_BYTES) longPaths.push(path);
      const full = join(root, path);
      const st = lstatSync(full);
      if (st.isDirectory()) stack.push(path);
      else if (st.isFile()) {
        bytes += st.size;
        if (path === 'index.html') {
          sawIndex = true;
          if (st.size > INDEX_HTML_MAX_BYTES) indexTooBig = true;
        }
      }
    }
  }
  return { entries, bytes, longPaths, missingIndex: !sawIndex, indexTooBig };
}

function refusalReport(dir: string, caps: DossierCaps, err: Error): string {
  const lines: string[] = [];
  const gameDir = join(dir, 'game');
  if (!existsSync(gameDir)) {
    lines.push('dossier: game/ is missing or not a directory');
  } else {
    const tree = countTree(gameDir);
    if (tree.entries > caps.game_max_files) lines.push(`dossier cap: game/ has ${tree.entries} files and directories (max ${caps.game_max_files})`);
    if (tree.bytes > caps.game_max_bytes) lines.push(`dossier cap: game/ files come to ${tree.bytes} bytes (max ${caps.game_max_bytes})`);
    for (const p of tree.longPaths.slice(0, 5)) lines.push(`dossier cap: game/${p} is over ${GAME_PATH_MAX_BYTES} bytes as a path`);
    if (tree.missingIndex) lines.push('dossier: game/index.html is missing');
    if (tree.indexTooBig) lines.push(`dossier cap: game/index.html is over ${INDEX_HTML_MAX_BYTES} bytes`);
  }
  const shotsDir = join(dir, 'screenshots');
  const maxShots = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
  const maxShotBytes = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
  if (!existsSync(shotsDir)) {
    lines.push('dossier: screenshots/ is missing or not a directory');
  } else {
    const shots = readdirSync(shotsDir, { withFileTypes: true })
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
    if (shots.length === 0) lines.push('dossier: screenshots/ holds no image');
    if (shots.length > maxShots) lines.push(`dossier cap: screenshots/ has ${shots.length} files (max ${maxShots})`);
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const name of shots) {
      const path = join(shotsDir, name);
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) lines.push(`dossier: screenshots/${name} has a bad name`);
      if (lstatSync(path).size > maxShotBytes) lines.push(`dossier cap: screenshots/${name} is over ${maxShotBytes} bytes`);
      const head = Buffer.alloc(8);
      const fd = openSync(path, 'r');
      try {
        readSync(fd, head, 0, 8, 0);
      } finally {
        closeSync(fd);
      }
      const isPng = head.equals(png);
      const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
      if (!isPng && !isJpeg) lines.push(`dossier: screenshots/${name} is neither a PNG nor a JPEG`);
    }
  }
  if (lines.length === 0) return `main.ts: no dossier.json written: ${err.message}`;
  return [
    `main.ts: no dossier.json written: buildDossier refuses this entry (${lines.length} ${lines.length === 1 ? 'reason' : 'reasons'}):`,
    ...lines.map((line) => `  ${line}`),
    `(buildDossier stopped at the first it met: ${err.message})`,
  ].join('\n');
}
