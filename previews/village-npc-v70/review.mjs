import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { old, out, regions } from './reference.mjs';
import sharp from 'sharp';
const base64 = (f) => readFileSync(f).toString('base64');
const { cast } = JSON.parse(readFileSync(out + 'manifest.json'));
const faces = [];
const scenes = ['guild', 'forge', 'market', 'gate', 'garden', 'store', 'mill', 'range'];
for (const [i, r] of regions.entries()) {
  const s = cast[r.id],
    bytes = await sharp('../village-v69/evidence/' + scenes[i] + '.jpg')
      .extract({ left: 520, top: 42, width: 848, height: 505 })
      .resize(380)
      .blur(5)
      .modulate({ saturation: 0.72, brightness: 0.89 })
      .jpeg({ quality: 87 })
      .toBuffer();
  faces.push({
    ...s,
    bg: 'data:image/jpeg;base64,' + bytes.toString('base64'),
    sources: [old, out].map((dir) => 'data:image/png;base64,' + base64(dir + s.file)),
    cx: (r.left + 96) / s.cell[0],
    cy: (r.top + 96) / s.cell[1],
  });
}
const html = readFileSync('index.html', 'utf8')
  .replace('/*SPRITES*/', () => JSON.stringify(faces))
  .replace('PROMPT_FONT', () => base64('../field-hud/prompt/Prompt-SemiBold.ttf'))
  .replace('FONT_TERMS', () => readFileSync('../field-hud/prompt/OFL.txt', 'utf8'));
mkdirSync('dist', { recursive: true });
writeFileSync('dist/NPC-v70.html', html);
console.log('dist/NPC-v70.html');
