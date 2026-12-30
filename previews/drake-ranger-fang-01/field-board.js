document.body.style.background='rgba(6,24,26,.61)'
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
 dt.status.textContent=passive?'ปรับแรงทะลวงได้ทันที · ลดถึง 0 เพื่อปิดโบนัส':pick===0?'ล็อกไว้ที่ Lv.5 · เล็งตามแนวมอนสเตอร์แล้วกด 2':'ดูรายละเอียดได้ · ยังไม่เปิดใช้ในสนามรอบนี้'
 ui.minus.disabled=!passive||!rank
 dt.btn.disabled=!passive||rank>=5
 dt.btnMain.textContent=passive?(rank===5?'แรงทะลวงเต็มระดับ':'เพิ่มเป็น Lv. '+(rank+1)):pick===0?'ศรเขี้ยวมังกร · Lv.5':'ยังไม่เปิดให้ทดลอง'
 dt.btnCost.textContent=passive?'ไม่เสียแต้ม':pick===0?'ช่อง 2':''
 ui.reset.textContent=passive?(rank?'ปิดโบนัส':'เปิด Lv.5'):'แรงทะลวง'
 ui.confirm.textContent='กลับไปยิง · 2'
 ui.confirm.disabled=false
}
ui.reset.onclick=()=>pick===1?send('rank',plan[1]?0:5):select(1)
ui.confirm.onclick=leave
dt.btn.onclick=()=>send('rank',plan[1]+1)
ui.minus.onclick=()=>send('rank',plan[1]-1)
document.onkeydown=e=>{
 if(!e.repeat&&!ui.frame.inert&&(e.key==='Escape'||e.code==='KeyK')){e.preventDefault();leave()}
}
window.addEventListener('message',e=>{
 if(e.source!==parent||e.origin!==location.origin||e.data?.type!=='field')return
 plan[0]=e.data.fang
 plan[1]=e.data.rank
 saved=plan.slice()
 arch[0]=e.data.volley
 arch[1]=5
 arch[2]=e.data.wing
 fit();render()
})
send('ready')
document.fonts.ready.then(()=>{fit();render()})
