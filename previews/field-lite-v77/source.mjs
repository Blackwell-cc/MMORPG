import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

export const fromPreview = createRequire(new URL('../npc-motion-v71/package.json', import.meta.url));
export const sharp = fromPreview('sharp');
export const root = fileURLToPath(new URL('../../', import.meta.url));
export const out = root + 'art/final/field-lite-v77/';
export const sha = (buf) => createHash('sha256').update(buf).digest('hex');
const text = (path) => readFileSync(root + path, 'utf8');

const { run } = JSON.parse(text('art/final/warrior-v8/manifest.json'));
const combat = text('previews/warrior-wide-sweep/app.mjs');
const poses = [...combat.match(/const poses\s*=\s*\[([\s\S]*?)\];/)[1].matchAll(/\[([^\]]+)\]/g)]
  .map((m) => m[1].split(',').map(Number));
const iconCuts = text('previews/field-hud/screen.mjs').match(/const xs=\[([^\]]+)\],ys=\[([^\]]+)\]/);
const [xs, ys] = iconCuts.slice(1).map((line) => line.split(',').map(Number));
assert.equal(poses.length, 15);
assert.equal(xs.length, 6);
assert.equal(ys.length, 6);
assert.deepEqual(run.cell, [424, 512]);
assert.deepEqual(run.anchor, [212, 460]);

export const commit = '233379a1459d9405d5136c167f0e31f454a50f4c';
export const rights = 'Original OpenAI ImageGen assets created for Blackwell-cc/MMORPG. Retain v62 source terms and review rights before commercial release. See coord/visual-handoff-v62.md and previews/field-hud/README.md.';
const unit = 1.23;
const warrior = (scale) => ({
  faces: 'right', flip: 'mirror around the anchor', scale, unit, worldScale: scale * unit,
});
const atlas = (start, count) => {
  const cells = poses.slice(start, start + count).map(([x, y, w, h, px, py, scale = 0.25], i) => ({
    pose: start + i, rect: [x, y, w, h], cell: [w, h], anchor: [px - x, py - y], sheetAnchor: [px, py],
    worldHeight: h * scale * unit,
  }));
  const scale = poses[start][6] ?? 0.25;
  assert(poses.slice(start, start + count).every((p) => (p[6] ?? 0.25) === scale));
  return {
    ...warrior(scale), frames: cells.length, layout: 'atlas', cells,
    frameMs: null, timing: 'Existing action timeline only. Individual cells are selected by pose ID.',
    geometrySource: 'previews/warrior-wide-sweep/app.mjs (poses)',
  };
};

const rows = [
  ['warrior/run', 'art/final/warrior-v8/run.png', 82,
    '7fbde510c8ff58cf150520687cc6250952b51323931094e030ad88452b9ec5b2', {
      ...warrior(0.228), layout: run.order, columns: 4, frames: run.frames, cell: run.cell, anchor: run.anchor,
      worldHeight: run.cell[1] * 0.228 * unit, cycleDistance: 148, cycleWorld: 148 * unit,
      frameMs: null, timing: 'Distance-driven V76. Preserve existing frame selection and speed.',
      geometrySource: 'art/final/warrior-v8/manifest.json (geometry); coord/art-team-v77.md (timing)',
    }],
  ['warrior/combo', 'art/raw/warrior-v2/combo.png', 91,
    'e2f7099933d10e14c4fec37539f62b1ee64c15cd946ef3a0578356ac5d7154a6', atlas(0, 9)],
  ['warrior/between', 'art/raw/warrior-v2/between.png', 95,
    '1cf2b5b505633145ab4cafb9c20c0f41e77d9ee2be09b78379a166523e5a5390', atlas(9, 6)],
  ['hud/icons', 'previews/field-hud/icons.png', 92,
    'c005abf0ff7e98a867697374cdda2c9d0b7f7b2c49db2110d9baa8a52054a7ce', {
      layout: 'atlas', faces: 'none', frames: 25, frameMs: null,
      geometrySource: 'previews/field-hud/screen.mjs (xs, ys)',
      cells: Array.from({ length: 25 }, (_, id) => {
        const col = id % 5, row = Math.floor(id / 5);
        const w = xs[col + 1] - xs[col], h = ys[row + 1] - ys[row];
        return { id, rect: [xs[col], ys[row], w, h], cell: [w, h], anchor: [w / 2, h / 2] };
      }),
    }],
  ['hud/meadow', 'previews/field-hud/meadow.png', 95,
    '6091d2f42f5c9f53eaaf6f94878ecccc78752077db88003667acd0fb054dc48d', {
      layout: 'single', faces: 'none', frames: 1, frameMs: [0], cell: [1672, 941], anchor: [0, 0],
      geometrySource: 'previews/field-hud/screen.mjs (V34 background only)',
    }],
];

export const assets = rows.map(([id, source, quality, sourceSha256, geometry]) => ({
  id, previous: 'v62/' + id + '.png', file: id + '.webp', status: 'proposal', rights,
  source, sourceSha256, ...geometry,
  encoder: {
    quality, preset: 'drawing',
    effort: id === 'warrior/run' ? 6 : 5, alphaQuality: 100, smartSubsample: true,
  },
}));
