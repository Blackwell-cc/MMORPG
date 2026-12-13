import {readFile,writeFile} from 'node:fs/promises';
const output=process.argv[2];
if(!output)throw new Error('Pass a destination for the standalone HTML.');
const readPath=(name)=>new URL(name,import.meta.url);
const files={field:'art/final/skill-vfx/ground.jpg',hero:'art/raw/characters/warrior/warrior-visual-anchor-v1.png',slime:'art/final/warrior-preview/slime.png'};
const assets=Object.fromEntries(await Promise.all(Object.entries(files).map(async ([key,rel])=>{
  const bytes=await readFile(readPath('../../'+rel));
  return [key,'data:image/'+(rel.endsWith('.jpg')?'jpeg':'png')+';base64,'+bytes.toString('base64')];
})));
const [html,style,...scripts]=await Promise.all(['index.html','style.css','catalog.mjs','range.mjs','app.mjs'].map(name=>readFile(readPath(name),'utf8')));
const code=scripts.map(source=>source.replace(/^import .*\r?\n/gm,'').replace(/^export /gm,'')).join('\n');
await writeFile(output,html.replace('__STYLE__',()=>style).replace('__ATLAS__',()=>JSON.stringify(assets)).replace('__CODE__',()=>code));
