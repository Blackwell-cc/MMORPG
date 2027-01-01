import {cone} from '../shadow-fang-twin-01/rules.mjs'
export {cone,nearest,life,range,addMark} from '../shadow-fang-twin-01/rules.mjs'
export * from './skills.mjs'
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
