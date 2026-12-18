import {poses,classes,stages,end,scale,names} from './motion.mjs'
import {tailor,outfit} from './cloth.mjs'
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
 const img={}
 const files={archer:'../archer-stills-v1/a.png',face:'../../art/final/warrior-v8/idle.png',shade:'../../art/final/warrior-v8/shadow.png',band:'../../art/proposals/leaf-slime-hats/b-dew-wrap.png',atlas:'../meadow-trailwear/03.png',legs:'../trainee-slots/legs.png',body:'../trainee-slots/body.png'}
 await Promise.all(Object.entries(files).map(async ([k,path])=>img[k]=await image(path)))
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
 const sprite=document.createElement('canvas')
 sprite.width=840;sprite.height=676
 const art=sprite.getContext('2d',{willReadFrequently:location.search.includes('test')})
 const draw=tailor(img),z=cameraScale(100),full={...outfit,band:true,weapon:true}
 const kit={...full},slider=el('input')
 let time=0,dir=1,slow=false,zoom=false,loop=false,playing=!location.search.includes('test')
 function label(str,x,y,size,color='#fff2d9',a='center'){
   c.fillStyle=color;c.font=size+'px Prompt';c.textAlign=a;c.fillText(str,x,y)
 }
 function box(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
 function clip(x,y,w,h){c.save();c.beginPath();c.rect(x,y,w,h);c.clip()}
 function frame(t,k=kit,side=dir,close=zoom,rate=slow?.25:1){
   const {rigs,i,d}=poses(t)
   const pos=zone.x-zone.left+(side>0?d:765-d),y=zone.y-zone.top
   box(0,0,1280,768,'#102c29')
   label('UPCLASS   /   ทุ่งใบอ่อน',22,36,22,'#c6e6d8','left')
   label('ทหารฝึกหัด 03     ·     '+names[i],640,36,25,'#ffde9e')
   label('กล้องเกม 100%    /    '+rate+'×',1258,35,18,'#c6e6d8','right')
   for(const [j,r] of rigs.entries()){
     const x=2+j*426,mid=x+212
     function character(px,py,s){
       c.save();c.translate(px,py);c.scale(side*s,s)
       c.drawImage(img.shade,-168,-31,336,62)
       draw(c,r,j,k);c.restore()
     }
     clip(x,55,424,190)
     const field=n=>c.drawImage(maps[n],mid-pos*z-side*26,205-y*z,zone.w*z,zone.h*z)
     field(0)
     art.clearRect(0,0,840,676)
     art.save();art.translate(364,603)
     art.drawImage(img.shade,-168,-31,336,62)
     draw(art,r,j,k);art.restore()
     c.save();c.translate(mid-side*26,205);c.scale(side*z*scale,z*scale)
     c.imageSmoothingQuality='high'
     c.drawImage(sprite,-364,-603);c.restore()
     field(1);c.restore()
     clip(x,245,424,464)
     const g=c.createRadialGradient(mid,462,33,mid,462,348)
     g.addColorStop(0,'#fff9e8');g.addColorStop(1,'#dfcfb2')
     box(x,245,424,464,g)
     character(mid-(close?0:side*(j===2?29:21)),close?707:675,close?1.55:.83)
     c.fillStyle='#1a403c';c.beginPath();c.roundRect(x+13,257,105,32,16);c.fill()
     label(classes[j],x+65,280,18)
     c.restore()
   }
   for(const [n,name] of names.entries()){
     const x=19+n*317
     label(name,x,745,20,n===i?'#ffda91':'#bbd1c9','left')
     box(x,755,292,4,'#395d54')
     if(n===i)box(x,755,292*(t-stages[n])/((stages[n+1]??end)-stages[n]),4,'#ffd998')
   }
   return rigs
 }
 const on=(b,v)=>b.setAttribute('aria-pressed',!!v)
 function paint(){
   for(const [key,v] of Object.entries({...kit,slow,zoom,loop}))on(el('#'+key),v)
   el('#play').textContent=playing?'หยุด':'เล่น'
   el('#flip').textContent=dir===1?'หันซ้าย':'หันขวา'
   slider.value=time;frame(time)
 }
 function advance(dt){
   const i=stages.findLastIndex(v=>time>=v),a=loop?stages[i]:0,b=loop?(stages[i+1]??end):end
   time=a+(time-a+dt)%(b-a)
 }
 for(const key of Object.keys(kit))el('#'+key).onclick=()=>{kit[key]=kit[key]?null:full[key];paint()}
 for(const b of document.querySelectorAll('[data-i]'))b.onclick=()=>{time=stages[b.dataset.i];playing=true;paint()}
 el('#slow').onclick=()=>{slow=!slow;paint()}
 el('#loop').onclick=()=>{loop=!loop;paint()}
 el('#flip').onclick=()=>{dir*=-1;paint()}
 el('#play').onclick=()=>{playing=!playing;paint()}
 el('#zoom').onclick=()=>{zoom=!zoom;paint()}
 el('#step').onclick=()=>{playing=false;advance(1000/60);paint()}
 slider.oninput=()=>{playing=false;time=+slider.value;paint()}
 let before=performance.now()
 function tick(now){
   if(playing){advance(Math.min(100,now-before)*(slow?.25:1));slider.value=time;frame(time)}
   before=now;requestAnimationFrame(tick)
 }
 paint();requestAnimationFrame(tick)
 window.review={frame,draw,poses,full,stages,end}
}
init().catch(e=>{console.error(e);window.failed=e.stack})
