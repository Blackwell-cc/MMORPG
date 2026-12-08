import{readFile,writeFile}from'node:fs/promises';
const image=await readFile('art/raw/warrior-v4/combo-idle.png');
const template=await readFile('previews/warrior-four-frame/index.html','utf8');
await writeFile(process.argv[2]||'previews/warrior-four-frame/standalone.html',template.replace('__IMAGE__','data:image/png;base64,'+image.toString('base64')));
