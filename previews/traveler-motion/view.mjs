import {inspect} from './inspect.mjs'
import {warrior} from './hero.mjs'
import {sample,stages,names,end,scale} from './timeline.mjs'
import {cameraScale} from '../../packages/client/src/logic/camera-zoom.ts'
const {zone,layers}=window.field
const el=s=>document.querySelector(s)
const display=el('canvas'),c=display.getContext('2d',{alpha:false})
const z=cameraScale(100)
const cache=new Map()
async function image(src){
 if(!cache.has(src)){
   const img=new Image()
   img.src=src
   cache.set(src,img.decode().then(()=>img))
 }
 return cache.get(src)
}
async function init(){
 const assets=await Promise.all(layers.map(([f])=>image('../../art/final/meadow-v64/'+f)))
 const [face,shirt,shade]=await Promise.all(['../../art/final/warrior-v8/idle.png','../traveler-body-slot/traveler-a.png','../../art/final/warrior-v8/shadow.png'].map(image))
 const actor=warrior({face,shirt})
 const maps=[false,true].map(front=>{
   const canvas=document.createElement('canvas')
   canvas.width=zone.w;canvas.height=zone.h
   const k=canvas.getContext('2d')
   k.imageSmoothingQuality='high'
   layers.forEach(([,x,y,w,h,flip,over],i)=>{
     if(front!==over)return
     k.save();k.translate(x+(flip?w:0),y);if(flip)k.scale(-1,1)
     k.drawImage(assets[i],0,0,w,h)
     k.restore()
   })
   return canvas
 })
 await document.fonts.load('20px Prompt')
 function box(x,y,w,h,col){
   c.fillStyle=col;c.fillRect(x,y,w,h)
 }
 function label(str,x,y,size,color='#fdf0d2',align='left'){
   c.font=size+'px Prompt';c.fillStyle=color;c.textAlign=align;c.fillText(str,x,y)
 }
 const sprite=document.createElement('canvas')
 sprite.width=760;sprite.height=720
 const art=sprite.getContext('2d')
 function render(ms,dir=1,rate=1){
   const s=sample(ms),r=s.r
   const x=zone.x-zone.left+(dir>0?s.d:765-s.d),y=zone.y-zone.top
   const bg=(n)=>c.drawImage(maps[n],360-x*z,416-y*z,zone.w*z,zone.h*z)
   box(0,0,1280,720,'#112423')
   c.save()
   c.beginPath();c.rect(0,72,760,568);c.clip()
   bg(0)
   c.translate(360,416);c.scale(dir*scale*z,scale*z)
   c.drawImage(shade,-171,-34,355,69)
   art.clearRect(0,0,760,720)
   art.save();art.translate(380,640);actor(art,r);art.restore()
   c.imageSmoothingQuality='high'
   c.drawImage(sprite,-380,-640)
   c.restore()
   c.save();c.beginPath();c.rect(0,72,760,568);c.clip();bg(1);c.restore()
   c.save()
   c.beginPath();c.rect(765,72,515,568);c.clip()
   const g=c.createRadialGradient(1023,360,10,1023,350,410)
   g.addColorStop(0,'#fff6df');g.addColorStop(1,'#c5c8b8')
   box(765,72,515,568,g)
   const k=rate<1?1.85:1.16
   c.translate(1022,rate<1?746:603)
   c.scale(dir*k,k)
   actor(c,r)
   c.restore()
   label('ทุ่งใบอ่อน',26,46,26)
   label('กล้อง 100%',730,44,19,'#c0d8c7','right')
   label('เสื้อนักเดินทาง A',789,46,25)
   label('ขยายไหล่และแขน',1256,44,18,'#c0d8c7','right')
   for(const [j,name] of names.entries()){
     const x=24+j*238
     label('0'+(j+1),x,688,17,s.i===j?'#f6c572':'#8ca69f')
     label(name+(j===3&&s.hit?'  '+s.hit+'/3':''),x+40,690,24,s.i===j?'#ffda96':'#a6bcb4')
     box(x,704,219,4,'#35514c')
     box(x,704,219*Math.min(1,Math.max(0,(ms-stages[j])/((stages[j+1]??end)-stages[j]))),4,'#e6b467')
   }
   label(rate.toFixed(2)+'×',1254,690,24,'#f3d399','right')
   return s
 }
 window.inspectSleeves=()=>inspect(actor)
 window.frame=render
 let time=0,dir=1,rate=1,playing=!location.search.includes('test'),last=performance.now()
 const slider=el('input')
 function paint(){render(time,dir,rate);slider.value=time;el('#play').textContent=playing?'หยุด':'เล่น'}
 el('#play').onclick=()=>{playing=!playing;paint()}
 el('#step').onclick=()=>{playing=false;time=(time+1000/60)%end;paint()}
 el('#flip').onclick=()=>{dir=-dir;paint()}
 el('#slow').onclick=e=>{rate=rate===1?.25:1;e.target.setAttribute('aria-pressed',String(rate===.25));paint()}
 slider.oninput=()=>{time=+slider.value;playing=false;paint()}
 for(const b of document.querySelectorAll('[data-t]'))b.onclick=()=>{time=Number(b.dataset.t);playing=true;paint()}
 function tick(now){
   if(playing){time=(time+Math.max(0,Math.min(now-last,100))*rate)%end;paint()}
   last=now;requestAnimationFrame(tick)
 }
 paint()
 requestAnimationFrame(tick)
}
init().catch(e=>{console.error(e);window.failed=String(e)})