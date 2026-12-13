// Record only our local preview tab. No desktop capture or audio.
import { start } from './serve.mjs';
import { createRequire } from 'node:module';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';
const require = createRequire(new URL('../npc-motion-v71/package.json', import.meta.url));
const { chromium } = require('playwright');
const directory = fileURLToPath(new URL('./dist/', import.meta.url));
const server = start(0);
await once(server, 'listening');
const browser = await chromium.launch({ channel: 'chrome' });
let ff;
try {
  const p = await browser.newPage({ viewport: { width: 1366, height: 768 }, deviceScaleFactor: 1 });
  const wait = (ms) => p.waitForTimeout(ms);
  const key = (k) => p.keyboard.press(k);
  const mode = (s, a) =>
    p.waitForFunction(
      ([s, a]) => document.body.dataset.mode === s && (!a || document.body.dataset.area === a),
      [s, a],
    );
  await p.goto('http://127.0.0.1:' + server.address().port + '/');
  await mode('walk');
  await p.waitForFunction(() => document.body.dataset.pending === '0');
  const capture = await p.context().newCDPSession(p);
  const fps = 24;
  ff = spawn(
    'ffmpeg',
    [
      '-hide_banner',
      '-loglevel',
      'error',
      '-y',
      '-framerate',
      String(fps),
      '-f',
      'image2pipe',
      '-vcodec',
      'mjpeg',
      '-i',
      'pipe:0',
      '-an',
      '-c:v',
      'libx264',
      '-threads',
      '4',
      '-crf',
      '18',
      '-preset',
      'veryfast',
      '-pix_fmt',
      'yuv420p',
      '-movflags',
      '+faststart',
      'journey-v73.mp4',
    ],
    { cwd: directory, windowsHide: true, stdio: ['pipe', 'ignore', 'inherit'] },
  );
  const finished = once(ff, 'close');
  let first,
    last,
    frames = 0;
  capture.on('Page.screencastFrame', ({ data, sessionId, metadata }) => {
    capture.send('Page.screencastFrameAck', { sessionId }).catch(() => {});
    const now = metadata.timestamp;
    if (!first) first = now;
    const time = Math.round((now - first) * fps);
    while (frames < time) {
      ff.stdin.write(last);
      frames++;
    }
    last = Buffer.from(data, 'base64');
  });
  await capture.send('Page.startScreencast', { format: 'jpeg', quality: 92, everyNthFrame: 1 });
  await wait(1300);
  await key('e');
  await mode('talk');
  await wait(1650);
  await key('e');
  await wait(1600);
  await key('e');
  await mode('walk');
  assert.equal(await p.getAttribute('body', 'data-quest'), 'done');
  await wait(740);
  await p.keyboard.down('a');
  await p.waitForFunction(() => Number(document.body.dataset.position.split(',')[0]) < 3420);
  await p.keyboard.down('w');
  await p.waitForFunction(() => Number(document.body.dataset.position.split(',')[1]) <= 1188);
  await p.keyboard.up('a');
  await p.keyboard.up('w');
  await p.waitForFunction(() => document.body.dataset.prompt === 'board', null, { timeout: 2400 });
  await wait(610);
  await key('e');
  await mode('board');
  await wait(1540);
  await key('Escape');
  await mode('walk');
  await wait(360);
  await key('m');
  await mode('map');
  await wait(1330);
  await p.click('#travel .place[data-id=gate]');
  await mode('walk');
  await wait(900);
  await p.keyboard.down('w');
  await mode('travel');
  await p.keyboard.up('w');
  await mode('walk', 'meadow-01');
  await wait(1300);
  await key('2');
  await wait(1000);
  await p.keyboard.down('d');
  await wait(880);
  await p.keyboard.up('d');
  await key('m');
  await mode('map');
  await wait(1450);
  await p.click('#travel .place[data-id=city]');
  await mode('walk');
  await wait(950);
  await key('e');
  await mode('travel');
  await mode('walk', 'town-01');
  await wait(1200);
  await capture.send('Page.stopScreencast');
  ff.stdin.end(last);
  const [code] = await finished;
  assert.equal(code, 0);
  console.log(frames, 'frames from the live review page');
} finally {
  if (ff && !ff.stdin.writableEnded) ff.stdin.end();
  await browser.close();
  server.close();
}
