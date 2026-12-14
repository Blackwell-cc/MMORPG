import {mkdir,readFile,writeFile} from 'node:fs/promises';
const url=name=>new URL(name,import.meta.url);
const read=path=>readFile(url(path),'utf8');
const inline=async (path,type)=>'data:image/'+type+';base64,'+(await readFile(url(path))).toString('base64');
const keys=['leaf-slime','puffcap','sprout-bun','pebble-crab','acorn-beetle','rookie-goblin'];
const monsters=await Promise.all(keys.map(async key=>{
  const {name,design,approval}=JSON.parse(await read('../../data/Monster/'+key+'.json'));
  if(approval.scale!=='confirmed'||design.visual.scaleVersion!==2)throw Error(key+' scale');
  return {key,name,ratio:design.visual.heightVsWarrior,states:design.animations};
}));
const modules=await Promise.all(['glade','forest','shell'].map(async name=>
  'const '+name+'=(()=>{\n'+(await read(name+'.mjs')).replace('export function draw','function draw')+'\nreturn draw;})();'));
const [atlas,field,ui,script]=await Promise.all([inline('../monster-scale-v1/concepts.png','png'),inline('meadow.webp','webp'),read('template.html'),read('review.js')]);
const html=ui.replace('/*SCENE*/',()=>[
  'const data='+JSON.stringify({monsters,atlas,field})+';',...modules,script].join('\n'));
await mkdir(url('dist/'),{recursive:true});
await writeFile(url('dist/UPCLASS-Monsters.html'),html);
