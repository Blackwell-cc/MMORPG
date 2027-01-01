import {fireFX,seal,flame} from '../mage-ii-field/phoenix-fx.mjs'
import {frostFX,iceSeal,flake} from '../mage-ii-field/frost-fx.mjs'
import {drawStorm} from './storm-art.mjs'
import sheet from '../mage-ii-board/icons.png?url'
import './frost-bar.css'

let room,state,tip,player,received,mouse,noticeTimer
const moves=[
 ['เพลิงวิหค','ไฟ · Lv.10','ปีกเพลิงทะลุ 7 ตัว เผาไหม้ 3 ครั้ง','18 MP · 1.5 วิ'],
 ['เขี้ยวเหมันต์','น้ำแข็ง · Lv.10','ผลึกแทง 3 ครั้ง ลดความเร็ว 40%','20 MP · 2 วิ'],
 ['เกลียวเพลิงเยือกแข็ง','ไฟ + น้ำแข็ง · Lv.5','ดูดศัตรู 8 ตัว สร้างความเสียหาย 110% × 4','32 MP · 5 วิ']
]
const shortcuts=['KeyQ','KeyE','KeyR','Digit1','Digit2','Digit3']
const note=document.createElement('div'),buff=document.createElement('div')
note.className='ff-note';buff.className='ff-stack'
note.hidden=buff.hidden=true
document.body.append(note,buff)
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
 room.send('frostII',{i,...aim})
}
const buttons=()=>[1,2,3].map(i=>document.querySelector('.ahud-hotbar .ahud-hit[data-key="'+i+'"]'))
function hud(){
 const nodes=buttons()
 nodes.forEach((b,i)=>{
  if(!b)return
  const data=moves[i]
  if(!b.classList.contains('ff-slot')){
   b.classList.add('ff-slot')
   b.style.setProperty('--ff-col',i*100/3+'%')
   b.dataset.label=(i+1)+' '+['Q','E','R'][i]
   b.title=data.join(' · ')
  }
  b.setAttribute('aria-label',data[0])
  const t=state.ready[i]-state.time
  b.dataset.wait=state.queue===i?'รอ':t>0?(Math.ceil(t/100)/10).toFixed(1):''
 })
 const n=state.wing.ice.stacks
 buff.hidden=!n
 buff.textContent='×'+n
 buff.title='ปฏิกิริยาเหมันต์ · พลังเวท +'+n*2+'%'
}
window.addEventListener('pointermove',e=>{mouse=e.target.tagName==='CANVAS'?e:null},true)
window.addEventListener('keydown',e=>{
 const index=shortcuts.indexOf(e.code)
 if(index<0||!state||e.altKey||e.ctrlKey||e.metaKey||e.target.closest?.('input,textarea,select,[contenteditable=true]'))return
 if(index>2&&!buttons()[0])return
 e.preventDefault();e.stopImmediatePropagation()
 if(!e.repeat)send(index%3,mouse)
},true)
for(const ev of ['pointerdown','mousedown','click','pointerup','pointerenter','pointerover','contextmenu']){
 window.addEventListener(ev,e=>{
  const b=e.target.closest?.('.ff-slot')
  if(!b||!state||!['1','2','3'].includes(b.dataset.key))return
  e.stopImmediatePropagation()
  if(ev==='click')send(+b.dataset.key-1,null)
 },true)
}
export function bind(r){
 room=r;state=player=tip=mouse=null;buff.hidden=true
 r.onMessage('frostII',s=>{
  if(room!==r)return
  if(s.wing.notice&&state?.wing.serial!==s.wing.serial)announce(s.wing.notice)
  received=performance.now();state=s;hud()
 })
}
function clock(){return state.time+Math.min(85,performance.now()-received)}
export function animate(b,now){
 const a=state?.cast
 if(!a){if(b.cast?.trialSide)b.cast=undefined;return}
 b.cast={id:a.id,start:now-(clock()-a.start)/1000,duration:910,trialSide:a.side,element:'frostII'}
}
export function hero(p,point){player={x:p.wx,y:p.wy};tip=point}
export function pack(numbers){
 if(!state?.storm)return numbers
 return numbers.map(e=>e.type==='hit'?{...e,frostPack:true}:e)
}
export function draw(c,calm,unit,monsters){
 if(!player||!state)return
 const s={...state,time:clock(),hero:player}
 c.save();c.scale(1/unit,1/unit)
 if(s.cast?.ice)iceSeal(c,s,calm)
 else if(s.cast)seal(c,s,calm)
 fireFX(c,s,tip,calm)
 frostFX(c,{...s,hero:{x:player.x,y:player.y-70}},tip,calm)
 drawStorm(c,s,tip,calm)
 for(const [keys,mark] of [[s.wing.ice.chilled,flake],[s.wing.burns,flame]]){
  for(const key of keys){
   const m=monsters.get(key.split('@')[0])
   if(m)mark(c,m.wx+(mark===flake?38:-38),m.wy-68,mark===flake?10:s.time)
  }
 }
 c.restore()
}
