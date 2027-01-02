import {byId,empty,vesselCapacity,vesselBonus,power as strength,COMBO_SOUL_MS} from "@upclass/shared/data/soul-plan.mjs"
import {skillMpCost} from "@upclass/shared/rules/mana.ts"
const manaCost=(s,rank)=>skillMpCost("soul."+s.id,rank)
export const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const dir=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x)
const pct=(rank,a,b)=>Math.round((a+(rank-1)*(b-a)/9)*10)/10
const pos=p=>({x:p.x,y:p.y})
const lock=m=>({id:m.id,seq:m.spawnSeq,...pos(m.state)})
const active=(m,p)=>m.alive&&!m.shieldedFrom(p)
// (G11.131) ในประลอง สตันอยู่ที่ที่นั่งประลอง ไม่ใช่ที่ตัวละคร
const stunned=(room,rt,t)=>Math.max(rt.state.stunUntil??0,room.duelOf(rt.sessionId)?.stunUntil??0)>t
const times={grasp:[335],crescent:[340],hook:[290],rend:[275,735,1195],recall:[470,935],break:[0]}
import {castMs,ranges,recoveryMs} from "@upclass/shared/data/soul-timing.mjs"
export {castMs}
export const chanting=o=>o.events.some(e=>e.channel&&!e.finished&&!e.cancel)
export const fresh=()=>({r:empty(),souls:0,spent:0,units:[],events:[],ready:{},marks:new Map(),alerts:[],mode:'auto',serial:0,next:0})
export function alert(o,t,id,n=0,x,y){
 o.alerts.push({at:t,id,n,x,y});o.next=0
}
export function spend(o,g,s,t){
 const boost=s.element==='ghost'?vesselBonus(o.r.vessel,o.souls):0
 g.mp-=manaCost(s,o.r[s.id]);o.souls-=s.cost
 o.ready[s.id]=t+s.cd*1000
 if(o.r.cycle&&s.cost){
  o.spent+=s.cost
  if(o.spent>=5){
   o.spent-=5
   if(!(o.ready.cycle>t)){
    const before=g.mp
    g.mp=Math.min(g.maxMp,g.mp+Math.ceil(g.maxMp*.008*o.r.cycle))
    o.cycle={at:t,until:t+4000,rank:o.r.cycle}
    o.ready.cycle=t+10000;alert(o,t,'cycle',g.mp-before)
   }
  }
 }
 g.markDirty()
 return boost
}
export function landed(o,p,m,h,t,random){
 const r=o.r,cap=vesselCapacity(r.vessel)
 if(h.necroSource==='summon'){
  if(r.curse&&m.alive)o.marks.set(m.id,{...lock(m),until:t+4000})
  return
 }
 // (G11.131) คู่ประลอง (m.seat) ไม่มีวันตาย จึงได้วิญญาณด้วยกฎเดียวกับบอส
 // (G5.252) ตีปกติครบชุดโดนเป้าใดก็ได้ ได้ 1 ดวงทุก 4 วิ (เดิมเฉพาะบอส 3 ชุด ทุก 6 วิ) สายที่ใช้วิญญาณจึงมีให้ใช้ต่อเนื่อง
 if(h.finish&&h.actionId!==o.lastFinisher){
  o.lastFinisher=h.actionId
  if(!(o.bossReady>t)){
   o.bossReady=t+COMBO_SOUL_MS
   if(o.souls<cap){o.souls++;alert(o,t,'soul',1,m.state.x,m.state.y)}
  }
 }
 if(m.state.hp>0)return
 const before=o.souls
 o.souls=m.def.boss?cap:Math.min(cap,before+1)
 if(o.souls<cap&&r.will&&!(o.ready.will>t)&&random()<.05*r.will){
  o.souls++;o.ready.will=t+3000;alert(o,t,'will')
 }
 if(before<o.souls)alert(o,t,'soul',o.souls-before,m.state.x,m.state.y)
 if(h.blade&&r.scent&&!(o.ready.scent>t)&&p.hp>0&&p.hp<p.maxHp){
  const hp=p.hp
  p.hp=Math.min(p.maxHp,hp+Math.ceil(p.maxHp*.005*r.scent))
  o.ready.scent=t+2000;alert(o,t,'scent',p.hp-hp)
 }
}
// The meadow normally guarantees contact. Higher-level enemies impose a
// trial-only accuracy penalty up to 10 percentage points, offset by Sight.
export function accuracy(p,m,r){
 return Math.min(100,100-Math.min(10,Math.max(0,(m.def.level??1)-p.level)*2)+r.sight)
}
export function boost(o,m,h,t){
 if(h.necroSource==='summon')return 1
 const curse=o.marks.get(m.id)
 return (1+.008*o.r.sight)*
  (curse?.seq===m.spawnSeq&&curse.until>t?1+.02*o.r.curse:1)*
  (h.blade&&m.state.hp*2<m.state.maxHp?1+.03*o.r.scent:1)*
  (h.finish&&o.edge?.until>t?1.3+.1*o.edge.rank:1)
}
// (G6.230 G11.131) targets = รายชื่อเป้าเดียวกับทุกอาชีพ: ประลอง = คู่ประลองคนเดียว · บอสที่ไม่ได้ตั้งใจตีไม่อยู่ในนี้
function acquire(room,rt,id,target,los){
 const p=rt.state
 const out=[...room.targets(rt).values()].filter(m=>active(m,p)&&dist(p,m.state)<=ranges[id]&&los(room.cfg.sight,p,m.state))
 out.sort((a,b)=>dist(p,a.state)-dist(p,b.state))
 const first=target!=null?out.find(m=>m.id===target):out[0]
 if(id==='rend'||id==='break')return (first?[first,...out.filter(m=>m!==first)]:out).slice(0,5)
 if(!first)return []
 const theta=dir(p,first.state)
 const gap=m=>dist(first.state,m.state)
 const rest=out.filter(m=>m!==first).sort((a,b)=>gap(a)-gap(b))
 if(id==='grasp'||id==='seeker')return [first,...rest.filter(m=>gap(m)<=(id==='grasp'?240:320)).slice(0,id==='grasp'?3:2)]
 const angle={crescent:1.36,recall:1.15,hook:1.45}[id]
 return [first,...rest.filter(m=>Math.cos(dir(p,m.state)-theta)>=Math.cos(angle))].slice(0,{crescent:5,recall:6,hook:3}[id])
}
// aim(actionId) จดบอสที่เล็งไว้กับรหัสท่านี้ แล้วคืนรหัสบอสตัวนั้น
export function begin(room,rt,o,id,target,los,free,aim){
 const t=room.now,p=rt.state,g=rt.growth,s=Object.hasOwn(byId,id)&&byId[id],r=o.r[id]
 if(!s||!s.mp||!r)return 'ยังไม่ได้เรียนสกิลนี้'
 if(chanting(o))return 'กำลังร่ายบัฟ'
 if(o.ready[id]>t)return 'รอสกิลพร้อมอีกครั้ง'
 if(p.hp<=0||stunned(room,rt,t)||p.dashUntil>t||rt.actionEndsAt>t)return 'รอจังหวะจบท่าก่อน'
 if(s.cost>o.souls)return 'ต้องใช้ '+s.cost+' วิญญาณ · ตีปกติครบ 3 จังหวะหรือสังหารมอนก่อน'
 if(g.mp<manaCost(s,r))return 'มานาไม่พอ'
 const actionId=room.newActionId()
 let list=[]
 if(ranges[id]){
  const boss=aim(actionId)
  list=acquire(room,rt,id,boss??target,los)
  if(!list.length&&boss){
   room.bossAim.aims.delete(actionId)
   if(target==null)list=acquire(room,rt,id,null,los)
  }
 }
 if(ranges[id]&&!list.length)return 'ไม่มีเป้าหมายในระยะ · ลองขยับเข้าใกล้'
 room.arrival.end(rt);rt.death.safeUntil=0;rt.lastAttack=t
 // Pay and start both clocks on the completion tick, never on key down.
 if(castMs[id]){
  rt.actionEndsAt=t+castMs[id]
  o.events.push({at:t,id,rank:r,face:Math.cos(p.facing)<0?-1:1,channel:castMs[id],links:[],phase:0})
  o.next=0
  return
 }
 const power=spend(o,g,s,t)
 if(list.length)p.facing=dir(p,list[0].state)
 const face=Math.cos(p.facing)<0?-1:1
 const e={at:t,id,rank:r,actionId,...pos(p),face,angle:p.facing,boost:power,links:list.map(m=>({...lock(m),beats:[]})),phase:0}
 o.events.push(e);o.next=0
 rt.actionEndsAt=t+recoveryMs(id)
 if(id==='keeper'){
  const a=free(room.cfg.collision,p.x+face*94,p.y+46,12),max=Math.round(p.maxHp*pct(r,60,100)/100)
  o.units=[{...pos(a),face,slot:0,id:++o.serial,hp:max,max,born:t+100,ready:0,power:strength.keeper(r),until:t+pct(r,20,35)*1000}]
  o.mode='auto'
 }
 if(id==='seeker')e.shots=Array.from({length:3},(_,i)=>{
  const m=list[i%list.length],start=t+160+i*105
  return {...lock(m),start,due:start+Math.round(510+.5*dist(p,m.state)),repeat:i>=list.length}
 })
}
export function shield(o,p,t,hit){
 if(!(o.ward?.until>t))return
 const used=Math.min(o.ward.hp,Math.max(0,hit.amount-hit.absorbed))
 hit.absorbed+=used;o.ward.hp-=used
 if(!o.ward.hp){
  o.events.push({id:'break',at:t,...pos(p),rank:o.ward.rank,phase:0,boost:0,links:[]})
  o.ward=null
 }
 o.next=0
}
export function advance(room,rt,o,los,slow,deal){
 const p=rt.state,t=room.now,foes=o.events.length?room.targets(rt):null,stun=stunned(room,rt,t)
 for(const e of o.events){
  const k=e.id,r=e.rank,age=t-e.at
  if(e.channel){
   if(e.finished||e.cancel)continue
   const g=rt.growth,s=byId[k]
   if(p.hp<=0||stun||p.dashUntil>t||o.r[k]!==r||g.mp<manaCost(s,r)||o.souls<s.cost){
    e.cancel=true
    if(rt.actionEndsAt===e.at+e.channel)rt.actionEndsAt=t
    alert(o,t,'interrupted')
   }else if(age>=e.channel){
    spend(o,g,s,t)
    e.finished=t
    if(k==='ward')o.ward={at:t,until:t+5000,hp:Math.ceil(p.maxHp*(6+2*r)/100),rank:r}
    else o.edge={at:t,until:t+(7+r)*1000,rank:r}
    o.next=0
   }
   continue
  }
  if(!ranges[k]||e.cancel)continue
  if(stun&&k!=='break'&&k!=='seeker'&&(!e.phase||k==='rend')){e.cancel=true;continue}
  if(k==='break'&&!e.actionId){
   e.actionId=room.newActionId()
   e.links=acquire(room,rt,k,null,los).map(m=>({...lock(m),beats:[]}))
  }
  const channel=k==='rend'||k==='crescent'||k==='hook'
  const origin=channel?p:e
  const links=e.shots??e.links
  for(const [i,l] of links.entries()){
   if(l.lost||l.end)continue
   const m=foes.get(l.id)
   if(!m||m.spawnSeq!==l.seq||!active(m,p)||!los(room.cfg.sight,origin,m.state)||
    dist(origin,m.state)>ranges[k]+(e.shots?150:0)||(e.shots&&t<l.start&&stun)){
    l.lost=t;l.end=t;l.miss=true;continue
   }
   Object.assign(l,pos(m.state))
   if(e.shots){
    if(t>=l.due){
     l.end=t;l.hit=deal(e,m,i,strength.seeker(r))
     // (G5.252) ภูตโดนเป้าแล้วนำวิญญาณกลับมาครั้งละ 1 ดวงต่อการร่าย
     if(l.hit&&!e.fed){e.fed=true;if(o.souls<vesselCapacity(o.r.vessel)){o.souls++;alert(o,t,'soul',1,m.state.x,m.state.y)}}
    }
    continue
   }
   const beats=times[k]
   for(let j=e.phase;j<beats.length&&age>=beats[j]&&m.alive;j++){
    if(k==='crescent'&&Math.cos(dir(p,m.state)-e.angle)<.1)continue
    const power=strength[k==='recall'&&j?'back':k](r)
    if(!deal(e,m,i+6*j,power))continue
    l.beats.push(t)
    if(!m.alive){l.lost=t;continue}
    if(k==='grasp'||k==='rend'){
     l.until=t+(k==='grasp'?1500:2000);slow(m,l.until)
    }
    if(k==='hook'&&!m.def.boss){
     const d=dist(p,l)-Math.max(94,m.def.bodyRadius+22)
     if(d>0)m.knockBack(room.cfg.collision,{x:2*l.x-p.x,y:2*l.y-p.y},d,235,t)
    }
   }
  }
  while(age>=times[k]?.[e.phase])e.phase++
 }
 o.events=o.events.filter(e=>!e.cancel&&(e.channel?(!e.finished||t-e.finished<400):t-e.at<({grasp:1900,rend:3250,seeker:1850,recall:1500}[e.id]??1050)))
}
