import {readFile, writeFile} from 'node:fs/promises';

const destination = process.argv[2];
if (!destination) throw new Error('Pass a destination HTML file.');
const template = await readFile(new URL('./index.html', import.meta.url), 'utf8');
const readAtlas = async version => {
  const png = await readFile(new URL('../../art/final/'+version, import.meta.url));
  return 'data:image/png;base64,' + png.toString('base64');
};
const [walk, run] = await Promise.all([
  readAtlas('warrior-v6/warrior.png'),
  readAtlas('warrior-v7/run.png'),
]);
await writeFile(destination, template.replace('__ATLAS__', walk).replace('__RUN_ATLAS__', run));
