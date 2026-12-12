// Produce one offline, portable HTML file. The source modules remain independent.
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
const output = process.argv[2]
  ? resolve(process.argv[2])
  : fileURLToPath(new URL('./dist/index.html', import.meta.url));
process.chdir(fileURLToPath(new URL('.', import.meta.url)));
const read = (f) => readFileSync(f, 'utf8');
const json = (f) => JSON.parse(read(f));
const art = '../../art/final/',
  m = art + 'meadow-v63/';
const map = json(m + 'manifest.json'),
  layout = json(m + 'meadow-01.layout.json');
const files = {
  idle: 'warrior-v8/idle.png',
  run: 'warrior-v8/run.png',
  shadow: 'warrior-v8/shadow.png',
  slime: 'warrior-preview/slime.png',
  coin: 'coin-v63/coin.png',
};
const actions = {};
for (const k of ['down', 'hold', 'rise']) {
  const dir = 'warrior-' + k + '-v63/';
  actions[k] = json(art + dir + 'manifest.json');
  files[k] = dir + actions[k].file;
}
for (const v of [...map.tiles, ...Object.values(map.sprites), map.minimap, map.shadow])
  files[v.id] = 'meadow-v63/' + v.file;
const data = {};
for (const file of new Set(Object.values(files)))
  data[file] = 'data:image/png;base64,' + readFileSync(art + file).toString('base64');
const inline = read('index.html')
  .replace(
    '__FONT__',
    'data:font/ttf;base64,' + readFileSync('../field-hud/prompt/Prompt-SemiBold.ttf').toString('base64'),
  )
  .replace('/*DEMO*/', () =>
    [
      'const payload=' + JSON.stringify({ map, layout, actions, files, data }) + ';',
      read('../../art/fx/field-v63.mjs'),
      read('demo.mjs'),
    ].join('\n'),
  );
mkdirSync(resolve(output, '..'), { recursive: true });
writeFileSync(
  output,
  inline.replace(
    '</head>',
    () =>
      '<script type="text/plain" id="prompt-license">' +
      read('../field-hud/prompt/OFL.txt') +
      '</script></head>',
  ),
);
console.log(output);
