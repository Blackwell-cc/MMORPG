import {load} from './assets.mjs'
import {equipment} from './grip.mjs'
import {sample,paint,duration,distance} from './motion.mjs'
import {scale} from '../../packages/client/src/art/world/codex/mage/mage.mjs'
import {cameraScale} from '../../packages/client/src/logic/camera-zoom.ts'
const el=s=>document.querySelector(s)
const cv=el('canvas'),c=cv.getContext('2d',{alpha:false,willReadFrequently:location.search.includes('test')})
const {zone,layers}=window.field
const cache=new Map()
function image(src){
 if(!cache.has(src)){
   const img=new Image();img.src=src;cache.set(src,img.decode().then(()=>img))
 }
 return cache.get(src)
}
async function init(){
 const img=await load()
 window.gear=equipment(img)
 await document.fonts.load('20px Prompt')
 const assets=await Promise.all(layers.map(([f])=>image('../../art/final/meadow-v64/'+f)))
 const maps=[false,true].map(front=>{
   const canvas=document.createElement('canvas')
   canvas.width=zone.w;canvas.height=zone.h
   const k=canvas.getContext('2d',{willReadFrequently:true})
   k.imageSmoothingQuality='high'
   layers.forEach(([,x,y,w,h,flip,over],i)=>{
     if(front!==over)return
     k.save();k.translate(x+(flip?w:0),y);if(flip)k.scale(-1,1)
     k.drawImage(assets[i],0,0,w,h);k.restore()
   })
   return canvas
 })
 const z=cameraScale(100)
 // Rasterize the same pose once for the small game camera and large inspection view.
 const sprite=document.createElement('canvas')
 sprite.width=1440;sprite.height=860
 const art=sprite.getContext('2d',{willReadFrequently:location.search.includes('test')})

 const slider=el('input'),controls={zoom:false,slow:false,turn:false,light:true,book:true}
 let playing=!location.search.includes('test'),time=0,prev=performance.now()
 function text(s,x,y,size,color='#fff4d9',align='center'){
   c.fillStyle=color;c.font=size+'px Prompt';c.textAlign=align;c.fillText(s,x,y)
 }
 function box(x,y,w,h,color,round=0){c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,round);c.fill()}
 function clip(x,y,w,h){c.save();c.beginPath();c.rect(x,y,w,h);c.clip()}
 function frame(t,opts=controls){
   const {zoom,slow,turn,light,book}={...controls,...opts}
   const side=turn?-1:1
   const pos=zone.x-zone.left+(turn?740-distance(t):distance(t)),y=zone.y-zone.top
   box(0,0,1280,768,'#0d2724')
   text('UPCLASS   /   ทุ่งใบอ่อน',24,36,21,'#c9e7d8','left')
   text(zoom?'จุดจับอาวุธ':'อุปกรณ์ทุ่งใบอ่อน   ·   ชุด 03',640,36,23,'#ffda94')
   text('กล้องเกม 100%   /   '+(slow?'0.25':'1')+'×',1256,36,18,'#c9e7d8','right')
   for(const id of [0,1]){
     const x=id*641,mid=x+319,q=sample(t,id,book)
     const quality=zoom?1:1.5
     if(!zoom){
       art.setTransform(1,0,0,1,0,0);art.clearRect(0,0,sprite.width,sprite.height)
       art.setTransform(quality,0,0,quality,450,815)
       paint(art,img,q,light)
     }
     function draw(px,py,k){
       c.save();c.translate(px,py);c.scale(side*k,k)
       c.save();c.scale(1,.16)
       const shadow=c.createRadialGradient(0,0,1,0,0,163)
       shadow.addColorStop(0,'#20150ea8');shadow.addColorStop(.7,'#28190f70');shadow.addColorStop(1,'#35231400')
       box(-165,-164,330,328,shadow);c.restore()
       if(zoom)paint(c,img,q,light)
       else {c.imageSmoothingQuality='high';c.scale(1/quality,1/quality);c.drawImage(sprite,-450,-815)}
       c.restore()
     }
     clip(x,55,639,195)
     const field=n=>c.drawImage(maps[n],mid-pos*z-side*48,212-y*z,zone.w*z,zone.h*z)
     field(0);draw(mid-side*48,212,scale*z);field(1);c.restore()
     clip(x,251,639,454)
     const g=c.createRadialGradient(mid,460,50,mid,460,435)
     g.addColorStop(0,'#fff8df');g.addColorStop(1,'#c1caaa')
     box(x,251,639,454,g)
     const h=q.r.left.hand,k=zoom?(id?2.15:1.92):.84
     if(zoom)draw(mid-side*(h.x-(id?(book?-10:5):76))*k,492-(h.y-(id?27:0))*k,k)
     else draw(mid-side*34,674,k)
     if(!opts.clean){
       box(x+18,268,112,35,'#183c33',18)
       text(id?'Mage':'Archer',x+74,293,20)
     }
     c.restore()
   }
   for(const [i,name] of ['ยืน','เดิน','วิ่ง','ยิงธนู  /  ร่ายเวท'].entries()){
     const a=[0,1800,4400,6700,duration],x=i*316+12
     const active=t>=a[i]&&t<a[i+1]
     box(x,718,307,39,active?'#efcc88':'#1a4038',12)
     text(name,x+153,745,19,active?'#172e27':'#d9e9ce')
   }
 }
 // One camera for the pose, one tracking the book. Both use this frame's same skeleton.
 function mageView(t,reference){
   const q=sample(t,1,true),h=q.r.left.hand
   box(0,0,1280,768,'#102b28')
   text('UPCLASS    /    MAGE',30,43,23,'#e1efda','left')
   text('ตำราสปอร์ปุ๊กปิ๊ก    ·    มือซ้าย',1250,43,23,'#ffdb96','right')
   function panel(x,w,caption,draw){
     clip(x,70,w,625)
     const g=c.createRadialGradient(x+w/2,370,60,x+w/2,370,490)
     g.addColorStop(0,'#fff7df');g.addColorStop(1,'#e5d2a4')
     box(x,70,w,625,g)
     draw(x+w/2)
     c.restore()
     text(caption,x+w/2,740,22,'#ffe3ab')
   }
   function live(x,y,k){
     c.save();c.translate(x,y);c.scale(k,k)
     paint(c,img,q,false);c.restore()
   }
   if(reference){
     panel(0,426,'ภาพที่เลือก',mid=>c.drawImage(reference,0,0,759,1024,mid-198,130,396,535))
     panel(428,425,'ท่ากอดตำราบนโครง Mage',mid=>live(mid,612,1))
   }else{
     const pos=zone.x-zone.left+distance(t),y=zone.y-zone.top
     panel(0,853,['ยืน','เดิน','วิ่ง','ร่ายเวท'][q.i],mid=>{
       const k=1.8
       const field=n=>c.drawImage(maps[n],mid-50-pos*k,636-y*k,zone.w*k,zone.h*k)
       field(0)
       c.save();c.translate(mid-50,636);c.scale(1,.17)
       const shadow=c.createRadialGradient(0,0,0,0,0,166)
       shadow.addColorStop(0,'#231912bc');shadow.addColorStop(1,'#20150c00')
       box(-168,-168,336,336,shadow);c.restore()
       live(mid-50,636,1.12);field(1)
     })
   }
   panel(855,425,'ขยายมือซ้าย',mid=>live(mid-(h.x+10)*2.65,393-(h.y-28)*2.65,2.65))
 }
 function tick(now){
   if(playing){time=(time+Math.min(75,now-prev)*(controls.slow?.25:1))%duration;slider.value=time;frame(time)}
   prev=now;requestAnimationFrame(tick)
 }
 function pause(v){playing=v;el('#play').textContent=v?'หยุด':'เล่น'}
 for(const key in controls){
   const button=el('#'+key)
   button.setAttribute('aria-pressed',controls[key])
   button.onclick=()=>{controls[key]=!controls[key];button.setAttribute('aria-pressed',controls[key]);frame(time)}
 }
 el('#play').onclick=()=>pause(!playing)
 slider.oninput=()=>{pause(false);time=+slider.value;frame(time)}
 for(const b of document.querySelectorAll('[data-t]'))b.onclick=()=>{time=+b.dataset.t;pause(true)}
 frame(0);window.review={frame,sample,mageView};requestAnimationFrame(tick)
}
init().catch(e=>{console.error(e);document.body.prepend(String(e))})
