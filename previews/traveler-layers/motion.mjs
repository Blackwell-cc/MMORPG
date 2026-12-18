import {sample as fighter,caster as wizard,stages,end} from '../shared-shirt/timeline.mjs'
import {solve} from '../../packages/client/src/art/world/codex/warrior-v99g/warrior-rig-v99/skeleton.mjs'
export {stages,end}
// G7.40 blends joint positions independently at gait boundaries. Resolve the knee
// from the same blended hip and ankle targets before attaching the two boot parts.
function resolve(ms,pose){
 if(!stages.slice(1).some(t=>ms>=t&&ms<t+115))return pose
 const r={...pose.r}
 for(const name of ['near','far']){
   const {hip,ankle}=r[name]
   r[name]=solve({x:hip.x+29,y:hip.y,near:[ankle.x,ankle.y,ankle.a]}).near
 }
 return {...pose,r}
}
export const sample=ms=>resolve(ms,fighter(ms))
export const caster=ms=>resolve(ms,wizard(ms))
