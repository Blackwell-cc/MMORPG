import { dress } from '../../packages/client/src/art/world/codex/warrior-v99g/warrior-rig-v99b/wardrobe.mjs';
import { evaluate } from '../../packages/client/src/art/world/codex/warrior-v99g/warrior-rig-v99b/motion.mjs';
import { scale } from '../../packages/client/src/art/world/codex/warrior-v99g/warrior-gait-v99c/gait.mjs';
const { shots, lineup, files, viewWidth, viewHeight } = window.pack;
const canvas = (w,h) => Object.assign(document.createElement('canvas'), { width:w,height:h });
async function load(src) { const image = new Image(); image.src = src; await image.decode(); return image; }
function alphaBounds(c) {
  const { width:w,height:h } = c, { data } = c.getContext('2d').getImageData(0,0,w,h);
  let left=w,top=h,right=-1,bottom=-1,count=0;
  for (let y=0;y<h;y++) for (let x=0;x<w;x++) {
    if(data[(y*w+x)*4+3] < 128) continue;
    left=Math.min(left,x);top=Math.min(top,y);right=Math.max(right,x);bottom=Math.max(bottom,y);count++;
  }
  if (!count) throw Error('empty sprite');
  return { left,top,right,bottom,width:right-left+1,height:bottom-top+1,count };
}
function extract(sheet, shot) {
  const [x,y,r,b] = shot.box, w=r-x,h=b-y;
  const tile=canvas(w,h), c=tile.getContext('2d');
  c.drawImage(sheet,-x,-y);
  const pix=c.getImageData(0,0,w,h),d=pix.data,seen=new Uint8Array(w*h),queue=[];
  function visit(p) {
    if(seen[p])return;seen[p]=1;
    const i=p*4,R=d[i],G=d[i+1],B=d[i+2],sy=y+Math.floor(p/w);
    const bg=R>235&&G>220&&B>205&&R-G<36&&G-B<33;
    const shadowStart=window.pack.motionAssets&&shot.name==='อสูรวังวนหยก'?950:shot.shadowY;
    const shadow=sy>=shadowStart&&R>=166&&R<=226&&G>=117&&G<=185&&B>=85&&B<=155&&R-G>=26&&R-G<=66&&G-B>=17&&G-B<=53;
    if(bg||shadow)queue.push(p);
  }
  for(let p=0;p<w*h;p++)if(p%w===0||p%w===w-1||p<w||p>=w*(h-1))visit(p);
  for(let k=0;k<queue.length;k++){
    const p=queue[k];d[p*4+3]=0;
    if(p%w)visit(p-1);if(p%w<w-1)visit(p+1);if(p>=w)visit(p-w);if(p<w*(h-1))visit(p+w);
  }
  // Key sizeable enclosed cream regions, retaining the small light facets on the art.
  const matte=new Uint8Array(w*h);
  for(let p=0;p<w*h;p++){
    const i=p*4,R=d[i],G=d[i+1],B=d[i+2];
    if(d[i+3]&&R>=247&&G>=232&&B>=218&&R-G<24&&G-B<23&&(!window.pack.motionAssets||(R-G>=7&&G-B>=7)))matte[p]=1;
  }
  for(let p=0;p<w*h;p++){
    if(!matte[p])continue;
    const region=[p];matte[p]=0;
    function add(q){if(matte[q]){matte[q]=0;region.push(q);}}
    for(let k=0;k<region.length;k++){
      const q=region[k];if(q%w)add(q-1);if(q%w<w-1)add(q+1);if(q>=w)add(q-w);if(q<w*(h-1))add(q+w);
    }
    if(region.length>=96)for(const q of region)d[q*4+3]=0;
  }
  if(window.pack.motionAssets){
    // Clean isolated matte/shadow pixels only in the export used for motion.
    const visited=new Uint8Array(w*h);
    for(let p=0;p<w*h;p++){
      if(visited[p]||!d[p*4+3])continue;
      const region=[p];visited[p]=1;
      function add(n){if(!visited[n]&&d[n*4+3]){visited[n]=1;region.push(n);}}
      for(let k=0;k<region.length;k++){const n=region[k];if(n%w)add(n-1);if(n%w<w-1)add(n+1);if(n>=w)add(n-w);if(n<w*(h-1))add(n+w);}
      if(region.length<48)for(const n of region)d[n*4+3]=0;
    }
  }
  c.putImageData(pix,0,0);
  const bounds=alphaBounds(tile), crop=canvas(bounds.width,bounds.height);
  crop.getContext('2d').drawImage(tile,-bounds.left,-bounds.top);
  return { image:crop,bounds };
}
function shadow(c,x,y,r) {
  c.save();c.translate(x,y);c.scale(r,r*.22);
  const g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,'#090807a8');g.addColorStop(1,'#09080700');c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
}
function map(c,commands,images,x,y,width,height) {
  c.save();c.translate(width/2-x,height/2-y);
  for(const {s,x,y,flip} of commands){
    c.save();c.translate(x,y);if(flip)c.scale(-1,1);
    if(s.shadow){const [rx,ry]=s.shadow;c.save();c.scale(rx,ry);let g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,'#05100bc9');g.addColorStop(1,'#05100b00');c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();}
    const k=s.worldHeight/s.cell[1];c.drawImage(images[s.file],-s.anchor[0]*k,-s.anchor[1]*k,s.worldWidth+(s.layer?0:.55),s.worldHeight+(s.layer?0:.55));c.restore();
  }c.restore();
}
function label(c,text,x,y,size,color='#fff5d9',align='center') {
  c.save();c.font=`bold ${size}px Tahoma, sans-serif`;c.textAlign=align;c.textBaseline='middle';c.lineJoin='round';c.strokeStyle='#201b17';c.lineWidth=4;c.strokeText(text,x,y);c.fillStyle=color;c.fillText(text,x,y);c.restore();
}
function drawHero(c,hero,x,ground) {
  shadow(c,x,ground,29);c.drawImage(hero,x-hero.width/2,ground-hero.height);
}
function drawMonster(c,mob,shot,heroHeight,x,ground) {
  const height=Math.round(heroHeight*shot.size),width=Math.round(mob.image.width*height/mob.image.height); c.imageSmoothingQuality="high";
  shadow(c,x,ground,Math.min(width*.47,87));
  c.drawImage(mob.image,x-width/2,ground-height-shot.lift,width,height);
  return { height,width };
}
async function run(){
  const [face,parts,sheet]=await Promise.all([window.pack.face,window.pack.parts,window.pack.sheet].map(load));
  const images=Object.fromEntries(await Promise.all(Object.entries(files).map(async ([key,src])=>[key,await load(src)])));
  const sample=canvas(240,220),g=sample.getContext('2d');g.translate(120,200);g.scale(scale,scale);dress(g,{face,parts},evaluate('idle',0),0);
  const bounds=alphaBounds(sample), hero=canvas(bounds.width,bounds.height);hero.getContext('2d').drawImage(sample,-bounds.left,-bounds.top);
  const mobs=shots.map(s=>extract(sheet,s));
  const stage=canvas(viewWidth*3, (viewHeight+52)*2+48),c=stage.getContext('2d');
  c.fillStyle='#131b19';c.fillRect(0,0,stage.width,stage.height);label(c,'หุบเขาศิลาหยก · เทียบขนาดมอนสเตอร์กับ Warrior V99g',stage.width/2,24,25);
  const measurements=[];
  for(let i=0;i<shots.length;i++){
    const s=shots[i],m=mobs[i],x=(i%3)*viewWidth,y=48+Math.floor(i/3)*(viewHeight+52);
    c.save();c.translate(x,y);c.beginPath();c.rect(0,0,viewWidth,viewHeight);c.clip();map(c,s.commands,images,s.xy[0],s.xy[1]-78,viewWidth,viewHeight);
    drawHero(c,hero,viewWidth*.27,253);
    const dims=drawMonster(c,m,s,bounds.height,viewWidth*.68,253);
    label(c,'Warrior',viewWidth*.27,275,15);label(c,`${Math.round(s.size*100)}%`,viewWidth*.68,275,15,'#e0ffb0');c.restore();
    c.fillStyle='#1a2421';c.fillRect(x,y+viewHeight,viewWidth,52);label(c,`${i+1}  ${s.name}  ·  Lv.${s.levels}`,x+viewWidth/2,y+viewHeight+23,19);
    c.strokeStyle='#46534a';c.strokeRect(x+.5,y+.5,viewWidth-1,viewHeight+51);measurements.push({ name:s.name, ratio:s.size, height:dims.height,width:dims.width,worldPosition:[s.xy[0]+Math.round(viewWidth*.18),s.xy[1]],warriorPosition:[s.xy[0]-Math.round(viewWidth*.23),s.xy[1]],sourceBounds:m.bounds });
  }
  const line=canvas(1800,410),d=line.getContext('2d');map(d,lineup.commands,images,lineup.xy[0],lineup.xy[1]-78,1800,350);
  d.fillStyle='#131b19';d.fillRect(0,350,1800,60);label(d,'เทียบในระนาบเดียวกัน · Warrior = 100% · ขนาดเสนอ',900,380,24);
  let xpos=145;drawHero(d,hero,xpos,266);label(d,'Warrior',xpos,290,16);
  const centers=[360,585,815,1055,1300,1560];
  shots.forEach((s,i)=>{drawMonster(d,mobs[i],s,bounds.height,centers[i],266);label(d,`${i+1} · ${Math.round(s.size*100)}%`,centers[i],290,18,'#e6ffb6');});
  if(window.pack.motionAssets){
    const assets={'warrior.png':hero.toDataURL()};
    for(let i=0;i<shots.length;i++){
      const s=shots[i],field=canvas(viewWidth,viewHeight);
      map(field.getContext('2d'),s.commands,images,s.xy[0],s.xy[1]-78,viewWidth,viewHeight);
      assets['field-'+(i+1)+'.jpg']=field.toDataURL('image/jpeg',.91);
      assets['mob-'+(i+1)+'.png']=mobs[i].image.toDataURL();
    }
    window.motionAssets=assets;
  }
  window.checks={heroHeight:bounds.height,heroWidth:bounds.width,monsters:measurements,source:'Jadecrag tiles/props + V99g rig + approved concept V2',mode:'static offline scale review, no runtime spawn or collision changes'};
  window.scalePreview=stage.toDataURL('image/jpeg',.94);window.lineupPreview=line.toDataURL('image/jpeg',.94);window.ready=true;
}
run().catch(e=>{window.failure=e.stack||e.message;});
