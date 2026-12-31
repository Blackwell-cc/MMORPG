// The server samples the player's CURRENT position at each beat (resolveAreaHit).
export const wheelId='warrior.storm'
export const wheelPct=level=>60+5*(Math.max(1,Math.min(10,level))-1)
export const wheelSpeed=.7
export const wheelMove={
 moveId:wheelId,name:'กงจักรคลั่ง',actor:'player',targeting:'ellipse',telegraphed:false,
 durationMs:1880,cooldownMs:7000,radius:218,yScale:.72,
 beats:[345,730,1115,1500].map((atMs,i)=>({
  atMs,swingAtMs:atMs-121,swingEndMs:atMs+95,damage:30,reach:218,
  push:i===3?26:0,hitStopMs:0,lunge:0
 }))
}
export const wheelPack=[
 [-156,-12],[-93,86],[34,122],[146,64],[172,-52],[55,-114],[-80,-105],
 [90,0],[-201,42],[298,0],[358,95],[436,-72],[490,31]
].map(([x,y])=>({x:3840+x,y:2160+y}))
