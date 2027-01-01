import {range,life,skills,allowed,firstPreset,preset,key,playable} from './rules.mjs'
import icon from '../shadow-fang-board-01/icons.png?url'
import {sigil,priming,burst,emblem,hunt} from '../shadow-fang-twin-01/fx.mjs'
import {eclipse,ritual,impact,spread,ward,coat,spark} from './eclipse.mjs'
import {timings} from './rules.mjs'
const clock=()=>performance.now()
const storage='fang.full.v1.'+new URLSearchParams(location.search).get('slot')
export const local=true,live={base:firstPreset,ranks:preset}
let scene,room,cast,ready=[],seed=false,buff=0,shield=0,lifeTo=0,flags
const impacts=[],marks=new Map(),effects=[],slows=new Map()
const index=id=>skills.findIndex(s=>key(s.id)===id)
export const title=id=>skills[index(id)]?.name
export const sprite=id=>({src:icon,sheet:'fang',columns:4,rows:2,cell:index(id),inset:.015})
export const ranks=base=>({...base,...Object.fromEntries(playable.map(i=>[key(i),live.ranks[i]]))})
export const canPlace=id=>playable.includes(index(id))&&!!live.ranks[index(id)]
export const cooldown=id=>[Math.max(0,(ready[index(id)]??0)-clock()),skills[index(id)].cd*1000]
export function submit(a,b){if(allowed(a,b))room?.send('fang.turn',{type:'learn',a,b})}
export function tip(id){
 const i=index(id),s=skills[i],r=live.ranks[i]
 return {name:s.name+' · Lv. '+r,lines:[s.desc,...s.value(r).split('|'),s.note,s.mana(r)+' · คูลดาวน์ '+s.cd+' วิ']}
}
function receive(m){
 const t=clock()
 ready=m.waits.map(v=>t+v);buff=t+m.buff;shield=m.shield;lifeTo=t+m.life
 if(m.ranks){
   live.base=m.base;live.ranks=m.ranks
   if(!live.ranks[0])marks.clear()
   try{localStorage.setItem(storage,JSON.stringify({a:m.base,b:m.ranks}))}catch{}
   live.refresh?.()
   if(m.learned)scene.hud.notice('ยืนยันผัง Shadow Fang แล้ว','good')
   seed=true
 }
 if(m.skill!=null)cast={...m,time:t}
 if(m.cancel)cast=null
 if(m.reset){marks.clear();slows.clear();impacts.length=effects.length=0}
 if(m.remove)marks.delete(m.remove)
 if(m.impact){
   const h={...m.impact,time:t}
   if(h.killed||!h.count)marks.delete(h.id)
   else marks.set(h.id,h)
   if(h.slow)slows.set(h.id,t+2000)
   impacts.push(h)
 }
 if(m.spread)for(const h of m.spread.to)marks.set(h.id,{...h,time:t})
 if(m.spread||m.bonus?.cut||m.bonus?.guard||m.spentShield||m.coat)effects.push({...m,time:t})
 if(m.notice)scene.hud.notice(m.notice,'warn')
}
function badges(t){
 if(!flags){
  flags=document.createElement('div')
  flags.style.cssText='position:fixed;left:24px;top:clamp(160px,34vh,264px);z-index:5;display:flex;gap:5px;pointer-events:none'
  for(const i of [3,6]){
    const node=document.createElement('span')
    node.style.cssText='width:36px;height:36px;border:2px solid #eab762;border-radius:7px;background-size:400% 200%;box-shadow:0 1px 4px #120226;text-align:right;font:bold 16px/54px sans-serif;color:white;text-shadow:1px 1px 2px black,-1px -1px 2px black;pointer-events:auto'
    node.style.backgroundImage='url('+icon+')'
    node.style.backgroundPosition=(i%4)*100/3+'% '+(i>3?100:0)+'%'
    flags.append(node)
  }
  document.body.append(flags)
 }
 flags.style.display=scene.hud.windowOpen?.()?'none':'flex'
 for(const [j,end] of [buff,shield?lifeTo:0].entries()){
   const node=flags.children[j],s=skills[j?6:3]
   node.hidden=end<=t
   if(!node.hidden){
     node.textContent=Math.ceil((end-t)/1000)+' '
     node.title=s.name+' · '+s.value(live.ranks[s.id]).replace('|',' · ')+(j?' · เหลือ '+shield:'')
   }
 }
}
function dispose(){
 window.removeEventListener('keydown',keyboard,true)
 room=cast=null;impacts.length=0;marks.clear()
 ready=[];buff=lifeTo=shield=0;flags?.remove();flags=null;effects.length=0;slows.clear();seed=false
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
 if(!stocked&&playable.some(i=>live.ranks[i])){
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
 badges(t)
 if(cast&&t-cast.time>timings[cast.skill][1]+530)cast=null
 if(cast&&t-cast.time<timings[cast.skill][1]&&mine.hp>0){
  s.selfFacing=cast.angle
  s.predictor.reset(cast.start.x,cast.start.y,now)
 }
 while(impacts.length&&t-impacts[0].time>740)impacts.shift()
 while(effects.length&&t-effects[0].time>1100)effects.shift()
 for(const [id,h] of marks)if(t-h.time>=life)marks.delete(id)
 for(const [id,end] of slows)if(t>=end)slows.delete(id)
}
export function paint(c,p,calm,rig,img,worn,size,unit,swap){
 const t=clock()
 rig.coat(buff>t?coat:null)
 if(!cast)return false
 const ms=t-cast.time,i=cast.skill
 if(ms>=timings[i][1])return false
 const side=Math.cos(cast.angle)<0?-1:1
 if(!calm)sigil(c,p,ms*620/timings[i][1],unit)
 rig.draw(c,img,worn,{x:p.x,y:p.y,size,side,ms,mode:'bite',skill:i,cycles:0,calm,swap,glint:(g,...tips)=>{
   for(const tip of tips)priming(g,tip,ms*415/timings[i][0])
   if(ms<400)cast.tips=tips.map(tip=>({x:tip.x*size*unit*side,y:tip.y*size*unit+44}))
 }})
 return true
}
export function drawBite(c,unit,calm){
 const t=clock(),p=scene?.selfPos()
 if(!cast&&!impacts.length&&!effects.length&&buff<=t&&lifeTo<=t&&!slows.size)return
 c.save();c.scale(1/unit,1/unit)
 const mobs=scene?.link.state.monsters
 for(const [id,end] of slows){
   const m=mobs?.get(id)
   if(m?.hp>0)spark(c,m,end-t,calm)
 }
 if(cast&&!calm){
   if(cast.skill===0)hunt(c,cast,t-cast.time)
   else ritual(c,cast,t-cast.time,mobs)
 }
 const moons=impacts.filter(h=>h.i===1)
 const charged=moons.some(h=>h.spent)
 for(const h of impacts){
   if(h.i===0||h.i===-1&&!h.coated)burst(c,{...h,skill:h.i===0},t-h.time,calm)
   else impact(c,h,t-h.time,calm,charged&&h.i===1)
 }
 if(charged)eclipse(c,moons,t-moons[0].time,calm)
 if(p)ward(c,p,t,buff>t,shield&&lifeTo>t,effects,calm)
 for(const f of effects)if(f.spread)spread(c,f.spread,t-f.time,calm)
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
   if(cast&&now-cast.time<timings[cast.skill][0]+430)c.globalAlpha*=cast.skill===7?.08:cast.skill===1?.13:.45
   if(dy!==-31||Math.abs(dx)>34){
     c.lineWidth=1.4;c.strokeStyle='#dfff9a'
     c.beginPath();c.moveTo(Math.sign(dx)*19,-25);c.lineTo(dx,dy);c.stroke()
   }
   c.translate(dx,dy)
   emblem(c,h.count,now-h.time,calm)
   c.restore()
 }
}
