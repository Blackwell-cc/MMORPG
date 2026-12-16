import {pose} from '../mage-folio/motion.mjs'
import {scale,locomotion} from '../warrior-gait-v99c/gait.mjs'
import {release,end} from '../mage-prism/motion.mjs'
export {scale}
export const rate=1.2,period=end/rate,launch=release/rate
// Inside even the leaf slime's 520-unit pursuit threshold.
export const range=500
export const ground=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
export const phase=s=>s.cast?Math.min(end,(s.time-s.cast.start)*rate):0

// Upper body keeps the accepted animation. Foot phase uses signed world
// distance so the locked Mage can backpedal without reversing the staff.
export function skeleton(s,ms=phase(s)){
 const r=pose(s.kit,{mode:s.cast?'cast':s.moving?'walk':'idle',ms:s.cast?ms:s.time,distance:s.walked})
 if(!s.moving)return r
 const gait=locomotion(s.gait,s.walked)
 const dx=gait.root.x-r.root.x,dy=gait.root.y-r.root.y
 for(const joint of [r.root,r.chest,r.head,r.neck,...Object.values(r.left),...Object.values(r.right),r.crystal,r.tip,r.butt]){
   if(joint){joint.x+=dx;joint.y+=dy}
 }
 r.near=gait.near;r.far=gait.far
 return r
}
export function muzzle(s){
 const {hero:h}=s,tip=skeleton(s,release).tip
 return {x:h.x+h.side*tip.x*scale,y:h.y+tip.y*scale}
}
