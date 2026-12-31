// Drake Ranger. One direct ray with two lateral gusts per direct contact.
export function stats(level) {
  const n=Math.min(10,Math.max(1,level))-1
  return {main:180+15*n, side:30+5*n, limit:5+Math.round(2*n/9), mp:13+Math.round(6*n/9)}
}
// Check the shooter's own live brand before the hit applies or refreshes it.
export function bloodPercent(rank,element,brand,spawn,now){
  if(element!=='fire'||!trialRank(rank)||!brand)return 0
  if(brand.spawn!==spawn||brand.until<=now)return 0
  return 4*rank
}
export function bloodRank(shot,ember,chosen=5){
  return shot>=5 && ember>=5 && trialRank(chosen) ? chosen : 0
}
export function cataclysmStats(level){
  const step=Math.min(5,Math.max(1,level))-1
  return {
    volley:Math.round(100+12.5*step),final:180+25*step,burst:90+15*step,
    targets:8+Math.round(step/2),mp:35+2*step
  }
}
export function cataclysmBeat(level,index,count){
  const stats=cataclysmStats(level)
  const burst=index===3 && count===3 ? stats.burst : 0
  return {percent:index===3 ? stats.final+burst : stats.volley,burst}
}
export function flareStats(level){
  const n=Math.max(1,Math.min(10,level))-1
  return {first:145+10*n,second:65+5*n,targets:5+Math.round(n/9),mp:15+Math.round(6*n/9),radius:164,delay:450}
}
// One cast owns one fixed patch of ground, a six-victim budget and a set of
// successful fracture grants. Never follow a dead lock or re-hit a respawn.
export function ignite(lock,rank,now){
  const {x,y}=lock.state
  return {origin:{x,y},lock:lock.id,stats:flareStats(rank),victims:new Map(),marked:new Set(),at:now}
}
export function eruption(f,phase,mobs,eligible,damage){
  const {origin,stats,victims}=f
  const distance=m=>Math.hypot(m.state.x-origin.x,m.state.y-origin.y)
  const candidates=[...mobs].filter(m=>m.alive&&distance(m)<=stats.radius&&eligible(m))
  candidates.sort((a,b)=>Number(b.id===f.lock)-Number(a.id===f.lock)||distance(a)-distance(b)||a.id.localeCompare(b.id))
  for(const m of candidates){
    if(!victims.has(m.id)){
      if(victims.size===stats.targets)continue
      victims.set(m.id,{index:victims.size,spawn:m.spawnSeq,phase:0})
    }
    const v=victims.get(m.id)
    if(v.spawn!==m.spawnSeq||v.phase>=phase)continue
    v.phase=phase
    damage(m,v.index+(phase-1)*stats.targets,phase===1?stats.first:stats.second)
  }
}
export function flareFracture(f,owner,m,now){
  if(f.marked.has(m.id))return
  f.marked.add(m.id)
  return mark(owner,m,now)
}
const marks=new WeakMap()
export const clear=owner=>marks.delete(owner)
export function stacks(owner,m,now){
  const mark=marks.get(owner)?.get(m)
  return mark && mark.spawn===m.spawnSeq && mark.until>now ? mark.count : 0
}
export function mark(owner,m,now){
  const count=Math.min(3,stacks(owner,m,now)+1)
  if(!marks.has(owner)) marks.set(owner,new WeakMap())
  const value={spawn:m.spawnSeq,count,until:now+5000}
  marks.get(owner).set(m,value)
  return {...value,owner:owner.sessionId}
}
// The final wind shot is a single sweep. All damage, including the burst,
// passes through the same defence/crit/shield calculation once per target.
export function skyStats(level){
  const n=Math.min(5,Math.max(1,level))-1
  return {main:420+50*n,burst:90+15*n,targets:8+Math.round(n/2),mp:30+2*n}
}
export function shatter(owner,m,now){
  return stacks(owner,m,now)===3 && marks.get(owner).delete(m)
}
export function sweep(owner,flight,contacts,level,rank,now,hit){
  const {main,burst,targets}=skyStats(level)
  for(const {m} of contacts){
    if(flight.pierced.size>=targets)break
    if(!m.alive||flight.pierced.has(m.id))continue
    const bonus=stacks(owner,m,now)===3?burst:0
    const index=flight.pierced.size
    flight.pierced.add(m.id)
    hit(m,index,main+bonus,bonus,penetration(flight,rank))
  }
}
export function fan(flight,direct,mobs,level,visible,hit){
  const {dx,dy,x,y,length}=flight.ray
  const {limit,side,main}=stats(level)
  const seen=flight.pierced
  function strike(m,wing){
    if(seen.has(m.id)||!m.alive||seen.size>=limit)return
    seen.add(m.id)
    hit(m,seen.size-1,wing?side:main,wing)
  }
  for(const {m} of direct)strike(m,false)
  // Keep the main corridor free for subsequent ticks. A side hit cannot fork again.
  for(const {m:origin} of direct){
    if(seen.size>=limit)break
    const wings=[]
    for(const m of mobs){
      if(!m.alive||seen.has(m.id)||m.shieldedFrom(flight.ray))continue
      const a=m.state.x-x,b=m.state.y-y,along=a*dx+b*dy
      if(along<0||along>length||Math.abs(a*dy-b*dx)<=48+m.def.bodyRadius)continue
      const u=m.state.x-origin.state.x,v=m.state.y-origin.state.y
      const d=((u*dx+v*dy)/82)**2+((u*dy-v*dx)/158)**2
      if(d<=1&&visible(origin.state,m.state)&&visible(flight.ray,m.state))wings.push({m,d,sign:Math.sign(u*dy-v*dx)})
    }
    wings.sort((a,b)=>a.d-b.d||a.m.id.localeCompare(b.m.id))
    const spent=new Set()
    for(const {m,sign} of wings){
      if(spent.has(sign))continue
      spent.add(sign)
      strike(m,true)
    }
  }
}


// Count only distinct targets in the shaft's path. The count lives on
// the flight, so subsequent server ticks retain it but the next shot cannot.
export function penetration(flight,rank){
  const order=flight.order=(flight.order??0)+1
  return {rank,order,pct:Math.min(3,order-1)*rank*2}
}
export function adjusted(damage,pct){
  return Math.round(damage*(100+pct)/100)
}
export function trialRank(rank){
  return Number.isInteger(rank)&&rank>=0&&rank<=5
}

// Rank curve from the approved Class II board. Snapshot victims in spreadArrow.
export function vineStats(level){
  const step=Math.min(10,Math.max(1,level))-1
  return {damage:140+10*step,slow:20+Math.round(20*step/9),
    targets:4+Math.round(2*step/9),mp:14+Math.round(6*step/9)}
}
export function bindVine(m,origin,world,now,rank){
  const {x,y}=m.state
  const slow=vineStats(rank).slow
  m.vineSlow(now+2000,slow)
  // Invert the push vector so the normal swept collision test also protects pulls.
  // Stop at the crown instead of stacking all monster centres on one pixel.
  const distance=Math.hypot(x-origin.x,y-origin.y)
  const travel=distance-Math.max(52,m.def.bodyRadius*2)
  const to=!m.def.boss && travel>0
    ? m.knockBack(world,{x:2*x-origin.x,y:2*y-origin.y},travel,335,now)
    : {x,y}
  return {tx:x,ty:y,toX:to.x,toY:to.y,slow,boss:!!m.def.boss,
    pulled:Math.round(Math.hypot(to.x-x,to.y-y))}
}

// One contact per distinct victim, never combine two casts or two shooters.
export function scaleRank(vine,dew,selected=5){
  return vine>=5 && dew>=5 && trialRank(selected) ? selected : 0
}
export function collectScales(rt,cast,victim,origin,now,rank,restoreMp){
  const p=rt.state,g=rt.growth
  if(!p.archerTrial||p.disconnected||p.hp<=0||!rank||!trialRank(rank)||
      cast.scalePaid||now<(rt.scalesReady??0))return
  const contacts=cast.scaleTargets??=new Set()
  contacts.add(victim)
  if(contacts.size<3)return
  cast.scalePaid=true
  rt.scalesReady=now+5000
  const hp=p.hp,mp=g.mp
  // Match Archer's rounding, clamp independently, report only actual recovery.
  p.hp=Math.min(p.maxHp,hp+Math.ceil(p.maxHp*(rank+1)/200))
  restoreMp(rt,rank)
  return {owner:rt.sessionId,x:origin.x,y:origin.y,rank,at:now,ready:rt.scalesReady,
    hp:p.hp-hp,mp:g.mp-mp,health:p.hp,mana:g.mp}
}

// The four pulses share one CastProgress, one victim list and one recovery.
export function rootStats(level){
  const n=Math.min(5,Math.max(1,level))-1
  return {pct:95+10*n,burst:Math.round(90+15*n),hold:1500+n*250,
    shield:8+n*2,targets:8+Math.round(n/2),mp:32+2*n}
}
export function rootGroup(pool,source,id,reach,radius,limit,visible){
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
  const active=[...pool].filter(m=>m.alive&&!m.shieldedFrom(source))
  const rankBy=p=>(a,b)=>dist(p,a.state)-dist(p,b.state)||a.id.localeCompare(b.id)
  const anchors=active.filter(m=>dist(source,m.state)<=reach&&visible(source,m.state))
  const anchor=anchors.find(m=>m.id===id)??anchors.sort(rankBy(source))[0]
  if(!anchor)return
  const origin={x:anchor.state.x,y:anchor.state.y}
  const near=active.filter(m=>m!==anchor&&dist(origin,m.state)<=radius&&visible(origin,m.state))
    .sort(rankBy(origin)).slice(0,limit-1)
  return {origin,targets:[anchor,...near].map(m=>({id:m.id,spawn:m.spawnSeq}))}
}
export function rootBeat(owner,m,spawn,now,index,stats){
  if(!m?.alive||m.spawnSeq!==spawn||m.shieldedFrom(owner.state))return
  const burst=index===3&&stacks(owner,m,now)===3?stats.burst:0
  return {pct:stats.pct+burst,burst}
}

// Shared line. The isolated loadout learns the level-five prerequisites once.
// Re-evaluate dependencies when the comparison controls lower a passive.
export function sharedRanks(choice, base, active, elemental){
  const eye=base[0]>=5 && active.some(r=>r>=5) ? (choice?.eye??5) : 0
  const pierce=base[1]>=5 && eye===5 ? (choice?.pierce??5) : 0
  const seal=base[2]>=5 && elemental.some(r=>r>=5) ? 5 : 0
  return {eye,pierce,seal}
}
export function unseal(rank,now){
  if(!trialRank(rank)||!rank)return
  return {until:now+(7+rank)*1000,atk:5+3*rank,speed:Math.round(2.5+rank*2.5),shots:0}
}
export function unsealed(rt,now){
  return rt.drakeSeal?.until>now ? rt.drakeSeal : undefined
}
export function legacyStats(rt,m,now,ranks){
  const {eye,pierce}=ranks
  const seal=unsealed(rt,now)
  return {crit:eye/100,critPower:stacks(rt,m,now)===3?3*eye/100:0,
    pen:rt.scaleBreak>now?3*pierce:0,atk:1+(seal?.atk??0)/100}
}
export function legacyHit(rt,m,now,hit,cast,basic,rank,critPower){
  if(!hit.damage||hit.dodged)return
  const seal=unsealed(rt,now)
  const cracked=!!(hit.huntMark?.bonusPct && rank)
  const shot=basic && seal && !cast.sealCounted
  if(shot){
    cast.sealCounted=true
    seal.shots=(seal.shots+1)%3
  }
  if(cracked)rt.scaleBreak=now+4000
  const third=shot&&seal.shots===0
  const eye=hit.critical?Math.round(100*critPower):0
  if((third||cracked)&&!hit.killed)hit.drakeFang=mark(rt,m,now)
  if(eye||cracked||shot||hit.huntMark){
    hit.drakeLegacy={owner:rt.sessionId,x:m.state.x,y:m.state.y,at:now,
      eye,pen:cracked?rank*3:0,shot:shot?seal.shots||3:0}
  }
}
