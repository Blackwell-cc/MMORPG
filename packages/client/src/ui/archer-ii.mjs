import {paths,isPath,activeSlots,archerIIPlayable} from '@upclass/shared/data/archer-ii.ts'
const nightAtlas=new URL('../art/world/codex/nightstalker/skills.png',import.meta.url).href
const drakeAtlas=new URL('../art/world/codex/drake/skills.png',import.meta.url).href

let scene,dialog,bar,buttons=[],pending,choice,mode=true,chosen,until=0
const clocks=new Map()
const titles={drake:'Drake Ranger',night:'Nightstalker'}
const group={drake:['เขี้ยวเวหา','อัคคีพิโรธ','พงไพรโบราณ','สกิลร่วม'],night:['เงาจันทรา','เพลิงรัตติกาล','พงไพรอาถรรพ์','สกิลร่วม']}
const me=()=>scene?.link.state?.players?.get(scene.link.sessionId)
export const pathOf=id=>archerIIPlayable&&scene?.link.state?.players?.get(id)?.archerPath||''
export const mine=()=>pathOf(scene?.link.sessionId)
export const opened=()=>!!dialog?.open
export function usingBar(){return !!scene&&!!bar&&!bar.hidden&&mode&&isPath(mine())}
function el(root,tag,css,text,action){
 const n=document.createElement(tag)
 n.className=css
 if(text)n.textContent=text
 if(action)n.onclick=action
 root.append(n)
 return n
}
function icon(n,job,index){
 n.style.backgroundImage='url("'+(job==='night'?nightAtlas:drakeAtlas)+'")'
 n.style.backgroundSize='300% 400%'
 n.style.backgroundPosition=(index%3*50)+'% '+(Math.floor(index/3)*100/3)+'%'
}
function select(job){
 if(!archerIIPlayable||!me()?.archerTrial)return
 if(job===mine()){mode=true;dialog.close();return}
 if(scene.peaceful){dialog.querySelector('output').textContent='ออกไปที่แผนที่ล่ามอนสเตอร์ก่อนเลือกสาย';return}
 scene.link.send('archerPath',job)
}
export function show(job=mine()||'drake',pick=0){
 if(!scene||!me()?.archerTrial||!isPath(job))return
 choice=job
 if(!dialog){
  dialog=el(document.body,'dialog','arc-ii')
  dialog.setAttribute('aria-label','นักธนู คลาส 2')
  dialog.onclose=()=>document.querySelector('button.arc-path-entry')?.focus()
 }
 dialog.replaceChildren()
 const header=el(dialog,'header','')
 el(header,'strong','',job==='night'?'พรานรัตติกาล  ·  คลาส 2':'พรานเกล็ดมังกร  ·  คลาส 2')
 for(const p of ['drake','night'])el(header,'button',p===job?'on':'',titles[p],()=>show(p))
 el(header,'button','exit','✕',()=>dialog.close())
 const main=el(dialog,'main',''),grid=el(main,'section','')
 for(let row=0;row<4;row++){
  const line=el(grid,'div','row')
  el(line,'b','',group[job][row])
  for(let j=0;j<3;j++){
   const i=row*3+j,s=paths[job][i],key=activeSlots.indexOf(i)+1
   const button=el(line,'button',i===pick?'selected':'',null,()=>show(job,i))
   icon(el(button,'i',''),job,i)
   el(button,'span','',s.name)
   el(button,'small','',!key?'ติดตัว':s.type==='buff'?'บัฟ':s.type==='ultimate'?'ท่าไม้ตาย':'โจมตี')
  }
 }
 const info=el(main,'aside',''),s=paths[job][pick]
 icon(el(info,'i',''),job,pick)
 el(info,'small','',group[job][Math.floor(pick/3)]+'  ·  ระดับสูงสุด '+s.rank)
 el(info,'h2','',s.name)
 el(info,'p','',s.desc)
 el(info,'b','',s.value.replaceAll('|','  ·  '))
 el(info,'p','',(s.cost?s.cost+' MP':'ติดตัว')+(s.cd?'  ·  '+'คูลดาวน์ '+s.cd/1000+' วินาที':''))
 const foot=el(dialog,'footer','')
 if(!archerIIPlayable){
  el(info,'div','requirements','เงื่อนไขตามผังสกิล\n'+s.requirement)
  el(info,'output','','ยังไม่เปิดให้เรียนหรือใช้งาน')
  el(foot,'span','','ตัวอย่างสกิลระดับสูงสุด  ·  คลาส 2 ยังล็อกอยู่')
  el(foot,'button','','ปิด',()=>dialog.close())
 }else{
 el(info,'output','',mine()===job?'กำลังใช้สายนี้':'ทดลองระดับเต็ม · ไม่หักแต้มคลาส 1')
 el(info,'button','on',mine()===job?'ใช้แถบคลาส 2':'เลือก '+titles[job],()=>select(job))
 el(foot,'span','','เปลี่ยนสายเมื่อพ้นการต่อสู้ 10 วินาที  ·  กด V สลับแถบ')
 el(foot,'button','',mine()?'กลับเป็น Archer':'ปิด',()=>select(''))
 }
 if(!dialog.open)dialog.showModal()
}
function press(j){
 const job=mine(),s=paths[job]?.[activeSlots[j]]
 if(!s||!usingBar()||scene.duelHeld||scene.hud.windowOpen?.()||scene.auto.active||me()?.hp<=0)return
 if((clocks.get(s.id)||0)>scene.serverNow)return
 if(s.type==='buff'){
   scene.link.sendAttack({kind:'skill',skillId:s.id,requestId:scene.newRequestId(),aimX:me().x,aimY:me().y})
 }else{
  pending=s;until=performance.now()+1600
  if(!scene.rangedLock)scene.rangedNearest=true
 }
}
export function take(){
 const s=pending;pending=undefined
 if(!s||!usingBar()||scene.duelHeld||scene.auto.active||performance.now()>until||!paths[mine()].includes(s))return
 return s
}
export function stop(){pending=undefined}
export function ack(e){
 const skill=paths[mine()]?.find(s=>s.id===e.moveId)
 if(skill)clocks.set(skill.id,e.startedAt+skill.cd)
}
export function status(e){
 if(!scene)return
 if(e.kind==='choice'){
  if(!e.ok){if(opened())dialog.querySelector('output').textContent='รอพ้นการต่อสู้ 10 วินาทีแล้วเลือกอีกครั้ง';return}
  mode=true;pending=undefined;dialog?.close()
 }
 if(e.kind==='night'&&e.owner===scene.link.sessionId)clocks.set(paths[e.path][11].id,scene.serverNow+30000)
}
export function tick(){
 if(!scene||!bar)return
 const job=mine()
 if(!job||scene.peaceful||!me()?.archerTrial||scene.duelHeld||scene.auto.active||opened()||scene.hud.windowOpen?.()){
   bar.hidden=true;return
 }
 if(job!==chosen){
  chosen=job;bar.replaceChildren()
  buttons=activeSlots.map((i,j)=>{
   const s=paths[job][i],b=el(bar,'button','',null,()=>press(j))
   b.title=s.name+' · '+s.cost+' MP'
   b.setAttribute('aria-label',s.name);icon(b,job,i);el(b,'small','',String(j+1))
   return el(b,'span','')
  })
  el(bar,'button','switch','V',()=>{mode=!mode;pending=undefined})
 }
 bar.hidden=false;bar.classList.toggle('fold',!mode)
 for(const [j,b] of buttons.entries()){
  const ms=(clocks.get(paths[job][activeSlots[j]].id)||0)-scene.serverNow
  const text=ms>0?String(Math.ceil(ms/1000)):''
  if(b.textContent!==text)b.textContent=text
 }
}
export function mount(s){
 if(scene===s)return
 scene=s;chosen=undefined;mode=true;clocks.clear()
 if(archerIIPlayable){bar=el(document.body,'div','arc-keys');bar.hidden=true}
 function key(e){
  if(opened()){
   if(e.code==='KeyK'||e.code==='Escape'){e.preventDefault();dialog.close()}
   e.stopImmediatePropagation();return
  }
  if(!bar||bar.hidden||e.altKey||e.ctrlKey||e.metaKey||e.target?.closest?.('input,textarea,[contenteditable=true]'))return
  if(e.code==='KeyV'){
   if(!e.repeat){mode=!mode;pending=undefined}
  }else if(mode&&/^Digit[1-7]$/.test(e.code)){
    if(!e.repeat)press(Number(e.code.slice(-1))-1)
  }else return
  e.stopImmediatePropagation();e.preventDefault()
 }
 window.addEventListener('keydown',key,true)
 s.events.once('shutdown',()=>{
  window.removeEventListener('keydown',key,true);pending=undefined;bar?.remove();dialog?.remove();bar=dialog=scene=undefined
 })
}
