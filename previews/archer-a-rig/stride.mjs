import {pose,screen,stride,period} from '../mage-folio/motion.mjs'
import {at,sizes,solve} from '../warrior-rig-v99/skeleton.mjs'
export {screen,stride,period}
export const speed=stride/period // world pixels per second
const tau=2*Math.PI
function bend(arm,upper,fore,roll){
 const shoulder={...arm.shoulder,a:upper}
 const elbow=at(shoulder,sizes.upper,0,fore-upper)
 return {shoulder,elbow,hand:at(elbow,sizes.fore,0,roll-fore)}
}
// Keep the fingers and the wooden grip in one wrist space. The restrained
// bow arm counterbalances the loose arm and avoids the front boot.
function frame(kit,walk,ms,distance){
 const r=pose(kit,{mode:walk?'walk':'idle',ms,distance})
 const t=distance/stride*tau,breathe=Math.sin(ms/3700*tau)
 const swing=walk?Math.cos(t-.14):0,follow=walk?Math.cos(t-.48):0
 r.fold=walk?6.8*Math.cos(t-1.35)+1.1*Math.cos(2*t-.5):1.8*breathe
 if(kit['left-hand']==='bow'){
  const roll=walk?1.45*Math.cos(t-.52):.66*breathe
  r.left=walk?bend(r.left,40-4.5*swing,-11-1.2*follow,1.1+roll)
             :bend(r.left,50.25,12.75,-.8+roll)
 }
 if(kit['right-hand']==='none')
  r.right=bend(r.right,(walk?109:117)+15*swing,99+13*follow,8.75+5*follow)
 if(kit['right-hand']==='staff'){
  const clearHeel=walk?4.1*Math.max(0,Math.cos(t-.623*tau))**4:0
  r.right=walk?bend(r.right,163+1.5*swing,179+2*follow,-1.9-1.4*follow+clearHeel)
              :bend(r.right,138,161,-9.5+.32*breathe)
 }
 return r
}
// V99f starts near double support. Interpolate the joints, then solve both
// segments again so there is only one rigid skeleton throughout takeoff.
function launch(a,b,u){
 const f=u*u*(3-2*u),mix=(x,y)=>x+f*(y-x)
 const pt=(x,y)=>({x:mix(x.x,y.x),y:mix(x.y,y.y),a:mix(x.a,y.a)})
 for(const j of ['root','chest','neck','head'])b[j]=pt(a[j],b[j])
 for(const j of ['left','right']){
  const x=a[j],y=b[j],arm={shoulder:pt(x.shoulder,y.shoulder)}
  b[j]=bend(arm,arm.shoulder.a,mix(x.elbow.a,y.elbow.a),mix(x.hand.a,y.hand.a))
 }
 for(const j of ['near','far']){
  const hip=pt(a[j].hip,b[j].hip),foot=pt(a[j].ankle,b[j].ankle)
  b[j]=solve({x:hip.x+29,y:hip.y,near:[foot.x,foot.y,foot.a]}).near
 }
 for(const j of ['cape','fold','blink'])b[j]=mix(a[j],b[j])
 return b
}
export function rig(kit,m={}){
 const {walk=false,ms=0,distance=0,age=1000}=m
 const r=frame(kit,walk,ms,distance)
 if(walk&&age<92)launch(frame(kit,false,ms-age,0),r,age/92)
 if(!walk&&m.release&&m.release.age<145){
  // Plant immediately on key-up. Only the arms and cloth finish their follow-through.
  const {age,span}=m.release
  const from=frame(kit,true,ms-age,distance)
  if(span<92)launch(frame(kit,false,ms-age-span,0),from,span/92)
  const u=age/145,f=u*u*(3-2*u),mix=(a,b)=>a+(b-a)*f
  for(const key of ['left','right']){
   const a=from[key],b=r[key]
   r[key]=bend(b,mix(a.shoulder.a,b.shoulder.a),mix(a.elbow.a,b.elbow.a),mix(a.hand.a,b.hand.a))
  }
  r.fold=mix(from.fold,r.fold);r.cape=mix(from.cape,r.cape)
 }
 if(kit['right-hand']==='staff'){
  r.crystal=at(r.right.hand,0,-111);r.butt=at(r.right.hand,0,185)
 }
 if(kit['left-hand']==='bow'){
  r.nock=at(r.left.hand,-9,-143);r.tail=at(r.left.hand,-9,122)
 }
 return r
}
export function guide(c,r){
 function chain(col,...pts){
  c.beginPath()
  for(const a of pts)c.lineTo(a.x,a.y)
  c.strokeStyle='#1b2436ca';c.lineWidth=6;c.stroke()
  c.strokeStyle=col;c.lineWidth=2.7;c.stroke()
  for(const a of pts){
   c.beginPath();c.arc(a.x,a.y,5.2,0,tau)
   c.fillStyle=col;c.fill();c.strokeStyle='#1c2434';c.lineWidth=2;c.stroke()
  }
 }
 const {root,neck,right,left,near,far}=r
 chain('#f7cf69',neck,root)
 chain('#eafffa',near.hip,root,far.hip)
 for(const [arm,leg,col] of [[left,far,'#ffb784'],[right,near,'#59ffdb']]){
  chain(col,neck,arm.shoulder,arm.elbow,arm.hand)
  chain(col,leg.hip,leg.knee,leg.ankle)
 }
 if(r.nock)chain('#f9a3d5',r.nock,left.hand,r.tail)
 if(r.crystal)chain('#93ddff',r.crystal,right.hand,r.butt)
}
