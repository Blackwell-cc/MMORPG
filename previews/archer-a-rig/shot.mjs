// Archer A · normal shot in art pixels and milliseconds. No game damage or attack timer.
import {at,solve,track,RAD,sizes} from '../warrior-rig-v99/skeleton.mjs'
export const loose=400,free=444,end=800,shaft=211
export const ranges={near:706,far:1030,field:1830}
const unit=x=>Math.max(0,Math.min(1,x))
const ease=x=>{const t=unit(x);return t*t*(3-2*t)}
const ramp=(ms,a,b)=>ease((ms-a)/(b-a))
const mix=(x,y,t)=>x+(y-x)*t
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const bearing=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x)/RAD
// Keys specify the two screen-space bone angles independently. The off-hand
// rises as the torso settles, then stays steady through the power stroke.
function key(t,x,y,lean,nod,upper,lower,roll){
 return [t,{x,y,lean,nod,off:[upper-lean,lower-upper,roll-lean]}]
}
const rest=t=>key(t,0,-151,0,0,50.25,12.75,-.8)
const keys=[
 rest(0),key(52,-3,-147,-2,2,34,-58,7),
 key(95,-5,-143,-4,5,53,-70,26),
 key(139,0,-137,1,3,85,-56,32),
 key(195,6,-138,5,-2,101,-52,34),
 key(245,3,-145,2,0,71,-50,27),
 key(330,-5,-145,-3,4,6,-11,-2.2),
 key(382,-6,-145,-3.3,4.1,3,-10,-1.6),
 key(444,-6,-145,-3.3,4.1,3,-10,-1.6),
 key(485,2,-143,.7,-.5,1,-9,-6),
 key(554,5,-142,2.5,-1,8,-11,-.2),
 key(669,-2,-147,-1,2,40,4,4),
 rest(end)
]
// A fixed length string is held by two articulated limbs around the riser.
// Find the limb deflection that puts the centre serving at the draw fingers.
export function ends(flex){
 return [at({x:0,y:-25,a:-flex},-9,-118),at({x:0,y:21.25,a:flex},-9,100.75)]
}
function tension(d){
 const n={x:-d,y:-24}
 let low=0,high=69
 for(let j=0;j<18;j++){
  const a=(low+high)*.5,[top,bottom]=ends(a)
  if(distance(n,top)+distance(n,bottom)>265)low=a
  else high=a
 }
 return (low+high)*.5
}
const full=148
const drawDepth=t=>9+25*ramp(t,160,195)+(full-34)*ramp(t,195,334)
function depth(t){
 if(t<loose)return drawDepth(t)
 if(t<free)return 9+(full-9)*Math.cos((t-loose)/(free-loose)*Math.PI/2)
 const age=t-free
 return 9-10*Math.sin(age*.119)*Math.exp(-age/26)*(1-ramp(age,80,130))
}
function bowPose(t){
 const r=solve(track(keys,t)),grip=r.left.hand
 const brace=ramp(t,200,338)*(1-ramp(t,415,555))
 r.neck.x-=18*brace
 r.neck.a+=2*brace
 r.right.shoulder.x+=7*ramp(t,150,192)*(1-ramp(t,222,270))
 r.left.shoulder.x+=8*brace;r.left.elbow.x+=8*brace;r.left.hand.x+=8*brace
 const d=depth(t),flex=tension(d),[top,bottom]=ends(flex)
 r.string={top,bottom,x:-d,y:-24,flex}
 r.nock=at(grip,top.x,top.y);r.tail=at(grip,bottom.x,bottom.y)
 r.serving=at(grip,-d,-24)
 return r
}
const contact=bowPose(195).serving,anchor=bowPose(loose).serving
export const launch=bowPose(free).serving
const v=(full-9)*Math.PI/(2*(free-loose))
const vx=v*Math.cos(launch.a*RAD),vy=v*Math.sin(launch.a*RAD)
const gravity=.00075
export function impact(range){
 // Stop when the point crosses the board, accounting for the rotating shaft.
 let dt=(range-launch.x-shaft)/vx
 for(let i=0;i<3;i++)dt=(range-launch.x-shaft*vx/Math.hypot(vx,vy+gravity*dt))/vx
 return free+dt
}
export function flight(t,range){
 const hit=impact(range),dt=Math.max(0,Math.min(t,hit)-free)
 const a=Math.atan2(vy+gravity*dt,vx)/RAD
 return {x:launch.x+vx*dt,y:launch.y+vy*dt+.5*gravity*dt*dt,a,hit:t>=hit}
}
function loc(x,y,a=0){return {x,y,a}}
function between(a,b,f){return loc(mix(a.x,b.x,f),mix(a.y,b.y,f),mix(a.a,b.a,f))}
const handAt=n=>at(n,-13,4,-n.a)
// The near hand takes a shaft, seats the nock and draws it to the cheek.
// Elbow depth is projected during the cross-body part of the movement.
function drawArm(r,t){
 const s=r.right.shoulder
 const idle=at(at({...s,a:117},sizes.upper,0,-18),sizes.fore,0,8.75-99)
 let h
 if(t<=110){
  const u=ramp(t,0,80),w=ramp(t,80,110)
  const shoulder={...s,a:117+73*u-16*w}
  const elbow=at(shoulder,50,0,99+170*u-31*w-shoulder.a)
  r.right={shoulder,elbow,hand:at(elbow,47,0,8.75-51.75*u+25*w-elbow.a)}
  return
 }
 if(t<195){
  const pull=loc(-130,-256,-18),pass=loc(-34,-176,22)
  if(t<154)h=between(pull,pass,ramp(t,110,154))
  else h=between(pass,handAt(contact),ramp(t,154,195))
 }else if(t<=loose)h=handAt(r.serving)
 else{
  const back=loc(-69,-253,-13),drop=loc(-106,-197,-9)
  if(t<475)h=between(handAt(anchor),back,ramp(t,loose,475))
  else if(t<590)h=between(back,drop,ramp(t,475,590))
  else h=between(drop,idle,ramp(t,590,end))
 }
 // Each upper arm is seen in projection. Choose the elbow from the overlap
 // of both reach discs. Staying below the shoulder avoids flipping across the face.
 const d=distance(s,h),base=bearing(s,h)
 const plus=Math.acos(Math.min(1,(d*d+sizes.upper**2-sizes.fore**2)/(2*d*sizes.upper)))/RAD
 const natural=at({...s,a:base+plus},sizes.upper,0)
 let e=natural
 if(t<154)e=between(at({...s,a:174-34*ramp(t,110,142)},50,0),natural,ramp(t,136,154))
 if(t>=245&&t<665){
  const lift=ramp(t,245,335),returning=ramp(t,475,665)
  const angle=mix(29,197,lift)-67*returning+41*ramp(t,470,540)*(1-ramp(t,555,655))
  const reach=50-17*Math.sin(lift*Math.PI)
  e=between(natural,at({...s,a:angle},reach,0),ramp(t,245,279))
  if(t>=535)e=between(e,natural,ramp(t,535,665))
 }
 if(distance(h,e)>47)e=at({...h,a:bearing(h,e)},47,0)
 if(distance(s,e)>50.000001)e=natural
 e.a=bearing(e,h)
 r.right={shoulder:{...s,a:bearing(s,e)},elbow:e,hand:h}
}
export function shot(ms,range=ranges.far){
 const t=Math.max(0,Math.min(end,ms)),r=bowPose(t)
 drawArm(r,t)
 r.fold=7*Math.sin((t-65)/50)*ramp(t,0,95)*(1-ramp(t,535,end))
 r.cape=-4*ramp(t,0,124)+5*ramp(t,128,335)-6*ramp(t,400,490)+5*ramp(t,492,end)
 r.blink=0;r.shot=t;r.open=ramp(t,loose,433)*(1-ramp(t,510,670))
 r.loaded=t>=80&&t<733
 if(t>=free)r.arrow=flight(ms,range)
 else if(t>=195)r.arrow={...r.serving}
 else if(t>=80){
  const n=at({...r.right.hand,a:0},13,-4)
  r.arrow={...between(n,contact,ramp(t,174,195)),a:mix(61,contact.a,ramp(t,93,195)),projection:mix(.29,1,ramp(t,89,186))}
 }
 return r
}
