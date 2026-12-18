import {locomotion,profiles,scale} from '../../packages/client/src/art/world/codex/warrior-v99g/warrior-gait-v99c/gait.mjs'
import {evaluate} from '../../packages/client/src/art/world/codex/warrior-v99g/warrior-rig-v99b/motion.mjs'
import {poseAt} from '../../packages/client/src/art/world/codex/warrior-v99g/warrior-play-v99f/poses.mjs'
import {WARRIOR_BASIC_COMBO as combo} from '../../packages/shared/src/data/warrior.ts'
export {scale}
export const stages=[0,2200,5050,7450],end=10600
export const names=['ยืน','เดิน','วิ่ง','โจมตี']
export const total=combo.reduce((s,a)=>s+a.durationMs,0)
export const attacks=[7700,9250]
const clamp=x=>Math.min(1,Math.max(0,x))
function settle(a,b,t){
 const p=blend(a,b,t)
 for(const side of ['right','left']){
   const {shoulder,elbow,hand}=p[side]
   for(const [from,to,length] of [[shoulder,elbow,50],[elbow,hand,47]]){
     const rad=from.a*Math.PI/180
     to.x=from.x+Math.cos(rad)*length
     to.y=from.y+Math.sin(rad)*length
   }
 }
 return p
}
function blend(a,b,t){
 if(typeof a==='number')return a+(b-a)*t
 const v={}
 for(const k of Object.keys(a))v[k]=blend(a[k],b[k],t)
 return v
}
function gait(kind,ms){
 const {period,stride}=profiles[kind]
 const d=ms/period*stride*scale
 return {d,r:locomotion(kind,d+.47*stride*scale)}
}
const a=gait('walk',2850),b=gait('jog',2400)
export function sample(time){
 const i=stages.findLastIndex(t=>time>=t),u=time-stages[i]
 const ease=t=>{const x=clamp(t/115);return x*x*(3-2*x)}
 if(i===0)return {i,d:0,r:evaluate('idle',time)}
 if(i===1){
   const {d,r}=gait('walk',u)
   return {i,d,r:settle(evaluate('idle',time),r,ease(u))}
 }
 if(i===2){
   const {d,r}=gait('jog',u)
   return {i,d:a.d+d,r:settle(a.r,r,ease(u))}
 }
 const d=a.d+b.d
 for(const t of attacks){
   let offset=time-t
   if(offset<0||offset>=total)continue
   for(const [comboIndex,move] of combo.entries()){
     if(offset<move.durationMs)return {i,d,r:poseAt({kind:'basic',combo:comboIndex,move},offset),hit:comboIndex+1}
     offset-=move.durationMs
   }
 }
 return {i,d,r:settle(b.r,evaluate('idle',Math.max(0,u-115)),ease(u))}
}
