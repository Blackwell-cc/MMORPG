// Use the accepted cast directly. Only blend at the rest boundaries.
// Item poses depend on grip, never on character identity.
import {frame,duration,release} from '../mage-prism/motion.mjs'
import {at,RAD,sizes} from '../warrior-rig-v99/skeleton.mjs'
import {evaluate} from '../warrior-rig-v99b/motion.mjs'
import {locomotion} from '../warrior-gait-v99c/gait.mjs'
import {stride,period,screen} from '../mage-b-fit/motion.mjs'
export {stride,period,screen,release}
export const slots=['head','body','legs','right-hand','left-hand','fashion']
export const defaults={
 mage:{head:'fold',body:'robe',legs:'umber','right-hand':'staff','left-hand':'book',fashion:'none'},
 warrior:{head:'none',body:'armor',legs:'linen','right-hand':'blade','left-hand':'shield',fashion:'none'}
}
export const choices={
 head:{fold:'หมวกพับ',band:'สายคาด',none:'ถอดหมวก'},
 body:{robe:'เสื้อคลุม',armor:'เกราะ',wolf:'เกราะหมาป่า',none:'เสื้อพื้นฐาน'},
 legs:{umber:'กางเกงนักเวท',linen:'กางเกงนักรบ',wolf:'ชุดขาหมาป่า',none:'กางเกงพื้นฐาน'},
 'right-hand':{staff:'คทาคริสตัล',blade:'ดาบ',wolf:'ดาบหมาป่า',none:'มือเปล่า'},
 'left-hand':{book:'ตำราเวท',shield:'โล่',wolf:'โล่หมาป่า',none:'มือเปล่า'},
 fashion:{none:'ถอดแฟชั่น',glass:'แว่นตา',veil:'ผ้าปิดหน้า'}
}
export const sets=()=>({mage:{...defaults.mage},warrior:{...defaults.warrior}})
export function swap(pair,keys=slots){
 for(const k of keys)[pair.mage[k],pair.warrior[k]]=[pair.warrior[k],pair.mage[k]]
 return pair
}
const tau=2*Math.PI
const smooth=v=>{const t=Math.max(0,Math.min(1,v));return t*t*(3-2*t)}
function bend(s,a,b,u){
 const shoulder={...s,a},elbow=at(shoulder,sizes.upper,0,b-a)
 return {shoulder,elbow,hand:at(elbow,sizes.fore,0,u-b)}
}
function reach(s,x,y,w){
 const {upper:a,fore:b}=sizes,d=Math.hypot(x,y),dir=Math.atan2(y,x)
 const u=dir-Math.acos(Math.min(1,(a*a+d*d-b*b)/(2*a*d)))
 const v=Math.atan2(y-a*Math.sin(u),x-a*Math.cos(u))
 return bend(s,u/RAD,v/RAD,w)
}
export function pose(kit,{mode='idle',ms=0,distance=0,count=1}={}){
 const walk=mode==='walk',cast=mode==='cast'
 const t=ms/3700*tau,step=distance/stride*tau
 const end=duration(count)
 const r=cast?frame(ms,false,count):walk?locomotion('walk',distance):evaluate('idle',ms)
 const bob=walk?Math.cos(step-.3):cast?Math.sin(t)*Math.min(1,(end-ms)/190):Math.sin(t)
 const ease=cast?smooth(Math.min(ms/106,(end-ms)/107)):0
 r.focus=cast?smooth(Math.min((ms-96)/280,(end-130-ms)/260)):0
 if(!cast){
  r.cape=walk?-3.7+2*Math.sin(step-.8):.44*bob
  r.blink=Math.max(0,1-Math.abs(ms%3700-2480)/71)
  if(!walk){r.neck.a+=.66*bob;r.head=at(r.neck,0,-87)}
 }
 const h=r.right.shoulder,b=r.left.shoulder
 if(kit['right-hand']==='staff'){
   if(ease<1){
     const rest=walk?reach(h,-83+3*bob,35-3*bob,-10.5-1.6*bob):bend(h,135+1.1*bob,161-.8*bob,-12.5+.38*bob)
     const mix=(a,b)=>a+(b-a)*ease
     r.right=bend(h,mix(rest.shoulder.a,r.right.shoulder.a),mix(rest.elbow.a,r.right.elbow.a),mix(rest.hand.a,r.right.hand.a))
     const hand=r.right.hand
     r.projection??=1
     r.crystal=at(hand,0,-158*r.projection)
     r.tip=at(hand,0,-189*r.projection)
     r.butt=at(hand,0,151*r.projection)
   }
 }else if(cast){
   const m=r.right
   r.right=bend(h,113+(m.shoulder.a-113)*ease,104+(m.elbow.a-104)*ease,34+(m.hand.a-34)*ease)
   delete r.tip;delete r.crystal;delete r.butt
 }
 if(kit['left-hand']==='book'){
   const lean=r.chest.a
   r.left=reach(b,35-lean*.28+1.3*bob,66+.48*lean+(walk?2:.7)*bob,7+.5*lean+1.2*bob)
 }else if(cast){
   const m=r.left
   r.left=bend(b,86+(m.shoulder.a-86)*ease,44+(m.elbow.a-44)*ease,-5+(m.hand.a+5)*ease)
 }
 return r
}