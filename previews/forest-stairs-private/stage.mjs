// G6.4 • background and Warrior frames for offline review. Uses the same renderer and Warrior as the G6.52 field review.
import { readFileSync,writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { createRequire } from "node:module";
import { pathToFileURL,fileURLToPath } from "node:url";
const dir=fileURLToPath(new URL(".",import.meta.url));
const root=resolve(process.env.UPCLASS_GAME_ROOT||process.cwd());
const req=createRequire(resolve(root,'package.json'));
const {chromium}=req(process.env.UPCLASS_PLAYWRIGHT||'playwright');
const {createServer}=await import(pathToFileURL(req.resolve("vite")));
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
 const images=await p.evaluate(async({shared})=>{
  const {FOREST_STAIRS:layout}=await import(shared+'/data/maps.ts');

  const hx=887,bx=1172,y=2920;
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
  const rigBits=lookBits({head:'hw-moss-crown',body:'hw-scarlet-mantle',legs:'hw-silk-knot','right-hand':'fs-ember-blade','left-hand':'hw-shale-wall'});
  for(let i=0;!outfitReady(rigBits);i++){if(i>240)throw Error('outfit');await wait()}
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


  const stage=canvas(2400,1600);
  stage.drawImage(field.canvas,0,-1892);
  const {WARRIOR_BASIC_COMBO,WARRIOR_SKILL1}=await import(shared+'/data/warrior.ts');
  const attacks=[...WARRIOR_BASIC_COMBO,WARRIOR_SKILL1];
  const sheet=canvas(16*384,6*420);
  for(let row=0;row<6;row++){
   const rig=new RigState(),move=attacks[row-2];
   for(let i=0;i<16;i++){
    const moving=row===1,x=384*i+192,foot=row*420+330;
    const action=move?{move,combo:row-2,kind:row===5?'skill':'basic',facing:1,angle:0,startAt:0,hitStopped:false}:undefined;
    sheet.save();sheet.translate(x,foot);sheet.scale(2*UNIT,2*UNIT);
    rig.draw({wx:moving?i*10:0,wy:0,life:{kind:'alive'},facing:1,rigBits,isSelf:true,walkIntent:moving,moving,action},sheet,imgs,move?i/15*move.durationMs/1000:i*(row?.045:.11),0,0,null,false);
    sheet.restore();
   }
  }
  return {'field.jpg':stage.canvas.toDataURL('image/jpeg',.925).split(',')[1],
    'warrior.png':sheet.canvas.toDataURL().split(',')[1]};
 },{shared:"/@fs/"+root.replaceAll('\\','/')+"/packages/shared/src"});
 for(const [file,s] of Object.entries(images))writeFileSync(dir+file,Buffer.from(s,'base64'));
}finally{await b.close();await server.close()}
