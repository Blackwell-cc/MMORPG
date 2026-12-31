// The frame spans the viewport. Keep the real game slots visible below the skill board.
function slots(){
 return [...parent.document.querySelectorAll('.ahud-hit[data-key]')].filter(b=>b.offsetWidth&&b.offsetHeight)
}
function barTop(){
 const top=Math.min(innerHeight,...slots().map(b=>b.getBoundingClientRect().top))
 document.body.style.background='linear-gradient(#06181a99 '+(top-12)+'px, transparent '+top+'px)'
 return top
}
let drag
const usable=i=>i===0
const send=(type,rank)=>parent.postMessage({type,rank},location.origin)
function leave(){send('close')}
function showBase(i){
 const {box}=modal('เงื่อนไขจาก Archer · คลาส 1','small')
 const row=el('div','option',box);old(row,i)
 el('b','',row,first[i][1]+' Lv.5')
 el('p','',box,i===0?'สนามนี้เตรียมสามศรไล่เงา Lv.5 ให้แล้ว':'ขั้นนี้เปิดทดลองเฉพาะศรจันทร์ไล่วิญญาณ')
}
let key=''
function fieldControls(){
 mode.textContent='สกิลแรก';mode.onclick=()=>select(0)
 ui.summary.textContent='ปิดผัง · K';ui.summary.onclick=leave
 ui.points.textContent='ทดลองในแมพ · 1 / 12'
 ui.legend.querySelector('.skw-legend-note').textContent='ลากสกิลแรกลงแถบด้านล่าง'
 for(const [i,n] of nodes.entries()){
   n.lv.textContent=i?'ดูข้อมูล':'Lv. '+plan[0]
   n.btn.dataset.state=i?'locked':'learned'
 }
 if(!pick){
  levels.querySelector('.skw-level-head small').textContent='ระดับทดลอง'
  dt.lv.textContent='Lv. '+plan[0]+' / 10'
  dt.mana.textContent=skills[0].mana(plan[0])
  dt.pips.querySelectorAll('i').forEach((e,i)=>e.classList.toggle('on',i<plan[0]))
  dt.chain.querySelector('button').classList.add('done')
  const values=levels.querySelectorAll('.skw-value')
  values.forEach((v,i)=>{
   const r=Math.min(10,plan[0]+i)
   v.firstChild.textContent=(i?'ถัดไป':'ปัจจุบัน')+' · Lv. '+r
   v.querySelector('b').textContent=skills[0].value(r)
  })
 }
 dt.status.textContent=pick?'เปิดดูข้อมูลเท่านั้น · รอทดสอบสกิลถัดไป':key?'กด '+key+' ค้างเพื่อยิงต่อเนื่อง · ลากไอคอนเพื่อย้ายช่อง':'ลากไอคอนสกิลลงช่องตัวเลขด้านล่าง'
 ui.minus.disabled=pick!==0||plan[0]<=1
 ui.minus.onclick=()=>send('rank',plan[0]-1)
 dt.btn.disabled=pick!==0||plan[0]>=10
 dt.btnMain.textContent=pick?'ยังไม่เปิดทดสอบ':plan[0]>=10?'เต็มแล้ว':'ทดลอง Lv. '+(plan[0]+1)
 dt.btnCost.textContent=pick?'':'ไม่ใช้แต้มจริง'
 dt.btn.onclick=()=>send('rank',plan[0]+1)
 ui.confirm.textContent='กลับไปยิง · K';ui.confirm.onclick=leave
}
document.onkeydown=e=>{if(!ui.frame.inert&&['Escape','KeyK'].includes(e.code))leave()}
window.addEventListener('message',e=>{
 if(e.origin===location.origin&&e.source===parent&&e.data.type==='state'){
  plan[0]=e.data.rank;key=e.data.key;render();fit()
 }
})
plan[0]=1
render()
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
