// Chain off a confirmed third chop only. Combo indices are zero-based.
export const boltId='warrior.edge'
export const boltRadius=200
export const boltPct=rank=>Number.isInteger(rank)&&rank>=1&&rank<=5?20+10*rank:0
export function procs(rank,h,hit){
 return boltPct(rank)>0&&h.comboStep===2&&h.move.moveId==='warrior.basic'&&
  h.hitIndex===0&&!hit.dodged&&hit.damage>0&&hit.targetKind==='monster'
}
const d2=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2
// Both the initial impact and each hop have a leash. Breaking line of
// sight or stepping outside the initial pack cannot pull a distant pack.
export function chain(origin,monsters,visible){
 const nearby=[...monsters].filter(m=>m.id!==origin.id&&m.alive&&
  d2(origin.state,m.state)<=boltRadius**2&&visible(origin,m))
 const links=[],seen=new Set([origin.id])
 let from=origin
 while(links.length<3){
  let best,dist=Infinity
  for(const m of nearby){
   if(seen.has(m.id))continue
   const n=d2(from.state,m.state)
   if(n>boltRadius**2||n>dist||!visible(from,m))continue
   if(n<dist||m.id<best.id){best=m;dist=n}
  }
  if(!best)break
  seen.add(best.id)
  links.push({from,to:best,hop:links.length+1})
  from=best
 }
 return links
}
export function marker(owner,from,to,hop){
 return {owner,hop,source:from.id,x0:from.state.x,y0:from.state.y,x:to.state.x,y:to.state.y}
}
