import {fireFX,seal,flame} from '../mage-ii-field/phoenix-fx.mjs'
import {frostFX,iceSeal,flake} from '../mage-ii-field/frost-fx.mjs'
import {drawStorm} from './storm-art.mjs'
import {masteryFX,orbit} from './mastery-art.mjs'
import sheet from '../mage-ii-board/icons.png?url'
import './frost-bar.css'

let room,state,tip,player,received,mouse,noticeTimer
const moves=[
 ['เพลิงวิหค','ไฟ · Lv.10','ปีกเพลิงทะลุ 7 ตัว เผาไหม้ 3 ครั้ง','18 MP · 1.5 วิ'],
 ['เขี้ยวเหมันต์','น้ำแข็ง · Lv.10','ผลึกแทง 3 ครั้ง ลดความเร็ว 40%','20 MP · 2 วิ'],
 ['เกลียวเพลิงเยือกแข็ง','ไฟ + น้ำแข็ง · Lv.5','ดูดศัตรู 8 ตัว สร้างความเสียหาย 110% × 4','32 MP · 5 วิ'],
 ['ผลึกสองขั้ว','บัฟ · Lv.5','เพิ่มพลังเวท 15% นาน 12 วิ ยิงกระสุนธาตุเสริม 60% เมื่อโจมตีปกติโดน','35 MP · 25 วิ'],
 ['มหาวิบัติเพลิงเหมันต์','ท่าใหญ่ · Lv.5','แช่แข็งก่อนถล่มด้วยเพลิงและผลึกแตก 900% MATK สูงสุด 12 ตัว','65 MP · 30 วิ']
]
const shortcuts=['KeyQ','KeyE','KeyR','Digit1','Digit2','Digit3','Digit4','Digit5']
const note=document.createElement('div'),buff=document.createElement('div')
note.className='ff-note';buff.className='ff-stack'
note.hidden=buff.hidden=true
const row=document.createElement('div')
row.className='ff-effects'
function badge(cell,title){
 const node=document.createElement('div')
 node.hidden=true;node.title=title;node.className='ff-stack'
 node.style.backgroundPosition=cell%4*100/3+'% '+Math.floor(cell/4)*100/3+'%'
 row.append(node)
 return node
}
const twins=badge(3,moves[3].join(' · '))
const shield=badge(5,'หัวใจเหมันต์ · เมื่อประสานธาตุ ได้โล่ 8% ของ HP สูงสุด นาน 5 วิ · คูลดาวน์ 8 วิ')
const nova=badge(4,'แก่นเพลิงอมตะ · ศัตรูที่ตายขณะติดไฟระเบิด 100% MATK')
const mana=badge(6,'ประสานสองขั้ว · ระเบิด 140% MATK และฟื้น MP 2% ทุก 3 วิเมื่อประสานธาตุ')
row.append(buff);document.body.append(note,row)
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
const buttons=()=>state.ready.map((_,i)=>document.querySelector('.ahud-hotbar .ahud-hit[data-key="'+(i+1)+'"]'))
function hud(){
 const nodes=buttons()
 nodes.forEach((b,i)=>{
  if(!b)return
  const data=moves[i]
  if(!b.classList.contains('ff-slot')){
   b.classList.add('ff-slot')
   const cell=i===4?7:i
   b.style.setProperty('--ff-col',cell%4*100/3+'%')
   b.style.setProperty('--ff-row',Math.floor(cell/4)*100/3+'%')
   b.dataset.label=(i+1)+([' Q',' E',' R'][i]||'')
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
 const m=state.mastery
 if(m){
  const timer=(node,until)=>{
   node.hidden=until<=state.time
   node.textContent=Math.max(0,Math.ceil((until-state.time)/1000))
  }
  timer(twins,m.until);timer(shield,m.shield?m.shieldUntil:0)
  mana.hidden=!m.fx.some(e=>e.type==='mana')
  nova.hidden=!m.fx.some(e=>e.type==='nova')
 }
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
export function bind(r){
 room=r;state=player=tip=mouse=null
 for(const icon of row.children)icon.hidden=true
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
export function hero(p,point,c,unit,calm){
 player={x:p.wx,y:p.wy};tip=point
 if(!state?.mastery)return
 c.save();c.translate(p.x,p.y);c.scale(1/unit,1/unit)
 orbit(c,state.mastery,clock(),true,calm)
 c.restore()
}
export function pack(numbers){
 if(!state?.storm&&!state?.mastery?.ultimate)return numbers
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
 if(s.mastery)masteryFX(c,s,tip,calm)
 for(const [keys,mark] of [[s.wing.ice.chilled,flake],[s.wing.burns,flame]]){
  for(const key of keys){
   const m=monsters.get(key.split('@')[0])
   if(m)mark(c,m.wx+(mark===flake?38:-38),m.wy-68,mark===flake?10:s.time)
  }
 }
 c.restore()
}
