import {prepare} from './stage.mjs'
import {scene,phase} from './archery.mjs'
import {end,ranges} from './shot.mjs'
const el=id=>document.getElementById(id),img={}
const canvas=el('stage'),ctx=canvas.getContext('2d')
const repeat=!matchMedia('(prefers-reduced-motion: reduce)').matches
const s={time:0,white:false,side:1,dark:false,field:false,near:false,gear:{}}
let mode='far',rate=1,loop=repeat,playing=repeat,clock=repeat?-240:0,last=0
const toggle=(id,on)=>el(id).setAttribute('aria-pressed',String(on))
function paint(){
 s.time=Math.max(0,Math.min(end,clock))
 scene(ctx,img,s)
 el('seek').value=Math.round(s.time)
 el('time').textContent=(s.time/1000).toFixed(3)+' s'
 el('phase').textContent=phase(s.time,ranges[mode])
}
function sync(){
 for(const id of Object.keys(ranges))toggle(id,id===mode)
 toggle('white',s.white);toggle('clean',!s.white)
 toggle('dark',s.dark&&!s.field);toggle('mirror',s.side<0)
 toggle('full',rate===1);toggle('slow',rate===.25);toggle('loop',loop)
 el('pause').textContent=playing?'พักภาพ':'เล่นต่อ'
 el('cape').textContent=s.gear.shoulders==='none'?'ใส่ผ้าคลุม':'ถอดผ้าคลุม'
 el('status').textContent=(s.white?'เปิดแสงขาวเมื่อลูกศรหลุดจากสาย':'ปิดเอฟเฟกต์')+
  '   ·   '+(s.field?'ฉากจำลองที่กล้อง 100%':'เป้าฝึก')+'   ·   '+(s.side===1?'ยิงไปทางขวา':'ยิงไปทางซ้าย')
 paint()
}
function tick(now){
 const dt=last?now-last:0
 last=now
 if(playing&&dt>0&&!document.hidden){
  clock+=Math.min(200,dt)*rate
  if(loop&&clock>=end+425*rate)clock=0
  if(!loop&&clock>=end){clock=end;playing=false;sync()}
  else paint()
 }
 requestAnimationFrame(tick)
}
function pauseAt(time){
 playing=false;clock=Math.max(0,Math.min(end,time));sync()
}
function fire(){
 if(!loop&&playing&&clock>0&&clock<end)return
 playing=true;loop=false;clock=0;last=0;sync()
}
function view(id){
 mode=id;s.field=id==='field';s.near=id==='near';sync()
}
function start(){
 for(const key of Object.keys(ranges))el(key).onclick=()=>view(key)
 el('dark').onclick=()=>{s.dark=s.field||!s.dark;if(s.field)view('far');else sync()}
 el('mirror').onclick=()=>{s.side*=-1;sync()}
 el('clean').onclick=()=>{s.white=false;sync()}
 el('white').onclick=()=>{s.white=true;sync()}
 el('cape').onclick=()=>{s.gear.shoulders=s.gear.shoulders==='none'?'moss':'none';sync()}
 el('slow').onclick=()=>{rate=.25;sync()}
 el('full').onclick=()=>{rate=1;sync()}
 el('fire').onclick=canvas.onclick=fire
 el('pause').onclick=()=>{
  if(!playing&&clock>=end)clock=0
  playing=!playing;last=0;sync()
 }
 el('loop').onclick=()=>{
  loop=!loop
  if(loop){playing=true;if(clock>=end)clock=0}
  sync()
 }
 el('seek').oninput=e=>pauseAt(+e.target.value)
 document.querySelectorAll('[data-ms]').forEach(b=>b.onclick=()=>pauseAt(+b.dataset.ms))
 document.addEventListener('visibilitychange',()=>{last=0})
 document.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey)return
  if(e.code==='Space'){
   e.preventDefault();if(!e.repeat)fire()
  }else if(e.code==='ArrowLeft'||e.code==='ArrowRight'){
   e.preventDefault();pauseAt(s.time+(e.code==='ArrowLeft'?-1:1)*1000/60)
  }
 })
 sync();requestAnimationFrame(tick)
}
Promise.all(Object.entries(window.artSources).map(async ([name,src])=>{
 const im=new Image();im.src=src;await im.decode();img[name]=im
})).then(()=>{img.tailor=prepare(img);start()}).catch(error=>{
 el('status').textContent='โหลดภาพไม่สำเร็จ กรุณาเปิดไฟล์ฉบับเต็ม';console.error(error)
})
