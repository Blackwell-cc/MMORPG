// Angles are world headings in degrees. Both feet are planted in the shared rig.
import {solve,track,at} from '../warrior-rig-v99/skeleton.mjs'
export {screen} from '../mage-b-fit/motion.mjs'
export const release=500, arrive=900, cancel=300, end=1250
// Wood runs 98 units above the grip and 147 below it. The crystal and ferrule are separate.
export const fraction=98/245
const rest=[0,-151,0,0,130,175,-15.2,79,61,-3]
const keys=[
 [0,...rest],
 [85,-6,-147,-4,2,139,176,-18,73,57,-9],
 [222,-4,-144,-2,1,113,119,60,69,58,-4],
 [305,0,-147,1,-1,85,70,66,62,54,-5],
 [398,4,-151,1,-3,60,4,49,65,61,1],
 [447,8,-150,4,-5,48,-23,52,74,68,9],
 [release,14,-145,9,-8,30,-12,81,76,67,14],
 [560,16,-142,10,-8,31,-3,88,86,73,17],
 [660,10,-146,7,-6,40,-11,79,79,69,13],
 [745,6,-147,4,-4,48,-6,74,76,72,9],
 [850,1,-146,1,-1,69,58,69,72,65,5],
 [956,-4,-145,-2,1,109,117,62,73,57,-1],
 [993,-5,-146,-2,1,115,121,55,74,58,-2],
 [1130,-3,-149,-2,1,135,179,-16,77,60,-5],
 [1200,0,-151,0,0,129,175,-14.9,79,61,-3],
 [end,...rest]
].map(([t,x,y,lean,nod,a,b,yaw,u,v,w])=>[t,{x,y,lean,nod,arm:[a-lean,b-a,yaw-lean],off:[u-lean,v-u,w-lean]}])
export const interval=350
export function duration(count=1){return end+interval*(count-1)}
function sequence(count){
 const take=keys.filter(([ms])=>ms<660)
 for(let i=1;i<count;i++){
   take.push(...keys.filter(([ms])=>ms>=398&&ms<=560).map(([ms,p])=>[ms+i*interval,p]))
 }
 return take.concat(keys.filter(([ms])=>ms>=660).map(([ms,p])=>[ms+(count-1)*interval,p]))
}
const burst=sequence(3)
export function frame(t,aborted=false,count=1){
 const action=count===3?burst:keys
 let ms=Math.max(0,Math.min(duration(count),t))
 if(aborted&&ms>=cancel){
   const f=Math.min(1,(ms-cancel)/540)
   ms=cancel*(1-f*f*(3-2*f))
 }
 const r=solve(track(action,ms)),h=r.right.hand
 r.blink=Math.max(0,1-Math.abs(ms-(1080+(count-1)*interval))/52)
 // Pitch the staff toward the camera only as it crosses the chest.
 // Its projected length varies with the out-of-plane angle. The grip stays fixed.
 const sweep=(center,width)=>Math.cos(Math.min(1,Math.abs(ms-center)/width)*Math.PI/2)**2
 const projection=Math.cos(.65*(sweep(186,104)+sweep(1026+(count-1)*interval,110)))
 r.projection=projection
 r.crystal=at(h,0,-158*projection)
 r.tip=at(r.crystal,0,-31*projection)
 r.butt=at(h,0,151*projection)
 r.cape=track(action,Math.max(0,ms-86)).lean-r.chest.a
 return r
}
export const origin=frame(release).tip
export const aim=(origin.a-90)*Math.PI/180
export const distance=776
export const destination=at({...origin,a:origin.a},0,-distance)
export function shot(ms,result='hit'){
 if(ms<release||result==='cancel'||(result==='hit'&&ms>arrive))return null
 return at(origin,0,-distance*(ms-release)/(arrive-release))
}
