// Build a single self-contained offline review. No game server or CDN.
import { readFileSync,writeFileSync } from 'node:fs';
import { data,here,out,files } from './data.mjs';
import { read,village,slots,fonts,manifest } from './assets.mjs';
const htmlPath=process.argv[2]||out+'V98.html';
const file=name=>readFileSync(here+name,'utf8');
const png=path=>'data:image/png;base64,'+read(path).toString('base64');
const town='data:image/webp;base64,'+(await village()).toBuffer('image/webp',91).toString('base64');
const urls=Object.fromEntries(Object.entries(files).map(([key,path])=>[key,png(path)]));
const buttons=slots.map(([bit,label,name,icon])=>
  '<button class="gear" data-bit="'+bit+'"><img alt="" src="'+png('art/final/items-v93/png/'+icon+'.png')+'"><span><small>'+label+'</small>'+name+'</span><b aria-hidden="true"></b></button>');
const lib=['fittings','gear','scene'].map(name=>file(name+'.mjs').replace(/^import .*$/gm,'').replace(/^export /gm,'')).join('\n');
const tokens={
 MEDIUM:read(fonts+'Prompt-Medium.ttf').toString('base64'),BOLD:read(fonts+'Prompt-SemiBold.ttf').toString('base64'),
 TOWN:town,CREST:png(manifest.sources.crest),ITEMS:buttons.join('\n'),DATA:JSON.stringify(data),
 URLS:JSON.stringify({...urls,town}),LIB:lib,PLAYER:file('player.js'),OFL:read(fonts+'OFL.txt').toString()
};
const html=file('template.html').replace(/@([A-Z]+)/g,(_,k)=>tokens[k]??_);
writeFileSync(htmlPath,html.replace(/\r\n/g,'\n'));
writeFileSync(here+'manifest.json',JSON.stringify(manifest,null,2)+'\n');
console.log('V98 offline',htmlPath,Buffer.byteLength(html));
