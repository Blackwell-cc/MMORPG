import {readFileSync,writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {build} from 'esbuild';
import assert from 'node:assert/strict';
import {compileCollision,isBlocked} from '@upclass/shared/rules/collision.ts';
import {findRoute,RouteGrid} from '../../../../packages/client/src/logic/route.ts';
const dir='data/Monster/hollowwood-shapes/field-review/',root='art/final/hollowwood/',pub='packages/client/public/art/';
const read=f=>JSON.parse(readFileSync(f,'utf8'));
const map=read(root+'layout.json'),art=read(root+'runtime/manifest.json'),w=compileCollision(map),grid=new RouteGrid(w,{radius:16});
const {chromium}=createRequire(new URL('../../../../previews/npc-motion-v71/package.json',import.meta.url))(process.env.UPCLASS_PLAYWRIGHT||'playwright');
const draft=read(dir+'draft.json'),list=draft.options;
writeFileSync(dir+'options.js','// Generated from draft.json by render.mjs\nconst draft='+JSON.stringify(draft)+';\n');
for(const m of list)for(const x of [m.x,m.x-163]){
  const y=m.y;
  assert(!isBlocked(w,x,y,32),m.n);
  const last=findRoute(grid,map.links[0].arrive,{x,y})?.at(-1);
  assert(last&&Math.hypot(last.x-x,last.y-y)<32,m.n);
}
const {outputFiles}=await build({stdin:{contents:`import {RigState} from './packages/client/src/art/world/warrior-rig.ts';
import {UNIT} from './packages/client/src/art/world/units.ts';window.actor={RigState,UNIT};`,resolveDir:process.cwd()},bundle:true,write:false,format:'iife',platform:'browser'});
const b=await chromium.launch({channel:'chrome'});
const src=f=>'data:image/'+(f.endsWith('.svg')?'svg+xml':f.split('.').at(-1))+';base64,'+readFileSync(f).toString('base64');
const files={atlas:src(dir+'atlas.png'),idle:src(pub+'v62/warrior/idle.png'),rig:src(pub+'v99g/rig.png'),wolfShield:src(pub+'v93-extra/azure-wolf-shield.png')};
for(const {file:f} of [...art.tiles,...Object.values(art.sprites),art.shadow])files[f]=src(f.endsWith('west.webp')?'art/final/meadow-gates-live/west.webp':f.startsWith('../')?pub+f.slice(3):root+'runtime/'+f);
for(const a of list)files[a.icon]=src('data/Monster/meadow-levels/elements/'+a.icon+'.svg');
try{
 const p=await b.newPage();
 p.on('pageerror',e=>console.log(e.message));
 await p.addScriptTag({content:outputFiles[0].text});
 const dims=await p.evaluate(async({list,map,art,files})=>{
   const imgs={};
   await Promise.all(Object.entries(files).map(async([id,src])=>{const im=imgs[id]=new Image();im.src=src;await im.decode()}));
   const canvas=(w,h)=>{const cv=document.createElement('canvas');cv.width=w;cv.height=h;const ctx=cv.getContext('2d',{willReadFrequently:true});ctx.imageSmoothingQuality='high';return ctx};
   const ground=canvas(map.width,map.height);
   for(const t of art.tiles)ground.drawImage(imgs[t.file],t.x,t.y,t.worldWidth,t.worldHeight);
   const props=map.props.sort((a,b)=>a.y-b.y);
   for(const o of props){
     const s=art.sprites[o.id];
     if(s.shadow){const [w,h]=s.shadow;ground.drawImage(imgs[art.shadow.file],o.x-w,o.y-h,w*2,h*2)}
   }
   function draw(o){
     const s=art.sprites[o.id],k=s.worldHeight/s.cell[1];ground.save();ground.translate(o.x,o.y);if(o.flip)ground.scale(-1,1);
     ground.drawImage(imgs[s.file],-s.anchor[0]*k,-s.anchor[1]*k,s.worldWidth,s.worldHeight);ground.restore();
   }
   for(const o of props)if(art.sprites[o.id].layer==='deck')draw(o);
   const bounds=(c,x,y,w,h)=>{
     const a=c.getImageData(x,y,w,h).data;
     let l=w,r=0,t=h,d=0;
     for(let j=0;j<h;j++)for(let i=0;i<w;i++)if(a[(j*w+i)*4+3]>64){l=Math.min(l,i);r=Math.max(r,i);d=Math.max(j,d);t=Math.min(t,j)}
     if(!l||!t||r===w-1||d===h-1)throw Error('clipped '+[x,y,l,r,t,d]);
     return [l+x-2,t+y-2,r-l+5,d-t+5];
   };
   const {RigState,UNIT}=window.actor;
   const hero=canvas(720,720);
   hero.translate(360,580);hero.scale(3*UNIT,3*UNIT);
   new RigState().draw({wx:0,wy:0,life:{kind:'alive'},facing:1,rigBits:0,isSelf:true,walkIntent:false,moving:false},hero,imgs,0,0,0,null,false);
   const hb=bounds(hero,0,0,720,720),unit=(hb[3]-4)/3;
   if(unit<100||unit>150)throw Error('hero '+hb);
   const atlas=canvas(1536,1024);atlas.drawImage(imgs.atlas,0,0);
   const boxes=list.map((a,i)=>bounds(atlas,[0,512,994][i%3],i<3?0:512,[512,482,542][i%3],512));
   const shadow=(x,y,w,h,opacity)=>{ground.fillStyle='rgba(27,23,11,'+opacity+')';ground.beginPath();ground.ellipse(x,y,w,h,0,0,Math.PI*2);ground.fill()};
   const actors=list.map((m,i)=>({...m,i}));
   for(const o of [...props.filter(p=>art.sprites[p.id].layer==='depth'),...actors].sort((a,b)=>a.y-b.y)){
     if(o.id){draw(o);continue}
     const {i,x,y,size,lift=0}=o,[sx,sy,w,h]=boxes[i],k=unit*size/(100*(h-4));
     shadow(x-163,y,48,12,.38);shadow(x,y,w*k*.46,8,lift?.22:.39);
     ground.drawImage(hero.canvas,x-163-120,y-580/3,240,240);
     ground.drawImage(imgs.atlas,sx,sy,w,h,x-w*k/2,y-h*k-lift,w*k,h*k);
   }
   const views=list.map(m=>{
     const c=canvas(1080,640);c.drawImage(ground.canvas,m.x-81-540,m.y-405,1080,640,0,0,1080,640);
     return c;
   });
   const overview=canvas(1920,1080);overview.drawImage(ground.canvas,0,0,1920,1080);
   function text(c,s,x,y,font,color='#fff3da',align='left'){
     c.textBaseline='middle';c.textAlign=align;c.font=font;c.fillStyle=color;c.fillText(s,x,y);
   }
   const rect=(c,x,y,w,h,r,fill)=>{c.fillStyle=fill;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()};
   const names=(c,i,x,y)=>{
     const m=list[i];
     rect(c,x,y,252,47,12,'#0c2426ee');c.drawImage(imgs[m.icon],x+9,y+7,32,32);
     text(c,'0'+(i+1)+'   '+m.n,x+49,y+25,'bold 21px Tahoma');
   };
   list.forEach((m,i)=>{
     const x=m.x/4-20,y=m.y/4+13;
     names(overview,i,x-126,y);
   });
   const sheet=canvas(1740,1000);
   rect(sheet,0,0,1740,1000,0,'#102625');
   text(sheet,'ป่าโพรงไม้   /   เทียบขนาดกับ Warrior',29,45,'bold 33px Tahoma');
   text(sheet,'UPCLASS ONLINE    •    HOLLOWWOOD     /     01',1708,46,'bold 18px Tahoma','#eac88a','right');
   views.forEach((v,i)=>{
     const m=list[i],x=22+(i%3)*570,y=87+Math.floor(i/3)*444;
     const c=sheet;c.save();c.beginPath();c.roundRect(x,y,556,428,16);c.clip();
     rect(c,x,y,556,428,0,'#1e3936');c.drawImage(v.canvas,262,112,556,343,x,y,556,343);
     const g=c.createLinearGradient(0,y,0,y+70);g.addColorStop(0,'#09151588');g.addColorStop(1,'#09151500');c.fillStyle=g;c.fillRect(x,y,556,70);
     text(c,'0'+(i+1)+'   '+m.zone,x+19,y+28,'bold 19px Tahoma');
     c.drawImage(imgs[m.icon],x+18,y+360,46,46);
     text(c,m.n,x+76,y+375,'bold 25px Tahoma');
     text(c,m.element+'   •   '+m.move,x+77,y+405,'18px Tahoma','#b8d6c6');
     text(c,m.size+'%',x+534,y+385,'bold 31px Tahoma','#ffd892','right');c.restore();
   });
   text(sheet,'Warrior = 100%    •    วัดจากขอบภาพบนสุดถึงขอบล่างสุด รวมใบและปีกของมอนสเตอร์ ไม่รวมระยะลอย',27,981,'17px Tahoma','#c1d6c8');
   window.outputs=[overview,sheet,...views];
   return {hb,unit,boxes};
 },{list,map,art,files});
 console.log(dims);
 for(let i=0;i<8;i++){
   const uri=await p.evaluate(i=>window.outputs[i].canvas.toDataURL('image/jpeg',.96),i);
   writeFileSync(dir+(['map','compare'][i]??'site-0'+(i-1))+'.jpg',Buffer.from(uri.split(',')[1],'base64'));
 }
}finally{await b.close()}
