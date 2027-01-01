// Silhouettes stay readable without colour or motion.
function fangs(parent,n){
 const box=el('span','seal',parent)
 const tooth='<path d="M18 18Q29 5 51 19Q20 27 47 63Q16 54 18 18Z" fill="#c4fa53" stroke="#efffaa" stroke-width="2"/><path d="M18 18L30 22Q25 39 47 63Q16 54 18 18Z" fill="#7742ad"/>'
 const eye='<path d="M34 30Q60 3 86 30Q60 58 34 30Z" fill="#a4ff40" stroke="#f9ffd1" stroke-width="2"/><path d="M60 14Q49 31 60 47Q71 31 60 14" fill="#291236"/><circle cx="54" cy="24" r="3" fill="white"/>'
 box.innerHTML='<svg viewBox="0 0 120 72" aria-hidden="true">'+tooth+(n>1?'<g transform="translate(120 0) scale(-1 1)">'+tooth+'</g>':'')+(n===3?eye:'')+'</svg>'
}
function scars(){
 const {box,done}=modal('รอยเขี้ยว · Shadow Fang','small markInfo')
 const row=el('div','scars',box);art(row,0,'large')
 el('p','',row,'เรียนเขี้ยวแฝดอสรพิษแล้ว ฟันปกติจังหวะที่ 3 โดนจะเพิ่ม 1 รอย สะสมแยกต่อเป้าหมาย สูงสุด 3 รอย นาน 6 วิ ได้รอยใหม่จะเริ่มนับเวลาใหม่')
 const phases=el('div','tiers',box)
 for(let n=1;n<=3;n++){
  const phase=el('div','phase',phases);fangs(phase,n)
  el('b','',phase,n+' รอย · '+['เขี้ยวซ้าย','เขี้ยวคู่','เนตรอสรพิษ'][n-1])
 }
 el('p','combo',box,'ดาเมจเมื่อใช้รอยที่ระดับสกิลสูงสุด (% ATK ก่อนหักเกราะและคิดธาตุ)')
 const table=el('table','damage',box)
 const head=table.insertRow()
 for(const t of ['ท่าปิดฉาก','0 รอย','1 รอย','2 รอย','3 รอย'])el('th','',head,t)
 for(const [i,base,add] of [[1,190,50],[7,640,120]]){
  const r=table.insertRow(),btn=el('button','jump',r.insertCell())
  art(btn,i);el('span','',btn,skills[i].name)
  btn.onclick=()=>{done();select(i);nodes[i].btn.focus()}
  for(let n=0;n<=3;n++)r.insertCell().textContent=(base+n*add).toLocaleString('en-US')+'%'
 }
 el('p','hint',box,'เงาขบจันทร์และอสรพิษกลืนตะวันใช้รอยของเราเท่านั้น พิษต่อเนื่องจากคลาสแรกยังคงอยู่')
}
const builds=[
 {title:'เก็บฝูง',steps:[2,0,1],levels:[6,5,5,3,5,0,1,5],text:'พันธะงูดำเชื่อมฝูงและเพิ่ม 1 รอย ฉกซ้ำให้ครบ 2 รอย แล้วใช้เงาขบจันทร์พร้อมกัน เชื้อมรณะส่งรอยไปยังกลุ่มถัดไป'},
 {title:'ล่าบอส',steps:[3,0,-1,7],levels:[3,10,5,5,0,4,0,3],text:'เปิดบัฟแล้วฉกเก็บ 1 รอย ฟันปกติครบชุดเพื่อเพิ่มอีก 2 รอย ปิดด้วยอสรพิษกลืนตะวัน ถ้าท่าใหญ่ยังไม่พร้อมให้ใช้เงาขบจันทร์แทน'}
]
function combos(){
 const {box,done}=modal('คอมโบแนะนำ · Shadow Fang','small markInfo')
 for(const build of builds){
  const item=el('section','build',box)
  const bar=el('div','choice',item)
  el('b','',bar,build.title+' · 30 แต้ม')
  const tryIt=el('button','skw-confirm',bar,'ลองแผนนี้')
  const flow=el('div','steps',item)
  for(const id of build.steps){
   if(flow.children.length)el('b','',flow,'→')
   if(id===-1){el('span','normal',flow,'ฟันปกติ ×3');continue}
   const btn=el('button','jump',flow);art(btn,id);el('span','',btn,skills[id].name)
   btn.onclick=()=>{done();select(id);nodes[id].btn.focus()}
  }
  el('p','',item,build.text)
  tryIt.onclick=()=>{
   if(sum(plan)&&!confirm('เปลี่ยนแผนที่กำลังลองและใช้ชุดพิษกับมืดของคลาส 1 หรือไม่'))return
   done();baseRanks=firstPreset.slice();plan=build.levels.slice();overview=false;select(build.steps.at(-1));nodes[pick].btn.focus()
  }
 }
 el('p','hint',box,'แผนตัวอย่างใช้แต้มคลาส 1 สายพิษและมืด กดบันทึกเมื่อต้องการเก็บแผนในเครื่อง')
}
