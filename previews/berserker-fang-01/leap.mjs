// One cast owns both the travel corridor and the landing sweep.
// Only the server calls planLeap, firstCross and rewardLeap.
export const leapId='warrior.thrust'
export const sweepRadius=165
export const leapMove={
 moveId:leapId,name:'หมาป่าทะยาน',actor:'player',targeting:'corridor',telegraphed:false,
 durationMs:960,cooldownMs:3000,width:152,travel:{fromMs:205,toMs:475},
 beats:[{swingAtMs:159,atMs:205,swingEndMs:560,damage:90,reach:420,push:0,hitStopMs:0,lunge:0}]
}
export const leapPct=level=>180+25*(Math.max(1,Math.min(5,level))-1)
const leapCasts=new WeakMap()
export function planLeap(cast,from,angle,limit,monsters,canSee){
 const dx=Math.cos(angle),dy=Math.sin(angle)
 let first,closest=Infinity
 for(const m of monsters){
  if(!m.alive)continue
  const x=m.state.x-from.x,y=m.state.y-from.y
  const forward=x*dx+y*dy,lateral=y*dx-x*dy
  const inLine=forward>=0 && forward<=limit && Math.abs(lateral)<=leapMove.width/2
  const inSweep=Math.hypot(forward-limit,lateral)<=sweepRadius
  if(!inLine&&!inSweep)continue
  const score=inLine?forward:limit+Math.hypot(forward-limit,lateral)
  if(score<closest && canSee(m)){
   first=m;closest=score
  }
 }
 leapCasts.set(cast,{first:first?.id,spawn:first?.spawnSeq,seen:new Set(),paid:false})
 return first?.id
}
export function firstCross(cast,m){
 const seen=leapCasts.get(cast).seen
 if(seen.has(m.id))return false
 seen.add(m.id);return true
}
export function rewardLeap(rt,cast,m,hit,now){
 const plan=leapCasts.get(cast)
 if(!plan||plan.paid||!hit.killed||plan.first!==m.id||plan.spawn!==m.spawnSeq)return
 const end=rt.skillReadyAt.get(leapId)
 if(!(end>now))return
 plan.paid=true
 hit.wolfReadyAt=now+Math.ceil((end-now)/2)
 rt.skillReadyAt.set(leapId,hit.wolfReadyAt)
}
