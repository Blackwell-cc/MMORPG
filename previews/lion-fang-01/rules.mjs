// Warrior II playtest only. The server selects the targets and pays one stack per cast.
export const id='warrior.skill1'
export const limit=7
export const move={
 moveId:id,name:'ดาบเขี้ยวสิงห์',actor:'player',targeting:'cone',telegraphed:false,
 durationMs:925,cooldownMs:1600,spread:160*Math.PI/180,
 beats:[{swingAtMs:224,atMs:365,swingEndMs:516,damage:103,reach:250,push:22,hitStopMs:52,lunge:0}]
}
export const percent=(level,charged=false)=>205+15*(Math.max(1,Math.min(10,level))-1)+(charged?60:0)
const states=new WeakMap(),credited=new WeakSet()
export function power(rt){
 if(!states.has(rt))states.set(rt,{n:0,lastGuard:-Infinity,guardStart:-Infinity})
 return states.get(rt)
}
function award(rt,amount){
 const p=power(rt)
 p.n=Math.min(5,p.n+amount)
 return {owner:rt.sessionId,n:p.n}
}
export function pay(rt){
 const charged=power(rt).n>0
 return {...award(rt,charged?-1:0),charged}
}
export function earn(rt,h,hit){
 if(hit.damage<=0||hit.dodged||credited.has(h.cast))return
 if(!h.lionFinal&&h.move.moveId!=='warrior.bash')return
 credited.add(h.cast)
 return award(rt,1)
}
export function block(rt,now){
 const p=power(rt)
 if(now-p.lastGuard<1000)return
 p.lastGuard=now
 return award(rt,now-p.guardStart<400?2:1)
}
export function candidates(pack,point,eligible){
 const d=m=>(m.state.x-point.x)**2+(m.state.y-point.y)**2
 return [...pack].filter(m=>m.alive&&eligible(m)&&!m.shieldedFrom(point))
  .sort((a,b)=>d(a)-d(b)||a.id.localeCompare(b.id)).slice(0,limit)
}
