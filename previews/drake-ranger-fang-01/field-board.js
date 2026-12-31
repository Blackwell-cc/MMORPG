// The frame spans the viewport. Keep the real game slots visible below the skill board.
function slots(){
 return [...parent.document.querySelectorAll('.ahud-hit[data-key]')].filter(b=>b.offsetWidth&&b.offsetHeight)
}
function barTop(){
 const top=Math.min(innerHeight,...slots().map(b=>b.getBoundingClientRect().top))
 document.body.style.background='linear-gradient(#06181a99 '+(top-12)+'px, transparent '+top+'px)'
 return top
}
let sealKey='',key='',skyKey='',flareKey='',cataclysmKey='',vineKey='',rootsKey='',drag
const usable=i=>i===11&&valid(arch,plan,11)||i===8&&plan[7]===5&&plan[6]>=5||i===6||i===0||i===3||i===2&&plan[1]===5||i===5&&plan[4]===5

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
ui.points.textContent='ทดลองได้ 12 / 12 สกิล'
ui.legend.querySelector('.learned').lastChild.textContent='ใช้งานอยู่'
ui.legend.querySelector('.ready').lastChild.textContent='ปิดอยู่'
ui.legend.querySelector('.locked').lastChild.textContent='ล็อก'
ui.legend.querySelector('.skw-legend-note').textContent='ป้ายใต้สกิล · เงื่อนไขจาก Archer'
skills[5].desc='ศรเพลิงตก 3 ระลอก มังกรไฟพุ่งถล่มปิดท้าย เป้าที่มีรอยร้าวครบ 3 ชั้นรับดาเมจเพิ่มและล้างชั้น'
skills[4].desc='สกิลไฟแรงขึ้นเมื่อมอนติดตราไฟของเรา ระเบิดแรกสร้างตรา 3 วิ จังหวะปะทุซ้ำได้โบนัสทันที'
skills[3].desc='ศรระเบิดแล้วปะทุซ้ำที่เดิมหลัง 0.45 วิ ติดตราไฟและเพิ่มรอยร้าวมังกรเพียง 1 ชั้นต่อเป้าต่อชุด'
skills[2].desc='ชาร์จ 0.77 วิ มังกรทะลุแนวกว้าง เป้าที่มีรอยร้าวครบ 3 ชั้นจะระเบิดรับดาเมจเพิ่มแล้วล้างชั้น'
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
 const rank=plan[pick]
 const passive=skills[pick].kind==='passive'
 ui.minus.setAttribute('aria-label','ลดเลเวล'+skills[pick].name)
 if(passive && rank===5){
   const values=levels.querySelectorAll('.skw-value')
   values[0].firstChild.textContent='ก่อนเรียน · Lv. 0'
   values[0].lastChild.textContent='ไม่มีโบนัส'
   values[1].firstChild.textContent='ปัจจุบัน · Lv. 5'
 }
 dt.status.textContent=passive?'ติดตัวอัตโนมัติ · ลากศรเขี้ยวมังกรลงแถบลัดได้':pick===0?'ลากไอคอนศรลงแถบลัด หรือคลิกช่องที่ต้องการ':'ดูรายละเอียดได้ · ยังไม่เปิดใช้ในสนามรอบนี้'
 ui.minus.disabled=!passive||!rank
 dt.btn.disabled=!passive||rank>=5
 dt.btnMain.textContent=passive?(rank===5?'เต็มระดับแล้ว':'เพิ่มเป็น Lv. '+(rank+1)):pick===0?'ศรเขี้ยวมังกร · Lv.5':'ยังไม่เปิดให้ทดลอง'
 dt.btnCost.textContent=passive?'ไม่เสียแต้ม':pick===0?(key?'ช่อง '+key:'ยังไม่วาง'):''
 ui.reset.textContent=pick===5?'เลือดมังกรเดือด':passive?(rank?'ปิดโบนัส':'เปิด Lv.5'):'แรงทะลวง'
 ui.confirm.textContent=key?'กลับไปยิง · '+key:'กลับสู่สนาม'
 dt.ico.style.cursor=pick===0?'grab':'default'
 if(pick===2){
  const values=levels.querySelectorAll('.skw-value')
  values[0].firstChild.textContent='ท่าใหญ่ · ทะลุ 10 ตัว'
  values[0].lastChild.textContent='620%'
  values[1].firstChild.textContent='รอยร้าว 3 ชั้น'
  values[1].lastChild.textContent='620% + 150%'
  dt.status.textContent=usable(2)?'ยิงศรเขี้ยวมังกร 3 ครั้ง แล้วปล่อยศรมังกรผ่าเวหา':'เปิดแรงทะลวง Lv.5 เพื่อใช้ท่านี้'
  dt.btnMain.textContent='ศรมังกรผ่าเวหา · Lv.5'
  dt.btnCost.textContent=skyKey?'ช่อง '+skyKey:'ลากลงแถบลัด'
  ui.confirm.textContent=skyKey&&usable(2)?'กลับไปยิง · '+skyKey:'กลับสู่สนาม'
  dt.ico.style.cursor=usable(2)?'grab':'default'
 }
 if(pick===4){
  dt.status.textContent=rank?'ตราไฟจะสว่างและมีเกล็ดมังกรเมื่อได้โบนัส':'ปิดโบนัสอยู่ · เปิดเพื่อเทียบดาเมจ'
  ui.confirm.textContent=flareKey?'กลับไปยิง · '+flareKey:'กลับสู่สนาม'
 }
 if(pick===3){
  const values=levels.querySelectorAll('.skw-value')
  values[0].firstChild.textContent='ระเบิดแรก'
  values[0].lastChild.textContent='235% · สูงสุด 6 ตัว'
  values[1].firstChild.textContent='ปะทุซ้ำ · 0.45 วิ'
  values[1].lastChild.textContent='110% · รวม 345%'
  dt.status.textContent='ยิงใส่ฝูงมอน · ยิงซ้ำตอนมีตราไฟเพื่อจุดเชื้อใต้เถ้า'
  dt.btnMain.textContent='ศรเพลิงปะทุ · Lv.10'
  dt.btnCost.textContent=flareKey?'ช่อง '+flareKey:'ลากลงแถบลัด'
  ui.confirm.textContent=flareKey?'กลับไปยิง · '+flareKey:'กลับสู่สนาม'
  dt.ico.style.cursor='grab'
 }
 if(pick===8){
  const values=levels.querySelectorAll('.skw-value')
  values[0].replaceChildren()
  values[1].replaceChildren()
  el('span','',values[0],'ตรึง 2.5 วิ · 10 ตัว')
  el('b','',values[0],'135% × 4')
  el('span','',values[1],'แตก +150%')
  el('b','',values[1],'โล่ 16% · 5 วิ')
  dt.status.textContent=usable(8)?'จับมอนรอบเป้า · รอยร้าว 3 ชั้นแตกครั้งสุดท้าย':'เปิดเกล็ดคืนชีพ Lv.5 เพื่อใช้ท่านี้'
  dt.btnMain.textContent='พันธนาการ · Lv.5'
  dt.btnCost.textContent=rootsKey?'ช่อง '+rootsKey:'ลากลงแถบลัด'
  ui.confirm.textContent=rootsKey&&usable(8)?'กลับไปใช้ · '+rootsKey:'กลับสู่สนาม'
  ui.reset.textContent='เกล็ดคืนชีพ'
  dt.ico.style.cursor=usable(8)?'grab':'default'
 }
 nodes[8].btn.style.cursor=usable(8)?'grab':'pointer'
 if(pick===7){
  dt.status.textContent=rank?'ยิงศรเถาวัลย์ล่าเหยื่อให้โดน 3 ตัวขึ้นไปในครั้งเดียว':'ปิดเกล็ดคืนชีพอยู่ · เปิดเพื่อเปรียบเทียบ'
  ui.confirm.textContent=vineKey?'กลับไปยิง · '+vineKey:'กลับสู่สนาม'
 }
 if(pick===6){
  const values=levels.querySelectorAll('.skw-value')
  values[0].firstChild.textContent='กระทบ · สูงสุด 6 ตัว'
  values[0].lastChild.textContent='230% · รอยร้าว +1'
  values[1].firstChild.textContent='ลดความเร็ว · 2 วิ'
  values[1].lastChild.textContent='40% · บอสไม่ถูกดึง'
  dt.status.textContent='เล็งตัวกลางฝูง แล้วตามด้วยศรเพลิงปะทุ'
  dt.btnMain.textContent='ศรเถาวัลย์ล่าเหยื่อ · Lv.10'
  dt.btnCost.textContent=vineKey?'ช่อง '+vineKey:'ลากลงแถบลัด'
  ui.confirm.textContent=vineKey?'กลับไปยิง · '+vineKey:'กลับสู่สนาม'
  dt.ico.style.cursor='grab'
 }
 if(pick===5){
  const values=levels.querySelectorAll('.skw-value')
  values[0].replaceChildren()
  values[1].replaceChildren()
  el('span','',values[0],'ศรเพลิง · 3 ระลอก')
  el('b','',values[0],'150% × 3')
  el('span','',values[1],'มังกรถล่ม · สูงสุด 10 ตัว')
  el('b','',values[1],'280% · รอยร้าว +150%')
  dt.status.textContent=usable(5)?'สะสมรอยร้าว 3 ชั้นก่อนใช้ เพื่อระเบิดตอนมังกรลงพื้น':'เปิดเลือดมังกรเดือด Lv.5 เพื่อใช้ท่านี้'
  dt.btnMain.textContent='มังกรถล่มพิภพ · Lv.5'
  dt.btnCost.textContent=cataclysmKey?'ช่อง '+cataclysmKey:'ลากลงแถบลัด'
  ui.confirm.textContent=cataclysmKey&&usable(5)?'กลับไปยิง · '+cataclysmKey:'กลับสู่สนาม'
  dt.ico.style.cursor=usable(5)?'grab':'default'
 }
 if(pick>=9){
  const ok=valid(arch,plan,pick)
  const cast=pick===11
  dt.status.textContent=!ok?(cast?'ต้องมีพาสซีฟธาตุอย่างน้อย 1 สกิล Lv.5':'ต้องมีเนตรมังกร Lv.5'):
    ['แนวยิงทะลุกว้างขึ้น · ครบ 3 ชั้นเพิ่มความแรงคริ','ใช้สกิลยิงเป้าเดิม 4 ชุด · เจาะเกราะนาน 4 วิ','เปิดบัฟแล้วยิงปกติ · ทุก 3 นัดที่โดนเพิ่มรอยร้าว'][pick-9]
  dt.btn.disabled=!ok||cast||rank>=5
  if(!ok||cast)dt.btnMain.textContent=ok?'ปลดผนึกมังกร · Lv.5':'ยังไม่ครบเงื่อนไข'
  if(cast)dt.btnCost.textContent=ok&&sealKey?'ช่อง '+sealKey:''
  ui.reset.disabled=!ok&&!cast
  if(cast)ui.reset.textContent='เนตรมังกร'
  ui.confirm.textContent=ok&&sealKey?'กลับไปใช้ · '+sealKey:'กลับสู่สนาม'
  dt.ico.style.cursor=cast&&ok?'grab':'default'
 }else ui.reset.disabled=false
 nodes[11].btn.style.cursor=usable(11)?'grab':'pointer'
 nodes[5].btn.style.cursor=usable(5)?'grab':'pointer'
 nodes[2].btn.style.cursor=usable(2)?'grab':'pointer'
 ui.confirm.disabled=false
}
function setPassive(value){
 if(pick>=9&&pick<=10&&valid(arch,plan,pick))send('legacy',{key:pick===9?'eye':'pierce',rank:value})
 if(pick===7)send('scales',value)
 if(pick===4)send('blood',value)
 if(pick===1)send('rank',value)
}
ui.reset.onclick=()=>pick===11?select(9):skills[pick].kind==='passive'?setPassive(plan[pick]?0:5):select(pick===8?7:pick===5?4:1)
ui.confirm.onclick=leave
dt.btn.onclick=()=>setPassive(plan[pick]+1)
ui.minus.onclick=()=>setPassive(plan[pick]-1)
document.onkeydown=e=>{
 if(drag&&e.key==='Escape'){endDrag();return}
 if(!e.repeat&&!ui.frame.inert&&(e.key==='Escape'||e.code==='KeyK')){e.preventDefault();leave()}
}
window.addEventListener('message',e=>{
 if(e.source!==parent||e.origin!==location.origin||e.data?.type!=='field')return
 key=e.data.key
 skyKey=e.data.skyKey
 flareKey=e.data.flareKey
 rootsKey=e.data.rootsKey
 plan[8]=e.data.roots
 arch[11]=5
 vineKey=e.data.vineKey
 plan[6]=e.data.vine
 arch[8]=arch[9]=5
 arch[10]=e.data.dew
 plan[7]=e.data.scales
 cataclysmKey=e.data.cataclysmKey
 plan[5]=e.data.cataclysm
 arch[7]=5
 plan[3]=e.data.flare
 arch[4]=5
 arch[6]=e.data.ember
 plan[4]=e.data.blood
 plan[2]=e.data.sky
 arch[3]=5
 plan[0]=e.data.fang
 plan[1]=e.data.rank
 arch[12]=arch[13]=arch[14]=5
 sealKey=e.data.sealKey
 plan[9]=e.data.eye
 plan[10]=e.data.pierce
 plan[11]=valid(arch,plan,11)?e.data.seal:0
 saved=plan.slice()
 arch[0]=e.data.volley
 arch[1]=5
 arch[2]=e.data.wing
 fit();render()
 if(e.data.placed!=null)dt.status.textContent=e.data.placed?'วาง'+skills[pick].name+' ที่ช่อง '+(pick===11?sealKey:pick===8?rootsKey:pick===6?vineKey:pick===5?cataclysmKey:pick===3?flareKey:pick===2?skyKey:key)+' แล้ว':'วางไม่ได้ · ตรวจระดับสกิลอีกครั้ง'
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
function placeShot(b){
 if(b&&usable(pick))parent.postMessage({type:'place',index:pick,key:b.dataset.key},location.origin)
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
  const id=el===dt.ico?pick:nodes.findIndex(node=>node.btn===el)
  if(e.button!==0||!e.isPrimary||ui.frame.inert||!usable(id)||!plan[id])return
  endDrag()
  if(pick!==id)select(id)
  drag={source:el,id:e.pointerId,x:e.clientX,y:e.clientY}
  el.setPointerCapture(e.pointerId)
 }
 el.onlostpointercapture=endDrag
}
sourceFor(nodes[0].btn)
sourceFor(nodes[2].btn)
sourceFor(nodes[3].btn)
sourceFor(nodes[5].btn)
sourceFor(nodes[11].btn)
sourceFor(nodes[8].btn)
sourceFor(nodes[6].btn)
nodes[6].btn.style.cursor='grab'
nodes[3].btn.style.cursor='grab'
sourceFor(dt.ico)
nodes[0].btn.style.cursor='grab'
document.onpointermove=e=>{
 if(!drag||e.pointerId!==drag.id)return
 if(!drag.ghost){
  if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<6)return
  drag.ghost=art(document.body,pick,'drag-icon')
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
 placeShot(target)
}
document.onpointercancel=endDrag
window.addEventListener('blur',endDrag)
document.addEventListener('click',e=>{
 if(e.target===document.body&&!ui.frame.inert)placeShot(slotAt(e))
})
send('ready')
document.fonts.ready.then(()=>{fit();render()})
