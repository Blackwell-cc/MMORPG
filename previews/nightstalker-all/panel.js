// The frame spans the viewport. Keep the real game slots visible below the skill board.
function slots(){
 return [...parent.document.querySelectorAll('.ahud-hit[data-key]')].filter(b=>b.offsetWidth&&b.offsetHeight)
}
function barTop(){
 const top=Math.min(innerHeight,...slots().map(b=>b.getBoundingClientRect().top))
 document.body.style.background='linear-gradient(#06181a99 '+(top-12)+'px, transparent '+top+'px)'
 return top
}
let drag,assigned=[]
const usable=i=>skills[i].kind!=='passive'&&plan[i]>0
const send=(type,rank)=>parent.postMessage({type,rank},location.origin)
function leave(){send('close')}
function showBase(i){
 const {box}=modal('เงื่อนไขจาก Archer · คลาส 1','small')
 const row=el('div','option',box);old(row,i)
 el('b','',row,first[i][1]+' Lv.5')
 el('p','',box,'สนามนี้เปิดเงื่อนไขคลาส 1 ไว้ให้ทดลองทุกสายแล้ว')
}
function fieldControls(){
 mode.textContent='เติม HP/MP';mode.onclick=()=>send('rank','restore')
 ui.summary.textContent='เต็มทุกสกิล';ui.summary.onclick=()=>send('rank','all')
 ui.points.textContent='สนามทดลอง · 12 สกิล'
 ui.legend.querySelector('.skw-legend-note').textContent='ลากท่ากดใช้ลงแถบด้านล่าง'
 for(const [i,n] of nodes.entries()){
   n.lv.textContent='Lv. '+plan[i]+(assigned[i]?' · '+assigned[i]:'')
   n.btn.dataset.state=plan[i]?'learned':valid(arch,plan,i)?'ready':'locked'
   n.btn.style.cursor=usable(i)?'grab':'pointer'
 }
 const s=skills[pick],r=plan[pick],ok=valid(arch,plan,pick)
 levels.querySelector('.skw-level-head small').textContent='ระดับทดลอง'
 dt.lv.textContent='Lv. '+r+' / '+s.max
 dt.mana.textContent=s.mana(r||1)
 dt.pips.querySelectorAll('i').forEach((e,i)=>e.classList.toggle('on',i<r))
 dt.chain.querySelectorAll('button').forEach((b,i)=>b.classList.toggle('done',i===0||any(plan,s.needs[i-1])))
 levels.querySelectorAll('.skw-value').forEach((v,i)=>{
   const rank=Math.min(s.max,r+i)
   v.firstChild.textContent=(i?'ถัดไป':'ปัจจุบัน')+' · Lv. '+rank
   v.querySelectorAll('b').forEach(n=>n.remove())
   for(const x of (rank?s.value(rank):'ปิดอยู่').split('|'))el('b','',v,x)
 })
 dt.status.textContent=!ok?'ต้องเรียนสกิลที่เชื่อมไว้ให้ถึง Lv.5':!r?'ปิดอยู่':s.kind==='passive'?'ทำงานอัตโนมัติ · ลดระดับเพื่อเทียบผล':assigned[pick]?'กด '+assigned[pick]+' เพื่อใช้ · ลากไอคอนเพื่อย้ายช่อง':'ลากไอคอนลงช่องตัวเลขด้านล่าง'
 ui.minus.disabled=!r
 ui.minus.onclick=()=>{
   const lost=skills.filter((other,j)=>j!==pick&&plan[j]&&!valid(arch,plan.map((v,k)=>k===pick?r-1:v),j))
   if(!lost.length||confirm('ลดระดับแล้วท่าที่ต้องเรียนต่อจะปิดด้วย ต้องการลดหรือไม่'))send('rank',{i:pick,value:r-1})
 }
 dt.btn.disabled=!ok||r>=s.max
 dt.btnMain.textContent=r>=s.max?'ระดับสูงสุด':'ทดลอง Lv. '+(r+1)
 dt.btnCost.textContent='ไม่ใช้แต้มจริง'
 dt.btn.onclick=()=>send('rank',{i:pick,value:r+1})
 ui.confirm.textContent='กลับไปล่า · K';ui.confirm.onclick=leave
}
document.onkeydown=e=>{if(!ui.frame.inert&&['Escape','KeyK'].includes(e.code))leave()}
window.addEventListener('message',e=>{
 if(e.origin===location.origin&&e.source===parent&&e.data.type==='state'){
  plan=e.data.ranks;assigned=e.data.slots;render();fit()
 }
})
arch=arch.map(()=>5);plan=skills.map(s=>s.max);pick=1;render()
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
for(const n of nodes)sourceFor(n.btn)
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
