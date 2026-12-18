import {inspect} from './inspect.mjs'
import {actor} from './actor.mjs'
import {fit} from './fit.mjs'
import catalog from './shirts.json'
import {caster,sample,stages,names,end,scale} from './timeline.mjs'
import {cameraScale} from '../../packages/client/src/logic/camera-zoom.ts'
const {zone,layers}=window.field
const el=s=>document.querySelector(s)
const display=el('canvas'),c=display.getContext('2d',{alpha:false,willReadFrequently:location.search.includes('pixels')})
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
 const [face,shade]=await Promise.all(['../../art/final/warrior-v8/idle.png','../../art/final/warrior-v8/shadow.png'].map(image))
 const actors=[actor({face},false),actor({face},true)]
 const items=new Map()
 for(const item of catalog){
   if(!item.key||items.has(item.key))throw Error('Duplicate or empty key')
   items.set(item.key,fit(await image(item.texture),item))
 }
 const select=el('select')
 for(const item of catalog)select.add(new Option(item.name,item.key))
 select.add(new Option('ถอดเสื้อ • กลับเสื้อกล้าม',''))
 const main=select.value
 function change(key){
   if(key&&!items.has(key))throw Error('Unknown top')
   comparing=false
   select.value=key
   paint()
 }
 select.onchange=()=>change(select.value)
 el('#png').onchange=async e=>{
   const file=e.target.files[0]
   if(!file)return
   const url=URL.createObjectURL(file)
   try{
     const img=new Image();img.src=url
     await img.decode()
     const key='@local'
     items.set(key,fit(img,{key}))
     if(!select.querySelector('[value="@local"]'))select.add(new Option('ลอง PNG ของฉัน',key))
     change(key)
     el('output').textContent=file.name
   }catch(err){el('output').textContent=err.message}
   finally{URL.revokeObjectURL(url);e.target.value=''}
 }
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
 const art=sprite.getContext('2d',{willReadFrequently:location.search.includes('pixels')})
 const paper=document.createElement('canvas')
 paper.width=407;paper.height=568
 const p=paper.getContext('2d')
 const g=p.createRadialGradient(204,268,20,204,288,405)
 g.addColorStop(0,'#fff6df');g.addColorStop(1,'#c5c8b8')
 p.fillStyle=g;p.fillRect(0,0,407,568)
 const pair=catalog.filter(item=>item.compare)
 const toggle=el('#pair')
 let comparing=pair.length===2&&!location.search.includes('test')
 if(pair.length===2){
   toggle.textContent='เทียบสองแบบ'
   toggle.onclick=()=>{comparing=!comparing;paint()}
   if(comparing)select.value=pair[0].key
 }else toggle.hidden=true
 function comparison(ms,dir=1,rate=1){
   const s=sample(ms),rigs=[s.r,caster(ms,s).r]
   box(0,0,1280,720,'#102422')
   for(const [i,item] of pair.entries()){
     const x=i*644
     const tone=i?'#a1dafa':'#b6e7bf'
     label(item.name,x+318,53,30,tone,'center')
     const g=c.createRadialGradient(x+318,322,20,x+318,360,434)
     g.addColorStop(0,'#fff9e9')
     g.addColorStop(1,i?'#c6d7df':'#cbd6c2')
     box(x,84,636,552,g)
     box(x,80,636,4,tone)
     box(x+317,84,2,484,'#526f6826')
     for(const [j,rig] of rigs.entries()){
       const center=x+159+318*j
       c.save()
       c.beginPath();c.rect(x+j*318,84,318,490);c.clip()
       const u=Math.max(0,Math.min(1,(ms-7230)/440,(end-ms)/160))
       const ready=u*u*(3-2*u)
       const shift=j?36-49*ready:0,k=rate<1?1.36:.91-.19*ready
       c.translate(center+dir*shift,rate<1?639:540-43*ready)
       c.scale(dir*k,k)
       if(rate>=1)c.drawImage(shade,-160,-31,320,62)
       actors[j](c,rig,items.get(item.key))
       c.restore()
       label(j?'Mage':'Warrior',center,608,22,'#233e3d','center')
     }
   }
   progress(ms,s,rate)
   return s
 }
 function render(ms,dir=1,rate=1,key=select.value){
   const s=sample(ms),r=s.r
   const x=zone.x-zone.left+(dir>0?s.d:765-s.d),y=zone.y-zone.top
   const rigs=[r,caster(ms,s).r],shirt=items.get(key)
   const bg=n=>c.drawImage(maps[n],233-x*z,423-y*z,zone.w*z,zone.h*z)
   box(0,0,1280,720,'#102422')
   c.save()
   c.beginPath();c.rect(0,72,458,568);c.clip()
   bg(0)
   c.imageSmoothingQuality='high'
   for(const j of [0,1]){
     c.save()
     c.translate(229+dir*(j?-76:76),423);c.scale(dir*scale*z,scale*z)
     c.drawImage(shade,-171,-34,355,69)
     art.clearRect(0,0,760,720)
     art.save();art.translate(380,640);actors[j](art,rigs[j],shirt);art.restore()
     c.drawImage(sprite,-380,-640)
     c.restore()
   }
   bg(1)
   c.restore()
   for(const j of [0,1]){
     const x=462+411*j
     c.save()
     c.beginPath();c.rect(x,72,407,568);c.clip()
     c.drawImage(paper,x,72)
     const k=rate<1?1.63:1.11
     const ready=Math.max(0,Math.min(1,(ms-7450)/220,(end-ms)/150))
     const offset=j?34-75*ready:-48*ready
     c.translate(x+204+dir*offset,rate<1?725:593)
     c.scale(dir*k,k)
     if(rate>=1)c.drawImage(shade,-160,-31,320,62)
     actors[j](c,rigs[j],shirt)
     c.restore()
   }
   label('ทุ่งใบอ่อน',24,46,25)
   label('กล้อง 100%',432,44,18,'#bcd9cc','right')
   label('Warrior',482,46,25)
   label('Mage',893,46,25)
   const title=catalog.find(t=>t.key===key)?.name??(key?'PNG ของฉัน':'เสื้อกล้าม')
   for(const x of [845,1256])label(title,x,44,18,'#bcd9cc','right')
   progress(ms,s,rate)
   return s
 }
 function progress(ms,s,rate){
   for(const [j,name] of names.entries()){
     const x=24+j*238
     label('0'+(j+1),x,688,17,s.i===j?'#f6c572':'#8ca69f')
     label(j===3?'ฟันดาบ / ร่ายเวท':name,x+40,690,24,s.i===j?'#ffda96':'#a6bcb4')
     box(x,704,219,4,'#35514c')
     box(x,704,219*Math.min(1,Math.max(0,(ms-stages[j])/((stages[j+1]??end)-stages[j]))),4,'#e6b467')
   }
   label(rate.toFixed(2)+'×',1254,690,24,'#f3d399','right')
 }
 window.compare=comparison
 window.inspectSleeves=(key=main)=>actors.map((a,i)=>inspect((c,r)=>a(c,r,items.get(key),true),i?caster:sample))
 window.frame=render
 let time=0,dir=1,rate=1,playing=!location.search.includes('test'),last=performance.now()
 const slider=el('input[type=range]')
 function paint(){
   toggle.setAttribute('aria-pressed',String(comparing))
   toggle.textContent=comparing?'ดูบนแมพ':'เทียบสองแบบ'
   if(comparing)comparison(time,dir,rate)
   else render(time,dir,rate)
   slider.value=time;el('#play').textContent=playing?'หยุด':'เล่น'}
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
