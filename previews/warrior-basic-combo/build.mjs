import { readFile, writeFile } from 'node:fs/promises';

const destination = process.argv[2];
if (!destination) throw new Error('Pass the standalone HTML path.');
const source = {
  idle: 'art/final/warrior-v8/idle.png',
  run: 'art/final/warrior-v8/run.png',
  shadow: 'art/final/warrior-v8/shadow.png',
  combo: 'art/raw/warrior-v2/combo.png',
  between: 'art/raw/warrior-v2/between.png',
  slime: 'art/final/warrior-preview/slime.png',
};
const images = Object.fromEntries(await Promise.all(Object.entries(source).map(async ([key, path]) => {
  const png = await readFile(new URL('../../' + path, import.meta.url));
  return [key, 'data:image/png;base64,' + png.toString('base64')];
})));
const read = name => readFile(new URL('./' + name, import.meta.url), 'utf8');
const [template, combat, app] = await Promise.all([read('index.html'), read('combat.mjs'), read('app.mjs')]);
const script = combat.replace(/^export /gm, '') + '\n' + app.replace(/^import .*\r?\n/, '');
await writeFile(destination, template
  .replace('__IMAGES__', () => JSON.stringify(images))
  .replace('__SCRIPT__', () => script));
