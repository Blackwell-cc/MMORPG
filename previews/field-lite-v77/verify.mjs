import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { assets, commit, fromPreview, out, rights, root, sha, sharp } from './source.mjs';
import { inspectFrames, comparison } from './screen.mjs';

const { chromium } = fromPreview('playwright');
const manifest = JSON.parse(readFileSync(out + 'manifest.json'));
assert.equal(manifest.sourceCommit, commit);
assert.equal(manifest.rights, rights);
assert.equal(manifest.status, 'proposal');
assert.deepEqual(Object.keys(manifest.files), assets.map((s) => s.previous));
const clientRoot = process.argv[2]; // Optional, read-only packages/client/public/art.
const client = clientRoot && JSON.parse(readFileSync(join(clientRoot, 'v62/manifest.json')));
if (client) assert.equal(client.sourceCommit, commit);

async function checkNative(png, packed, s) {
  for (const [buf, format] of [[png, 'png'], [packed, 'webp']]) {
    const m = await sharp(buf).metadata();
    assert.deepEqual([m.width, m.height], s.size);
    assert.equal(m.hasAlpha, s.hasAlpha);
    assert.equal(m.format, format);
    assert.equal(m.space, 'srgb');
  }
  const raw = (buf) => sharp(buf).ensureAlpha().raw().toBuffer();
  const a = await raw(png), b = await raw(packed);
  let weight = 0, color = 0, luma = 0;
  for (let i = 0; i < a.length; i += 4) {
    if (a[i + 3] !== b[i + 3]) assert.fail(s.id + ' changed alpha at pixel ' + i / 4);
    const w = (a[i + 3] / 255) ** 2;
    const r = a[i] - b[i], g = a[i + 1] - b[i + 1], blue = a[i + 2] - b[i + 2];
    color += w * (r * r + g * g + blue * blue) / 3;
    luma += w * (0.2126 * r + 0.7152 * g + 0.0722 * blue) ** 2;
    weight += w;
  }
  const db = (e) => +(10 * Math.log10(255 ** 2 * weight / e)).toFixed(2);
  return { alphaMismatches: 0, rgbDb: db(color), lumaDb: db(luma) };
}

const report = { ...manifest.totals, files: [] };
const browser = await chromium.launch({ channel: 'chrome', args: ['--disable-background-networking'] });
try {
  const page = await browser.newPage({ offline: true });
  const img = (type, buf) => 'data:image/' + type + ';base64,' + buf.toString('base64');
  for (const asset of assets) {
    const s = manifest.files[asset.previous];
    const png = readFileSync(root + s.source), webp = readFileSync(out + s.file);
    const meta = await sharp(png).metadata();
    assert.deepEqual(s, {
      ...asset, size: [meta.width, meta.height], hasAlpha: meta.hasAlpha,
      sourceBytes: png.length, bytes: webp.length, sha256: sha(webp),
    });
    assert.equal(sha(png), s.sourceSha256);
    if (client) {
      const src = client.files.find((f) => 'v62/' + f.file === s.previous);
      assert.equal(src.source, s.source);
      assert.equal(src.sha256, s.sourceSha256);
      assert.equal(sha(readFileSync(join(clientRoot, s.previous))), s.sourceSha256);
    }
    const native = await checkNative(png, webp, s);
    const screen = await page.evaluate(inspectFrames, { s, images: [img('png', png), img('webp', webp)] });
    const reductionPercent = +((1 - s.bytes / s.sourceBytes) * 100).toFixed(2);
    assert(reductionPercent >= 69, s.id + ' file size');
    report.files.push({ id: s.id, sourceBytes: s.sourceBytes, bytes: s.bytes, reductionPercent, native, screen });
    console.log(s.id, reductionPercent, native, screen);
  }
  const font = readFileSync(root + 'previews/field-hud/prompt/Prompt-SemiBold.ttf');
  const picture = await page.evaluate(comparison, 'data:font/ttf;base64,' + font.toString('base64'));
  const data = Buffer.from(picture.split(',')[1], 'base64');
  const sheet = await sharp(data).webp({ lossless: true, effort: 3 }).toBuffer();
  writeFileSync(new URL('comparison.webp', import.meta.url), sheet);
} finally {
  await browser.close();
}
for (const key of ['sourceBytes', 'bytes'])
  assert.equal(report[key], report.files.reduce((n, s) => n + s[key], 0));
report.reductionPercent = +((1 - report.bytes / report.sourceBytes) * 100).toFixed(2);
assert(report.reductionPercent >= 70);
for (const { native, screen, id } of report.files) {
  assert(native.rgbDb >= 34 && native.lumaDb >= 37, id + ' native quality');
  assert(screen.minRgbDb >= 38, id + ' rendered quality');
}
writeFileSync(new URL('report.json', import.meta.url), JSON.stringify(report, null, 2) + '\n');
console.log('PASS', report.reductionPercent, client ? 'including v62 in public/art' : 'from visual sources');
