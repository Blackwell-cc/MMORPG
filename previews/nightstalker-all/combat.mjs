import {ids,keys,caps,change,step,mp} from './book.mjs'
export {mp,ids}
export {stacks,crit,split,mark} from '../nightstalker-volley-01/rules.mjs'
const pos=m=>({x:m.state.x,y:m.state.y-29})
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const living=m=>m?.alive && m.state.hp>0
const full=(rt,t)=>rt.state.wingUntil>t
export function fx(room,rt,kind,data={}){
 room.clients.getById(rt.sessionId)?.send('lunarFx',{kind,...data})
}
export function setup(rt,update){
 const learned=rt.growth.record.skillsLearned
 // Isolated test loadout. Class I prerequisites are granted by the local room.
 rt.night??=caps.slice()
 if(update==='all')rt.night=caps.slice()
 else if(update)rt.night=change(rt.night,update.i,update.value)
 learned['archer.volley']=5
 learned['archer.mark']=5
 for(const i of keys)learned[ids[i]]=rt.night[i]
 if(!rt.night[10])rt.finishUntil=0
}
export function speed(rt,t){
 return full(rt,t)?1+step(rt.state.wingRank,10,25)/100:1
}
export function roll(rt,h,t){
 if(!rt.night)return {extra:0,mult:0}
 const [sight,killer]=rt.night.slice(9)
 const primary=!h.sideFx && (h.lunarPrimary||h.move.moveId==='archer.basic'||h.volleyRank&&h.hitIndex<3)
 h.executeNight=0
 const forced=primary&&killer&&rt.finishUntil>t&&h.actionId!==rt.armedCast
 if(forced){rt.finishUntil=0;h.executeNight=20*killer}
 const boost=full(rt,t)?step(rt.state.wingRank,10,30):0
 return {extra:forced?1:sight*.02,mult:(sight*4+boost)/100}
}
export function later(room,rt,ms,fn){
 room.pendingHits.push({sessionId:rt.sessionId,at:room.now+ms,hitIndex:0,nightTask:fn,cast:{}})
}
function context(room,rt,h){
 const pool=()=>room.targets(rt)
 const near=(center,radius,limit,preferred)=>[...pool().values()].filter(m=>
   living(m)&&!m.shieldedFrom(rt.state)&&dist(center,m.state)<=radius&&room.nightSight(center,m.state))
   .sort((a,b)=>(b===preferred)-(a===preferred)||dist(center,a.state)-dist(center,b.state)||a.id.localeCompare(b.id)).slice(0,limit)
 const emit=(kind,data)=>fx(room,rt,kind,data)
 const after=(ms,fn)=>later(room,rt,ms,fn)
 const strike=(m,pct,info={})=>{
  if(!living(m))return
  const index=h.cast.serial=(h.cast.serial??80)+1
  const shot={sessionId:rt.sessionId,move:h.move,beat:{...h.beat,push:0},at:room.now,targetId:m.id,cast:h.cast,actionId:h.actionId,angle:h.angle,hitIndex:index,
    baseDamage:h.beat.damage*pct/100,sideFx:true,...info}
  room.hitMonster(rt,m,shot,1,!!shot.sideFx)
 }
 return {emit,near,after,strike}
}
export function launch(room,rt,h,target,i,r){
 const {emit,near,after,strike}=context(room,rt,h)
 const caster=rt.state,spawn=target.spawnSeq
 const valid=()=>living(target)&&target.spawnSeq===spawn
 const current=()=>valid()&&dist(caster,target.state)<=635&&room.nightSight(caster,target.state)
 const center={x:target.state.x,y:target.state.y}
 const shot=(m,pct,final=false)=>strike(m,pct,{sideFx:false,lunarPrimary:m===target&&valid(),lunarFinal:final,lunarSkill:i})
 const travel=Math.round(Math.min(390,dist(caster,center)/1.25))
 const wind=i===2,fire=i===3||i===5
 emit('cast',{i,center,target:target.id,travel})
 if(wind){
  for(let j=0;j<6;j++)after(290+j*130+(j===5?130:0),()=>{
   if(valid())Object.assign(center,{x:target.state.x,y:target.state.y})
   const list=near(center,192,8,target)
   emit('lunar',{center,j,points:list.map(pos)})
   for(const m of list)shot(m,j===5?step(r,140,220):step(r,70,105),j===5)
  })
  return
 }
 if(i===5){
  for(let j=0;j<4;j++)after(620+390*j,()=>{
   emit('rain',{center,j})
   for(const m of near(center,208,10,target))shot(m,j===3?step(r,180,285):step(r,100,145))
  })
  return
 }
 if(i===8){
  for(let j=0;j<5;j++)after(390+420*j,()=>{
   const victims=near(center,220,10,target)
   emit('garden',{center,j,points:victims.map(pos)})
   for(const m of victims){
    if(j<4&&!m.def.boss&&m.root&&!h.cast.bound?.has(m)){
      m.root(room.now+step(r,1500,2500));(h.cast.bound??=new Set()).add(m)
    }
    shot(m,j===4?step(r,140,220):step(r,80,120))
   }
  })
  return
 }
 after(275+travel,()=>{
  if(!current())return
  Object.assign(center,{x:target.state.x,y:target.state.y})
  if(fire){
    const mine={center,target,spawn,active:true}
    const burst=()=>{
      if(!mine.active)return
      mine.active=false;rt.bombs.delete(mine)
      if(target.spawnSeq===spawn)Object.assign(center,{x:target.state.x,y:target.state.y})
      emit('blast',{center})
      for(const m of near(center,180,5,target)){
       burn(room,rt,h,m,step(r,20,35,10),true)
       shot(m,step(r,80,140,10))
      }
    }
    mine.burst=burst
    ;(rt.bombs??=new Set()).add(mine)
    emit('fuse',{target:target.id,center})
    shot(target,step(r,140,220,10))
    after(500,burst)
  }else{
    rt.trap=h.cast
    emit('trap',{center})
    shot(target,step(r,110,170,10))
    for(let j=0;j<4;j++)after(300+750*j,()=>{
      if(rt.trap!==h.cast)return
      const victims=near(center,170,6,target)
      emit('spines',{center,points:victims.map(pos)})
      for(const m of victims){
       m.nightSlow?.(room.now+850,step(r,25,45,10))
       shot(m,step(r,35,60,10))
      }
    })
  }
 })
}
function burn(room,rt,h,m,pct,spread){
 const {strike,after,emit}=context(room,rt,h)
 const b={spawn:m.spawnSeq,pct,spread,until:room.now+3100}
 ;(rt.fires??=new Map()).set(m.id,b)
 for(let j=1;j<=3;j++)after(1000*j,()=>{
   if(rt.fires.get(m.id)!==b)return
   if(living(m)&&b.spawn===m.spawnSeq){
    emit('burn',{at:pos(m)})
    strike(m,pct,{dot:true})
   }
   if(j===3)rt.fires.delete(m.id)
 })
}
export function contact(room,rt,m,h,hit,killed){
 const t=room.now,r=rt.night
 if(!r||!hit.damage)return
 const {emit,near,after,strike}=context(room,rt,h)
 if(killed){
  for(const b of rt.bombs??[])if(b.target===m&&b.spawn===m.spawnSeq)after(0,b.burst)
  const b=rt.fires?.get(m.id)
  rt.fires?.delete(m.id)
  if(r[4]&&b?.spread&&b.spawn===m.spawnSeq&&b.until>=t&&!(rt.sparkAt>t)){
   const others=near(m.state,240,Math.round(step(r[4],2,4)))
   if(others.length){
    rt.sparkAt=t+1000
    emit('spark',{from:pos(m),points:others.map(pos)})
    for(const n of others){
     const seq=n.spawnSeq
     after(260,()=>{
      if(living(n)&&n.spawnSeq===seq){
       burn(room,rt,h,n,b.pct,false)
       strike(n,step(r[4],50,130))
      }
     })
    }
   }
  }
 }
 if(h.executeNight)emit('finish',{at:pos(m)})
 if(r[10]&&hit.huntMark?.bonusPct){
   rt.finishUntil=t+5000;rt.armedCast=h.actionId
   emit('armed',{at:pos(m)})
 }
 if(r[7]&&[6,8].includes(h.lunarSkill)&&!(rt.drainAt>t)){
  const me=rt.state,hp=me.hp,mp=rt.growth.mp
  me.hp=Math.min(me.maxHp,hp+Math.ceil(me.maxHp*step(r[7],1,3)/100))
  room.restoreMp(rt,Math.round(step(r[7],1,4)))
  rt.drainAt=t+4000
  emit('drain',{from:pos(m),hp:me.hp-hp,mp:rt.growth.mp-mp})
 }
 if(r[1]&&hit.critical&&!h.sideFx&&!h.moonBonus&&!killed&&!(rt.echoAt>t)&&room.rng()<step(r[1],15,35)/100){
   rt.echoAt=t+600
   const seq=m.spawnSeq,pct=step(r[1],60,140)
   emit('echo',{target:m.id,at:pos(m)})
   after(410,()=>{
     if(!living(m)||m.spawnSeq!==seq||!room.nightSight(rt.state,m.state))return
     strike(m,pct,{echo:true})
     emit('echoHit',{at:pos(m)})
   })
 }
}
