export * from './skills.mjs'
export const range=320,biteAt=415,lock=620,life=6000,half=Math.PI/4
export const damage=r=>Math.round(145+95*(r-1)/9)
const dist=(p,m)=>Math.hypot(m.state.x-p.x,m.state.y-p.y)
function offset(p,a,m){
 const dx=m.state.x-p.x,dy=m.state.y-p.y
 return Math.abs(Math.atan2(dy*Math.cos(a)-dx*Math.sin(a),dx*Math.cos(a)+dy*Math.sin(a)))
}
export function nearest(pool,p,angle){
 const a=Number.isFinite(angle)?angle:p.facing
 const score=m=>offset(p,a,m)*140+dist(p,m)
 return pool.slice().sort((a,b)=>score(a)-score(b))[0]
}
export function cone(pool,{start,angle,target}){
 const priority=m=>m.id===target?-1:dist(start,m)
 return pool.filter(m=>dist(start,m)<=range&&offset(start,angle,m)<=half+1e-8)
   .sort((a,b)=>priority(a)-priority(b)).slice(0,6)
}
export function addMark(marks,id,spawn,now,action,killed){
 const prev=marks.get(id)
 const active=prev&&prev.spawn===spawn&&prev.until>now
 if(active&&prev.action===action)return null
 const next={count:Math.min(3,active?prev.count+1:1),spawn,until:now+life,action}
 if(killed)marks.delete(id)
 else marks.set(id,next)
 return next
}
