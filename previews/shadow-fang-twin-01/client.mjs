import {range,lock,life,skills,allowed,firstPreset,preset,key,playable} from './rules.mjs'
import icon from '../shadow-fang-board-01/icons.png?url'
import {sigil,priming,burst,emblem,hunt} from './fx.mjs'
const clock=()=>performance.now()
const storage='fang.skills.v1.'+new URLSearchParams(location.search).get('slot')
export const local=true,live={base:firstPreset,ranks:preset}
let scene,room,cast,ready=0,seed=false
const impacts=[],marks=new Map()
export const title=id=>id===key(0)?skills[0].name:undefined
export const sprite=()=>({src:icon,sheet:'fang',columns:4,rows:2,cell:0,inset:.015})
export const ranks=base=>({...base,[key(0)]:live.ranks[0]})
export const canPlace=id=>id===key(0)&&!!live.ranks[0]
export const cooldown=()=>[Math.max(0,ready-clock()),skills[0].cd*1000]
export function submit(a,b){if(allowed(a,b))room?.send('fang.turn',{type:'learn',a,b})}
export function tip(){
 const s=skills[0],r=live.ranks[0]
 return {name:s.name+' · Lv. '+r,lines:[s.desc,...s.value(r).split('|'),'รอยเขี้ยว 6 วิ · สูงสุด 3 รอย',s.mana(r)+' · คูลดาวน์ '+s.cd+' วิ']}
}
function receive(m){
 const t=clock()
 ready=t+m.wait
 if(m.ranks){
   live.base=m.base;live.ranks=m.ranks
   if(!live.ranks[0])marks.clear()
   try{localStorage.setItem(storage,JSON.stringify({a:m.base,b:m.ranks}))}catch{}
   live.refresh?.()
   if(m.learned)scene.hud.notice('ยืนยันผัง Shadow Fang แล้ว','good')
   seed=true
 }
 if(m.skill===0)cast={...m,time:t}
 if(m.cancel)cast=null
 if(m.reset){marks.clear();impacts.length=0}
 if(m.remove)marks.delete(m.remove)
 if(m.impact){
   const h={...m.impact,time:t}
   if(h.killed)marks.delete(h.id)
   else marks.set(h.id,h)
   impacts.push(h)
 }
 if(m.notice)scene.hud.notice(m.notice,'warn')
}
function dispose(){
 window.removeEventListener('keydown',keyboard,true)
 room=cast=null;impacts.length=0;marks.clear()
 ready=0;seed=false
}
if(import.meta.hot)import.meta.hot.dispose(dispose)

function aim(){
 const me=scene.selfPos(),cam=scene.cameras.main,ptr=scene.input.activePointer
 const dx=(ptr.x/cam.zoom+cam.worldView.x)-me.x,dy=((ptr.y+20)/cam.zoom+cam.worldView.y)-me.y
 let best=95,target
 scene.link.state.monsters.forEach((m,id)=>{
   if(m.hp<=0||Math.hypot(m.x-me.x,m.y-me.y)>range)return
   const d=Math.hypot(m.x-me.x-dx,m.y-me.y-dy)
   if(d<best){target=id;best=d}
 })
 return {angle:Math.atan2(dy,dx),target}
}
export function launch(index){
 if(!room||scene.peaceful||!scene?.selfPos()||!live.ranks[index]||scene.hud.windowOpen?.())return
 room.send('fang.turn',{type:'cast',index,id:crypto.randomUUID(),...aim()})
}
function keyboard(e){
 if(!['KeyQ'].includes(e.code)||e.altKey||e.ctrlKey||e.metaKey||!room||scene.hud.windowOpen?.()||
   e.target.closest?.('input,textarea,select,[contenteditable]')||document.querySelector('dialog[open],#arrival,.map-cover:not([hidden])'))return
 e.preventDefault();e.stopImmediatePropagation()
 if(!e.repeat)launch(0)
}
function prepare(){
 const slots=scene.potions.slots
 if(!scene.knownSkillRanks||!slots.room?.synced)return
 const known=ranks(scene.knownSkillRanks)
 for(const [k,v] of Object.entries(slots.entries()))if(v.kind==='skill'&&title(v.id)&&!known[v.id])slots.clear(k)
 let stocked=false
 try{stocked=localStorage.getItem(storage+'.stocked')==='1'}catch{}
 if(!stocked&&live.ranks[0]){
   playable.forEach((i,j)=>{if(live.ranks[i])slots.placeSkill(String(j+1),key(i),known)})
   try{localStorage.setItem(storage+'.stocked','1')}catch{}
 }
 seed=false;scene.hotbar.update()
}
export function frame(s,mine,now){
 if(!mine?.assassinTrial||!s.link.room)return
 if(room!==s.link.room){
   dispose();scene=s;room=s.link.room;window.addEventListener('keydown',keyboard,true)
   const link=room
   link.onMessage('fang.state',m=>{if(room===link)receive(m)})
   link.onLeave(()=>{if(room===link)dispose()})
   let plan={}
   try{plan=JSON.parse(localStorage.getItem(storage))??{}}catch{}
   room.send('fang.turn',{type:'sync',a:plan.a,b:plan.b})
 }
 if(seed)prepare()
const t=clock()
 if(cast&&t-cast.time>=900)cast=null
 if(cast&&t-cast.time<lock&&mine.hp>0){
  s.selfFacing=cast.angle
  s.predictor.reset(cast.start.x,cast.start.y,now)
 }
 while(impacts.length&&t-impacts[0].time>540)impacts.shift()
 for(const [id,h] of marks)if(t-h.time>=life)marks.delete(id)
}
export function paint(c,p,calm,rig,img,worn,size,unit,swap){
 if(!cast)return false
 const ms=clock()-cast.time
 if(ms>=lock)return false
 const side=Math.cos(cast.angle)<0?-1:1
 if(!calm)sigil(c,p,ms,unit)
 rig.draw(c,img,worn,{x:p.x,y:p.y,size,side,ms,mode:'bite',cycles:0,calm,swap,glint:(g,...tips)=>{
   for(const tip of tips)priming(g,tip,ms)
   if(ms<400)cast.tips=tips.map(tip=>({x:tip.x*size*unit*side,y:tip.y*size*unit+44}))
 }})
 return true
}
export function drawBite(c,unit,calm){
 if(!cast&&!impacts.length)return
 const t=clock()
 c.save();c.scale(1/unit,1/unit)
 if(cast&&!calm)hunt(c,cast,t-cast.time)
 for(const h of impacts)burst(c,h,t-h.time,calm)
 c.restore()
}
export function drawMarks(c,monsters,zoom,calm){
 const now=clock(),placed=[],hero=scene?.world?.selfView()
 for(const [id,h] of marks){
   const m=monsters.get(id)
   if(!m||m.hp<=0)continue
   const x=m.x*zoom,y=m.y*zoom
   // Prefer a badge next to the sprite. Spread close packs in rows and keep a pointer.
   let dx=34,dy=-31
   const overlap=(a,b)=>placed.some(p=>Math.abs(p.x-x-a)<36&&Math.abs(p.y-y-b)<22)
   const toward=hero&&x<hero.x*zoom?-1:1
   const coversMe=(a,b)=>hero&&Math.abs(x+a-hero.x*zoom)<50&&y+b>hero.y*zoom-110&&y+b<hero.y*zoom+5
   outer:for(let row=0;row<6;row++){
     const yy=-31+[0,22,-23,-45,-67,-89][row]
     for(const xx of [34*toward,-34*toward,71*toward,-71*toward]){
       if(!coversMe(xx,yy)&&!overlap(xx,yy)){dy=yy;dx=xx;break outer}
     }
   }
   placed.push({x:x+dx,y:y+dy})
   c.save();c.translate(m.x,m.y);c.scale(1/zoom,1/zoom)
   if(cast&&now-cast.time<410)c.globalAlpha*=.44
   if(dy!==-31||Math.abs(dx)>34){
     c.lineWidth=1.4;c.strokeStyle='#dfff9a'
     c.beginPath();c.moveTo(Math.sign(dx)*19,-25);c.lineTo(dx,dy);c.stroke()
   }
   c.translate(dx,dy)
   emblem(c,h.count,now-h.time,calm)
   c.restore()
 }
}
