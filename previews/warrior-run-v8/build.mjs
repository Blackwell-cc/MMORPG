import { readFile, writeFile } from 'node:fs/promises';

const destination = process.argv[2];
if (!destination) throw new Error('Pass the destination HTML file.');
const assetFolder = new URL('../../art/final/warrior-v8/', import.meta.url);
const template = await readFile(new URL('./index.html', import.meta.url), 'utf8');
const sources = { ATLAS: 'idle.png', RUN_ATLAS: 'run.png', SHADOW: 'shadow.png' };
let html = template;
for (const [marker, filename] of Object.entries(sources)) {
  const image = await readFile(new URL(filename, assetFolder));
  html = html.replace('__' + marker + '__', 'data:image/png;base64,' + image.toString('base64'));
}
await writeFile(destination, html);
