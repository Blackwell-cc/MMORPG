import sharp from 'sharp';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
export const old = '../../art/final/village-v69/',
  out = '../../art/final/village-npc-v70/';
export const village = JSON.parse(readFileSync(old + 'manifest.json'));
export const sheet = JSON.parse(readFileSync('../village-v69/sources/reference.json')).atlas.sprites;
// Each square covers the whole face and recognisable portions of the hair or hat.
export const centres = [
  [227, 144],
  [602, 134],
  [952, 144],
  [1342, 144],
  [210, 634],
  [594, 635],
  [966, 634],
  [1370, 640],
];
export const patch = 192;
export const regions = sheet.map(({ id, rect: [x, y] }, i) => ({
  id,
  left: centres[i][0] - 96 - x,
  top: centres[i][1] - 96 - y,
  width: patch,
  height: patch,
}));
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const edits = [];
  for (const [i, { id, ...region }] of regions.entries()) {
    const input = await sharp(old + id + '.png')
      .extract(region)
      .resize(384)
      .png()
      .toBuffer();
    edits.push({ input, left: (i % 4) * 384, top: Math.floor(i / 4) * 384 });
  }
  await sharp({ create: { width: 1536, height: 768, channels: 4, background: '#00000000' } })
    .composite(edits)
    .png()
    .toFile('sources/faces-v69.png');
}
