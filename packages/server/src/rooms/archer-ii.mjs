// Server only. Delayed damage runs on the field clock and resolves through hitMonster.
// The UI can request only a path and an ordinary skill id, never a target list, rank or hit.
import * as Drake from './drake-rules.mjs'
import {stacks,mark,crit} from './lunar-rules.mjs'
import {paths, isPath, pathSkill, archerIIPlayable} from '@upclass/shared/data/archer-ii.ts'
import {ARCHER_BASIC, PIERCE, FIRE_BRAND} from '@upclass/shared/data/archer.ts'
const pos=m=>({id:m.id,x:m.state.x,y:m.state.y-29})
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const living=m=>m?.alive&&m.state.hp>0
const step=(r,a,b,n=5)=>a+(b-a)*(r-1)/(n-1)
const full=(rt,t)=>rt.veilUntil>t
const ids=new Set(Object.values(paths).flat().map(s=>s.id))
export const advanced=id=>ids.has(id)
export function choose(rt,path,t){
 if(!archerIIPlayable||!rt.state.archerTrial||!(path===''||isPath(path))||rt.state.hp<=0||rt.state.disconnected||
    rt.buffered||rt.actionEndsAt>t||rt.fightAt+10000>t||rt.state.dashUntil>t||
    rt.veilUntil>t||rt.drakeSeal?.until>t||rt.switchAt>t||rt.state.archerPath===path)return false
 rt.state.archerPath=path
 rt.switchAt=t+1500
 rt.night=path==='night'?paths.night.map(s=>s.rank):undefined
 rt.finishUntil=rt.scaleBreak=0
 rt.moons?.clear();Drake.clear(rt)
 rt.trap=undefined;rt.bombs?.clear();rt.fires?.clear()
 return true
}
export function fx(room,rt,kind,data={}){
 room.pathFx(rt,{kind,owner:rt.sessionId,path:rt.state.archerPath,...data})
}
export function speed(rt,t){
 return full(rt,t)?1.25:1+(Drake.unsealed(rt,t)?.speed??0)/100
}
export function buff(room,rt,skill){
 if(skill.id==='archer.drakeSeal')rt.drakeSeal=Drake.unseal(skill.rank,room.now)
 else{rt.veilUntil=room.now+12000;rt.extraShots=0}
 fx(room,rt,'night',{duration:12000})
}
export function roll(rt,h,t,m){
 const path=rt.state.archerPath
 const out={extra:0,mult:0,power:1,pen:0}
 if(!path)return out
 if(path==='drake'){
  const stats=Drake.legacyStats(rt,m,t,{eye:5,pierce:5})
  out.extra=stats.crit;out.mult=stats.critPower;out.pen=stats.pen;out.power=stats.atk
  if(h.move.moveId===PIERCE.id)out.power*=1+Math.min(3,h.hitIndex)*.10
  if(['archer.brand','archer.rain','archer.drakeFlare','archer.drakeCataclysm'].includes(h.move.moveId)){
    const blood=Drake.bloodPercent(5,'fire',rt.brands.get(m.id),m.spawnSeq,t)
    out.power*=1+blood/100;h.boil=blood
  }
  return out
 }
 const primary=!h.sideFx&&(h.lunarPrimary||h.move.moveId===ARCHER_BASIC.moveId||h.volleyRank&&h.hitIndex<3)
 h.executeNight=0
 const forced=primary&&rt.finishUntil>t&&h.actionId!==rt.armedCast
 if(forced){rt.finishUntil=0;h.executeNight=100}
 out.extra=forced?1:.1+crit(stacks(rt,m,t));out.mult=.2+(full(rt,t)?.3:0)
 return out
}
function later(room,rt,ms,fn){
 const path=rt.state.archerPath
 room.pathLater(rt,ms,()=>{if(path&&path===rt.state.archerPath)fn()})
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
function nightLaunch(room,rt,h,target,i,r){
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
       m.vineSlow?.(room.now+850,step(r,25,45,10))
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
 if(!hit.damage)return
 if(rt.state.archerPath==='drake')return drakeContact(room,rt,m,h,hit)
 if(!r)return
 lunarMark(room,rt,m,h,hit)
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
function nightVolley(room,rt,h,target,r){
 const {emit,near,after,strike}=context(room,rt,h)
 const seq=target.spawnSeq,used=new Set()
 const valid=m=>living(m)&&room.nightSight(rt.state,m.state)
 const bolt=(from,m,primary,index)=>{
  const spawn=m.spawnSeq
  const duration=Math.ceil(dist(from,m.state)/1.38)
  emit('volley',{from,at:pos(m),duration,target:m.id,index})
  after(duration,()=>{
   if(m.spawnSeq!==spawn||!valid(m))return
   strike(m,primary?75+(r-1)*5:45+Math.round((r-1)*30/9),{sideFx:false,lunarPrimary:primary})
   if(!primary)return
   const list=near(m.state,260,10).filter(n=>n!==m&&!used.has(n.id)&&valid(n)).slice(0,Math.min(index===2?2:1,4-used.size))
   for(const n of list){used.add(n.id);bolt(pos(m),n,false,used.size+2)}
  })
 }
 for(const j of [0,1,2])after(240+j*76,()=>{
  if(valid(target)&&target.spawnSeq===seq)bolt({x:rt.state.x,y:rt.state.y-42},target,true,j)
 })
}
function lunarMark(room,rt,m,h,hit){
 const {emit,near,strike}=context(room,rt,h),t=room.now
 const ordinary=!h.sideFx&&h.move.moveId===ARCHER_BASIC.moveId
 const close=()=>near(m.state,260,6).filter(n=>n!==m)
 const apply=cast=>mark(rt,m,cast,t,true,hit.killed,close)
 const held=h.lunarSkill===2&&!h.lunarFinal&&stacks(rt,m,t)===3
 let change=mark(rt,m,h.cast,t,!!(ordinary||h.lunarPrimary)&&!held,hit.killed,close)
 if(h.lunarFinal&&!change&&stacks(rt,m,t)===3)change=apply({})
 if(ordinary&&full(rt,t)&&++rt.extraShots%3===0&&!hit.killed&&!change?.burst&&change?.count<3)change=apply({})
 if(!change)return
 emit('mark',{...change,target:m.id,at:pos(m)})
 if(change.burst){
  if(!hit.killed)strike(m,120,{moonBonus:true})
  for(const n of close().slice(0,4))strike(n,60,{moonBonus:true})
 }
}
export function launch(room,rt,h,m,skill){
 if(rt.state.archerPath==='drake')drakeLaunch(room,rt,h,m,skill.index,skill.rank)
 else if(skill.index===0)nightVolley(room,rt,h,m,skill.rank)
 else nightLaunch(room,rt,h,m,skill.index,skill.rank)
}
function drakeLaunch(room,rt,h,target,i,r){
 const {emit,near,after,strike}=context(room,rt,h)
 const seed=target.spawnSeq
 const center={x:target.state.x,y:target.state.y}
 const fire=(m,pct,info={})=>strike(m,pct,{sideFx:false,drake:i,...info})
 const origin={x:rt.state.x,y:rt.state.y}
 const angle=Math.atan2(center.y-origin.y,center.x-origin.x)
 const travel=Math.min(350,Math.round(dist(origin,center)/1.5))
 emit('cast',{i,center,target:target.id,travel})
 if(i===0||i===2){
  const sky=i===2
  after(sky?720:505,()=>{
   const dx=Math.cos(angle),dy=Math.sin(angle),length=sky?890:760
   const ray={...origin,dx,dy,length}
   const flight={ray,pierced:new Set()}
   const pack=near(origin,length+100,100)
   const contacts=pack.map(m=>{
    const x=m.state.x-origin.x,y=m.state.y-origin.y
    return {m,d:x*dx+y*dy,w:Math.abs(x*dy-y*dx)}
   }).filter(a=>a.d>=0&&a.d<=length&&a.w<=(sky?108:48)+a.m.def.bodyRadius).sort((a,b)=>a.d-b.d)
   emit('dragon',{origin,angle,length,sky})
   function fly(m,pct,bonus,side,pen){
    const spawn=m.spawnSeq,where=pos(m)
    after(Math.round(dist(origin,m.state)/2),()=>{
     if(!living(m)||spawn!==m.spawnSeq||!room.nightSight(origin,m.state)||dist(m.state,where)>205)return
     fire(m,pct*(100+pen.pct)/100,{crack:!sky,breaks:!!bonus,penetration:pen.pct,side})
    })
   }
   if(sky)Drake.sweep(rt,flight,contacts,r,5,room.now,(m,k,pct,bonus,pen)=>fly(m,pct,bonus,false,pen))
   else Drake.fan(flight,contacts,pack,r,(a,b)=>room.nightSight(a,b),(m,k,pct,side)=>fly(m,pct,0,side,side?{pct:0}:Drake.penetration(flight,5)))
  })
 }else if(i===5){
  for(let j=0;j<4;j++)after(1420+j*460,()=>{
   const victims=near(center,285,10,target)
   emit('rain',{j,center})
   for(const m of victims){
    const beat=Drake.cataclysmBeat(r,j,Drake.stacks(rt,m,room.now))
    fire(m,beat.percent,{breaks:!!beat.burst})
   }
  })
 }else if(i===8){
  const stats=Drake.rootStats(r),p=rt.state
  const group=near(center,370,stats.targets,target).map(m=>[m,m.spawnSeq])
  p.rootShield=Math.ceil(p.maxHp*stats.shield/100);p.rootShieldUntil=room.now+5000
  emit('shield',{duration:5000})
  for(let j=0;j<4;j++)after(300+j*600,()=>{
   const points=[]
   for(const [m,spawn] of group){
    const beat=Drake.rootBeat(rt,m,spawn,room.now,j,stats)
    if(!beat||!room.nightSight(center,m.state))continue
    if(!j&&!m.def.boss)m.root?.(room.now+stats.hold)
    points.push(pos(m));fire(m,beat.pct,{breaks:!!beat.burst})
   }
   emit('garden',{j:j===3?4:j,center,points})
  })
 }else after((i===3?340:540)+travel,()=>{
  if(!living(target)||target.spawnSeq!==seed||!room.nightSight(origin,target.state))return
  Object.assign(center,{x:target.state.x,y:target.state.y})
  if(i===3){
   const f=Drake.ignite(target,r,room.now)
   const burst=phase=>{
    emit('blast',{center,second:phase===2})
    Drake.eruption(f,phase,room.targets(rt).values(),m=>!m.shieldedFrom(rt.state)&&room.nightSight(center,m.state),
     (m,k,pct)=>fire(m,pct,{crack:!f.marked.has(m.id),fireOrigin:center,emberPct:room.pathEmber(rt)}))
    for(const id of f.victims.keys())f.marked.add(id)
   }
   burst(1);after(450,()=>burst(2))
  }else{
   const victims=near(center,310,6,target)
   emit('spines',{center,points:victims.map(pos)})
   for(const m of victims){
    if(m.vineSlow)Drake.bindVine(m,center,room.cfg.collision,room.now,r)
    fire(m,Drake.vineStats(r).damage,{crack:true})
   }
  }
 })
}
function drakeContact(room,rt,m,h,hit){
 const now=room.now
 Drake.legacyHit(rt,m,now,hit,h.cast,h.move.moveId==='archer.basic',5,Drake.stacks(rt,m,now)===3?.15:0)
 if(h.crack&&!hit.killed)hit.drakeFang=Drake.mark(rt,m,now)
 const burst=h.breaks&&Drake.shatter(rt,m,now)
 if(hit.drakeFang||burst||h.penetration||h.boil||hit.drakeLegacy?.pen)fx(room,rt,'fracture',{target:m.id,at:pos(m),count:Drake.stacks(rt,m,now),burst:!!burst,pen:h.penetration||hit.drakeLegacy?.pen||0,blood:!!h.boil})
 if(h.drake===6||h.drake===8){
  const heal=Drake.collectScales(rt,h.cast,m,m.state,now,5,n=>room.restoreMp(rt,n))
  if(heal)fx(room,rt,'drain',{from:pos(m),hp:heal.hp,mp:heal.mp})
 }
}
