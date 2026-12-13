// Real browser frame samples, not a monitor refresh-rate guarantee.
import { start } from '../journey-v73/serve.mjs';
import { once } from 'node:events';
import { writeFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const require = createRequire(new URL('../npc-motion-v71/package.json', import.meta.url));
const { chromium } = require('playwright');
const dir = fileURLToPath(new URL('.', import.meta.url));
mkdirSync(dir + 'dist', { recursive: true });
const server = start(0);
await once(server, 'listening');
const browser = await chromium.launch({ channel: 'chrome' });
const label = process.argv[2] || 'after';
const results = [];
try {
  const p = await browser.newPage({ viewport: { width: 1366, height: 768 } });
  p.setDefaultTimeout(10000);
  p.on('pageerror', (e) => console.error(e.message));
  await p.addInitScript(() => {
    const native = requestAnimationFrame;
    globalThis.samples = [];
    window.addEventListener('keydown', (e) => {
      if (e.code === 'KeyS') globalThis.pressed = performance.now();
    });
    globalThis.requestAnimationFrame = (fn) =>
      native.call(window, (t) => {
        const start = performance.now();
        fn(t);
        if (fn.name === 'frame' && globalThis.measure)
          globalThis.samples.push([
            t,
            performance.now() - start,
            document.body.dataset.position,
            document.body.dataset.pending,
            start - globalThis.pressed,
          ]);
      });
  });
  await p.goto('http://127.0.0.1:' + server.address().port + '/');
  const settled = () =>
    p.waitForFunction(() => document.body.dataset.mode === 'walk' && document.body.dataset.pending === '0');
  await settled();
  for (const width of [1366, 1920]) {
    const height = width === 1366 ? 768 : 1080;
    await p.setViewportSize({ width, height });
    await p.keyboard.press('1');
    await settled();
    await p.waitForTimeout(Number(process.argv[3] || 350));
    await p.evaluate(() => {
      samples = [];
      globalThis.measure = true;
    });
    await p.keyboard.down('s');
    await p.waitForTimeout(3150);
    await p.keyboard.up('s');
    const data = await p.evaluate(() => {
      globalThis.measure = false;
      return samples;
    });
    if (data.length < 2 || !data.at(-1)[2].startsWith('3931,') || Number(data.at(-1)[2].split(',')[1]) < 1800)
      throw Error('did not walk far enough');
    const delta = data.slice(1).map(([t], i) => t - data[i][0]),
      cpu = data.map((s) => s[1]);
    const pct = (a, v) =>
      +a
        .slice()
        .sort((l, r) => l - r)
        [Math.floor((a.length - 1) * v)].toFixed(2);
    const stalls = delta.flatMap((d, i) =>
      d > 16
        ? [[+(data[i + 1][0] - data[0][0]).toFixed(2), +d.toFixed(2), +data[i][1].toFixed(2), data[i][2]]]
        : [],
    );
    console.log(stalls.slice(0, 10));
    const stats = {
      width,
      height,
      samples: data.length,
      firstPaintStartMs: +data.find((s) => s[4] >= 0 && s[2] !== '3931,1232')[4].toFixed(2),
      maxMs: +Math.max(...delta).toFixed(2),
      medianMs: pct(delta, 0.5),
      p95Ms: pct(delta, 0.95),
      cpuMedianMs: pct(cpu, 0.5),
      cpuP95Ms: pct(cpu, 0.95),
      over25: delta.filter((d) => d > 25).length,
      fallback: data.filter((d) => d[3] !== '0').length,
      end: data.at(-1)[2],
    };
    results.push(stats);
    console.log(stats);
  }
  writeFileSync(dir + 'dist/' + label + '.json', JSON.stringify(results, null, 2));
} finally {
  await browser.close();
  server.close();
}
