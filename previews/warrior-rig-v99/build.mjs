// Build a single self-contained offline review. No game server or CDN.
import { readFileSync,writeFileSync } from 'node:fs';
import { read,here,out,paths,fonts } from './io.mjs';
import { rise } from './rise.mjs';
import { createHash } from 'node:crypto';
import { village,slots as legacy } from '../warrior-gear-v98/assets.mjs';
const slots=legacy.slice(0,4);
const files=paths;
const manifest={
  status:'proposal',format:'2D skeletal animation, no action atlases',faces:'right + mirrored left',anchor:[0,0],unit:'art px, angle degrees, time ms',
  keys:slots.map(([bit,slot,name,id])=>({bit,slot,name,id})),
  frozenCommit:'5b6d76a4c85a037b9f4b765564d38f19e1388eb9',outfitSha256LF:'e00906c2910e23cb86302d03e7bb69cd0ac7aae4f6cf2d4780f7b5d0471f923f',
  files:['skeleton.mjs','wardrobe.mjs','original.mjs','io.mjs'],addedAction:'rise.mjs',
  timesMs:rise.timesMs,order:['start','swing','visual contact','end'],durationS:rise.duration/1000,
  sources:{...paths,crest:'art/final/quest-ui-v71/guild-crest.png',town:'art/final/village-v69/',fonts,license:fonts+'OFL.txt'},
  rights:'Existing project artwork, original articulated components and motion for UPCLASS Online. Prompt under SIL OFL. Preview only.'
};
const htmlPath=process.argv[2]||out+'V99.html';
const file=name=>readFileSync(here+name,'utf8');
const png=path=>'data:image/png;base64,'+read(path).toString('base64');
const town='data:image/webp;base64,'+(await village()).toBuffer('image/webp',91).toString('base64');
const urls=Object.fromEntries(Object.entries(files).map(([key,path])=>[key,png(path)]));
const buttons=slots.map(([bit,label,name,icon])=>
  '<button class="gear" data-bit="'+bit+'"><img alt="" src="'+png('art/final/items-v93/png/'+icon+'.png')+'"><span><small>'+label+'</small>'+name+'</span><b aria-hidden="true"></b></button>');
// Scope each module so private functions (e.g. the two leg helpers) never shadow each other.
const lib=['skeleton','original','wardrobe','rise','stage'].map(name=>{
  const src=file(name+'.mjs');
  const names=[...src.matchAll(/^export (?:const|function) (\w+)/gm)].map(m=>m[1]).join(',');
  return 'const {'+names+'}=(()=>{\n'+src.replace(/^import .*$/gm,'').replace(/^export /gm,'')+'\nreturn {'+names+'};})();';
}).join('\n');
const tokens={
 MEDIUM:read(fonts+'Prompt-Medium.ttf').toString('base64'),BOLD:read(fonts+'Prompt-SemiBold.ttf').toString('base64'),
 TOWN:town,CREST:png(manifest.sources.crest),ITEMS:buttons.join('\n'),
 URLS:JSON.stringify({...urls,town}),LIB:lib,PLAYER:file('player.js'),OFL:read(fonts+'OFL.txt').toString()
};
if(createHash('sha256').update(file('wardrobe.mjs').replace(/\r\n/g,'\n')).digest('hex')!==manifest.outfitSha256LF)throw Error('Changed outfit. Do not label this review as unchanged.');
const html=file('template.html').replace(/@([A-Z]+)/g,(_,k)=>tokens[k]??_);
writeFileSync(htmlPath,html.replace(/\r\n/g,'\n'));
writeFileSync(here+'manifest.json',JSON.stringify(manifest,null,2)+'\n');
console.log('V99 offline',htmlPath,Buffer.byteLength(html));
