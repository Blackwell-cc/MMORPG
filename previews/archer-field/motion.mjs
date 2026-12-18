import {at,RAD} from '../warrior-rig-v99/skeleton.mjs'
import {locomotion,scale,profiles} from '../warrior-gait-v99c/gait.mjs'
import {rig} from '../archer-a-rig/stride.mjs'
import {shot,free,loose,end,shaft} from '../archer-a-rig/shot.mjs'
export {scale,free as launch,end as period}
export const range=500
export const ground=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
export const phase=s=>s.cast?Math.min(end,s.time-s.cast.start):0
export const arrowLength=shaft*scale
export const canShoot=kit=>kit['left-hand']==='bow'&&kit['right-hand']==='none'&&kit.back==='arrows'
export const requirement=kit=>kit['left-hand']!=='bow'?'ใส่ธนูที่มือซ้าย':kit['right-hand']!=='none'?'เว้นมือขวาไว้ดึงสาย':kit.back!=='arrows'?'ใส่กระบอกลูกธนู':''
const smooth=t=>{const x=Math.max(0,Math.min(t,1));return x*x*(3-2*x)}
export const aimY={'leaf-slime':24,puffcap:31,'sprout-bun':32,'pebble-crab':28,'acorn-beetle':31,'rookie-goblin':44}
function aimPoint(s){
 if(s.targets)return s.targets.find(t=>t.id===s.cast.target)
 const mob=s.living(s.cast.target)
 return mob&&{x:mob.state.x,cy:mob.state.y-aimY[mob.def.codexKey]}
}
// Signed distance keeps steps in phase when the bow faces against movement.
// The upper rig follows the gait root, maintaining a single hand/serving space.
export function skeleton(s,ms=phase(s)){
 const stride=s.walked*profiles.walk.stride/profiles[s.gait].stride
 const r=s.cast?shot(ms):rig(s.kit,{walk:s.moving,ms:s.time,distance:stride})
 if(s.moving){
  const gait=locomotion(s.gait,s.walked)
  const dx=gait.root.x-r.root.x,dy=gait.root.y-r.root.y
  for(const j of new Set([r.root,r.neck,r.head,r.chest,...Object.values(r.left),...Object.values(r.right),r.arrow,r.serving,r.tail,r.nock])){
   if(j){j.x+=dx;j.y+=dy}
  }
  r.near=gait.near;r.far=gait.far
  if(s.cast)r.fold+=4*Math.sin(2*Math.PI*stride/(profiles.walk.stride*scale))
 }
 if(!s.cast)return r
 // Draw to the cheek, roll the grip toward the locked target as the string
 // snaps forward, then let the wrist recover even if that target disappears.
 const h=s.hero,hand=r.left.hand
 const target=aimPoint(s)
 let angle=s.cast.angle
 if(angle==null&&target){
  const dx=(target.x-h.x)*h.side/scale-hand.x,dy=(target.cy-h.y)/scale-hand.y+24
  angle=Math.atan2(dy,Math.max(18,dx))/RAD
 }
 r.elevation=angle??0
 const tilt=r.elevation*smooth((ms-loose)/(free-loose))*(1-smooth((ms-free)/108))
 hand.a+=tilt*.65
 r.nock=at(hand,r.string.top.x,r.string.top.y);r.tail=at(hand,r.string.bottom.x,r.string.bottom.y)
 r.serving=at(hand,r.string.x,r.string.y)
 if(ms>=free)r.arrow=null // now rendered exclusively from server world positions
 else if(ms>loose)r.arrow={...r.serving,a:r.serving.a+tilt*.35}
 return r
}
export function muzzle(s){
 const {hero:h}=s,r=skeleton(s,free),p=r.serving
 return {x:h.x+h.side*p.x*scale,y:h.y+p.y*scale,elevation:r.elevation}
}
