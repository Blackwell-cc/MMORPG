// The field server owns the interval. Only the preview reuses the Warrior buff slot.
export const howlId='warrior.valor'
export const howlMove={
 moveId:howlId,name:'หอนปลุกคลั่ง',actor:'player',targeting:'ellipse',telegraphed:false,
 durationMs:940,cooldownMs:25000,radius:0,yScale:1,
 beats:[{swingAtMs:120,atMs:260,damage:0,reach:0,push:0,hitStopMs:0,lunge:0}]
}
export function startHowl(rank,from){
 if(!Number.isInteger(rank)||rank<1||rank>5)return
 return {from,until:from+12000,pct:5+2*rank}
}
export const inHowl=(h,t)=>!!h&&t>=h.from&&t<h.until
export const howlPower=(h,t)=>inHowl(h,t)?1+h.pct/100:1
export const howlWalk=(h,t)=>inHowl(h,t)?1.1:1
export const howlDamage=(h,t,n)=>inHowl(h,t)?Math.round(n*1.08):n
