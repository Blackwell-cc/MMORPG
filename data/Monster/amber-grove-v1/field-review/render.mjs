// G6.70 · use a checkout containing the real beta client and its installed dependencies.
import { readFileSync,writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { createRequire } from "node:module";
import { pathToFileURL,fileURLToPath } from "node:url";
const dir=fileURLToPath(new URL(".",import.meta.url));
const root=resolve(process.env.UPCLASS_GAME_ROOT||process.cwd());
const req=createRequire(resolve(root,'package.json'));
const {chromium}=req(process.env.UPCLASS_PLAYWRIGHT||'playwright');
const {createServer}=await import(pathToFileURL(req.resolve("vite")));
const data=JSON.parse(readFileSync(dir+'sizes.json','utf8'));
// Load the same layered map as the beta client through Vite.
const atlas='data:image/png;base64,'+readFileSync(dir+'atlas.png').toString('base64');
const server=await createServer({root:root+'/packages/client',server:{host:'127.0.0.1',port:18270,strictPort:true,hmr:false},logLevel:'error'});
await server.listen();
const b=await chromium.launch(process.env.UPCLASS_PLAYWRIGHT?{channel:'msedge'}:{});
try{
 const p=await b.newPage({viewport:{width:1440,height:1480}});
 p.on("pageerror",e=>console.log(e.message.slice(0,120)));
 p.on("console",e=>{if(e.type()==='error'||e.type()==='log')console.log(e.text().slice(0,160))});
 await p.route('**/grove-review',r=>r.fulfill({contentType:'text/html',body:'<!DOCTYPE html><meta charset=utf-8><body/>'}));
 await p.addInitScript(()=>{globalThis.process={env:{}};globalThis.__name=f=>f});
 await p.goto('http://127.0.0.1:18270/grove-review');
 const out=await p.evaluate(async({data,atlas,shared})=>{
  const mod=f=>import('/src/art/world/'+f+'.ts');
  const {MapArt}=await mod("map-art");
  const {RigState,RIG_SCALE}=await mod("warrior-rig");
  const {UNIT}=await mod("units");
  const {lookBits}=await import('/src/logic/warrior-look.ts');
  const {outfitReady}=await mod("outfit-layers");
  const {compileCollision,isBlocked}=await import(shared+'/rules/collision.ts');
  const {RouteGrid,findRoute}=await import('/src/logic/route.ts');
  const layout=(await import(shared+'/data/maps.ts')).AMBER_ROOT;
  if(layout.id!=="amber-root-01"||layout.paintedInGround||layout.props.length<400)throw Error('missing layered field');
  const world=compileCollision(layout),grid=new RouteGrid(world,{radius:16});
  for(const {arrive} of layout.links)for(const m of data)for(const x of [m.x,m.x-180]){
    const y=m.y;
    const dest=findRoute(grid,arrive,{x,y})?.at(-1);
    if(isBlocked(world,x,y,40)||!dest||Math.hypot(dest.x-x,dest.y-y)>32)throw Error('blocked '+m.name+' '+x);
  }
  for(const {arrive,x,y,radius} of layout.links)for(const m of data){
    if(Math.hypot(m.x-x,m.y-y)<radius+240||Math.hypot(m.x-arrive.x,m.y-arrive.y)<400)throw Error('gate proximity '+m.name);
  }
  console.log('Checked paths '+layout.links.length*data.length*2);
  const wait=()=>new Promise(ok=>setTimeout(ok,45));
  function canvas(w,h){
   const cv=document.createElement('canvas');cv.width=w;cv.height=h;
   const c=cv.getContext('2d',{willReadFrequently:true});c.imageSmoothingQuality="high";return c;
  }
  async function get(src){let i=new Image();i.src=src;await i.decode();return i}
  const imgs={idle:await get('/art/v62/warrior/idle.png'),rig:await get('/art/v99g/rig.png'),wolfShield:await get('/art/v93-extra/azure-wolf-shield.png')};
  const rigBits=lookBits({head:'wb-crest',body:'wb-coat',legs:'wb-legs','right-hand':'wb-saber','left-hand':'wb-wall'});
  for(let i=0;!outfitReady(rigBits);i++){if(i>240)throw Error('outfit');await wait()}
  const hero=canvas(720,720);
  hero.translate(360,580);hero.scale(3*UNIT,3*UNIT);
  new RigState().draw({wx:0,wy:0,life:{kind:'alive'},facing:1,rigBits,isSelf:true,walkIntent:false,moving:false},hero,imgs,0,0,0,null,false);
  const a=canvas(1536,1024);a.drawImage(await get(atlas),0,0);if(a.getImageData(0,0,1,1).data[3]>0)throw Error("no alpha");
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
  if(unit<105||unit>165)throw Error('Warrior height');
  for(const m of data){m.rect=box(a,m.area);console.log(m.name+': '+m.rect)}
  if(data.some(m=>m.rect[2]<180||m.rect[3]<180))throw Error('bad sprite bounds');
  const images={};
  const scene=new MapArt(layout,()=>1.0);
  const view={x:0,y:0,width:layout.width,height:layout.height};
  for(let t=0;t<400;t++){
    scene.update(view);const s=scene.stats();
    if(s.ready&&s.tilesLoaded>0&&s.tilesPending===0&&t>30&&s.tilesLoaded>=63)break;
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
  if(stats.failures||!stats.ready||stats.tilesLoaded<63||stats.tilesFallback)throw Error('map '+JSON.stringify(stats));
  for(const [file,name] of [['Medium','P'],['SemiBold','B']]){
   const font=new FontFace(name,'url(/art/v62/fonts/Prompt-'+file+'.ttf)');await font.load();document.fonts.add(font);
  }
  const text=(c,t,x,y,font,color='#fff5df',align='left')=>{c.font=font;c.fillStyle=color;c.textAlign=align;c.fillText(t,x,y)};
  const badge=(c,x,y,w,h,r,color)=>{c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()};
  const renderPair=(c,m,solo=false)=>{
    const [sx,sy,w,h]=m.rect,k=m.size*.01*unit/h;
    for(const [dx,r] of [[-180,44],[0,w*k*.46]]){
      if(solo&&!dx)continue;
      c.save();c.translate(m.x+dx,m.y-3);c.scale(r,dx?11:9);
      const g=c.createRadialGradient(0,0,.05,0,0,1.05);
      g.addColorStop(0,'#0b1210ac');g.addColorStop(1,'#07130900');c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
    }
    c.drawImage(hero.canvas,m.x-180-120,m.y-(heroBox[1]+heroBox[3])/3,240,240);
    if(solo)return;
    c.save();c.translate(m.x,m.y-m.lift);if(m.flip)c.scale(-1,1);
    if(m.clip){c.beginPath();for(const [px,py] of m.clip)c.lineTo((px-sx-w/2)*k,(py-sy-h)*k);c.closePath();c.clip()}
    c.drawImage(a.canvas,sx,sy,w,h,-w*k/2,-h*k,w*k,h*k);c.restore();
  };
  const jpg=(name,c)=>images[name+'.jpg']=c.canvas.toDataURL('image/jpeg',.96).split(',')[1];
  const page=canvas(1460,1446);
  page.fillStyle='#0e2824';page.fillRect(0,0,1460,1446);
  text(page,'UPCLASS  ONLINE      /      AMBER ROOT GROVE      •      07',33,40,'17px B','#eac788');
  text(page,'ป่ารากอำพัน   /   เทียบขนาดมอนสเตอร์',31,96,'39px B');
  text(page,'Warrior = 100%',1426,57,'27px B','#fcdaa1','right');
  text(page,'สเกลเดียวกันทั้ง 6 จุด  ·  ไม่รวมเงาและระยะลอย',1426,91,'18px P','#bcd8c8','right');
  for(const [i,m] of data.entries()){
    const x=30+(i%2)*710,y=126+Math.floor(i/2)*421;
    const site=canvas(1360,816);
    site.scale(2,2);site.translate(340-m.x+90,540/2-m.y);
    site.drawImage(field.canvas,0,0);renderPair(site,m,true);jpg('base-'+m.id,site);site.drawImage(field.canvas,0,0);renderPair(site,m);
    jpg('site-0'+m.id,site);
    page.save();page.beginPath();page.roundRect(x,y,690,403,17);page.clip();
    page.drawImage(site.canvas,0,26,1360,644,x,y,690,327);
    badge(page,x,y+327,690,80,0,'#1b4038');
    text(page,'0'+m.id,x+20,y+377,'27px B','#eec07c');
    text(page,m.name,x+77,y+359,'23px B');
    text(page,'Lv.'+m.level+'   ·   '+m.zone,x+78,y+386,'16px P','#bfdbce');
    text(page,m.element,x+537,y+374,'20px B',m.color,'right');
    text(page,m.size+'%',x+665,y+377,'33px B','#ffe1aa','right');
    page.restore();
  }
  text(page,'วัดจากขอบภาพตัวละคร รวมหมวก เขา และปลายราก   ·   Warrior ชุดผู้พิทักษ์ช่องผา Lv.35   ·   ภาพเสนอขนาดก่อนลงเกม',730,1421,'18px P','#bddacd','center');
  jpg('compare',page);
  const wide=canvas(1860,1172);
  wide.fillStyle='#0e2824';wide.fillRect(0,0,1860,1172);
  text(wide,'ป่ารากอำพัน  /  จุดพบมอนสเตอร์',36,64,'36px B');
  text(wide,'ตะวันตก  หมู่บ้านนักผจญภัย      •      เหนือ  ถ้ำผลึก      •      ใต้  กังหันกลางผา',1821,60,'21px P','#f6d398','right');
  const k=1860/view.width;
  wide.save();wide.translate(0,99);wide.scale(k,k);
  wide.drawImage(field.canvas,0,0);
  for(const m of data)renderPair(wide,m);
  wide.restore();
  for(const m of data){
   const x=(m.x-90)*k, y=99+m.y*k+102;
   badge(wide,x-2,y-89,4,30,2,'#f8de96');
   badge(wide,x-142,y-59,284,52,26,'#0c2422ef');wide.lineWidth=2;wide.strokeStyle=m.color;wide.stroke();
   text(wide,'0'+m.id,x-123,y-25,'22px B',m.color);
   text(wide,m.name,x-81,y-25,'21px B');
  }
  jpg('map',wide);
  scene.dispose();
  return {images,data,unit};
 },{data,atlas,shared:"/@fs/"+root.replaceAll('\\','/')+"/packages/shared/src"});
 for(const [file,s] of Object.entries(out.images))if(!file.startsWith("base-"))writeFileSync(dir+file,Buffer.from(s,'base64'));
 const review={unit:out.unit,atlas,data:out.data.map(m=>({...m,scene:'data:image/jpeg;base64,'+out.images['base-'+m.id+'.jpg']}))};
 writeFileSync(dir+"index.html",readFileSync(dir+"template.html","utf8").replace("/*MAP*/","data:image/jpeg;base64,"+out.images["map.jpg"]).replace("/*SCENES*/",()=>JSON.stringify(review)));
}finally{await b.close();await server.close()}
