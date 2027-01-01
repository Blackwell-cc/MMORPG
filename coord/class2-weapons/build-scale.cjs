const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');
const { buildSync } = require('esbuild');
const root = path.resolve(__dirname, '../..');
const artRoot = path.join(root, 'packages/client/public/art');
const mapRoot = path.join(artRoot, 'cloudwing-ridge-01');
const { CLOUDWING_BASE: layout } = require(path.join(root, 'packages/shared/src/data/cloudwing-ridge.generated.ts'));
const manifest = JSON.parse(fs.readFileSync(path.join(mapRoot, 'manifest.json')));
const { compileCollision, isBlocked } = require(path.join(root, 'packages/shared/src/rules/collision.ts'));
const collision = compileCollision(layout);
const data = file => `data:image/${path.extname(file).slice(1)};base64,${fs.readFileSync(file).toString('base64')}`;
const shots = [
  { name: 'ภูตเขี้ยวหมอก', levels: '50–52', size: .65, xy: [5510, 5650], box: [0, 0, 423, 446], shadowY: 2048, lift: 20 },
  { name: 'ศิลากลืนลม', levels: '52–54', size: .85, xy: [3790, 3500], box: [434, 0, 938, 446], shadowY: 2048, lift: 0 },
  { name: 'อสูรกรงปีก', levels: '54–56', size: 1.15, xy: [5880, 1840], box: [947, 0, 1536, 446], shadowY: 2048, lift: 0 },
  { name: 'อสรพิษผลึกเวหา', levels: '56–59', size: 1.10, xy: [10680, 1960], box: [0, 457, 423, 1024], shadowY: 2048, lift: 18 },
  { name: 'ระฆังยักษ์พายุ', levels: '59–62', size: 1.45, xy: [3710, 2370], box: [434, 457, 938, 1024], shadowY: 2048, lift: 0 },
  { name: 'กริฟฟอนทัณฑ์เมฆา', levels: '62–64', size: 1.55, xy: [7050, 1530], box: [947, 457, 1536, 1024], shadowY: 2048, lift: 0 },
];
const viewWidth = 600, viewHeight = 350;
function mapCommands(x, y, width, height) {
  const left = x - width / 2, top = y - height / 2;
  const intersects = (sx, sy, w, h) => sx < left + width && sx + w > left && sy < top + height && sy + h > top;
  const commands = manifest.tiles.filter(t => intersects(t.x, t.y, t.worldWidth, t.worldHeight)).map(s => ({ x: s.x, y: s.y, s }));
  for (const layer of ['water', 'deck', 'depth']) {
    for (const p of layout.props.filter(p => manifest.sprites[p.id]?.layer === layer).sort((a,b) => a.y - b.y)) {
      const s = manifest.sprites[p.id], k = s.worldHeight / s.cell[1];
      const left = p.x - (p.flip ? s.worldWidth - s.anchor[0] * k : s.anchor[0] * k);
      if (intersects(left, p.y - s.anchor[1] * k, s.worldWidth, s.worldHeight)) commands.push({ ...p, s });
    }
  }
  return commands;
}
for (const shot of shots) {
  shot.commands = mapCommands(shot.xy[0], shot.xy[1] - 78, viewWidth, viewHeight);
  assert.ok(shot.commands.length);
  assert.ok(!isBlocked(collision, shot.xy[0] - 138, shot.xy[1], 30), `${shot.name}: Warrior point blocked`);
  assert.ok(!isBlocked(collision, shot.xy[0] + 108, shot.xy[1], Math.round(32 * shot.size)), `${shot.name}: preview monster point blocked`);
}
const lineup = { xy: [5600, 4300], commands: mapCommands(5600, 4222, 1800, 350) };
const lineupCenters = [145, 360, 585, 815, 1055, 1300, 1560];
for (const [i, center] of lineupCenters.entries()) {
  const radius = i === 0 ? 30 : Math.round(32 * shots[i - 1].size);
  assert.ok(!isBlocked(collision, lineup.xy[0] - 900 + center, lineup.xy[1] + 13, radius), `lineup point ${i} blocked`);
}
const files = Object.fromEntries([...new Set([...shots, lineup].flatMap(p => p.commands.map(c => c.s.file)))].map(file => [file, data(path.join(mapRoot, file))]));
const motionAssets = process.argv.includes('--motion-assets');
const pack = { shots, lineup, files, viewWidth, viewHeight, motionAssets, sheet: data(path.join(__dirname, 'cloudwing-monsters-v2.png')), face: data(path.join(artRoot, 'v62/warrior/idle.png')), parts: data(path.join(artRoot, 'v99g/rig.png')) };
const bundle = buildSync({ entryPoints: [path.join(__dirname, 'render-scale.mjs')], bundle: true, write: false, format: 'iife' }).outputFiles[0].text;
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 1800, height: 840 } });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.setContent('<html><body><canvas></canvas></body></html>');
    await page.evaluate(p => { window.pack = p; }, pack);
    await page.addScriptTag({ content: bundle });
    await page.waitForFunction(() => window.ready || window.failure, { timeout: 30000 });
    const outputs = await page.evaluate(() => ({ failure: window.failure, checks: window.checks, scale: window.scalePreview, lineup: window.lineupPreview }));
    assert.equal(outputs.failure, undefined);
    assert.equal(errors.length, 0, errors.join('\n'));
    assert.equal(outputs.checks.monsters.length, 6);
    if (motionAssets) {
      const assets = await page.evaluate(() => window.motionAssets);
      const dest = path.join(__dirname, 'motion', 'assets'); fs.mkdirSync(dest, { recursive: true });
      for (const [name, image] of Object.entries(assets)) fs.writeFileSync(path.join(dest, name), Buffer.from(image.split(',')[1], 'base64'));
      assert.equal(Object.keys(assets).length, 13);
      console.log('Exported 6 neutral sprites, 6 clean map backgrounds and Warrior.');
      return;
    }
    outputs.checks.clearPreviewPoints = 19;
    outputs.checks.previewBodyRadius = 'Warrior 30; monster 32 × visual ratio for clearance check only';
    assert.ok(outputs.checks.heroHeight >= 110 && outputs.checks.heroHeight <= 140);
    for (const key of ['scale', 'lineup']) fs.writeFileSync(path.join(__dirname, `${key}.jpg`), Buffer.from(outputs[key].split(',')[1], 'base64'));
    fs.writeFileSync(path.join(__dirname, 'scale-checks.json'), JSON.stringify(outputs.checks, null, 2) + '\n');
    console.log(outputs.checks);
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
