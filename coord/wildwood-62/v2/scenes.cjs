// From the approved Moon Mirror scene renderer (0dadda329). Run at project root with Playwright and Chrome.
const fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright');
const dir=__dirname+'/',art='packages/client/public/art/',map='wildwood-01/';
const data=file=>'data:image/'+path.extname(file).slice(1)+';base64,'+fs.readFileSync(file).toString('base64');
const layout=JSON.parse(fs.readFileSync('art/final/wildwood/layout.json'));
const manifest=JSON.parse(fs.readFileSync(art+map+'manifest.json'));
const blocks=layout.props.flatMap(p=>(layout.defs[p.id].colliders||[]).map(c=>({...c,x:p.x+(p.flip?-1:1)*c.dx,y:p.y+c.dy})));
function gap(x,y){
 return Math.min(...blocks.map(c=>c.shape==='circle'?Math.hypot(x-c.x,y-c.y)-c.r:Math.hypot(Math.max(0,Math.abs(x-c.x)-c.w/2),Math.max(0,Math.abs(y-c.y)-c.h/2))));
}
const encode=s=>Buffer.from(s.split(',')[1],'base64');
async function scene(page,[x,y],i){
 const w=1120,h=640,left=x-w/2,top=y-465;
 const sprites=manifest.sprites;
 const intersects=(sx,sy,sw,sh)=>sx<left+w&&sy<top+h&&sx+sw>left&&sy+sh>top;
 const commands=[];
 for(const t of manifest.tiles)if(intersects(t.x,t.y,t.worldWidth,t.worldHeight))commands.push({x:t.x,y:t.y,s:t});
 for(const layer of ['water','deck','depth']){
  for(const p of layout.props.filter(p=>sprites[p.id].layer===layer).sort((a,b)=>a.y-b.y)){
   const s=sprites[p.id],k=s.worldHeight/s.cell[1];
   if(intersects(p.x-(p.flip?s.worldWidth-s.anchor[0]*k:s.anchor[0]*k),p.y-s.anchor[1]*k,s.worldWidth,s.worldHeight))commands.push({...p,s});
  }
 }
 const files=Object.fromEntries([...new Set(commands.map(p=>p.s.file))].map(f=>[f,data(art+map+f)]));
 return page.evaluate(async({commands,files,left,top,w,h})=>{
  let cv=document.createElement('canvas');cv.width=w;cv.height=h;let c=cv.getContext('2d');c.translate(-left,-top);c.imageSmoothingQuality='high';
  for(const key of Object.keys(files)){let im=new Image();im.src=files[key];await im.decode();files[key]=im}
  for(const {s,x,y,flip} of commands){
   c.save();c.translate(x,y);if(flip)c.scale(-1,1);
   if(s.shadow){
    c.save();c.scale(...s.shadow);let g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,'#05100bc9');g.addColorStop(1,'#05100b00');c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
   }
   let k=s.worldHeight/s.cell[1];c.drawImage(files[s.file],-s.anchor[0]*k,-s.anchor[1]*k,s.worldWidth+(s.layer?0:.55),s.worldHeight+(s.layer?0:.55));c.restore();
  }
  return cv.toDataURL('image/webp',.91)
 },{commands,files,left,top,w,h});
}

(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{
 const page=await browser.newPage();
 const spots=[[7970,3070],[7310,4540],[7500,1900],[1560,1930],[1860,4660],[1110,3190],[3360,3350]];
 const checks=[];
 for (let [i,[x,y]] of spots.entries()){
  let best=Infinity,point;
  for(let dx=-470;dx<=470;dx+=10)for(let dy=-300;dy<=340;dy+=10){
   const xx=x+dx, yy=y+dy;
   if(Math.hypot(dx,dy)>=best || gap(xx,yy)<(i===6?320:100) || Math.hypot(xx-layout.spawn.x,yy-layout.spawn.y)<560 ||layout.links.some(l=>Math.hypot(xx-l.arrive.x,yy-l.arrive.y)<420))continue;
   if(Array.from({length:16},(_,k)=>gap(xx-20*k,yy)).some(g=>g<46))continue;
   best=Math.hypot(dx,dy);point=[xx,yy];
  }
  if(!point)throw Error('no clear ground '+i);
  const [xx,yy]=point;
  checks.push({n:i+1,x:xx,y:yy,gap:Math.floor(gap(xx,yy)),spawnDistance:Math.floor(Math.hypot(xx-layout.spawn.x,yy-layout.spawn.y)),nearestArrival:Math.floor(Math.min(...layout.links.map(l=>Math.hypot(xx-l.arrive.x,yy-l.arrive.y))))});
  fs.writeFileSync(dir+'scene-'+(i+1)+'.webp',encode(await scene(page,[xx-144,yy],i)));
 }
 fs.writeFileSync(dir+'clearance.json',JSON.stringify(checks,null,2)+'\n');console.table(checks);
 }finally{await browser.close()}
})();