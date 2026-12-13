import {readFile,writeFile} from 'node:fs/promises';
const destination=process.argv[2];
const preview=(process.argv.includes('--loot')||process.argv.includes('--level-up'))?'loot':process.argv.includes('--starter-slime')?'starter-slime':process.argv.includes('--slime-slam')?'slime-slam':'warrior';
if(!destination)throw new Error('Pass the standalone HTML path.');
const paths={
  field:'art/final/skill-vfx/ground.jpg',
  run:'art/final/warrior-v8/run.png',
  idle:'art/final/warrior-v8/idle.png',
  shadow:'art/final/warrior-v8/shadow.png',
  combo:'art/raw/warrior-v2/combo.png',
  between:'art/raw/warrior-v2/between.png',
  slime:'art/final/warrior-preview/slime.png',
  thrustFx:'art/final/warrior-target-lock/thrust.png',
  hitFx:'art/final/warrior-target-lock/hit-spark.png',
  warriorHurtFx:'art/final/warrior-receive-hit/blunt-hit.png',
};
const images=Object.fromEntries(await Promise.all(Object.entries(paths).map(async([id,path])=>{
  const file=await readFile(new URL('../../'+path,import.meta.url));
  return [id,'data:image/'+(path.endsWith('.jpg')?'jpeg':'png')+';base64,'+file.toString('base64')];
})));
const license=await readFile(new URL('../../art/final/warrior-target-lock/LICENSE',import.meta.url),'utf8');
const combatAssets=new URL('../../art/final/warrior-combat-feedback/',import.meta.url);
const [font,fontLicense]=await Promise.all(['fredoka-combat.woff','OFL.txt'].map(file=>readFile(new URL(file,combatAssets))));
const read=name=>readFile(new URL('./'+name,import.meta.url),'utf8');
const [html,...src]=await Promise.all(['index.html','equipment.mjs','wardrobe-fit.mjs','wardrobe.mjs','sim.mjs','effects.mjs','ground-effects.mjs','audio.mjs','slime-slam.mjs','starter-slime.mjs','warrior-hurt.mjs','level-up.mjs','loot.mjs','app.mjs'].map(read));
await writeFile(destination,html.replace('__LEVEL__',String(process.argv.includes('--level-up'))).replaceAll('__PREVIEW__',preview).replace('__FX_CREDITS__',()=>license.trim()+'\n\n'+fontLicense.toString('utf8').trim()).replace('__COMBAT_FONT__','data:font/woff;base64,'+font.toString('base64')).replace('__ATLAS__',()=>JSON.stringify(images)).replace('__CODE__',()=>
  src.map(source=>source.replace(/^import .*\r?\n/gm,'').replace(/^export /gm,'')).join('\n')));
