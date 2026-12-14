// Build a single self-contained offline review. No game server or CDN.
import { readFileSync,writeFileSync } from 'node:fs';
import { read,here,out,paths,fonts } from './io.mjs';
import { rise } from '../warrior-rig-v99/rise.mjs';
import { createHash } from 'node:crypto';
import { village,slots as legacy } from '../warrior-gear-v98/assets.mjs';
import {posix} from 'node:path';
import {profiles,scale} from './gait.mjs';
const slots=legacy.slice(0,4);
const files=paths;
const manifest={
  status:'proposal',format:'2D skeletal animation, no action atlases',faces:'right + mirrored left',anchor:[0,0],unit:'art px, angle degrees, time ms',
  keys:slots.map(([bit,slot,name,id])=>({bit,slot,name,id})),
  referenceWardrobeCommit:'80779b3adc276f7fd442895c619d922f0164e4bb',referenceWardrobe:'../warrior-rig-v99b/wardrobe.mjs',
  files:['gait.mjs','stage.mjs','io.mjs'],baseRig:'../warrior-rig-v99/skeleton.mjs',
  comparison:'V99b matched phase, not real time',scale,profiles,boot:'single silhouette parameterized by ankle and knee',
  rise:{timesMs:rise.timesMs,order:['start','swing','visual contact','end'],durationS:rise.duration/1000},
  sources:{...paths,crest:'art/final/quest-ui-v71/guild-crest.png',town:'art/final/village-v69/',fonts,license:fonts+'OFL.txt'},
  rights:'Existing project artwork, original articulated components and motion for UPCLASS Online. Prompt under SIL OFL. Preview only.'
};
const htmlPath=process.argv[2]||out+'V99c.html';
const file=name=>readFileSync(here+name,'utf8');
const png=path=>'data:image/png;base64,'+read(path).toString('base64');
const town='data:image/webp;base64,'+(await village()).toBuffer('image/webp',91).toString('base64');
const urls=Object.fromEntries(Object.entries(files).map(([key,path])=>[key,png(path)]));
const buttons=slots.map(([bit,label,name,icon])=>
  '<button class="gear" data-bit="'+bit+'"><img alt="" src="'+png('art/final/items-v93/png/'+icon+'.png')+'"><span><small>'+label+'</small>'+name+'</span><b aria-hidden="true"></b></button>');
// Keep each script private. Resolve only the project's static named imports.
const modules=new Map();
const lib=['skeleton','original','wardrobe','rise','stage'].map(k=>'../warrior-rig-v99/'+k).concat(
  ['motion','wardrobe','stage'].map(k=>'../warrior-rig-v99b/'+k),['gait','stage']).map((path,i)=>{
  const id='v'+i;
  const src=file(path+'.mjs').replace(/^import \{(.+?)\} from '(.+?)\.mjs';/gm,(_,names,from)=>{
    const dep=posix.normalize(posix.join(posix.dirname(path),from));
    if(!modules.has(dep))throw Error('Unresolved import '+dep);
    return 'const {'+names.replaceAll(' as ',':')+'}='+modules.get(dep)+';';
  });
  const names=[...src.matchAll(/^export (?:const|function) (\w+)/gm)].map(m=>m[1]).join(',');
  modules.set(path,id);
  return 'const '+id+'=(()=>{\n'+src.replace(/^export /gm,'')+'\nreturn {'+names+'};})();';
}).join('\n')+'\nconst {drawScene,actions}='+modules.get('stage')+';';
const tokens={
 MEDIUM:read(fonts+'Prompt-Medium.ttf').toString('base64'),BOLD:read(fonts+'Prompt-SemiBold.ttf').toString('base64'),
 TOWN:town,CREST:png(manifest.sources.crest),ITEMS:buttons.join('\n'),
 URLS:JSON.stringify({...urls,town}),LIB:lib,PLAYER:file('player.js'),OFL:read(fonts+'OFL.txt').toString()
};
manifest.wardrobeSha256LF=createHash('sha256').update(file(manifest.referenceWardrobe).replace(/\r\n/g,'\n')).digest('hex');
const html=file('template.html').replace(/@([A-Z]+)/g,(_,k)=>tokens[k]??_);
writeFileSync(htmlPath,html.replace(/\r\n/g,'\n'));
writeFileSync(here+'manifest.json',JSON.stringify(manifest,null,2)+'\n');
console.log('V99c offline',htmlPath,Buffer.byteLength(html));
