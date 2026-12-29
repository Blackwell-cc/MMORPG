const fs=require('fs'), {createRequire}=require('module'),cwd=process.cwd(),here=__dirname+'/', req=createRequire(cwd+'/package.json');
const {chromium}=require(process.env.UPCLASS_PLAYWRIGHT||'playwright');
const pub='packages/client/public/art/', area=pub+'hollowwood/',art=req('./'+area+'manifest.json');
(async()=>{const {outputFiles}=await req("esbuild").build({stdin:{contents:"import {RigState} from './packages/client/src/art/world/warrior-rig.ts';import {UNIT} from './packages/client/src/art/world/units.ts';import {HOLLOWWOOD_01 as map} from './packages/shared/src/data/hollowwood.generated.ts';import {compileCollision,isBlocked} from './packages/shared/src/rules/collision.ts';import {stockMain,stockOff,stockBody,stockLegs} from './packages/client/src/logic/warrior-look.ts';window.actor={bits:stockMain+stockOff+stockBody+stockLegs,RigState,UNIT,map,compileCollision,isBlocked}",resolveDir:cwd},bundle:true,write:false,platform:"browser",format:'iife',logLevel:'silent',plugins:[{name:'pub',setup(b){b.onResolve({filter:/^\/art\//},a=>({path:require('path').join(cwd,'packages/client/public',a.path.split('?')[0])}))}}],loader:{'.webp':'dataurl','.png':'dataurl','.jpg':'dataurl','.svg':'dataurl'},define:{"process.env":"{}","import.meta.url":'"http://localhost/"',"import.meta.env.BASE_URL":'"/"',"import.meta.env.DEV":"false"}});
const src=f=>'data:image/'+f.split('.').at(-1)+';base64,'+fs.readFileSync(f).toString('base64');
const files={idle:src(pub+'v62/warrior/idle.png'),rig:src(pub+'v99g/rig.png'),wolfShield:src(pub+'v93-extra/azure-wolf-shield.png')};
const cam=[2190,1680,1500,920];
for(const t of art.tiles)if(t.x<cam[0]+cam[2]&&t.x+t.worldWidth>cam[0]&&t.y<cam[1]+cam[3]&&t.y+t.worldHeight>cam[1])files[t.file]=src(area+t.file);
for(const t of [...Object.values(art.sprites),art.shadow])if(fs.existsSync(area+t.file))files[t.file]=src(area+t.file);
const browser=await chromium.launch({channel:'chrome',headless:true});try{
const page=await browser.newPage();page.on('pageerror',e=>console.error(e.stack));page.on('console',m=>console.log(m.text()));await page.addScriptTag({content:outputFiles[0].text});
const results=await page.evaluate(async ({files,art,cam})=>{
const {RigState,UNIT,map,compileCollision,isBlocked}=window.actor,world=compileCollision(map),[ox,oy,w,h]=cam;
const imgs={};await Promise.all(Object.entries(files).map(async([id,src])=>{const im=imgs[id]=new Image();im.src=src;await im.decode()}));
function cv(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;let t=c.getContext('2d',{willReadFrequently:true}); t.imageSmoothingQuality='high';return t}
const ground=cv(w,h);ground.translate(-ox,-oy);
for(const t of art.tiles)if(imgs[t.file])ground.drawImage(imgs[t.file],t.x,t.y,t.worldWidth,t.worldHeight);
const props=map.props.filter(o=>o.x>ox-550&&o.x<ox+w+550&&o.y>oy-350&&o.y<oy+h+700).sort((a,b)=>a.y-b.y);
for(const o of props){let s=art.sprites[o.id];if(s.shadow){let [sw,sh]=s.shadow;ground.drawImage(imgs[art.shadow.file],o.x-sw,o.y-sh,2*sw,2*sh)}}
for(let layer of ['deck','depth'])for(const o of props){let s=art.sprites[o.id];if(s.layer!==layer)continue;const k=s.worldHeight/s.cell[1];ground.save();ground.translate(o.x,o.y);if(o.flip)ground.scale(-1,1);ground.drawImage(imgs[s.file],-s.anchor[0]*k,-s.anchor[1]*k,s.worldWidth,s.worldHeight);ground.restore()}
const images={};const save=(name,c)=>images[name]=c.canvas.toDataURL('image/png').split(',')[1];
save('field',ground);
const sheet=cv(8*180,3*168);
for(let k=0;k<2;k++){
 const actor=new RigState();
 for(let i=-8;i<(k?16:8);i++){
 const id=k?i+8:i;
 const c=cv(180,168);c.translate(90,147);c.scale(UNIT,UNIT);
 actor.draw({wx:k?i*11:0,wy:0,life:{kind:'alive'},facing:1,rigBits:window.actor.bits,isSelf:true,walkIntent:!!k,moving:!!k},c,imgs,(i+8)*(k?0.048:0.18),0,0,null,false);
 if(i>=0)sheet.drawImage(c.canvas,id%8*180,Math.floor(id/8)*168);
 }
}
save('warrior',sheet);return images
},{files,art,cam});for(const [name,b] of Object.entries(results))fs.writeFileSync(here+name+'.png',Buffer.from(b,'base64'));
}finally{await browser.close()}})().catch(e=>{console.error(e.stack?.slice(0,1500));process.exitCode=1});
