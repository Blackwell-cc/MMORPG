import {start,advance,draw,aim,camera,W,H} from './course.mjs'
import {slots,sets,swap,prepare,names} from './stage.mjs'
const el=id=>document.getElementById(id)
const s=start(),img={},held=new Set(),views=['solo','field','trio']
const canvas=el('world'),ctx=canvas.getContext('2d')
let auto=!matchMedia('(prefers-reduced-motion: reduce)').matches,paused=false,rate=1,last=0
const pressed=(key,v)=>el(key).setAttribute('aria-pressed',String(v))
const label=(key,t)=>{if(el(key).textContent!==t)el(key).textContent=t}
function paint(){
 draw(ctx,img,s)
 label('status',(paused?'พักภาพ':s.walk?'เดิน':'ยืนพัก')+'  ·  '+(s.side<0?'ซ้าย':'ขวา')+(s.view==='field'?'  ·  ฉากจำลอง':''))
 canvas.dataset.mode=s.walk?'walk':'idle';canvas.dataset.side=s.side
 canvas.dataset.x=s.x.toFixed(2);canvas.dataset.y=s.y.toFixed(2)
 canvas.dataset.distance=s.distance.toFixed(2)
}
function ui(){
 for(const v of views)pressed(v,s.view===v)
 pressed('guide',s.guide);pressed('travel',auto);pressed('pause',paused);pressed('speed',rate<1)
 label('guide',s.guide?'ซ่อนข้อต่อ':'ดูข้อต่อ')
 label('travel',auto?'หยุดเดิน':'เดินอัตโนมัติ')
 label('pause',paused?'เล่นต่อ':'พักภาพ')
 label('speed',rate<1?'¼×':'1×')
 label('unequip',el('part').value==='all'?'ถอดทั้งชุด':'ถอดจาก Archer')
 const k=s.kits.archer,value=key=>slots[key][1][k[key]]
 label('hint','Archer  ·  '+['body','legs','feet','wrists','right-hand','left-hand'].map(value).join('   /   '))
 paint()
}
function tick(dt){
 const key=(a,b)=>Number(held.has(a)||held.has(b))
 const x=key('KeyD','ArrowRight')-key('KeyA','ArrowLeft')
 const y=key('KeyS','ArrowDown')-key('KeyW','ArrowUp')
 advance(s,dt,x,y,auto)
 paint()
}
function loop(t){
 if(!paused&&last&&t>last&&!document.hidden)tick(Math.min(125,t-last)*rate)
 last=t;requestAnimationFrame(loop)
}
function override(){
 held.clear();auto=false;s.target=null;paused=false
}
function control(key,down){
 if(down){
  if(!held.size)override()
  if(['KeyW','KeyS','ArrowUp','ArrowDown'].includes(key)&&s.view!=='field')camera(s,'field')
  held.add(key)
 }else held.delete(key)
 ui()
}
function setup(){
 for(const [id,[title]] of Object.entries(slots)){
  if(Object.values(s.kits).some(k=>k[id]!=='none'))el('part').add(new Option(title,id))
 }
 el('part').onchange=()=>{el('part').blur();ui()}
 for(const view of views)el(view).onclick=()=>{camera(s,view);ui()}
 el('speed').onclick=()=>{rate=rate===1?.25:1;ui()}
 el('pause').onclick=()=>{paused=!paused;ui()}
 el('step').onclick=()=>{paused=true;tick(1000/30);ui()}
 el('travel').onclick=()=>{const next=!auto;override();auto=next;ui()}
 el('guide').onclick=()=>{s.guide=!s.guide;ui()}
 el('face').onclick=()=>{s.side*=-1;s.target=null;ui()}
 for(const id of ['mage','warrior'])el(id).onclick=()=>{
  const key=el('part').value
  if(key!=='all'&&s.kits.archer[key]===s.kits[id][key]){
   label('hint','ทั้งสองตัวละครใส่อุปกรณ์ช่องนี้เหมือนกัน ลองสลับกับอีกอาชีพหรือเลือกชิ้นอื่น')
   return
  }
  swap(s.kits,'archer',id,key)
  if(s.view!=='trio')camera(s,'trio')
  ui()
  label('hint','สลับ'+el('part').selectedOptions[0].text+'กับ '+names[id]+' แล้ว   ·   '+el('hint').textContent)
 }
 el('reset').onclick=()=>{s.kits=sets();ui()}
 el('unequip').onclick=()=>{
  const key=el('part').value
  for(const k of key==='all'?Object.keys(slots):[key])s.kits.archer[k]='none'
  ui()
 }
 const dir=['KeyA','KeyD','KeyW','KeyS','ArrowLeft','ArrowRight','ArrowUp','ArrowDown']
 for(const [id,key] of [['left','KeyA'],['right','KeyD']]){
  const btn=el(id)
  btn.onpointerdown=e=>{btn.setPointerCapture(e.pointerId);control(key,true)}
  btn.onlostpointercapture=()=>control(key,false)
  btn.oncontextmenu=e=>e.preventDefault()
 }
 window.addEventListener('keydown',e=>{
  if((e.target.tagName==='SELECT'&&!e.code.startsWith('Key'))||e.altKey||e.metaKey||e.ctrlKey)return
  if(dir.includes(e.code)){e.preventDefault();if(!e.repeat)control(e.code,true)}
  else if(e.code==='Space'&&e.target.tagName!=='BUTTON'){e.preventDefault();if(!e.repeat)el('pause').click()}
 })
 window.addEventListener('keyup',e=>{if(held.has(e.code))control(e.code,false)})
 window.addEventListener('blur',()=>{held.clear();s.target=null;last=0})
 canvas.oncontextmenu=e=>e.preventDefault()
 canvas.onpointerdown=e=>{
  if(e.button!==0&&e.button!==2)return
  const box=canvas.getBoundingClientRect(),x=(e.clientX-box.left)*W/box.width,y=(e.clientY-box.top)*H/box.height
  override();canvas.focus({preventScroll:true})
  if(s.view==='trio'){s.side=x<W/2?-1:1;auto=true}
  else aim(s,x,y)
  ui()
 }
 s.x=auto?246:W/2
 ui();requestAnimationFrame(loop)
}
Promise.all(Object.entries(window.artSources).map(async ([k,url])=>{
 const im=new Image();im.src=url;await im.decode();img[k]=im
})).then(()=>{img.tailor=prepare(img);setup()}).catch(e=>{console.error(e);label('status','โหลดภาพไม่สำเร็จ')})
