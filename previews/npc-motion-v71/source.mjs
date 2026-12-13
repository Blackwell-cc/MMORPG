import sharp from 'sharp';
import { readFileSync, mkdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
export const old = '../../art/final/village-npc-v70/',
  out = '../../art/final/npc-motion-v71/';
export const cast = Object.values(JSON.parse(readFileSync(old + 'manifest.json')).cast);
export const centres = [
  [154, 128],
  [164, 118],
  [133, 134],
  [167, 127],
  [157, 107],
  [168, 112],
  [155, 114],
  [192, 123],
];
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  mkdirSync('dist', { recursive: true });
  const faces = [],
    full = [];
  for (const [i, s] of cast.entries()) {
    const [x, y] = centres[i];
    const input = await sharp(old + s.file)
      .extract({ left: x - 96, top: y - 96, width: 192, height: 192 })
      .resize(384)
      .png()
      .toBuffer();
    faces.push({ input, left: (i % 4) * 384, top: (i >> 2) * 384 });
    full.push({ input: old + s.file, left: (i % 4) * 320, top: (i >> 2) * 500 });
  }
  await sharp({ create: { width: 1536, height: 768, channels: 4, background: '#00000000' } })
    .composite(faces)
    .png()
    .toFile('sources/open.png');
  await sharp({ create: { width: 1280, height: 1000, channels: 3, background: '#c8b799' } })
    .composite(full)
    .png()
    .toFile('dist/actors.png');
}
