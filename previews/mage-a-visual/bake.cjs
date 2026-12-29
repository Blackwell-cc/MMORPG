const fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright'),es=require(path.resolve('node_modules/esbuild'));
const p='previews/mage-a-visual/',c='packages/client/',w=c+'src/art/world/';
const data=f=>'data:image/png;base64,'+fs.readFileSync(f).toString('base64');
const bundle=(contents)=>es.buildSync({stdin:{contents,resolveDir:process.cwd(),loader:'ts'},bundle:true,write:false,outdir:'tmp',alias:{'@upclass/shared':path.resolve('packages/shared/src')},external:['/art/*','/audio/*'],define:{'process.env':'{}','import.meta.url':'"http://preview/"','import.meta.env.BASE_URL':'"/"','import.meta.env.DEV':'false','import.meta.env.PROD':'true'},loader:{'.webp':'dataurl','.png':'dataurl','.woff':'dataurl','.mp3':'dataurl'},format:'iife',target:'es2022',logLevel:'error',logLimit:2}).outputFiles;
(async()=>{const b=await chromium.launch({channel:'chrome'});try{const page=await b.newPage({viewport:{width:1366,height:820}});
 page.on('pageerror',e=>console.error(e.stack.slice(0,250)));
 const source=bundle("import {costume} from './"+p+"skin.mjs';import * as studio from './"+w+"codex/archer/archer.mjs';import {magePose} from './"+w+"mage-motion.ts'; window.parts={costume,studio,magePose}")[0].text;
 await page.addScriptTag({content:source});
 const layout=JSON.parse(fs.readFileSync(p+'atlas.json','utf8'));
 const original=fs.readFileSync(p+'skin.mjs','utf8');
 const body=original.slice(original.indexOf('function piece('),original.indexOf('  function back(')).replace('export function costume','function costume');
 await page.addScriptTag({content:body+' return {'+layout.map(v=>v[0]).join(',')+'}};window.sources=costume'});
 const atlas=await page.evaluate(async ([layout,urls])=>{
 const images=await Promise.all(urls.map(async url=>{const im=new Image;im.src=url;await im.decode();return im}));
 const q=document.createElement('canvas');q.width=1192;q.height=968;
 const parts=window.sources(...images);
 for(const [id,x,y,w,h] of layout)parts[id](q.getContext('2d'),x,y,w,h);
 return q.toDataURL('image/webp',.98).split(',')[1]
 },[layout,[data(p+'approved.png'),data(p+'garments.png')]]);
 fs.writeFileSync(w+'codex/mage/mage-a.webp',Buffer.from(atlas,'base64'));
 const pics=await page.evaluate(async urls=>{
 const {costume,studio,magePose}=window.parts,kit=studio.defaults.mage;
 const imgs=await Promise.all(urls.map(async url=>{const im=new Image;im.src=url;await im.decode();return im}));
 const draw=costume(...imgs),pose=magePose(studio,{kit,moving:false,time:500,gait:'jog',walked:0,carry:0});
 function picture(width,height,x,y,s,fmt='image/webp'){
 const q=document.createElement('canvas');q.width=width;q.height=height;const g=q.getContext('2d');g.translate(x,y);g.scale(s,s);draw(g,pose,kit,1,false);return q.toDataURL(fmt,.97).split(',')[1]}
 return [picture(512,512,259,489,.9),picture(388,524,204,507,1,'image/png')]
 },[data(p+'approved.png'),data(p+'garments.png')]);
 const names=[c+'public/art/mage-career/mage.webp',w+'codex/mage/stand-a.png'];pics.forEach((pic,i)=>fs.writeFileSync(names[i],Buffer.from(pic,'base64')));
}finally{await b.close()}})()
