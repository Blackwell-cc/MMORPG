import {prepare} from './stage.mjs'
import {finish,render} from './white-arrow.mjs'
import {free,impact,ranges} from './shot.mjs'

const el=id=>document.getElementById(id),img={}
const canvas=el('stage'),ctx=canvas.getContext('2d')
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
const s={time:0,light:'fx',mode:'hit',side:1,dark:true,view:'far',gear:{},reduced}
let rate=1,loop=!reduced,playing=!reduced,clock=reduced?0:-200,last=0
const toggle=(id,on)=>el(id).setAttribute('aria-pressed',String(on))
const labels={hit:'ยิงเข้าเป้า',miss:'เป้าเลื่อนหลบ',cancel:'ผ่อนสายก่อนยิง'}
const lights={fx:'แสงขาว',white:'เฉพาะลูกศร',clean:'ปิดแสง'}
const arrival=()=>impact(ranges[s.view])
const seek=el('seek')

document.body.classList.add('fx')
document.title='UPCLASS Online · Archer A · ลูกศรแสงขาว'
document.querySelector('.wrap strong').textContent='Archer A   ·   ลูกศรแสงขาว'
document.querySelector('.wrap small').textContent='ขั้น 5   /   ปล่อยสายและกระทบเป้า'
el('clean').parentNode.innerHTML='<button id="fx">แสงขาว</button><button id="white">เฉพาะลูกศร</button><button id="clean">ปิดแสง</button>'
el('results').innerHTML='<button id="hit">โดน</button><button id="miss">พลาด</button><button id="cancel">ยกเลิก</button>'
document.querySelector('.keys').innerHTML='<button data-ms="443">ก่อนหลุด</button><button data-ms="444">หลุดสาย</button><button id="mid">กลางทาง</button><button id="contact">กระทบ</button><button id="after">หลังโดน</button>'
el('cape').insertAdjacentHTML('beforebegin','<button id="reduced">ลดการเคลื่อนไหว</button>')
el('status').style.flex='1 1 320px'
seek.max=finish
function paint(){
 s.time=Math.max(0,Math.min(finish,clock))
 const f=render(ctx,img,s)
 seek.value=Math.round(s.time)
 el('time').textContent=(s.time/1000).toFixed(3)+' s'
 el('phase').textContent=f.label
}
function sync(){
 for(const id of Object.keys(ranges))toggle(id,id===s.view)
 for(const id of Object.keys(lights))toggle(id,s.light===(id==='clean'?'off':id))
 for(const id of Object.keys(labels))toggle(id,id===s.mode)
 toggle('dark',s.dark&&s.view!=='field');toggle('mirror',s.side<0);toggle('reduced',s.reduced)
 toggle('full',rate===1);toggle('slow',rate===.25);toggle('loop',loop)
 el('pause').textContent=playing?'พักภาพ':'เล่นต่อ'
 el('cape').textContent=s.gear.shoulders==='none'?'ใส่ผ้าคลุม':'ถอดผ้าคลุม'
 const cancel=s.mode==='cancel',miss=s.mode==='miss'
 document.querySelectorAll('[data-ms]').forEach(b=>b.disabled=cancel)
 el('contact').textContent=cancel?'ผ่อนสาย':miss?'ผ่านเป้า':'กระทบ'
 el('mid').textContent=cancel?'ง้าง':'กลางทาง'
 el('after').textContent=cancel?'คืนท่า':miss?'เลยเป้า':'หลังโดน'
 el('status').textContent=labels[s.mode]+(cancel?'   ·   ยกเลิกที่ 350 ms':'   ·   หลุดสาย '+free+' ms   ·   '+(miss?'ผ่านเป้า ':'ถึงเป้า ')+arrival().toFixed(1)+' ms')
 paint()
}
function tick(now){
 const dt=last?now-last:0
 last=now
 if(playing&&dt>0&&!document.hidden){
  clock+=Math.min(200,dt)*rate
  if(loop&&clock>=finish+325*rate)clock=0
  if(!loop&&clock>=finish){clock=finish;playing=false;sync()}
  else paint()
 }
 requestAnimationFrame(tick)
}
function pauseAt(time){
 playing=false;clock=Math.max(0,Math.min(finish,time));sync()
}
function fire(){
 playing=true;loop=false;clock=0;last=0;sync()
}
function start(){
 for(const id of Object.keys(ranges))el(id).onclick=()=>{s.view=id;sync()}
 for(const id of Object.keys(lights))el(id).onclick=()=>{s.light=id==='clean'?'off':id;sync()}
 for(const id of Object.keys(labels))el(id).onclick=()=>{s.mode=id;if(playing)clock=0;sync()}
 el('dark').onclick=()=>{
  if(s.view==='field'){s.view='far';s.dark=true}
  else s.dark=!s.dark
  sync()
 }
 el('mirror').onclick=()=>{s.side*=-1;sync()}
 el('reduced').onclick=()=>{s.reduced=!s.reduced;sync()}
 el('cape').onclick=()=>{s.gear.shoulders=s.gear.shoulders==='none'?'moss':'none';sync()}
 el('slow').onclick=()=>{rate=.25;sync()}
 el('full').onclick=()=>{rate=1;sync()}
 el('fire').onclick=canvas.onclick=fire
 el('pause').onclick=()=>{
  if(!playing&&clock>=finish)clock=0
  playing=!playing;last=0;sync()
 }
 el('loop').onclick=()=>{
  loop=!loop
  if(loop){playing=true;if(clock>=finish)clock=0}
  sync()
 }
 seek.oninput=e=>pauseAt(+e.target.value)
 document.querySelectorAll('[data-ms]').forEach(b=>b.onclick=()=>pauseAt(+b.dataset.ms))
 el('mid').onclick=()=>pauseAt(s.mode==='cancel'?300:(free+arrival())/2)
 el('contact').onclick=()=>pauseAt(s.mode==='cancel'?450:arrival())
 el('after').onclick=()=>pauseAt(s.mode==='cancel'?755:arrival()+55)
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
