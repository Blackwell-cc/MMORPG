import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { bundle } from '../mage-b-fit/bridge.mjs';

const here = new URL('./',import.meta.url);
const sources = {
  'spell-art.png':'spell-art.png',
  'upgrade-icons.png':'upgrade-icons.png',
  'tier-3-icons.png':'tier-3-icons.png',
  'art/proposals/mage-prism/field.webp':'../../art/proposals/mage-prism/field.webp',
  'art/proposals/mage-prism/leaf.png':'../../art/proposals/mage-prism/leaf.png',
  'art/final/warrior-v8/idle.png':'../../art/final/warrior-v8/idle.png',
  'art/raw/warrior-v2/rig.png':'../../art/raw/warrior-v2/rig.png',
  'art/final/items-v93/png/azure-wolf-shield.png':'../../art/final/items-v93/png/azure-wolf-shield.png',
  'art/final/warrior-v8/shadow.png':'../../art/final/warrior-v8/shadow.png',
};
async function embedded(path,mime) {
  return `data:${mime};base64,${(await readFile(new URL(path,here))).toString('base64')}`;
}
const assets = Object.fromEntries(await Promise.all(Object.entries(sources).map(async ([key,path]) =>
  [key,await embedded(path,path.endsWith('.webp')?'image/webp':'image/png')]
)));
const [html,app,font,license] = await Promise.all([
  readFile(new URL('index.html',here),'utf8'),
  bundle('../mage-541-bas/preview.mjs'),
  embedded('../field-hud/prompt/Prompt-SemiBold.ttf','font/ttf'),
  readFile(new URL('../field-hud/prompt/OFL.txt',here),'utf8'),
]);
const standalone = html.replace('../field-hud/prompt/Prompt-SemiBold.ttf',font)
  .replace('<script type="module" src="./preview.mjs"></script>',() =>
    `<script>globalThis.mageAssets=${JSON.stringify(assets)};</script>\n<script type="module">${app}</script>\n<!-- ${license} -->`);
const output = resolve(process.argv[2] ?? 'Mage-541-Bas.html');
await writeFile(output,standalone);
console.log(output);
