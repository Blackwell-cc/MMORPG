export const range=320,biteAt=415,lock=620,life=6000,half=Math.PI/4
export const damage=r=>Math.round(145+95*(r-1)/9)
const targetDistance=(p,m)=>Math.hypot(m.state.x-p.x,m.state.y-p.y)
function offset(p,a,m){
 const dx=m.state.x-p.x,dy=m.state.y-p.y
 return Math.abs(Math.atan2(dy*Math.cos(a)-dx*Math.sin(a),dx*Math.cos(a)+dy*Math.sin(a)))
}
export function nearest(pool,p,angle){
 const a=Number.isFinite(angle)?angle:p.facing
 const score=m=>offset(p,a,m)*140+targetDistance(p,m)
 return pool.slice().sort((a,b)=>score(a)-score(b))[0]
}
export function cone(pool,{start,angle,target}){
 const priority=m=>m.id===target?-1:targetDistance(start,m)
 return pool.filter(m=>targetDistance(start,m)<=range&&offset(start,angle,m)<=half+1e-8)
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

export const timings={0:[415,620],1:[360,610],2:[395,645],3:[480,710],7:[650,970]}
export const val=(r,lo,hi,cap=5)=>Math.round(lo+(hi-lo)*(r-1)/(cap-1))
export const point=p=>({x:p.x,y:p.y})
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
export function victims(pool,job){
 if(job.i===0)return cone(pool,job)
 const main=pool.find(m=>m.id===job.target&&m.spawnSeq===job.spawn)
 const center=main?.state??job.focus
 return pool.filter(m=>dist(center,m.state)<=(job.i===1?190:260))
   .sort((a,b)=>dist(center,a.state)-dist(center,b.state)).slice(0,job.i===1?6:job.i===2?8:10)
}
export function pct(i,r,n){
 if(i===0)return val(r,145,240,10)
 if(i===1)return val(r,115,190,10)+val(r,30,50,10)*n
 if(i===2)return val(r,120,195)
 if(i===7)return val(r,390,640)+val(r,60,120)*n
 return 0
}
export function rewards(i,b,total,full,available,hp){
 const refund=i===1&&b[5]&&full
 return {mp:refund?val(b[5],2,6):0,cut:refund?val(b[5],20,50)*10:0,
   guard:b[6]&&total>=3&&available?Math.round(hp*val(b[6],4,8)/100):0}
}
export function absorb(g,now,amount){
 if(!g?.shield||g.until<=now)return 0
 const used=Math.max(0,Math.min(g.shield,amount))
 g.shield-=used
 return used
}
