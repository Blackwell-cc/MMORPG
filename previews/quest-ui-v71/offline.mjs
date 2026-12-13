import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const root = '../../art/final/quest-ui-v71/';
mkdirSync('dist', { recursive: true });
if (!['clerk', 'noticeboard', 'meadow'].every((n) => existsSync('dist/' + n + '.jpg')))
  execFileSync(process.execPath, ['stage.mjs'], { stdio: 'inherit' });
const read = (f) => readFileSync(f, 'utf8');
const embed = (f, mime = 'image/png') => 'data:' + mime + ';base64,' + readFileSync(f).toString('base64');
export function build(template, portrait, meta) {
  const images = Object.fromEntries(Object.entries(meta.sprites).map(([k, s]) => [k, embed(root + s.file)]));
  for (const n of ['clerk', 'noticeboard', 'meadow']) images[n] = embed('dist/' + n + '.jpg', 'image/jpeg');
  images.portrait = 'data:image/png;base64,' + portrait.toString('base64');
  images.hall = embed('../../art/final/village-v69/guild-hall.png');
  return template
    .replace('PORTRAIT_MODULE', () => embed('../../art/final/npc-portraits-v72/paint-portrait.mjs', 'text/javascript'))
    .replace('FONT_MEDIUM', embed('../field-hud/prompt/Prompt-Medium.ttf', 'font/ttf'))
    .replace('FONT_BOLD', embed('../field-hud/prompt/Prompt-SemiBold.ttf', 'font/ttf'))
    .replace('FONT_LICENSE', () => read('../field-hud/prompt/OFL.txt'))
    .replace('/*ASSETS*/null', () => JSON.stringify({ images, meta }));
}
const html = build(
  read('demo.html'),
  readFileSync('../../art/final/village-npc-v70/guild-clerk.png'),
  JSON.parse(read(root + 'manifest.json')),
);
writeFileSync('dist/Quest-v71.html', html);
console.log('dist/Quest-v71.html');
