import {readFile, writeFile} from 'node:fs/promises';

const destination = process.argv[2];
if (!destination) throw new Error('Pass a destination HTML file.');
const template = await readFile(new URL('./index.html', import.meta.url), 'utf8');
const atlas = await readFile(new URL('../../art/final/warrior-v6/warrior.png', import.meta.url));
await writeFile(destination, template.replace('__ATLAS__', 'data:image/png;base64,' + atlas.toString('base64')));
