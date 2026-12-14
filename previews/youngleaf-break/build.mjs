import {createRequire} from 'node:module';
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {moves,start,records,trial} from './rules.mjs';
import {playerMaxHp} from '../../packages/shared/src/data/progression.ts';

const url=f=>new URL(f,import.meta.url);
const images={face:'../../art/final/warrior-v8/idle.png',parts:'../../art/raw/warrior-v2/rig.png',
  shield:'../../art/final/items-v93/png/azure-wolf-shield.png',atlas:'../monster-scale-v1/concepts.png',ground:'ground.webp'};
for(const [key,path] of Object.entries(images))
  images[key]='data:image/'+path.split('.').at(-1)+';base64,'+readFileSync(url(path)).toString('base64');
const monsters=records.map(({key,name,english,design:d},i)=>({
  key,name,english,scale:d.visual.heightVsWarrior,level:d.level,c:d.combat,
  runs:[1,d.level].map(level=>({level,hp:playerMaxHp(level),
    events:['basic','burst','slow'].map(pattern=>trial(i,level,pattern).events)}))
}));
const {build}=createRequire(import.meta.url)('esbuild');
const js=await build({entryPoints:[fileURLToPath(url('review.mjs'))],bundle:true,write:false,format:'iife',target:'chrome110'});
export const html=readFileSync(url('template.html'),'utf8').replace('/*APP*/',()=>
  'window.DATA='+JSON.stringify({images,monsters,moves,start}).replaceAll('<','\\u003c')+';\n'+js.outputFiles[0].text);
mkdirSync(url('dist/'),{recursive:true});
writeFileSync(url('dist/UPCLASS-Break.html'),html);
