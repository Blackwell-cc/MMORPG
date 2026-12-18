import {actor,initial,letter,ids,names,swap} from './stage.mjs'
import {speed,screen,stride} from './stride.mjs'
import {scale} from '../warrior-gait-v99c/gait.mjs'
export const W=1350,H=546,zoom=.933
const mid=W/2
const clamp=(v,l,h)=>Math.min(h,Math.max(l,v))
export const start=()=>({...initial(),view:'solo',walk:false,ms:0,age:0,distance:0,guide:false,
 x:mid,y:347,offset:0,target:null})
export function camera(s,view){
 Object.assign(s,{view,x:mid,y:347,target:null,offset:0})
}
function limits(s){
 return s.view==='field'?[53,W-53,149,H-24]:[196,W-196,347,347]
}
export function aim(s,x,y){
 const [x0,x1,y0,y1]=limits(s)
 s.target={x:clamp(x,x0,x1),y:clamp(y,y0,y1)}
}
export function advance(s,dt,h=0,v=0,auto=false){
 s.ms+=dt
 const group=s.view==='trio',field=s.view==='field'
 const factor=field?.805:zoom/scale
 const [x0,x1,y0,y1]=limits(s)
 let length=speed*factor*dt/1000
 if(s.target){
  h=s.target.x-s.x;v=s.target.y-s.y
  const remain=Math.hypot(h,v)
  if(remain<=length+.001){length=remain;s.target=null}
 }else if(auto){
  if(!group&&(s.x>=x1-.01||s.x<=x0+.01))s.side=s.x>=x1-.01?-1:1
  h=s.side;v=0
 }
 if(!field)v=0
 const norm=Math.hypot(h,v)||1
 const x=s.x+h*length/norm,y=s.y+v*length/norm
 const dx=group?x-s.x:clamp(x,x0,x1)-s.x,dy=clamp(y,y0,y1)-s.y
 if(Math.abs(h)>.001)s.side=Math.sign(h)
 const step=Math.hypot(dx,dy)/factor
 if(!group){s.x+=dx;s.y+=dy}
 s.offset+=dx
 if(step>1e-6){
  if(!s.walk){s.distance=.47*stride;s.age=0;s.release=null}
  s.walk=true;s.distance+=step;s.age+=dt
 }else if(dt>0){
  if(s.walk)s.release={span:s.age,age:0}
  if(s.release)s.release.age+=dt
  s.walk=false;s.age=0
 }
}
function back(c){
 const g=c.createLinearGradient(0,0,0,H)
 g.addColorStop(0,'#f3e3c4');g.addColorStop(.61,'#fffaef');g.addColorStop(1,'#efdcb7')
 c.fillStyle=g;c.fillRect(0,0,W,H)
}
function path(c,y,offset){
 c.fillStyle='#b79258';c.fillRect(0,y,W,1.5)
 c.fillStyle='#c3a270'
 for(let x=(-offset%140)-140;x<W;x+=140){
  c.fillRect(x,y,2,11)
  c.fillRect(x+70,y,1,6)
 }
}
function field(c,img,s){
 c.drawImage(img.bg,0,0,W,H)
 if(s.target){
  c.strokeStyle='#fff3a3';c.lineWidth=2;c.beginPath()
  c.ellipse(s.target.x,s.target.y,13,6,0,0,2*Math.PI);c.stroke()
 }
 c.save();c.font='600 17px Prompt';c.textAlign='center'
 c.strokeStyle='#143b30';c.lineJoin='round';c.lineWidth=5
 c.strokeText('Archer',s.x,s.y-125)
 letter(c,'Archer',s.x,s.y-125,17,'#fff4d2');c.restore()
 actor(c,img,'archer',s.kits.archer,s.x,s.y,screen,s.side,true,s)
}
export function draw(c,img,s){
 c.save();c.imageSmoothingQuality='high'
 if(s.view==='field'){field(c,img,s);c.restore();return}
 back(c)
 if(s.view==='solo'){
  path(c,504,0)
  actor(c,img,'archer',s.kits.archer,s.x,504,zoom,s.side,true,s)
 }else{
  const compare=s.view==='compare',row=compare?['still','archer']:ids
  const w=W/row.length,base=476,k=compare?.895:zoom*.905
  for(const [i,id] of row.entries()){
   const x=(i+.5)*w
   if(i){c.fillStyle='#c8ae7d70';c.fillRect(i*w,24,1,H-48)}
   const glow=c.createRadialGradient(x,230,18,x,230,276)
   glow.addColorStop(0,'#fffcf5');glow.addColorStop(1,'#fffefa00')
   c.fillStyle=glow;c.fillRect(i*w,0,w,H)
   c.fillStyle='#b89a62';c.fillRect(x-w*.43,base,w*.86,1.3)
   if(!compare){
    c.save();c.beginPath();c.rect(x-w*.43,base+1,w*.86,12);c.clip()
    path(c,base,s.offset*k/zoom);c.restore()
   }
   const tag=compare?(id==='still'?'ชุด A รุ่น 03  ·  ภาพที่รับแล้ว':'Archer  ·  ท่ายืนบนโครง'):names[id]
   letter(c,tag,x,524,compare?21:25,['#885334','#123c36','#434570'][i],compare?'Prompt':'Georgia')
   if(id==='still')actor(c,img,'archer',s.kits.archer,x,base,k)
   else actor(c,img,id,s.kits[id],x,base,k,s.side,true,s)
  }
 }
 c.restore()
}
// Every chapter is sampled from elapsed time, so video and review stills agree.
export const seconds=23
export function chapter(ms){
 const s=start()
 let title='ท่ายืนและการหายใจ',note='ชุด A   /   รุ่น 03'
 if(ms<2800){s.view='compare';s.ms=ms}
 else if(ms<10600){
  const t=ms-2800,first=clamp(t,0,3180),back=clamp(t-3830,0,3180)
  s.x=238+(first-back)*speed*zoom/scale/1000
  s.side=t<3540?1:-1;s.ms=ms
  s.walk=t<3180||(t>=3830&&t<7010)
  s.age=s.walk?(t<3180?t:t-3830):0
  s.distance=.47*stride+(s.walk?s.age:3180)*speed/1000
  if(!s.walk)s.release={span:3180,age:t>=7010?t-7010:t-3180}
  title=s.walk?(s.side>0?'ก้าวไปทางขวา':'เดินกลับทางซ้าย'):t<3540?'หยุด':t<3830?'หันกลับ':'กลับสู่ท่าพัก'
  note='เดิน   /   1×'
 }else if(ms<18600){
  const t=ms-10600
  s.view='trio';s.ms=ms;s.walk=true;s.age=t
  s.distance=.47*stride+t*speed/1000;s.offset=t*speed*zoom/scale/1000
  title='เทียบการเดินบนโครงเดียวกัน';note='Warrior   /   Archer   /   Mage'
  if(t>=1900&&t<4100){swap(s.kits,'archer','warrior');title='สลับชุด Archer กับ Warrior'}
  if(t>=4100&&t<6400){swap(s.kits,'archer','mage');title='สลับชุด Archer กับ Mage'}
  if(t>=6400){swap(s.kits,'archer','mage','shoulders');title='สลับเฉพาะผ้าคลุม'}
 }else{
  s.view='field';s.x=532
  advance(s,Math.min(3940,ms-18600),1)
  if(ms-18600>3940)advance(s,ms-22540)
  title='ทุ่งใบอ่อน';note='ฉากจำลอง   /   กล้อง 100%'
 }
 return {s,title,note}
}
