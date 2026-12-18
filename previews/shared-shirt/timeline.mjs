import {skeleton,duration,release} from '../../packages/client/src/art/world/codex/mage/mage.mjs'
import {sample,attacks,stages,settle} from '../traveler-motion/timeline.mjs'
import {profiles,scale} from '../../packages/client/src/art/world/codex/warrior-v99g/warrior-gait-v99c/gait.mjs'
export {sample,stages,names,end,scale} from '../traveler-motion/timeline.mjs'
const kit={'right-hand':'staff','left-hand':'none'}
function magePose(ms,s){
 const t=attacks.find(x=>ms>=x&&ms-x<duration())
 const moving=s.i===1||s.i===2
 const gait=s.i===2?'jog':'walk'
 const {stride,period}=profiles[gait]
 const walked=(.47+(ms-stages[s.i])/period)*stride*scale
 const r=skeleton({moving,gait,walked,kit,time:ms,cast:t!==undefined},ms-(t??0))
 return {r,hit:t===undefined?0:ms-t<release?1:2}
}
// Use the same transition window as the sword preview. Keep native staff poses.
const previous=stages.map(t=>t?magePose(t-.001,sample(t-.001)).r:null)
export function caster(ms,s=sample(ms)){
 const pose=magePose(ms,s),p=(ms-stages[s.i])/115
 if(previous[s.i]&&p<1){
   const blended=settle(previous[s.i],pose.r,p*p*(3-2*p))
   for(const name of ['root','chest','near','far','left','right','neck'])pose.r[name]=blended[name]
 }
 return pose
}
