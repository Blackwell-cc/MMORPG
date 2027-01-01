import sheet from '../mage-ii-board/icons.png?url'
import './frost-bar.css'

export function skillBar(channel,moves,offset){
let room,state,mouse,noticeTimer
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
 row.append(node)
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
  const t=state.ready[i]-state.time
  b.dataset.wait=state.queue===i?'รอ':t>0?(Math.ceil(t/100)/10).toFixed(1):''
 })
}
window.addEventListener('pointermove',e=>{mouse=e.target.tagName==='CANVAS'?e:null},true)
window.addEventListener('keydown',e=>{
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
 room=r;state=mouse=null
 for(const icon of row.children)icon.hidden=true
 r.onMessage(channel,s=>{
  if(room!==r)return
  state=s;hud();update(s)
 })
}
return {bind,announce,badge,buff,row}
}
