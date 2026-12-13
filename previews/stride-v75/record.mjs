// Record the actual game-art preview with fixed frame timestamps for a repeatable loop.
// No desktop capture and no interpolation between sprite drawings.
import { start } from '../journey-v73/serve.mjs';
import { createRequire } from 'node:module';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import assert from 'node:assert/strict';
const require = createRequire(new URL('../npc-motion-v71/package.json', import.meta.url));
const { chromium } = require('playwright');
const sharp = require('sharp');
const dir = fileURLToPath(new URL('.', import.meta.url));
mkdirSync(dir + 'evidence', { recursive: true });
mkdirSync(dir + 'dist', { recursive: true });
const srv = start(0);
await once(srv, 'listening');
const browser = await chromium.launch({ channel: 'chrome' });
const render = (args, pipe) =>
  spawn('ffmpeg', ['-loglevel', 'error', '-y', ...args], {
    cwd: dir,
    windowsHide: true,
    stdio: [pipe ? 'pipe' : 'ignore', 'ignore', 'inherit'],
  });
let ff;
try {
  const p = await browser.newPage({ viewport: { width: 1366, height: 768 } });
  await p.addInitScript(() => {
    const native = window.requestAnimationFrame.bind(window);
    let frame, now;
    window.requestAnimationFrame = (fn) => {
      if (fn.name === 'frame') {
        frame = fn;
        return -1;
      }
      return native(fn);
    };
    window.step = (n, dt) => {
      now ??= performance.now();
      for (let i = 0; i < n; i++) frame((now += dt));
    };
  });
  await p.goto('http://127.0.0.1:' + srv.address().port + '/');
  await p.waitForFunction(() => document.body.dataset.mode === 'walk');
  const tick = (n, dt = 50) => p.evaluate(([n, dt]) => step(n, dt), [n, dt]);
  const pos = () => p.evaluate(() => document.body.dataset.position);
  await tick(1);
  for (const [key, count] of [
    ['s', 9],
    ['a', 25],
  ]) {
    await p.keyboard.down(key);
    await tick(count);
    await p.keyboard.up(key);
    await tick(1);
  }
  await p.waitForTimeout(300);
  await tick(2);
  const origin = await pos();
  ff = render(
    [
      '-framerate',
      '60',
      '-f',
      'image2pipe',
      '-vcodec',
      'mjpeg',
      '-i',
      'pipe:0',
      '-c:v',
      'libx264',
      '-preset',
      'veryfast',
      '-crf',
      '16',
      '-threads',
      '4',
      '-an',
      '-pix_fmt',
      'yuv420p',
      '-movflags',
      '+faststart',
      'dist/stride-v75.mp4',
    ],
    true,
  );
  const closed = once(ff, 'close');
  let f = 0;
  for (const [key, count] of [
    ['d', 99],
    ['', 15],
    ['a', 99],
    ['', 15],
  ]) {
    if (key) await p.keyboard.down(key);
    for (let i = 0; i < count; i++) {
      const data = await p.evaluate(() => {
        step(1, 1000 / 60);
        return document.getElementById('world').toDataURL('image/jpeg', 0.97).split(',')[1];
      });
      const image = Buffer.from(data, 'base64');
      if (!ff.stdin.write(image)) await once(ff.stdin, 'drain');
      if ([0, 42, 80, 98, 121, 173].includes(f++))
        await sharp(image)
          .extract({ left: 443, top: 206, width: 480, height: 244 })
          .toFile(dir + 'dist/crop-' + f + '.png');
    }
    if (key) await p.keyboard.up(key);
    console.log(key || 'idle', await pos());
  }
  assert.equal(await pos(), origin);
  ff.stdin.end();
  assert.equal((await closed)[0], 0);
} finally {
  ff?.stdin.end();
  await browser.close();
  srv.close();
}
const clip = render(
  [
    '-i',
    'dist/stride-v75.mp4',
    '-vf',
    'fps=30,crop=480:244:444:206',
    '-c:v',
    'libwebp_anim',
    '-quality',
    '83',
    '-compression_level',
    '4',
    '-an',
    '-loop',
    '0',
    'evidence/stride.webp',
  ],
  false,
);
assert.equal((await once(clip, 'close'))[0], 0);
const info = await sharp(dir + 'evidence/stride.webp', { animated: true }).metadata();
assert.equal(info.pages, 114);
console.log(
  'Recorded preview',
  info.width,
  info.pageHeight,
  info.pages,
  info.delay.reduce((a, b) => a + b, 0),
);
