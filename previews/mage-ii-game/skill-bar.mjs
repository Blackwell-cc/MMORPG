import {mageTree} from '../mage-ii-board/skills.js'
import {MAGE_SKILLS} from '@upclass/shared/data/mage-skills.ts'
import sheet from '../mage-ii-board/icons.png?url'
import './frost-bar.css'

export function skillBar(channel,moves,offset){
let room,state,mouse,noticeTimer
const {paths}=mageTree({first:MAGE_SKILLS.map(s=>({...s,max:s.maxRank}))})
const job=paths[offset===8?1:0]
let frame
function closePlan(){
 frame?.remove();frame=null
}
function togglePlan(){
 if(frame)return closePlan()
 if(!state?.plan)return
 frame=document.createElement('iframe')
 frame.title='ผังสกิล '+job.name
 frame.src='/mage-plan#'+job.key
 frame.style.cssText='position:fixed;inset:0;width:100%;height:100%;border:0;z-index:100000'
 document.body.append(frame);frame.focus()
}
window.addEventListener('mage-plan-toggle',togglePlan)
window.addEventListener('message',e=>{
 if(!frame||e.source!==frame.contentWindow||e.origin!==location.origin)return
 if(e.data?.base&&state.plan?.permanent){closePlan();window.dispatchEvent(new Event('mage-first'));return}
 if(e.data?.close)return closePlan()
 if(e.data?.ready)frame.contentWindow.postMessage({plan:state.plan},location.origin)
 if(e.data?.plan)room.send(channel,{plan:e.data.plan})
})
const shortcuts=['KeyQ','KeyE','KeyR','Digit1','Digit2','Digit3','Digit4','Digit5']
const note=document.createElement('div'),buff=document.createElement('div')
note.className='ff-note';buff.className='ff-stack'
note.hidden=buff.hidden=true
const row=document.createElement('div')
row.className='ff-effects'
function badge(cell,title){
 cell+=offset
 const node=document.createElement('div')
 node.hidden=true;node.title=title;node.className='ff-stack'
 node.style.backgroundPosition=cell%4*100/3+'% '+Math.floor(cell/4)*100/3+'%'
 node.dataset.cell=cell-offset;row.append(node)
 return node
}
document.body.append(note,row)
document.documentElement.style.setProperty('--ff-icons','url("'+sheet+'")')
function announce(message){
 note.textContent=message;note.hidden=false
 clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>note.hidden=true,1850)
}
function send(i,point){
 if(!room||!state)return
 const u=window.__upclass
 const canvas=u?.scene?.game?.canvas
 let aim={}
 if(point&&canvas){
  const {view}=u.cameraProbe(),r=canvas.getBoundingClientRect()
  aim={x:view.x+(point.clientX-r.x)*view.width/r.width,y:view.y+(point.clientY-r.y)*view.height/r.height}
 }
 room.send(channel,{i,...aim})
}
const buttons=()=>state.ready.map((_,i)=>document.querySelector('.ahud-hotbar .ahud-hit[data-key="'+(i+1)+'"]'))
function hud(){
 const nodes=buttons()
 nodes.forEach((b,i)=>{
  if(!b)return
  const data=moves[i]
  if(!b.classList.contains('ff-slot')){
   b.classList.add('ff-slot')
   const cell=offset+(i===4?7:i)
   b.style.setProperty('--ff-col',cell%4*100/3+'%')
   b.style.setProperty('--ff-row',Math.floor(cell/4)*100/3+'%')
   b.dataset.label=(i+1)+([' Q',' E',' R'][i]||'')
   b.title=data.join(' · ')
  }
  b.setAttribute('aria-label',data[0])
  if(state.plan){
   const k=i===4?7:i,r=state.plan.b[k],s=job.skills[k]
   b.title=r?[s.name,'Lv.'+r,s.desc,s.value(r).replaceAll('|',' · '),data[3]].join(' · '):s.name+' · กด K เพื่อเรียน'
   b.style.filter=r?'':'grayscale(1) brightness(.58)'
   if(!r){b.dataset.wait='K';return}
  }
  const t=state.ready[i]-state.time
  b.dataset.wait=state.queue===i?'รอ':t>0?(Math.ceil(t/100)/10).toFixed(1):''
 })
}
window.addEventListener('pointermove',e=>{mouse=e.target.tagName==='CANVAS'?e:null},true)
window.addEventListener('keydown',e=>{
 if(frame)return
 const index=shortcuts.indexOf(e.code)
 if(index<0||!state||e.altKey||e.ctrlKey||e.metaKey||e.target.closest?.('input,textarea,select,[contenteditable=true]'))return
 const i=index<3?index:index-3
 if(i>=state.ready.length||index>2&&!buttons()[0])return
 e.preventDefault();e.stopImmediatePropagation()
 if(!e.repeat)send(i,mouse)
},true)
for(const ev of ['pointerdown','mousedown','click','pointerup','pointerenter','pointerover','contextmenu']){
 window.addEventListener(ev,e=>{
  const b=e.target.closest?.('.ff-slot')
  if(!b||!state||!(+b.dataset.key>=1&&+b.dataset.key<=state.ready.length))return
  e.stopImmediatePropagation()
  if(ev==='click')send(+b.dataset.key-1,null)
 },true)
}
function bind(r,update){
 closePlan();room=r;state=mouse=null
 for(const icon of row.children)icon.hidden=true
 r.onMessage(channel,s=>{
  if(room!==r)return
  if(s.review){
   if(s.review.plan){state.plan=s.review.plan;hud()}
   if(s.review.error)frame?.contentWindow.postMessage(s.review,location.origin)
   else {closePlan();announce('บันทึกแต้ม '+job.name+' แล้ว')}
   return
  }
  state=s;update(s);hud()
  if(s.plan)for(const node of row.children){
   const i=Number(node.dataset.cell),rank=s.plan.b[i]
   if(rank)node.title=job.skills[i].name+' · Lv.'+rank+' · '+job.skills[i].value(rank).replaceAll('|',' · ')
  }
 })
}
return {bind,announce,badge,buff,row}
}
