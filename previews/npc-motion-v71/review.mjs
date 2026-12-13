import sharp from 'sharp';
import { readFileSync, writeFileSync, existsSync, mkdirSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { out } from './source.mjs';
mkdirSync('dist', { recursive: true });
const read = (f) => readFileSync(f, 'utf8'),
  enc = (f) => readFileSync(f).toString('base64');
const { cast } = JSON.parse(read(out + 'manifest.json'));
const items = [];
const pages = [];
for (const [dir, f] of [
  ['quest-ui-v71', 'Quest'],
  ['map-ui-v71', 'Map'],
]) {
  execFileSync(process.execPath, ['offline.mjs'], { cwd: '../' + dir, stdio: 'inherit' });
  pages.push(enc('../' + dir + '/dist/' + f + '-v71.html'));
}
const scenes = ['guild', 'forge', 'market', 'gate', 'garden', 'store', 'mill', 'range'];
for (const [i, s] of Object.values(cast).entries()) {
  const bg = await sharp('../village-v69/evidence/' + scenes[i] + '.jpg')
    .extract({ left: 580, top: 80, width: 752, height: 518 })
    .resize(448)
    .blur(4.5)
    .modulate({ brightness: 0.87, saturation: 0.76 })
    .jpeg({ quality: 88 })
    .toBuffer();
  const thumb = 'dist/' + s.id + '.webp';
  if (!existsSync(thumb) || statSync(thumb).mtimeMs < statSync(out + s.file).mtimeMs)
    await sharp(out + s.file)
      .webp({ quality: 85, alphaQuality: 90, effort: 3 })
      .toFile(thumb);
  items.push({
    ...s,
    bg: 'data:image/jpeg;base64,' + bg.toString('base64'),
    texture: 'data:image/webp;base64,' + enc(thumb),
  });
}
const html = read('review.html')
  .replace('FONT_DATA', () => enc('../field-hud/prompt/Prompt-SemiBold.ttf'))
  .replace('FONT_TERMS', () => read('../field-hud/prompt/OFL.txt'))
  .replace('CREST', () => 'data:image/png;base64,' + enc('../../art/final/quest-ui-v71/guild-crest.png'))
  .replace('MOTION_JS', () => 'data:text/javascript;base64,' + enc(out + 'paint-npc.mjs'))
  .replace('CAST_DATA', () => JSON.stringify(items))
  .replace('PAGE_DATA', () => JSON.stringify(pages));
writeFileSync('dist/Team-v71.html', html);
console.log('Owner preview', Math.round(html.length / 1e6), 'MB');
