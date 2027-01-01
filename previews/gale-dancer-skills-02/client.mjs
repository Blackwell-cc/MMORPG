import {CHANT,THROW,lockMs,at,flight,prep,recovery,range,value,skills,allowed,firstPreset,preset,key,playable,clamp} from './rules.mjs'
import icon from '../gale-dancer-swallow-01/icons.png?url'
import {wind} from '../gale-dancer-swallow-01/wind.mjs'
import {draw} from './fx.mjs'

const clock=()=>performance.now()
const storage='gale.skills.v2.'+new URLSearchParams(location.search).get('slot')
export const local=true,live={base:firstPreset,ranks:preset}
let scene,room,hud,wings=0,free=0,times=[],buff=0,fast=0,crit=0,focus,level=0,expires=0,notice='',seed=false
let dive,shadow,thread,cage,casting
const impacts=[],sparks=[]
export const title=id=>id?.startsWith('gale.')?skills[+id.slice(5)]?.name:undefined
export const sprite=id=>({src:icon,sheet:'gale',columns:4,rows:2,cell:+id.slice(5),inset:.015})
export const ranks=base=>({...base,...Object.fromEntries(live.ranks.map((r,i)=>[key(i),r]))})
export const canPlace=(id,known)=>playable.includes(+id.slice(5))&&(!known||!!live.ranks[+id.slice(5)])
export const run=id=>buff>clock()&&id==='assassin.basic'
export const speed=(rate,move=false)=>buff<=clock()?rate:Math.max(rate,1+value(level,move?8:10,move?20:25)/100)
export function cooldown(id){
 const i=+id.slice(5),t=clock()
 return [i===0&&free>t?0:Math.max(0,(times[i]||0)-t),skills[i].cd*1000]
}
export function submit(a,b){if(allowed(a,b))room?.send('gale.turn',{type:'learn',a,b})}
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
export function launch(index,side=1){
 if(!room||!scene?.selfPos()||!live.ranks[index]||scene.hud.windowOpen?.())return
 room.send('gale.turn',{type:'cast',index,side,id:crypto.randomUUID(),...aim()})
}
function keyboard(e){
 if(!['KeyQ','KeyE'].includes(e.code)||e.altKey||e.ctrlKey||e.metaKey||!room||scene.hud.windowOpen?.()||
   e.target.closest?.('input,textarea,select,[contenteditable]')||document.querySelector('dialog[open],#arrival,.map-cover:not([hidden])'))return
 e.preventDefault();e.stopImmediatePropagation()
 if(!e.repeat)launch(0,e.code==='KeyQ'?-1:1)
}
function mount(){
 hud=document.createElement('div')
 hud.id='wing-gauge'
 hud.innerHTML=`<style>
 #wing-gauge{position:fixed;top:35%;left:2%;z-index:10;pointer-events:none;color:#fff0c5;font:600 13px Tahoma,sans-serif}
 #wing-gauge section,#wing-gauge output:not(:empty){display:flex;align-items:center;gap:6px;padding:7px 10px;border-radius:9px;border:1px solid #d5a657;background:#102d2ef0;box-shadow:0 2px 5px #0004}
 #wing-gauge b{height:9px;width:19px;transform:skewX(-16deg);background:#426364;border-radius:100% 2px}
 #wing-gauge b.on{background:#6dffdf;box-shadow:0 0 6px #36feda}
 #wing-gauge span{color:#a1f4e5;margin-left:6px}
 #wing-gauge output{margin-top:5px}
 #wing-gauge article{display:flex;gap:5px;margin-top:6px}
 #wing-gauge i{pointer-events:auto;box-sizing:border-box;width:35px;height:35px;border-radius:6px;background-size:400% 200%;border:1px solid #fff1ab;box-shadow:inset 0 -13px 9px #102228a6;display:flex;align-items:end;justify-content:center;text-shadow:1px 1px 3px black;font-style:normal}
 #wing-gauge i[hidden]{display:none}
 </style><section>ปีกวายุ <b></b><b></b><b></b><span>K ผังสกิล</span></section><article></article><output></output>`
 for(const i of [3,4,5]){
   const n=document.createElement('i');n.hidden=true;n.title=skills[i].name+' · '+skills[i].desc
   n.style.backgroundImage='url('+icon+')';n.style.backgroundPosition=(i%4*100/3)+'% '+(i<4?0:100)+'%'
   hud.querySelector('article').append(n)
 }
 document.body.append(hud)
 window.addEventListener('keydown',keyboard,true)
}
function tell(text){notice=text;expires=clock()+1250}
function receive(m){
 const t=clock()
 wings=m.wings;free=t+m.free;times=m.waits.map(ms=>t+ms)
 buff=t+m.buff;fast=t+m.fast;crit=t+m.crit
 if(m.ranks){
   live.base=m.base;live.ranks=m.ranks
   try{localStorage.setItem(storage,JSON.stringify({a:m.base,b:m.ranks}))}catch{}
   live.refresh?.()
   if(m.learned){shadow=null;scene.hud.notice('บันทึกสกิล Gale Dancer แล้ว','good')}
   seed=true
 }
 if(m.skill===0)dive={...m,start:t}
 if(m.skill===1)shadow={...m,time:t}
 if(m.skill===2)thread={...m,time:t}
 if(m.skill===7)cage={...m,time:t}
 if(m.guard&&shadow)shadow.strike={time:t,side:m.guard.side}
 if([2,3,7].includes(m.skill))casting={...m,time:t,duration:lockMs[m.skill]}
 if(m.released!==undefined){
   if(m.released===3&&casting){
     level=casting.rank;focus=null;sparks.push({kind:3,start:t,...casting.start})
   }
   casting=null
 }
 if(m.stop){dive=undefined;if(shadow)shadow.stopped=true}
 if(m.cancel){dive=shadow=thread=cage=casting=undefined;sparks.length=impacts.length=0}
 if(m.snap)thread=undefined
 if(m.impact)(m.impact.i===0?impacts:sparks).push({...m.impact,start:t})
 if(m.mask){sparks.push({...m.mask,split:true,kind:5,start:t});tell('หน้ากากลวง · คมถัดไปคริแน่นอน')}
 if(m.fastProc)tell('เหยียบลม · พร้อมฟันไว')
 if(m.quick)sparks.push({...scene.selfPos(),kind:4,start:t})
 if(m.restored!==undefined){tell('ปีกผลัดเงา · +'+m.restored+' MP');sparks.push({...scene.selfPos(),kind:6,start:t})}
 if(m.critical)sparks.push({...m.critical,kind:5,start:t})
 if(m.notice){tell(m.notice);if(scene.hud.windowOpen?.())scene.hud.notice(m.notice,'warn')}
 hud.querySelectorAll('b').forEach((b,i)=>b.classList.toggle('on',wings>i))
}
function dispose(){
 window.removeEventListener('keydown',keyboard,true)
 room=dive=shadow=thread=cage=casting=null;impacts.length=sparks.length=0;hud?.remove()
 times=[];buff=free=fast=crit=wings=0;seed=false
}
if(import.meta.hot)import.meta.hot.dispose(dispose)
function prepare(){
 const slots=scene.potions.slots
 if(!scene.knownSkillRanks||!slots.room?.synced)return
 const known=ranks(scene.knownSkillRanks)
 for(const [k,v] of Object.entries(slots.entries()))if(v.kind==='skill'&&title(v.id)&&!known[v.id])slots.clear(k)
 let stocked=false
 try{stocked=localStorage.getItem(storage+'.stocked')==='1'}catch{}
 if(!stocked){
   playable.forEach((i,j)=>{if(live.ranks[i])slots.placeSkill(String(j+1),key(i),known)})
   try{localStorage.setItem(storage+'.stocked','1')}catch{}
 }
 seed=false;scene.hotbar.update()
}
export function frame(s,mine,now){
 if(!mine?.assassinTrial||!s.link.room)return
 if(room!==s.link.room){
   dispose();scene=s;room=s.link.room;mount()
   const link=room
   link.onMessage('gale.state',m=>{if(room===link)receive(m)})
   link.onLeave(()=>{if(room===link)dispose()})
   let plan={}
   try{plan=JSON.parse(localStorage.getItem(storage))??{}}catch{}
   room.send('gale.turn',{type:'sync',a:plan.a,b:plan.b})
 }
 if(seed)prepare()
 const t=clock(),ms=dive?t-dive.start:Infinity,age=shadow?t-shadow.time:Infinity
 if(ms>1150)dive=null
 if(age>4000)shadow=null
 if(thread&&t-thread.time>THROW+2270)thread=null
 if(cage&&t-cage.time>CHANT+1360)cage=null
 for(const q of [impacts,sparks])while(q.length&&t-q[0].start>680)q.shift()
 let q
 if(casting){q=casting.start;s.selfFacing=casting.angle}
 else if(age<200&&!shadow.stopped){
   const u=1-(1-clamp(age/165))**2
   const {start:a,end:b}=shadow
   q={x:a.x+(b.x-a.x)*u,y:a.y+(b.y-a.y)*u}
   s.selfFacing=shadow.angle
 }else if(ms<prep+flight+48){
   q=at(dive.path,(ms-prep)/flight)
   s.selfFacing=Math.atan2(dive.path.dy,dive.path.dx)
 }
 if(q&&mine.hp>0)s.predictor.reset(q.x,q.y,now)
 const open=!!s.hud.windowOpen?.()
 if(hud.hidden!==open)hud.hidden=open
 if(buff>t&&!open){
   const {target}=aim()
   if(target!==focus){focus=target;room.send('gale.turn',{type:'focus',target:focus||''})}
 }
 const text=casting?skills[casting.skill].name+' · '+(Math.max(0,casting.duration-t+casting.time)/1000).toFixed(1)+' วิ':free>t&&ms>=390?'โฉบซ้ำฟรี · '+((free-t)/1000).toFixed(1)+' วิ':t<expires?notice:wings===3?'ปีกเต็ม · พร้อมเสริมท่า':''
 const out=hud.querySelector('output')
 if(out.textContent!==text)out.textContent=text
 hud.querySelectorAll('i').forEach((n,i)=>{
   const remaining=[buff,fast,crit][i]-t
   n.hidden=remaining<=0
   const label=remaining>0?String(Math.ceil(remaining/1000)):''
   if(label!==n.textContent)n.textContent=label
 })
}
export function paint(c,p,calm,gale,img,worn,size,unit,swap){
 if(!casting&&!dive&&!shadow&&!thread&&!cage&&!impacts.length&&!sparks.length&&buff<=clock()&&wings!==3)return false
 const time=clock(),ms=dive?time-dive.start:Infinity
 const pose=(t,x,y,side=dive?.path.dx<0?-1:1,attack=false,form=false)=>gale.draw(c,img,worn,{x,y,size,side,ms:t,mode:attack?'attack':'idle',cycles:0,dive:form||(!attack&&t>0),calm:attack||calm,swap})
 const diving=ms<prep+flight+recovery
 c.save();c.translate(p.x,p.y)
 const moving=draw(c,p,unit,calm,time,pose,shadow,thread,cage,buff>time,sparks,casting)
 wind(c,unit,p,dive,ms,calm,pose,impacts,time,wings===3,diving)
 c.restore()
 return diving||moving
}

export function tip(id){
 const i=+id.slice(5),r=live.ranks[i],s=skills[i]
 return {name:s.name+' · Lv. '+r,lines:[s.desc,...s.value(r).split('|'),s.mana(r)+' · คูลดาวน์ '+s.cd+' วิ']}
}
