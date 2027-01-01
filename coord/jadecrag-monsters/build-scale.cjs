const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { buildSync } = require('esbuild');
const root = path.resolve(__dirname, '../..');
const artRoot = process.env.UPCLASS_ART_ROOT || path.join(root, 'packages/client/public/art');
const motionAssets = process.argv.includes('--motion-assets');
const mapRoot = path.join(artRoot, 'jadecrag-valley-01');
const { JADECRAG_BASE: layout } = require(path.join(root, 'packages/shared/src/data/jadecrag-valley.generated.ts'));
const manifest = JSON.parse(fs.readFileSync(path.join(mapRoot, 'manifest.json')));
const data = file => `data:image/${path.extname(file).slice(1)};base64,${fs.readFileSync(file).toString('base64')}`;
const shots = [
  { name: 'เศษศิลาเขี้ยวทมิฬ', levels: '43–44', size: .60, xy: [1120, 2490], box: [0, 0, 379, 441], shadowY: 378, lift: 15 },
  { name: 'รากมารฉีกผา', levels: '44–46', size: .85, xy: [2950, 2770], box: [389, 0, 969, 441], shadowY: 365, lift: 0 },
  { name: 'เนตรผนึกบรรพกาล', levels: '45–47', size: 1, xy: [4630, 2250], box: [979, 0, 1536, 441], shadowY: 416, lift: 20 },
  { name: 'อสูรวังวนหยก', levels: '46–48', size: 1.15, xy: [1940, 3650], box: [0, 452, 379, 1024], shadowY: 983, lift: 0 },
  { name: 'เพชฌฆาตศิลาหยก', levels: '48–51', size: 1.45, xy: [6900, 2180], box: [389, 452, 909, 1024], shadowY: 942, lift: 0 },
  { name: 'มฤตยูรอยแยกหยก', levels: '50–53', size: 1.55, xy: [6660, 1120], box: [919, 452, 1536, 1024], shadowY: 932, lift: 8 },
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
}
const lineup = { xy: [3640, 870], commands: mapCommands(3640, 792, 1800, 350) };
const files = Object.fromEntries([...new Set([...shots, lineup].flatMap(p => p.commands.map(c => c.s.file)))].map(file => [file, data(path.join(mapRoot, file))]));
const pack = { shots, lineup, files, viewWidth, viewHeight, motionAssets, sheet: data(path.join(__dirname, 'concept-v2.png')), face: data(path.join(artRoot, 'v62/warrior/idle.png')), parts: data(path.join(artRoot, 'v99g/rig.png')) };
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
    const outputs = await page.evaluate(() => ({ failure: window.failure, checks: window.checks, scale: window.scalePreview, lineup: window.lineupPreview, motionAssets: window.motionAssets }));
    assert.equal(outputs.failure, undefined);
    assert.equal(errors.length, 0, errors.join('\n'));
    assert.equal(outputs.checks.monsters.length, 6);
    assert.ok(outputs.checks.heroHeight >= 110 && outputs.checks.heroHeight <= 140);
    if (motionAssets) {
      const dir = path.join(__dirname, 'motion/assets');
      fs.mkdirSync(dir, {recursive:true});
      for (const [file,uri] of Object.entries(outputs.motionAssets)) fs.writeFileSync(path.join(dir,file),Buffer.from(uri.split(',')[1],'base64'));
      console.log('Exported',Object.keys(outputs.motionAssets).length,'motion assets');
      return;
    }
    for (const key of ['scale', 'lineup']) fs.writeFileSync(path.join(__dirname, `${key}.jpg`), Buffer.from(outputs[key].split(',')[1], 'base64'));
    fs.writeFileSync(path.join(__dirname, 'scale-checks.json'), JSON.stringify(outputs.checks, null, 2) + '\n');
    console.log(outputs.checks);
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
