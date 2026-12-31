export const wrathId='warrior.cleave'
export const wrathMove={
 moveId:wrathId,name:'พิโรธหมาป่า',actor:'player',targeting:'ellipse',telegraphed:false,
 radius:320,yScale:.68,durationMs:1640,cooldownMs:30000,
 beats:[650,990].map((atMs,i)=>({atMs,swingAtMs:i?928:460,swingEndMs:atMs+115,
  damage:i?105:150,reach:320,push:i?38:0,hitStopMs:0,lunge:0}))
}
export function wrathPct(level,full=false){
 const i=Math.max(1,Math.min(5,level))-1
 return [300+50*i,210+35*i+(full?150:0)]
}
export function planWrath(rank,storm,valor,rage){
 if(!Number.isInteger(rank)||rank<1||rank>5||!(storm>=5&&valor>=3&&rage>=50))return
 const full=rage===100
 return {full,cost:full?100:50,percent:wrathPct(rank,full)}
}
// Keep one ten-spawn budget across both beats. Recheck range, cover and life each time.
export function wrathTargets(cast,ordered){
 const ids=cast.wrathVictims??=new Set()
 return ordered.filter(m=>{
  const id=m.id+'@'+m.spawnSeq
  if(!ids.has(id)&&ids.size>=10)return false
  ids.add(id)
  return true
 })
}
