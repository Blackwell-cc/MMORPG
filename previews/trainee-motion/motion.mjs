import {sample,caster,stages,end} from '../traveler-layers/motion.mjs'
import {attacks,scale,names} from '../traveler-motion/timeline.mjs'
import {profiles} from '../warrior-gait-v99c/gait.mjs'
import {solve} from '../warrior-rig-v99/skeleton.mjs'
import {skeleton} from '../archer-field/motion.mjs'
import {defaults} from '../archer-a-rig/slots.mjs'
import {shot,end as shotEnd} from '../archer-a-rig/shot.mjs'
export {stages,end,scale,names}
export const classes=['Warrior','Mage','Archer']
function ranger(t,i){
 const start=attacks.find(a=>t>=a&&t<a+shotEnd)
 if(start!==undefined)return shot(t-start,1830)
 const gait=i===2?'jog':'walk'
 const {period,stride}=profiles[gait]
 const walked=(.47+(t-stages[i])/period)*stride*scale
 return skeleton({moving:i===1||i===2,time:t,gait,walked,kit:defaults.archer})
}
const prev=stages.map((t,i)=>i?ranger(t-.001,i-1):null)
function archer(t,i){
 const r=ranger(t,i),age=t-stages[i]
 if(i&&age<115){
   const u=age/115,k=u*u*(3-2*u),a=prev[i]
   const pt=(x,y)=>({x:x.x+(y.x-x.x)*k,y:x.y+(y.y-x.y)*k,a:x.a+(y.a-x.a)*k})
   for(const j of ['root','chest','neck','head'])r[j]=pt(a[j],r[j])
   for(const j of ['left','right'])for(const b of ['shoulder','elbow','hand'])r[j][b]=pt(a[j][b],r[j][b])
   for(const j of ['near','far']){
     const hip=pt(a[j].hip,r[j].hip),ankle=pt(a[j].ankle,r[j].ankle)
     r[j]=solve({x:hip.x+29,y:hip.y,near:[ankle.x,ankle.y,ankle.a]}).near
   }
 }
 return r
}
export function poses(t){
 const s=sample(t)
 return {i:s.i,d:s.d,rigs:[s.r,caster(t).r,archer(t,s.i)]}
}
