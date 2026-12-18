import {wardrobe} from './wardrobe.mjs'
import {fit} from '../shared-shirt/fit.mjs'
import {sample,caster,stages,end} from './motion.mjs'
import {attacks,total} from '../traveler-motion/timeline.mjs'
const el=s=>document.querySelector(s)
const canvas=el('canvas'),c=canvas.getContext('2d',{alpha:false,willReadFrequently:location.search.includes('test')})
const slots={shirt:'เสื้อ A',pants:'กางเกง',boots:'รองเท้า',guard:'ปลอกแขน',glove:'ถุงมือ',hat:'หมวก',main:'มือหลัก',off:'มือรอง'}
const base={shirt:true},lower={...base,pants:true},travel={...lower,boots:true,guard:true,glove:true},full={...travel,hat:true,main:true,off:true}
const presets={'เดิม':base,'กางเกงใหม่':lower,'ชุดเดินทาง':travel,'ครบชุด':full}
async function init(){
 const img={}
 await Promise.all(Object.entries({face:'../../art/final/warrior-v8/idle.png',shade:'../../art/final/warrior-v8/shadow.png',
 shirt:'../traveler-body-slot/traveler-a.png',leather:'leather.png',arms:'arms.png',cap:'cap.png'}).map(async([id,file])=>{
   const im=new Image();im.src=file;await im.decode();img[id]=im
 }))
 await document.fonts.load('22px Prompt')
 const top=fit(img.shirt,{key:'top.traveler-outfit'}),draw=wardrobe(img)
 let time=0,dir=1,slow=false,zoom=false,playing=!location.search.includes('test'),kit={...full}
 const slider=el('input'),set=(b,on)=>b.setAttribute('aria-pressed',String(on))
 const label=(str,x,y,size,color='#fff3d6',align='center')=>{
   c.font=size+'px Prompt';c.fillStyle=color;c.textAlign=align;c.fillText(str,x,y)
 }
 const gradient=c.createRadialGradient(640,316,68,640,350,740)
 gradient.addColorStop(0,'#fff9ec');gradient.addColorStop(1,'#dad2bc')
 const active=k=>Object.keys(presets).find(name=>Object.keys(slots).every(id=>!!presets[name][id]===!!k[id]))||'เลือกทีละชิ้น'
 const ramp=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}
 function frame(ms,k=kit,side=dir,close=zoom,speed=slow?.25:1){
   const s=sample(ms),rs=[s.r,caster(ms).r]
   const attack=Math.max(...attacks.map(t=>ramp(Math.min(ms-t+145,t+total+120-ms)/120)))
   const focus=ramp(Math.min(ms-7230,end-ms)/350)
   c.fillStyle='#132b2b';c.fillRect(0,0,1280,720)
   c.fillStyle=gradient;c.fillRect(0,71,1280,572)
   c.fillStyle='#bba787';c.fillRect(639,94,1,528)
   label('UPCLASS    /    ชุดเดินทาง',31,46,25,'#f8ddb0','left')
   label(active(k),640,46,26)
   label(close?'ขยายช่วงขา':'Warrior   ×   Mage',1248,45,20,'#c7e3d8','right')
   for(const [j,r] of rs.entries()){
     c.save()
     c.beginPath();c.rect(640*j,72,639,526);c.clip()
     const center=320+j*640
     const d=close?1.66:.88-.055*focus
     c.translate(center+(j?27:-15)*side,close?538:550-13*focus)
     c.scale(side*d,d)
     c.drawImage(img.shade,-168,-31,336,62)
     draw(c,r,j,k.shirt?top:null,k,attack)
     c.restore()
     label(j?'Mage':'Warrior',center,625,23,'#263d3c')
   }
   for(const [i,name] of ['ยืน','เดิน','วิ่ง','ฟันดาบ / ร่ายเวท'].entries()){
     const x=32+i*265
     label(name,x,686,22,s.i===i?'#ffda91':'#a0bab5','left')
     c.fillStyle='#3e5c59';c.fillRect(x,700,238,4)
     if(s.i===i){c.fillStyle='#edbd73';c.fillRect(x,700,238*(ms-stages[i])/((stages[i+1]??end)-stages[i]),4)}
   }
   label(speed.toFixed(2)+'×',1248,690,24,'#ffda91','right')
   return rs
 }
 window.frame=frame;window.sets=presets
 if(location.search.includes('test'))window.testLayers={draw,top,sample,caster,slots}
 function paint(){
   for(const b of el('#gear').children)set(b,!!kit[b.value])
   for(const b of el('#presets').children)set(b,b.value===active(kit))
   set(el('#slow'),slow);set(el('#zoom'),zoom)
   el('#play').textContent=playing?'หยุด':'เล่น'
   slider.value=time;frame(time)
 }
 function button(group,key,text,fn){
   const b=document.createElement('button')
   b.value=key;b.textContent=text;b.onclick=()=>{fn();paint()}
   el(group).append(b)
 }
 for(const [key,val] of Object.entries(presets))button('#presets',key,key,()=>kit={...val})
 for(const [key,val] of Object.entries(slots))button('#gear',key,val,()=>kit[key]=!kit[key])
 el('#play').onclick=()=>{playing=!playing;paint()}
 el('#slow').onclick=()=>{slow=!slow;paint()}
 el('#flip').onclick=()=>{dir=-dir;paint()}
 el('#step').onclick=()=>{playing=false;time=(time+1000/60)%end;paint()}
 el('#zoom').onclick=()=>{zoom=!zoom;paint()}
 slider.oninput=()=>{playing=false;time=+slider.value;paint()}
 for(const b of document.querySelectorAll('[data-t]'))b.onclick=()=>{time=+b.dataset.t;playing=true;paint()}
 let last=performance.now()
 function tick(now){
   if(playing){time=(time+Math.min(100,now-last)*(slow?.25:1))%end;slider.value=time;frame(time)}
   last=now;requestAnimationFrame(tick)
 }
 paint();requestAnimationFrame(tick)
}
init().catch(e=>{console.error(e);window.failed=String(e)})