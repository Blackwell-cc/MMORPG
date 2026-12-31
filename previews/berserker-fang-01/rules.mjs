// Local test uses the Warrior cone input channel. Only the server owns hits.
export const id='warrior.skill1'
export const move={
 moveId:id,name:'เขี้ยวขย้ำ',actor:'player',targeting:'cone',telegraphed:false,
 durationMs:780,cooldownMs:1200,spread:136*Math.PI/180,
 beats:[220,395].map((atMs,i)=>({atMs,swingAtMs:atMs-95,swingEndMs:atMs+70,
  damage:46,reach:210,push:i?20:0,hitStopMs:0,lunge:0}))
}
export const percent=rank=>91+6*(Math.max(1,Math.min(10,rank))-1)
const gauges=new WeakMap(),casts=new WeakMap()
export function valueAt(n,elapsed){return Math.max(0,n-Math.floor(Math.max(0,elapsed-5000)/100))}
export function fury(rt,now){
 const g=gauges.get(rt)
 return furyBonuses(g?valueAt(g.n,now-g.time):0)
}
export function furyBonuses(n){
 const tier=Math.floor(n/25)
 return {n,atk:1+tier*.03,speed:1+[0,0,.05,.08,.12][tier],reach:n>=50?273:210}
}
// Only the ultimate sandbox grants a primed gauge (no idle decay until first combat).
export const initialFury=100
export function primeFury(rt){gauges.set(rt,{n:initialFury,time:Infinity})}
export function spendFury(rt,now,cost){
 const {n}=fury(rt,now)
 if(n<cost)throw Error('Insufficient fury at cast')
 gauges.set(rt,{n:n-cost,time:now})
 return {owner:rt.sessionId,n:n-cost,time:now}
}
export function prepare(rt,cast,now){
 const snap=fury(rt,now)
 casts.set(cast,{victims:new Set(),credited:false})
 return {...move,beats:move.beats.map(b=>({...b,reach:snap.reach}))}
}
// Keep the cap across both impacts. A target leaving the cone before hit two is safe.
export function targets(cast,ordered){
 const chosen=casts.get(cast).victims
 return ordered.filter(m=>{
  const key=m.id+'@'+m.spawnSeq
  if(chosen.has(key))return true
  if(chosen.size>=6)return false
  chosen.add(key);return true
 })
}
export function credit(rt,h,hit,now,classSkill=h.wolfLeap){
 if(!(hit.damage>0)||hit.dodged)return
 let g=casts.get(h.cast)
 if(!g){g={credited:false};casts.set(h.cast,g)}
 const gain=(hit.killed?8:0)+(g.credited?0:(h.move.moveId===id||classSkill)?10:h.move.moveId==='warrior.basic'?5:0)
 g.credited=true
 const n=Math.min(100,fury(rt,now).n+gain)
 gauges.set(rt,{n,time:now})
 hit.fangMeter={owner:rt.sessionId,n,time:now}
}
