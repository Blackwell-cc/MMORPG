import { createRequire } from 'node:module';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { random, blocksOf, gap } from '../youngleaf-v64/world.mjs';

// The existing V64 art toolchain pins sharp and canvas in its lock file.
const require = createRequire(new URL('../youngleaf-v64/package.json', import.meta.url));
export const sharp = require('sharp');
export const { createCanvas, loadImage } = require('@napi-rs/canvas');
export { random, blocksOf, gap };
export const out = process.env.AMBER_OUT || fileURLToPath(new URL('../../art/final/amber-root-v103/', import.meta.url));
export const src = process.env.AMBER_SOURCE || fileURLToPath(new URL('./sources/', import.meta.url));
export const proof = process.env.AMBER_PROOF || fileURLToPath(new URL('./evidence/', import.meta.url));
export const original = process.env.AMBER_MEADOW || fileURLToPath(new URL('../../art/final/meadow-v64/', import.meta.url));
export const read = f => JSON.parse(readFileSync(f, 'utf8'));
export const save = (f, o) => writeFileSync(f, JSON.stringify(o, null, 2) + '\n');
export const W = 7680, H = 4320, CW = 960, CH = 720;
export const xy = (x, y) => [Math.round(x * W / 1672), Math.round(y * H / 941)];
export const fields = { frames: 1, frameMs: [0], faces: 'none', keys: {}, layout: 'row', status: 'proposal' };
export const meta = {
  id: 'amber-root-01', width: W, height: H, paintedInGround: false,
  spawn: { x: xy(1522, 315)[0], y: xy(1522, 315)[1], clearRadius: 220 },
};
mkdirSync(proof, { recursive: true });
mkdirSync(out + 'ground', { recursive: true });
