// G6.4 • static sizing only. Uses the same renderer and Warrior as the G6.52 field review.
import { readFileSync,writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { createRequire } from "node:module";
import { pathToFileURL,fileURLToPath } from "node:url";
const dir=fileURLToPath(new URL(".",import.meta.url));
const root=resolve(process.env.UPCLASS_GAME_ROOT||process.cwd());
const req=createRequire(resolve(root,'package.json'));
const {chromium}=req(process.env.UPCLASS_PLAYWRIGHT||'playwright');
const {createServer}=await import(pathToFileURL(req.resolve("vite")));
const atlas='data:image/png;base64,'+readFileSync(dir+'queen.png').toString('base64');
const server=await createServer({root:root+'/packages/client',configFile:false,server:{host:'127.0.0.1',port:0,hmr:false,fs:{allow:[root]}},logLevel:'error'});
await server.listen();
const b=await chromium.launch(process.env.UPCLASS_PLAYWRIGHT?{channel:'chrome'}:{});
try{
 const p=await b.newPage();
 p.on("pageerror",e=>console.log(e.message.slice(0,160)));
 p.on("console",e=>{if(e.type()==='error'||e.type()==='log')console.log(e.text().slice(0,160))});
 await p.route('**/stairs-review',r=>r.fulfill({contentType:'text/html',body:'<!DOCTYPE html><meta charset=utf-8><body/>'}));
 await p.addInitScript(()=>{globalThis.process={env:{}};globalThis.__name=f=>f});
 await p.goto(server.resolvedUrls.local[0]+'stairs-review');
 const images=await p.evaluate(async({atlas,shared})=>{
  const {FOREST_STAIRS:layout}=await import(shared+'/data/maps.ts');
  const dial=layout.props.find(p=>p.id==='sundial-39');
  const hx=dial.x+263, bx=hx+302, y=dial.y+61;
  const mod=f=>import('/src/art/world/'+f+'.ts');
  const {MapArt}=await mod("map-art");
  const {RigState,RIG_SCALE}=await mod("warrior-rig");
  const {UNIT}=await mod("units");
  const {lookBits}=await import('/src/logic/warrior-look.ts');
  const {outfitReady}=await mod("outfit-layers");
  const {compileCollision,isBlocked}=await import(shared+'/rules/collision.ts');
  const {RouteGrid,findRoute}=await import('/src/logic/route.ts');
  const world=compileCollision(layout),grid=new RouteGrid(world,{radius:16});
  for(const x of [hx,bx]){
   const dest=findRoute(grid,layout.links[0].arrive,{x,y})?.at(-1);
   if(isBlocked(world,x,y,40)||!dest||Math.hypot(dest.x-x,dest.y-y)>32)throw Error('blocked '+x);
  }
  const wait=()=>new Promise(ok=>setTimeout(ok,45));
  function canvas(w,h){
   const cv=document.createElement('canvas');cv.width=w;cv.height=h;
   const c=cv.getContext('2d',{willReadFrequently:true});c.imageSmoothingQuality="high";return c;
  }
  async function get(src){let i=new Image();i.src=src;await i.decode();return i}
  const imgs={idle:await get('/art/v62/warrior/idle.png'),rig:await get('/art/v99g/rig.png'),wolfShield:await get('/art/v93-extra/azure-wolf-shield.png')};
  const rigBits=lookBits({head:'hw-moss-crown',body:'hw-scarlet-mantle',legs:'hw-silk-knot','right-hand':'hw-maple-saber','left-hand':'hw-shale-wall'});
  for(let i=0;!outfitReady(rigBits);i++){if(i>240)throw Error('outfit');await wait()}
  const hero=canvas(720,720);
  hero.translate(360,580);hero.scale(3*UNIT,3*UNIT);
  new RigState().draw({wx:0,wy:0,life:{kind:'alive'},facing:1,rigBits,isSelf:true,walkIntent:false,moving:false},hero,imgs,0,0,0,null,false);
  const sprite=await get(atlas);
  const a=canvas(sprite.width,sprite.height);a.drawImage(sprite,0,0);
  function box(c,[x0,y0,w,h]){
   const pixels=c.getImageData(x0,y0,w,h).data;
   let x1=w,y1=h,x2=0,y2=0;
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    if(pixels[(y*w+x)*4+3]<128)continue;
    x1=Math.min(x,x1);y1=Math.min(y,y1);x2=Math.max(x,x2);y2=Math.max(y,y2);
   }
   return [x0+x1,y0+y1,x2-x1+1,y2-y1+1];
  }
  const heroBox=box(hero,[0,0,720,720]),unit=heroBox[3]/3;
  console.log(JSON.stringify({heroBox,unit,RIG_SCALE,UNIT}));
  const [sx,sy,w,h]=box(a,[0,0,sprite.width,sprite.height]);
  if(unit<100||unit>165||!h||!w)throw Error('invalid scale');
  console.log({hx,bx,y,w,h});
  const images={};
  const scene=new MapArt(layout,()=>1.5);
  const view={x:0,y:0,width:layout.width,height:layout.height};
  for(let t=0;t<400;t++){
    scene.update(view);const s=scene.stats();
    if(s.ready&&s.tilesLoaded>0&&s.tilesPending===0&&t>20)break;
    await wait();
  }
  await new Promise(r=>setTimeout(r,650));
  scene.update(view);
  const field=canvas(view.width,view.height);
  scene.drawGround(field,view);scene.drawFlat(field,view);
  const objects=scene.depthSortables(view,undefined,performance.now());
  objects.sort((a,b)=>a.y-b.y);
  for(const o of objects)o.draw(field);
  const stats=scene.stats();console.log(JSON.stringify(stats).slice(0,160));
  if(stats.failures||!stats.ready||!stats.tilesLoaded||stats.tilesFallback)throw Error('map '+JSON.stringify(stats));
  for(const [file,name] of [['Medium','P'],['SemiBold','B']]){
   const font=new FontFace(name,'url(/art/v62/fonts/Prompt-'+file+'.ttf)');await font.load();document.fonts.add(font);
  }
  const text=(c,t,x,y,font,color='#fff5df',align='left')=>{c.font=font;c.fillStyle=color;c.textAlign=align;c.fillText(t,x,y)};
  const badge=(c,x,y,w,h,r,color)=>{c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()};
  const page=canvas(2144,718);
  page.fillStyle='#0d2623';page.fillRect(0,0,2144,718);
  text(page,'UPCLASS ONLINE     /     FIELD BOSS     •     03',32,40,'19px B','#f1c88b');
  text(page,'ราชินีเคียวเมเปิลชาด',30,100,'45px B');
  text(page,'บันไดป่า   /   ลานนาฬิกาแดด',2112,56,'29px B','#fff1d6','right');
  text(page,'Warrior 100%   ·   ระยะกล้องเดียวกัน',2112,96,'22px P','#c1dfcd','right');
  const save=(file,c)=>images[file+'.png']=c.canvas.toDataURL('image/png').split(',')[1];
  function shadow(c,x,rx,ry){
   c.save();c.translate(x,y-4);c.scale(rx,ry);
   const g=c.createRadialGradient(0,0,0,0,0,1);
   g.addColorStop(0,'#0c1611ba');g.addColorStop(.62,'#0b170e76');g.addColorStop(1,'#0b170e00');
   c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
  }
  for(const [i,size] of [240,300,360].entries()){
    const site=canvas(1360,960),k=size*.01*unit/h;
    site.save();site.scale(1.25,1.25);site.translate(-231,-2382);
    site.drawImage(field.canvas,0,0);
    shadow(site,hx,52,13);
    shadow(site,bx,w*k*.54,25*k*3);
    site.drawImage(hero.canvas,hx-120,y-(heroBox[1]+heroBox[3])/3,240,240);
    site.drawImage(a.canvas,sx,sy,w,h,bx-w*k/2,y-h*k,w*k,h*k);
    site.restore();
    save('scene-'+size,site);
    const x=32+700*i;
    badge(page,x,128,680,560,18,'#20443c');page.save();page.clip();
    page.drawImage(site.canvas,x,128,680,480);page.restore();
    text(page,'0'+(i+1),x+24,661,'29px B','#ffcb83');
    text(page,size+'%',x+91,664,'40px B');
    text(page,(size/100).toFixed(1)+' เท่าของ Warrior',x+655,659,'23px P','#cde3d6','right');
  }
  save('compare',page);scene.dispose();return images;
 },{atlas,shared:"/@fs/"+root.replaceAll('\\','/')+"/packages/shared/src"});
 for(const [file,s] of Object.entries(images))writeFileSync(dir+file,Buffer.from(s,'base64'));
}finally{await b.close();await server.close()}
