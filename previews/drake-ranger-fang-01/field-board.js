// The frame spans the viewport. Keep the real game slots visible below the skill board.
function slots(){
 return [...parent.document.querySelectorAll('.ahud-hit[data-key]')].filter(b=>b.offsetWidth&&b.offsetHeight)
}
function barTop(){
 const top=Math.min(innerHeight,...slots().map(b=>b.getBoundingClientRect().top))
 document.body.style.background='linear-gradient(#06181a99 '+(top-12)+'px, transparent '+top+'px)'
 return top
}
let key='',drag

const send=(type,rank)=>parent.postMessage({type,rank},location.origin)
function leave(){send('close')}
place(mode,642,12,154,40)
place(ui.summary,468,12,166,40)
ui.minus.setAttribute('aria-label','ลดเลเวลแรงทะลวง')
ui.summary.textContent='ศรเขี้ยวมังกร'
ui.summary.onclick=()=>select(0)
ui.career.textContent='รอยร้าวมังกร ›'
ui.career.onclick=fracture
mode.textContent='แรงทะลวง'
mode.onclick=()=>select(1)
ui.points.textContent='ทดลองได้ 2 / 12 สกิล'
ui.legend.querySelector('.learned').lastChild.textContent='ใช้งานอยู่'
ui.legend.querySelector('.ready').lastChild.textContent='ปิดอยู่'
ui.legend.querySelector('.locked').lastChild.textContent='ดูข้อมูล'
ui.legend.querySelector('.skw-legend-note').textContent='ป้ายใต้สกิล · เงื่อนไขจาก Archer'
skills[1].desc='ศรเขี้ยวมังกรแรงขึ้นทุกครั้งที่ทะลุเป้าตรง ตัวแรกได้ดาเมจปกติ โบนัสสูงสุดที่ตัวที่ 4 ไม่นับคมลมด้านข้าง'
skills[0].desc='ชาร์จ 0.55 วิ ยิงทะลุแนวศัตรู แตกคมลมสองข้างและสร้างรอยร้าว 5 วิ เพิ่มดาเมจชั้นละ 4% สูงสุด 3 ชั้น'
function openBase(i){
 const {box}=modal('เงื่อนไขจาก Archer · คลาส 1','small')
 const b=el('div','option',box)
 old(b,i)
 el('span','',b,first[i][1]+' Lv.5')
 el('p','',box,arch[i]>=5?'ครบเงื่อนไขแล้วในชุดทดลอง':'ยังไม่ครบเงื่อนไขในชุดทดลอง')
 el('p','hint',box,'ผังนี้แสดงสกิลของ Drake Ranger เท่านั้น การทดลองไม่เปลี่ยนแต้ม Archer')
}
function controls(){
 const rank=plan[1]
 const passive=pick===1
 if(passive && rank===5){
   const values=levels.querySelectorAll('.skw-value')
   values[0].firstChild.textContent='ก่อนเรียน · Lv. 0'
   values[0].lastChild.textContent='ไม่มีโบนัส'
   values[1].firstChild.textContent='ปัจจุบัน · Lv. 5'
 }
 dt.status.textContent=passive?'ติดตัวอัตโนมัติ · ลากศรเขี้ยวมังกรลงแถบลัดได้':pick===0?'ลากไอคอนศรลงแถบลัด หรือคลิกช่องที่ต้องการ':'ดูรายละเอียดได้ · ยังไม่เปิดใช้ในสนามรอบนี้'
 ui.minus.disabled=!passive||!rank
 dt.btn.disabled=!passive||rank>=5
 dt.btnMain.textContent=passive?(rank===5?'แรงทะลวงเต็มระดับ':'เพิ่มเป็น Lv. '+(rank+1)):pick===0?'ศรเขี้ยวมังกร · Lv.5':'ยังไม่เปิดให้ทดลอง'
 dt.btnCost.textContent=passive?'ไม่เสียแต้ม':pick===0?(key?'ช่อง '+key:'ยังไม่วาง'):''
 ui.reset.textContent=passive?(rank?'ปิดโบนัส':'เปิด Lv.5'):'แรงทะลวง'
 ui.confirm.textContent=key?'กลับไปยิง · '+key:'กลับสู่สนาม'
 dt.ico.style.cursor=pick===0?'grab':'default'
 ui.confirm.disabled=false
}
ui.reset.onclick=()=>pick===1?send('rank',plan[1]?0:5):select(1)
ui.confirm.onclick=leave
dt.btn.onclick=()=>send('rank',plan[1]+1)
ui.minus.onclick=()=>send('rank',plan[1]-1)
document.onkeydown=e=>{
 if(drag&&e.key==='Escape'){endDrag();return}
 if(!e.repeat&&!ui.frame.inert&&(e.key==='Escape'||e.code==='KeyK')){e.preventDefault();leave()}
}
window.addEventListener('message',e=>{
 if(e.source!==parent||e.origin!==location.origin||e.data?.type!=='field')return
 key=e.data.key
 plan[0]=e.data.fang
 plan[1]=e.data.rank
 saved=plan.slice()
 arch[0]=e.data.volley
 arch[1]=5
 arch[2]=e.data.wing
 fit();render()
 if(e.data.placed!=null)dt.status.textContent=e.data.placed?'วางศรเขี้ยวมังกรที่ช่อง '+key+' แล้ว':'วางไม่ได้ · ตรวจระดับสกิลอีกครั้ง'
})

// Capture inside the iframe until release, even outside its scaled board.
const glow=el('div','drop-target',document.body)
glow.style.cssText='position:fixed;pointer-events:none;border:2px solid #fff9aa;box-shadow:0 0 12px #ffbc43;border-radius:7px;background:#ffd15b38'
glow.hidden=true
function slotAt(e){
 return slots().find(b=>{
  const r=b.getBoundingClientRect()
  return e.clientX>=r.left&&e.clientX<r.right&&e.clientY>=r.top&&e.clientY<r.bottom
 })
}
function placeFang(b){
 if(b)parent.postMessage({type:'place',key:b.dataset.key},location.origin)
}
function endDrag(){
 if(!drag)return
 const {source,id,ghost}=drag
 drag=undefined
 ghost?.remove()
 glow.hidden=true
 if(source.hasPointerCapture(id))source.releasePointerCapture(id)
}
function sourceFor(el){
 el.style.touchAction='none'
 el.ondragstart=()=>false
 el.onpointerdown=e=>{
  if(e.button!==0||!e.isPrimary||ui.frame.inert||!plan[0]||(el===dt.ico&&pick!==0))return
  endDrag()
  if(pick!==0)select(0)
  drag={source:el,id:e.pointerId,x:e.clientX,y:e.clientY}
  el.setPointerCapture(e.pointerId)
 }
 el.onlostpointercapture=endDrag
}
sourceFor(nodes[0].btn)
sourceFor(dt.ico)
nodes[0].btn.style.cursor='grab'
document.onpointermove=e=>{
 if(!drag||e.pointerId!==drag.id)return
 if(!drag.ghost){
  if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<6)return
  drag.ghost=art(document.body,0,'drag-icon')
  drag.ghost.style.cssText='position:fixed;width:48px;height:48px;pointer-events:none;border-radius:8px;border:2px solid #ffda78;box-shadow:0 4px 12px #0009'
 }
 drag.ghost.style.left=e.clientX-24+'px'
 drag.ghost.style.top=e.clientY-50+'px'
 const b=slotAt(e)
 glow.hidden=!b
 if(b){
  const r=b.getBoundingClientRect()
  place(glow,r.left,r.top,r.width,r.height)
 }
}
document.onpointerup=e=>{
 if(!drag||e.pointerId!==drag.id)return
 const target=drag.ghost&&slotAt(e)
 endDrag()
 placeFang(target)
}
document.onpointercancel=endDrag
window.addEventListener('blur',endDrag)
document.addEventListener('click',e=>{
 if(e.target===document.body&&!ui.frame.inert&&pick===0)placeFang(slotAt(e))
})
send('ready')
document.fonts.ready.then(()=>{fit();render()})
